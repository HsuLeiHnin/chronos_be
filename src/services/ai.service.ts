import crypto from 'crypto';
import { z } from 'zod';
import { FunctionCallingConfigMode, GoogleGenAI } from '@google/genai';
import prisma from '../config/database';
import { config } from '../config/app.config';
import { AppError } from '../middleware/error.middleware';
import { parseDate } from '../utils/date';
import { createProxyFetch } from '../utils/llm-proxy';
import { RESTAURANT_TIME_ZONE, formatClock, formatHuman, minutesOfDay, safeTimezone } from '../utils/time';
import { EventService, isInPast } from './event.service';
import { BookingService, CANCEL_CLOSED_MESSAGE, canCancel } from './booking.service';
import { RestaurantService } from './restaurant.service';
import { UserService } from './user.service';
import {
  OUT_OF_SCOPE_REPLY,
  OUT_OF_SCOPE_SUGGESTIONS,
  PromptContext,
  argSchemas,
  buildSystemPrompt,
  functionDeclarations,
} from './ai.tools';

export interface AIAction {
  actionId: string;
  type: string;
  parameters: Record<string, unknown>;
  /** Human-readable description shown on the confirm card. */
  summary: string;
  status: 'pending' | 'confirmed' | 'rejected' | 'completed';
  userId: string;
  createdAt: Date;
}

export interface ChatTurn {
  role: 'user' | 'assistant';
  text: string;
}

export interface ChatOptions {
  /** IANA time zone of the user's device, e.g. "Asia/Bangkok". Defaults to UTC. */
  timezone?: string;
  /** Recent messages, oldest first, so the model has context. */
  history?: ChatTurn[];
}

export interface ChatResult {
  reply: string;
  pendingAction: PublicAction | null;
  suggestions: string[];
}

export interface PublicAction {
  actionId: string;
  type: string;
  summary: string;
  status: AIAction['status'];
  expiresAt: Date;
  // Restaurant bookings only: what will be booked, so the app can show it.
  details?: {
    restaurantName: string;
    startTime: string;
    partySize: number;
    seating: string | null;
    specialRequest: string | null;
    guestPhone: string;
  };
}

// Pending actions expire so an old confirm card can't be used later.
const ACTION_TTL_MS = 15 * 60 * 1000;
const MAX_REPLY_CHARS = 500;
const MAX_SCHEDULE_ITEMS = 15;

// In-memory store for pending actions. Fine for one server instance; use the
// database or Redis if you run more than one.
const pendingActions = new Map<string, AIAction>();

// A table found for a user whose phone number is still missing. The next message normally is the number.
const waitingForPhone = new Map<string, { parameters: Record<string, unknown>; summary: string; createdAt: number }>();

const TABLE_FOUND = 'I found a table. Shall I book it?';

// Same rule as the booking form in the app.
const isPhone = (text: string) => /^\+?[\d\s().-]{6,20}$/.test(text) && text.replace(/\D/g, '').length >= 7;

/**
 * The number in an answer such as "081 234 5678" or "my number is 081-234-5678". Returns null when the
 * message is about something else, and '' when it is a number that can't be a phone number.
 */
function phoneFrom(message: string): string | null {
  const found = /\+?\(?\d[\d\s().-]*/.exec(message);
  if (!found) return null;

  const number = found[0].replace(/[\s.(-]+$/, '');
  const rest = message.replace(found[0], '').trim();
  // Other digits or a long sentence mean a new request, as does a date.
  if (/\d/.test(rest) || rest.length > 30 || /^\d{4}-\d{2}-\d{2}$/.test(number)) return null;

  if (isPhone(number)) return number;
  return rest ? null : '';
}

const clip = (text: string) => text.slice(0, MAX_REPLY_CHARS);

// Compares words without case, accents or spaces, so "cafe" finds "Café".
const normalise = (text: string) =>
  text
    .normalize('NFD')
    .replace(/[\u0300-\u036f\s'’.-]/g, '')
    .toLowerCase();

const plainReply = (reply: string, suggestions: string[] = []): ChatResult => ({
  reply: clip(reply),
  pendingAction: null,
  suggestions,
});

export class AIService {
  private eventService = new EventService();
  private bookingService = new BookingService();
  private restaurantService = new RestaurantService();
  private userService = new UserService();
  private client?: GoogleGenAI;

  private getClient(): GoogleGenAI {
    if (!config.llmApiKey) {
      throw new AppError(503, 'The AI assistant is not configured');
    }

    if (config.llmProxyUrl && !config.llmProxySecret) {
      console.error('LLM_PROXY_URL is set but LLM_PROXY_SECRET is not');
      throw new AppError(503, 'The AI assistant is not configured');
    }

    this.client ??= new GoogleGenAI({
      apiKey: config.llmApiKey,
      httpOptions: {
        // The relay adds a round trip to the US, and on a free Render plan it sleeps when
        // idle and can take up to a minute to wake, so allow much longer through it.
        timeout: config.llmProxyUrl ? 60000 : 12000,
        ...(config.llmProxyUrl && { fetch: createProxyFetch(config.llmProxyUrl, config.llmProxySecret) }),
      },
    });
    return this.client;
  }

  async chat(userId: string, message: string, options: ChatOptions = {}): Promise<ChatResult> {
    // The phone number is handled here, so the model can't change the table that was found.
    const withPhone = this.answerPhone(userId, message);
    if (withPhone) return withPhone;

    const timeZone = safeTimezone(options.timezone);
    const client = this.getClient();
    const context = await this.loadContext(userId, timeZone);

    const contents = [
      ...(options.history ?? []).map((turn) => ({
        role: turn.role === 'assistant' ? 'model' : 'user',
        parts: [{ text: turn.text }],
      })),
      { role: 'user', parts: [{ text: message }] },
    ];

    let call;
    let lastError: unknown;

    // Try each configured model in turn: free-tier models are often overloaded.
    for (const model of config.llmModels) {
      try {
        const response = await client.models.generateContent({
          model,
          contents,
          config: {
            systemInstruction: buildSystemPrompt(context),
            maxOutputTokens: 1024,
            tools: [{ functionDeclarations }],
            // Force a function call: the model cannot answer with free text.
            toolConfig: { functionCallingConfig: { mode: FunctionCallingConfigMode.ANY } },
          },
        });

        // Only the first call is used, so one message can't propose many actions.
        call = response.functionCalls?.[0];
        lastError = undefined;
        break;
      } catch (error) {
        lastError = error;
        if (!this.isRetryable(error)) break;
      }
    }

    if (lastError) {
      throw this.mapLlmError(lastError);
    }

    // A number the user never typed is made up by the model, so drop it and ask.
    const digits = (text: string) => text.replace(/\D/g, '');
    const typed = [...(options.history ?? []).filter((turn) => turn.role === 'user').map((turn) => turn.text), message];
    const phone = call?.args?.phone;
    if (call?.args && typeof phone === 'string' && !typed.some((text) => digits(text).includes(digits(phone)))) {
      delete call.args.phone;
    }

    return this.handleCall(userId, call, timeZone);
  }

  // ---------------------------------------------------------------------------

  private async handleCall(
    userId: string,
    call: { name?: string; args?: Record<string, unknown> } | undefined,
    timeZone: string,
  ): Promise<ChatResult> {
    const args = call?.args ?? {};
    const unclear = plainReply("I didn't quite get that. Could you rephrase it?");

    try {
      switch (call?.name) {
        case 'reply':
          return plainReply(argSchemas.reply.parse(args).text);

        case 'ask_clarification':
          return plainReply(argSchemas.ask_clarification.parse(args).question);

        case 'get_schedule':
          return await this.showSchedule(userId, argSchemas.get_schedule.parse(args), timeZone);

        case 'create_event':
          return await this.proposeCreateEvent(userId, argSchemas.create_event.parse(args), timeZone);

        case 'cancel_event':
          return await this.proposeCancelEvent(userId, argSchemas.cancel_event.parse(args).eventId, timeZone);

        case 'search_and_book_restaurant':
          return await this.proposeRestaurant(userId, argSchemas.search_and_book_restaurant.parse(args), timeZone);

        case 'cancel_booking':
          return await this.proposeCancelBooking(userId, argSchemas.cancel_booking.parse(args).bookingId, timeZone);

        // out_of_scope, no function call, or a function we don't know:
        // ignore whatever the model wrote and send the fixed refusal.
        default:
          return plainReply(OUT_OF_SCOPE_REPLY, OUT_OF_SCOPE_SUGGESTIONS);
      }
    } catch (error) {
      // Bad arguments from the model are not the user's fault: ask them to rephrase.
      if (error instanceof z.ZodError) return unclear;
      if (error instanceof AppError && error.statusCode === 400) return unclear;
      throw error;
    }
  }

  private async showSchedule(
    userId: string,
    args: z.output<typeof argSchemas.get_schedule>,
    timeZone: string,
  ): Promise<ChatResult> {
    // Read-only, so it runs immediately without a confirm step.
    const events = await this.eventService.list(userId, args.from, args.to);

    if (events.length === 0) {
      return plainReply('You have nothing scheduled in that period.');
    }

    const lines = events
      .slice(0, MAX_SCHEDULE_ITEMS)
      .map((e) => `${formatHuman(e.startTime, timeZone)} – ${formatClock(e.endTime, timeZone)}  ${e.title}`);
    const more = events.length > MAX_SCHEDULE_ITEMS ? `\n…and ${events.length - MAX_SCHEDULE_ITEMS} more` : '';

    return {
      reply: `Here is your schedule:\n${lines.join('\n')}${more}`,
      pendingAction: null,
      suggestions: [],
    };
  }

  private async proposeCreateEvent(
    userId: string,
    args: z.output<typeof argSchemas.create_event>,
    timeZone: string,
  ): Promise<ChatResult> {
    if (isInPast(args.startTime)) {
      return plainReply('That time has already passed. When would you like to schedule it instead?');
    }

    if (args.endTime <= args.startTime) {
      return plainReply('The end time has to be after the start time. When should it end?');
    }

    const action = this.registerAction(
      userId,
      'create_event',
      {
        title: args.title,
        description: args.description,
        location: args.location,
        category: args.category,
        startTime: args.startTime.toISOString(),
        endTime: args.endTime.toISOString(),
      },
      `Add "${args.title}" on ${formatHuman(args.startTime, timeZone)} – ${formatClock(args.endTime, timeZone)}`,
    );

    return this.proposal('Shall I add this to your calendar?', action);
  }

  private async proposeCancelEvent(userId: string, eventId: string, timeZone: string): Promise<ChatResult> {
    const event = await prisma.event.findFirst({
      where: { id: eventId, userId },
      include: { booking: true },
    });

    if (!event) {
      return plainReply("I couldn't find that event on your calendar.");
    }

    // An event with an upcoming booking can't be deleted without cancelling the booking.
    const booking = event.booking?.status === 'CONFIRMED' && event.startTime.getTime() > Date.now() ? event.booking : null;

    if (booking && !canCancel(booking)) {
      return plainReply(`That event belongs to a booking. ${CANCEL_CLOSED_MESSAGE}.`);
    }

    const action = this.registerAction(
      userId,
      'cancel_event',
      { eventId: event.id, cancelBooking: booking !== null },
      `Delete "${event.title}" on ${formatHuman(event.startTime, timeZone)}` +
        (booking ? ` and cancel its booking (${booking.confirmationId})` : ''),
    );

    return this.proposal('Shall I remove this event?', action);
  }

  private async proposeRestaurant(
    userId: string,
    args: z.output<typeof argSchemas.search_and_book_restaurant>,
    timeZone: string,
  ): Promise<ChatResult> {
    const date = args.date ? parseDate(args.date, 'date') : undefined;

    const restaurants = await this.restaurantService.search({
      date,
      time: args.time,
      partySize: args.partySize,
      price: args.price,
      location: args.location,
    });

    // Search already drops sold-out slots and slots too small for the party.
    // Restaurants come best-rated first. With a preferred time, take the table
    // closest to it (rating only breaks ties); otherwise the best-rated one.
    const minutes = (d: Date) => minutesOfDay(d, RESTAURANT_TIME_ZONE);
    const preferred = args.time ? Number(args.time.split(':')[0]) * 60 + Number(args.time.split(':')[1]) : undefined;

    // A seating wish (e.g. "Riverside") keeps only restaurants that offer it,
    // spelled the way the restaurant lists it so the booking accepts it.
    const wantedSeating = args.seating?.toLowerCase();
    const seatingAt = (offered: string[]) => offered.find((option) => option.toLowerCase() === wantedSeating);

    // Cuisine also covers food words such as "ramen" or "pizza".
    const wantedFood = args.cuisine ? normalise(args.cuisine) : '';
    const wantedName = args.restaurantName ? normalise(args.restaurantName) : '';
    const serves = (restaurant: { cuisine: string | null; tags: string[]; popularDishes: string[] }) =>
      [restaurant.cuisine ?? '', ...restaurant.tags, ...restaurant.popularDishes].some((label) =>
        normalise(label).includes(wantedFood),
      );

    const options = restaurants
      .filter((restaurant) => !wantedSeating || seatingAt(restaurant.seatingOptions))
      .filter((restaurant) => !wantedFood || serves(restaurant))
      .filter((restaurant) => !wantedName || normalise(restaurant.name).includes(wantedName))
      .flatMap((restaurant) =>
        restaurant.timeSlots.map((slot) => ({
          restaurant,
          slot,
          distance: preferred === undefined ? 0 : Math.abs(minutes(slot.date) - preferred),
        })),
      );

    // Array.sort is stable, so equal distances keep the rating order.
    options.sort((a, b) => a.distance - b.distance);
    const best = options[0];

    if (!best) {
      // A cuisine nobody serves is worth saying plainly: another day would not help.
      if (wantedFood) {
        const all = await prisma.restaurant.findMany({ select: { cuisine: true, tags: true, popularDishes: true } });
        if (!all.some(serves)) {
          const cuisines = [...new Set(all.flatMap((restaurant) => restaurant.cuisine ?? []))].sort();
          return plainReply(`I don't have any ${args.cuisine} restaurants. I can book: ${cuisines.join(', ')}.`);
        }
      }

      const wanted = [args.cuisine, args.restaurantName, args.location && `in ${args.location}`, args.seating && `with ${args.seating} seating`]
        .filter(Boolean)
        .join(' ');
      return plainReply(
        `I couldn't find a free table${wanted ? ` for ${wanted}` : ''} then. Want to try another time, day or place?`,
      );
    }

    const { restaurant, slot } = best;
    const seating = wantedSeating ? seatingAt(restaurant.seatingOptions) : undefined;

    const summary = `Book a table for ${args.partySize} at ${restaurant.name} on ${formatHuman(slot.date, timeZone)}`;
    const parameters = {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      timeSlotId: slot.id,
      startTime: slot.date.toISOString(),
      partySize: args.partySize,
      seating: seating ?? null,
      specialRequest: args.specialRequest ?? null,
    };

    if (args.phone && isPhone(args.phone)) {
      waitingForPhone.delete(userId);
      const action = this.registerAction(userId, 'search_and_book_restaurant', { ...parameters, guestPhone: args.phone }, summary);
      return this.proposal(TABLE_FOUND, action);
    }

    waitingForPhone.set(userId, { parameters, summary, createdAt: Date.now() });
    return plainReply(
      `I found a table for ${args.partySize} at ${restaurant.name} on ${formatHuman(slot.date, timeZone)}. What phone number should the restaurant use?`,
    );
  }

  /** Offers the waiting table once the user has sent a phone number; null when there is nothing to do here. */
  private answerPhone(userId: string, message: string): ChatResult | null {
    const waiting = waitingForPhone.get(userId);
    if (!waiting) return null;

    const phone = Date.now() - waiting.createdAt > ACTION_TTL_MS ? null : phoneFrom(message);

    if (phone === '') {
      return plainReply("That doesn't look like a phone number. Please send it again, e.g. 081 234 5678.");
    }

    waitingForPhone.delete(userId);
    if (phone === null) return null;

    const action = this.registerAction(
      userId,
      'search_and_book_restaurant',
      { ...waiting.parameters, guestPhone: phone },
      waiting.summary,
    );
    return this.proposal(TABLE_FOUND, action);
  }

  private async proposeCancelBooking(userId: string, bookingId: string, timeZone: string): Promise<ChatResult> {
    const booking = await prisma.booking.findFirst({
      where: { id: bookingId, userId, status: 'CONFIRMED' },
      include: { restaurantBooking: { include: { restaurant: true, timeSlot: true } } },
    });

    if (!booking) {
      return plainReply("I couldn't find that booking.");
    }

    if (!canCancel(booking)) {
      return plainReply(`${CANCEL_CLOSED_MESSAGE}.`);
    }

    const details = booking.restaurantBooking;
    const what = details
      ? `your table at ${details.restaurant.name} on ${formatHuman(details.timeSlot.date, timeZone)}`
      : 'this booking';

    const action = this.registerAction(userId, 'cancel_booking', { bookingId: booking.id }, `Cancel ${what}`);

    return this.proposal('Shall I cancel this booking?', action);
  }

  private proposal(reply: string, action: AIAction): ChatResult {
    return { reply, pendingAction: this.toPublic(action), suggestions: [] };
  }

  // ---------------------------------------------------------------------------

  async confirm(userId: string, actionId: string, isConfirmed: boolean) {
    const action = pendingActions.get(actionId);

    if (!action) {
      throw new AppError(404, 'Action not found');
    }

    if (action.userId !== userId) {
      throw new AppError(403, 'You can only confirm your own actions');
    }

    if (action.status !== 'pending') {
      throw new AppError(400, 'Action has already been processed');
    }

    if (Date.now() - action.createdAt.getTime() > ACTION_TTL_MS) {
      pendingActions.delete(actionId);
      throw new AppError(410, 'This action has expired. Please ask again.');
    }

    if (!isConfirmed) {
      action.status = 'rejected';
      return { message: 'Action rejected', action: this.toPublic(action) };
    }

    // Mark first so a double tap can't run it twice; undo if it fails.
    action.status = 'confirmed';

    try {
      const result = await this.executeAction(action);
      action.status = 'completed';
      return { message: 'Action completed', result };
    } catch (error) {
      action.status = 'pending';
      throw error;
    }
  }

  private async executeAction(action: AIAction) {
    const { type, parameters } = action;

    switch (type) {
      case 'create_event': {
        return this.eventService.create({
          userId: action.userId,
          title: parameters.title as string,
          description: parameters.description as string | undefined,
          location: parameters.location as string | undefined,
          category: parameters.category as 'FLIGHT' | 'STAY' | 'DINING' | 'TRIP' | 'OTHER' | undefined,
          startTime: parseDate(parameters.startTime, 'startTime'),
          endTime: parseDate(parameters.endTime, 'endTime'),
        });
      }

      case 'cancel_event': {
        const { cancelledBookingId } = await this.eventService.remove(parameters.eventId as string, action.userId, {
          cancelBooking: parameters.cancelBooking === true,
        });
        return { message: cancelledBookingId ? 'Event deleted and booking cancelled' : 'Event cancelled' };
      }

      case 'search_and_book_restaurant': {
        const profile = await this.userService.getProfile(action.userId);

        const result = await this.bookingService.createRestaurantBooking(
          action.userId,
          parameters.restaurantId as string,
          {
            timeSlotId: parameters.timeSlotId as string,
            partySize: parameters.partySize as number,
            seating: (parameters.seating as string | null) ?? undefined,
            specialRequest: (parameters.specialRequest as string | null) ?? undefined,
            guestName: profile.name ?? profile.email,
            guestPhone: parameters.guestPhone as string,
            addToSchedule: true,
          },
        );

        if (result.soldOut) {
          throw new AppError(409, 'That table was just taken. Please ask again.');
        }

        return result;
      }

      case 'cancel_booking': {
        await this.bookingService.cancel(parameters.bookingId as string, action.userId);
        return { message: 'Booking cancelled' };
      }

      default:
        throw new AppError(400, `Unknown action type: ${type}`);
    }
  }

  registerAction(userId: string, type: string, parameters: Record<string, unknown>, summary: string): AIAction {
    // Drop expired actions so the map doesn't grow forever.
    for (const [id, existing] of pendingActions) {
      if (Date.now() - existing.createdAt.getTime() > ACTION_TTL_MS) pendingActions.delete(id);
    }

    const action: AIAction = {
      actionId: crypto.randomUUID(),
      type,
      parameters,
      summary,
      status: 'pending',
      userId,
      createdAt: new Date(),
    };

    pendingActions.set(action.actionId, action);
    return action;
  }

  private toPublic(action: AIAction): PublicAction {
    const p = action.parameters;
    return {
      actionId: action.actionId,
      type: action.type,
      summary: action.summary,
      status: action.status,
      expiresAt: new Date(action.createdAt.getTime() + ACTION_TTL_MS),
      ...(action.type === 'search_and_book_restaurant' && {
        details: {
          restaurantName: p.restaurantName as string,
          startTime: p.startTime as string,
          partySize: p.partySize as number,
          seating: (p.seating as string | null) ?? null,
          specialRequest: (p.specialRequest as string | null) ?? null,
          guestPhone: p.guestPhone as string,
        },
      }),
    };
  }

  // ---------------------------------------------------------------------------

  // The minimum the model needs: upcoming event and booking ids/times/titles, so
  // it can refer to them when asked to cancel something.
  private async loadContext(userId: string, timeZone: string): Promise<PromptContext> {
    const now = new Date();
    const in14Days = new Date(now.getTime() + 14 * 24 * 60 * 60 * 1000);

    const [events, bookings] = await Promise.all([
      prisma.event.findMany({
        where: { userId, startTime: { gte: now, lte: in14Days } },
        orderBy: { startTime: 'asc' },
        take: 30,
        select: { id: true, title: true, startTime: true, endTime: true },
      }),
      prisma.booking.findMany({
        where: {
          userId,
          status: 'CONFIRMED',
          restaurantBooking: { timeSlot: { date: { gte: now } } },
        },
        take: 10,
        include: { restaurantBooking: { include: { restaurant: true, timeSlot: true } } },
      }),
    ]);

    return {
      now,
      timeZone,
      events,
      bookings: bookings.flatMap((b) =>
        b.restaurantBooking
          ? [
              {
                id: b.id,
                restaurant: b.restaurantBooking.restaurant.name,
                startTime: b.restaurantBooking.timeSlot.date,
                partySize: b.restaurantBooking.partySize,
              },
            ]
          : [],
      ),
    };
  }

  // Overloaded, timed out, quota hit or model gone: another model may work.
  private isRetryable(error: unknown): boolean {
    const status = (error as { status?: number })?.status;
    return status === undefined || [404, 429, 500, 503, 504].includes(status);
  }

  private mapLlmError(error: unknown): AppError {
    const status = (error as { status?: number })?.status;

    if (status === 429) {
      return new AppError(429, 'The assistant is busy right now. Please try again in a minute.');
    }

    if (status === 401 || status === 403) {
      console.error('LLM rejected the API key or the request');
      return new AppError(502, 'The assistant is unavailable right now.');
    }

    console.error('LLM request failed:', (error as Error)?.message?.slice(0, 200));
    return new AppError(502, 'The assistant is unavailable right now. Please try again.');
  }
}

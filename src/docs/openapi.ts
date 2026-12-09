import { config } from '../config/app.config';

// Hand-written OpenAPI 3.0 spec. Keep it in sync with the routes/controllers.

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const jsonBody = (schema: object, required = true) => ({
  required,
  content: { 'application/json': { schema } },
});

const ok = (description: string, schema: object) => ({
  description,
  content: { 'application/json': { schema } },
});

const error = (description: string) => ({
  description,
  content: { 'application/json': { schema: ref('Error') } },
});

const success = (extra: Record<string, object> = {}) => ({
  type: 'object',
  properties: { success: { type: 'boolean', example: true }, ...extra },
});

const message = (example: string) => ({ type: 'string', example });

const idParam = (description: string) => ({
  name: 'id',
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', format: 'uuid' },
});

const authed = [{ bearerAuth: [] }];

export const openApiSpec = {
  openapi: '3.0.3',
  info: {
    title: 'Chronos API',
    version: '1.0.0',
    description:
      'Backend for Chronos: calendar events, mock restaurant bookings and an AI assistant. ' +
      'Log in via `/auth/login`, then click **Authorize** and paste the returned token.',
  },
  servers: [{ url: `http://localhost:${config.port}`, description: 'Local development' }],
  tags: [
    { name: 'Auth' },
    { name: 'Users' },
    { name: 'Events' },
    { name: 'Restaurants' },
    { name: 'Bookings' },
    { name: 'AI' },
    { name: 'System' },
  ],
  components: {
    securitySchemes: {
      bearerAuth: { type: 'http', scheme: 'bearer', bearerFormat: 'JWT' },
    },
    schemas: {
      Error: {
        type: 'object',
        properties: {
          success: { type: 'boolean', example: false },
          message: { type: 'string', example: 'Something went wrong' },
        },
      },
      Token: success({ token: { type: 'string', description: 'JWT access token' } }),
      User: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', nullable: true, example: 'Maya Chen' },
          email: { type: 'string', format: 'email' },
          googleId: { type: 'string', nullable: true },
          hasPassword: {
            type: 'boolean',
            description: 'False for accounts that only use Google. Their email cannot be changed, so hide the password field.',
          },
          avatarUrl: {
            type: 'string',
            nullable: true,
            example: '/users/me/avatar?v=1764406256000',
            description:
              'Path of the profile picture, relative to the API address (null when there is none). Fetch it with the bearer token; `v` changes when the picture does.',
          },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      EventBookingSummary: {
        type: 'object',
        nullable: true,
        description: 'The booking this event was created for, if any',
        properties: {
          id: { type: 'string', format: 'uuid' },
          type: { type: 'string', enum: ['RESTAURANT', 'HOTEL', 'FLIGHT'] },
          status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          confirmationId: { type: 'string', example: 'CHR-7K2P9' },
          cancellableUntil: { type: 'string', format: 'date-time', nullable: true, description: 'Last moment the booking can be cancelled (1 hour before it starts)' },
          canCancel: { type: 'boolean', description: 'Confirmed and not past `cancellableUntil`. When false, deleting the event is blocked while the booking is upcoming.' },
        },
      },
      EventDetail: {
        allOf: [ref('Event'), { type: 'object', properties: { booking: ref('EventBookingSummary') } }],
      },
      EventUpdate: {
        type: 'object',
        description:
          'Send only the fields to change. `null` or an empty string clears description and location; `null` clears the reminder.',
        properties: {
          title: { type: 'string', example: 'Team lunch' },
          description: { type: 'string', nullable: true },
          location: { type: 'string', nullable: true },
          category: ref('EventCategory'),
          startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time', description: 'Must be after startTime' },
          reminderMinutes: { type: 'integer', nullable: true, minimum: 0, maximum: 10080 },
        },
      },
      ProfileUpdate: {
        type: 'object',
        description: 'Send a name, an email, or both.',
        properties: {
          name: { type: 'string', example: 'Maya Chen' },
          email: { type: 'string', format: 'email' },
          currentPassword: {
            type: 'string',
            format: 'password',
            description: 'Required when the email changes (accounts that have a password)',
          },
        },
      },
      Event: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          title: { type: 'string' },
          description: { type: 'string', nullable: true, example: 'Table for 2 · Riverside' },
          location: { type: 'string', nullable: true, example: 'Rua dos Remédios 197, Alfama' },
          category: { $ref: '#/components/schemas/EventCategory' },
          startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time' },
          reminderMinutes: { type: 'integer', nullable: true, description: 'Minutes before startTime to remind the user' },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
        },
      },
      EventCategory: {
        type: 'string',
        enum: ['FLIGHT', 'STAY', 'DINING', 'TRIP', 'OTHER'],
        description: 'Drives the calendar colour dots. Dining events are created automatically for restaurant bookings.',
      },
      EventInput: {
        type: 'object',
        required: ['title', 'startTime', 'endTime'],
        properties: {
          title: { type: 'string', example: 'Team lunch' },
          description: { type: 'string' },
          location: { type: 'string' },
          category: { ...ref('EventCategory'), description: 'Defaults to OTHER' },
          startTime: { type: 'string', format: 'date-time' },
          endTime: { type: 'string', format: 'date-time', description: 'Must be after startTime' },
          reminderMinutes: { type: 'integer', minimum: 0, maximum: 10080 },
        },
      },
      Review: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          authorName: { type: 'string', example: 'Sofia M.' },
          rating: { type: 'integer', minimum: 1, maximum: 5, example: 5 },
          text: { type: 'string', example: 'The octopus was perfectly tender and the terrace at sunset is hard to beat.' },
          createdAt: { type: 'string', format: 'date-time' },
        },
      },
      TimeSlot: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          restaurantId: { type: 'string', format: 'uuid' },
          date: { type: 'string', format: 'date-time' },
          capacity: { type: 'integer', description: 'Total seats' },
          booked: { type: 'integer', description: 'Seats already booked' },
          remaining: { type: 'integer', description: 'capacity - booked' },
          bookable: {
            type: 'boolean',
            description: 'Enough seats for the requested `partySize` (default 1) and the slot is in the future',
          },
        },
      },
      Restaurant: {
        type: 'object',
        properties: {
          id: { type: 'string', format: 'uuid' },
          name: { type: 'string', example: 'Baan Nam Chao Phraya' },
          description: { type: 'string', nullable: true },
          address: { type: 'string', nullable: true },
          neighborhood: { type: 'string', nullable: true, example: 'Bang Rak' },
          city: { type: 'string', nullable: true, example: 'Bangkok' },
          latitude: { type: 'number', nullable: true, example: 13.7236 },
          longitude: { type: 'number', nullable: true, example: 100.5128 },
          cuisine: { type: 'string', nullable: true, example: 'Thai' },
          tags: { type: 'array', items: { type: 'string' }, example: ['Riverside'] },
          popularDishes: { type: 'array', items: { type: 'string' } },
          seatingOptions: { type: 'array', items: { type: 'string' }, example: ['Riverside', 'Indoor', 'Bar'] },
          priceRange: { type: 'integer', minimum: 1, maximum: 4, nullable: true },
          rating: { type: 'number', nullable: true, example: 4.6 },
          reviewCount: { type: 'integer', example: 1200 },
          imageUrl: { type: 'string', nullable: true },
          menu: {
            type: 'array',
            description: 'Dishes on offer. Prices are in Thai baht.',
            items: {
              type: 'object',
              properties: {
                name: { type: 'string' },
                description: { type: 'string' },
                price: { type: 'integer' },
                imageUrl: { type: 'string' },
              },
            },
          },
          opensAt: { type: 'string', nullable: true, example: '11:30', description: 'HH:mm, local to the restaurant' },
          closesAt: { type: 'string', nullable: true, example: '22:30' },
        },
      },
      RestaurantWithSlots: {
        allOf: [
          ref('Restaurant'),
          {
            type: 'object',
            properties: {
              timeSlots: { type: 'array', items: ref('TimeSlot') },
              distanceKm: {
                type: 'number',
                example: 1.4,
                description: 'Straight-line distance from `lat`/`lng`, rounded to 0.1 km. Only present in a "near me" search.',
              },
            },
          },
        ],
      },
      RestaurantBooking: {
        type: 'object',
        properties: {
          restaurantId: { type: 'string', format: 'uuid' },
          timeSlotId: { type: 'string', format: 'uuid' },
          partySize: { type: 'integer' },
          seating: { type: 'string', nullable: true },
          restaurant: ref('Restaurant'),
          timeSlot: ref('TimeSlot'),
        },
      },
      Booking: {
        type: 'object',
        description: 'Shared booking fields. Type-specific details are in the matching nested object.',
        properties: {
          id: { type: 'string', format: 'uuid' },
          userId: { type: 'string', format: 'uuid' },
          type: { type: 'string', enum: ['RESTAURANT', 'HOTEL', 'FLIGHT'] },
          status: { type: 'string', enum: ['CONFIRMED', 'CANCELLED'] },
          confirmationId: { type: 'string', example: 'BK-1A2B3C4D' },
          guestName: { type: 'string', nullable: true },
          guestPhone: { type: 'string', nullable: true },
          specialRequest: { type: 'string', nullable: true },
          cancellableUntil: { type: 'string', format: 'date-time', nullable: true, description: 'Last moment the booking can be cancelled (1 hour before it starts)' },
          canCancel: { type: 'boolean', description: 'Confirmed and not past `cancellableUntil`; use it to show or hide the cancel button' },
          eventId: { type: 'string', format: 'uuid', nullable: true },
          createdAt: { type: 'string', format: 'date-time' },
          updatedAt: { type: 'string', format: 'date-time' },
          event: { ...ref('Event'), nullable: true },
          restaurantBooking: { ...ref('RestaurantBooking'), nullable: true, description: 'Present when type is RESTAURANT' },
        },
      },
      AIAction: {
        type: 'object',
        description: 'A change the assistant proposes. Nothing happens until it is confirmed via /ai/confirm.',
        properties: {
          actionId: { type: 'string', format: 'uuid' },
          type: {
            type: 'string',
            enum: ['create_event', 'cancel_event', 'search_and_book_restaurant', 'cancel_booking'],
          },
          summary: { type: 'string', example: 'Book a table for 2 at Baan Nam Chao Phraya on Fri 28 Nov, 20:00', description: 'Text for the confirm card' },
          status: { type: 'string', enum: ['pending', 'confirmed', 'rejected', 'completed'] },
          expiresAt: { type: 'string', format: 'date-time', description: 'Confirm before this time (15 minutes)' },
          details: {
            type: 'object',
            description: 'Only for search_and_book_restaurant: the table that will be booked',
            properties: {
              restaurantName: { type: 'string', example: 'Baan Nam Chao Phraya' },
              startTime: { type: 'string', format: 'date-time' },
              partySize: { type: 'integer', example: 2 },
              seating: { type: 'string', nullable: true, example: 'Riverside' },
              specialRequest: { type: 'string', nullable: true, example: 'Birthday cake, please' },
              guestPhone: { type: 'string', example: '081 234 5678', description: 'Asked in chat before the table is proposed' },
            },
          },
        },
      },
    },
  },
  paths: {
    '/health': {
      get: {
        tags: ['System'],
        summary: 'Health check',
        responses: {
          200: ok('Service is up', {
            type: 'object',
            properties: {
              status: { type: 'string', example: 'ok' },
              timestamp: { type: 'string', format: 'date-time' },
            },
          }),
        },
      },
    },

    // ---- Auth ----
    '/auth/register': {
      post: {
        tags: ['Auth'],
        summary: 'Create an account with name, email and password',
        description:
          'The account starts unverified and there is no token yet. A 6-digit code is emailed (valid for 15 minutes); ' +
          'confirm it with `/auth/verify-email` to get the token. Signing up again with an email that was never verified ' +
          'replaces that earlier sign-up and sends a new code.',
        requestBody: jsonBody({
          type: 'object',
          required: ['name', 'email', 'password'],
          properties: {
            name: { type: 'string', example: 'Maya Chen' },
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password', description: 'At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol' },
          },
        }),
        responses: {
          201: ok('Account created, code emailed', success({ verificationRequired: { type: 'boolean', example: true } })),
          400: error('Missing or invalid field (e.g. password too weak)'),
          409: error('Email already registered'),
          429: error('Too many sign-ups from this network (10 per hour)'),
        },
      },
    },
    '/auth/login': {
      post: {
        tags: ['Auth'],
        summary: 'Log in with email and password',
        requestBody: jsonBody({
          type: 'object',
          required: ['email', 'password'],
          properties: {
            email: { type: 'string', format: 'email' },
            password: { type: 'string', format: 'password' },
          },
        }),
        responses: {
          200: ok('Logged in', ref('Token')),
          400: error('Missing email or password'),
          401: error('Invalid email or password'),
          403: error('The email is not verified yet. A new code is emailed (at most one a minute); confirm it with `/auth/verify-email`'),
          429: error('Too many failed attempts (10 per 15 minutes per network and per email)'),
        },
      },
    },
    '/auth/verify-email': {
      post: {
        tags: ['Auth'],
        summary: 'Confirm the emailed code and sign in',
        description:
          'Sent after sign-up or after a login that answered 403. The code is 6 digits, valid for 15 minutes, and stops ' +
          'working after 5 wrong guesses (ask for a new one with `/auth/resend-verification`).',
        requestBody: jsonBody({
          type: 'object',
          required: ['email', 'code'],
          properties: {
            email: { type: 'string', format: 'email' },
            code: { type: 'string', example: '482915', description: '6 digits' },
          },
        }),
        responses: {
          200: ok('Verified and logged in', ref('Token')),
          400: error('Wrong code, expired code, or invalid field'),
          409: error('The email is already verified'),
          429: error('Too many wrong codes'),
        },
      },
    },
    '/auth/resend-verification': {
      post: {
        tags: ['Auth'],
        summary: 'Email a new verification code',
        description:
          'Always returns the same response whether or not the email has an unverified account. A new code is not sent ' +
          'if one was sent in the last minute. Only the newest code works.',
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } },
        }),
        responses: {
          200: ok('Request accepted', success({})),
          400: error('Missing or invalid email'),
          429: error('Too many requests (10 per 15 minutes per network, 6 per hour per email)'),
        },
      },
    },
    '/auth/google': {
      post: {
        tags: ['Auth'],
        summary: 'Log in or register with a Google ID token',
        requestBody: jsonBody({
          type: 'object',
          required: ['tokenId'],
          properties: { tokenId: { type: 'string', description: 'Google ID token from the app' } },
        }),
        responses: {
          200: ok('Logged in', ref('Token')),
          400: error('Missing token'),
          401: error('Invalid Google token'),
          429: error('Too many failed attempts'),
        },
      },
    },
    '/auth/logout': {
      post: {
        tags: ['Auth'],
        summary: 'End the current session',
        description:
          'Does not revoke the token; the client should discard it. Use /auth/logout-all to invalidate tokens on the server.',
        responses: { 200: ok('Logged out', success({ message: message('Logged out successfully') })) },
      },
    },
    '/auth/logout-all': {
      post: {
        tags: ['Auth'],
        summary: 'Sign out on every device',
        description:
          'Invalidates every token issued so far, including the one used for this call. The user has to log in again. A password reset does the same.',
        security: authed,
        responses: {
          200: ok('Signed out everywhere', success({ message: message('Logged out on all devices') })),
          401: error('Missing or invalid token'),
        },
      },
    },
    '/auth/forgot-password': {
      post: {
        tags: ['Auth'],
        summary: 'Request a password reset',
        description:
          'Always returns the same response whether or not the email exists. If it does, an email with a link ' +
          '(`RESET_LINK_BASE?token=<token>`, valid for 1 hour) is sent in the background. The app reads the token from the link ' +
          'and sends it to `/auth/reset-password`.',
        requestBody: jsonBody({
          type: 'object',
          required: ['email'],
          properties: { email: { type: 'string', format: 'email' } },
        }),
        responses: {
          200: ok('Request accepted', success({ message: message('If the email exists, a reset link has been sent') })),
          400: error('Missing email'),
          429: error('Too many requests (5 per 15 minutes per network, 3 per hour per email)'),
        },
      },
    },
    '/auth/reset-password': {
      post: {
        tags: ['Auth'],
        summary: 'Set a new password using a reset token',
        description: 'Also signs the account out on every device.',
        requestBody: jsonBody({
          type: 'object',
          required: ['token', 'password'],
          properties: {
            token: { type: 'string' },
            password: { type: 'string', format: 'password', description: 'At least 8 characters, with an uppercase letter, a lowercase letter, a number and a symbol' },
          },
        }),
        responses: {
          200: ok('Password updated', success({ message: message('Password reset successfully') })),
          400: error('Missing fields, or invalid/expired token'),
          429: error('Too many failed attempts'),
        },
      },
    },

    // ---- Users ----
    '/users/me': {
      get: {
        tags: ['Users'],
        summary: "Get the current user's profile",
        security: authed,
        responses: {
          200: ok('Profile', success({ user: ref('User') })),
          401: error('Unauthenticated'),
          404: error('User not found'),
        },
      },
      patch: {
        tags: ['Users'],
        summary: 'Edit name and email',
        description:
          'Changing the email needs `currentPassword`. Google-only accounts cannot change their email. Wrong passwords are rate-limited.',
        security: authed,
        requestBody: jsonBody(ref('ProfileUpdate')),
        responses: {
          200: ok('Updated profile', success({ user: ref('User') })),
          400: error('Nothing to change, invalid email, missing currentPassword, or a Google-only account'),
          401: error('Unauthenticated'),
          403: error('Current password is incorrect'),
          409: error('Email already registered'),
          429: error('Too many failed attempts (10 per 15 minutes)'),
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Delete the account and all its data',
        security: authed,
        responses: {
          200: ok('Account deleted', success({ message: message('Account deleted successfully') })),
          401: error('Unauthenticated'),
        },
      },
    },
    '/users/me/avatar': {
      get: {
        tags: ['Users'],
        summary: 'Download the profile picture',
        description:
          'Needs the bearer token, so load it with an Authorization header (for example the `headers` option of the image component). Supports ETag.',
        security: authed,
        responses: {
          200: {
            description: 'The image',
            content: {
              'image/jpeg': { schema: { type: 'string', format: 'binary' } },
              'image/png': { schema: { type: 'string', format: 'binary' } },
              'image/webp': { schema: { type: 'string', format: 'binary' } },
            },
          },
          401: error('Unauthenticated'),
          404: error('No profile picture'),
        },
      },
      put: {
        tags: ['Users'],
        summary: 'Upload or replace the profile picture',
        description:
          'Multipart form with one file in the field `avatar`: JPEG, PNG or WebP, at most 512 KB. Shrink it in the app first (around 512 px). The file type is checked from its content.',
        security: authed,
        requestBody: {
          required: true,
          content: {
            'multipart/form-data': {
              schema: {
                type: 'object',
                required: ['avatar'],
                properties: { avatar: { type: 'string', format: 'binary' } },
              },
            },
          },
        },
        responses: {
          200: ok('Updated profile (see `avatarUrl`)', success({ user: ref('User') })),
          400: error('No file, or not a JPEG, PNG or WebP image'),
          401: error('Unauthenticated'),
          413: error('Image larger than 512 KB'),
          429: error('Too many uploads (20 per hour)'),
        },
      },
      delete: {
        tags: ['Users'],
        summary: 'Remove the profile picture',
        security: authed,
        responses: {
          200: ok('Removed (also fine if there was none)', success({ message: message('Profile picture removed') })),
          401: error('Unauthenticated'),
        },
      },
    },

    // ---- Events ----
    '/events': {
      get: {
        tags: ['Events'],
        summary: 'List events in a date range',
        security: authed,
        parameters: [
          { name: 'from', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'to', in: 'query', schema: { type: 'string', format: 'date-time' } },
          { name: 'category', in: 'query', schema: ref('EventCategory') },
        ],
        responses: {
          200: ok('Events ordered by start time', success({ events: { type: 'array', items: ref('Event') } })),
          400: error('Invalid date or category'),
          401: error('Unauthenticated'),
        },
      },
      post: {
        tags: ['Events'],
        summary: 'Create an event',
        security: authed,
        requestBody: jsonBody(ref('EventInput')),
        responses: {
          201: ok('Event created', success({ event: ref('Event') })),
          400: error('Missing fields, invalid dates, startTime in the past (5 minutes of slack), or endTime not after startTime'),
          401: error('Unauthenticated'),
        },
      },
    },
    '/events/{id}': {
      get: {
        tags: ['Events'],
        summary: 'Get one event',
        description: 'Includes `booking` when the event was created for a restaurant booking, so the app can link to it.',
        security: authed,
        parameters: [idParam('Event ID')],
        responses: {
          200: ok('The event', success({ event: ref('EventDetail') })),
          401: error('Unauthenticated'),
          404: error('Event not found (or not yours)'),
        },
      },
      patch: {
        tags: ['Events'],
        summary: 'Edit an event',
        description:
          'Send only the fields to change. If the event belongs to a booking, its time, location and category are locked ' +
          '(cancel the booking and book again to move it); title, description and reminder can still change. ' +
          'Sending the current value of a locked field again is accepted. `startTime` can\'t be moved into the past (5 minutes of slack); ' +
          'an old event can still be renamed.',
        security: authed,
        parameters: [idParam('Event ID')],
        requestBody: jsonBody(ref('EventUpdate')),
        responses: {
          200: ok('The updated event', success({ event: ref('EventDetail') })),
          400: error('Nothing to change, invalid value, startTime moved into the past, or endTime not after startTime'),
          401: error('Unauthenticated'),
          404: error('Event not found (or not yours)'),
          409: error("The event belongs to a booking and the time, location or category can't change"),
        },
      },
      delete: {
        tags: ['Events'],
        summary: 'Delete an event',
        description:
          'A plain event is deleted right away. An event that belongs to an **upcoming booking** can only be deleted by ' +
          'cancelling that booking too (seats are released), and the app must confirm this with the user first: show a popup, ' +
          'then repeat the call with `cancelBooking=true`. Without it the call returns 409. ' +
          'It also returns 409 when the booking starts in less than 1 hour (`booking.canCancel` is false in `GET /events/{id}`). ' +
          'Once the booking has started, deleting the event only removes the calendar entry.',
        security: authed,
        parameters: [
          idParam('Event ID'),
          { name: 'cancelBooking', in: 'query', schema: { type: 'boolean', default: false }, description: 'Confirms that the booking behind the event is cancelled too' },
        ],
        responses: {
          200: ok(
            'Event deleted (and the booking cancelled, when `cancelledBookingId` is present)',
            success({
              message: message('Event deleted and booking cancelled'),
              cancelledBookingId: { type: 'string', format: 'uuid', description: 'Only present when a booking was cancelled' },
            }),
          ),
          400: error('cancelBooking is not true or false'),
          401: error('Unauthenticated'),
          403: error('Not your event'),
          404: error('Event not found'),
          409: error('The event has an upcoming booking: `cancelBooking=true` is needed, or the booking can no longer be cancelled (less than 1 hour before it starts)'),
        },
      },
    },

    // ---- Restaurants ----
    '/restaurants': {
      get: {
        tags: ['Restaurants'],
        summary: 'Search restaurants with open slots (optionally near the user)',
        description:
          'Only restaurants with at least one bookable slot are returned, best rated first. ' +
          'Each restaurant carries only the slots that match the filters. ' +
          '**Where to search:** a `location` the user typed or picked wins; otherwise the user\'s position (`lat`, `lng`) is used; ' +
          'with neither, all restaurants are searched. ' +
          'With only `lat` and `lng`, restaurants within `radiusKm` are returned, nearest first, each with a `distanceKm`; ' +
          'restaurants without coordinates are left out. ' +
          'With a `location`, only restaurants matching it are returned and `radiusKm` is ignored; if `lat` and `lng` are also sent, ' +
          'each result gets a `distanceKm` and the nearest come first (restaurants without coordinates last). ' +
          'Without `lat` and `lng`, the order is best rated first.',
        security: authed,
        parameters: [
          { name: 'date', in: 'query', schema: { type: 'string', format: 'date' }, description: 'Defaults to all upcoming slots' },
          { name: 'time', in: 'query', schema: { type: 'string', example: '19:30' }, description: 'HH:mm. Keeps slots within 90 minutes of it.' },
          { name: 'partySize', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 20 }, description: 'Only slots with at least this many seats left' },
          { name: 'price', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 4 } },
          { name: 'location', in: 'query', schema: { type: 'string', example: 'Bang Rak, Bangkok' }, description: 'A place the user typed or picked. Matches neighbourhood, city or address, ignoring case and spaces (`Laksi` finds `Lak Si`); every comma-separated part must match. Takes priority over `lat`/`lng` as the search area. An empty value is ignored.' },
          { name: 'matchName', in: 'query', schema: { type: 'boolean', default: false }, description: 'With `true`, a restaurant whose name contains the `location` text matches too (same rules for case and spaces), for a search box that takes an area or a name.' },
          { name: 'lat', in: 'query', schema: { type: 'number', minimum: -90, maximum: 90, example: 13.7563 }, description: 'The user\'s current latitude. Used as the search centre when no `location` is given. Send together with `lng`.' },
          { name: 'lng', in: 'query', schema: { type: 'number', minimum: -180, maximum: 180, example: 100.5018 }, description: 'User longitude. Send together with `lat`.' },
          { name: 'radiusKm', in: 'query', schema: { type: 'number', minimum: 0.1, maximum: 200, default: 30 }, description: 'Search radius around `lat`/`lng` in km (default 30). Needs `lat` and `lng`. Ignored when `location` is given.' },
          { name: 'tag', in: 'query', schema: { type: 'array', items: { type: 'string' }, example: ['Thai', 'Riverside'] }, style: 'form', explode: false, description: 'Filter chips, matched case-insensitively against cuisine and tags. All must match. Comma-separated or repeated.' },
        ],
        responses: {
          200: ok('Matching restaurants', success({ restaurants: { type: 'array', items: ref('RestaurantWithSlots') } })),
          400: error('Invalid date or number, `lat` without `lng`, or `radiusKm` without `lat`/`lng`'),
          401: error('Unauthenticated'),
        },
      },
    },
    '/restaurants/{id}': {
      get: {
        tags: ['Restaurants'],
        summary: 'Get one restaurant',
        security: authed,
        parameters: [idParam('Restaurant ID')],
        responses: {
          200: ok('Restaurant details', success({ restaurant: ref('Restaurant') })),
          401: error('Unauthenticated'),
          404: error('Restaurant not found'),
        },
      },
    },
    '/restaurants/{id}/reviews': {
      get: {
        tags: ['Restaurants'],
        summary: 'List guest reviews',
        description:
          'Mock reviews, a sample rather than every review: `total` is how many exist here, and can be lower than the ' +
          "restaurant's headline `reviewCount`. Page through them with `limit` and `offset`.",
        security: authed,
        parameters: [
          idParam('Restaurant ID'),
          { name: 'limit', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 50, default: 10 }, description: 'Reviews per page' },
          { name: 'offset', in: 'query', schema: { type: 'integer', minimum: 0, default: 0 }, description: 'How many reviews to skip' },
          {
            name: 'sort',
            in: 'query',
            schema: { type: 'string', enum: ['newest', 'highest', 'lowest'], default: 'newest' },
            description: 'newest first (default), highest rated first, or lowest rated first',
          },
        ],
        responses: {
          200: ok(
            'A page of reviews',
            success({
              reviews: { type: 'array', items: ref('Review') },
              total: { type: 'integer', description: 'All reviews of this restaurant', example: 8 },
              limit: { type: 'integer', example: 10 },
              offset: { type: 'integer', example: 0 },
            }),
          ),
          400: error('Invalid limit, offset or sort'),
          401: error('Unauthenticated'),
          404: error('Restaurant not found'),
        },
      },
    },
    '/restaurants/{id}/slots': {
      get: {
        tags: ['Restaurants'],
        summary: 'List time slots for one restaurant',
        security: authed,
        parameters: [
          idParam('Restaurant ID'),
          { name: 'date', in: 'query', schema: { type: 'string', format: 'date' } },
          { name: 'partySize', in: 'query', schema: { type: 'integer', minimum: 1, maximum: 20 }, description: 'Used to compute `bookable` (default 1)' },
        ],
        responses: {
          200: ok('Slots, including full ones (`bookable` = false)', success({ slots: { type: 'array', items: ref('TimeSlot') } })),
          400: error('Invalid date or number'),
          401: error('Unauthenticated'),
          404: error('Restaurant not found'),
        },
      },
    },

    '/restaurants/{id}/bookings': {
      post: {
        tags: ['Restaurants', 'Bookings'],
        summary: 'Book a time slot at a restaurant',
        description:
          'Claims `partySize` seats. Adds a calendar event unless `addToSchedule` is false. ' +
          'Returns HTTP 200 with `soldOut: true` when not enough seats are left.',
        security: authed,
        parameters: [idParam('Restaurant ID')],
        requestBody: jsonBody({
          type: 'object',
          required: ['timeSlotId', 'partySize', 'guestName'],
          properties: {
            timeSlotId: { type: 'string', format: 'uuid' },
            partySize: { type: 'integer', minimum: 1, maximum: 20, example: 2 },
            guestName: { type: 'string', example: 'Maya Chen' },
            guestPhone: { type: 'string', example: '+66 81 234 5678' },
            specialRequest: { type: 'string', example: 'Anniversary — window table' },
            seating: { type: 'string', example: 'Riverside', description: "Must be one of the restaurant's `seatingOptions`" },
            addToSchedule: { type: 'boolean', default: true },
            reminderMinutes: { type: 'integer', minimum: 0, maximum: 10080, example: 60, description: 'Reminder on the calendar event' },
          },
        }),
        responses: {
          201: ok('Booked', success({ booking: ref('Booking'), event: { ...ref('Event'), nullable: true, description: 'Null when addToSchedule is false' } })),
          200: ok('Sold out', {
            type: 'object',
            properties: {
              success: { type: 'boolean', example: false },
              message: { type: 'string', example: 'Sold out' },
              soldOut: { type: 'boolean', example: true },
            },
          }),
          400: error('Invalid field, unknown seating option, slot in the past, or slot belongs to another restaurant'),
          401: error('Unauthenticated'),
          404: error('Restaurant or slot not found'),
        },
      },
    },

    // ---- Bookings ----
    '/bookings': {
      get: {
        tags: ['Bookings'],
        summary: "List the user's bookings (all types)",
        description: 'Newest first, including cancelled ones (check `status`).',
        security: authed,
        responses: {
          200: ok('Bookings', success({ bookings: { type: 'array', items: ref('Booking') } })),
          401: error('Unauthenticated'),
        },
      },
    },
    '/bookings/{id}': {
      delete: {
        tags: ['Bookings'],
        summary: 'Cancel a booking',
        description:
          'Sets the status to CANCELLED (the record is kept), releases the slot and removes the linked calendar event. ' +
          'Only possible until 1 hour before the booking starts (`cancellableUntil`, `canCancel`).',
        security: authed,
        parameters: [idParam('Booking ID')],
        responses: {
          200: ok('Cancelled', success({ message: message('Booking cancelled successfully') })),
          401: error('Unauthenticated'),
          403: error('Not your booking'),
          404: error('Booking not found'),
          409: error('Already cancelled, or less than 1 hour before it starts'),
        },
      },
    },

    // ---- AI ----
    '/ai/chat': {
      post: {
        tags: ['AI'],
        summary: 'Send a message to the assistant',
        description:
          'The assistant only handles the user\'s calendar and restaurant bookings (powered by Gemini). ' +
          'Anything else gets a fixed refusal plus example suggestions. ' +
          'Read-only requests (what is on my schedule) are answered immediately. ' +
          'Changes come back as a `pendingAction` that must be confirmed via `/ai/confirm`. ' +
          'Limited to 8 messages per minute and 150 per day per user.',
        security: authed,
        requestBody: jsonBody({
          type: 'object',
          required: ['message'],
          properties: {
            message: { type: 'string', maxLength: 500, example: 'Book me a table for 2 tomorrow at 8pm' },
            timezone: { type: 'string', example: 'Asia/Bangkok', description: "IANA time zone of the device; defaults to UTC. Used to resolve words like 'tomorrow'." },
            history: {
              type: 'array',
              maxItems: 20,
              description: 'Recent messages, oldest first. Only the last 6 are used.',
              items: {
                type: 'object',
                required: ['role', 'text'],
                properties: {
                  role: { type: 'string', enum: ['user', 'assistant'] },
                  text: { type: 'string', maxLength: 1000 },
                },
              },
            },
          },
        }),
        responses: {
          200: ok('Assistant reply', success({
            reply: { type: 'string', description: 'Text to show in the chat bubble' },
            pendingAction: { ...ref('AIAction'), nullable: true, description: 'Show as a confirm card when present' },
            suggestions: { type: 'array', items: { type: 'string' }, description: 'Quick-reply chips' },
          })),
          400: error('Invalid message (empty or over 500 characters)'),
          401: error('Unauthenticated'),
          429: error('Rate limit reached, or the AI provider is busy'),
          502: error('The assistant is unavailable'),
          503: error('The assistant is not configured (no API key)'),
        },
      },
    },
    '/ai/confirm': {
      post: {
        tags: ['AI'],
        summary: 'Confirm or reject a pending AI action',
        security: authed,
        requestBody: jsonBody({
          type: 'object',
          required: ['actionId', 'confirm'],
          properties: {
            actionId: { type: 'string', format: 'uuid' },
            confirm: { type: 'boolean', description: 'true to execute, false to reject' },
          },
        }),
        responses: {
          200: ok('Action executed or rejected', success({
            message: message('Action completed'),
            result: { type: 'object', additionalProperties: true, description: 'Present when executed' },
            action: { ...ref('AIAction'), description: 'Present when rejected' },
          })),
          400: error('Missing fields, or already processed'),
          401: error('Unauthenticated'),
          403: error('Not your action'),
          404: error('Action not found'),
          409: error('The table was just taken'),
          410: error('The action expired (15 minutes)'),
        },
      },
    },
  },
};

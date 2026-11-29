# Chronos Backend

Backend service for **Chronos**, a mobile app that combines a calendar with 
booking and an AI assistant. 

## What it does

- **Authentication:** registration with email or Google, login with hashed passwords and session tokens, reset password.
- **Schedule:** stores each user's calendar events.
- **Booking:** mock restaurant inventory with time-slot availability.
  Bookings return a confirmation ID, or a "sold out" result when no slot is left.
- **AI assistant (Gemini):** answers only about the user's calendar and
  restaurant bookings and supports these actions: `get_schedule`,
  `create_event`, `cancel_event`, `search_and_book_restaurant` and `cancel_booking`.

## Tech stack

| Part | Choice |
|---|---|
| Runtime | Node.js |
| Language | TypeScript |
| Framework | Express |
| Database | PostgreSQL |
| Auth | bcrypt (password hashing) + JWT |
| AI | Google Gemini with function calling |

## Data model

| Table | Purpose |
|---|---|
| `users` | Name, email, hashed password (empty for Google-only accounts), Google ID |
| `password_reset_tokens` | Hashed single-use reset tokens with expiry |
| `events` | User calendar events: title, location, category (`FLIGHT`/`STAY`/`DINING`/`TRIP`/`OTHER`), optional reminder |
| `restaurants` | Seeded mock data: description, neighbourhood/city, cuisine and tags, rating, opening hours, seating options |
| `time_slots` | Seat capacity and seats booked per restaurant and time |
| `bookings` | Shared booking record for every type (`RESTAURANT`, later `HOTEL`/`FLIGHT`): user, type, status (`CONFIRMED`/`CANCELLED`), confirmation ID, linked event |
| `restaurant_bookings` | Restaurant-specific details of a booking (restaurant, time slot, party size, seating) |

## API endpoints

Interactive docs (Swagger UI) are served at `/docs` and the raw OpenAPI JSON at
`/docs/openapi.json`. They are on in development and off in production unless
`ENABLE_DOCS=true`. The spec lives in `src/docs/openapi.ts`; update it when you
change a route. To call protected endpoints, log in via `/auth/login`, click
**Authorize** and paste the token.

### Authentication

| Method | Endpoint | Description |
|---|---|---|
| POST | `/auth/register` | Create an account with name, email and password (min 8 characters, with a number) |
| POST | `/auth/login` | Log in with email and password, returns a token |
| POST | `/auth/google` | Log in or register with a Google ID token from the app |
| POST | `/auth/logout` | End the current session |
| POST | `/auth/forgot-password` | Send a reset link or code to the email |
| POST | `/auth/reset-password` | Set a new password using the reset token |

### User

| Method | Endpoint | Description |
|---|---|---|
| GET | `/users/me` | Get the current user's profile (includes `avatarUrl`, `hasPassword`) |
| PATCH | `/users/me` | Edit name and email (changing the email needs `currentPassword`) |
| GET | `/users/me/avatar` | Download the profile picture |
| PUT | `/users/me/avatar` | Upload or replace it (multipart field `avatar`, JPEG/PNG/WebP, max 512 KB) |
| DELETE | `/users/me/avatar` | Remove the profile picture |
| DELETE | `/users/me` | Delete the account and all its data |

### Events

| Method | Endpoint | Description |
|---|---|---|
| GET | `/events?from=&to=&category=` | List events in a date range, optionally by category |
| POST | `/events` | Create an event (title, times, optional location, category, reminder) |
| GET | `/events/:id` | Get one event (with its booking, if any) |
| PATCH | `/events/:id` | Edit an event; time, place and category are locked while a booking owns it |
| DELETE | `/events/:id` | Cancel (delete) an event |

### Restaurants

| Method | Endpoint | Description |
|---|---|---|
| GET | `/restaurants?date=&time=&partySize=&price=&location=&tag=` | Search restaurants with open slots (`tag` = filter chips such as `Portuguese,Riverside`) |
| GET | `/restaurants/:id` | Restaurant details |
| GET | `/restaurants/:id/slots?date=&partySize=` | List time slots, with seats `remaining` and whether each is `bookable` |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/bookings` | List the user's bookings of every type (cancelled ones have `status: CANCELLED`) |
| DELETE | `/bookings/:id` | Cancel a booking; keeps the record, releases the slot and removes its event |
| POST | `/restaurants/:id/bookings` | Book seats at a slot (party size, guest details, optional seating and special request); optionally adds a calendar event, or returns "sold out" |

Listing and cancelling are generic. Each booking type has its own create
endpoint and detail table, so hotels and flights can be added the same way.

### AI assistant

| Method | Endpoint | Description |
|---|---|---|
| POST | `/ai/chat` | Send a message; returns a reply and, if needed, a pending action |
| POST | `/ai/confirm` | Confirm or reject a pending action proposed by the AI |

Actions that change data (`create_event`, `cancel_event`,
`search_and_book_restaurant`, `cancel_booking`) are never executed until the
user confirms them (within 15 minutes). `get_schedule` is read-only and runs immediately.

**Keeping the assistant in scope**

- The model must answer by calling one of a fixed set of functions (the five
  actions plus `reply`, `ask_clarification` and `out_of_scope`); it cannot
  write free text on its own.
- If it calls `out_of_scope` (or anything unexpected), the server ignores its
  text and returns a fixed refusal with example suggestions.
- Every argument the model produces is validated, and only the first function
  call of a message is used.
- Messages are limited to 500 characters, history to the last 6 messages, and
  each user to 8 messages per minute and 150 per day.
- The model sees only upcoming event/booking ids, times and titles, never
  descriptions, locations, emails or phone numbers.

| AI action | Uses |
|---|---|
| `get_schedule` | `GET /events` |
| `create_event` | `POST /events` |
| `cancel_event` | `DELETE /events/:id` |
| `search_and_book_restaurant` | `GET /restaurants`, `POST /restaurants/:id/bookings` |
| `cancel_booking` | `DELETE /bookings/:id` |

## Security

- Passwords are hashed with bcrypt and never stored as plain text.
- Google login verifies the ID token on the server before issuing a session.
- Reset tokens are random, stored hashed, single-use and expire after a short
  time. `/auth/forgot-password` returns the same response whether or not the
  email exists.
- Every query on `events` and `bookings` filters by the authenticated user's
  ID, so users can only read and change their own data.
- Booking and cancelling run inside database transactions, so two users cannot
  take the last slot and cancelled slots are released correctly.
- Inputs are validated. Login, sign-up, Google login and password reset are
  rate-limited per network (IP) and, for login and reset requests, per email
  address; the AI assistant is limited per user. Behind a proxy (Render, Azure)
  set `TRUST_PROXY=1` so the limits see the real client IP.
- Sessions are JWTs that carry a `tokenVersion`. Resetting the password or
  calling `POST /auth/logout-all` changes it, so every earlier token stops
  working. Tokens of deleted accounts are rejected too.
- Unexpected server errors return a generic message; details stay in the
  server log. CORS only allows the origins in `CORS_ORIGINS` (none in
  production by default; a native app does not need CORS).
- HTTPS is not handled by this app: terminate it at the host (Render and Azure
  App Service do this) and turn on "HTTPS only".
- Secrets are environment variables and are never committed.
- Passwords and message content are not logged. Outside production, the
  password reset token is printed to the console because emails are not sent yet.
- Only the minimum data needed is sent to the AI service.
  
## Limitations

- Restaurant data is mock; there are no real suppliers or payments.
- Free hosting tiers may sleep or limit the database when idle.
- Not professionally security-audited.
  
## Getting started

1. Clone the repository and run `npm install`.
2. Copy `.env.example` to `.env` and fill in your values:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `LLM_API_KEY`
   - `GOOGLE_CLIENT_ID`
   - `SMTP_HOST`, `SMTP_USER`, `SMTP_PASS` (or your email service key)
3. Create the tables and seed data:
   `npm run db:setup`
4. Start the server:
   `npm run dev`

## Related

- Mobile app repository: `[link]`

## Authors

`Nang Lao Morn`, `Hsu Lei Hnin`
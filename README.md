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
| `restaurants` | Seeded mock data (Bangkok): description, neighbourhood/city, coordinates, cuisine and tags, rating, opening hours, seating options |
| `reviews` | Seeded mock guest reviews per restaurant (author name, 1–5 stars, text, date) |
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
| POST | `/auth/register` | Create an account with name, email and password (min 8 characters, with upper and lower case letters, a number and a symbol) |
| POST | `/auth/login` | Log in with email and password, returns a token |
| POST | `/auth/google` | Log in or register with a Google ID token from the app |
| POST | `/auth/logout` | End the current session |
| POST | `/auth/forgot-password` | Email a reset link (`RESET_LINK_BASE?token=...`) that is valid for 1 hour |
| POST | `/auth/reset-password` | Set a new password using the token from the link |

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
| POST | `/events` | Create an event (title, times, optional location, category, reminder). `startTime` can't be in the past (5 minutes of slack) |
| GET | `/events/:id` | Get one event (with its booking, if any) |
| PATCH | `/events/:id` | Edit an event; time, place and category are locked while a booking owns it, and `startTime` can't be moved into the past |
| DELETE | `/events/:id` | Delete an event. If it belongs to an upcoming booking the booking is cancelled too, which needs `?cancelBooking=true` (the app asks the user first) |

### Restaurants

| Method | Endpoint | Description |
|---|---|---|
| GET | `/restaurants?date=&time=&partySize=&price=&location=&matchName=&tag=&lat=&lng=&radiusKm=` | Search restaurants with open slots (`tag` = filter chips such as `Thai,Riverside`). A typed/picked `location` wins; otherwise `lat` and `lng` (the phone's GPS position) are the centre: restaurants within `radiusKm` (default 30), nearest first, with `distanceKm`. With both, `location` filters and the GPS position only sorts and adds `distanceKm`. With `matchName=true`, `location` also matches restaurant names |
| GET | `/restaurants/:id` | Restaurant details |
| GET | `/restaurants/:id/reviews?limit=&offset=&sort=` | Guest reviews, paged; `sort` is `newest` (default), `highest` or `lowest` |
| GET | `/restaurants/:id/slots?date=&partySize=` | List time slots, with seats `remaining` and whether each is `bookable` |

### Bookings

| Method | Endpoint | Description |
|---|---|---|
| GET | `/bookings` | List the user's bookings of every type (cancelled ones have `status: CANCELLED`) |
| DELETE | `/bookings/:id` | Cancel a booking; keeps the record, releases the slot and removes its event. Not possible in the last hour before it starts (`canCancel` is false) |
| POST | `/restaurants/:id/bookings` | Book seats at a slot (party size, guest details, optional seating and special request); optionally adds a calendar event, or returns "sold out" |

**Cancelling:** a booking can be cancelled until 1 hour before it starts (`cancellableUntil`; each booking
also carries `canCancel`). Deleting the calendar event of an upcoming booking cancels the booking too, so the
app should show a confirmation popup and then call `DELETE /events/:id?cancelBooking=true`. Once the booking
has started, deleting the event only removes the calendar entry. The AI assistant follows the same rules.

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
  password reset link is printed to the console only when `RESEND_API_KEY` is not set. In production the token is never logged, only emailed.
- Only the minimum data needed is sent to the AI service.
  
## Limitations

- Menus and photos are copied from the [Fake Restaurant API](https://fakerestaurantapi.runasp.net)
  (`prisma/mock-menus.ts`). The photos load from its server, so they disappear if it is down. Its
  dishes are mostly Indian, so some cuisines only have loosely matching ones.
- Restaurant data is mock: 52 made-up restaurants in Bangkok (all with sample reviews), defined in
  `prisma/mock-restaurants.ts` and loaded by `npm run db:seed`. Most are in the test areas (Khet Don Mueang,
  Khet Bang Khen, Khet Lak Si, Siam, Sukhumvit and Bang Na); other areas have one or two. The seed creates
  2 slots a day from 6 to 12 December 2026 (`FIRST_SLOT_DAY` and `LAST_SLOT_DAY` in `prisma/seed.ts`), so
  change those dates and re-run it for other days. Re-running also removes mock restaurants that were
  dropped from the list, unless someone has booked them. There are no real suppliers or payments.
- "Near me" uses the position the app sends with the request. The server does not store it.
- Free hosting tiers may sleep or limit the database when idle.
- Not professionally security-audited.
  
## Getting started

1. Clone the repository and run `npm install`.
2. Copy `.env.example` to `.env` and fill in your values:
   - `DATABASE_URL`
   - `JWT_SECRET`
   - `LLM_API_KEY`
   - `GOOGLE_CLIENT_ID`
   - `RESEND_API_KEY`, `MAIL_FROM` and `RESET_LINK_BASE` for password reset emails (see below)
3. Create the tables and seed data:
   `npm run db:setup`
4. Start the server:
   `npm run dev`

## Password reset email

Emails are sent through [Resend](https://resend.com) over HTTPS, so they work on hosts that block SMTP.

1. Create a Resend API key and set `RESEND_API_KEY`.
2. Set `RESET_LINK_BASE` to the address your app opens, such as its deep link
   (`chronos://reset-password`). The email links to `RESET_LINK_BASE?token=<token>`, and the app
   sends that token to `POST /auth/reset-password`.
3. `MAIL_FROM` defaults to `onboarding@resend.dev`, which Resend only lets you send to **your own
   Resend account email**. To email other users, verify a domain in Resend and set
   `MAIL_FROM="Chronos <noreply@yourdomain.com>"`.

## Gemini relay (production)

Gemini decides "where the user is" from the IP address of the server that calls it, not from the
phone. It refused calls from the Render Singapore server with "User location is not supported for the
API use", so production sends Gemini calls through a small relay in `gemini-proxy/` that runs in a US
region. Everything else (database, API, app) stays on Render Singapore.

The relay only accepts `POST` requests for `models/<model>:generateContent` (or `countTokens`) that carry
the shared secret, so it can't be used as an open proxy. The Gemini API key stays on Render and is
passed through; Vercel never stores it.

1. Generate a secret: `openssl rand -hex 32`.
2. Deploy the relay with the environment variable `PROXY_SECRET` set to that secret, either:
   - **Render** (what we use): a new Web Service from this repository with Region **Oregon** (or any
     US region), Root Directory `gemini-proxy`, Build Command `npm install`, Start Command `npm start`
     and Health Check Path `/health`. On the free plan it sleeps after 15 idle minutes and takes up to a
     minute to wake, so the first AI message after a pause is slow; open `/health` before a demo.
   - **Vercel**: a new project with Root Directory `gemini-proxy` and no build settings. It runs in
     Washington, D.C. (`iad1`, set in `vercel.json`) and doesn't sleep.
3. On the backend service, set `LLM_PROXY_URL` to the relay's address plus `/api/gemini`
   (e.g. `https://chronos-gemini-proxy.onrender.com/api/gemini`) and `LLM_PROXY_SECRET` to the same
   secret, then redeploy.

Locally, leave `LLM_PROXY_URL` empty to call Gemini directly.

## Related

- Mobile app repository: `[link]`

## Authors

`Nang Lao Morn`, `Hsu Lei Hnin`
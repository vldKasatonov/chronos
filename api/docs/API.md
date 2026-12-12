# Chronos API

Base URL: `/api`. Auth: `Authorization: Bearer <accessToken>` (except `/auth/*`, `/holidays/countries`, `/health`).
Errors: `{ "error": "message" }` or, for validation, `{ "errors": [zod issues] }`. All field names are `snake_case`.

## Conventions
- **Time** is UTC ISO 8601. Timed events: `2026-12-24T18:00:00+01:00` / `...Z`. All-day events: plain dates `2026-12-24`
  (stored as `00:00:00.000Z` of the first day .. `23:59:59.999Z` of the last day, both days included). Use the UTC date part for all-day events on the client.
- **Colors** are `#rrggbb`. Event `color` in a response is always set: own color of the event, else the color of the calendar.
- **Roles** in a calendar: `owner` (everything, any event), `editor` (creates events, changes only own), `viewer` (read only).
- A calendar the user is not a member of is answered with `404`, not `403`.

## Auth / user
| Method | Path | Notes |
|---|---|---|
| POST | `/auth/sign-up` | body: `first_name, last_name, username, email, password, region` (**region** = ISO 3166-1 alpha-2, e.g. `UA`). Creates the main calendar. |
| POST | `/auth/sign-in` | body: `identifier` (username **or** email; `username` still works) + `password` |
| GET | `/users/me` | |
| PATCH | `/users/me` | any of `first_name, last_name, region, email_notifications` (turns reminder emails on/off) |

## Holidays
Holidays are **not stored as calendar data**: the API asks Nager.Date (`HOLIDAYS_API_URL`), caches a country+year in MongoDB for 30 days and
serves it to the client. Only nationwide public holidays are returned. If the external API is down, cached (even outdated) data is used, otherwise the list is empty - requests never fail because of it.

| Method | Path | Notes |
|---|---|---|
| GET | `/holidays/countries` | public, for the registration form: `[{ code, name }]` |
| GET | `/holidays?year=2026&country=UA` | auth; defaults: current year, region of the user |

## Calendars
| Method | Path | Notes |
|---|---|---|
| GET | `/calendars` | all calendars of the user, **the last item is the virtual holidays calendar** (`id: "holidays"`, `type: "holidays"`, `is_readonly: true`) |
| POST | `/calendars` | `name, color, description?` |
| GET | `/calendars/:id` | with `members` (and `pending_invites` for the owner) |
| PATCH | `/calendars/:id` | owner: `name, description, color` |
| DELETE | `/calendars/:id` | owner, not the main one. Deletes its events. |
| PATCH | `/calendars/:id/visibility` | `{ is_hidden }` - personal setting; works for `holidays` too; the owner can't hide the main calendar |
| POST | `/calendars/:id/members` | owner: `{ email, role: "editor" \| "viewer" }`. Unknown email -> pending invite, accepted after the email is verified. Sends an email. |
| PATCH | `/calendars/:id/members/:userId` | owner: `{ role }` |
| DELETE | `/calendars/:id/members/:userId` | owner removes anybody; a member can remove himself |
| DELETE | `/calendars/:id/invites/:email` | owner cancels a pending invite |

## Events
Categories: `arrangement` (default duration 1 h), `reminder` (a moment, `end_at = start_at`, no attendees), `task` (`is_completed`).

| Method | Path | Notes |
|---|---|---|
| GET | `/events?from=&to=&calendars=&categories=&q=` | see below |
| POST | `/events` | `title, start_at` required. `calendar_id` omitted -> main calendar (quick create). Optional: `category, end_at, is_all_day, description, location, color, reminders[] (minutes before), attendees[] (emails)` |
| GET | `/events/:id` | |
| PATCH | `/events/:id` | any field, plus `is_completed` (tasks), `calendar_id` (move). Changing only `start_at` keeps the duration. |
| DELETE | `/events/:id` | |
| POST | `/events/:id/share` | creates (or returns) the public link of the event. Not for reminders. Who may edit the event. |
| DELETE | `/events/:id/share` | switches the link off |
| GET / POST | `/events/:id/messages` | chat of the event, see "Chat" |
| POST | `/events/:id/attendees` | `{ emails: [] }` - invites by email |
| DELETE | `/events/:id/attendees/:email` | |
| PATCH | `/events/:id/rsvp` | invited user: `{ status: "accepted" \| "declined" \| "pending" }` |

### `GET /events` - one request for the calendar view
- `from` + `to` (dates or date-times, max 400 days; a date-only `to` includes that whole day). Returns events of the visible calendars **and national holidays** (`source: "holidays"`, `is_readonly: true`, `calendar_id: "holidays"`).
- `calendars=<id>,<id>,holidays` - explicit selection. Without it: every calendar the user has not hidden, holidays unless hidden.
- `categories=task,reminder` - filter of the user's events (holidays are controlled with `calendars`).
- `q=text` - search in title/description/location (holidays: title). Without `from/to` it searches all calendars (hidden ones too), at most 100 results.
- Events the user is invited to are included together with the main calendar (`my_status`: `pending/accepted/...`); declined ones disappear.

## Notifications (email + push)
Every event can have `reminders: [minutes before start]` (max 5, up to 28 days). An event of the `reminder` category without offsets
gets `[0]` and notifies at its start. A scheduler (every `REMINDERS_INTERVAL_MS`, default 60 s) sends the due reminders **once**
(the claim is atomic, so several API instances do not duplicate them) by:
- **email** to the creator and to the registered attendees who did not decline (a user can turn it off: `PATCH /users/me { email_notifications: false }`);
- **web push** to every browser the user subscribed.

Reminders that are already in the past when the event is created or moved are skipped, a moved event gets its reminders again.
Invitations (to an event or a calendar) are also sent as a push to registered users, besides the email.
Times of all-day events are counted from 00:00 UTC of the first day.

| Method | Path | Notes |
|---|---|---|
| GET | `/notifications/push/public-key` | VAPID public key for `pushManager.subscribe`; 503 when push is not configured |
| POST | `/notifications/push/subscriptions` | body: `{ endpoint, keys: { p256dh, auth } }` from `subscription.toJSON()` |
| DELETE | `/notifications/push/subscriptions` | body: `{ endpoint }` |

The service worker receives JSON: `{ title, body, event_id, url }`. Setup: `npx web-push generate-vapid-keys`, put the keys in `.env` (`VAPID_*`).

## Chat of an event
Everybody who can read an event (calendar members and attendees) can talk in its chat. Messages are saved through REST and delivered live through Socket.IO.

| Method | Path | Notes |
|---|---|---|
| GET | `/events/:id/messages?limit=50&before=<messageId>` | the newest `limit` (max 100) messages, oldest first, `{ messages, has_more }`. `before` loads the previous page. |
| POST | `/events/:id/messages` | `{ text }` (1..1000), returns the message |

Socket.IO (same port as the API):
```js
const socket = io(API_URL, { auth: { token: accessToken } });   // wrong token -> "connect_error: Unauthorized"
socket.emit("event:join", { event_id }, ack => { /* ack.ok */ }); // only if the user may read the event
socket.on("message:new", message => { /* same shape as the REST message */ });
socket.emit("event:leave", { event_id });
```
Message: `{ id, event_id, author: { id, name }, text, created_at }`.

## Sharing an event by link
The author (or the owner of the calendar) creates a link with `POST /events/:id/share` -> `{ share_token, url }` (`url` = `CLIENT_BASE_URL/shared/<token>`).
Event responses contain `is_shared` and, for the people who may manage the event, `share_url`.

| Method | Path | Notes |
|---|---|---|
| GET | `/shared/events/:token` | **public** read-only preview: title, description, category, time, location, color, organizer, `attendees_count` (no emails, no chat) |
| POST | `/shared/events/:token/join` | auth: the user becomes an attendee (`accepted`), the event appears in his calendar and he can use the chat. Repeating is safe. |

`DELETE /events/:id/share` kills the link at once (people who already joined stay attendees, the owner can remove them).

## Environment variables
`PORT, CLIENT_BASE_URL, MONGO_URI, JWT_*_SECRET, OTP_SECRET, SMTP_*` (as before), plus `LOG_LEVEL, HOLIDAYS_API_URL, HOLIDAYS_API_TIMEOUT_MS, REMINDERS_INTERVAL_MS, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT`.

## Not implemented
Recurring events (would need a `recurrence` rule in the Event model).

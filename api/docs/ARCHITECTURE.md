# Chronos API: how it works

## Layers
```
routes -> authenticate -> validate (zod) -> controller -> service -> model (MongoDB)
                                                   \-> next(err) -> errorHandler (the only place that logs errors and answers with them)
```
Modules (`src/modules/<name>`): `auth`, `users`, `calendars`, `events`, `holidays`, `notifications`, `messages`, `mail`, `token`, `otp`.
Cross-cutting code: `middlewares/` (validate, authenticate, request logger, error handler), `realtime/socket.js`, `utils/logger.js`, `dtos/` (response shapes).

## Main algorithms
**Registration.** validate -> check the country (Nager list, skipped when the API is down) -> create user -> create the main calendar
(idempotent; `GET /calendars` repeats it if it failed) -> send the OTP. Invitations sent to this email before the registration are accepted after the email is verified.

**Access to a calendar** (`CalendarsService.getAccess`): not a member -> 404 (the calendar is not revealed); owner > editor > viewer.
Events: viewer reads, editor creates and changes his own events, owner changes any event. Guests (attendees) read the event and answer the invitation.

**Event time.** Everything is stored in UTC. Arrangement: 1 hour by default. Reminder: a moment. Task: a moment or a period.
All-day: first day 00:00:00.000Z .. last day 23:59:59.999Z. Moving an event keeps its duration.

**Calendar view** (`GET /events?from&to`): choose calendars (explicit list or all not hidden) -> add events the user is invited to (with his main calendar) ->
filter by time overlap (`start < to && end >= from`), categories, search -> add holidays -> sort by start.

**Holidays.** Memory-free: `HolidayCache` (country + year, 30 days) -> Nager.Date API -> outdated cache -> empty list. Parallel requests for the same key share one upstream call.

**Reminders.** On create/update the event stores `reminders_sent` and `next_reminder_at` (the nearest time to notify). The scheduler reads only the events with
`next_reminder_at <= now` (indexed), "claims" them with a conditional update (exactly-once even with several instances), then sends email + push. Events that are over are skipped.

**Chat.** REST writes the message, then `message:new` is emitted to the Socket.IO room `event:<id>`. A socket joins the room only after the same read-access check as REST.

**Sharing by link.** A random 192-bit token in `Event.share_token`; public preview without private data; `join` adds the user as an attendee.

## Reliability
Controllers pass every error to `errorHandler`; side effects (emails, push, reminders) never fail a request: they are caught and logged.
`uncaughtException` / `unhandledRejection` are logged as `fatal` and the process exits (Docker restarts it); SIGTERM closes sockets and the DB gracefully.
Secrets are never logged (`redact`), emails are masked in logs.

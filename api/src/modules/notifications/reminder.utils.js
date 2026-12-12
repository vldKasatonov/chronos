const MINUTE_MS = 60 * 1000;

const notifyAt = (startAt, offset) => new Date(startAt.getTime() - offset * MINUTE_MS);

/**
 * State of the reminders of an event, kept in the event itself:
 *  - reminders_sent: offsets (minutes before start) that are already handled;
 *  - next_reminder_at: the nearest moment when the scheduler has to send something, or null.
 * Reminders that would have fired in the past are marked as sent at once: when somebody creates an event
 * that starts in 30 minutes with a "1 day before" reminder, nobody expects a notification right now.
 */
const buildReminderState = (startAt, reminders, now = new Date()) => {
    const sent = reminders.filter(offset => notifyAt(startAt, offset) < now);
    return { reminders_sent: sent, next_reminder_at: computeNext(startAt, reminders, sent) };
};

const computeNext = (startAt, reminders, sent) => {
    const pending = reminders.filter(offset => !sent.includes(offset)).map(offset => notifyAt(startAt, offset));
    return pending.length ? new Date(Math.min(...pending)) : null;
};

const formatOffset = minutes => {
    if (minutes === 0) return "now";
    if (minutes % 1440 === 0) return `in ${minutes / 1440} day(s)`;
    if (minutes % 60 === 0) return `in ${minutes / 60} hour(s)`;
    return `in ${minutes} minute(s)`;
};

module.exports = { buildReminderState, computeNext, notifyAt, formatOffset };

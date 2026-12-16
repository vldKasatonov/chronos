const Event = require("../events/event.model");
const notificationsService = require("./notifications.service");
const { computeNext, notifyAt } = require("./reminder.utils");
const { CATEGORIES } = require("../events/event.constants");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("scheduler");

const INTERVAL_MS = Number(process.env.REMINDERS_INTERVAL_MS) || 60 * 1000;
const BATCH_SIZE = 100;
const REMINDER_MAX_DELAY_MS = 24 * 60 * 60 * 1000;

class RemindersScheduler {
    #timer = null;
    #isRunning = false;

    start() {
        if (this.#timer) return;
        this.#timer = setInterval(() => void this.tick(), INTERVAL_MS);
        this.#timer.unref();
        logger.info({ intervalMs: INTERVAL_MS }, "reminders scheduler started");
    }

    stop() {
        clearInterval(this.#timer);
        this.#timer = null;
    }

    async tick(now = new Date()) {
        if (this.#isRunning) return;
        this.#isRunning = true;

        try {
            const events = await Event.find({ next_reminder_at: { $lte: now } }).limit(BATCH_SIZE);
            for (const event of events) {
                await this.#process(event, now);
            }
        } catch (err) {
            logger.error({ err }, "reminders tick failed");
        } finally {
            this.#isRunning = false;
        }
    }

    async #process(event, now) {
        try {
            const due = event.reminders.filter(offset =>
                !event.reminders_sent.includes(offset) && notifyAt(event.start_at, offset) <= now);
            const sent = [...event.reminders_sent, ...due];

            const { modifiedCount } = await Event.updateOne(
                { _id: event._id, next_reminder_at: event.next_reminder_at },
                { reminders_sent: sent, next_reminder_at: computeNext(event.start_at, event.reminders, sent) },
            );
            if (!modifiedCount) return;

            const maxDelay = event.category === CATEGORIES.REMINDER ? REMINDER_MAX_DELAY_MS : 0;
            if (event.end_at.getTime() + maxDelay >= now.getTime()) {
                await notificationsService.sendReminders(event, due);
            }
        } catch (err) {
            logger.error({ err, eventId: event.id }, "failed to process reminders of the event");
        }
    }
}

module.exports = new RemindersScheduler();

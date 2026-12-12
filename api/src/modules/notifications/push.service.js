const webpush = require("web-push");
const PushSubscription = require("./push-subscription.model");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("push");

class PushService {
    #enabled = false;
    // Function that delivers one notification; a field (not a direct call) so that tests can replace it.
    sender = (subscription, body, options) => webpush.sendNotification(subscription, body, options);

    constructor() {
        const { VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY, VAPID_SUBJECT, SMTP_USER } = process.env;
        if (!VAPID_PUBLIC_KEY || !VAPID_PRIVATE_KEY) {
            logger.warn("VAPID keys are not set, push notifications are disabled");
            return;
        }

        try {
            webpush.setVapidDetails(VAPID_SUBJECT || `mailto:${SMTP_USER || "admin@chronos.local"}`, VAPID_PUBLIC_KEY, VAPID_PRIVATE_KEY);
            this.#enabled = true;
        } catch (err) {
            // Wrong keys must not stop the whole service: the rest of the API works without push.
            logger.error({ err: err.message }, "invalid VAPID configuration, push notifications are disabled");
        }
    }

    get isEnabled() {
        return this.#enabled;
    }

    get publicKey() {
        return this.#enabled ? process.env.VAPID_PUBLIC_KEY : null;
    }

    async subscribe(userId, { endpoint, keys }) {
        await PushSubscription.updateOne({ endpoint }, { user_id: userId, endpoint, keys }, { upsert: true });
        logger.info({ userId }, "push subscription saved");
    }

    async unsubscribe(userId, endpoint) {
        await PushSubscription.deleteOne({ endpoint, user_id: userId });
    }

    /**
     * Sends the payload to every browser of the users. Never throws: a push is a bonus on top of everything else.
     * Subscriptions the browser has revoked (404 / 410) are removed.
     */
    async sendToUsers(userIds, payload) {
        if (!this.#enabled || !userIds.length) return;

        try {
            const subscriptions = await PushSubscription.find({ user_id: { $in: userIds } });
            const body = JSON.stringify(payload);

            await Promise.all(subscriptions.map(async subscription => {
                try {
                    await this.sender({ endpoint: subscription.endpoint, keys: subscription.keys }, body, { TTL: 3600 });
                } catch (err) {
                    if (err.statusCode === 404 || err.statusCode === 410) {
                        await PushSubscription.deleteOne({ _id: subscription._id });
                        logger.info({ userId: subscription.user_id }, "expired push subscription removed");
                    } else {
                        logger.warn({ err: err.message, status: err.statusCode, userId: subscription.user_id }, "failed to send push");
                    }
                }
            }));
        } catch (err) {
            logger.error({ err }, "push delivery failed");
        }
    }
}

module.exports = new PushService();

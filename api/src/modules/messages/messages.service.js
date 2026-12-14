const Message = require("./message.model");
const eventsService = require("../events/events.service");
const realtime = require("../../realtime/socket");
const toMessageDto = require("../../dtos/message.dto");
const { createLogger } = require("../../utils/logger");

const logger = createLogger("messages");

const AUTHOR_FIELDS = "first_name last_name";

class MessagesService {
    // The newest "limit" messages (or the ones before "before"), returned oldest first, like they are shown in a chat.
    async list(userId, eventId, { before, limit }) {
        await eventsService.assertCanRead(userId, eventId);

        const messages = await Message.find({ event_id: eventId, ...(before ? { _id: { $lt: before } } : {}) })
            .sort({ _id: -1 })
            .limit(limit + 1)
            .populate("author_id", AUTHOR_FIELDS);

        const hasMore = messages.length > limit;
        return {
            messages: messages.slice(0, limit).reverse().map(toMessageDto),
            has_more: hasMore,
        };
    }

    async send(userId, eventId, text) {
        await eventsService.assertCanRead(userId, eventId);

        const message = await Message.create({ event_id: eventId, author_id: userId, text });
        await message.populate("author_id", AUTHOR_FIELDS);

        const dto = toMessageDto(message);
        // Everybody who has the event open gets the message at once, without polling.
        realtime.emitToEvent(eventId, "message:new", dto);
        logger.debug({ userId, eventId, messageId: message.id }, "message sent");

        return dto;
    }
}

module.exports = new MessagesService();

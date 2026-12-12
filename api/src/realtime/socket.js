const { Server } = require("socket.io");
const tokenService = require("../modules/token/token.service");
const { createLogger } = require("../utils/logger");

const logger = createLogger("realtime");

let io = null;

const roomOf = eventId => `event:${eventId}`;

/**
 * Socket.IO on the same port as the REST API.
 * Client: io(API_URL, { auth: { token: accessToken } }); then emit("event:join", { event_id }, ack) for the chat of an event
 * and listen to "message:new". Messages are written through REST (POST /events/:id/messages), the socket only delivers them.
 */
const init = httpServer => {
    // Required here (not at the top) because events.service must not be loaded before the DB models are ready.
    const eventsService = require("../modules/events/events.service");

    io = new Server(httpServer, {
        cors: { origin: process.env.CLIENT_BASE_URL || "http://localhost:5000", credentials: true },
    });

    io.use((socket, next) => {
        try {
            const payload = tokenService.verifyAccessToken(socket.handshake.auth?.token);
            if (!payload) throw new Error("Invalid token");
            socket.data.userId = payload.sub;
            next();
        } catch {
            next(new Error("Unauthorized"));
        }
    });

    io.on("connection", socket => {
        logger.debug({ userId: socket.data.userId }, "socket connected");

        // Only people who may read the event can listen to its chat.
        socket.on("event:join", async (payload, ack) => {
            try {
                await eventsService.assertCanRead(socket.data.userId, payload?.event_id);
                await socket.join(roomOf(payload.event_id));
                if (typeof ack === "function") ack({ ok: true });
            } catch (err) {
                if (typeof ack === "function") ack({ ok: false, error: err.status === 404 ? "Event not found" : "Failed to join" });
            }
        });

        socket.on("event:leave", payload => {
            if (payload?.event_id) void socket.leave(roomOf(payload.event_id));
        });
    });

    return io;
};

const emitToEvent = (eventId, name, payload) => {
    if (io) io.to(roomOf(eventId)).emit(name, payload);
};

const close = async () => {
    if (io) await io.close();
};

module.exports = { init, emitToEvent, close };

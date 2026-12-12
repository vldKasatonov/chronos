module.exports = message => ({
    id: message._id,
    event_id: message.event_id,
    author: message.author_id?.first_name
        ? { id: message.author_id._id, name: `${message.author_id.first_name} ${message.author_id.last_name}` }
        : { id: message.author_id, name: null },
    text: message.text,
    created_at: message.created_at.toISOString(),
});

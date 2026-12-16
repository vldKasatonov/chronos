module.exports = function(user) {
    return {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        email: user.email,
        region: user.region,
        avatar: user.avatar ?? null,
        email_notifications: user.email_notifications,
        time_zone: user.time_zone ?? null,
        is_verified: user.is_verified,
    };
};

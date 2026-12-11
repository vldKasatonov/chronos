module.exports = function(user) {
    return {
        id: user._id,
        first_name: user.first_name,
        last_name: user.last_name,
        username: user.username,
        email: user.email,
        region: user.region,
        is_verified: user.is_verified,
    };
};

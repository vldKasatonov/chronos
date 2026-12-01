module.exports = user => ({
    id: user._id,
    full_name: user.full_name,
    username: user.username,
    email: user.email,
    is_verified: user.is_verified,
});

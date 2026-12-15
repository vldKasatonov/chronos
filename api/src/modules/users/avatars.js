const { randomInt } = require("crypto");

// Names of the pictures the client has in client/src/assets/avatars.
const AVATARS = [
    "aries", "taurus", "gemini", "cancer", "leo", "virgo",
    "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

const randomAvatar = () => AVATARS[randomInt(AVATARS.length)];

module.exports = { AVATARS, randomAvatar };

const { randomInt } = require("crypto");

const AVATARS = [
    "aries", "taurus", "gemini", "cancer", "leo", "virgo",
    "libra", "scorpio", "sagittarius", "capricorn", "aquarius", "pisces",
];

const randomAvatar = () => AVATARS[randomInt(AVATARS.length)];

module.exports = { AVATARS, randomAvatar };

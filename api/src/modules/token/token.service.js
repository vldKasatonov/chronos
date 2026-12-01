const crypto = require("crypto");
const jwt = require("jsonwebtoken");
const TokenModel = require('./token.model');

const ACCESS_TTL = "30m";
const REFRESH_TTL = "15d";
const REFRESH_TTL_MS = 15 * 24 * 60 * 60 * 1000;

class TokenService {
    generateTokens(userId) {
        const payload = { sub: String(userId) };
        const accessToken = jwt.sign(payload, process.env.JWT_ACCESS_SECRET, { expiresIn: ACCESS_TTL });
        const refreshToken = jwt.sign(payload, process.env.JWT_REFRESH_SECRET, {
            expiresIn: REFRESH_TTL,
            jwtid: crypto.randomUUID(),
        });
        return { accessToken, refreshToken };
    }

    saveRefreshToken(userId, refreshToken) {
        return Token.create({
            user: userId,
            token_hash: sha256(refreshToken),
            expires_at: new Date(Date.now() + REFRESH_TTL_MS),
        });
    }

    consumeRefreshToken(refreshToken) {
        return Token.findOneAndDelete({ token_hash: sha256(refreshToken) });
    }

    revokeAllForUser(userId) {
        return TokenModel.deleteMany({ user: userId });
    }

    verifyAccessToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_ACCESS_SECRET);
        } catch (err) {
            return null;
        }
    }

    verifyRefershToken(token) {
        try {
            return jwt.verify(token, process.env.JWT_REFRESH_SECRET);
        } catch (err) {
            return null;
        }
    }
}

module.exports = new TokenService();
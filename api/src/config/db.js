const mongoose = require("mongoose");
const { createLogger } = require("../utils/logger");

const logger = createLogger("db");

const connectToDB = async () => {
    // Registered before connect(), so the very first failure is logged as well.
    mongoose.connection.on("disconnected", () => logger.warn("MongoDB disconnected"));
    mongoose.connection.on("reconnected", () => logger.info("MongoDB reconnected"));
    mongoose.connection.on("error", err => logger.error({ err }, "MongoDB connection error"));

    await mongoose.connect(process.env.MONGO_URI);
};

const disconnectFromDB = () => mongoose.disconnect();

module.exports = connectToDB;
module.exports.disconnectFromDB = disconnectFromDB;

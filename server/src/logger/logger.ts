import winston from "winston";

const logger = winston.createLogger({
    level: "info",
    format: winston.format.combine(
        winston.format.colorize(),
        winston.format.timestamp(),
        winston.format.printf(({level, message, timestamp, stack}) => {
            // winston copies the stack of an error passed as second argument. Print only that:
            // other error fields can hold request headers or keys.
            return `${timestamp} [${level}]: ${message}${stack ? `\n${stack}` : ""}`;
        })
    ),
    transports: [
        new winston.transports.Console(),
        new winston.transports.File({filename: "logs/logs.log"})
    ],
});

export default logger;

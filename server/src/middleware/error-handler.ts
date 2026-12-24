import type {ErrorRequestHandler, RequestHandler} from "express";
import {ZodError} from "zod";
import {ApiError} from "./customErrors";
import {logRequestError} from "./feature-request-logger";

interface ErrorMessages {
    /** Answer to input that fails validation. Without it the validation details are returned. */
    invalid?: string | ((error: ZodError) => string);
    /** Answer to unexpected errors. */
    failed?: string;
}

/** Sets a route's own texts for the central error handler. */
export function errorMessages(messages: ErrorMessages): RequestHandler {
    return (_req, res, next) => {
        res.locals.errorMessages = messages;
        next();
    };
}

export const firstIssue = (error: ZodError) => error.issues[0].message;

/** Errors of Express and its body parser, such as malformed JSON or a body that is too large. */
function clientErrorStatus(error: unknown) {
    if (!(error instanceof Error)) return undefined;
    // Only these two kinds: errors of outgoing requests (axios) carry a status as well.
    const {status, expose} = error as Error & {status?: number; expose?: boolean};
    const isClientError = expose === true || error instanceof URIError;
    return isClientError && status && status >= 400 && status < 500 ? status : undefined;
}

/** Answers every error thrown in a route. Must be registered after all routers. */
export const errorHandler: ErrorRequestHandler = (error, req, res, next) => {
    if (res.headersSent) return next(error);
    const messages: ErrorMessages = res.locals.errorMessages ?? {};

    if (error instanceof ApiError) {
        logRequestError(req, error, error.status);
        return res.status(error.status).json({error: error.message});
    }

    if (error instanceof ZodError) {
        logRequestError(req, error, 400);
        const {invalid} = messages;
        if (!invalid) return res.status(400).json({error: "Invalid input", details: error.issues});
        return res.status(400).json({error: typeof invalid === "string" ? invalid : invalid(error)});
    }

    const clientStatus = clientErrorStatus(error);
    if (clientStatus) {
        // The original message can quote the request body, and with it a password.
        logRequestError(req, new ApiError(clientStatus, "Invalid request"), clientStatus);
        return res.status(clientStatus).json({error: "Invalid request"});
    }

    logRequestError(req, error, 500);
    return res.status(500).json({error: messages.failed ?? "Internal server error"});
};

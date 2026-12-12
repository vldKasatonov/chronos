const TARGETS = ["body", "params", "query"];

/**
 * Validates req[target] with a zod schema and replaces it with the parsed (trimmed, lowercased, defaulted) data.
 * validate(schema) keeps the old behaviour and checks the body.
 */
const validate = (schema, target = "body") => (req, res, next) => {
    if (!TARGETS.includes(target)) {
        return next(new Error(`Unknown validation target: ${target}`));
    }

    const result = schema.safeParse(req[target]);
    if (!result.success) {
        return next(result.error);
    }

    if (target === "query") {
        // In Express 5 req.query is a getter without a setter, so it has to be redefined.
        Object.defineProperty(req, "query", { value: result.data, writable: true, configurable: true });
    } else {
        req[target] = result.data;
    }
    return next();
};

module.exports = validate;

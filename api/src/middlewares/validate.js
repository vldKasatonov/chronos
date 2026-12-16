const TARGETS = ["body", "params", "query"];

const validate = (schema, target = "body") => (req, res, next) => {
    if (!TARGETS.includes(target)) {
        return next(new Error(`Unknown validation target: ${target}`));
    }

    const result = schema.safeParse(req[target]);
    if (!result.success) {
        return next(result.error);
    }

    if (target === "query") {
        Object.defineProperty(req, "query", { value: result.data, writable: true, configurable: true });
    } else {
        req[target] = result.data;
    }
    return next();
};

module.exports = validate;

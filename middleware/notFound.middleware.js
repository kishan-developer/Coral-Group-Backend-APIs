// middleware/notFound.middleware.js

const notFound = (req, res) => {
    if (typeof res.error === "function") {
        return res.error(`Route not found: ${req.originalUrl}`, 404);
    }
    return res.status(404).json({
        success: false,
        message: `Route not found: ${req.originalUrl}`,
    });
};

module.exports = notFound;

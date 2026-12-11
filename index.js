const express = require("express");
const cookieParser = require("cookie-parser");
const fileUpload = require("express-fileupload");
const cors = require("cors");
const helmet = require("helmet");
const compression = require("compression");
const fs = require("fs");
const path = require("path");
const dotenv = require("dotenv");
const notFound = require("./middleware/notFound.middleware");
const sendCustomResponse = require("./middleware/customResponse.middleware");
const limiter = require("./middleware/rateLimit.middleware");
const connectDB = require("./config/connectDb");
const { globalErrorHandler } = require("./middleware/globalErrorHandler.middleware");
const router = require("./routes/index.routes");

dotenv.config();

// Initialize app
const app = express();

/* -------------------- CORS Configuration (Express 5 Compatible) -------------------- */
// Note: CORS is a browser-enforced policy and is NOT API authentication.
// All sensitive endpoints enforce JWT authentication and role authorization.
const DEFAULT_ALLOWED_ORIGINS = [
  "http://localhost:3000",
  "http://localhost:3001",
  "https://coral-group.cloud",
  "https://coral-group.in",
  "https://coral-group.co.in",
];

const allowedOrigins = process.env.CORS_ALLOWED_ORIGINS
  ? process.env.CORS_ALLOWED_ORIGINS.split(",").map((o) => o.trim()).filter(Boolean)
  : DEFAULT_ALLOWED_ORIGINS;

const allowNoOrigin = process.env.CORS_ALLOW_NO_ORIGIN !== "false";

app.use(
  cors({
    origin: function (origin, callback) {
      if (!origin) {
        if (allowNoOrigin) return callback(null, true);
        const err = new Error("Origin header is required");
        err.statusCode = 403;
        return callback(err);
      }
      if (allowedOrigins.includes(origin)) return callback(null, true);
      const err = new Error("Not allowed by CORS");
      err.statusCode = 403;
      return callback(err);
    },
    methods: ["GET", "POST", "PUT", "PATCH", "DELETE", "OPTIONS"],
    allowedHeaders: ["Content-Type", "Authorization"],
    credentials: true,
  })
);

// Preflight Request is handled by the cors() middleware above.

/* -------------------- Other Middlewares -------------------- */

app.use(compression());
app.use(cookieParser());
app.use(express.json({ limit: "1mb" }));

app.use(
  express.urlencoded({
    extended: true,
    limit: "1mb",
  })
);

// Security headers
app.use(helmet({
  crossOriginResourcePolicy: false,
}));

// File upload limits (10 MB per file, max 5 files per request)
const MAX_UPLOAD_FILE_SIZE = 10 * 1024 * 1024;
const MAX_UPLOAD_FILES = 5;

app.use(
  fileUpload({
    useTempFiles: true,
    tempFileDir: "/tmp/",
    limits: {
      fileSize: MAX_UPLOAD_FILE_SIZE,
      files: MAX_UPLOAD_FILES + 1,
      fields: 50,
      fieldSize: 1024 * 1024,
    },
    abortOnLimit: true,
    responseOnLimit: JSON.stringify({
      success: false,
      message: `File size limit exceeded. Maximum allowed size is ${MAX_UPLOAD_FILE_SIZE / (1024 * 1024)}MB per file.`,
    }),
    safeFileNames: true,
    preserveExtension: true,
  })
);

// Enforce explicit file-count limit and clean up temp files if exceeded
app.use((req, res, next) => {
  if (!req.files) return next();
  const allFiles = Object.values(req.files).flat();
  if (allFiles.length > MAX_UPLOAD_FILES) {
    for (const file of allFiles) {
      if (file && file.tempFilePath) {
        fs.unlink(file.tempFilePath, () => {});
      }
    }
    return res.status(413).json({
      success: false,
      message: `Too many files uploaded. Maximum allowed is ${MAX_UPLOAD_FILES} files per request.`,
    });
  }
  next();
});

// Serve static files (must be before custom response and API routes)
app.use("/uploads", express.static(path.join(__dirname, "uploads")));
app.use("/logo", express.static(path.join(__dirname, "logo")));
app.use("/image", express.static(path.join(__dirname, "image")));

// Rate limiting on auth endpoints
app.use("/api/v1/auth", limiter);

// Custom response handler (available across all routes including 404 handler)
app.use(sendCustomResponse);

// API routes
app.use("/api/v1", router);

// Serve brochure static files after API routes to avoid conflict with /api/v1/brochure
app.use("/brochure", express.static(path.join(__dirname, "BROCHURE")));

// Default route
app.get("/", (req, res) => {
  res.send("Coral Group APIs Live");
});

// 404 handler
app.use(notFound);

// Global error handler
app.use(globalErrorHandler);

/* -------------------- Server Start -------------------- */

const PORT = process.env.PORT || 2000;

if (require.main === module) {
  connectDB();
  app.listen(PORT, () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

module.exports = {
  app,
  allowedOrigins,
  MAX_UPLOAD_FILE_SIZE,
  MAX_UPLOAD_FILES,
};








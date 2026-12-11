const { describe, it, before, after } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const {
  app,
  MAX_UPLOAD_FILE_SIZE,
  MAX_UPLOAD_FILES,
} = require("../index");
const { authorize } = require("../middleware/auth.middleware");

let server;
let baseUrl;

before(async () => {
  await new Promise((resolve) => {
    server = app.listen(0, "127.0.0.1", () => {
      const { port } = server.address();
      baseUrl = `http://127.0.0.1:${port}`;
      resolve();
    });
  });
});

after(async () => {
  if (server) {
    await new Promise((resolve) => server.close(resolve));
  }
});

describe("Health & Routing", () => {
  it("GET / returns live banner", async () => {
    const res = await fetch(`${baseUrl}/`);
    assert.equal(res.status, 200);
    const text = await res.text();
    assert.match(text, /Coral Group APIs Live/);
  });

  it("GET /api/v1/status returns operational JSON", async () => {
    const res = await fetch(`${baseUrl}/api/v1/status`);
    assert.equal(res.status, 200);
    const body = await res.json();
    assert.equal(body.success, true);
    assert.ok(body.timestamp);
  });

  it("Unknown route returns 404", async () => {
    const res = await fetch(`${baseUrl}/api/v1/does-not-exist`);
    assert.equal(res.status, 404);
  });

  it("Unknown non-/api/v1 route returns clean 404 JSON instead of res.error crash", async () => {
    const res = await fetch(`${baseUrl}/brochure/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 404);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Route not found/i);
  });

  it("POST /api/v1/brochure/request reaches controller and validates fields", async () => {
    const res = await fetch(`${baseUrl}/api/v1/brochure/request`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({}),
    });
    assert.equal(res.status, 400);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /required fields/i);
  });
});

describe("CORS Policy", () => {
  it("allows configured production origin", async () => {
    const res = await fetch(`${baseUrl}/api/v1/status`, {
      headers: { Origin: "https://coral-group.in" },
    });
    assert.equal(res.status, 200);
    assert.equal(res.headers.get("access-control-allow-origin"), "https://coral-group.in");
    assert.equal(res.headers.get("access-control-allow-credentials"), "true");
  });

  it("rejects disallowed origin with 403", async () => {
    const res = await fetch(`${baseUrl}/api/v1/status`, {
      headers: { Origin: "https://evil.example.com" },
    });
    assert.equal(res.status, 403);
    assert.equal(res.headers.get("access-control-allow-origin"), null);
  });
});

describe("Authentication & Authorization Enforcement", () => {
  const protectedEndpoints = [
    ["GET", "/api/v1/queries"],
    ["GET", "/api/v1/users"],
    ["GET", "/api/v1/brochure"],
    ["GET", "/api/v1/analytics"],
    ["GET", "/api/v1/dashboard/stats"],
    ["GET", "/api/v1/notifications"],
    ["GET", "/api/v1/blog-posts"],
    ["POST", "/api/v1/blog-posts"],
    ["POST", "/api/v1/blog-posts/upload"],
  ];

  for (const [method, endpoint] of protectedEndpoints) {
    it(`${method} ${endpoint} rejects unauthenticated requests with 401`, async () => {
      const res = await fetch(`${baseUrl}${endpoint}`, { method });
      assert.equal(res.status, 401);
      const body = await res.json();
      assert.equal(body.success, false);
    });
  }

  it("authorize middleware rejects non-admin roles with 403", () => {
    const mw = authorize("admin", "super_admin");
    let statusCode = null;
    let payload = null;
    let nextCalled = false;

    const req = { user: { role: "user" } };
    const res = {
      status(code) {
        statusCode = code;
        return this;
      },
      json(body) {
        payload = body;
        return this;
      },
    };

    mw(req, res, () => {
      nextCalled = true;
    });

    assert.equal(nextCalled, false);
    assert.equal(statusCode, 403);
    assert.equal(payload.success, false);
  });

  it("authorize middleware allows matching roles", () => {
    const mw = authorize("admin", "super_admin");
    let nextCalled = false;
    mw({ user: { role: "admin" } }, {}, () => {
      nextCalled = true;
    });
    assert.equal(nextCalled, true);
  });
});

describe("File Upload Limits", () => {
  it("rejects files larger than MAX_UPLOAD_FILE_SIZE with 413", async () => {
    const form = new FormData();
    const oversized = new Uint8Array(MAX_UPLOAD_FILE_SIZE + 1024);
    form.append("image", new Blob([oversized], { type: "image/png" }), "huge.png");

    const res = await fetch(`${baseUrl}/api/v1/blog-posts/upload`, {
      method: "POST",
      body: form,
    });

    assert.equal(res.status, 413);
  });

  it("rejects requests with more than MAX_UPLOAD_FILES files with 413", async () => {
    const form = new FormData();
    for (let i = 0; i < MAX_UPLOAD_FILES + 1; i++) {
      form.append(
        `file_${i}`,
        new Blob(["hello"], { type: "text/plain" }),
        `file_${i}.txt`
      );
    }

    const res = await fetch(`${baseUrl}/api/v1/blog-posts/upload`, {
      method: "POST",
      body: form,
    });

    assert.equal(res.status, 413);
    const body = await res.json();
    assert.equal(body.success, false);
    assert.match(body.message, /Too many files/i);
  });
});

describe("Repository Security Hygiene", () => {
  it(".gitignore excludes .env and .env.*", () => {
    const gitignore = fs.readFileSync(path.join(__dirname, "..", ".gitignore"), "utf8");
    assert.match(gitignore, /^\.env$/m);
    assert.match(gitignore, /^\.env\.\*$/m);
  });

  it("test-cloudinary.js reads credentials from process.env rather than hardcoding them", () => {
    const content = fs.readFileSync(path.join(__dirname, "..", "test-cloudinary.js"), "utf8");
    assert.match(content, /process\.env\.CLOUDINARY_CLOUD_NAME/);
    assert.match(content, /process\.env\.CLOUDINARY_API_KEY/);
    assert.match(content, /process\.env\.CLOUDINARY_API_SECRET/);
  });
});

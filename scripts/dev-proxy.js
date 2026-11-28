// Dev-only helper for the browser preview (npx expo start --web).
// The browser blocks calls from localhost:8081 to the live backend (CORS). This proxy forwards
// everything to the backend and adds the CORS headers. Phones don't need it.
//   node scripts/dev-proxy.js            -> listens on http://localhost:8787
const http = require("http");
const https = require("https");
const { URL } = require("url");

const TARGET = new URL(process.env.TARGET || process.env.EXPO_PUBLIC_API_URL || "https://mdesk-backend.onrender.com");
const PORT = Number(process.env.PORT || 8787);

http
  .createServer((req, res) => {
    const origin = req.headers.origin || "http://localhost:8081";
    const cors = {
      "Access-Control-Allow-Origin": origin,
      "Access-Control-Allow-Credentials": "true",
      "Access-Control-Allow-Headers": req.headers["access-control-request-headers"] || "content-type",
      "Access-Control-Allow-Methods": "GET,POST,PUT,PATCH,DELETE,OPTIONS",
      Vary: "Origin",
    };
    if (req.method === "OPTIONS") {
      res.writeHead(204, cors);
      return res.end();
    }
    const headers = { ...req.headers, host: TARGET.host };
    delete headers.origin;
    delete headers.referer;
    const up = https.request({ host: TARGET.hostname, port: 443, path: req.url, method: req.method, headers }, (r) => {
      const out = { ...r.headers, ...cors };
      // Make the session cookie work on http://localhost.
      if (out["set-cookie"]) {
        out["set-cookie"] = out["set-cookie"].map((c) =>
          c.replace(/;\s*Secure/gi, "").replace(/;\s*Domain=[^;]+/gi, "").replace(/;\s*SameSite=[^;]+/gi, "; SameSite=Lax"),
        );
      }
      res.writeHead(r.statusCode || 502, out);
      r.pipe(res);
    });
    up.on("error", (e) => {
      res.writeHead(502, cors);
      res.end(JSON.stringify({ error: { code: "PROXY", message: String(e.message) } }));
    });
    req.pipe(up);
  })
  .listen(PORT, () => console.log(`dev proxy: http://localhost:${PORT} -> ${TARGET.origin}`));

// Serves the exported Next.js UI from http://127.0.0.1:<port> so the app runs in a
// secure context (needed for camera, mic and screen capture).
const http = require("http");
const fs = require("fs");
const path = require("path");

const MIME = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".jpg": "image/jpeg",
  ".ico": "image/x-icon",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".txt": "text/plain",
  ".map": "application/json",
};

exports.startStaticServer = (rootDir) =>
  new Promise((resolve) => {
    const root = path.resolve(rootDir);
    const server = http.createServer((req, res) => {
      try {
        const rel = decodeURIComponent(new URL(req.url, "http://x").pathname);
        let file = path.resolve(path.join(root, rel));
        if (!file.startsWith(root)) {
          res.writeHead(403);
          return res.end();
        }
        if (fs.existsSync(file) && fs.statSync(file).isDirectory())
          file = path.join(file, "index.html");
        if (!fs.existsSync(file)) file = path.join(root, "index.html");
        res.writeHead(200, {
          "Content-Type":
            MIME[path.extname(file)] || "application/octet-stream",
        });
        fs.createReadStream(file).pipe(res);
      } catch {
        res.writeHead(400);
        res.end();
      }
    });
    server.listen(0, "127.0.0.1", () =>
      resolve(`http://127.0.0.1:${server.address().port}`),
    );
  });

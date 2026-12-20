// Serve only the packaged player. Keeping one origin preserves local browser saves.
import { createServer } from "node:http";
import { readFile } from "node:fs/promises";
import { extname } from "node:path";
const types = {
  ".html":"text/html; charset=utf-8", ".css":"text/css", ".js":"text/javascript",
  ".svg":"image/svg+xml", ".json":"application/json", ".webp":"image/webp",
  ".glb":"model/gltf-binary", ".wasm":"application/wasm", ".wav":"audio/wav",
  ".ogg":"audio/ogg", ".woff2":"font/woff2", ".png":"image/png"
};
const port = 4174;
const address = "127.0.0.1";
const server = createServer(async (request, response) => {
  const file = request.url.split("?")[0] || "/";
  const path = file === "/" ? "/index.html" : file;
  if (request.headers.host !== address + ":" + port ||
      !["GET","HEAD"].includes(request.method) ||
      !/^\/(?:index\.html|(?:assets|kalagun)\/[a-zA-Z0-9_.\/-]+)$/.test(path) || path.includes("..")) {
    return response.writeHead(403).end();
  }
  try {
    const data = await readFile(new URL("./dist-player" + path, import.meta.url));
    response.writeHead(200, {
      "Content-Type":types[extname(path)] || "application/octet-stream",
      "Content-Length":data.length, "Cache-Control":"no-cache", "X-Content-Type-Options":"nosniff",
    });
    response.end(request.method === "HEAD" ? undefined : data);
  } catch {
    response.writeHead(404).end();
  }
});
server.on("error", e => {
  console.error(e.code === "EADDRINUSE" ? "Port 4174 is busy. Close the other local server and try again." : e.message);
  process.exitCode = 1;
});
server.listen(port, address, () => console.log("Open http://127.0.0.1:4174/ in your browser. Leave this window open during play. Ctrl+C stops the server."));

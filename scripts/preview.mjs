import { existsSync } from "node:fs";
import { createServer } from "node:http";
import { fileURLToPath } from "node:url";
import serve from "serve-handler";

const output = new URL("../out/", import.meta.url);
if (!existsSync(new URL("index.html", output))) {
  console.error("Run pnpm build before starting the static preview.");
  process.exit(1);
}

const host = "127.0.0.1";
const port = Number(process.env.PORT ?? 3666);
const config = {
  public: fileURLToPath(output),
  cleanUrls: true,
  directoryListing: false,
};

const server = createServer((request, response) => {
  serve(request, response, config).catch((error) => {
    console.error(error);
    if (response.headersSent) {
      response.destroy();
      return;
    }
    response.writeHead(500).end("Internal server error");
  });
});

server.listen(port, host, () => {
  console.log(`Static preview at http://${host}:${server.address().port}`);
});

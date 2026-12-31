// Drawings for a Vite application. They already lie in the package under immutable names.
import { createReadStream, readFileSync, readdirSync, statSync } from "node:fs";
import { join, resolve } from "node:path";

const folder = resolve(import.meta.dirname, "dist/art");
const isDrawing = /^bg3-p\d+-[0-9a-f]{24}\.(png|webp)$/;

/**
 * Serve the drawings in development and put them into the build under assets/.
 * With emit: false a build expects to find them on another address of the same server.
 */
export function uiArt({ path = "/assets", emit = true } = {}) {
  let building = false;
  return {
    name: "dnd-ui-art",
    configResolved(config) { building = config.command === "build"; },
    configureServer(server) {
      server.middlewares.use(path, (request, response, next) => {
        const name = request.url.split("?")[0].slice(1), file = join(folder, name);
        const size = isDrawing.test(name) && statSync(file, { throwIfNoEntry: false })?.size;
        if (!size || !["GET", "HEAD"].includes(request.method)) return next();
        response.setHeader("Content-Type", name.endsWith(".webp") ? "image/webp" : "image/png");
        response.setHeader("Content-Length", String(size));
        response.setHeader("Cache-Control", "public, max-age=31536000, immutable");
        if (request.method === "HEAD") response.end();
        else createReadStream(file).pipe(response);
      });
    },
    buildStart() {
      if (!building || !emit) return;
      const names = readdirSync(folder).filter(name => isDrawing.test(name));
      if (!names.length) throw Error("Пакет компонентов собран без рисунков");
      for (const name of names) this.emitFile({ type: "asset", fileName: "assets/" + name, source: readFileSync(join(folder, name)) });
    },
  };
}

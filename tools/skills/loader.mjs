// Чтобы Node брал записи прямо из .ts, без сборки: внутри них импорты написаны с .js.
import { registerHooks } from "node:module";
registerHooks({ resolve(spec, ctx, next) { return spec.startsWith(".") && spec.endsWith(".js") && ctx.parentURL?.endsWith(".ts") ? next(spec.slice(0, -3) + ".ts", ctx) : next(spec, ctx); } });

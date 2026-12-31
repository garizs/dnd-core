// The package gets its rules from the consumer. Its own tests use the build next to it.
import { registerHooks } from "node:module";

const own = "@garizs/dnd-core/";
registerHooks({
  resolve: (name, context, next) => next(name.startsWith(own)
    ? new URL("../../../dist/" + name.slice(own.length) + ".js", import.meta.url).href : name, context),
});

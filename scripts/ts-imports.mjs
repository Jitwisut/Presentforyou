// Lets node --test load the site's own TypeScript, which imports files without ".ts" and through "@/".
import { existsSync } from "node:fs";
import { registerHooks } from "node:module";
import { fileURLToPath } from "node:url";

const src = new URL("../src/", import.meta.url).href;
registerHooks({
  resolve(name, context, next) {
    const target = name.startsWith("@/") ? src + name.slice(2) : name.startsWith(".") && context.parentURL?.startsWith(src) ? new URL(name, context.parentURL).href : null;
    return next(target && existsSync(fileURLToPath(target + ".ts")) ? target + ".ts" : name, context);
  },
});

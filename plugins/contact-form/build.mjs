import { copyFile, mkdir } from "node:fs/promises";
import { build } from "esbuild";

await mkdir("static", { recursive: true });
await build({
    entryPoints: ["src/contact-form.js"],
    outfile: "static/contact-form.js",
    bundle: true,
    format: "iife",
    target: ["es2020"],
    minify: true,
    legalComments: "inline"
});
await copyFile("node_modules/altcha/LICENSE.txt", "static/altcha-LICENSE.txt");

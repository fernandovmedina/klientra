// Genera out/sw.js con la lista exacta de archivos del build, para que la app
// funcione sin red desde la primera visita.
import { createHash } from "node:crypto";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, relative, sep } from "node:path";

const root = join(import.meta.dirname, "..");
const out = join(root, "out");
const template = readFileSync(join(root, "scripts/sw.template.js"), "utf8");

// Los polyfills `nomodule` nunca los carga un navegador con service worker.
const html = readFileSync(join(out, "index.html"), "utf8");
const legacy = new Set(
  (html.match(/<script[^>]*\snomodule[^>]*>/gi) ?? []).map(
    (tag) => /src="\/([^"?]+)/.exec(tag)?.[1],
  ),
);

// El teléfono guarda su propia copia del icono al instalar la app.
const isIcon = (file) => /(^|\/)(apple-)?icon[-.][^/]*png$/.test(file);

const files = readdirSync(out, { recursive: true, withFileTypes: true })
  .filter((entry) => entry.isFile())
  .map((entry) =>
    relative(out, join(entry.parentPath, entry.name)).split(sep).join("/"),
  )
  .filter(
    (file) =>
      file === "index.html" ||
      (!legacy.has(file) &&
        !isIcon(file) &&
        !/(\.html|\.txt|\.map|^sw\.js)$/.test(file)),
  )
  .sort();

const hash = createHash("sha256").update(template);
let bytes = 0;
for (const file of files) {
  const content = readFileSync(join(out, file));
  bytes += content.length;
  hash.update(file).update(content);
}

// "/" y no "/index.html": muchos hostings redirigen el segundo.
const urls = files.map((file) => (file === "index.html" ? "/" : `/${file}`));

writeFileSync(
  join(out, "sw.js"),
  template
    .replace("__VERSION__", hash.digest("hex").slice(0, 12))
    .replace("__FILES__", () => JSON.stringify(urls)),
);
console.log(`sw.js: ${files.length} archivos, ${Math.round(bytes / 1024)} KB`);

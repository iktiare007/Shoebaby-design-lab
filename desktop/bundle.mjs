// Run from the repository root. Emit a single offline copy of the editor.
import { build } from "vite";
import { readFileSync, writeFileSync, mkdirSync } from "node:fs";
const out = "dist/portable";
mkdirSync(out, { recursive: true });
const uri = (path, mime) =>
  "data:" +
  mime +
  ";base64," +
  readFileSync("public/" + path).toString("base64");
const files = {
  icon: uri("icon.png", "image/png"),
  textures: uri("textures.jpg", "image/jpeg"),
  initial: uri("initial.webp", "image/webp"),
  pu: Array.from({ length: 4 }, (_, i) =>
    uri("pu" + i + ".webp", "image/webp"),
  ),
  categories: Array.from({ length: 5 }, (_, i) =>
    uri("category" + i + ".webp", "image/webp"),
  ),
};
const bundle = await build({
  publicDir: false,
  configFile: false,
  plugins: [
    {
      name: "local-images",
      enforce: "pre",
      transform(code, id) {
        if (id.endsWith("/src.jsx"))
          return code
            .replace('src="/icon.png"', "src={window.images.icon}")
            .replace('src="/initial.webp"', "src={window.images.initial}");
        if (id.endsWith("/PartsEditor.jsx"))
          return code.replace(
            '"/category" + i + ".webp"',
            "window.images.categories[i]",
          );
        if (id.endsWith("/model.js"))
          return code.replace('"/textures.jpg"', "window.images.textures");
        if (id.endsWith("/style.css"))
          return code.replace("url(/textures.jpg)", "var(--textures)");
      },
    },
  ],
  build: {
    write: false,
    cssCodeSplit: false,
    assetsInlineLimit: 1000000,
    rolldownOptions: { input: "src.jsx", output: { codeSplitting: false } },
  },
});
const scripts = bundle.output.filter((f) => f.type === "chunk");
const css = bundle.output.find((f) => f.fileName.endsWith(".css"));
if (scripts.length !== 1 || !css || bundle.output.length !== 2)
  throw Error("Unexpected external files");
const js = scripts[0].code.replace(/<\/script/gi, "<\\/script");
const html = `<!doctype html><html lang="en"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1">
<title>Shoe Baby Design Lab</title><link rel="icon"><style>${css.source}</style></head>
<body style="margin:0"><div id="root"></div>
<script>window.images=${JSON.stringify(files)};
document.querySelector('link').href=images.icon;
document.documentElement.style.setProperty('--textures','url('+images.textures+')');</script>
<script type="module">${js}</script></body></html>`;
writeFileSync(out + "/ShoeBabyDesignLab.html", html);

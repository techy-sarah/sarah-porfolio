import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { parsePost } from "./src/blog/parse.js";

const escape = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");

// Gives every article its own address and share title on any static host.
function blogPages() {
  let out;
  return {
    name: "blog-pages",
    configResolved(c) {
      out = resolve(c.root, c.build.outDir);
    },
    configureServer(server) {
      server.middlewares.use((req, _res, next) => {
        if (/^\/blog(\/[^./?]*)?\/?(\?.*)?$/.test(req.url)) req.url = "/blog/index.html";
        next();
      });
    },
    closeBundle() {
      const shell = readFileSync(`${out}/blog/index.html`, "utf8");
      for (const file of readdirSync("src/posts").filter((f) => f.endsWith(".md"))) {
        const post = parsePost(file, readFileSync(`src/posts/${file}`, "utf8"));
        if (post.draft) continue;
        const title = `${post.title}, Sarah Akan`;
        mkdirSync(`${out}/blog/${post.slug}`, { recursive: true });
        writeFileSync(
          `${out}/blog/${post.slug}/index.html`,
          shell
            .replaceAll("Blog, Sarah Akan", () => escape(title))
            .replaceAll("Personal articles by Sarah Akan, full-stack developer.", () => escape(post.summary || title))
        );
      }
    },
  };
}

export default defineConfig({
  plugins: [react(), blogPages()],
  build: { rollupOptions: { input: { main: "index.html", blog: "blog/index.html" } } },
});

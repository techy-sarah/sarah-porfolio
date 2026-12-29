import { mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { resolve } from "node:path";
import { createServer, defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import { links, seo, stack } from "./src/content.js";

// Netlify sets URL to the site's main address, so a new domain is picked up on
// the next deploy. Set SITE_URL to override it, or when building elsewhere.
const site = (process.env.SITE_URL || process.env.URL || "").replace(/\/$/, "");

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/"/g, "&quot;");
const abs = (path) => site + encodeURI(path);

const person = {
  "@type": "Person",
  "@id": abs("/#sarah"),
  name: "Sarah Akan",
  jobTitle: "Full-stack developer",
  url: abs("/"),
  image: abs("/sarah.webp"),
  address: { "@type": "PostalAddress", addressLocality: "Lagos", addressCountry: "NG" },
  sameAs: links.social.map(([, url]) => url),
  knowsAbout: stack.flatMap(([, tools]) => tools),
};

function head({ title, description, path, image = "/og.jpg", type = "website", ld, extra = "" }) {
  const url = abs(path);
  return `<title>${esc(title)}</title>
    <meta name="description" content="${esc(description)}" />
    ${site ? `<link rel="canonical" href="${url}" />` : ""}
    <meta property="og:site_name" content="Sarah Akan" />
    <meta property="og:type" content="${type}" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(description)}" />
    ${site ? `<meta property="og:url" content="${url}" />` : ""}
    <meta property="og:image" content="${abs(image)}" />
    <meta name="twitter:card" content="summary_large_image" />
    ${extra}
    <script type="application/ld+json">${JSON.stringify({ "@context": "https://schema.org", "@graph": ld }).replace(/</g, "\\u003c")}</script>`;
}

// After the bundle is built: writes every page as finished HTML with its own
// title, description and structured data, plus the sitemap and robots.txt.
function staticPages() {
  let out;
  return {
    name: "static-pages",
    apply: "build",
    configResolved(c) {
      out = resolve(c.root, c.build.outDir);
    },
    async closeBundle() {
      const server = await createServer({
        configFile: false,
        plugins: [react()],
        server: { middlewareMode: true },
        optimizeDeps: { disabled: true },
        appType: "custom",
        logLevel: "error",
      });
      try {
        const { render, posts } = await server.ssrLoadModule("/src/render.jsx");
        const shells = {
          home: readFileSync(`${out}/index.html`, "utf8"),
          blog: readFileSync(`${out}/blog/index.html`, "utf8"),
        };
        const write = (file, shell, meta, html) => {
          mkdirSync(resolve(out, file, ".."), { recursive: true });
          writeFileSync(
            `${out}/${file}`,
            shells[shell].replace(/<title>[\s\S]*?<!--seo-->/, () => meta).replace("<!--page-->", () => html)
          );
        };

        write(
          "index.html",
          "home",
          head({
            ...seo.home,
            path: "/",
            ld: [person, { "@type": "WebSite", name: "Sarah Akan", url: abs("/"), author: { "@id": person["@id"] } }],
          }),
          render.home()
        );
        write(
          "blog/index.html",
          "blog",
          head({ ...seo.blog, path: "/blog/", ld: [person, { "@type": "Blog", name: seo.blog.title, url: abs("/blog/") }] }),
          render.blog("")
        );
        for (const post of posts) {
          const path = `/blog/${post.slug}/`;
          const image = post.image || "/og.jpg";
          write(
            `blog/${post.slug}/index.html`,
            "blog",
            head({
              title: `${post.title} | Sarah Akan`,
              description: post.summary || post.title,
              path,
              image,
              type: "article",
              extra: `<meta property="article:published_time" content="${post.date}" />`,
              ld: [
                person,
                {
                  "@type": "BlogPosting",
                  headline: post.title,
                  description: post.summary,
                  datePublished: post.date,
                  dateModified: post.updated || post.date,
                  image: abs(image),
                  mainEntityOfPage: abs(path),
                  author: { "@id": person["@id"] },
                },
              ],
            }),
            render.blog(post.slug)
          );
        }
        write("404.html", "blog", `<title>Page not found | Sarah Akan</title>\n    <meta name="robots" content="noindex" />`, render.blog("missing"));

        const pages = [["/"], ["/blog/", posts[0]?.date], ...posts.map((p) => [`/blog/${p.slug}/`, p.updated || p.date])];
        if (site) {
          writeFileSync(
            `${out}/sitemap.xml`,
            `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${pages
              .map(([path, date]) => `  <url><loc>${esc(abs(path))}</loc>${date ? `<lastmod>${date}</lastmod>` : ""}</url>`)
              .join("\n")}\n</urlset>\n`
          );
        } else {
          console.warn("No site address: set SITE_URL to get canonical links and a sitemap.");
        }
        writeFileSync(`${out}/robots.txt`, `User-agent: *\nAllow: /\n${site ? `\nSitemap: ${site}/sitemap.xml\n` : ""}`);
      } finally {
        await server.close();
      }
    },
  };
}

// While developing, every /blog/ address is served by the one blog page.
const blogInDev = {
  name: "blog-in-dev",
  configureServer(server) {
    server.middlewares.use((req, _res, next) => {
      if (/^\/blog(\/[^./?]*)?\/?(\?.*)?$/.test(req.url)) req.url = "/blog/index.html";
      next();
    });
  },
};

export default defineConfig({
  plugins: [react(), blogInDev, staticPages()],
  build: { rollupOptions: { input: { main: "index.html", blog: "blog/index.html" } } },
});

# Sarah Akan, portfolio

A scroll-driven walk through a 3D garden, built with React, Vite and Three.js.

- `npm install`, then `npm run dev`
- Copy, links, projects and colours: `src/content.js`
- 3D world: `src/world/` (the route is generated from the `stops` list)
- Project screenshots: `public/work/<id>.webp`, 1456 x 800

SEO titles and descriptions are in `src/content.js`. `npm run build` writes every page as finished
HTML with a sitemap and robots.txt. The site address comes from Netlify (`URL`) or `SITE_URL`.

To add a project, add an entry to `projects` and a matching screenshot.
To write an article, copy `src/posts/_template.md`, rename it and write in Markdown.
The file name becomes the address: `/blog/<name>/`.

The contact form uses Netlify Forms. Turn on form detection in Netlify and add an email notification there.

Without WebGL the site falls back to a flat layout, and it respects reduced motion.

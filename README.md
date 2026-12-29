# Sarah Akan, portfolio

A scroll-driven walk through a 3D garden, built with React, Vite and Three.js.

- `npm install`, then `npm run dev`
- Copy, links, projects and colours: `src/content.js`
- 3D world: `src/world/` (the route is generated from the `stops` list)
- Project screenshots: `public/work/<id>.webp`, 1456 x 800

To add a project, add an entry to `projects` and a matching screenshot.
To write an article, copy `src/posts/_template.md`, rename it and write in Markdown.
The file name becomes the address: `/blog/<name>/`.

Without WebGL the site falls back to a flat layout, and it respects reduced motion.

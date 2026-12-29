// Turns pages into HTML at build time. Used by vite.config.js only.
import React from "react";
import { renderToString } from "react-dom/server";
import App from "./App.jsx";
import Blog, { posts } from "./blog/Blog.jsx";

const html = (app) => renderToString(<React.StrictMode>{app}</React.StrictMode>);

export const render = {
  home: () => html(<App />),
  blog: (slug) => html(<Blog slug={slug} />),
};
export { posts };

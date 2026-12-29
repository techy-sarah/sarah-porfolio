import React from "react";
import ReactDOM from "react-dom/client";
import { marked } from "marked";
import "@fontsource/dela-gothic-one/latin-400.css";
import "@fontsource-variable/schibsted-grotesk/wght.css";
import "../styles.css";
import "./blog.css";
import { links, projects } from "../content.js";
import { parsePost } from "./parse.js";

const files = import.meta.glob("../posts/*.md", { as: "raw", eager: true });
// Drafts show while running locally, never on the live site.
const posts = Object.entries(files)
  .map(([path, raw]) => parsePost(path, raw))
  .filter((p) => !p.slug.startsWith("_") && (!p.draft || import.meta.env.DEV))
  .sort((a, b) => b.date.localeCompare(a.date));

const skies = ["#ff9166", "#ffa3b8", "#cdb0ff", "#a4bcff", "#84d9dc", "#d9e45c"];
const sky = (post) => skies[posts.indexOf(post) % skies.length];
const day = (d) =>
  d && new Date(`${d}T00:00:00Z`).toLocaleDateString("en-GB", { day: "numeric", month: "long", year: "numeric", timeZone: "UTC" });

const work = `/#${projects[0].id}`;

const Header = () => (
  <header className="bar">
    <a href="/" className="mark">Sarah Akan</a>
    <nav aria-label="Main">
      <a href={work} className="wide">Work</a>
      <a href="/blog/">Blog</a>
      <a href="/#contact" className="key small coral">Hire me</a>
    </nav>
  </header>
);

const Index = () => (
  <main className="index">
    <h1 aria-label="Blog">
      {[..."BLOG"].map((c) => (
        <span key={c} aria-hidden="true">{c}</span>
      ))}
    </h1>
    {posts.length ? (
      <ol className="posts">
        {posts.map((p) => (
          <li key={p.slug} style={{ background: sky(p) }}>
            <a href={`/blog/${p.slug}/`}>
              <h2>{p.title}</h2>
              {p.summary && <p>{p.summary}</p>}
              <time dateTime={p.date}>{day(p.date)}{p.draft && " (draft)"}</time>
            </a>
          </li>
        ))}
      </ol>
    ) : (
      <p className="empty">
        My first article is on its way. Until then, <a href={work}>walk through my work</a>.
      </p>
    )}
  </main>
);

const Article = ({ post }) => (
  <main className="article">
    <div className="head" style={{ background: sky(post) }}>
      <h1>{post.title}</h1>
      <time dateTime={post.date}>{day(post.date)}</time>
    </div>
    <article dangerouslySetInnerHTML={{ __html: marked.parse(post.body) }} />
    <p className="end">
      <a href="/blog/" className="key ink">All articles</a>
      <a href={`mailto:${links.email}?subject=${encodeURIComponent(post.title)}`} className="key coral">Reply by email</a>
    </p>
  </main>
);

const Missing = () => (
  <main className="index">
    <h2>That article isn't here.</h2>
    <p className="empty"><a href="/blog/">See all articles</a></p>
  </main>
);

const slug = decodeURIComponent(location.pathname.replace(/^\/blog\/?/, "").replace(/\/(index\.html)?$/, "").replace(/^index\.html$/, ""));
const post = posts.find((p) => p.slug === slug);
if (post) document.title = `${post.title}, Sarah Akan`;

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <Header />
    {post ? <Article post={post} /> : slug ? <Missing /> : <Index />}
  </React.StrictMode>
);

// Reads one article: a few "key: value" lines between --- marks, then Markdown.
export function parsePost(path, raw) {
  const slug = path.split("/").pop().replace(/\.md$/, "");
  const m = raw.match(/^---\r?\n([\s\S]*?)\r?\n---\r?\n?([\s\S]*)$/);
  const meta = {};
  for (const line of (m ? m[1] : "").split(/\r?\n/)) {
    const i = line.indexOf(":");
    if (i > 0) meta[line.slice(0, i).trim()] = line.slice(i + 1).trim().replace(/^"(.*)"$/, "$1");
  }
  return {
    slug,
    title: meta.title || slug,
    date: meta.date || "",
    summary: meta.summary || "",
    image: meta.image || "",
    updated: meta.updated || "",
    draft: meta.draft === "true" || slug.startsWith("_"),
    body: m ? m[2] : raw,
  };
}

import React from "react";
import ReactDOM from "react-dom/client";

// The live site ships ready-made HTML, so React takes that over.
// While developing there is none and React draws the page itself.
export function mount(app) {
  const root = document.getElementById("root");
  const page = <React.StrictMode>{app}</React.StrictMode>;
  if (root.firstElementChild) ReactDOM.hydrateRoot(root, page);
  else ReactDOM.createRoot(root).render(page);
}

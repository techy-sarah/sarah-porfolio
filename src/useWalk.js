import { useCallback, useEffect, useRef, useState } from "react";
import { stops } from "./content.js";

const clamp = (n, a, b) => Math.min(b, Math.max(a, n));

// Ties page scroll to the 3D walk. Each section holds for a moment, then the
// next screen of scrolling carries the visitor on to the following stop.
export function useWalk(canvasRef) {
  const world = useRef(null);
  const [current, setCurrent] = useState(0);
  const [mode, setMode] = useState("loading"); // loading | walk | flat

  useEffect(() => {
    let cancelled = false;
    let raf = 0;
    const root = document.documentElement;
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const sections = stops.map((s) => document.getElementById(s.id));

    const read = () => {
      raf = 0;
      const y = window.scrollY;
      const vh = window.innerHeight;
      let pos = 0;
      sections.forEach((el, i) => {
        const top = el.offsetTop;
        if (y >= top) pos = i + clamp((y - top - (el.offsetHeight - vh)) / vh, 0, 1);
      });
      pos = clamp(pos, 0, stops.length - 1);
      sections.forEach((el, i) => {
        const o = clamp(1.25 - Math.abs(pos - i) * 3.4, 0, 1);
        el.style.setProperty("--show", o.toFixed(3));
      });
      root.style.setProperty("--walk", (pos / (stops.length - 1)).toFixed(4));
      const now = Math.round(pos);
      root.dataset.ground = stops[now].kind === "stack" ? "below" : "above";
      setCurrent(now);
      if (world.current) world.current.target = pos;
    };
    const onScroll = () => {
      raf ||= requestAnimationFrame(read);
    };
    // Tells the portrait how much room there is above the name.
    const hero = document.querySelector(".hero");
    const measure = () => {
      const pin = hero.parentElement.getBoundingClientRect().top;
      const header = document.querySelector(".bar .mark").getBoundingClientRect().bottom;
      world.current?.setHeroGap(header, hero.getBoundingClientRect().top - pin);
    };
    const heroSize = new ResizeObserver(measure);
    heroSize.observe(hero);
    const onResize = () => {
      world.current?.resize();
      measure();
      onScroll();
    };
    const onMove = (e) => {
      const w = world.current;
      if (!w) return;
      w.setPointer(e.clientX, e.clientY);
      if (e.pointerType === "mouse") {
        document.body.style.cursor = !e.target.closest("a,button,input,textarea,.tag") && w.linkAt() ? "pointer" : "";
      }
    };
    const onClick = (e) => {
      const w = world.current;
      if (!w || e.target.closest("a,button,input,textarea,.tag,.panel")) return;
      w.setPointer(e.clientX, e.clientY);
      const url = w.linkAt();
      if (url) window.open(url, "_blank", "noopener");
    };

    // The page renders after load, so follow a link such as /#muan by hand.
    const linked = sections.find((el) => `#${el.id}` === window.location.hash);
    if (linked) window.scrollTo({ top: linked.offsetTop + 2, behavior: "auto" });
    read();
    window.addEventListener("scroll", onScroll, { passive: true });
    window.addEventListener("resize", onResize);
    window.addEventListener("pointermove", onMove, { passive: true });
    window.addEventListener("click", onClick);

    // The words are readable at once; the garden loads behind them.
    (async () => {
      try {
        const [{ World }] = await Promise.all([
          import("./world/World.js"),
          document.fonts.load('64px "Dela Gothic One"').catch(() => {}),
        ]);
        if (cancelled) return;
        world.current = new World(canvasRef.current, stops, { reduced });
        measure();
        if (import.meta.env.DEV) window.__world = world.current;
        setMode("walk");
        read();
      } catch (err) {
        console.warn("3D view unavailable, showing the flat version.", err);
        if (!cancelled) setMode("flat");
      }
    })();

    return () => {
      cancelled = true;
      cancelAnimationFrame(raf);
      heroSize.disconnect();
      window.removeEventListener("scroll", onScroll);
      window.removeEventListener("resize", onResize);
      window.removeEventListener("pointermove", onMove);
      window.removeEventListener("click", onClick);
      world.current?.dispose();
      world.current = null;
    };
  }, [canvasRef]);

  const goTo = useCallback((i) => {
    const el = document.getElementById(stops[i].id);
    const reduced = matchMedia("(prefers-reduced-motion: reduce)").matches;
    window.scrollTo({ top: el.offsetTop + 2, behavior: reduced ? "auto" : "smooth" });
    history.replaceState(null, "", `#${stops[i].id}`);
  }, []);

  const celebrate = useCallback(() => world.current?.celebrate(), []);
  return { current, mode, goTo, celebrate };
}

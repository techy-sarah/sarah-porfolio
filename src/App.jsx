import React, { useRef, useState } from "react";
import { links, projects, stack, stops } from "./content.js";
import { useWalk } from "./useWalk.js";

const Stop = ({ id, side, flat, children }) => {
  const stop = stops.find((s) => s.id === id);
  return (
    <section id={id} className={`stop ${side}`} style={flat ? { background: stop.sky } : undefined}>
      <div className="pin">{children}</div>
    </section>
  );
};

const Out = ({ href, children, ...rest }) => (
  <a href={href} target="_blank" rel="noopener noreferrer" {...rest}>
    {children}
  </a>
);

function ContactForm({ onSent }) {
  const form = useRef(null);
  const [status, setStatus] = useState("idle"); // idle | sending | sent | failed

  const send = async (e) => {
    e.preventDefault();
    if (status === "sending") return;
    setStatus("sending");
    try {
      // Netlify collects the message; public/__forms.html tells it about the form.
      const res = await fetch("/__forms.html", {
        method: "POST",
        headers: { "Content-Type": "application/x-www-form-urlencoded" },
        body: new URLSearchParams(new FormData(form.current)).toString(),
      });
      if (!res.ok) throw new Error(`Form returned ${res.status}`);
      form.current.reset();
      setStatus("sent");
      onSent();
    } catch {
      setStatus("failed");
    }
  };

  return (
    <form ref={form} name="contact" onSubmit={send}>
      <input type="hidden" name="form-name" value="contact" />
      <input type="hidden" name="subject" value="New message from your portfolio" />
      <p hidden>
        <input name="bot-field" tabIndex={-1} autoComplete="off" aria-label="Leave this empty" />
      </p>
      <div className="pair">
        <label>
          Name
          <input name="name" type="text" autoComplete="name" required />
        </label>
        <label>
          Email
          <input name="email" type="email" autoComplete="email" required />
        </label>
      </div>
      <label>
        What are you building?
        <textarea name="message" rows={3} required />
      </label>
      <button className="key coral" disabled={status === "sending"}>
        {status === "sending" ? "Sending" : "Send message"}
      </button>
      <p className="status" role="status">
        {status === "sent" && "Message sent. I'll reply by email."}
        {status === "failed" && (
          <>
            That didn't send. Email me at <a href={`mailto:${links.email}`}>{links.email}</a>.
          </>
        )}
      </p>
    </form>
  );
}

export default function App() {
  const canvas = useRef(null);
  const { current, mode, goTo, celebrate } = useWalk(canvas);
  const flat = mode === "flat";
  const last = stops.length - 1;
  const go = (id) => (e) => {
    e.preventDefault();
    goTo(stops.findIndex((s) => s.id === id));
  };

  return (
    <div className={`site ${mode}`}>
      <canvas ref={canvas} className="world" aria-hidden="true" />

      <header className="bar">
        <a href="#home" className="mark" onClick={go("home")}>
          Sarah Akan
        </a>
        <nav aria-label="Main">
          <a href={`#${projects[0].id}`} className="wide" onClick={go(projects[0].id)}>Work</a>
          <a href="#stack" className="wide" onClick={go("stack")}>Stack</a>
          <a href="/blog/">Blog</a>
          <a href={links.resume} download="sarah-akan-resume.pdf">Resume</a>
          <a href="#contact" className="key small coral" onClick={go("contact")}>Hire me</a>
        </nav>
      </header>

      <main>
        <Stop id="home" side="left" flat={flat}>
          <div className="hero">
            <h1>
              Sarah Akan <span className="role">Full-stack developer</span>
            </h1>
            <p className="line">I design, build and ship web products, from interface to database. Based in Lagos, available for freelance work.</p>
            <div className="actions">
              <a href={`#${projects[0].id}`} className="key ink" onClick={go(projects[0].id)}>Walk through my work</a>
              <a href="#contact" className="key" onClick={go("contact")}>Hire me</a>
            </div>
          </div>
          {flat && <img className="still person" src="/sarah.webp" alt="Sarah Akan" />}
        </Stop>

        {projects.map((p, i) => (
          <Stop key={p.id} id={p.id} side={i % 2 ? "left" : "right"} flat={flat}>
            <article className="tag">
              <h2>{p.title}</h2>
              <p>{p.desc}</p>
              <ul className="stack">
                {p.stack.map((s) => (
                  <li key={s}>{s}</li>
                ))}
              </ul>
              <Out href={p.url} className="key coral" aria-label={`Visit ${p.title}`}>
                Visit site
              </Out>
            </article>
            {flat && <img className="still" src={`/work/${p.id}.webp`} alt={`${p.title} home page`} />}
          </Stop>
        ))}

        <Stop id="stack" side="left" flat={flat}>
          <div className="under">
            <h2>The full stack, roots included.</h2>
            <dl>
              {stack.map(([name, tools]) => (
                <div key={name}>
                  <dt>{name}</dt>
                  <dd>{tools.join(", ")}</dd>
                </div>
              ))}
            </dl>
          </div>
        </Stop>

        <Stop id="contact" side="right" flat={flat}>
          <div className="panel">
            <h2>Let's build yours.</h2>
            <ContactForm onSent={celebrate} />
            <p className="direct">
              <a href={`mailto:${links.email}`}>{links.email}</a>
              <a href={`tel:${links.phone}`}>+234 912 246 9375</a>
            </p>
            <p className="social">
              {links.social.map(([name, url]) => (
                <Out key={name} href={url}>{name}</Out>
              ))}
            </p>
          </div>
        </Stop>
      </main>

      <nav className="trail" aria-label="Stops on the walk">
        <ol data-at={`${current + 1} / ${stops.length}`}>
          {stops.map((s, i) => (
            <li key={s.id} className={i === current ? "here" : i < current ? "done" : ""}>
              <button onClick={() => goTo(i)} aria-label={s.label} aria-current={i === current ? "step" : undefined}>
                <span>{s.label}</span>
              </button>
            </li>
          ))}
        </ol>
        <button className="key next" onClick={() => goTo(current === last ? 0 : current + 1)}>
          {current === last ? "Restart" : <>Next<span className="wide">: {stops[current + 1].label}</span></>}
        </button>
      </nav>
    </div>
  );
}

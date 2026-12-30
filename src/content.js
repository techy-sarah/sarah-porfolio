// All site copy and links live here.
export const links = {
  email: "akansarah7@gmail.com",
  phone: "+2349122469375",
  resume: "/Sarah Akan CV resume.pdf",
  social: [
    ["GitHub", "https://github.com/techy-sarah"],
    ["LinkedIn", "https://www.linkedin.com/in/sarah-akan-738310222/"],
    ["X", "https://x.com/techy_queen"],
  ],
};

// What search engines and link previews show. Keep titles under 60 characters
// and descriptions under 160.
export const seo = {
  home: {
    title: "Sarah Akan | Full-Stack Developer in Lagos, Nigeria",
    description:
      "Sarah Akan is a full-stack developer in Lagos, Nigeria, building web apps with React, Next.js and Node.js. See the work and hire for freelance projects.",
  },
  blog: {
    title: "Blog | Sarah Akan, Full-Stack Developer",
    description: "Articles by Sarah Akan, a full-stack developer in Lagos, on building web products from interface to database.",
  },
};

// sky: the colour of the world at that stop. petals: [back, front].
export const projects = [
  {
    id: "muan",
    title: "MUAN",
    desc: "One home for six Nigerian businesses, from recruitment to solar, told as a scrolling story.",
    stack: ["JavaScript", "GSAP", "HTML & CSS", "Netlify"],
    url: "https://muansng.com/",
    sky: "#8fdcae",
    petals: ["#ff6a2b", "#fff3d6"],
  },
  {
    id: "flagstats",
    title: "FlagStats",
    desc: "One verified career record for African flag football athletes. I built the full platform, before a later UI redesign.",
    stack: ["Next.js", "Tailwind CSS", "Cloudinary", "Vercel"],
    url: "https://www.flagstats.africa/",
    sky: "#9bd1ff",
    petals: ["#ffb800", "#fff3d6"],
  },
  {
    id: "sendmercury",
    title: "SendMercury",
    desc: "List once, sell on 70+ online stores. I led the build of the vendor and admin dashboards.",
    stack: ["Next.js", "Node.js", "Zustand", "Stripe", "Paystack"],
    url: "https://sendmercuryapp.com/",
    sky: "#ff9166",
    petals: ["#1f3fd6", "#fff3d6"],
  },
  {
    id: "exchangepal",
    title: "ExchangePal",
    desc: "Currency exchange and transfers. I led the website and the real-time admin dashboard.",
    stack: ["Next.js", "TypeScript", "Tailwind CSS", "REST APIs"],
    url: "https://www.exchangepal.com/",
    sky: "#ffa3b8",
    petals: ["#ff5a1f", "#ffd23f"],
  },
  {
    id: "zedintro",
    title: "Zedintro",
    desc: "Experts get paid for their time. I built core user flows and the API integration behind them.",
    stack: ["React", "TypeScript", "Tailwind CSS", "REST APIs"],
    url: "https://zedintro.com/",
    sky: "#cdb0ff",
    petals: ["#ffb800", "#ff6b5e"],
  },
  {
    id: "hirefoster",
    title: "Hirefoster",
    desc: "Matches companies with growth marketers across Africa. I built it from scratch.",
    stack: ["Next.js", "Airtable API", "Tailwind CSS", "Analytics"],
    url: "https://hirefoster.com/",
    sky: "#a4bcff",
    petals: ["#ff6b5e", "#fff3d6"],
  },
  {
    id: "zedflo",
    title: "Zedflo",
    desc: "Pay-for-results sales for B2B companies. A lead-generating site with tracking built in.",
    stack: ["Next.js", "Airtable API", "Tailwind CSS", "Analytics"],
    url: "https://www.zedflo.com/",
    sky: "#84d9dc",
    petals: ["#e8368f", "#ffd23f"],
  },
  {
    id: "zedi",
    title: "Zedi",
    desc: "A growth company's site, run by its own team through a CMS and tuned for search.",
    stack: ["Astro", "Contentful", "Airtable API", "Storybook"],
    url: "https://zedi.africa/",
    sky: "#d9e45c",
    petals: ["#6a3df0", "#ffa3b8"],
  },
];

export const stack = [
  ["Interface", ["React", "Next.js", "Vue.js", "TypeScript", "Astro", "Tailwind CSS"]],
  ["Server", ["Node.js", "Django", "REST APIs"]],
  ["Data & CMS", ["Neon", "Supabase", "Firebase", "Airtable", "Sanity", "Contentful"]],
  ["Payments", ["Stripe", "Paystack"]],
  ["Hosting", ["Cloudflare", "Vercel", "Netlify"]],
];

// Every stop on the walk, in order. The 3D route is generated from this list.
export const stops = [
  { id: "home", label: "Start", kind: "gate", sky: "#ffc21f", petals: ["#ff6b5e", "#fff3d6"] },
  ...projects.map((p) => ({ ...p, label: p.title, kind: "project" })),
  { id: "stack", label: "The stack", kind: "stack", sky: "#17110a" },
  { id: "contact", label: "Hire me", kind: "contact", sky: "#ffc21f", petals: ["#1f3fd6", "#fff3d6"] },
];

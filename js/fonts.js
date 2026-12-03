export const FONT_PAIRS = [
  { heading: "Playfair Display", body: "Source Sans 3", hw: 700, feel: "Classic & trusted", hs: "serif", bs: "sans-serif" },
  { heading: "Space Grotesk", body: "Inter", hw: 700, feel: "Modern & techy", hs: "sans-serif", bs: "sans-serif" },
  { heading: "DM Serif Display", body: "DM Sans", hw: 400, feel: "Warm & editorial", hs: "serif", bs: "sans-serif" },
  { heading: "Fraunces", body: "Inter", hw: 600, feel: "Crafted & characterful", hs: "serif", bs: "sans-serif" },
  { heading: "Montserrat", body: "Lora", hw: 700, feel: "Confident & readable", hs: "sans-serif", bs: "serif" },
  { heading: "Poppins", body: "Open Sans", hw: 600, feel: "Friendly & clear", hs: "sans-serif", bs: "sans-serif" },
  { heading: "Archivo Black", body: "Archivo", hw: 400, feel: "Loud & punchy", hs: "sans-serif", bs: "sans-serif" },
  { heading: "Cormorant Garamond", body: "Proza Libre", hw: 600, feel: "Elegant & refined", hs: "serif", bs: "sans-serif" },
  { heading: "Bebas Neue", body: "Roboto", hw: 400, feel: "Bold & sporty", hs: "sans-serif", bs: "sans-serif" },
  { heading: "Nunito", body: "Nunito Sans", hw: 800, feel: "Soft & approachable", hs: "sans-serif", bs: "sans-serif" },
];
export function pair(i) { return FONT_PAIRS[i] || FONT_PAIRS[0]; }
const loaded = new Set();
/** Load a pairing from Google Fonts on demand (CORS-enabled so PNG export can embed it). */
export function loadPair(i) {
  const p = pair(i);
  const key = p.heading + "|" + p.body;
  if (loaded.has(key)) return;
  loaded.add(key);
  const fam = (n, w) => "family=" + encodeURIComponent(n).replace(/%20/g, "+") + (w ? ":wght@" + w : "");
  const hw = p.heading === p.body ? "400;600;700" : String(p.hw);
  const href = `https://fonts.googleapis.com/css2?${fam(p.heading, hw)}&${fam(p.body, "400;600")}&display=swap`;
  const link = document.createElement("link");
  link.rel = "stylesheet"; link.href = href; link.crossOrigin = "anonymous";
  document.head.appendChild(link);
}
export function headingStack(p) { return `"${p.heading}", ${p.hs}`; }
export function bodyStack(p) { return `"${p.body}", ${p.bs}`; }

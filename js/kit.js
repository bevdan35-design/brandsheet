/* global LZString */
export const INDUSTRIES = ["Food & drink", "Beauty & wellness", "Home services", "Retail", "Professional services", "Creative", "Fitness", "Other"];
export const COLOR_ROLES = [
  { key: "primary", label: "Primary", use: "Logo, headlines, main buttons" },
  { key: "secondary", label: "Secondary", use: "Supporting shapes, sections" },
  { key: "accent", label: "Accent", use: "Highlights, sale tags, links (sparingly)" },
  { key: "dark", label: "Dark neutral", use: "Body text, dark backgrounds" },
  { key: "light", label: "Light neutral", use: "Page backgrounds, cards" },
];
export const STARTER_PALETTES = [
  { name: "Forest bakery", colors: { primary: "#4A5D3A", secondary: "#B5652F", accent: "#E3B85B", dark: "#2A231C", light: "#F7F1E6" } },
  { name: "Coastal calm", colors: { primary: "#1F5F7A", secondary: "#6FA8A3", accent: "#F2A65A", dark: "#14232B", light: "#F4F8F8" } },
  { name: "Blush studio", colors: { primary: "#8C3B5A", secondary: "#D9A5B3", accent: "#C9A45C", dark: "#2B1B22", light: "#FBF4F5" } },
  { name: "Trade & tool", colors: { primary: "#1E3A5F", secondary: "#F2B705", accent: "#D9480F", dark: "#111827", light: "#F5F6F8" } },
  { name: "Titanium luxe", colors: { primary: "#16181D", secondary: "#6B717C", accent: "#C9A45C", dark: "#0B0C0F", light: "#ECEEF1" } },
  { name: "Fresh citrus", colors: { primary: "#2E7D32", secondary: "#FFB300", accent: "#F4511E", dark: "#1B2A1C", light: "#FFFBEF" } },
];

export function defaultKit() {
  return {
    name: "", tagline: "", industry: "Other", city: "", what: "", customer: "",
    logo: { mode: "generated", style: "wordmark", dataUrl: "" },
    colors: { primary: "#2F5D50", secondary: "#C97B4A", accent: "#E8C468", dark: "#1C2321", light: "#F6F3EC" },
    fontPair: 0,
    voice: { formal: 50, serious: 50, classic: 50, reserved: 50, personality: [], use: [], avoid: [] },
  };
}
export const exampleKit = {
  name: "Juniper & Rye", tagline: "Slow-proofed bread, baked daily", industry: "Food & drink", city: "Portland",
  what: "We bake sourdough and seasonal pastries from scratch every morning", customer: "Neighbours who care where their food comes from",
  logo: { mode: "generated", style: "stacked", dataUrl: "" },
  colors: { ...STARTER_PALETTES[0].colors },
  fontPair: 2,
  voice: { formal: 65, serious: 40, classic: 30, reserved: 45, personality: ["Warm", "Honest", "Crafted"], use: ["fresh", "neighbour", "by hand"], avoid: ["cheap", "artisanal"] },
};

/** Merge unknown input onto defaults so missing/bad fields never crash. */
export function sanitizeKit(raw) {
  const d = defaultKit();
  if (!raw || typeof raw !== "object") return d;
  const r = raw;
  const str = (v, f) => (typeof v === "string" ? v.slice(0, 300) : f);
  const arr = (v) => (Array.isArray(v) ? v.filter((x) => typeof x === "string").map((x) => x.slice(0, 40)).slice(0, 20) : []);
  const num = (v, f) => (typeof v === "number" && v >= 0 && v <= 100 ? v : f);
  const hex = (v, f) => (typeof v === "string" && /^#[0-9a-f]{6}$/i.test(v) ? v.toUpperCase() : f);
  const lg = r.logo && typeof r.logo === "object" ? r.logo : {};
  const c = r.colors && typeof r.colors === "object" ? r.colors : {};
  const v = r.voice && typeof r.voice === "object" ? r.voice : {};
  const dataUrl = typeof lg.dataUrl === "string" && /^data:image\/(png|jpeg|svg\+xml|webp);/.test(lg.dataUrl) ? lg.dataUrl : "";
  return {
    name: str(r.name, ""), tagline: str(r.tagline, ""),
    industry: INDUSTRIES.includes(r.industry) ? r.industry : "Other",
    city: str(r.city, ""), what: str(r.what, ""), customer: str(r.customer, ""),
    logo: {
      mode: lg.mode === "upload" && dataUrl ? "upload" : "generated",
      style: lg.style === "monogram" || lg.style === "stacked" ? lg.style : "wordmark",
      dataUrl,
    },
    colors: Object.fromEntries(COLOR_ROLES.map(({ key }) => [key, hex(c[key], d.colors[key])])),
    fontPair: Number.isInteger(r.fontPair) && r.fontPair >= 0 && r.fontPair < 10 ? r.fontPair : 0,
    voice: {
      formal: num(v.formal, 50), serious: num(v.serious, 50), classic: num(v.classic, 50), reserved: num(v.reserved, 50),
      personality: arr(v.personality).slice(0, 3), use: arr(v.use), avoid: arr(v.avoid),
    },
  };
}

const KEY = "brandsheet.kit.v1";
export function loadKit() { try { const s = localStorage.getItem(KEY); return s ? sanitizeKit(JSON.parse(s)) : null; } catch { return null; } }
export function saveKit(k) { try { localStorage.setItem(KEY, JSON.stringify(k)); return true; } catch { return false; } }
export function clearKit() { try { localStorage.removeItem(KEY); } catch { /* ignore */ } }

export function encodeShare(k) {
  const copy = { ...k, logo: { ...k.logo, dataUrl: "", mode: "generated" } };
  return LZString.compressToEncodedURIComponent(JSON.stringify(copy));
}
export function decodeShare(hash) {
  try {
    const raw = (hash || "").replace(/^#/, "");
    if (!raw) return null;
    const s = LZString.decompressFromEncodedURIComponent(raw);
    if (!s) return null;
    return sanitizeKit(JSON.parse(s));
  } catch { return null; }
}

export function tokensCss(k, p) {
  return `:root {\n${Object.entries(k.colors).map(([r, h]) => `  --brand-${r}: ${h};`).join("\n")}\n  --font-heading: "${p.heading}", ${p.hs};\n  --font-body: "${p.body}", ${p.bs};\n  --text-h1: 48px;\n  --text-h2: 32px;\n  --text-h3: 20px;\n  --text-body: 16px;\n  --text-small: 14px;\n}`;
}
export function tokensTailwind(k, p) {
  return `/* Tailwind v4 (@theme) */\n@theme {\n${Object.entries(k.colors).map(([r, h]) => `  --color-brand-${r}: ${h};`).join("\n")}\n  --font-heading: "${p.heading}", ${p.hs};\n  --font-body: "${p.body}", ${p.bs};\n}\n\n/* Tailwind v3 (tailwind.config.js) */\ntheme: { extend: {\n  colors: { brand: { ${Object.entries(k.colors).map(([r, h]) => `${r}: "${h}"`).join(", ")} } },\n  fontFamily: { heading: ["${p.heading}", "${p.hs}"], body: ["${p.body}", "${p.bs}"] },\n} }`;
}
export function tokensJson(k, p) {
  return JSON.stringify({ name: k.name, colors: k.colors, fonts: { heading: p.heading, body: p.body }, scale: { h1: 48, h2: 32, h3: 20, body: 16, small: 14 } }, null, 2);
}

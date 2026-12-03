// Pure color utilities (WCAG 2.1 contrast, HSL math, harmonies).
export function isValidHex(hex) { return typeof hex === "string" && /^#?([0-9a-f]{3}|[0-9a-f]{6})$/i.test(hex.trim()); }
export function normalizeHex(hex) {
  let h = hex.trim().replace("#", "");
  if (h.length === 3) h = h.split("").map((c) => c + c).join("");
  return ("#" + h).toUpperCase();
}
export function hexToRgb(hex) {
  if (!isValidHex(hex)) return { r: 0, g: 0, b: 0 };
  const h = normalizeHex(hex).slice(1);
  return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
}
export function rgbToHex({ r, g, b }) {
  const c = (n) => Math.round(Math.max(0, Math.min(255, n))).toString(16).padStart(2, "0");
  return ("#" + c(r) + c(g) + c(b)).toUpperCase();
}
export function rgbToHsl({ r, g, b }) {
  const rr = r / 255, gg = g / 255, bb = b / 255;
  const max = Math.max(rr, gg, bb), min = Math.min(rr, gg, bb);
  const l = (max + min) / 2;
  let h = 0, s = 0;
  if (max !== min) {
    const d = max - min;
    s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
    if (max === rr) h = (gg - bb) / d + (gg < bb ? 6 : 0);
    else if (max === gg) h = (bb - rr) / d + 2;
    else h = (rr - gg) / d + 4;
    h *= 60;
  }
  return { h, s: s * 100, l: l * 100 };
}
export function hslToRgb({ h, s, l }) {
  const hh = (((h % 360) + 360) % 360) / 360, ss = s / 100, ll = l / 100;
  if (ss === 0) return { r: ll * 255, g: ll * 255, b: ll * 255 };
  const q = ll < 0.5 ? ll * (1 + ss) : ll + ss - ll * ss;
  const p = 2 * ll - q;
  const f = (t) => {
    if (t < 0) t += 1;
    if (t > 1) t -= 1;
    if (t < 1 / 6) return p + (q - p) * 6 * t;
    if (t < 1 / 2) return q;
    if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
    return p;
  };
  return { r: f(hh + 1 / 3) * 255, g: f(hh) * 255, b: f(hh - 1 / 3) * 255 };
}
export const hexToHsl = (hex) => rgbToHsl(hexToRgb(hex));
export const hslToHex = (hsl) => rgbToHex(hslToRgb(hsl));

export function relativeLuminance(hex) {
  const { r, g, b } = hexToRgb(hex);
  const ch = (v) => { const c = v / 255; return c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
  return 0.2126 * ch(r) + 0.7152 * ch(g) + 0.0722 * ch(b);
}
export function contrastRatio(a, b) {
  const la = relativeLuminance(a), lb = relativeLuminance(b);
  const hi = Math.max(la, lb), lo = Math.min(la, lb);
  return (hi + 0.05) / (lo + 0.05);
}
export function wcag(ratio) { return { aa: ratio >= 4.5, aaLarge: ratio >= 3, aaa: ratio >= 7 }; }
export function wcagLabel(ratio) {
  if (ratio >= 7) return "AAA";
  if (ratio >= 4.5) return "AA";
  if (ratio >= 3) return "AA Large";
  return "Fail";
}

/** Nudge fg lightness (keeping hue/saturation) until it reaches target contrast vs bg. */
export function adjustToContrast(fg, bg, target = 4.5) {
  if (contrastRatio(fg, bg) >= target) return normalizeHex(fg);
  const hsl = hexToHsl(fg);
  const dirs = relativeLuminance(bg) > 0.18 ? [-1, 1] : [1, -1];
  for (const dir of dirs) {
    for (let step = 0.5; step <= 100; step += 0.5) {
      const l = hsl.l + dir * step;
      if (l < 0 || l > 100) break;
      const cand = hslToHex({ ...hsl, l });
      if (contrastRatio(cand, bg) >= target) return cand;
    }
  }
  return relativeLuminance(bg) > 0.18 ? "#000000" : "#FFFFFF";
}

/** Returns [secondary, accent, dark, light] derived from primary. */
export function harmonies(primary, kind) {
  const { h, s, l } = hexToHsl(primary);
  const dark = hslToHex({ h, s: Math.min(s, 25), l: 12 });
  const light = hslToHex({ h, s: Math.min(s, 30), l: 96 });
  switch (kind) {
    case "complementary": return [hslToHex({ h: h + 180, s, l }), hslToHex({ h: h + 180, s: Math.min(100, s + 10), l: Math.min(70, l + 15) }), dark, light];
    case "analogous": return [hslToHex({ h: h + 30, s, l }), hslToHex({ h: h - 30, s, l }), dark, light];
    case "triadic": return [hslToHex({ h: h + 120, s, l }), hslToHex({ h: h + 240, s, l }), dark, light];
    case "monochrome":
    default: return [hslToHex({ h, s, l: Math.max(10, l - 20) }), hslToHex({ h, s, l: Math.min(85, l + 20) }), dark, light];
  }
}
export function formatRgb(hex) { const { r, g, b } = hexToRgb(hex); return `rgb(${r}, ${g}, ${b})`; }
export function formatHsl(hex) { const { h, s, l } = hexToHsl(hex); return `hsl(${Math.round(h)}, ${Math.round(s)}%, ${Math.round(l)}%)`; }
export function readableOn(bg) { return contrastRatio("#FFFFFF", bg) >= contrastRatio("#000000", bg) ? "#FFFFFF" : "#000000"; }

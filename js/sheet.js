import { COLOR_ROLES } from "./kit.js";
import { contrastRatio, formatHsl, formatRgb, hexToRgb, readableOn, wcagLabel } from "./color.js";
import { pair, headingStack, bodyStack, loadPair } from "./fonts.js";
import { SLIDERS, voiceSamples } from "./voice.js";

export function esc(s) {
  return String(s ?? "").replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
export function initials(name) {
  const words = (name || "").replace(/[^\p{L}\p{N}\s&]/gu, " ").split(/\s+/).filter((w) => w && w !== "&");
  if (!words.length) return "B";
  return (words.length === 1 ? words[0].slice(0, 2) : words[0][0] + words[1][0]).toUpperCase();
}

/** Generated logo as an inline SVG string (fg on transparent background). */
export function logoSvg(k, fg, { accent } = {}) {
  const p = pair(k.fontPair);
  const name = (k.name || "Your Brand").trim();
  const fam = esc(headingStack(p)).replace(/&quot;/g, "'");
  const acc = accent || k.colors.accent;
  if (k.logo.style === "monogram") {
    const ini = esc(initials(name));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 200 200" role="img" aria-label="${esc(name)} monogram logo"><circle cx="100" cy="100" r="92" fill="none" stroke="${fg}" stroke-width="6"/><circle cx="100" cy="100" r="80" fill="none" stroke="${acc}" stroke-width="2"/><text x="100" y="100" text-anchor="middle" dominant-baseline="central" font-family="${fam}" font-weight="${p.hw}" font-size="${ini.length > 1 ? 78 : 96}" fill="${fg}">${ini}</text></svg>`;
  }
  if (k.logo.style === "stacked") {
    const words = name.split(/\s+/);
    const mid = Math.ceil(words.length / 2);
    const l1 = esc(words.slice(0, mid).join(" ").toUpperCase());
    const l2 = esc(words.slice(mid).join(" ").toUpperCase());
    const longest = Math.max(l1.length, l2.length, 4);
    const fs = Math.min(56, Math.floor(360 / longest));
    return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 320 180" role="img" aria-label="${esc(name)} stacked logo"><text x="160" y="${l2 ? 70 : 100}" text-anchor="middle" font-family="${fam}" font-weight="${p.hw}" font-size="${fs}" letter-spacing="3" fill="${fg}">${l1}</text>${l2 ? `<line x1="110" y1="92" x2="210" y2="92" stroke="${acc}" stroke-width="3"/><text x="160" y="${92 + fs + 8}" text-anchor="middle" font-family="${fam}" font-weight="${p.hw}" font-size="${fs}" letter-spacing="3" fill="${fg}">${l2}</text>` : ""}</svg>`;
  }
  const n = esc(name);
  const fs = Math.min(64, Math.floor(820 / Math.max(name.length, 6)));
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 480 120" role="img" aria-label="${n} wordmark logo"><text x="240" y="66" text-anchor="middle" dominant-baseline="central" font-family="${fam}" font-weight="${p.hw}" font-size="${fs}" fill="${fg}">${n}</text><rect x="200" y="${66 + fs / 2 + 6}" width="80" height="4" rx="2" fill="${acc}"/></svg>`;
}

export function logoMarkup(k, fg) {
  if (k.logo.mode === "upload" && k.logo.dataUrl) return `<img src="${esc(k.logo.dataUrl)}" alt="${esc(k.name || "Brand")} logo" />`;
  return logoSvg(k, fg);
}

function badge(fg, bg, small = false) {
  const r = contrastRatio(fg, bg);
  const label = wcagLabel(r);
  return `<span class="bs-badge" style="background:${bg};color:${fg};border:1px solid ${fg}33" title="${esc(fg)} on ${esc(bg)}">${small ? "" : "Aa "}${r.toFixed(2)} · ${label}</span>`;
}

/** Full one-page brand sheet in the user's own brand. */
export function renderSheet(k) {
  loadPair(k.fontPair);
  const p = pair(k.fontPair);
  const c = k.colors;
  const H = esc(headingStack(p)), B = esc(bodyStack(p));
  const name = esc(k.name.trim() || "Your Business");
  const s = voiceSamples(k);
  const onPrimary = readableOn(c.primary);
  const textOnLight = contrastRatio(c.dark, c.light) >= 4.5 ? c.dark : readableOn(c.light);
  const swatches = COLOR_ROLES.map(({ key, label, use }) => {
    const hex = c[key];
    const { r, g, b } = hexToRgb(hex);
    return `<div class="bs-swatch">
      <div class="bs-chip" style="background:${hex};color:${readableOn(hex)}"><span style="font-family:${H}">Aa</span></div>
      <div class="bs-swmeta">
        <strong>${label}</strong>
        <code>${hex}</code>
        <small>${formatRgb(hex)}</small>
        <small>${formatHsl(hex)}</small>
        <small>CMYK ≈ ${cmyk(r, g, b)}</small>
        <em>${use}</em>
        <div class="bs-badges">${key !== "light" ? badge(hex, c.light) : ""}${key !== "dark" ? badge(hex, c.dark) : ""}</div>
      </div>
    </div>`;
  }).join("");
  const bars = SLIDERS.map(({ key, left, right }) => `<div class="bs-bar"><span>${left}</span><div class="bs-track" style="background:${c.light === "#FFFFFF" ? "#eee" : c.dark + "22"}"><i style="left:${k.voice[key]}%;background:${c.primary}"></i></div><span>${right}</span></div>`).join("");
  const chips = (arr, style) => (arr.length ? arr.map((w) => `<span class="bs-tag" style="${style}">${esc(w)}</span>`).join("") : `<span class="bs-empty">—</span>`);
  const loc = [esc(k.industry !== "Other" ? k.industry : ""), esc(k.city)].filter(Boolean).join(" · ");
  return `<article class="bs-sheet" style="--p:${c.primary};--s:${c.secondary};--a:${c.accent};--d:${c.dark};--l:${c.light};background:${c.light};color:${textOnLight};font-family:${B}" aria-label="Brand sheet for ${name}">
    <header class="bs-head">
      <div class="bs-titleblock">
        <p class="bs-kicker" style="color:${textOnLight}">Brand guidelines${loc ? " · " + loc : ""}</p>
        <h1 style="font-family:${H};font-weight:${p.hw};color:${contrastRatio(c.primary, c.light) >= 3 ? c.primary : textOnLight}">${name}</h1>
        ${k.tagline ? `<p class="bs-tagline">${esc(k.tagline)}</p>` : ""}
        ${k.what ? `<p class="bs-what">${esc(k.what)}</p>` : ""}
        ${k.customer ? `<p class="bs-who"><b>For:</b> ${esc(k.customer)}</p>` : ""}
      </div>
      <div class="bs-logos">
        <figure class="bs-logo" style="background:#FFFFFF"><div class="bs-clear">${logoMarkup(k, contrastRatio(c.primary, "#FFFFFF") >= 3 ? c.primary : c.dark)}</div></figure>
        <figure class="bs-logo" style="background:${c.dark}"><div class="bs-clear" style="border-color:${c.light}55">${k.logo.mode === "upload" && k.logo.dataUrl ? logoMarkup(k) : logoSvg(k, c.light)}</div></figure>
        <figcaption>Dashed line = clear space (keep it empty). Minimum size: 24px tall on screen, 0.5in in print.</figcaption>
      </div>
    </header>

    <section><h2 style="font-family:${H}">Color palette</h2><div class="bs-swatches">${swatches}</div>
    <p class="bs-note">Badges show contrast for text in that color on the light / dark neutral. AA (4.5:1) is the minimum for body text; AA Large (3:1) is OK for big headlines only.</p></section>

    <div class="bs-cols">
      <section><h2 style="font-family:${H}">Typography</h2>
        <p class="bs-fontnames"><b>Headings:</b> ${esc(p.heading)} &nbsp; <b>Body:</b> ${esc(p.body)} <span>(free on Google Fonts)</span></p>
        <div class="bs-spec">
          <div style="font-family:${H};font-weight:${p.hw};font-size:40px;line-height:1.05">Aa Bb Cc</div>
          <div style="font-family:${H};font-weight:${p.hw};font-size:24px">H2 · Fresh every day</div>
          <div style="font-size:15px;line-height:1.5">Body · ${esc(k.what || "The quick brown fox jumps over the lazy dog.")}</div>
          <div class="bs-scale">Scale: 48 / 32 / 20 / 16 / 14 px</div>
          <span class="bs-btn" style="background:${c.primary};color:${onPrimary};font-family:${B}">Button label</span>
        </div>
      </section>
      <section><h2 style="font-family:${H}">Voice</h2>
        ${bars}
        <div class="bs-words"><b>Personality</b>${chips(k.voice.personality, `background:${c.primary};color:${onPrimary}`)}</div>
        <div class="bs-words"><b>We say</b>${chips(k.voice.use, `border:1px solid ${textOnLight}55`)}</div>
        <div class="bs-words"><b>We avoid</b>${chips(k.voice.avoid, `border:1px dashed ${textOnLight}55;text-decoration:line-through`)}</div>
        <blockquote style="border-color:${c.accent}"><p style="font-family:${H};font-weight:${p.hw}">${esc(s.headline)}</p><p>${esc(s.caption)}</p><p class="bs-sign">${esc(s.signoff).replace(/\n/g, "<br>")}</p></blockquote>
      </section>
    </div>

    <section><h2 style="font-family:${H}">In the wild</h2>
      <div class="bs-mocks">
        <div class="bs-card" style="background:#FFFFFF;color:${c.dark};border-top:6px solid ${c.primary}">
          <div class="bs-cardlogo">${logoMarkup(k, contrastRatio(c.primary, "#FFFFFF") >= 3 ? c.primary : c.dark)}</div>
          <div class="bs-cardtext"><b style="font-family:${H}">Your Name</b><span>Owner</span><span>hello@${esc(slug(k.name) || "yourbusiness")}.com</span></div>
          <small>Business card</small>
        </div>
        <div class="bs-post" style="background:${c.primary};color:${onPrimary}">
          <span class="bs-postdot" style="background:${c.accent}"></span>
          <p style="font-family:${H};font-weight:${p.hw}">${esc(s.headline)}</p>
          <span class="bs-postcta" style="background:${c.accent};color:${readableOn(c.accent)}">${esc(k.voice.use[0] || "Visit us")}</span>
          <small>Social post</small>
        </div>
        <div class="bs-store" style="background:${c.dark};color:${c.light}">
          <div class="bs-awning">${Array.from({ length: 8 }, (_, i) => `<i style="background:${i % 2 ? c.light : c.secondary}"></i>`).join("")}</div>
          <div class="bs-signboard">${logoMarkup(k, c.light)}</div>
          <small>Storefront sign</small>
        </div>
      </div>
    </section>
    <footer class="bs-foot">Made free with BrandSheet · ${new Date().toLocaleDateString(undefined, { year: "numeric", month: "short", day: "numeric" })}</footer>
  </article>`;
}
function slug(s) { return (s || "").toLowerCase().replace(/&/g, "and").replace(/[^a-z0-9]+/g, "").slice(0, 24); }
function cmyk(r, g, b) {
  const R = r / 255, G = g / 255, Bv = b / 255;
  const K = 1 - Math.max(R, G, Bv);
  if (K >= 1) return "0/0/0/100";
  const f = (x) => Math.round(((1 - x - K) / (1 - K)) * 100);
  return `${f(R)}/${f(G)}/${f(Bv)}/${Math.round(K * 100)}`;
}

/** Scale a fixed-width (816px) sheet to fit its container. */
export function fitSheet(container) {
  const sheet = container.querySelector(".bs-sheet");
  if (!sheet) return;
  const w = container.clientWidth;
  const scale = Math.min(1, w / 816);
  sheet.style.transform = `scale(${scale})`;
  sheet.style.transformOrigin = "top left";
  container.style.height = sheet.offsetHeight * scale + "px";
}

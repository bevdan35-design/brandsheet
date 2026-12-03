import { COLOR_ROLES, INDUSTRIES, STARTER_PALETTES, defaultKit, loadKit, saveKit, clearKit, sanitizeKit, encodeShare, tokensCss, tokensTailwind, tokensJson } from "./kit.js";
import { contrastRatio, adjustToContrast, harmonies, isValidHex, normalizeHex, wcag } from "./color.js";
import { FONT_PAIRS, pair, loadPair, headingStack, bodyStack } from "./fonts.js";
import { SLIDERS, PERSONALITY_SUGGESTIONS, voiceSamples } from "./voice.js";
import { esc, logoMarkup, logoSvg } from "./sheet.js";
import { mountSheet, autoFit, exportPng, printSheet, copyText, download, fileSlug, toast } from "./common.js";

const STEPS = ["Basics", "Logo", "Colors", "Type", "Voice", "Export"];
let kit = loadKit() || defaultKit();
let step = 0;
let tokenTab = "css";
const $ = (s, r = document) => r.querySelector(s);
const panel = $("#panel"), preview = $("#preview");

/* ---------- persistence + preview ---------- */
let saveT, pvT;
function changed({ rerenderPanel = false } = {}) {
  clearTimeout(saveT);
  saveT = setTimeout(() => {
    const ok = saveKit(kit);
    $("#savestate").textContent = ok ? "Saved on this device" : "Couldn't save (storage full?) — export JSON";
  }, 300);
  clearTimeout(pvT);
  pvT = setTimeout(() => mountSheet(preview, kit), 120);
  if (rerenderPanel) renderPanel(false);
}

/* ---------- stepper ---------- */
function renderStepper() {
  $("#stepper").innerHTML = STEPS.map((s, i) => `<li><button type="button" data-step="${i}" ${i === step ? 'aria-current="step"' : ""} class="${i < step ? "done" : ""}">${i + 1}. ${s}</button></li>`).join("");
  $("#progress").style.width = ((step + 1) / STEPS.length) * 100 + "%";
}
$("#stepper").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-step]");
  if (!b) return;
  const to = Number(b.dataset.step);
  if (to > 0 && !kit.name.trim()) { go(0); showNameError(); return; }
  go(to);
});
function go(i) {
  step = Math.max(0, Math.min(STEPS.length - 1, i));
  renderStepper();
  renderPanel(true);
}
function showNameError() { const e = $("#name-err"); if (e) { e.textContent = "Add your business name to continue."; $("#f-name").focus(); } }

function navRow() {
  return `<div class="navrow">
    <button type="button" class="btn btn-ghost" data-nav="back" ${step === 0 ? "disabled" : ""}>← Back</button>
    ${step < STEPS.length - 1 ? `<button type="button" class="btn btn-gold" data-nav="next">Next: ${STEPS[step + 1]} →</button>` : `<button type="button" class="btn" data-nav="reset">Start over</button>`}
  </div>`;
}

/* ---------- panels ---------- */
function renderPanel(focusHeading) {
  const fn = [pBasics, pLogo, pColors, pType, pVoice, pExport][step];
  panel.innerHTML = fn() + navRow();
  bindPanel();
  if (focusHeading) { const h = panel.querySelector("h2"); if (h) { h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true }); } }
}

function field(id, label, value, { ph = "", req = false, hint = "", area = false } = {}) {
  const v = esc(value);
  return `<div class="field"><label for="f-${id}">${label}${req ? ' <span class="gold" aria-hidden="true">*</span>' : ""}</label>
    ${area ? `<textarea id="f-${id}" data-k="${id}" placeholder="${esc(ph)}" maxlength="300">${v}</textarea>` : `<input type="text" id="f-${id}" data-k="${id}" value="${v}" placeholder="${esc(ph)}" maxlength="120" ${req ? 'required aria-required="true" aria-describedby="name-err"' : ""} />`}
    ${hint ? `<small>${hint}</small>` : ""}${req ? '<span class="err" id="name-err" role="alert"></span>' : ""}</div>`;
}

function pBasics() {
  return `<h2>The basics</h2><p class="hint">This goes at the top of your sheet and feeds the sample copy.</p>
    ${field("name", "Business name", kit.name, { ph: "e.g. Juniper & Rye", req: true })}
    ${field("tagline", "Tagline", kit.tagline, { ph: "e.g. Slow-proofed bread, baked daily" })}
    <div class="grid2">
      <div class="field"><label for="f-industry">Industry</label><select id="f-industry" data-k="industry">${INDUSTRIES.map((i) => `<option ${i === kit.industry ? "selected" : ""}>${esc(i)}</option>`).join("")}</select></div>
      ${field("city", "City (optional)", kit.city, { ph: "e.g. Las Vegas" })}
    </div>
    ${field("what", "What you do, in one sentence", kit.what, { ph: "e.g. We bake sourdough and pastries from scratch every morning", area: true })}
    ${field("customer", "Who it's for", kit.customer, { ph: "e.g. Busy families who want real food" })}`;
}

function pLogo() {
  const up = kit.logo.mode === "upload" && kit.logo.dataUrl;
  const styles = [["wordmark", "Wordmark"], ["monogram", "Monogram"], ["stacked", "Stacked"]];
  return `<h2>Your logo</h2><p class="hint">Upload the logo you have, or generate a clean text logo from your name, colors and heading font.</p>
    <div class="seg" role="group" aria-label="Logo source">
      <button type="button" data-logomode="generated" aria-pressed="${!up}">Generate one</button>
      <button type="button" data-logomode="upload" aria-pressed="${!!up}">Upload mine</button>
    </div>
    <div id="logo-gen" ${up ? "hidden" : ""} style="margin-top:14px">
      <span class="lbl" id="style-lbl">Style</span>
      <div class="seg" role="group" aria-labelledby="style-lbl" style="margin-top:6px">${styles.map(([k, l]) => `<button type="button" data-logostyle="${k}" aria-pressed="${kit.logo.style === k}">${l}</button>`).join("")}</div>
      <small class="muted" style="display:block;margin-top:8px">Generated logos are a solid starting point, not a trademark-ready identity.</small>
    </div>
    <div id="logo-up" ${up ? "" : "hidden"} style="margin-top:14px">
      <div class="field"><label for="f-logo">Logo file (PNG, JPG, SVG or WebP, max 1&nbsp;MB)</label>
      <input type="file" id="f-logo" accept="image/png,image/jpeg,image/svg+xml,image/webp" class="btn" />
      <span class="err" id="logo-err" role="alert"></span>
      <small>Transparent PNG or SVG works best. Uploaded logos stay on this device and aren't included in share links.</small></div>
      ${up ? '<button type="button" class="btn btn-sm" id="logo-remove">Remove uploaded logo</button>' : ""}
    </div>
    <div class="logo-previews" aria-label="Logo previews">
      <div style="background:#FFFFFF">${logoMarkup(kit, contrastRatio(kit.colors.primary, "#FFFFFF") >= 3 ? kit.colors.primary : kit.colors.dark)}</div>
      <div style="background:${kit.colors.dark}">${up ? logoMarkup(kit) : logoSvg(kit, kit.colors.light)}</div>
    </div>
    <p class="muted" style="font-size:13px;margin-top:10px">Clear space: keep empty space around the logo at least the height of its first letter. Minimum size: 24px tall on screen, 0.5in in print.</p>`;
}

function contrastTable() {
  const c = kit.colors;
  const rows = [];
  for (const { key, label } of COLOR_ROLES) {
    if (key !== "light") rows.push({ fg: key, bg: "light", label: `${label} text on Light neutral` });
    if (key !== "dark") rows.push({ fg: key, bg: "dark", label: `${label} text on Dark neutral` });
  }
  const extra = COLOR_ROLES.filter((r) => !["dark", "light"].includes(r.key)).flatMap(({ key, label }) => [
    { fgHex: "#FFFFFF", bg: key, label: `White text on ${label}` },
    { fgHex: "#000000", bg: key, label: `Black text on ${label}` },
  ]);
  const pill = (ok, t) => `<span class="pill ${ok ? "ok" : "no"}">${ok ? "✓" : "✕"} ${t}</span>`;
  const tr = (r, i) => {
    const fg = r.fgHex || c[r.fg], bg = c[r.bg];
    const ratio = contrastRatio(fg, bg), w = wcag(ratio);
    const fix = !w.aa && r.fg ? adjustToContrast(fg, bg, 4.5) : null;
    return `<tr><td><span class="sample" style="color:${fg};background:${bg}">Aa</span></td><td>${r.label}</td><td><b style="color:var(--platinum)">${ratio.toFixed(2)}:1</b></td>
      <td>${pill(w.aa, "AA")}${pill(w.aaLarge, "AA Large")}${pill(w.aaa, "AAA")}</td>
      <td>${fix ? `<button type="button" class="btn btn-sm" data-fix="${r.fg}" data-hex="${fix}" aria-label="Change ${r.fg} to ${fix} to pass AA">Fix → <span class="sample" style="background:${fix};color:${bg};padding:0 6px">${fix}</span></button>` : ""}</td></tr>`;
  };
  return `<table class="contrast"><caption class="sr-only">Contrast checks</caption><thead><tr><th scope="col"><span class="sr-only">Sample</span></th><th scope="col">Pair</th><th scope="col">Ratio</th><th scope="col">WCAG 2.1</th><th scope="col"><span class="sr-only">Fix</span></th></tr></thead>
    <tbody>${rows.map(tr).join("")}${extra.map(tr).join("")}</tbody></table>
    <p class="muted" style="font-size:12px">Fixes keep the hue and saturation and only shift lightness until the pair reaches 4.5:1 (AA for body text). Applying a fix changes that color everywhere.</p>`;
}

function pColors() {
  return `<h2>Colors</h2><p class="hint">Five roles cover almost everything. Start from a palette, generate from your main color, or type exact HEX codes.</p>
    <span class="lbl">Starter palettes</span>
    <div class="palettes">${STARTER_PALETTES.map((p, i) => `<button type="button" data-palette="${i}" aria-label="Use ${p.name} palette"><span class="strip">${Object.values(p.colors).map((h) => `<i style="background:${h}"></i>`).join("")}</span>${p.name}</button>`).join("")}</div>
    ${COLOR_ROLES.map(({ key, label, use }) => `<div class="color-row">
      <label for="hex-${key}" class="lbl" title="${use}">${label}</label>
      <input type="color" id="pick-${key}" data-pick="${key}" value="${kit.colors[key].toLowerCase()}" aria-label="${label} color picker" />
      <div><input type="text" id="hex-${key}" data-hex="${key}" value="${kit.colors[key]}" maxlength="7" spellcheck="false" autocomplete="off" aria-describedby="err-${key}" /><span class="err" id="err-${key}"></span></div>
    </div>`).join("")}
    <div class="field" style="margin-top:6px"><span class="lbl" id="harm-lbl">Generate the rest from my Primary</span>
      <div class="seg" role="group" aria-labelledby="harm-lbl">${["complementary", "analogous", "triadic", "monochrome"].map((h) => `<button type="button" data-harmony="${h}">${h[0].toUpperCase() + h.slice(1)}</button>`).join("")}</div>
      <small>Replaces Secondary, Accent and both neutrals using color-wheel math.</small></div>
    <h3 style="font-size:20px;margin-top:22px">Accessibility check</h3>
    <div id="contrast">${contrastTable()}</div>`;
}

function pType() {
  FONT_PAIRS.forEach((_, i) => loadPair(i));
  const p = pair(kit.fontPair), c = kit.colors;
  return `<h2>Typography</h2><p class="hint">Ten tested pairings, all free on Google Fonts. Pick the one that sounds like you.</p>
    <div class="fonts" role="group" aria-label="Font pairings">${FONT_PAIRS.map((f, i) => `<button type="button" data-font="${i}" aria-pressed="${kit.fontPair === i}">
      <span class="fh" style="font-family:${esc(headingStack(f))};font-weight:${f.hw}">${esc(f.heading)}</span>
      <span class="fb" style="font-family:${esc(bodyStack(f))}">with ${esc(f.body)} for body text</span>
      <span class="ff">${f.feel}</span></button>`).join("")}</div>
    <div class="type-live" style="background:${c.light};color:${contrastRatio(c.dark, c.light) >= 4.5 ? c.dark : "#111"}">
      <div style="font-family:${esc(headingStack(p))};font-weight:${p.hw};font-size:40px;line-height:1.05">${esc(kit.name || "Your Business")}</div>
      <div style="font-family:${esc(headingStack(p))};font-weight:${p.hw};font-size:24px;margin-top:6px">${esc(kit.tagline || "A heading that sets the tone")}</div>
      <p style="font-family:${esc(bodyStack(p))};font-size:16px;line-height:1.55">${esc(kit.what || "Body text should be easy to read at 16px on phones and in print. This is how paragraphs on your site, menus and flyers will feel.")}</p>
      <span style="display:inline-block;font-family:${esc(bodyStack(p))};background:${c.primary};color:${contrastRatio("#fff", c.primary) >= contrastRatio("#000", c.primary) ? "#fff" : "#000"};padding:10px 18px;border-radius:8px;font-weight:600">Book now</span>
      <p style="font-family:${esc(bodyStack(p))};font-size:12px;opacity:.85;margin:12px 0 0">Scale: H1 48 · H2 32 · H3 20 · Body 16 · Small 14 (px)</p>
    </div>`;
}

function chipInput(key, label, list, hint) {
  return `<div class="field"><label for="chip-${key}">${label}</label>
    <div class="chips" data-chips="${key}">${list.map((w, i) => `<span class="chip">${esc(w)}<button type="button" data-rm="${key}" data-i="${i}" aria-label="Remove ${esc(w)}">×</button></span>`).join("")}
    <input type="text" id="chip-${key}" data-chipin="${key}" placeholder="Type and press Enter" maxlength="40" /></div>${hint ? `<small>${hint}</small>` : ""}</div>`;
}
function pVoice() {
  const s = voiceSamples(kit);
  return `<h2>Voice</h2><p class="hint">How you sound matters as much as how you look. Move the sliders and watch the sample copy change.</p>
    ${SLIDERS.map(({ key, left, right }) => `<div class="slider"><label for="sl-${key}" class="sr-only">${left} to ${right}</label><div class="ends"><span>${left}</span><span>${right}</span></div>
      <input type="range" id="sl-${key}" data-slider="${key}" min="0" max="100" step="5" value="${kit.voice[key]}" aria-valuetext="${kit.voice[key] < 45 ? left : kit.voice[key] > 55 ? right : "Balanced"}" /></div>`).join("")}
    ${chipInput("personality", "Three personality words", kit.voice.personality, "Up to 3.")}
    <div class="suggest" aria-label="Suggestions">${PERSONALITY_SUGGESTIONS.filter((w) => !kit.voice.personality.includes(w)).map((w) => `<button type="button" data-suggest="${w}">+ ${w}</button>`).join("")}</div>
    <div style="height:12px"></div>
    ${chipInput("use", "Words we use", kit.voice.use, "The first one shows up in your sample headline.")}
    ${chipInput("avoid", "Words we avoid", kit.voice.avoid, "")}
    <div class="samples" aria-live="polite" id="samples">${samplesHtml(s)}</div>`;
}
function samplesHtml(s) {
  return `<b>Headline</b><p>${esc(s.headline)}</p><b>Social caption</b><p>${esc(s.caption)}</p><b>Email sign-off</b><p>${esc(s.signoff).replace(/\n/g, "<br>")}</p>`;
}

function shareUrl() {
  const base = new URL("sheet.html", location.href);
  base.hash = encodeShare(kit);
  return base.toString();
}
function tokens() {
  const p = pair(kit.fontPair);
  return { css: tokensCss(kit, p), tailwind: tokensTailwind(kit, p), json: tokensJson(kit, p) }[tokenTab];
}
function pExport() {
  const up = kit.logo.mode === "upload" && kit.logo.dataUrl;
  return `<h2>Export &amp; share</h2><p class="hint">Your sheet is ready. Send it to whoever makes things for you.</p>
    <div class="export-grid">
      <button type="button" class="btn btn-gold" id="x-png">Download PNG</button>
      <button type="button" class="btn" id="x-print">Print / Save as PDF</button>
      <button type="button" class="btn" id="x-share">Copy share link</button>
      <a class="btn" id="x-open" href="${esc(shareUrl())}" target="_blank" rel="noopener">Open shared view ↗</a>
    </div>
    ${up ? '<p class="muted" style="font-size:13px">Heads-up: share links don\'t include your uploaded logo (images are too big for a link). The PNG and PDF do.</p>' : ""}
    <h3 style="font-size:20px;margin-top:22px">Design tokens</h3>
    <p class="muted" style="font-size:13px;margin-top:-4px">For your web designer or site builder.</p>
    <div class="tabs" role="tablist" aria-label="Token format">${[["css", "CSS variables"], ["tailwind", "Tailwind"], ["json", "JSON"]].map(([k, l]) => `<button type="button" role="tab" data-tok="${k}" aria-selected="${tokenTab === k}">${l}</button>`).join("")}</div>
    <pre class="tok" id="tok" tabindex="0" aria-label="Token code">${esc(tokens())}</pre>
    <button type="button" class="btn btn-sm" id="x-copytok">Copy tokens</button>
    <h3 style="font-size:20px;margin-top:22px">Backup</h3>
    <div class="export-grid">
      <button type="button" class="btn" id="x-json">Export kit (.json)</button>
      <label class="btn" for="x-import" style="cursor:pointer">Import kit (.json)</label>
    </div>
    <input type="file" id="x-import" accept="application/json,.json" class="sr-only" />
    <span class="err" id="import-err" role="alert"></span>
    <div class="card lead-card" style="margin-top:22px">
      <h3 style="font-size:22px">Want a pro to take it further?</h3>
      <p>Black Titanium Studios can turn this kit into a full identity, website or launch.</p>
      <a class="btn btn-gold" id="x-lead" href="#">Email the studio</a>
    </div>`;
}

/* ---------- bindings ---------- */
function bindPanel() {
  panel.querySelectorAll("[data-k]").forEach((inp) => {
    inp.addEventListener("input", () => {
      kit[inp.dataset.k] = inp.value;
      if (inp.dataset.k === "name" && inp.value.trim()) $("#name-err").textContent = "";
      changed();
    });
  });
  panel.querySelectorAll("[data-nav]").forEach((b) => b.addEventListener("click", () => {
    const n = b.dataset.nav;
    if (n === "back") go(step - 1);
    else if (n === "next") { if (step === 0 && !kit.name.trim()) return showNameError(); go(step + 1); }
    else if (n === "reset") resetKit();
  }));
  [bindLogo, bindColors, bindType, bindVoice, bindExport].forEach((f) => f());
}

function bindLogo() {
  panel.querySelectorAll("[data-logomode]").forEach((b) => b.addEventListener("click", () => {
    if (b.dataset.logomode === "generated") { kit.logo.mode = "generated"; changed({ rerenderPanel: true }); }
    else { $("#logo-gen").hidden = true; $("#logo-up").hidden = false; panel.querySelectorAll("[data-logomode]").forEach((x) => x.setAttribute("aria-pressed", String(x === b))); if (kit.logo.dataUrl) { kit.logo.mode = "upload"; changed({ rerenderPanel: true }); } else $("#f-logo").focus(); }
  }));
  panel.querySelectorAll("[data-logostyle]").forEach((b) => b.addEventListener("click", () => { kit.logo.style = b.dataset.logostyle; changed({ rerenderPanel: true }); }));
  const f = $("#f-logo");
  if (f) f.addEventListener("change", () => {
    const file = f.files && f.files[0];
    const err = $("#logo-err");
    if (!file) return;
    if (!/^image\/(png|jpeg|svg\+xml|webp)$/.test(file.type)) { err.textContent = "Please choose a PNG, JPG, SVG or WebP image."; return; }
    if (file.size > 1024 * 1024) { err.textContent = `That file is ${(file.size / 1024 / 1024).toFixed(1)} MB — the limit is 1 MB. Try exporting it smaller.`; return; }
    const r = new FileReader();
    r.onload = () => { kit.logo = { ...kit.logo, mode: "upload", dataUrl: String(r.result) }; changed({ rerenderPanel: true }); toast("Logo added"); };
    r.onerror = () => { err.textContent = "Couldn't read that file."; };
    r.readAsDataURL(file);
  });
  const rm = $("#logo-remove");
  if (rm) rm.addEventListener("click", () => { kit.logo = { ...kit.logo, mode: "generated", dataUrl: "" }; changed({ rerenderPanel: true }); });
}

function refreshColors() {
  COLOR_ROLES.forEach(({ key }) => {
    const p = $(`#pick-${key}`), h = $(`#hex-${key}`);
    if (p) p.value = kit.colors[key].toLowerCase();
    if (h && document.activeElement !== h) { h.value = kit.colors[key]; $(`#err-${key}`).textContent = ""; }
  });
  const ct = $("#contrast");
  if (ct) ct.innerHTML = contrastTable();
}
function bindColors() {
  panel.querySelectorAll("[data-pick]").forEach((p) => p.addEventListener("input", () => { kit.colors[p.dataset.pick] = p.value.toUpperCase(); refreshColors(); changed(); }));
  panel.querySelectorAll("input[data-hex]").forEach((h) => h.addEventListener("input", () => {
    const v = h.value.trim(), key = h.dataset.hex, err = $(`#err-${key}`);
    if (isValidHex(v)) { kit.colors[key] = normalizeHex(v); err.textContent = ""; refreshColors(); changed(); }
    else err.textContent = v.length >= 4 ? "Use a HEX code like #2F5D50" : "";
  }));
  panel.querySelectorAll("input[data-hex]").forEach((h) => h.addEventListener("blur", () => { h.value = kit.colors[h.dataset.hex]; $(`#err-${h.dataset.hex}`).textContent = ""; }));
  panel.querySelectorAll("[data-palette]").forEach((b) => b.addEventListener("click", () => { kit.colors = { ...STARTER_PALETTES[+b.dataset.palette].colors }; refreshColors(); changed(); toast(`${STARTER_PALETTES[+b.dataset.palette].name} applied`); }));
  panel.querySelectorAll("[data-harmony]").forEach((b) => b.addEventListener("click", () => {
    const [secondary, accent, dark, light] = harmonies(kit.colors.primary, b.dataset.harmony);
    kit.colors = { ...kit.colors, secondary, accent, dark, light };
    refreshColors(); changed(); toast(`${b.textContent} palette generated`);
  }));
  const ct = $("#contrast");
  if (ct) ct.addEventListener("click", (e) => {
    const b = e.target.closest("[data-fix]");
    if (!b) return;
    kit.colors[b.dataset.fix] = b.dataset.hex;
    refreshColors(); changed(); toast(`${b.dataset.fix[0].toUpperCase() + b.dataset.fix.slice(1)} changed to ${b.dataset.hex}`);
  });
}

function bindType() {
  panel.querySelectorAll("[data-font]").forEach((b) => b.addEventListener("click", () => { kit.fontPair = +b.dataset.font; changed({ rerenderPanel: true }); panel.querySelector(`[data-font="${kit.fontPair}"]`)?.focus(); }));
}

function bindVoice() {
  panel.querySelectorAll("[data-slider]").forEach((s) => s.addEventListener("input", () => {
    const k = s.dataset.slider; kit.voice[k] = +s.value;
    const d = SLIDERS.find((x) => x.key === k);
    s.setAttribute("aria-valuetext", kit.voice[k] < 45 ? d.left : kit.voice[k] > 55 ? d.right : "Balanced");
    $("#samples").innerHTML = samplesHtml(voiceSamples(kit)); changed();
  }));
  const addChip = (key, word) => {
    const w = word.trim().slice(0, 40);
    if (!w) return false;
    const list = kit.voice[key];
    if (list.some((x) => x.toLowerCase() === w.toLowerCase())) return false;
    if (key === "personality" && list.length >= 3) { toast("Three words max — remove one first"); return false; }
    if (list.length >= 20) return false;
    list.push(w); return true;
  };
  panel.querySelectorAll("[data-chipin]").forEach((inp) => {
    inp.addEventListener("keydown", (e) => {
      const key = inp.dataset.chipin;
      if (e.key === "Enter" || e.key === ",") {
        e.preventDefault();
        if (addChip(key, inp.value)) { changed({ rerenderPanel: true }); $(`#chip-${key}`).focus(); }
        else inp.value = "";
      } else if (e.key === "Backspace" && !inp.value && kit.voice[key].length) {
        kit.voice[key].pop(); changed({ rerenderPanel: true }); $(`#chip-${key}`).focus();
      }
    });
    inp.addEventListener("blur", () => { if (inp.value.trim() && addChip(inp.dataset.chipin, inp.value)) changed({ rerenderPanel: true }); });
  });
  panel.querySelectorAll("[data-rm]").forEach((b) => b.addEventListener("click", () => { const key = b.dataset.rm; kit.voice[key].splice(+b.dataset.i, 1); changed({ rerenderPanel: true }); $(`#chip-${key}`).focus(); }));
  panel.querySelectorAll("[data-suggest]").forEach((b) => b.addEventListener("click", () => { if (addChip("personality", b.dataset.suggest)) changed({ rerenderPanel: true }); }));
}

function bindExport() {
  if (!$("#x-png")) return;
  $("#x-png").onclick = async (e) => { e.target.disabled = true; e.target.textContent = "Creating PNG…"; await exportPng(kit); e.target.disabled = false; e.target.textContent = "Download PNG"; };
  $("#x-print").onclick = () => printSheet(kit);
  $("#x-share").onclick = () => copyText(shareUrl(), "Share link copied");
  panel.querySelectorAll("[data-tok]").forEach((b) => b.addEventListener("click", () => {
    tokenTab = b.dataset.tok;
    panel.querySelectorAll("[data-tok]").forEach((x) => x.setAttribute("aria-selected", String(x === b)));
    $("#tok").textContent = tokens();
  }));
  $("#x-copytok").onclick = () => copyText(tokens(), "Tokens copied");
  $("#x-json").onclick = () => {
    const blob = new Blob([JSON.stringify({ app: "BrandSheet", version: 1, kit }, null, 2)], { type: "application/json" });
    const url = URL.createObjectURL(blob);
    download(`${fileSlug(kit.name)}-brandsheet.json`, url);
    setTimeout(() => URL.revokeObjectURL(url), 2000);
    toast("Kit exported");
  };
  $("#x-import").onchange = (e) => {
    const file = e.target.files && e.target.files[0];
    const err = $("#import-err");
    if (!file) return;
    if (file.size > 3 * 1024 * 1024) { err.textContent = "That file is too large to be a BrandSheet kit."; return; }
    const r = new FileReader();
    r.onload = () => {
      try {
        const data = JSON.parse(String(r.result));
        const raw = data && data.kit ? data.kit : data;
        if (!raw || typeof raw !== "object" || !("colors" in raw || "name" in raw)) throw new Error("not a kit");
        kit = sanitizeKit(raw);
        changed({ rerenderPanel: true }); toast("Kit imported");
      } catch { err.textContent = "That doesn't look like a BrandSheet .json file."; }
    };
    r.readAsText(file);
  };
  $("#x-lead").addEventListener("click", (e) => {
    e.preventDefault();
    const subject = "BrandSheet — help with my brand";
    const body = `Hi Black Titanium Studios,\n\nI made a brand kit for ${kit.name.trim() || "my business"} with BrandSheet and I'd like help taking it further.\n\nMy sheet: ${shareUrl()}\n\nThanks!`;
    location.href = `mailto:blacktitaniumstudios323@gmail.com?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  });
}

function resetKit() {
  const d = $("#confirm-reset");
  const after = () => { if (d.returnValue === "ok") { clearKit(); kit = defaultKit(); go(0); mountSheet(preview, kit); toast("Kit cleared"); } d.removeEventListener("close", after); };
  d.addEventListener("close", after);
  d.returnValue = ""; d.showModal();
}

/* ---------- mobile tabs ---------- */
const main = $("#main");
function view(v) {
  main.dataset.view = v;
  $("#tab-edit").setAttribute("aria-selected", String(v === "edit"));
  $("#tab-preview").setAttribute("aria-selected", String(v === "preview"));
  if (v === "preview") mountSheet(preview, kit);
}
$("#tab-edit").onclick = () => view("edit");
$("#tab-preview").onclick = () => view("preview");

/* ---------- init ---------- */
renderStepper();
renderPanel(false);
mountSheet(preview, kit);
autoFit(preview);

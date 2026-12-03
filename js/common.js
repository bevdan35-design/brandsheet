/* global htmlToImage */
import { renderSheet, fitSheet } from "./sheet.js";

let toastTimer;
export function toast(msg) {
  const t = document.getElementById("toast");
  if (!t) return;
  t.textContent = msg;
  t.classList.add("show");
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove("show"), 2200);
}

export function mountSheet(container, kit) {
  container.innerHTML = renderSheet(kit);
  fitSheet(container);
  // refit once web fonts settle (avoids clipped height)
  if (document.fonts) document.fonts.ready.then(() => fitSheet(container));
  setTimeout(() => fitSheet(container), 600);
}
export function autoFit(container) {
  const ro = new ResizeObserver(() => fitSheet(container));
  ro.observe(container.parentElement || container);
}

export function fileSlug(name) { return (name || "brand").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "brand"; }

export function download(filename, href) {
  const a = document.createElement("a");
  a.href = href; a.download = filename;
  document.body.appendChild(a); a.click(); a.remove();
}

/** Render the sheet off-screen at full size and export a 2x PNG. */
export async function exportPng(kit) {
  const host = document.createElement("div");
  host.style.cssText = "position:fixed;left:-10000px;top:0;width:816px;pointer-events:none";
  host.innerHTML = renderSheet(kit);
  document.body.appendChild(host);
  const node = host.firstElementChild;
  try {
    if (document.fonts) await document.fonts.ready;
    await new Promise((r) => setTimeout(r, 150));
    let url;
    try {
      url = await htmlToImage.toPng(node, { pixelRatio: 2, cacheBust: true });
    } catch (e) {
      // Some browsers block reading cross-origin font CSS; retry without embedding web fonts.
      url = await htmlToImage.toPng(node, { pixelRatio: 2, skipFonts: true });
    }
    download(`${fileSlug(kit.name)}-brand-sheet.png`, url);
    toast("PNG downloaded");
    return true;
  } catch (e) {
    console.error(e);
    toast("Couldn't create the PNG — try Print / PDF instead");
    return false;
  } finally {
    host.remove();
  }
}

/** Print only the sheet, scaled to fit one US-Letter page. */
export function printSheet(kit) {
  const root = document.getElementById("print-root");
  root.innerHTML = renderSheet(kit);
  root.style.display = "block";
  const sheet = root.firstElementChild;
  const h = sheet.offsetHeight;
  const pageH = 1040; // a little under 11in @96dpi
  sheet.style.zoom = h > pageH ? String(pageH / h) : "1";
  sheet.style.minHeight = h > pageH ? "" : pageH + "px";
  root.style.background = kit.colors.light;
  root.style.display = "";
  const done = () => { root.innerHTML = ""; root.style.background = ""; window.removeEventListener("afterprint", done); };
  window.addEventListener("afterprint", done);
  const go = () => window.print();
  if (document.fonts) document.fonts.ready.then(() => setTimeout(go, 100)); else setTimeout(go, 100);
}

export async function copyText(text, label = "Copied") {
  try {
    await navigator.clipboard.writeText(text);
  } catch {
    const ta = document.createElement("textarea");
    ta.value = text; ta.setAttribute("readonly", ""); ta.style.position = "fixed"; ta.style.opacity = "0";
    document.body.appendChild(ta); ta.select();
    try { document.execCommand("copy"); } catch { toast("Copy failed — select and copy manually"); ta.remove(); return; }
    ta.remove();
  }
  toast(label);
}

import { decodeShare, saveKit, loadKit } from "./kit.js";
import { mountSheet, autoFit, exportPng, printSheet, toast } from "./common.js";
import { esc } from "./sheet.js";

const kit = decodeShare(location.hash);
const el = document.getElementById("sheet");
const err = document.getElementById("sheet-error");
if (!kit) {
  el.hidden = true; err.hidden = false;
  document.querySelectorAll("#dl-png,#print,#edit-copy").forEach((b) => (b.disabled = true));
} else {
  const name = kit.name.trim() || "Untitled brand";
  document.title = `${name} — Brand sheet · BrandSheet`;
  document.getElementById("sheet-title").innerHTML = `${esc(name)} <span class="muted" style="font-size:16px;font-family:var(--sans)">brand sheet</span>`;
  mountSheet(el, kit);
  autoFit(el);
  document.getElementById("dl-png").onclick = () => exportPng(kit);
  document.getElementById("print").onclick = () => printSheet(kit);
  document.getElementById("edit-copy").onclick = () => {
    const existing = loadKit();
    if (existing && existing.name && !confirm(`This replaces the kit saved on this device ("${existing.name}"). Continue?`)) return;
    saveKit(kit);
    toast("Copied into the builder");
    location.href = "build.html";
  };
}
window.addEventListener("hashchange", () => location.reload());

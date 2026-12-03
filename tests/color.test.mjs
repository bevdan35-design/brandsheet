import test from "node:test";
import assert from "node:assert/strict";
import { contrastRatio, adjustToContrast, harmonies, hexToRgb, hslToHex, hexToHsl, isValidHex, normalizeHex, wcagLabel } from "../js/color.js";
import { voiceSamples } from "../js/voice.js";
import { sanitizeKit, defaultKit, exampleKit } from "../js/kit.js";

test("contrast extremes", () => { assert.equal(contrastRatio("#000000", "#FFFFFF"), 21); assert.equal(contrastRatio("#abc", "#ABC"), 1); });
test("known ratio #777 on white ≈ 4.48", () => { assert.ok(Math.abs(contrastRatio("#777777", "#FFFFFF") - 4.48) < 0.01); });
test("hex parse/normalize", () => { assert.deepEqual(hexToRgb("#fff"), { r: 255, g: 255, b: 255 }); assert.equal(normalizeHex("abc"), "#AABBCC"); assert.ok(!isValidHex("#12345")); assert.ok(isValidHex("#123456")); });
test("hsl roundtrip", () => { for (const h of ["#2F5D50", "#C9A45C", "#FF0000", "#123456"]) assert.equal(hslToHex(hexToHsl(h)), h); });
test("adjustToContrast reaches 4.5 on light and dark", () => {
  for (const [fg, bg] of [["#E3B85B", "#F7F1E6"], ["#6B717C", "#0B0C0F"], ["#FFFF00", "#FFFFFF"], ["#333333", "#000000"]]) {
    const out = adjustToContrast(fg, bg); assert.ok(contrastRatio(out, bg) >= 4.5, `${fg} on ${bg} -> ${out}`);
  }
});
test("harmonies return 4 valid hexes", () => { for (const k of ["complementary", "analogous", "triadic", "monochrome"]) { const r = harmonies("#2F5D50", k); assert.equal(r.length, 4); r.forEach((h) => assert.ok(isValidHex(h))); } });
test("wcag labels", () => { assert.equal(wcagLabel(7.1), "AAA"); assert.equal(wcagLabel(4.6), "AA"); assert.equal(wcagLabel(3.2), "AA Large"); assert.equal(wcagLabel(2), "Fail"); });
test("sanitizeKit survives junk", () => {
  assert.deepEqual(sanitizeKit(null), defaultKit());
  const k = sanitizeKit({ name: 5, colors: { primary: "red" }, fontPair: 99, voice: { formal: 500, use: [1, "ok"] }, logo: { dataUrl: "javascript:alert(1)", mode: "upload" } });
  assert.equal(k.name, ""); assert.equal(k.colors.primary, defaultKit().colors.primary); assert.equal(k.fontPair, 0); assert.equal(k.voice.formal, 50); assert.deepEqual(k.voice.use, ["ok"]); assert.equal(k.logo.dataUrl, ""); assert.equal(k.logo.mode, "generated");
});
test("voice samples shift with sliders", () => {
  const a = voiceSamples({ ...exampleKit, voice: { ...exampleKit.voice, formal: 10, serious: 10, classic: 10 } });
  const b = voiceSamples({ ...exampleKit, voice: { ...exampleKit.voice, formal: 90, serious: 90, classic: 90 } });
  assert.notEqual(a.headline, b.headline); assert.ok(a.signoff.startsWith("Kind regards"));
});

export const SLIDERS = [
  { key: "formal", left: "Formal", right: "Casual" },
  { key: "serious", left: "Serious", right: "Playful" },
  { key: "classic", left: "Classic", right: "Bold" },
  { key: "reserved", left: "Reserved", right: "Enthusiastic" },
];
export const PERSONALITY_SUGGESTIONS = ["Warm", "Honest", "Crafted", "Bold", "Calm", "Expert", "Playful", "Premium", "Local", "Reliable", "Fresh", "Caring"];

const lc = (s) => s.charAt(0).toLowerCase() + s.slice(1);
/** Template-based sample copy that shifts with the voice sliders (no AI API). */
export function voiceSamples(k) {
  const v = k.voice;
  const name = k.name.trim() || "Your business";
  let what = k.what.trim().replace(/\.$/, "") || "do what we do best";
  what = what.replace(/^we\s+/i, "");
  const lower = lc(what);
  const casual = v.formal > 55, playful = v.serious > 55, bold = v.classic > 55, excited = v.reserved > 55;
  const bang = excited ? "!" : ".";
  const word = v.use[0];
  let headline;
  if (bold && playful) headline = `${name}: no fuss, all ${word || "good stuff"}${bang}`;
  else if (bold) headline = `${name}. Built different${bang}`;
  else if (playful) headline = `Psst — ${name} is here to make your day${bang}`;
  else if (casual) headline = `Hey, we're ${name}${bang} We ${lower}`;
  else headline = `${name} — ${k.tagline.trim() || "quality you can rely on"}${bang}`;
  const caption = casual
    ? `${excited ? "Big news" : "Quick one"}${playful ? " 👋" : ""}: at ${name} we ${lower}. ${playful ? "Come say hi" : "Drop by anytime"}${k.city ? ` in ${k.city}` : ""}${bang}`
    : `At ${name}, we ${lower}. ${k.customer ? `Made for ${lc(k.customer.trim()).replace(/\.$/, "")}.` : "We'd be glad to welcome you."}${excited ? " We can't wait to see you!" : ""}`;
  const signoff = casual ? (playful ? `Cheers & high-fives,\nThe ${name} crew` : `Thanks so much,\nThe ${name} team`) : `Kind regards,\n${name}`;
  return { headline, caption, signoff };
}

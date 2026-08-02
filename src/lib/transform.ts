const ZALGO_MARKS = [
  "\u0300",
  "\u0301",
  "\u0302",
  "\u0303",
  "\u0308",
  "\u030A",
  "\u0310",
  "\u0321",
  "\u0322",
  "\u0334",
  "\u0335",
  "\u0336",
  "\u0489",
];

export function zalgo(text: string): string {
  return text
    .split("")
    .map((ch) => {
      if (ch === " ") return ch;
      let out = ch;
      const count = 2 + Math.floor(Math.random() * 3);
      for (let i = 0; i < count; i += 1) {
        out += ZALGO_MARKS[Math.floor(Math.random() * ZALGO_MARKS.length)];
      }
      return out;
    })
    .join("");
}

export function toBinary(text: string): string {
  return text
    .split("")
    .map((c) => c.charCodeAt(0).toString(2).padStart(8, "0"))
    .join(" ");
}

export function reverseText(text: string): string {
  return text.split("").reverse().join("");
}

export function glitchText(text: string): string {
  const mode = Math.floor(Math.random() * 3);
  if (mode === 0) return zalgo(text);
  if (mode === 1) return reverseText(text);
  return toBinary(text.slice(0, 40));
}

export function applyPraiseKeywords(text: string, keywords: string[]): string {
  if (keywords.length === 0) return text;
  let out = text;
  for (const raw of keywords) {
    const word = raw.trim();
    if (!word) continue;
    const escaped = word.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    out = out.replace(new RegExp(escaped, "gi"), "All Hail Jaber!");
  }
  return out;
}

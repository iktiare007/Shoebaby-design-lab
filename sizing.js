// Two-unit allowance for converting nominal EU/UK sizes to estimated foot
// lengths. The project's actual last allowance is applied separately.
function guide(start, end, mm, code = String) {
  return Array.from({ length: end - start + 1 }, (_, i) => ({
    code: code(start + i),
    foot: Math.round(mm(start + i) * 10) / 10,
  }));
}
const eu = (a, b) => guide(a, b, (n) => ((n - 2) * 20) / 3);
const uk = (a, b) => guide(a, b, (n) => ((n + 23) * 25.4) / 3);
const child = (a, b) =>
  guide(
    a,
    b,
    (n) => ((n + 10) * 25.4) / 3,
    (n) => n + "C",
  );
export const guides = {
  "Men's PU": { EU: eu(38, 48), UK: uk(5, 13) },
  "Women's PU": { EU: eu(34, 43), UK: uk(2, 9) },
  "Kids' PU": { EU: eu(26, 38), UK: [...child(8, 13), ...uk(1, 5)] },
  "Toddler PU": { EU: eu(18, 26), UK: child(2, 8) },
};

export function parseTable(text) {
  // Normalize Bangla numerals for the numeric editor and ASCII pattern labels.
  const lines = text
    .replace(/[০-৯]/g, (digit) => String(digit.charCodeAt(0) - 0x09e6))
    .trim()
    .split(/\r?\n/);
  if (!text.trim() || lines.length > 60) throw Error("Enter 1 to 60 rows.");
  const used = new Set();
  let previous = 0;
  return lines.map((line, i) => {
    const match = line
      .trim()
      .match(
        /^([a-zA-Z0-9][a-zA-Z0-9.-]{0,7})(?:\s*,\s*|\s+)(\d{2,3}(?:\.\d)?)$/,
      );
    if (!match)
      throw Error(
        "Row " + (i + 1) + " needs a size code and foot length in mm.",
      );
    const code = match[1].toUpperCase(),
      foot = Number(match[2]);
    if (used.has(code)) throw Error("Duplicate size " + code + ".");
    if (foot < 80 || foot > 335) throw Error("Foot lengths must be 80–335 mm.");
    if (foot <= previous)
      throw Error(
        "List foot lengths from shortest to longest, without repeats.",
      );
    previous = foot;
    used.add(code);
    return { code, foot };
  });
}
export function chart(d, system = d.sizing?.system || "EU") {
  if (!guides[d.category]) return [];
  return system === "Factory"
    ? d.sizing?.table || []
    : guides[d.category][system] || [];
}
export function selectedSize(d) {
  if (!d.sizing?.code) return null;
  return (
    chart(d).find(
      (row) =>
        row.code === d.sizing.code &&
        row.foot === Math.round((d.length - d.room) * 10) / 10,
    ) || null
  );
}
export function sizeLabel(d) {
  const row = selectedSize(d);
  if (!row) return "";
  return d.sizing.system === "Factory"
    ? "BD factory " + row.code
    : d.sizing.system + " " + row.code + " est.";
}
export function nearby(d) {
  const rows = chart(d),
    index = rows.indexOf(selectedSize(d));
  if (index < 0) return [];
  const start = Math.max(0, Math.min(index - 1, rows.length - 3));
  return rows.slice(start, start + 3);
}

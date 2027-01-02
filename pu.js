// Coordinates follow the last. A station is a fraction of the distance around
// the foot, and each ordinate is a fraction of sole length from the toe.
export const finishesPU = ["Quilted", "Grained", "Satin", "Patent"];
export const templatesPU = ["Pillow", "Cross", "Sculpt", "Trio"];
export const puPalette = [
  "#A6522D",
  "#D29762",
  "#F2E2CA",
  "#4B2920",
  "#23242A",
  "#943A43",
  "#B57B85",
  "#506455",
  "#365169",
  "#BBA8D1",
];

function panel(front, back, color, finish = "Grained", pad = 2) {
  return {
    front: front.map((n) => n / 100),
    back: back.map((n) => n / 100),
    color,
    finish,
    pad,
    stitch: true,
    thread: "#FCE3BB",
    piping: true,
    studs: false,
  };
}
export function upperTemplate(name = "Pillow") {
  let panels;
  switch (name) {
    case "Rose":
      panels = [
        panel(
          [14, 21, 31, 41, 49],
          [35, 38, 46, 55, 72],
          "#EBC2AE",
          "Satin",
          3,
        ),
        panel(
          [48, 41, 31, 22, 13],
          [70, 54, 46, 38, 32],
          "#95334B",
          "Patent",
          2,
        ),
      ];
      panels[1].studs = true;
      break;
    case "Dash":
      panels = [
        panel(
          [14, 17, 20, 18, 14],
          [36, 35, 36, 36, 37],
          "#178E97",
          "Grained",
          3,
        ),
        panel(
          [42, 44, 46, 42, 40],
          [66, 61, 59, 60, 65],
          "#234574",
          "Satin",
          3,
        ),
        panel(
          [37, 37, 33, 28, 26],
          [44, 43, 39, 34, 33],
          "#FFB83C",
          "Satin",
          1,
        ),
      ];
      panels[2].stitch = false;
      break;
    case "Blossom":
      panels = [
        panel(
          [12, 16, 19, 16, 12],
          [43, 38, 37, 38, 43],
          "#E9857D",
          "Quilted",
          3,
        ),
        panel(
          [46, 43, 46, 43, 46],
          [68, 62, 60, 62, 68],
          "#FFDAAB",
          "Satin",
          3,
        ),
      ];
      break;
    case "Cross":
      panels = [
        panel(
          [13, 22, 31, 41, 48],
          [32, 39, 47, 56, 67],
          "#F2E2CA",
          "Satin",
          3,
        ),
        panel(
          [48, 41, 31, 22, 13],
          [67, 56, 47, 39, 32],
          "#A6522D",
          "Grained",
          3,
        ),
      ];
      break;
    case "Sculpt":
      panels = [
        panel(
          [16, 21, 26, 21, 16],
          [63, 60, 52, 60, 63],
          "#943A43",
          "Patent",
          2,
        ),
      ];
      panels[0].studs = true;
      break;
    case "Trio":
      panels = [
        panel([14, 16, 17, 16, 14], [25, 25, 26, 25, 25], "#4B2920"),
        panel([29, 28, 29, 28, 29], [40, 39, 38, 39, 40], "#D29762"),
        panel([44, 42, 41, 42, 44], [57, 54, 52, 54, 57], "#F2E2CA", "Satin"),
      ];
      break;
    default:
      panels = [
        panel(
          [17, 21, 23, 21, 17],
          [61, 58, 55, 58, 61],
          "#A6522D",
          "Quilted",
          4,
        ),
      ];
  }
  return { name, panels };
}
// Apply the X outline without replacing panel finishes, artwork or hardware.
export function crossPanels(pu) {
  const cross = upperTemplate("Cross");
  return {
    ...pu,
    name: cross.name,
    panels: cross.panels.map((shape, i) => ({
      ...(pu.panels[i] ?? shape),
      front: shape.front,
      back: shape.back,
    })),
  };
}
export function newPanel(n) {
  const start = [15, 55, 36, 68][n];
  return panel(
    Array(5).fill(start),
    Array(5).fill(start + 11),
    "#F2E2CA",
    "Satin",
  );
}
// Smooth interpolation with no overshoot, including at local minima.
export function interpolate(row, t) {
  const s = Math.min(4, Math.max(0, t * 4)),
    i = Math.min(3, Math.floor(s)),
    f = s - i;
  const slope = (j) => {
    if (j === 0 || j === 4) return 0;
    const a = row[j] - row[j - 1],
      b = row[j + 1] - row[j];
    return a * b <= 0 ? 0 : (2 * a * b) / (a + b);
  };
  const blend = f * f * (3 - 2 * f);
  return (
    row[i] +
    (row[i + 1] - row[i]) * blend +
    f * (1 - f) * ((1 - f) * slope(i) - f * slope(i + 1))
  );
}
export function profile(p, key, t) {
  const v = interpolate(p[key], t);
  if (key === "front") return v;
  return Math.max(v, interpolate(p.front, t) + 0.04);
}
export function outline(p, steps = 80) {
  const edge = (k) =>
    Array.from({ length: steps + 1 }, (_, i) => [
      i / steps,
      profile(p, k, i / steps),
    ]);
  return [...edge("front"), ...edge("back").reverse()];
}
export function reshape(p, key, i, value, symmetric) {
  const next = p[key].slice();
  const lower = key === "front" ? 0.07 : p.front[i] + 0.055;
  const upper = key === "front" ? p.back[i] - 0.055 : 0.92;
  next[i] = Math.max(lower, Math.min(upper, value));
  if (symmetric) next[4 - i] = next[i];
  return { ...p, [key]: next };
}
export function movePanel(p, delta) {
  const step = Math.max(
    0.07 - Math.min(...p.front),
    Math.min(0.92 - Math.max(...p.back), delta),
  );
  return {
    ...p,
    front: p.front.map((v) => v + step),
    back: p.back.map((v) => v + step),
  };
}
export function puArc(d, p) {
  const u = (p.front[2] + p.back[2]) / 2;
  const rise =
    d.girth * 0.135 +
    (d.instep - d.girth * 0.135) * Math.exp(-(((u - 0.67) / 0.24) ** 2));
  return (Math.PI / 2) * (d.width / 2 + rise + (6 * d.length) / 270);
}
export function puLabel(p) {
  return "PU " + p.finish.toLowerCase();
}

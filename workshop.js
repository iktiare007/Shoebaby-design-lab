import { scalePhoto } from "./photos.js";
import { chart } from "./sizing.js";
import { upperTemplate, puArc, profile } from "./pu.js";
import { create, materials, styles } from "./design.js";

export const categories = {
  "Leather sandals": {
    title: "Terra Sandal",
    style: "Double strap",
    foot: 270,
    room: 0,
    width: 104,
    girth: 245,
    instep: 72,
    step: 6,
    description: "Leather straps, cork and brass",
  },
  Sandals: {
    title: "Coast Slide",
    style: "Slide",
    foot: 260,
    room: 0,
    width: 100,
    girth: 238,
    instep: 69,
    step: 6,
    description: "Flexible slides and open straps",
  },
  "Baby & first-walker": {
    title: "Petal Walker",
    style: "Closed shoe",
    foot: 110,
    room: 11,
    width: 58,
    girth: 133,
    instep: 35,
    step: 3,
    description: "Soft uppers · 11 mm growing room",
  },
  "Toddler & kids": {
    title: "Junior Lace",
    style: "Closed shoe",
    foot: 164,
    room: 12,
    width: 74,
    girth: 174,
    instep: 48,
    step: 5,
    description: "Wide toe · 12 mm growing room",
  },
  "Women's": {
    title: "Aster Wedge",
    style: "Closed shoe",
    foot: 241,
    room: 8,
    width: 89,
    girth: 213,
    instep: 62,
    step: 6,
    description: "Shaped toe and raised heel",
  },
  "Women's PU": {
    title: "Rose Wedge",
    upper: "Rose",
    style: "Double strap",
    foot: 241,
    room: 8,
    width: 90,
    girth: 215,
    instep: 62,
    step: 6,
    heel: 30,
    mid: 10,
    sole: 6,
    colors: ["#95334B", "#EED1BA", "#C78B6B", "#593833"],
    description: "Rose crossover · 30 mm wedge",
  },
  "Kids' PU": {
    title: "Dash Sandal",
    upper: "Dash",
    style: "Strappy",
    foot: 185,
    room: 12,
    width: 79,
    girth: 188,
    instep: 52,
    step: 5,
    heel: 3,
    mid: 9,
    sole: 5,
    colors: ["#234574", "#D9EFDF", "#EDF3E7", "#19365F"],
    description: "Sport straps · 12 mm growing room",
  },
  "Toddler PU": {
    title: "Blossom Sandal",
    upper: "Blossom",
    style: "Double strap",
    foot: 132,
    room: 11,
    width: 64,
    girth: 149,
    instep: 40,
    step: 4,
    heel: 1,
    mid: 6,
    sole: 4,
    colors: ["#E9857D", "#FFE1C4", "#FFF0D5", "#C76C5C"],
    description: "Quilted bands · 11 mm growing room",
  },
  "Men's PU": {
    title: "Atlas Cross",
    upper: "Cross",
    style: "Double strap",
    foot: 265,
    room: 5,
    width: 104,
    girth: 245,
    instep: 72,
    step: 6,
    heel: 5,
    mid: 12,
    sole: 8,
    colors: ["#382F2E", "#E5C59D", "#443839", "#252426"],
    description: "Crossed straps · 270 mm last",
  },
};
export const categoryNames = Object.keys(categories);
export const puCategories = categoryNames.filter(
  (cat) => categories[cat].upper,
);
export const allowed = (cat) =>
  categoryNames.indexOf(cat) < 2 ? styles.slice(0, -1) : styles;
export const round = (n) => Math.round(n * 10) / 10;
export const clamp = (v, a, b) => Math.min(b, Math.max(a, v));
export const extras = {
  category: categoryNames[0],
  room: 0,
  girth: 245,
  instep: 72,
  spring: 7,
  step: 6,
  colorway: "Original",
  pitch: 1.65,
  grip: true,
  mirror: false,
  pu: null,
  crossTop: null,
  sizing: null,
  photos: [],
};
export const restoreDesign = (d) => ({
  ...extras,
  edits: {},
  ...d,
  category:
    d.category || (d.style === "Closed shoe" ? "Women's" : categoryNames[0]),
});
export function preset(
  category = categoryNames[0],
  style = categories[category].style,
) {
  const p = categories[category],
    index = categoryNames.indexOf(category);
  const d = {
    ...extras,
    ...create(style),
    edits: {},
    category,
    room: p.room,
    girth: p.girth,
    instep: p.instep,
    length: p.foot + p.room,
    width: p.width,
    step: p.step,
  };
  const r = d.length / 270;
  d.straps = d.straps.map((s) => s.map((n) => round(n * r)));
  d.mid = round(d.mid * r);
  d.sole = Math.max(4, round(d.sole * r));
  d.heel = round(d.heel * r);
  d.spring = round(7 * r);
  d.arch = round(4 * r);
  if (index === 4) {
    d.heel = 36;
    d.mid = style === "Platform" ? 26 : 8;
    d.pitch = 2.2;
    d.last = "Narrow";
    d.finishes[0].color = "#8C3546";
  }
  if (index === 1 || index === 2 || index === 3) {
    d.hardware = "None";
    d.last = index === 1 ? "Classic" : "Wide toe";
    d.finishes[0] = {
      ...d.finishes[0],
      type: style === "Closed shoe" ? 2 : 4,
      color: ["", "", "#D88774", "#375789"][index] || "#427977",
    };
    d.finishes[1] = { ...d.finishes[1], type: 4, color: "#F0DEBC" };
    d.finishes[2] = { ...d.finishes[2], type: 4, color: "#EFE4D0" };
    d.finishes[3].color = "#B5835B";
  }
  if (p.upper) {
    d.pu = upperTemplate(p.upper);
    if (category === "Men's PU") {
      d.pu.panels[0].color = "#AC7246";
      d.pu.panels[1].color = p.colors[0];
    }
    d.name = p.title;
    d.hardware = "None";
    d.heel = p.heel;
    d.mid = style === "Platform" ? round(28 * r) : p.mid;
    d.sole = p.sole;
    d.last = p.heel > 10 ? "Narrow" : "Wide toe";
    d.pitch = p.heel > 10 ? 2.1 : 1.65;
    d.laces = false;
    p.colors.forEach((color, i) => {
      d.finishes[i] = {
        ...d.finishes[i],
        color,
        type: 6,
        rough: i === 0 ? 43 : 65,
      };
    });
  }
  return d;
}
export function replaceCategory(d, cat) {
  const next = preset(cat);
  return {
    ...next,
    name: categoryNames.some((k) => categories[k].title === d.name)
      ? categories[cat].title
      : d.name,
    colorway: d.colorway,
    lines: d.lines,
    photos: d.photos,
    run: false,
    laces: next.laces ?? true,
    hooks: false,
  };
}
export function studioPreview(d, draft) {
  if (!draft) return d;
  const { fit, sizeChoice, ...pu } = draft;
  const base = { ...(fit ? replaceCategory(d, fit) : d), pu };
  return sizeChoice ? applySize(base, sizeChoice) : base;
}
export function changeStyle(d, style) {
  const s = preset(d.category, style);
  return {
    style,
    crossTop: null,
    pu: categories[d.category].upper ? d.pu : null,
    mid: s.mid,
    straps: s.straps.map((a) => a.map((v) => round((v * d.length) / s.length))),
    edits: {},
    ...(d.category === categoryNames[2] ? { finishes: s.finishes } : {}),
  };
}
export function grade(d, n) {
  return resizeLast(d, round(d.length + n * d.step));
}
export function applySize(d, { sizing, foot }) {
  const rows = chart({ ...d, sizing });
  const row = rows.find((r) => r.code === sizing.code);
  const length = round((row?.foot ?? foot ?? d.length - d.room) + d.room);
  const resized = length === d.length ? d : resizeLast(d, length);
  return {
    ...resized,
    sizing,
    run: row && rows.length > 1 ? d.run : false,
  };
}
function resizeLast(d, length) {
  const r = length / d.length;
  const adjust = (v) => round(v * r);
  const edits = Object.fromEntries(
    Object.entries(d.edits).map(([key, edit]) => [
      key,
      {
        ...edit,
        ...(edit.length ? { length: adjust(edit.length) } : {}),
        ...(edit.width ? { width: adjust(edit.width) } : {}),
      },
    ]),
  );
  return {
    ...d,
    length,
    photos: d.photos.map((p) => scalePhoto(p, r)),
    width: adjust(d.width),
    girth: adjust(d.girth),
    instep: adjust(d.instep),
    straps: d.straps.map((s) => s.map(adjust)),
    edits,
  };
}
export function halfWidth(d, x) {
  const t = x / (d.length / 2);
  const w =
    0.81 +
    0.19 * Math.exp(-((t + 0.46) ** 2) / 0.166) -
    0.113 * Math.exp(-((t - 0.31) ** 2) / 0.073);
  return (
    (d.width / 2) *
    w *
    Math.sqrt(Math.max(0, 1 - Math.abs(t) ** 4.2)) *
    (1 +
      (d.last === "Wide toe" ? 0.1 : d.last === "Narrow" ? -0.09 : 0) *
        Math.max(0, -t * 1.45))
  );
}
export const centerline = (d, x) =>
  ((5 * d.length) / 270) * Math.sin((x * 6) / d.length);
export const rates = [52, 41, 17, 21, 14, 25, 29];
export const thickness = [4, 2, 1.4, 2.2, 3, 5, 1.6];
export const stretch = [3, 4, 2, 9, 6, 0, 3];
export function fabric(type) {
  return {
    type,
    thickness: thickness[type],
    stretch: stretch[type],
    rate: rates[type],
    rough: [45, 85, 77, 74, 66, 84, 44][type],
  };
}
const zones = ["Upper", "Lining & footbed", "Reinforcements", "Sole unit"];
// Position each end on the rearmost panel at that side of the instep.
export function heelAnchors(d) {
  return [0.1, 0.9].map((u) =>
    Math.max(
      ...d.pu.panels.map((p) => {
        const a = profile(p, "front", u),
          b = profile(p, "back", u);
        return (b - Math.min(0.115, (b - a) * 0.6) - 0.5) * d.length;
      }),
    ),
  );
}
export function crossed(d) {
  return (
    !d.pu &&
    d.style !== "Flip-flop" &&
    d.style !== "Closed shoe" &&
    d.straps.length === 2 &&
    (d.crossTop === 0 || d.crossTop === 1)
  );
}
// Crossed bands run diagonally between opposite attachment points.
export function buckleBands(d) {
  return crossed(d)
    ? { join: 0.67, tip: 0.92, center: 0.76 }
    : { join: 0.525, tip: 0.824, center: 0.652 };
}
export function strapRun(d) {
  return crossed(d) ? Math.abs(d.straps[0][0] - d.straps[1][0]) : 0;
}
function strapLength(d, x, h) {
  const arc = (Math.PI / 2) * (halfWidth(d, x) + h + (6 * d.length) / 270);
  return Math.hypot(arc, strapRun(d));
}
export function buckleSize(d, i) {
  const edit = d.edits?.["strap" + i];
  const r = d.length / 270;
  return {
    span: edit?.span ?? round(d.straps[i][1] + 7 * r),
    depth: edit?.depth ?? round(26 * r),
    rivet: edit?.rivet ?? round(4.7 * r),
  };
}
export const eyeSize = (d) =>
  d.finishes[4].eyeSize ?? round((7.6 * d.length) / 270);
export const studSize = (d, p) => p.studSize ?? round((5.1 * d.length) / 270);

export function library(d, all = false) {
  const out = [],
    closed = d.style === "Closed shoe",
    flip = d.style === "Flip-flop";
  const L = d.length,
    W = d.width,
    H = d.instep,
    r = L / 270;
  function add(
    id,
    name,
    zone,
    slot,
    length,
    width,
    shape = "round",
    count = 1,
    optional = false,
    off = false,
  ) {
    const custom = d.edits?.[id] || {};
    const base = d.finishes[slot];
    const type = custom.type ?? base.type;
    const gauge = {
      outsole: d.sole,
      midsole: d.mid,
      footbed: 5 * r,
      heel: d.heel,
    }[id];
    const part = {
      id,
      name,
      zone: zones[zone],
      slot,
      shape,
      count,
      optional,
      enabled: !off,
      mode: "Template",
      template: "Standard",
      edge: "Painted",
      seam: zone === 0 ? 3 : 0,
      skive: 0,
      stitch: d.stitch && zone === 0,
      ...fabric(type),
      ...base,
      ...custom,
      baseLength: round(length),
      baseWidth: round(width),
    };
    part.length = custom.length ?? part.baseLength;
    part.width = custom.width ?? part.baseWidth;
    if (gauge != null) part.thickness = custom.thickness ?? round(gauge);
    if (all || part.enabled) out.push(part);
  }
  if (d.pu)
    d.pu.panels.forEach((panel, i) => {
      const span = (Math.max(...panel.back) - Math.min(...panel.front)) * L;
      add("pu" + i, "PU panel " + (i + 1), 0, 0, puArc(d, panel), span, "pu");
      Object.assign(out.at(-1), {
        panel,
        type: 6,
        color: panel.color,
        thickness: 1.6,
        stretch: 3,
        stitch: panel.stitch,
        seam: panel.seam ?? 3,
        rate: panel.rate ?? 29,
        edge: panel.piping ? "Piped" : "Painted",
      });
    });
  if (closed) {
    add("vamp", "Vamp", 0, 0, 0.49 * L, d.girth * 0.57, "vamp");
    add("quarter", "Quarter", 0, 0, 0.57 * L, H * 0.87, "quarter", 2);
    add("counter", "Counter", 0, 0, W * 1.36, H * 0.68, "quarter", 1, true);
    add("tongue", "Tongue", 0, 0, L * 0.36, W * 0.48, "round", 1, true);
    add("collar", "Collar", 0, 1, L * 0.86, 12 * r, "round", 1, true);
    add("facer", "Facer", 0, 0, L * 0.27, 16 * r, "round", 2, true);
    add(
      "saddle",
      "Saddle",
      0,
      0,
      d.girth * 0.62,
      33 * r,
      "round",
      1,
      true,
      true,
    );
  } else if (!d.pu) {
    d.straps.forEach(([x, w, h], i) => {
      const len = flip
        ? Math.hypot(L * 0.34 + x + 28 * r, W * 0.46, h)
        : strapLength(d, x, h);
      add(
        "strap" + i,
        flip ? "Thong strap" : "Strap " + (i + 1),
        0,
        0,
        len,
        w,
        "round",
        flip ? 2 : 1,
      );
    });
    if (flip) add("post", "Toe post", 0, 0, 24 * r, 8 * r);
    if (["Strappy", "Platform", "Double strap"].includes(d.style))
      add(
        "ankle",
        "Ankle band",
        0,
        0,
        W * 2.55,
        17 * r,
        "round",
        1,
        true,
        d.style !== "Strappy",
      );
  }
  if (!closed && d.pu && ["Kids' PU", "Toddler PU"].includes(d.category)) {
    const [left, right] = heelAnchors(d);
    add(
      "heelBand",
      "Heel band",
      0,
      0,
      L * 0.86 - left - right + W * 0.68,
      L * 0.105,
      "round",
      1,
      true,
    );
  }
  add("footbed", "Insole", 1, 1, L, W, "sole");
  add("sock", "Sock liner", 1, 1, L * 0.95, W * 0.95, "sole", 1, true, !closed);
  add("insock", "Insock", 1, 0, L * 0.93, W * 0.93, "sole", 1, true, true);
  if (closed) {
    add(
      "vampLining",
      "Vamp lining",
      1,
      1,
      L * 0.49,
      d.girth * 0.55,
      "vamp",
      1,
      true,
    );
    add(
      "quarterLining",
      "Quarter lining",
      1,
      1,
      L * 0.56,
      H * 0.82,
      "quarter",
      2,
      true,
    );
    add("puff", "Toe puff", 2, 2, L * 0.23, W, "vamp", 1, true);
    add(
      "stiffener",
      "Heel counter stiffener",
      2,
      2,
      W * 1.22,
      H * 0.58,
      "quarter",
      1,
      true,
    );
  } else if (!flip && !d.pu)
    d.straps.forEach(([x, w, h], i) =>
      add(
        "lining" + i,
        "Strap " + (i + 1) + " lining",
        1,
        1,
        strapLength(d, x, h),
        w,
        "round",
        1,
        true,
        true,
      ),
    );
  if (closed || d.heel > 12)
    add(
      "shank",
      "Shank",
      2,
      3,
      0.48 * L,
      0.32 * W,
      "round",
      1,
      true,
      d.heel <= 12,
    );
  add("midsole", "Midsole", 3, 2, L, W, "sole");
  add("outsole", "Outsole", 3, 3, L, W, "sole");
  if (d.heel > 0) {
    add("heel", "Heel", 3, 2, L * 0.28, W * 0.8, "heel");
    add(
      "lift",
      "Heel lift",
      3,
      3,
      L * 0.27,
      W * 0.78,
      "heel",
      1,
      true,
      d.heel < 12,
    );
    add(
      "topPiece",
      "Top piece",
      3,
      3,
      L * 0.26,
      W * 0.76,
      "heel",
      1,
      true,
      d.heel < 12,
    );
  }
  add("welt", "Welt", 3, 0, L * 2 + W, 8 * r, "round", 1, true, true);
  add(
    "filling",
    "Bottom filling",
    3,
    2,
    L * 0.9,
    W * 0.88,
    "sole",
    1,
    true,
    true,
  );
  return out;
}
export function setEdit(d, id, change) {
  return { edits: { ...d.edits, [id]: { ...d.edits[id], ...change } } };
}
export function sizePart(d, p, changes) {
  const patch = setEdit(d, p.id, changes);
  if (p.id.startsWith("strap")) {
    const i = +p.id.slice(5);
    patch.straps = d.straps.map(([x, w, h], j) => {
      if (j !== i) return [x, w, h];
      if (changes.length != null) {
        const r = d.length / 270;
        h =
          d.style === "Flip-flop"
            ? Math.sqrt(
                Math.max(
                  0,
                  changes.length ** 2 -
                    (d.length * 0.34 + x + 28 * r) ** 2 -
                    (d.width * 0.46) ** 2,
                ),
              )
            : (2 *
                Math.sqrt(
                  Math.max(0, changes.length ** 2 - strapRun(d) ** 2),
                )) /
                Math.PI -
              halfWidth(d, x) -
              6 * r;
        h = round(clamp(h, 8 * r, 115 * r));
      }
      return [x, changes.width ?? w, h];
    });
    delete patch.edits[p.id].width;
    delete patch.edits[p.id].length;
  }
  for (const [id, k] of [
    ["outsole", "sole"],
    ["midsole", "mid"],
    ["heel", "heel"],
  ])
    if (p.id === id && changes.thickness != null) {
      patch[k] = changes.thickness;
      delete patch.edits[p.id].thickness;
    }
  return patch;
}
export function checks(d) {
  const warnings = [],
    list = library(d);
  const sole = list.find((p) => p.id === "outsole");
  if (!d.pu && d.style !== "Closed shoe" && d.style !== "Flip-flop")
    d.straps.forEach(([x, w, h], i) => {
      if (
        Math.abs(x) + w / 2 + 2 >= sole.length / 2 ||
        Math.abs(d.width - sole.width) > 4
      )
        warnings.push(
          "Strap " +
            (i + 1) +
            " misses the sole edge. Center it or resize the outsole.",
        );
      if (
        d.hardware !== "None" &&
        buckleSize(d, i).span < w + (5.2 * d.length) / 270
      )
        warnings.push("Buckle " + (i + 1) + " is narrow for its strap.");
      if (h > d.instep * 1.35)
        warnings.push("Strap " + (i + 1) + " sits high above the instep.");
      if (d.straps.some(([y, v], j) => j < i && Math.abs(x - y) < (w + v) / 2))
        warnings.push(
          "Strap " +
            (i + 1) +
            (crossed(d)
              ? " overlaps at the anchor. Spread the strap positions."
              : " overlaps another strap."),
        );
    });
  if (
    list.some(
      (p) =>
        ["midsole", "footbed", "outsole"].includes(p.id) &&
        (Math.abs(p.width - d.width) > 2 || Math.abs(p.length - d.length) > 2),
    )
  )
    warnings.push("Sole layers and last differ by over 2 mm.");
  if (d.girth < 2 * d.width)
    warnings.push("Ball girth is too small for this width.");
  if (d.category === categoryNames[2] && (d.room < 10 || d.room > 12))
    warnings.push("Review baby growing room (default range 10–12 mm).");
  if (
    [categoryNames[3], "Toddler PU", "Kids' PU"].includes(d.category) &&
    (d.room < 10 || d.room > 15)
  )
    warnings.push("Review child growing room (default range 10–15 mm).");
  if (
    d.category === categoryNames[2] &&
    d.style !== "Closed shoe" &&
    list.some((p) => (p.slot === 0 || p.id === "footbed") && p.type !== 4)
  )
    warnings.push("Confirm a waterproof upper and non-absorbent insole.");
  if (list.some((p) => p.skive >= p.thickness))
    warnings.push("Skiving must leave material at the edge.");
  return warnings;
}

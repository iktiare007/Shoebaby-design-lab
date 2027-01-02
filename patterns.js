import { flatLoops } from "./photos.js";
import { nearby, sizeLabel, selectedSize } from "./sizing.js";
import { outline, puLabel } from "./pu.js";
import {
  library,
  buckleSize,
  buckleBands,
  eyeSize,
  studSize,
  halfWidth,
  centerline,
  round,
  grade,
  applySize,
} from "./workshop.js";
import { materials } from "./design.js";

const samples = (n, fn) => Array.from({ length: n }, (_, i) => fn(i / n));
export function bounds(points) {
  const x = points.map((p) => p[0]),
    y = points.map((p) => p[1]);
  const left = Math.min(...x),
    top = Math.min(...y);
  return { left, top, w: Math.max(...x) - left, h: Math.max(...y) - top };
}
function area(path) {
  return (
    Math.abs(
      path.reduce((a, [x, y], i) => {
        const q = path[(i + 1) % path.length];
        return a + x * q[1] - y * q[0];
      }, 0),
    ) / 2
  );
}
function perimeter(path) {
  return path.reduce((a, [x, y], i) => {
    const q = path[(i + 1) % path.length];
    return a + Math.hypot(x - q[0], y - q[1]);
  }, 0);
}
// Intersect adjacent parallel edges to offset the closed contour in mm.
function offset(path, mm) {
  const normals = path.map(([x, y], i) => {
    const [u, v] = path[(i + 1) % path.length],
      len = Math.hypot(u - x, v - y) || 1;
    return [(v - y) / len, (x - u) / len];
  });
  return path.map(([x, y], i) => {
    const [u, v] = normals[i],
      [a, b] = normals[(i + path.length - 1) % path.length];
    const k = mm / Math.max(0.5, 1 + u * a + v * b);
    return [x + k * (u + a), y + k * (v + b)];
  });
}
export function pattern(d, p, ratio = 1) {
  const bend = p.zone === "Upper" ? (Math.PI * p.thickness) / 2 : 0;
  const length = (p.length * ratio + bend) / (1 + p.stretch / 100),
    width = p.width;
  const base = p.panel
    ? outline(p.panel)
    : samples(144, (t) => {
        const a = 2 * Math.PI * t,
          c = Math.cos(a),
          s = Math.sin(a);
        const power = (n) => Math.sign(n) * Math.abs(n) ** 0.33;
        let x = power(c),
          y = power(s);
        if (p.shape === "sole") {
          x = c;
          const pos = (x * d.length) / 2;
          y =
            ((Math.sign(s) * halfWidth(d, pos) + centerline(d, pos)) * 2) /
            d.width;
        } else if (p.shape === "vamp") {
          x = c;
          y = s * (1 + x * 0.24);
        } else if (p.shape === "quarter")
          y = y * (1 + 0.22 * x) + 0.28 * Math.cos(x * 3);
        else if (p.shape === "heel") {
          x = c;
          y = s;
        } else if (p.template === "Tapered") y *= 1 - 0.22 * (x + 1);
        else if (p.template === "Rounded") {
          x = Math.sign(c) * Math.abs(c) ** 0.6;
          y = Math.sign(s) * Math.abs(s) ** 0.6;
        }
        return [x, y];
      });
  const b = bounds(base);
  let line = base.map(([x, y]) => [
    ((x - b.left) / b.w) * length,
    ((y - b.top) / b.h) * width,
  ]);
  if (d.mirror) line = line.map(([x, y]) => [x, width - y]).reverse();
  const allowance =
    p.seam +
    (p.edge === "Folded"
      ? Math.max(1, p.thickness - p.skive) * 1.5
      : p.edge === "Bound"
        ? 1
        : 0);
  const cut = offset(line, allowance);
  const stitch = p.stitch ? offset(line, -Math.min(2, width * 0.12)) : [];
  return {
    cut,
    line,
    stitch,
    box: bounds(cut),
    allowance,
    area: area(cut),
    perimeter: perimeter(line),
  };
}
export function pieces(d) {
  const result = [];
  for (const p of library(d)) {
    const buckle =
      p.id.startsWith("strap") &&
      d.style !== "Flip-flop" &&
      d.hardware !== "None";
    for (const [suffix, ratio] of buckle
      ? [
          [" · tongue", buckleBands(d).tip],
          [" · buckle", 1 - buckleBands(d).join],
        ]
      : [["", 1]]) {
      const path = pattern(d, p, ratio);
      const quantity = (path.area * p.count) / 1e6;
      result.push({
        ...p,
        name: p.name + suffix,
        number: result.length + 1,
        path,
        quantity,
        cost: quantity * p.rate,
      });
    }
  }
  for (const p of d.photos || []) {
    if (!p.visible) continue;
    const [line, ...holes] = flatLoops(p).map((loop) =>
      d.mirror ? loop.map(([x, y]) => [x, p.height - y]).reverse() : loop,
    );
    result.push({
      id: p.id,
      photo: true,
      name: p.type + " (photo)",
      count: 1,
      quantity: 1,
      cost: p.price,
      number: result.length + 1,
      thickness: p.depth,
      color: p.color,
      edge: "Cut",
      seam: 0,
      skive: 0,
      stretch: 0,
      path: {
        line,
        cut: line,
        holes,
        stitch: [],
        box: bounds(line),
        area: area(line) - holes.reduce((sum, h) => sum + area(h), 0),
        allowance: 0,
        perimeter: perimeter(line),
      },
    });
  }
  return result;
}
export function bill(d, set = pieces(d)) {
  const rows = set.map((p) => ({
    name: p.number + ". " + p.name,
    material: p.photo
      ? "Photo part"
      : (p.panel ? puLabel(p.panel) : materials[p.type]) +
        " " +
        p.color +
        (p.id === "footbed" && p.twoTone
          ? " / " + (p.accent ?? "#344969")
          : ""),
    qty: p.quantity,
    unit: p.photo ? "pcs" : "m²",
    cost: p.cost,
  }));
  const add = (name, material, qty, unit, rate) =>
    rows.push({ name, material, qty, unit, cost: qty * rate });
  const thread = set.reduce(
    (sum, p) => sum + (p.stitch && !p.panel ? p.path.perimeter * p.count : 0),
    0,
  );
  if (thread)
    add("Thread", d.finishes[5].color, (thread * 1.25) / 1000, "m", 0.06);
  for (const p of set.filter((q) => q.panel)) {
    const length = p.path.perimeter / 1000;
    if (p.stitch)
      add(p.name + " thread", p.panel.thread, length * 1.25, "m", 0.06);
    if (p.panel.piping) add(p.name + " piping", p.color, length, "m", 0.38);
    if (p.panel.studs)
      add(
        p.name + " studs",
        "Gold " + studSize(d, p.panel) + " mm",
        4,
        "pcs",
        0.06,
      );
    if (p.panel.pad)
      add(
        p.name + " padding",
        p.panel.pad + " mm foam",
        p.quantity,
        "m²",
        p.panel.pad * 1.9,
      );
  }
  add("Adhesive", "Contact", d.width * d.length * 0.00055, "g", 0.016);
  if (d.style === "Closed shoe") {
    if (d.laces !== false) {
      add("Laces", d.finishes[5].color, (d.length * 3.4) / 1000, "m", 0.55);
      add(
        d.hooks ? "Lace hooks" : "Eyelets",
        d.finishes[4].color + " " + eyeSize(d) + " mm",
        8,
        "pcs",
        0.055,
      );
    }
  } else if (!d.pu && d.style !== "Flip-flop" && d.hardware !== "None") {
    d.straps.forEach((_, i) => {
      const { span, depth, rivet } = buckleSize(d, i);
      const label = "Strap " + (i + 1);
      add(
        label + " buckle",
        d.hardware +
          " " +
          d.finishes[4].color +
          " " +
          span +
          " x " +
          depth +
          " mm",
        1,
        "pcs",
        0.72,
      );
      add(
        label + " rivets",
        d.finishes[4].color + " " + rivet + " mm",
        2,
        "pcs",
        0.06,
      );
    });
  }
  return rows;
}
export const total = (rows) => rows.reduce((sum, row) => sum + row.cost, 0);
export function sizes(d) {
  if (!d.run) return [d];
  if (selectedSize(d))
    return nearby(d).map(({ code }) =>
      code === d.sizing.code
        ? d
        : applySize(d, { sizing: { ...d.sizing, code } }),
    );
  return [-1, 0, 1].map((n) => (n ? grade(d, n) : d));
}
export function dxf(design, onlyId = null) {
  let data =
    "0\nSECTION\n2\nHEADER\n9\n$ACADVER\n1\nAC1015\n9\n$INSUNITS\n70\n4\n0\nENDSEC\n0\nSECTION\n2\nENTITIES\n";
  let left = 0;
  for (const d of sizes(design)) {
    let top = 0;
    const set = pieces(d).filter((p) => !onlyId || p.id === onlyId);
    if (!set.length) continue;
    for (const p of set) {
      for (const [key, path] of [
        ["CUT", p.path.cut],
        ...(p.path.holes || []).map((h) => ["CUT", h]),
        ["FINISH", p.path.line],
        ["STITCH", p.path.stitch],
      ]) {
        if (!path.length || (key === "FINISH" && !p.path.allowance)) continue;
        data +=
          "0\nLWPOLYLINE\n100\nAcDbEntity\n8\n" +
          key +
          "_" +
          d.length +
          "_" +
          p.number +
          "_X" +
          p.count +
          (sizeLabel(d)
            ? "_" +
              sizeLabel(d).replaceAll(" ", "_").replace(/\.$/, "").toUpperCase()
            : "") +
          "\n100\nAcDbPolyline\n90\n" +
          path.length +
          "\n70\n1\n";
        for (const [x, y] of path)
          data +=
            "10\n" +
            (x + left - p.path.box.left).toFixed(4) +
            "\n20\n" +
            (-top - y + p.path.box.top).toFixed(4) +
            "\n";
      }
      top += p.path.box.h + 24;
    }
    left += Math.max(...set.map((p) => p.path.box.w)) + 36;
  }
  return data + "0\nENDSEC\n0\nEOF\n";
}

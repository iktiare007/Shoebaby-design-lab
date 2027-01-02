export const photoTypes = [
  "Upper",
  "Sole",
  "Insole",
  "Baby shoe buckle",
  "Silicone sticker",
  "Other material",
];
export const frame = [
  [0, 0],
  [1, 0],
  [1, 1],
  [0, 1],
];
const mm = (n) => Math.round(n * 10) / 10;
export function boxOf(points) {
  const xs = points.map((v) => v[0]),
    ys = points.map((v) => v[1]);
  const x = Math.min(...xs),
    y = Math.min(...ys);
  return { x, y, w: Math.max(...xs) - x, h: Math.max(...ys) - y };
}
function signedArea(points) {
  return (
    points.reduce((sum, [x, y], i) => {
      const [u, v] = points[(i + 1) % points.length];
      return sum + x * v - u * y;
    }, 0) / 2
  );
}
function crosses(a, b, c, d) {
  const side = ([x, y], [u, v], [s, t]) =>
    (u - x) * (t - y) - (v - y) * (s - x);
  const overlap = (i) =>
    Math.min(a[i], b[i]) <= Math.max(c[i], d[i]) &&
    Math.min(c[i], d[i]) <= Math.max(a[i], b[i]);
  return (
    overlap(0) &&
    overlap(1) &&
    side(a, b, c) * side(a, b, d) <= 0 &&
    side(c, d, a) * side(c, d, b) <= 0
  );
}
export function validLoop(points) {
  return (
    points.length >= 3 &&
    Math.abs(signedArea(points)) > 0.0001 &&
    points.every((a, i) => {
      const b = points[(i + 1) % points.length];
      return (
        Math.hypot(a[0] - b[0], a[1] - b[1]) > 0.0001 &&
        !points.some(
          (c, j) =>
            j > i + 1 &&
            !(i === 0 && j === points.length - 1) &&
            crosses(a, b, c, points[(j + 1) % points.length]),
        )
      );
    })
  );
}
function inside(loop, [x, y]) {
  let hit = false;
  loop.forEach(([a, b], i) => {
    const [u, v] = loop[(i + 1) % loop.length];
    if (b > y !== v > y && x < ((u - a) * (y - b)) / (v - b) + a) hit = !hit;
  });
  return hit;
}
function overlapping(a, b) {
  return a.some((start, i) =>
    b.some((v, j) =>
      crosses(start, a[(i + 1) % a.length], v, b[(j + 1) % b.length]),
    ),
  );
}
function canCut([outer, ...holes], hole) {
  return (
    inside(outer, hole[0]) &&
    !overlapping(outer, hole) &&
    !holes.some(
      (other) =>
        inside(other, hole[0]) ||
        inside(hole, other[0]) ||
        overlapping(other, hole),
    )
  );
}
export function validShape(loops) {
  return loops.every(
    (loop, i) => validLoop(loop) && (!i || canCut(loops.slice(0, i), loop)),
  );
}
// Remove nearly collinear boundary pixels before displaying the handles.
function simplify(path, epsilon) {
  let max = epsilon,
    at = 0;
  const [x, y] = path[0],
    dx = path.at(-1)[0] - x,
    dy = path.at(-1)[1] - y;
  for (let i = 1; i < path.length - 1; i++) {
    const a = path[i][0] - x,
      b = path[i][1] - y,
      t = Math.min(
        1,
        Math.max(0, (a * dx + b * dy) / (dx * dx + dy * dy || 1)),
      );
    const dist = Math.hypot(a - dx * t, b - dy * t);
    if (dist > max) {
      max = dist;
      at = i;
    }
  }
  return at
    ? [
        ...simplify(path.slice(0, at + 1), epsilon).slice(0, -1),
        ...simplify(path.slice(at), epsilon),
      ]
    : [path[0], path.at(-1)];
}
// Follow exposed edges of the foreground mask. Opposite winding denotes a hole.
export function traceMask(data, w, h, tolerance = 36) {
  const corner = [0, w - 1, w * (h - 1), w * h - 1].map((i) =>
    data.slice(i * 4, i * 4 + 4),
  );
  const alpha = corner.some((p) => p[3] < 100);
  const bg = [0, 1, 2].map(
    (i) => corner.map((p) => p[i]).sort((a, b) => a - b)[1],
  );
  const mask = new Uint8Array(w * h);
  for (let i = 0; i < mask.length; i++)
    mask[i] =
      data[i * 4 + 3] > 80 &&
      (alpha || bg.some((v, k) => Math.abs(data[i * 4 + k] - v) > tolerance));
  const edges = new Map(),
    stride = w + 1;
  for (let i = 0; i < mask.length; i++) {
    if (!mask[i]) continue;
    const x = i % w,
      a = i + Math.floor(i / w);
    if (!mask[i - w]) edges.set(a, a + 1);
    if (x === w - 1 || !mask[i + 1]) edges.set(a + 1, a + stride + 1);
    if (!mask[i + w]) edges.set(a + stride + 1, a + stride);
    if (!x || !mask[i - 1]) edges.set(a + stride, a);
  }
  const loops = [],
    keys = edges.keys();
  while (edges.size) {
    const start = keys.next().value,
      path = [];
    let at = start;
    do {
      path.push([(at % stride) / w, Math.floor(at / stride) / h]);
      const next = edges.get(at);
      edges.delete(at);
      at = next;
    } while (at !== start && edges.has(at));
    if (at !== start || path.length < 8) continue;
    const area = signedArea(path);
    if (Math.abs(area) < 0.001) continue;
    // Start at a corner so a hole does not keep an extra point mid-edge.
    const first = path.reduce(
      (min, [x, y], i) =>
        y < path[min][1] || (y === path[min][1] && x < path[min][0]) ? i : min,
      0,
    );
    path.push(...path.splice(0, first));
    path.push(path[0]);
    let points;
    for (let eps = 0.007; eps < 0.1; eps *= 1.6) {
      points = simplify(path, eps).slice(0, -1);
      if (points.length <= 42) break;
    }
    if (validLoop(points)) loops.push({ area, points });
  }
  loops.sort((a, b) => Math.abs(b.area) - Math.abs(a.area));
  if (!loops.length || loops[0].area < 0.015) return [frame];
  const result = [loops[0].points];
  for (const { area, points } of loops.slice(1)) {
    if (result.length >= 9) break;
    if (area < 0 && canCut(result, points)) result.push(points);
  }
  return result;
}

export async function readPhoto(file) {
  if (!/^image\/(png|jpeg|webp)$/i.test(file.type))
    throw Error("Choose a PNG, JPEG or WebP image.");
  const bitmap = await createImageBitmap(file);
  const canvas = document.createElement("canvas"),
    scale = Math.min(1, 768 / Math.max(bitmap.width, bitmap.height));
  canvas.width = Math.max(1, Math.round(bitmap.width * scale));
  canvas.height = Math.max(1, Math.round(bitmap.height * scale));
  canvas.getContext("2d").drawImage(bitmap, 0, 0, canvas.width, canvas.height);
  bitmap.close();
  const asset = {
    src: canvas.toDataURL("image/webp", 0.88),
    pixels: canvas.width,
    ratio: canvas.width / canvas.height,
  };
  const small = document.createElement("canvas");
  small.width = Math.max(2, Math.round(200 * Math.min(1, asset.ratio)));
  small.height = Math.max(2, Math.round(200 * Math.min(1, 1 / asset.ratio)));
  const ctx = small.getContext("2d");
  ctx.drawImage(canvas, 0, 0, small.width, small.height);
  const data = ctx.getImageData(0, 0, small.width, small.height).data;
  asset.trace = traceMask(data, small.width, small.height);
  return asset;
}
export function photoDefaults(type, d, asset) {
  const b = boxOf(asset.trace[0]),
    ratio = (asset.ratio * b.w) / b.h;
  const sole = type === "Sole" || type === "Insole",
    upper = type === "Upper",
    buckle = type === "Baby shoe buckle";
  const width = sole
    ? d.length * (type === "Insole" ? 0.94 : 1)
    : upper
      ? d.length * 0.31
      : buckle
        ? 26
        : 32;
  const height = sole
    ? d.width * 0.97
    : upper
      ? d.width * 1.65
      : Math.min(90, width / ratio);
  const turn = (sole && ratio < 1) || (upper && ratio > 1);
  return {
    type,
    width: mm(turn ? height : width),
    height: mm(turn ? width : Math.max(1, height)),
    angle: turn ? -90 : 0,
    depth: type === "Sole" ? 5 : buckle ? 3 : upper ? 2 : 1.5,
    mount: sole ? type : "Top",
    x: sole ? 0 : mm(d.pu ? -d.length * 0.2 : d.straps[0][0]),
    z: 0,
    lift: type === "Silicone sticker" ? 0.55 : 0,
    bend: upper ? 175 : 0,
    color: sole ? "#58453D" : buckle ? "#C79858" : "#D9BBA2",
    locked: !sole && !upper,
    scale: false,
    anchor: null,
  };
}
export function newPhoto(asset, type, d, id) {
  return {
    id,
    asset,
    loops: asset.trace,
    visible: true,
    price: 0,
    ...photoDefaults(type, d, asset),
  };
}
export function scalePhoto(p, ratio) {
  if (!p.scale) return p;
  return {
    ...p,
    width: mm(p.width * ratio),
    height: mm(p.height * ratio),
    x: mm(p.x * ratio),
    z: mm(p.z * ratio),
    anchor: p.anchor
      ? { ...p.anchor, point: p.anchor.point.map((v) => v * ratio) }
      : null,
  };
}
export function flatLoops(p) {
  const b = boxOf(p.loops[0]);
  return p.loops.map((loop) =>
    loop.map(([x, y]) => [
      ((x - b.x) / b.w) * p.width,
      ((y - b.y) / b.h) * p.height,
    ]),
  );
}

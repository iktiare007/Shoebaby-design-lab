import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { parts } from "./design.js";
const { sin, cos, PI, abs, sqrt, max, min, exp, pow } = Math;
const V = (...args) => new T.Vector3(...args);
const plain = (color, roughness = 0.6) =>
  new T.MeshStandardMaterial({ color, roughness, side: T.DoubleSide });
export async function loadMaps() {
  const image = new Image();
  image.src = "/textures.jpg";
  await image.decode();
  return Array.from({ length: 6 }, (_, i) => {
    const c = document.createElement("canvas");
    c.width = c.height = 496;
    const ctx = c.getContext("2d");
    ctx.drawImage(
      image,
      (i % 3) * 512 + 8,
      Math.floor(i / 3) * 512 + 8,
      496,
      496,
      0,
      0,
      496,
      496,
    );
    const im = ctx.getImageData(0, 0, 496, 496),
      d = im.data;
    let mean = 0;
    for (let j = 0; j < d.length; j += 4) mean += d[j] + d[j + 1];
    mean /= 2 * 496 * 496;
    for (let j = 0; j < d.length; j += 4) {
      const v =
        205 + ((d[j] + d[j + 1]) / 2 - mean) * [1, 0.85, 1.5, 3, 2.4, 1.7][i];
      d[j] = d[j + 1] = d[j + 2] = v;
    }
    ctx.putImageData(im, 0, 0);
    const map = new T.CanvasTexture(c);
    map.wrapS = map.wrapT = T.MirroredRepeatWrapping;
    map.anisotropy = 4;
    return map;
  });
}
function surface(f, maps) {
  const map = maps[f.type] || null;
  return new T.MeshStandardMaterial({
    map,
    bumpMap: map,
    bumpScale: [0.42, 0.23, 0.36, 0.7, 0.24, 0.4][f.type] ?? 0,
    color: new T.Color(f.color).multiplyScalar(map ? 1.18 : 1),
    side: T.DoubleSide,
    roughness: max(0.06, f.rough / 100),
    metalness: f.metal / 100,
  });
}
function grid(n, m, fn) {
  const pos = [],
    uv = [],
    indices = [],
    colors = [];
  for (let j = 0; j <= m; j++)
    for (let i = 0; i <= n; i++) {
      const [p, u, v, a = 1] = fn(i / n, j / m, i, j);
      pos.push(...p);
      uv.push(u, v);
      colors.push(a, a, a);
      const k = j * (n + 1) + i;
      if (i * j) indices.push(k - n - 2, k - n - 1, k, k, k - 1, k - n - 2);
    }
  const g = new T.BufferGeometry();
  for (const [key, array, size] of [
    ["position", pos, 3],
    ["uv", uv, 2],
    ["color", colors, 3],
  ])
    g.setAttribute(key, new T.Float32BufferAttribute(array, size));
  g.setIndex(indices);
  g.computeVertexNormals();
  // Closed radial surfaces share a center, where a triangle can have zero area.
  const normals = g.attributes.normal;
  for (let k = 0; k < normals.count; k++) {
    if (!normals.getX(k) && !normals.getY(k) && !normals.getZ(k))
      normals.setXYZ(k, 0, k <= n ? -1 : 1, 0);
  }
  return g;
}
export function build(d, maps, showLast = false) {
  const group = new T.Group();
  const finishes = d.finishes.map((f) => surface(f, maps));
  function add(g, part, material = finishes[part]) {
    if (g.hasAttribute("color")) {
      material = material.clone();
      material.vertexColors = true;
    }
    const mesh = new T.Mesh(g, material);
    mesh.name = parts[part] || "Last";
    mesh.userData.part = part;
    group.add(mesh);
    return mesh;
  }
  const half = d.length / 2;
  const width = (x) => {
    const t = x / half;
    const w =
      0.81 +
      0.19 * exp(-((t + 0.46) ** 2) / 0.166) -
      0.113 * exp(-((t - 0.31) ** 2) / 0.073);
    return (
      (d.width / 2) *
      w *
      sqrt(max(0, 1 - pow(abs(t), 4.2))) *
      (1 +
        (d.last === "Wide toe" ? 0.1 : d.last === "Narrow" ? -0.09 : 0) *
          max(0, -t * 1.45))
    );
  };
  const axis = (x) => 5 * sin((x / half) * 3);
  const rise = (x) =>
    (7 * max(0, -x / half - 0.55) ** 2) / 0.2025 + 2 * max(0, x / half) ** 4;
  const base = (x) => rise(x) + d.sole;
  const top = (x) =>
    base(x) +
    d.mid +
    d.heel * ((x / half + 1) / 2) ** 1.65 +
    d.arch * exp(-((x / half - 0.27) ** 2) / 0.068);
  const bed = (x) => top(x) + 5;
  const flip = d.style === "Flip-flop",
    closed = d.style === "Closed shoe";
  function layer(part, rows) {
    add(
      grid(200, rows.length - 1, (u, v, i, j) => {
        const [factor, height, shade = 1] = rows[j];
        const a = u * 2 * PI,
          b = -half * cos(a),
          x = b * factor,
          z = axis(x) + (a < PI ? 1 : -1) * width(b) * factor;
        const y = height(x);
        let ao = shade;
        if (part === 1 && !flip) {
          for (const [pos, w] of d.straps)
            ao *= 1 - 0.84 * exp(-(((x - pos) / (w * 0.78)) ** 2));
        }
        return [
          [x, y, z],
          part === 1 ? x / 48 : u * 17,
          part === 1 ? (z + y * 0.28) / 48 : y / 35,
          ao,
        ];
      }),
      part,
    );
  }
  const zero = () => 0;
  layer(3, [
    [0, () => 1],
    [0.982, (x) => rise(x) + 2],
    [1, (x) => rise(x) + 2.6],
    [1, (x) => base(x) - 0.6],
    [0.99, base],
    [0, () => 3],
  ]);
  // Individual tread blocks follow the curve of the toe.
  const count = Math.round(d.length / 8);
  for (let i = 0; i < count; i++) {
    const profiles = [
      [0, zero],
      [0.93, zero],
      [0.99, () => 0.35],
      [1, () => 2.65],
      [0, () => 2.65],
    ];
    add(
      grid(44, 4, (u, v, k, j) => {
        const [r, h] = profiles[j],
          a = u * PI * 2,
          s = (t) => Math.sign(t) * pow(abs(t), 0.25);
        const x =
            -half + ((i + 0.5 + 0.396 * s(cos(a)) * r) * d.length) / count,
          z = axis(x) + width(x) * 0.994 * s(sin(a)) * r;
        return [[x, rise(x) + h(), z], x / 30, z / 30];
      }),
      3,
    );
  }
  layer(2, [
    [0, () => 3],
    [0.987, base, 0.45],
    [0.995, (x) => base(x) + 0.6, 0.8],
    [0.995, (x) => top(x) - 0.6],
    [0.985, top, 0.6],
    [0, () => 3],
  ]);
  layer(1, [
    [0, () => 3],
    [0.98, top, 0.48],
    [0.991, (x) => top(x) + 0.7, 0.74],
    [0.991, (x) => bed(x) + 0.3],
    [0.981, (x) => bed(x) + 1.3],
    [0.959, (x) => bed(x) + 1.75],
    [0.92, (x) => bed(x) + 1.1, 0.84],
    [0.87, bed, 0.84],
    ...Array.from({ length: 34 }, (_, i) => [
      0.85 - (i * 0.85) / 33,
      (x) => bed(x) - 1.5 * (1 - exp(-i / 4)),
    ]),
  ]);
  if (!showLast && !closed && typeof document !== "undefined") {
    const stamp = document.createElement("canvas");
    stamp.width = 512;
    stamp.height = 256;
    const pen = stamp.getContext("2d");
    pen.textAlign = "center";
    pen.fillStyle = "#502911";
    pen.font = "italic bold 162px Arial";
    pen.fillText("SB", 256, 155);
    pen.font = "bold 42px Arial";
    pen.fillText("S H O E   B A B Y", 256, 216);
    const logo = new T.CanvasTexture(stamp);
    logo.colorSpace = T.SRGBColorSpace;
    const branding = new T.MeshBasicMaterial({
      map: logo,
      transparent: true,
      opacity: 0.56,
      depthWrite: false,
      side: T.DoubleSide,
    });
    add(
      grid(32, 12, (u, v) => {
        const x = half * 0.664 + (u - 0.5) * 39;
        return [[x, bed(x) - 0.48, axis(x) + (v - 0.5) * 19.5], u, 1 - v];
      }),
      1,
      branding,
    );
  }
  const thread = [],
    dark = plain("#271609");
  function pipe(points, r, part, mat, pool) {
    const geom = new T.TubeGeometry(
      new T.CatmullRomCurve3(points),
      max(4, points.length * 2),
      r,
      10,
      false,
    );
    if (pool) pool.push(geom);
    else add(geom, part, mat);
  }
  const samples = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
  function dot(p, r, part, mat) {
    const mesh = add(new T.SphereGeometry(r, 20, 14), part, mat);
    mesh.position.copy(p);
  }
  if (showLast || closed) {
    add(
      grid(180, 80, (u, v) => {
        const x = (u - 0.5) * d.length * 0.96,
          z = cos(v * PI) * width(x) * 0.945 + axis(x);
        const y =
          bed(x) -
          2 +
          pow(sin(PI * v), 0.82) *
            pow(sin(PI * u), 0.32) *
            (33 + 39 * exp(-(((u - 0.68) / 0.22) ** 2)));
        return [[x, y, z], x / 43, v * 3];
      }),
      showLast ? 6 : 0,
      showLast ? plain("#D1B194") : finishes[0],
    );
  }
  if (flip && !showLast) {
    const toe = V(-half * 0.68, bed(-half * 0.68) + 22, axis(-half * 0.68) - 9);
    pipe([toe.clone().add(V(0, -24, 0)), toe], 4, 0);
    for (const side of [-1, 1]) {
      const [x, w, h] = d.straps[0];
      const path = new T.CatmullRomCurve3([
        toe,
        V(-48, bed(-48) + h * 0.9, side * 23),
        V(x + 13, bed(x + 13) + h * 0.73, side * width(x + 13) * 0.87),
        V(x + 28, top(x + 28), axis(x + 28) + side * width(x + 28)),
      ]);
      add(
        grid(80, 32, (u, v) => {
          const p = path.getPoint(u),
            a = 2 * PI * v;
          p.y += w * 0.5 * sin(a);
          p.z += 2.6 * cos(a);
          return [p, u * 3, v * 0.7];
        }),
        0,
      );
    }
  }
  if (!flip && !showLast)
    for (const [x0, w, h] of d.straps) {
      const buckle = d.hardware !== "None",
        R = width(x0),
        length = (PI * (R + h)) / 2 + 14;
      // s follows the arch, t measures across the strap, offset follows its normal.
      function at(t, s, offset = 0) {
        const a = PI * s,
          x = x0 + t + sin(a) * (-3.5 + 2 * s) + 2 * (s - 0.5);
        const r = width(x) + 0.8;
        const z = axis(x) - cos(a) * (r + offset - 1.7 * pow(cos(a), 10));
        const y = top(x) - 1 + sin(a) * (h + 6 + offset + t * 0.13);
        return V(x, y, z);
      }
      function band(start, end, up, flap) {
        const edge = w / 2;
        const rows = [
          [-edge + 1, -2],
          [-edge + 0.2, -1.6],
          [-edge, -0.85],
          [-edge, 0.8],
          [-edge + 0.22, 1.56],
          [-edge + 1, 2],
          ...samples(22, (t) => [(2 * t - 1) * (edge - 1.1), 2]),
          [edge - 1, 2],
          [edge - 0.22, 1.56],
          [edge, 0.8],
          [edge, -0.85],
          [edge - 0.2, -1.6],
          [edge - 1, -2],
          [-edge + 1, -2],
        ];
        function point(t, s, o) {
          if (flap)
            s -= max(0, 1 - (end - s) * 15) * 0.03 * pow(abs(t) / edge, 5);
          return at(t, s, o + up * Math.min(1, s * 2.15));
        }
        add(
          grid(96, rows.length - 1, (u, v, i, j) => {
            const [t, o] = rows[j],
              s = start + (end - start) * u,
              p = point(t, s, o);
            const ao =
              o < 0
                ? 0.13
                : o < 1
                  ? 0.54
                  : !flap && buckle && s < end && s > 0.54
                    ? 0.48
                    : 0.96;
            return [[...p], t / 46, (s * length) / 46, ao];
          }),
          0,
        );
        for (const s of [start, end]) {
          add(
            grid(44, 2, (u, v) => {
              const t = (u - 0.5) * (w - 1);
              return [[...point(t, s, (v - 0.5) * 3.84)], u, v * 0.06, 0.52];
            }),
            0,
          );
        }
        if (d.stitch)
          for (const side of [-1, 1]) {
            const n = Math.round((length * (end - start)) / 3.5);
            for (let i = 0; i < n; i++)
              pipe(
                samples(3, (q) =>
                  point(
                    (edge - 2.35) * side,
                    start + ((end - start) * (i + 0.75 * q)) / n,
                    2,
                  ),
                ),
                0.32,
                5,
                null,
                thread,
              );
          }
      }
      if (!buckle) {
        band(0, 1, 0, false);
        continue;
      }
      band(0.525, 1, 0, false);
      band(0, 0.824, 4, true);
      // Solid rounded buckle frame with center bar and prong.
      const center = 0.652,
        rx = w / 2 + 3.5,
        ry = 13;
      const frame = (x, y, o = 8.4) => at(x, center + y / length, o);
      const ring = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= 10; j++) {
          const a = ((i + j / 10) * PI) / 2;
          ring.push(
            frame(
              (i === 0 || i === 3 ? 1 : -1) * (rx - 5) + 5 * cos(a),
              (i < 2 ? 1 : -1) * (ry - 5) + 5 * sin(a),
            ),
          );
        }
      ring.push(ring[0]);
      pipe(ring, 2.6, 4);
      pipe(
        samples(12, (t) => frame((t * 2 - 1) * rx, 0, 1.7)),
        1.8,
        4,
      );
      for (let j = -3; j <= 2; j++) {
        const s = center + (j * 8.7) / length;
        dot(at(0, s, 5.2), 1.73, 0, dark);
      }
      pipe(
        [frame(0, 0, 5), frame(0, 2, 8.2), frame(0, 12, 11), frame(0, 15, 9.6)],
        1.4,
        4,
      );
      for (const t of [-1, 1]) dot(at(t * (w / 2 - 6), 0.913, 1.15), 2.35, 4);
    }
  if (thread.length) add(mergeGeometries(thread), 5);
  return group;
}

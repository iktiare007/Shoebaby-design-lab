import { photoMesh } from "./photoMesh.js";
import { moldedPanel } from "./puMesh.js";
import { interpolate } from "./pu.js";
import {
  restoreDesign,
  buckleSize,
  buckleBands,
  crossed,
  eyeSize,
  library,
  centerline,
  halfWidth,
  heelAnchors,
  clamp,
} from "./workshop.js";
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
    bumpMap: f.type === 6 ? maps[4] || null : map,
    bumpScale: [0.42, 0.23, 0.36, 0.7, 0.24, 0.4, 0.11][f.type] ?? 0,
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
// Split triangles at the color boundary. Duplicating only the seam keeps
// the color edge sharp in GLB while preserving lighting and texture UVs.
function tintInsole(g, material, finish, length) {
  const plane = ((finish.split ?? 55) / 100 - 0.5) * length;
  const attrs = g.attributes;
  const values = Object.fromEntries(
    Object.entries(attrs).map(([k, a]) => [k, Array.from(a.array)]),
  );
  const pos = attrs.position;
  const indices = [];
  const heel = new T.Color(finish.accent ?? "#344969");
  const toe = new T.Color(finish.color);
  function paint(i, color) {
    const rgb = values.color;
    rgb[3 * i] *= color.r;
    rgb[3 * i + 1] *= color.g;
    rgb[3 * i + 2] *= color.b;
  }
  function cut(i, j, color) {
    const t = (plane - pos.getX(i)) / (pos.getX(j) - pos.getX(i));
    const k = values.position.length / 3;
    for (const [name, attr] of Object.entries(attrs)) {
      const n = attr.itemSize;
      for (let c = 0; c < n; c++)
        values[name].push(
          attr.array[i * n + c] * (1 - t) + attr.array[j * n + c] * t,
        );
    }
    paint(k, color);
    return k;
  }
  for (let i = 0; i < pos.count; i++)
    paint(i, pos.getX(i) < plane ? toe : heel);
  const index = g.index.array;
  for (let k = 0; k < index.length; k += 3) {
    const a = index[k],
      b = index[k + 1],
      c = index[k + 2];
    const left = pos.getX(a) < plane;
    if (pos.getX(b) < plane === left && pos.getX(c) < plane === left) {
      indices.push(a, b, c);
      continue;
    }
    const tri = [a, b, c];
    for (const front of [true, false]) {
      const polygon = [];
      for (let e = 0; e < 3; e++) {
        const i = tri[e],
          j = tri[(e + 1) % 3];
        const inside = pos.getX(i) < plane === front;
        if (inside) polygon.push(i);
        if (inside !== (pos.getX(j) < plane === front))
          polygon.push(cut(i, j, front ? toe : heel));
      }
      indices.push(polygon[0], polygon[1], polygon[2]);
      if (polygon.length === 4)
        indices.push(polygon[0], polygon[2], polygon[3]);
    }
  }
  for (const [name, attr] of Object.entries(attrs))
    g.setAttribute(
      name,
      new T.Float32BufferAttribute(values[name], attr.itemSize),
    );
  g.setIndex(indices);
  material.color.setScalar(material.map ? 1.18 : 1);
}

export function build(d, maps, showLast = false) {
  d = restoreDesign(d);
  const r = d.length / 270,
    byId = Object.fromEntries(library(d).map((p) => [p.id, p]));
  let key = null;
  const group = new T.Group();
  const finishes = d.finishes.map((f) => surface(f, maps));
  function add(g, part, material = finishes[part]) {
    const id = key ?? [null, "footbed", "midsole", "outsole"][part];
    const piece = byId[id];
    if (piece && material === finishes[part] && part === piece.slot)
      material = surface(piece, maps);
    if (g.hasAttribute("color")) {
      material = material.clone();
      material.vertexColors = true;
    }
    if (
      byId.footbed.twoTone &&
      ["footbed", "sock", "insock"].includes(id) &&
      !material.transparent
    )
      tintInsole(g, material, byId.footbed, d.length);
    const size = piece?.textureSize ?? 100;
    if (
      size !== 100 &&
      !piece.panel &&
      !material.transparent &&
      (material.map || material.bumpMap)
    ) {
      const uv = g.attributes.uv;
      for (let i = 0; i < uv.array.length; i++) uv.array[i] *= 100 / size;
    }
    const mesh = new T.Mesh(g, material);
    mesh.name = piece?.name || parts[part] || "Last";
    mesh.userData.component = id;
    mesh.userData.part = part;
    group.add(mesh);
    return mesh;
  }
  const cross = crossed(d);
  const half = d.length / 2;
  const width = (x) => halfWidth(d, x);
  const axis = (x) => centerline(d, x);
  const rise = (x) =>
    (d.spring * max(0, -x / half - 0.55) ** 2) / 0.2025 +
    2 * max(0, x / half) ** 4;
  const base = (x) => rise(x) + d.sole;
  const top = (x) =>
    base(x) +
    d.mid +
    d.heel * ((x / half + 1) / 2) ** d.pitch +
    d.arch * exp(-((x / half - 0.27) ** 2) / 0.068);
  const bed = (x) => top(x) + byId.footbed.thickness;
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
        if (part === 1 && d.pu && !closed && !showLast) {
          const station = x / d.length + 0.5;
          const t =
            Math.acos(clamp((axis(x) - z) / Math.max(1, width(x)), -1, 1)) / PI;
          for (const p of d.pu.panels) {
            const distance = Math.max(
              interpolate(p.front, t) - station,
              station - interpolate(p.back, t),
            );
            ao *= 0.26 + 0.74 * clamp((distance + 0.043) / 0.15, 0, 1);
          }
        } else if (part === 1 && !flip && !closed && !showLast) {
          const across = clamp((z - axis(x)) / max(1, width(x)), -1, 1);
          d.straps.forEach(([pos, w], i) => {
            const center = cross
              ? pos + ((d.straps[1 - i][0] - pos) * (1 + across)) / 2
              : pos;
            ao *= 1 - 0.84 * exp(-(((x - center) / (w * 0.78)) ** 2));
          });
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
  const count = d.grip ? Math.round(d.length / 8) : 0;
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
  if (d.heel > 0) {
    for (const id of ["heel", "lift", "topPiece"]) {
      if (!byId[id]) continue;
      key = id;
      add(
        grid(80, 8, (u, v) => {
          const a = 2 * PI * u;
          const x = half * (0.72 + 0.28 * cos(a));
          const side = Math.sign(sin(a));
          const z =
            axis(x) +
            width(x) * 0.998 * side * Math.min(1, Math.abs(sin(a)) * 5);
          const lift = byId.lift
            ? Math.min(0.28, byId.lift.thickness / d.heel)
            : 0;
          const tip = byId.topPiece
            ? Math.min(0.24, byId.topPiece.thickness / d.heel)
            : 0;
          const [start, stop] =
            id === "heel"
              ? [0, 1 - lift - tip]
              : id === "lift"
                ? [1 - tip - lift, 1 - tip]
                : [1 - tip, 1];
          const y =
            top(x) -
            d.heel *
              ((x / half + 1) / 2) ** d.pitch *
              (start + v * (stop - start));
          return [[x, y, z], u * 4, v];
        }),
        byId[id].slot,
      );
    }
    key = null;
  }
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
  if (
    !byId.sock &&
    !byId.insock &&
    !showLast &&
    !closed &&
    typeof document !== "undefined"
  ) {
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
        const x = half * 0.664 + (u - 0.5) * 39 * r;
        return [
          [x, bed(x) - 0.48, axis(x) + (v - 0.5) * 19.5 * r],
          u,
          d.mirror ? v : 1 - v,
        ];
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
  // Split the closed shell along the throat. The two quarters leave a collar opening.
  const shell = (u, v, offset = 0) => {
    const x = (u - 0.5) * d.length * 0.996,
      z = axis(x) + Math.cos(v * PI) * (width(x) * 0.99 + offset);
    const ball = d.girth * 0.135;
    const y =
      bed(x) -
      3 * r +
      Math.pow(Math.max(0, sin(v * PI)), 0.82) *
        Math.pow(Math.max(0, sin(u * PI)), 0.26) *
        (ball +
          (d.instep - ball) * Math.exp(-(((u - 0.67) / 0.24) ** 2)) +
          offset);
    return V(x, y, z);
  };
  const edge = (u) =>
    0.365 -
    0.16 * clamp((u - 0.57) / 0.12, 0, 1) +
    0.285 * clamp((u - 0.89) / 0.11, 0, 1);
  if (showLast)
    add(
      grid(144, 56, (u, v) => [shell(u, v), u * 5, v * 3]),
      6,
      plain("#D1B194"),
    );
  if (closed && !showLast) {
    function panel(id, a, b, lo, hi, offset) {
      if (!byId[id]) return;
      key = id;
      add(
        grid(50, 26, (s, t) => {
          const u = a + (b - a) * s,
            v = lo(u) + (hi(u) - lo(u)) * t;
          return [
            shell(u, v, offset),
            u * 5,
            v * 3,
            0.6 + 0.4 * Math.sin(PI * v),
          ];
        }),
        byId[id].slot,
      );
      if (byId[id].stitch) {
        for (let j = 0; j < 24; j++)
          pipe(
            samples(3, (q) => {
              const u = a + ((b - a) * (j + 0.72 * q)) / 24;
              return shell(u, hi(u) - 0.012, offset + 0.35);
            }),
            0.3 * r,
            5,
            null,
            thread,
          );
      }
    }
    const both = (id, a, b, offset) => {
      panel(id, a, b, () => 0, edge, offset);
      panel(
        id,
        a,
        b,
        (u) => 1 - edge(u),
        () => 1,
        offset,
      );
    };
    panel(
      "vamp",
      0,
      0.454,
      () => 0,
      () => 1,
      2 * r,
    );
    panel(
      "vampLining",
      0,
      0.453,
      () => 0,
      () => 1,
      -1 * r,
    );
    panel(
      "puff",
      0.01,
      0.22,
      () => 0.03,
      () => 0.97,
      -2 * r,
    );
    both("quarter", 0.445, 1, 1 * r);
    both("quarterLining", 0.444, 1, -0.7 * r);
    both("counter", 0.85, 1, 2.6 * r);
    both("stiffener", 0.85, 1, -2 * r);
    panel(
      "tongue",
      0.37,
      0.69,
      () => 0.31,
      () => 0.69,
      1.6 * r,
    );
    panel(
      "saddle",
      0.352,
      0.433,
      () => 0,
      () => 1,
      4 * r,
    );
    for (const side of [0, 1]) {
      const v = (u, dt = 0) => (side ? 1 - edge(u) + dt : edge(u) - dt);
      panel(
        "facer",
        0.441,
        0.623,
        (u) => v(u, side ? 0 : 0.082),
        (u) => v(u, side ? 0.082 : 0),
        3 * r,
      );
      if (byId.collar) {
        key = "collar";
        pipe(
          samples(42, (t) => shell(0.6 + 0.39 * t, v(0.6 + 0.39 * t), 1 * r)),
          3.4 * r,
          1,
        );
      }
      if (d.laces !== false) {
        key = null;
        for (let i = 0; i < 4; i++) {
          const u = 0.466 + 0.043 * i;
          const eye = shell(u, v(u, 0.039), 5 * r);
          const hole = add(
            new T.TorusGeometry(
              (eyeSize(d) * 2.8) / 7.6,
              eyeSize(d) / 7.6,
              8,
              22,
              d.hooks ? PI * 1.55 : 2 * PI,
            ),
            4,
          );
          hole.position.copy(eye);
          hole.rotation.x = side ? 1.14 : -1.14;
          if (i < 3)
            pipe(
              samples(18, (t) =>
                shell(
                  u + 0.043 * t,
                  v(u, 0.039) * (1 - t) + (1 - v(u + 0.043, 0.039)) * t,
                  (5 + side * 1.5 + 3 * sin(PI * t)) * r,
                ),
              ),
              1.35 * r,
              5,
            );
        }
      }
    }
  }
  if (!showLast) {
    for (const [id, f, y] of [
      ["sock", 0.93, 0.7],
      ["insock", 0.91, 1.2],
      ["filling", 0.87, -7],
      ["shank", 0.3, -8],
    ]) {
      if (!byId[id]) continue;
      key = id;
      add(
        grid(60, 24, (u, v) => {
          const x =
            (u - 0.5) * d.length * f + (id === "shank" ? half * 0.26 : 0);
          return [
            [x, bed(x) + y * r, axis(x) + (2 * v - 1) * width(x) * f],
            u * 4,
            v * 2,
          ];
        }),
        byId[id].slot,
      );
    }
    if (byId.welt) {
      key = "welt";
      pipe(
        samples(128, (t) => {
          const x = half * cos(t * PI * 2);
          return V(x, top(x), axis(x) + (t > 0.5 ? -1 : 1) * width(x));
        }),
        1.75 * r,
        0,
      );
    }
    if (byId.heelBand) {
      key = "heelBand";
      // Curve a padded return from the instep around the back of the heel.
      const ends = heelAnchors(d);
      const band = byId.heelBand;
      const depth = band.thickness * 0.5 + 1.2 * r;
      const bandPoint = (u, v, offset = 0) => {
        const a = PI * u,
          side = cos(a),
          rear = sin(a);
        const start = ends[u < 0.5 ? 0 : 1];
        const x = start + (d.length * 0.479 - start + offset) * rear;
        const z =
          axis(x) -
          side *
            (width(start) * (1 - rear) +
              d.width * 0.41 * rear +
              offset +
              2 * r);
        const y = bed(x) + r * (28 + 13 * rear) + (v - 0.5) * band.width;
        return V(x, y, z);
      };
      const flat = (t) => Math.sign(t) * pow(abs(t), 0.38);
      const ring = (u, v, scale = 1) =>
        bandPoint(
          u,
          0.5 + 0.5 * scale * flat(sin(v * 2 * PI)),
          depth * scale * flat(cos(v * 2 * PI)),
        );
      add(
        grid(96, 28, (u, v) => [ring(u, v), u * 4, v]),
        0,
      );
      for (const end of [0, 1]) {
        add(
          grid(3, 28, (u, v) => [ring(end, v, u), u, v]),
          0,
        );
      }
      if (byId.heelBand.stitch)
        for (const edge of [0.1, 0.9])
          for (let i = 0; i < 54; i++) {
            pipe(
              samples(3, (t) => bandPoint((i + 0.7 * t) / 54, edge, depth)),
              0.32 * r,
              5,
              null,
              thread,
            );
          }
    }
    if (byId.ankle) {
      key = "ankle";
      const x = half * 0.58;
      add(
        grid(80, 6, (u, v) => [
          [
            x + cos(2 * PI * u) * d.width * 0.36,
            bed(x) + r * (48 + 17 * v),
            axis(x) + sin(2 * PI * u) * d.width * 0.435,
          ],
          u * 4,
          v,
        ]),
        0,
      );
      for (const side of [-1, 1])
        add(
          grid(8, 18, (u, v) => {
            const xx = x + (u - 0.5) * 14 * r;
            return [
              [
                xx,
                top(xx) + v * 56 * r,
                axis(xx) + side * (width(xx) * (1 - v) + v * d.width * 0.435),
              ],
              u,
              v,
            ];
          }),
          0,
        );
    }
  }
  key = null;
  if (d.pu && !showLast) {
    d.pu.panels.forEach((p, index) => {
      key = "pu" + index;
      moldedPanel({ d, p, index, maps, grid, add, top, width, axis, bed });
    });
    key = null;
  }
  if (!d.pu && flip && !showLast) {
    key = "post";
    const toe = V(
      -half * 0.68,
      bed(-half * 0.68) + 22 * r,
      axis(-half * 0.68) - 9 * r,
    );
    pipe([toe.clone().add(V(0, -24 * r, 0)), toe], 4 * r, 0);
    key = "strap0";
    for (const side of [-1, 1]) {
      const [x, w, h] = d.straps[0];
      const path = new T.CatmullRomCurve3([
        toe,
        V(-48 * r, bed(-48 * r) + h * 0.9, side * 23 * r),
        V(
          x + 13 * r,
          bed(x + 13 * r) + h * 0.73,
          side * width(x + 13 * r) * 0.87,
        ),
        V(
          x + 28 * r,
          top(x + 28 * r),
          axis(x + 28 * r) + side * width(x + 28 * r),
        ),
      ]);
      add(
        grid(80, 32, (u, v) => {
          const p = path.getPoint(u),
            a = 2 * PI * v;
          p.y += w * 0.5 * sin(a);
          p.z += byId.strap0.thickness * 0.65 * cos(a);
          return [p, u * 3, v * 0.7];
        }),
        0,
      );
    }
  }
  if (!d.pu && !closed && !flip && !showLast)
    for (const [i, [x0, w, h]] of d.straps.entries()) {
      key = "strap" + i;
      const spec = byId[key];
      const buckle = d.hardware !== "None",
        R = width(x0),
        length = cross ? spec.length : (PI * (R + h)) / 2 + 14;
      const other = cross && byId["strap" + (1 - i)];
      const hardware = buckleSize(d, i);
      const { center, join, tip } = buckleBands(d);
      // s follows the arch, t measures across the strap, offset follows its normal.
      function at(t, s, offset = 0) {
        if (spec.template === "Tapered") t *= 1 - 0.44 * s;
        if (spec.template === "Rounded") t *= 1 - 0.18 * Math.pow(2 * s - 1, 6);
        const a = PI * s;
        if (cross) {
          const [x1, , h1] = d.straps[1 - i];
          const blend = (1 - cos(a)) / 2;
          const x = x0 + (x1 - x0) * blend + t;
          const station = x0 === x1 ? blend : clamp((x - x0) / (x1 - x0), 0, 1);
          const lift =
            i === d.crossTop
              ? ((spec.thickness + other.thickness) / 2 + 1) *
                min(1, 2 * sin(a) ** 2)
              : 0;
          const z =
            axis(x) -
            cos(a) * (width(x) + 0.8 + offset + lift - 1.7 * pow(cos(a), 10));
          const y =
            top(x) -
            1 +
            sin(a) * (h + (h1 - h) * station + 6 * r + offset + lift);
          return V(x, y, z);
        }
        const x = x0 + t + sin(a) * (-3.5 + 2 * s) + 2 * (s - 0.5);
        const radius = width(x) + 0.8;
        const z = axis(x) - cos(a) * (radius + offset - 1.7 * pow(cos(a), 10));
        const y = top(x) - 1 + sin(a) * (h + 6 * r + offset + t * 0.13);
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
          const edgeGauge = Math.max(
            0.4,
            spec.thickness - spec.skive * Math.pow(Math.abs(t) / edge, 6),
          );
          return at(t, s, (o * edgeGauge) / 4 + up * Math.min(1, s * 2.15));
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
                  : !flap && buckle && s < end && s > join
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
        if (spec.edge === "Bound")
          for (const side of [-1, 1])
            pipe(
              samples(48, (t) =>
                point(edge * side, start + (end - start) * t, 0),
              ),
              spec.thickness * 0.55,
              5,
            );
        if (spec.stitch)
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
      if (byId["lining" + i]) {
        key = "lining" + i;
        add(
          grid(64, 12, (s, t) => [
            at((t - 0.5) * w, s, -spec.thickness / 2 - 0.4),
            s * 3,
            t,
          ]),
          1,
        );
        key = "strap" + i;
      }
      if (!buckle) {
        band(0, 1, 0, false);
        continue;
      }
      band(join, 1, 0, false);
      band(0, tip, spec.thickness, true);
      key = null;
      // Solid rounded buckle frame with center bar and prong.
      const rx = hardware.span / 2,
        ry = hardware.depth / 2;
      const corner = min(5 * r, rx * 0.7, ry * 0.7);
      const face = 1.5 * spec.thickness;
      const frame = (x, y, o = face + 2.4 * r) => at(x, center + y / length, o);
      const ring = [];
      for (let i = 0; i < 4; i++)
        for (let j = 0; j <= 10; j++) {
          const a = ((i + j / 10) * PI) / 2;
          ring.push(
            frame(
              (i === 0 || i === 3 ? 1 : -1) * (rx - corner) + corner * cos(a),
              (i < 2 ? 1 : -1) * (ry - corner) + corner * sin(a),
            ),
          );
        }
      ring.push(ring[0]);
      pipe(ring, 2.6 * r, 4);
      pipe(
        samples(12, (t) => frame((t * 2 - 1) * rx, 0, spec.thickness / 2)),
        1.8 * r,
        4,
      );
      for (let j = -3; j <= 2; j++) {
        const s = center + (j * 8.7 * r) / length;
        dot(at(0, s, face - 0.8 * r), 1.73 * r, 0, dark);
      }
      pipe(
        [
          frame(0, 0, face - r),
          frame(0, ry * 0.15, face + 2.2 * r),
          frame(0, ry * 0.92, face + 5 * r),
          frame(0, ry + 2 * r, face + 3.6 * r),
        ],
        1.4 * r,
        4,
      );
      for (const t of [-1, 1])
        dot(
          at(
            t * max(w * 0.2, w / 2 - 6 * r),
            cross ? 0.955 : 0.913,
            spec.thickness / 2 - 0.6 * r,
          ),
          hardware.rivet / 2,
          4,
        );
    }
  key = null;
  if (thread.length) add(mergeGeometries(thread), 5);
  // Resize separate pieces about their local center. Keep left/right counterparts paired.
  for (const m of group.children) {
    const p = byId[m.userData.component];
    if (!p || p.panel || p.id.startsWith("strap")) continue;
    const sx = p.length / p.baseLength,
      sw = p.width / p.baseWidth;
    if (sx === 1 && sw === 1) continue;
    const g = m.geometry;
    g.computeBoundingBox();
    const c = g.boundingBox.getCenter(V());
    g.translate(-c.x, -c.y, -c.z);
    const upright = [
      "quarter",
      "counter",
      "quarterLining",
      "stiffener",
      "ankle",
      "post",
    ].includes(p.id);
    g.scale(sx, upright ? sw : 1, upright ? 1 : sw);
    g.translate(c.x, c.y, c.z);
  }
  if (!showLast)
    for (const p of d.photos)
      if (p.visible) group.add(photoMesh(p, group, bed, rise, half));
  if (d.mirror) group.scale.z = -1;
  return group;
}

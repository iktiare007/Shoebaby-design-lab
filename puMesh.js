import * as T from "three";
import { mergeGeometries } from "three/addons/utils/BufferGeometryUtils.js";
import { studSize } from "./workshop.js";
import { profile, puArc } from "./pu.js";

const { sin, cos, PI, pow, min, max, abs, exp } = Math;
const vec = (...a) => new T.Vector3(...a);
const sample = (n, fn) => Array.from({ length: n + 1 }, (_, i) => fn(i / n));
const material = (color, roughness, metalness = 0) =>
  new T.MeshStandardMaterial({
    color,
    roughness,
    metalness,
    side: T.DoubleSide,
  });
const clamp = (t) => min(1, max(0, t));
function tube(points, r, segments = points.length) {
  return new T.TubeGeometry(
    new T.CatmullRomCurve3(points),
    segments,
    r,
    7,
    false,
  );
}
// Each strip has two skins, a rounded return, separate piping and raised thread.
// u runs across the arch. v follows the foot from the front edge to the back.
export function moldedPanel({
  d,
  p,
  index,
  maps,
  grid,
  add,
  top,
  width,
  axis,
  bed,
}) {
  const r = d.length / 270,
    arc = puArc(d, p),
    quilt = p.finish === "Quilted";
  const closed = d.style === "Closed shoe";
  const leather = maps[0] || null;
  const rough = { Grained: 0.49, Satin: 0.32, Patent: 0.14, Quilted: 0.39 }[
    p.finish
  ];
  const skin = new T.MeshPhysicalMaterial({
    color: new T.Color(p.color).multiplyScalar(
      leather && p.finish === "Grained" ? 1.15 : 1,
    ),
    map: p.finish === "Grained" ? leather : null,
    bumpMap: leather,
    bumpScale: { Grained: 0.47, Patent: 0.03, Satin: 0.1, Quilted: 0.23 }[
      p.finish
    ],
    roughness: rough,
    clearcoat: p.finish === "Patent" ? 0.85 : 0.13,
    clearcoatRoughness: rough * 0.78,
    side: T.DoubleSide,
  });
  const lining = material(new T.Color(p.color).multiplyScalar(0.42), 0.76);
  const seam = material(p.thread, 0.72);
  const rim = material(new T.Color(p.color).multiplyScalar(0.62), 0.38);
  const rows = d.pu.panels;
  function at(u, v, delta = 0, inner = false) {
    const a = PI * u,
      sa = sin(a),
      ca = cos(a);
    const front = profile(p, "front", u),
      rear = profile(p, "back", u);
    const station = front + (rear - front) * v,
      x = (station - 0.5) * d.length;
    const distance = min(v, 1 - v) * (rear - front) * d.length;
    const fillet = clamp(distance / (3 * r));
    const fade = clamp(sa * 3.5);
    const fit =
      (d.girth * 0.135 +
        (d.instep - d.girth * 0.135) * exp(-(((station - 0.67) / 0.24) ** 2))) *
      pow(sin(station * PI), 0.26);
    // Lift an overlapping panel over the lower panel gradually at a crossing.
    let under = 0,
      shade = 1;
    rows.forEach((other, j) => {
      if (j === index) return;
      const span = min(
        station - profile(other, "front", u),
        profile(other, "back", u) - station,
      );
      if (j < index)
        under = max(under, clamp((span + 0.09) / 0.08) * (other.pad + 4));
      else shade *= 1 - 0.55 * clamp((span + 0.045) / 0.05);
    });
    const y0 = closed ? bed(x) - 2 * r : top(x) - 0.7 * r;
    const radius = width(x) + 0.45 * r;
    const grain = arc * u;
    const pitch = (28 * r * (p.textureSize ?? 100)) / 100;
    const diamonds = abs(
      sin(((grain + x) * PI) / pitch) * sin(((grain - x) * PI) / pitch),
    );
    const puff = quilt ? pow(diamonds, 0.48) : 1;
    const pad = p.pad * puff * (1 - (1 - fillet) ** 2) * fade;
    const depth = inner ? -0.95 : 1.35 + pad - 0.72 * (1 - fillet) ** 2;
    const offset =
      r *
      (depth +
        under * fade +
        (closed ? 5.2 : 0) * fade +
        delta -
        1.7 * (1 - fade));
    const z = axis(x) - ca * (radius + offset);
    const y =
      y0 + pow(max(0, sa), 0.82) * (fit + (closed ? 1 : 8) * r + offset);
    if (!inner) {
      if (quilt) shade *= 0.53 + 0.47 * clamp(diamonds * 6);
      shade *= 0.82 + 0.18 * fillet;
      if (p.stitch)
        shade *= 1 - 0.24 * exp(-(((distance / r - 2.8) / 0.7) ** 2));
    }
    const repeat = (35 * (p.textureSize ?? 100)) / 100;
    return [vec(x, y, z), grain / repeat, x / repeat, shade];
  }
  const point = (u, v, delta) => at(u, v, delta)[0];
  const n = quilt ? 176 : 80,
    m = quilt ? 108 : 36;
  const outside = grid(n, m, (u, v) => at(u, v));
  add(outside, 0, skin);
  if (p.art && typeof document !== "undefined") {
    const canvas = document.createElement("canvas");
    canvas.width = canvas.height = 512;
    const map = new T.CanvasTexture(canvas);
    map.colorSpace = T.SRGBColorSpace;
    const print = new T.MeshStandardMaterial({
      map,
      transparent: true,
      roughness: 0.43,
      depthWrite: false,
      side: T.DoubleSide,
    });
    const g = outside.clone(),
      pos = g.attributes.position,
      normal = g.attributes.normal;
    const u = p.art.across,
      center =
        profile(p, "front", u) * (1 - p.art.along) +
        profile(p, "back", u) * p.art.along;
    const theta = (p.art.angle * PI) / 180;
    for (let i = 0; i < pos.count; i++) {
      const dx = pos.getX(i) - (center - 0.5) * d.length;
      const dy = (i % (n + 1)) / n - u;
      const vertical = dy * arc * (d.mirror ? -1 : 1);
      const size = d.length * p.art.scale;
      g.attributes.uv.setXY(
        i,
        0.5 + (dx * cos(theta) + vertical * sin(theta)) / size,
        0.5 + (dx * sin(theta) - vertical * cos(theta)) / size,
      );
      pos.setXYZ(
        i,
        pos.getX(i) + normal.getX(i) * 0.14 * r,
        pos.getY(i) + normal.getY(i) * 0.14 * r,
        pos.getZ(i) + normal.getZ(i) * 0.14 * r,
      );
    }
    const logo = add(g, 0, print);
    logo.name = "Panel " + (index + 1) + " artwork";
    const img = new Image();
    img.src = p.art.src;
    logo.userData.artwork = true;
    logo.artReady = img.decode().then(() => {
      canvas.getContext("2d").drawImage(img, 0, 0);
      map.needsUpdate = true;
    });
  }
  add(
    grid(64, 24, (u, v) => at(u, v, 0, true)),
    0,
    lining,
  );
  const thread = [],
    cord = [],
    studs = [];
  for (const side of [0, 1]) {
    add(
      grid(n, 6, (u, t) => {
        const [a] = at(u, side, 0, true),
          [b] = at(u, side);
        const v =
          side +
          ((side ? 1 : -1) * sin(t * PI) * 0.65 * r) /
            ((profile(p, "back", u) - profile(p, "front", u)) * d.length);
        const q = point(u, v, 0);
        q.y = a.y + (b.y - a.y) * t;
        q.z = a.z + (b.z - a.z) * t;
        return [q, u * 4, t * 0.08];
      }),
      0,
      rim,
    );
    add(
      grid(44, 1, (v, t) => at(side, v, 0, !t)),
      0,
      lining,
    );
    function edge(u, inset, z) {
      const f = min(
        0.39,
        (inset * r) /
          ((profile(p, "back", u) - profile(p, "front", u)) * d.length),
      );
      return point(u, side === 0 ? f : 1 - f, z);
    }
    if (p.piping)
      cord.push(
        tube(
          sample(96, (u) => edge(u, 0.5, 0.16)),
          0.88 * r,
        ),
      );
    if (p.stitch) {
      const count = Math.round(arc / (3.7 * r));
      for (let i = 0; i < count; i++)
        thread.push(
          tube(
            sample(4, (t) => edge((i + 0.12 + 0.74 * t) / count, 2.8, 0.18)),
            0.34 * r,
            5,
          ),
        );
    }
    if (p.studs) {
      for (const u of [0.076, 0.924]) {
        const pos = edge(u, 6, 0.3);
        const stud = new T.SphereGeometry(studSize(d, p) / 2, 18, 12);
        stud.translate(...pos);
        studs.push(stud);
      }
    }
  }
  if (cord.length) add(mergeGeometries(cord), 0, rim);
  if (thread.length) add(mergeGeometries(thread), 5, seam);
  if (studs.length)
    add(mergeGeometries(studs), 4, material("#DFAB63", 0.23, 0.93));
}

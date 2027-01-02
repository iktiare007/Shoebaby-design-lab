import * as T from "three";
import { TessellateModifier } from "three/addons/modifiers/TessellateModifier.js";
import { boxOf, flatLoops } from "./photos.js";

const pictures = new WeakMap();
function texture(asset, color) {
  let pic = pictures.get(asset);
  if (!pic) {
    const img = new Image();
    img.src = asset.src;
    pic = img.decode().then(() => img);
    pictures.set(asset, pic);
  }
  const canvas = document.createElement("canvas");
  canvas.width = asset.pixels + 32;
  canvas.height = Math.round(asset.pixels / asset.ratio);
  const map = new T.CanvasTexture(canvas);
  map.colorSpace = T.SRGBColorSpace;
  map.anisotropy = 4;
  const ready = pic.then((img) => {
    const ctx = canvas.getContext("2d");
    ctx.fillStyle = color;
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.clearRect(0, 0, img.width, img.height);
    ctx.drawImage(img, 0, 0);
    map.needsUpdate = true;
  });
  return { map, ready };
}
// Build one solid from the same flat outlines used for the pattern sheets.
export function photoMesh(p, group, bed, rise, half) {
  const [outer, ...holes] = flatLoops(p).map((loop) =>
    loop.map(([x, y]) => new T.Vector2(x - p.width / 2, p.height / 2 - y)),
  );
  const shape = new T.Shape(outer);
  shape.holes = holes.map((h) => new T.Path(h));
  let geo = new T.ExtrudeGeometry(shape, {
    depth: p.depth,
    bevelEnabled: false,
  });
  const box = boxOf(p.loops[0]),
    uv = geo.attributes.uv,
    points = geo.attributes.position;
  const faceCount = geo.groups[0].count;
  const material = new T.MeshStandardMaterial({
    color: p.color,
    roughness: 0.56,
    side: T.DoubleSide,
    alphaTest: 0.35,
  });
  const mesh = new T.Mesh(geo, material);
  if (typeof document !== "undefined") {
    const { map, ready } = texture(p.asset, p.color);
    mesh.artReady = ready;
    material.color.set(0xffffff);
    material.map = map;
  }
  const imageWidth = p.asset.pixels || 768;
  for (let i = 0; i < points.count; i++) {
    const u = box.x + (points.getX(i) / p.width + 0.5) * box.w;
    const v = box.y + (0.5 - points.getY(i) / p.height) * box.h;
    if (i < faceCount) uv.setXY(i, (u * imageWidth) / (imageWidth + 32), 1 - v);
    else uv.setXY(i, (imageWidth + 16) / (imageWidth + 32), 0.5);
  }
  geo.clearGroups();
  const sole = p.mount === "Sole",
    insole = p.mount === "Insole";
  if (p.bend || sole || insole) {
    const next = new TessellateModifier(
      Math.max(4, Math.max(p.width, p.height) / 25),
      10,
    ).modify(geo);
    geo.dispose();
    mesh.geometry = geo = next;
  }
  const angle = (p.angle * Math.PI) / 180,
    c = Math.cos(angle),
    s = Math.sin(angle);
  const span = Math.abs(c) * p.height + Math.abs(s) * p.width;
  const rad = p.bend ? span / ((p.bend * Math.PI) / 180) : 0;
  const pos = geo.attributes.position;
  for (let i = 0; i < pos.count; i++) {
    const u = pos.getX(i),
      v = pos.getY(i);
    const x = u * c + v * s,
      y = v * c - u * s,
      z = pos.getZ(i);
    const along = Math.min(half, Math.max(-half, x + p.x));
    const base = sole ? -rise(along) : insole ? bed(along) : 0;
    pos.setXYZ(
      i,
      x,
      rad ? (rad + z) * Math.sin(y / rad) : y,
      base + (rad ? (rad + z) * Math.cos(y / rad) - rad : z),
    );
  }
  geo.computeVertexNormals();
  const normal = new T.Vector3(0, sole ? -1 : 1, 0);
  mesh.position.set(p.x, 0, p.z);
  if (p.mount === "Surface" && p.anchor) {
    normal.fromArray(p.anchor.normal);
    mesh.position.add(new T.Vector3().fromArray(p.anchor.point));
  } else if (!sole && !insole) {
    const ray = new T.Raycaster(
      new T.Vector3(p.x, 500, p.z),
      new T.Vector3(0, -1, 0),
    );
    const base = group.children.filter(
      (m) => !m.userData.photo && !m.material.transparent,
    );
    const height = (x, z) => {
      ray.ray.origin.set(p.x + x, 500, p.z + z);
      return ray.intersectObjects(base, false)[0]?.point.y;
    };
    const center = height(0, 0) ?? bed(Math.max(-half, Math.min(half, p.x)));
    mesh.position.y = center;
    // Average the local slope on a small patch, ignoring gaps between straps.
    if (!p.bend) {
      const step = Math.min(10, Math.min(p.width, p.height) * 0.35);
      function slope(a, b) {
        const low = height(-a, -b),
          high = height(a, b);
        if (
          low == null ||
          high == null ||
          Math.abs(low - center) > step ||
          Math.abs(high - center) > step
        )
          return 0;
        mesh.position.y = Math.max(mesh.position.y, (low + high) / 2);
        return (low - high) / (step * 2);
      }
      normal.set(slope(step, 0), 1, slope(0, step)).normalize();
    }
  }
  const right = new T.Vector3(1, 0, 0);
  if (Math.abs(normal.x) > 0.96) right.set(0, 0, normal.x > 0 ? -1 : 1);
  right.projectOnPlane(normal).normalize();
  mesh.quaternion.setFromRotationMatrix(
    new T.Matrix4().makeBasis(
      right,
      new T.Vector3().crossVectors(normal, right),
      normal,
    ),
  );
  mesh.position.addScaledVector(normal, p.lift + 0.12);
  mesh.userData.component = p.id;
  mesh.userData.photo = true;
  mesh.name = p.type;
  return mesh;
}

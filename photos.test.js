import test from "node:test";
import assert from "node:assert/strict";
import {
  newPhoto,
  photoTypes,
  traceMask,
  frame,
  validShape,
} from "./photos.js";
import { preset, grade, restoreDesign } from "./workshop.js";
import { pieces, dxf, bill } from "./patterns.js";
import { build } from "./model.js";
import { Box3, Vector3 } from "three";

function buckle(alpha) {
  const data = new Uint8ClampedArray(100 * 80 * 4);
  for (let y = 0; y < 80; y++)
    for (let x = 0; x < 100; x++) {
      const border = x >= 10 && x < 90 && y >= 10 && y < 70;
      const hole = x >= 20 && x < 80 && y >= 20 && y < 60;
      data.set(
        border && !hole ? [140, 80, 40, 255] : [255, 255, 255, alpha],
        (y * 100 + x) * 4,
      );
    }
  return traceMask(data, 100, 80);
}
const asset = { ratio: 1.25, trace: buckle(0) };
test("Trace preserves buckle openings on transparent and plain backgrounds", () => {
  for (const alpha of [0, 255]) {
    const loops = buckle(alpha);
    assert.equal(loops.length, 2);
    assert.ok(validShape(loops));
    assert.deepEqual(
      loops.map((loop) => loop.length),
      [4, 4],
    );
  }
  assert.deepEqual(traceMask(new Uint8Array(400), 10, 10), [frame]);
});
test("An invalid outline cannot cross itself or clip an inner opening", () => {
  assert.ok(
    !validShape([
      [
        [0, 0],
        [1, 1],
        [1, 0],
        [0.1, 1],
      ],
    ]),
  );
  assert.ok(
    !validShape([
      [
        [0, 0],
        [1, 0],
        [1, 1],
      ],
      asset.trace[1],
    ]),
  );
});
test("Imported pieces are independent of each other and default to fixed size across grading", () => {
  const d = preset("Toddler PU");
  const p = newPhoto(asset, "Baby shoe buckle", d, "photo-a");
  d.photos = [
    { ...p, width: 24, height: 19, price: 0.21 },
    { ...p, id: "photo-b", scale: true },
  ];
  const g = grade(d, 1);
  assert.deepEqual(g.photos[0], d.photos[0]);
  assert.ok(g.photos[1].width > d.photos[1].width);
  assert.deepEqual(
    restoreDesign(JSON.parse(JSON.stringify(g))).photos,
    g.photos,
  );
  assert.equal(restoreDesign({}).photos.length, 0);
  const cuts = pieces(d).filter((p) => p.photo);
  assert.equal(cuts.length, 2);
  assert.deepEqual(cuts[0].path.box, { w: 24, h: 19, left: 0, top: 0 });
  assert.ok(cuts[0].path.area < 24 * 19);
  const rows = bill(d).filter((q) => q.material === "Photo part");
  assert.equal(rows[0].unit, "pcs");
  assert.equal(rows[0].cost, 0.21);
  assert.equal(dxf(d, "photo-a").split("LWPOLYLINE").length - 1, 2);
  d.photos[1].visible = false;
  assert.equal(pieces(d).filter((p) => p.photo).length, 1);
  assert.ok(
    !build(d, []).children.some((m) => m.userData.component === "photo-b"),
  );
});
test("All photo types build finite textured solids and honor custom dimensions", () => {
  const d = preset("Kids' PU");
  d.photos = photoTypes.map((type, i) =>
    newPhoto(asset, type, d, "photo-" + i),
  );
  const sticker = d.photos[4];
  Object.assign(sticker, {
    width: 23,
    height: 19,
    depth: 2,
    mount: "Surface",
    anchor: { point: [8, 40, 0], normal: [0, 0, 1] },
    x: 0,
    lift: 0,
  });
  const parts = build(d, []).children.filter((m) => m.userData.photo);
  assert.equal(parts.length, photoTypes.length);
  for (const part of parts)
    for (const key of ["position", "normal", "uv"])
      assert.ok(part.geometry.attributes[key].array.every(Number.isFinite));
  assert.deepEqual(
    new Box3().setFromObject(parts[4]).getSize(new Vector3()).toArray(),
    [23, 19, 2],
  );
});
test("Buckle openings cannot overlap, nest or cross the boundary", () => {
  const inset = (x) => [
    [x, 0.3],
    [x, 0.6],
    [x + 0.25, 0.6],
    [x + 0.25, 0.3],
  ];
  assert.ok(validShape([frame, inset(0.1), inset(0.5)]));
  assert.ok(!validShape([frame, inset(0.1), inset(0.3)]));
  assert.ok(!validShape([frame, inset(0.88)]));
  assert.ok(
    !validShape([
      frame,
      inset(0.1),
      [
        [0.15, 0.35],
        [0.16, 0.5],
        [0.2, 0.35],
      ],
    ]),
  );
});

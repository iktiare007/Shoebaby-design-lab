import test from "node:test";
import assert from "node:assert/strict";
import { Box3 } from "three";
import { create, styles, parts } from "./design.js";
import { build } from "./model.js";

for (const style of styles) {
  test(style + " generates valid three-dimensional components", () => {
    const design = create(style);
    const model = build(design, []);
    const ids = new Set(model.children.map((m) => m.userData.part));
    for (const id of [0, 1, 2, 3]) assert.ok(ids.has(id), parts[id]);
    for (const { geometry: g } of model.children) {
      assert.ok(g.index.count > 0);
      for (const attr of Object.values(g.attributes))
        assert.ok(attr.array.every(Number.isFinite));
      assert.ok(g.index.array.every((i) => i < g.attributes.position.count));
    }
    const bounds = new Box3().setFromObject(model);
    assert.ok(Math.abs(bounds.max.x - bounds.min.x - design.length) < 0.01);
    assert.ok(bounds.max.y > design.mid + design.sole + 25);
  });
}
test("last replaces straps and follows length and width changes", () => {
  const d = create();
  const shape = build(d, [], true);
  assert.ok(shape.children.some((m) => m.name === "Last"));
  assert.ok(!shape.children.some((m) => m.userData.part === 0));
  const before = new Box3().setFromObject(shape);
  const after = new Box3().setFromObject(
    build({ ...d, width: 120, length: 300 }, [], true),
  );
  assert.ok(after.max.x > before.max.x && after.max.z > before.max.z);
});
test("disabling buckles and stitching removes those meshes", () => {
  const model = build({ ...create(), hardware: "None", stitch: false }, []);
  assert.ok(model.children.every((m) => m.userData.part < 4));
});

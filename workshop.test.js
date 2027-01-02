import test from "node:test";
import assert from "node:assert/strict";
import {
  allowed,
  categoryNames,
  checks,
  preset,
  restoreDesign,
  library,
  grade,
  sizePart,
  fabric,
} from "./workshop.js";
import { create } from "./design.js";
import { build } from "./model.js";
import { bill, dxf, pieces, total } from "./patterns.js";
import { techPack } from "./tech.js";
import { Box3 } from "three";

for (const name of categoryNames) {
  test(
    name + " has complete components, sane bounds and draft patterns",
    () => {
      const d = preset(name);
      assert.deepEqual(checks(d), []);
      const model = build(d, []);
      const bounds = new Box3().setFromObject(model);
      assert.ok(bounds.max.y < d.length * 0.8);
      for (const part of library(d)) {
        assert.ok(
          model.children.some((m) => m.userData.component === part.id),
          part.name,
        );
      }
      for (const style of allowed(name)) {
        const design = preset(name, style);
        const drafts = pieces(design);
        assert.ok(
          drafts.every(
            (p) =>
              p.path.area > 0 && p.path.box.w > 0 && Number.isFinite(p.cost),
          ),
        );
        assert.ok(total(bill(design)) > 0);
      }
    },
  );
}
test("legacy designs keep user settings", () => {
  const original = create();
  original.name = "Custom";
  original.straps[0][0] = -50;
  const next = restoreDesign(JSON.parse(JSON.stringify(original)));
  assert.equal(next.name, "Custom");
  assert.equal(next.straps[0][0], -50);
  assert.ok(pieces(next).length);
});
test("a slide excludes closed components and an optional lining can be enabled", () => {
  const d = preset("Sandals");
  assert.ok(
    !library(d, true).some((p) =>
      ["counter", "tongue", "ankle"].includes(p.id),
    ),
  );
  assert.ok(!bill(d).some((p) => p.name === "Laces"));
  assert.ok(!library(d).some((p) => p.id === "lining0"));
  d.edits.lining0 = { enabled: true };
  assert.ok(pieces(d).some((p) => p.id === "lining0"));
});
test("independent material, seam and size changes update cost and cut boundaries", () => {
  const d = preset(),
    p = library(d)[0];
  const edited = {
    ...d,
    ...sizePart(d, p, { ...fabric(3), width: 52, seam: 7 }),
  };
  assert.equal(edited.straps[0][1], 52);
  assert.equal(edited.straps[1][1], d.straps[1][1]);
  assert.notEqual(total(bill(d)), total(bill(edited)));
  assert.ok(pieces(edited)[0].path.box.h > 65);
  assert.equal(pieces(edited)[2].type, 0);
  edited.straps[0][0] = 120;
  assert.ok(checks(edited).some((s) => s.includes("sole edge")));
});
test("graded drafts include three sizes and closed contours in millimeters", async () => {
  const d = preset();
  d.run = true;
  const data = dxf(d);
  assert.ok(data.includes("$INSUNITS\n70\n4"));
  for (const i of [-1, 0, 1])
    assert.ok(data.includes("CUT_" + grade(d, i).length + "_1_X1"));
  assert.equal(
    (data.match(/\n70\n1\n/g) || []).length,
    (data.match(/LWPOLYLINE/g) || []).length,
  );
  const pdf = Buffer.from(await techPack(d).arrayBuffer()).toString("latin1");
  assert.ok(pdf.startsWith("%PDF-"));
  assert.equal(
    (pdf.match(/\/Type \/Page\b/g) || []).length,
    3 * (2 + pieces(d).length),
  );
});

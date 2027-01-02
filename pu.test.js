import test from "node:test";
import assert from "node:assert/strict";
import {
  upperTemplate,
  templatesPU,
  reshape,
  movePanel,
  profile,
} from "./pu.js";
import { preset, changeStyle, library, grade } from "./workshop.js";
import { pieces, dxf, bill } from "./patterns.js";
import { build } from "./model.js";
for (const name of templatesPU) {
  test(name + " assembles PU panels and replaces strap parts", () => {
    const d = { ...preset(), pu: upperTemplate(name) };
    const g = build(d, []);
    const parts = library(d);
    assert.ok(!parts.some((p) => p.id.startsWith("strap")));
    assert.equal(parts.filter((p) => p.panel).length, d.pu.panels.length);
    for (const [i, p] of d.pu.panels.entries()) {
      const panel = g.children.find((m) => m.userData.component === "pu" + i);
      assert.ok(panel);
      assert.ok(
        panel.geometry.attributes.position.array.every(Number.isFinite),
      );
      assert.equal(
        panel.material.color.getHexString(),
        p.color.slice(1).toLowerCase(),
      );
    }
    const rows = bill(d);
    assert.ok(!rows.some((row) => ["Buckles", "Rivets"].includes(row.name)));
    assert.equal(
      rows.filter((row) => row.name.includes("studs")).length,
      d.pu.panels.filter((p) => p.studs).length,
    );
    assert.ok(pieces(d).every((piece) => piece.path.area > 0));
    assert.ok(dxf(d).includes("CUT_270_1_X1"));
  });
}
test("Contour handles are symmetric, bounded and cannot invert a panel", () => {
  const original = upperTemplate().panels[0];
  const next = reshape(original, "front", 1, 0.95, true);
  assert.equal(next.front[1], next.front[3]);
  assert.notEqual(next.front[1], original.front[1]);
  const moved = movePanel(next, -1);
  for (let i = 0; i <= 100; i++) {
    const a = profile(moved, "front", i / 100),
      b = profile(moved, "back", i / 100);
    assert.ok(a >= 0.0699 && b <= 0.9201 && b - a > 0.039);
  }
});
test("PU edits change the pattern, size run and materials while preserving the last and sole", () => {
  const d = { ...preset(), pu: upperTemplate() };
  const first = pieces(d);
  const next = {
    ...d,
    pu: { ...d.pu, panels: [reshape(d.pu.panels[0], "back", 2, 0.72, false)] },
  };
  const after = pieces(next);
  assert.ok(after[0].cost > first[0].cost);
  assert.deepEqual(after.slice(1), first.slice(1));
  assert.ok(pieces(grade(next, 1))[0].path.area > after[0].path.area);
  assert.equal(changeStyle(d, "Slide").pu, null);
});
test("Reusing a saved upper on a child shoe retains the shell and scales the overlay", () => {
  const pu = JSON.parse(JSON.stringify(upperTemplate("Cross")));
  const d = { ...preset("Baby & first-walker"), pu };
  const g = build(d, []);
  for (const key of ["vamp", "pu0", "pu1", "quarter", "outsole"])
    assert.ok(g.children.some((m) => m.userData.component === key));
  assert.ok(pieces(d)[0].width < pieces({ ...preset(), pu })[0].width);
});
test("PU bottom materials and custom panels remain distinct in cost sheets", () => {
  const d = { ...preset(), pu: upperTemplate("Pillow") };
  d.finishes[2].type = 6;
  d.finishes[3].type = 6;
  const rows = bill(d);
  assert.equal(
    rows.filter(
      (row) =>
        /Midsole|Outsole/.test(row.name) && row.material.startsWith("PU "),
    ).length,
    2,
  );
  assert.ok(rows.some((row) => row.material.startsWith("PU quilted")));
});

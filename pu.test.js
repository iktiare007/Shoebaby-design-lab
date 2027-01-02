import test from "node:test";
import assert from "node:assert/strict";
import {
  upperTemplate,
  templatesPU,
  reshape,
  movePanel,
  profile,
} from "./pu.js";
import {
  studioPreview,
  replaceCategory,
  checks,
  preset,
  changeStyle,
  library,
  grade,
} from "./workshop.js";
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

for (const [category, upper, length, step, child] of [
  ["Women's PU", "Rose", 249, 6, false],
  ["Kids' PU", "Dash", 197, 5, true],
  ["Toddler PU", "Blossom", 143, 4, true],
]) {
  test(
    category +
      " grades independently and includes PU materials and pattern parts",
    () => {
      const d = preset(category);
      assert.equal(d.pu.name, upper);
      assert.equal(d.length, length);
      assert.equal(grade(d, 1).length, length + step);
      assert.ok(d.finishes.slice(0, 4).every((m) => m.type === 6));
      assert.equal(
        bill(d).some((row) => row.name.endsWith("Heel band")),
        child,
      );
      assert.equal(
        library(d).filter((q) => q.panel).length,
        d.pu.panels.length,
      );
      assert.ok(pieces(grade(d, 1))[0].path.area > pieces(d)[0].path.area);
      assert.equal(changeStyle(d, "Slide").pu, d.pu);
      if (child) {
        assert.ok(
          checks({ ...d, room: 2 }).some((s) => s.includes("growing room")),
        );
        d.edits.heelBand = { enabled: false };
        assert.ok(!library(d).some((q) => q.id === "heelBand"));
      }
      d.pu.panels[0].color = "#000000";
      assert.notEqual(preset(category).pu.panels[0].color, "#000000");
    },
  );
}
test("Studio switches between a full PU preset and an upper on the original design", () => {
  const original = {
    ...preset(),
    name: "Custom",
    colorway: "Dawn",
    length: 255,
    lines: [[1, 2]],
  };
  const draft = { ...upperTemplate("Blossom"), fit: "Toddler PU" };
  const full = studioPreview(original, draft);
  assert.deepEqual(full, replaceCategory(original, "Toddler PU"));
  assert.equal(full.length, 143);
  assert.equal(full.colorway, "Dawn");
  assert.equal(full.name, "Custom");
  assert.deepEqual(full.lines, original.lines);
  assert.ok(!("fit" in full.pu));
  const partial = studioPreview(original, { ...draft, fit: null });
  assert.deepEqual(partial, { ...original, pu: upperTemplate("Blossom") });
  assert.equal(studioPreview(original, null), original);
  assert.equal(original.pu, null);
  assert.equal(replaceCategory(preset("Kids' PU"), "Sandals").pu, null);
});

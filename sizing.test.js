import test from "node:test";
import assert from "node:assert/strict";
import {
  chart,
  parseTable,
  selectedSize,
  sizeLabel,
  nearby,
} from "./sizing.js";
import {
  applySize,
  preset,
  studioPreview,
  restoreDesign,
  replaceCategory,
} from "./workshop.js";
import { sizes, dxf, pieces } from "./patterns.js";

for (const category of ["Women's PU", "Kids' PU", "Toddler PU"]) {
  test(
    category + " converts each estimate to a last with one allowance",
    () => {
      const d = preset(category);
      for (const system of ["EU", "UK"]) {
        const rows = chart(d, system);
        assert.ok(rows.length > 5);
        let previous = 0;
        for (const { code, foot } of rows) {
          const g = applySize(d, { sizing: { system, code } });
          assert.ok(g.length > previous);
          assert.equal(g.length, Math.round((foot + d.room) * 10) / 10);
          assert.equal(selectedSize(g).code, code);
          assert.match(sizeLabel(g), /est\./);
          assert.equal(nearby(g).length, 3);
          assert.ok(nearby(g).some((row) => row.code === code));
          assert.equal(g.pu, d.pu);
          previous = g.length;
        }
      }
      assert.equal(sizeLabel(d), "");
    },
  );
}
test("Factory rows normalize Bangla digits and reject ambiguous sizing", () => {
  assert.deepEqual(parseTable("৯c, ১৬০\r\n10C\t168.5"), [
    { code: "9C", foot: 160 },
    { code: "10C", foot: 168.5 },
  ]);
  for (const text of [
    "",
    "5 200\n5 220",
    "6 210\n7 202",
    "6 200\n7 200",
    "7 999",
    "a+b 230",
    "6 231.45",
    "37 23.5",
  ]) {
    assert.throws(() => parseTable(text));
  }
});
test("A factory size run follows the exact rows through grading, storage and DXF", () => {
  const d = preset("Women's PU");
  const table = parseTable("৩৫ ২১৮\n৩৬ ২২৫\n৩৭ ২৩৩\n৩৮ ২৪০\n৩৯ ২৪৭.৫");
  const first = applySize(d, {
    sizing: { system: "Factory", table, code: "37" },
  });
  const g = restoreDesign(JSON.parse(JSON.stringify({ ...first, run: true })));
  const run = sizes(g);
  assert.deepEqual(
    run.map((d) => d.length),
    [233, 241, 248],
  );
  assert.equal(run[1], g);
  assert.ok(pieces(run[0])[0].path.area < pieces(run[2])[0].path.area);
  const output = dxf(g);
  for (const design of run) {
    assert.ok(
      output.includes(
        "CUT_" + design.length + "_1_X1_BD_FACTORY_" + design.sizing.code,
      ),
    );
  }
  assert.equal(sizeLabel({ ...g, length: 244 }), "");
  assert.equal(replaceCategory(g, "Toddler PU").sizing, null);
  assert.equal(
    sizeLabel({ ...g, room: 11, length: g.length + 3 }),
    "BD factory 37",
  );
});
test("Short charts do not extrapolate unsupported sizes", () => {
  const d = { ...preset("Toddler PU"), run: true };
  for (const table of [parseTable("4 120"), parseTable("4 120\n5 132")]) {
    const g = applySize(d, { sizing: { system: "Factory", code: "4", table } });
    assert.equal(sizes(g).length, table.length);
  }
});
test("Studio selection stays in the preview and out of saved upper designs", () => {
  const d = preset(),
    fit = "Kids' PU";
  const preview = studioPreview(d, {
    ...preset(fit).pu,
    fit,
    sizeChoice: { sizing: { system: "UK", code: "13C" } },
  });
  assert.equal(preview.length, 206.7);
  assert.equal(sizeLabel(preview), "UK 13C est.");
  assert.deepEqual(preview.pu, preset(fit).pu);
  assert.equal(d.length, 270);
  assert.ok(dxf(preview).includes("_UK_13C_EST"));
});

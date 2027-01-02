import test from "node:test";
import assert from "node:assert/strict";
import { Texture } from "three";
import { build } from "./model.js";
import { bill, pieces } from "./patterns.js";
import { crossPanels } from "./pu.js";
import {
  buckleSize,
  checks,
  crossed,
  grade,
  library,
  preset,
  restoreDesign,
  sizePart,
} from "./workshop.js";

const part = (model, id) =>
  model.children.find((m) => m.userData.component === id);
const hardware = (model) => model.children.filter((m) => m.userData.part === 4);
const positions = (mesh) => mesh.geometry.attributes.position;

test("Buckle dimensions adjust one frame and rivets, then stay fixed across grades", () => {
  const d = preset();
  const original = hardware(build(d, []));
  d.edits.strap0 = { span: 58, depth: 32, rivet: 6 };
  const after = hardware(build(d, []));
  assert.notDeepEqual(positions(original[0]).array, positions(after[0]).array);
  assert.equal(after[3].geometry.parameters.radius, 3);
  assert.deepEqual(positions(original[5]).array, positions(after[5]).array);
  assert.deepEqual(buckleSize(grade(d, 1), 0), buckleSize(d, 0));
  assert.notDeepEqual(buckleSize(grade(d, 1), 1), buckleSize(d, 1));
  assert.ok(bill(d).some((r) => r.material.includes("58 x 32 mm")));
  d.edits.strap0.span = 20;
  assert.ok(checks(d).some((s) => s.includes("narrow")));
});

test("Two crossed straps exchange anchors and selecting the top strap raises its center", () => {
  const d = { ...preset(), hardware: "None" };
  const flat = pieces(d)[0];
  d.crossTop = 1;
  assert.ok(crossed(d));
  assert.ok(pieces(d)[0].length > flat.length);
  const mesh = build(d, []);
  const first = positions(part(mesh, "strap0")),
    second = positions(part(mesh, "strap1"));
  assert.ok(first.getX(0) < second.getX(0));
  assert.ok(first.getX(96) > second.getX(96));
  const reverse = build({ ...d, crossTop: 0 }, []);
  assert.ok(positions(part(reverse, "strap0")).getY(48) > first.getY(48));
  const resized = { ...d, ...sizePart(d, library(d)[0], { length: 192 }) };
  assert.ok(Math.abs(library(resized)[0].length - 192) < 0.2);
  assert.ok(!crossed({ ...d, straps: [d.straps[0]] }));
});

test("Material size scales the UVs for the selected component only", () => {
  const d = preset();
  const maps = [new Texture()];
  const original = build(d, maps);
  d.edits.strap1 = { textureSize: 200 };
  const changed = build(d, maps);
  for (const id of ["strap0", "strap1"]) {
    const uv = (model) => part(model, id).geometry.attributes.uv.array;
    assert.deepEqual(
      uv(changed),
      uv(original).map((n) => (id === "strap1" ? n / 2 : n)),
    );
  }
});

test("PU crossing preserves the two finishes, artwork, and chosen stud diameter", () => {
  const d = preset("Kids' PU");
  d.pu.panels[0].art = { src: "example" };
  d.pu.panels[0].studs = true;
  d.pu.panels[0].studSize = 6;
  const pu = crossPanels(d.pu);
  assert.equal(pu.panels.length, 2);
  assert.deepEqual(pu.panels[0].art, d.pu.panels[0].art);
  assert.equal(pu.panels[1].color, d.pu.panels[1].color);
  assert.ok(pu.panels[0].front[0] < pu.panels[1].front[0]);
  assert.ok(pu.panels[0].front[4] > pu.panels[1].front[4]);
  assert.ok(bill({ ...d, pu }).some((row) => row.material === "Gold 6 mm"));
});

test("Eyelet diameter follows the closed shoe setting", () => {
  const d = preset("Toddler & kids");
  d.finishes[4].eyeSize = 5;
  const { radius, tube } = hardware(build(d, []))[0].geometry.parameters;
  assert.ok(Math.abs(2 * (radius + tube) - 5) < 0.001);
});

for (const category of [
  "Kids' PU",
  "Toddler PU",
  "Men's PU",
  "Toddler & kids",
]) {
  test(category + " keeps the insole split after saving and grading", () => {
    const d = preset(category);
    const original = pieces(d).find((p) => p.id === "footbed");
    Object.assign(d.finishes[1], {
      twoTone: true,
      color: "#FF0000",
      accent: "#0000FF",
      split: 62,
    });
    assert.equal(
      pieces(d).find((p) => p.id === "footbed").quantity,
      original.quantity,
    );
    const next = grade(restoreDesign(JSON.parse(JSON.stringify(d))), 1);
    const model = build(next, []);
    for (const id of [
      "footbed",
      ...(d.style === "Closed shoe" ? ["sock"] : []),
    ]) {
      const {
        attributes: { position, color },
        index,
      } = part(model, id).geometry;
      assert.equal(position.count, color.count);
      assert.ok(color.array.every(Number.isFinite));
      const x = next.length * 0.12;
      for (let i = 0; i < position.count; i++) {
        if (position.getX(i) < x - 0.001)
          assert.ok(color.getX(i) > 0 && color.getZ(i) === 0);
        if (position.getX(i) > x + 0.001)
          assert.ok(color.getZ(i) > 0 && color.getX(i) === 0);
      }
      for (let i = 0; i < index.count; i += 3) {
        const toe = (j) => color.getX(index.getX(j)) > 0;
        assert.ok(toe(i) === toe(i + 1) && toe(i) === toe(i + 2));
      }
    }
    assert.ok(
      bill(next).some((row) => row.material.includes("#FF0000 / #0000FF")),
    );
  });
}

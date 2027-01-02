import { sizeLabel } from "./sizing.js";
import { puLabel } from "./pu.js";
import { jsPDF } from "jspdf";
import { pieces, bill, sizes, total } from "./patterns.js";
import { round, checks, crossed } from "./workshop.js";
import { materials } from "./design.js";
export function techPack(design) {
  const doc = new jsPDF({ unit: "mm", format: "a4", compress: true });
  let first = true;
  function page(w = 210, h = 297) {
    if (!first) doc.addPage([w, h], w > h ? "landscape" : "portrait");
    first = false;
    doc
      .setLineDashPattern([])
      .setFillColor("#FFFCF2")
      .rect(12, 12, w - 24, 10, "F")
      .setDrawColor("#004B23")
      .setLineWidth(0.5)
      .line(14, 12, w - 14, 12);
    doc
      .setTextColor("#004B23")
      .setFontSize(9)
      .setFont("helvetica", "bold")
      .text("SHOE BABY    /    DESIGN LAB", 14, 19);
    doc.text("DRAFT     /     " + doc.getNumberOfPages(), w - 14, 19, {
      align: "right",
    });
    doc.setTextColor("#21212B");
  }
  const txt = (s, x, y, size = 10, bold = false) =>
    doc
      .setFontSize(size)
      .setFont("helvetica", bold ? "bold" : "normal")
      .text(Array.isArray(s) ? s : String(s), x, y);
  for (const d of sizes(design)) {
    const set = pieces(d),
      rows = bill(d, set);
    const label =
      d.category +
      (sizeLabel(d) ? " / " + sizeLabel(d) : "") +
      "   /   " +
      (d.pu
        ? "PU " +
          d.pu.name +
          (d.style === "Closed shoe" ? " overlay" : " upper")
        : d.style) +
      "   /   " +
      d.length +
      " mm   /   " +
      (d.mirror ? "Mirrored" : "Original");
    page();
    txt(d.name, 14, 32, 17, true);
    txt(label, 14, 40);
    txt("Last specification   /   millimeters", 14, 54, 12, true);
    const list = [
      ["Last", d.last],
      ["Foot length", round(d.length - d.room)],
      ["Allowance", d.room],
      ["Last length", d.length],
      ["Width", d.width],
      ["Ball girth", d.girth],
      ["Instep height", d.instep],
      ["Arch support", d.arch],
      ["Toe spring", d.spring],
      ["Heel rise", d.heel],
      ["Pitch profile", d.pitch],
      sizeLabel(d) ? ["Size guide", sizeLabel(d)] : ["Size step", d.step],
    ];
    list.forEach(([k, v], i) => {
      const x = 14 + 94 * (i % 2),
        y = 65 + 8 * Math.floor(i / 2);
      txt(k, x, y);
      txt(v, x + 49, y, 10, true);
    });
    txt("Assembly notes", 14, 121, 12, true);
    txt("Colorway   /   " + d.colorway, 106, 121, 10, true);
    txt(
      "Outsole " +
        d.sole +
        " mm    /    Midsole " +
        d.mid +
        " mm    /    " +
        (d.grip ? "Tread" : "Smooth") +
        "    /    " +
        set.length +
        " patterns",
      14,
      131,
    );
    if (d.pu)
      d.pu.panels.forEach((p, i) =>
        txt(
          "PU panel " +
            (i + 1) +
            "   /   " +
            p.finish +
            "   /   " +
            p.color +
            "   /   " +
            p.pad +
            " mm padding" +
            (p.art ? "   /   Artwork" : ""),
          14,
          140 + 7 * i,
        ),
      );
    else if (d.style !== "Closed shoe")
      d.straps.forEach(([x, w, h], i) =>
        txt(
          "Strap " +
            (i + 1) +
            "    position " +
            x +
            "    width " +
            w +
            "    height " +
            h,
          14,
          140 + 7 * i,
        ),
      );
    if (crossed(d))
      txt(
        "Crossed straps   /   Strap " + (1 + d.crossTop) + " on top",
        14,
        158,
        9,
        true,
      );
    const insole = set.find((p) => p.id === "footbed");
    if (insole?.twoTone)
      txt(
        "Insole   /   Toe " +
          insole.color +
          "   /   Heel " +
          (insole.accent ?? "#344969") +
          "   /   Split " +
          (insole.split ?? 55) +
          "% from toe",
        14,
        176,
        9,
        true,
      );
    const warnings = checks(d);
    txt("Fit review", 14, 186, 12, true);
    txt(
      doc.splitTextToSize(
        warnings.join(" ") || "No basic dimension conflicts found.",
        175,
      ),
      14,
      196,
      9,
    );
    txt("Prototype only", 14, 253, 11, true);
    txt(
      [
        "Print pattern sheets at actual size and check the 50 mm bar.",
        "Curved panels use approximate flat templates. Verify fit on a physical last before cutting.",
        "Costs use estimated USD rates for one shoe, excluding waste and labor.",
      ],
      14,
      262,
      9,
    );
    for (let i = 0; i < rows.length; i += 29) {
      page();
      txt("Bill of materials", 14, 32, 16, true);
      txt(d.colorway, 106, 32, 11, true);
      txt(label, 14, 40);
      const row = (values, y, bold = false) =>
        values.forEach((v, j) => txt(v, [14, 80, 143, 177][j], y, 8.5, bold));
      row(["PART", "MATERIAL / COLOR", "QTY", "USD"], 54, true);
      rows
        .slice(i, i + 29)
        .forEach((r, j) =>
          row(
            [
              r.name,
              r.material,
              r.qty.toFixed(r.unit === "pcs" ? 0 : 4) + " " + r.unit,
              r.cost.toFixed(2),
            ],
            63 + j * 7,
          ),
        );
      txt(
        "Estimated total per shoe   $" + total(rows).toFixed(2),
        14,
        276,
        11,
        true,
      );
    }
    for (const p of set) {
      const { box, cut, line, stitch } = p.path;
      const w = Math.max(230, box.w + 40),
        h = Math.max(155, box.h + 103);
      page(w, h);
      txt(
        String(p.number).padStart(2, "0") +
          "    " +
          p.name +
          "    /    Cut " +
          p.count,
        14,
        31,
        14,
        true,
      );
      txt(label, 14, 39, 9);
      txt(
        (p.photo
          ? "Photo outline"
          : p.panel
            ? puLabel(p.panel)
            : materials[p.type]) +
          " " +
          p.color +
          "   /   " +
          p.thickness +
          " mm   /   stretch " +
          p.stretch +
          "%   /   " +
          p.edge +
          "   /   skive " +
          p.skive +
          " mm   /   seam " +
          p.seam +
          " mm",
        14,
        46,
        9,
      );
      txt(
        "Cut size " +
          round(box.w) +
          " x " +
          round(box.h) +
          " mm     /     1:1     /     solid cut, dotted finish, dashed stitch",
        14,
        53,
        9,
      );
      for (const [path, color, dash] of [
        [line, "#004B23", [0.4, 0.8]],
        [cut, "#202126", []],
        ...(p.path.holes || []).map((h) => [h, "#202126", []]),
        [stitch, "#575866", [1, 1]],
      ]) {
        if (!path.length) continue;
        doc.setDrawColor(color).setLineWidth(0.22).setLineDashPattern(dash);
        const [x, y] = path[0];
        doc.lines(
          path.slice(1).map(([a, b], i) => [a - path[i][0], b - path[i][1]]),
          x - box.left + (w - box.w) / 2,
          y - box.top + 67,
          [1, 1],
          "S",
          true,
        );
      }
      doc
        .setDrawColor("#21212B")
        .setLineDashPattern([])
        .line(14, h - 15, 64, h - 15);
      txt("50 mm calibration", 14, h - 19, 8);
    }
  }
  return doc.output("blob");
}

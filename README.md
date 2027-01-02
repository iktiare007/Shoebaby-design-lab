# Shoe Baby Design Lab

A browser-based concept editor for shoes and sandals, built with React, Three.js, Canvas, SVG and jsPDF. Projects and colorways are saved in local browser storage.

## Run

Use Node.js 22.12+ or 24 and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Run `npm test` for geometry, pattern, grading and export checks. Use `npm run build` to generate a static site in `dist/` and `npm run preview` to serve it locally.

## Design workflow

1. Open **Projects** to create a design or use the category selector above the canvas. Choose leather sandals, sandals, baby and first-walker, toddler and kids, women's footwear, or the three PU presets below. Switching categories resets the setup. Duplicate the project first to keep a separate version. Use the title menu to name its colorway.
2. Choose a style in **Upper** or **Sketch**. Changing style resets the strap layout, midsole thickness and part overrides. Sketches are 2D overlays on the perspective view.
3. In **Last**, enter the larger foot's length and allowance in millimeters. Review width, girth, instep and toe spring. Select a neighboring last length to grade the design, or check **Export all three sizes** for a three-size run. Grading scales measurements proportionally. Review each size separately.
4. Use **Parts** to select an applicable component, including optional linings and reinforcements. Enable excluded parts to include them. Switch between **2D pattern** and **3D model**. Template and measurement controls share the same design. Press Enter or leave a numeric field to apply it. Strap length is constrained by the modeled arch. Center and snap operate along the length of the sole.
5. Adjust straps and lacing in **Upper**, and pitch, heel rise and tread in **Sole**. **Materials** sets group defaults. Overrides in **Parts** take priority. Duplicate a project and change the colorway name to compare alternatives.
6. Click the cost or warning button to review measurements and estimated per-shoe material costs in USD. Sheet material rates are editable per part. Thread, adhesive, lacing and hardware use illustrative fixed unit prices. Estimates exclude labor and waste.
7. Drag to orbit, Shift-drag to pan, and scroll to zoom. Use the camera menu or Fit to view to reset.

## Exports and limits

- **PDF** includes last specifications, a material list and numbered full-scale pattern pages per selected size. Print at actual size on suitable paper. Verify the 50 mm calibration mark.
- **DXF** uses millimeters and closed polylines. Layer names indicate contour type, last length, pattern number and cut count. Use only CUT layers for the outline. FINISH and STITCH layers are guides.
- **PNG** captures the rendered view. **GLB** exports its 3D model in meters. Leave Last before exporting a finished design. Sketch marks appear in the Sketch PNG and **JSON** design data only.

The 3D models are concept previews. Patterns use parametric outlines with estimated bend and stretch compensation, not measured surface unfolding. Basic fit warnings check dimensions and overlaps. They cannot certify fit, safety, material waterproofing, collision clearance or manufacturing tolerances. Verify patterns on a physical last and prototype before production.

## PU Upper Studio

Choose a complete design in **Category presets** or preview it in **PU Studio → Footwear presets**. Each includes editable PU panels, footbed, midsole and outsole.

| Preset | Upper | Starting last | Size step |
| --- | --- | --- | --- |
| Women's PU | Rose crossover on a 30 mm wedge | 249 mm | 6 mm |
| Kids' PU | Dash sport straps and heel band | 197 mm | 5 mm |
| Toddler PU | Blossom quilted bands and heel band | 143 mm | 4 mm |

In PU Studio, select **Keep current fit** to use just the upper on your existing footwear. **Apply to footwear** commits the preview. Adjust dimensions in **Last** and edit or disable the child heel band in **Parts**. The sizes are editable examples. Verify fit on a physical last before making footwear.

For an upper only, select **PU Studio** or **Upper → Design PU upper** and try Pillow, Cross, Sculpt or Trio. Drag the outline points toward the toe or heel, or drag the fill to move the whole panel. Turn on symmetry to reflect the first half of the outline. Add up to four panels and adjust their order, PU finish, color, padding, thread, piping and studs. **Upper only** isolates the custom layers. **On footwear** shows them on the current design.

Add a PNG, JPEG or WebP graphic under **Panel artwork**. A transparent PNG works well for logos. Adjust size, position and angle. Graphics are resampled locally to fit a 512 px square. The 3D and image exports include visible artwork. DXF contains outlines and guide lines only.

**Apply to footwear** updates the project. The back arrow discards draft edits. On open footwear the panels replace the strap assembly, and **Remove PU upper** restores it. On a closed shoe the panels overlay the existing shell. **Save upper** stores a reusable design in this browser. To use a PU bottom as well, open **Materials**, select the midsole or outsole, and choose **Polyurethane (PU)**.

Panel shapes scale with the last. Review cut drafts and validate physical fit, especially for overlapping layers. Material estimates exclude artwork printing. Browser storage is limited, particularly for projects with artwork.

## Bangladesh sizing for PU footwear

Choose Women's PU, Kids' PU or Toddler PU in **PU Studio** or **Category presets**. The size picker is in **PU Studio** and **Last**. Choose a size to resize the last, upper and patterns. The smaller number on each button is foot length in millimeters. The app adds the project's allowance once. Verify width, girth and physical fit on the intended last.

**Factory** accepts size codes and corresponding foot lengths from your Bangladesh supplier. Paste one pair per line in ascending foot length, with a comma, space or tab between columns. Both Bangla and English digits work. Use foot length in mm, excluding any allowance. The chart is stored with this project. Choose a code after saving the chart. In Studio, choose **Apply to footwear** to commit changes. Duplicate your project before switching categories.

**EU** and **UK** are estimated guides. No Bangladesh national standard or manufacturer chart has been verified for these conversions. The EU estimate uses (size − 2) × 20/3 mm. The UK estimate uses (size + 23) × 25.4/3 mm for adult numbering and (size + 10) × 25.4/3 mm for child numbers marked C. These are starting points for design. Use the Factory tab for a verified supplier chart.

With a size selected, **Last → Size grading** uses up to three consecutive chart entries, including the selected size. PDF, DXF and design review distinguish estimated and factory sizes. **Use mm** keeps the dimensions and returns to manual grading.

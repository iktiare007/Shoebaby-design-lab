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

1. Open **Projects** to create a design or use the category selector above the canvas. Choose leather sandals, sandals, baby and first-walker, toddler and kids, or women's footwear. Switching categories resets the setup. Duplicate the project first to keep a separate version. Use the title menu to name its colorway.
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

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

1. Open **Projects** to create a design or use the category selector above the canvas. Choose leather sandals, sandals, baby and first-walker, toddler and kids, women's footwear, or the four PU presets below. Switching categories resets the setup. Duplicate the project first to keep a separate version. Use the title menu to name its colorway.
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

## Strap layout, sizing and insole colors

- **Upper → Cross two straps** crosses a pair of standard straps. Choose which sits on top. Set the two positions apart to give each end its own anchor. The estimated diagonal run is included in the pattern length.
- **Upper → Cross two PU straps** creates two crossing panels with the first two finishes. This replaces the old outlines and any extra panels. Use **Swap top strap** to reverse the order. With two panels in PU Studio, **Cross these two straps** applies the same layout.
- **Upper** or **Materials → Hardware** sizes each buckle frame and its rivets in mm. Frame width and height run between bar centerlines. Auto fit restores proportional sizing. Eyelets, hooks and PU studs have diameter settings when enabled. Entered hardware dimensions stay fixed during grading.
- **Materials → Material size** adjusts the selected piece's dimensions and texture scale. PU panels have their own width, padding and texture size in PU Studio. Imported hardware and materials have separate measurements in **Photo parts**.
- **Sole → Two-color insole** sets toe and heel colors and a split measured from the toe. This also appears in **Materials → Footbed**. The colors describe a finish on one continuous insole. The pattern stays in one piece.

## PU Upper Studio

Choose a complete design in **Category presets** or preview it in **PU Studio → Footwear presets**. Each includes editable PU panels, footbed, midsole and outsole.

| Preset | Upper | Starting last | Size step |
| --- | --- | --- | --- |
| Women's PU | Rose crossover on a 30 mm wedge | 249 mm | 6 mm |
| Kids' PU | Dash sport straps and heel band | 197 mm | 5 mm |
| Toddler PU | Blossom quilted bands and heel band | 143 mm | 4 mm |
| Men's PU | Atlas crossed straps | 270 mm | 6 mm |

In PU Studio, select **Keep current fit** to use just the upper on your existing footwear. **Apply to footwear** commits the preview. Adjust dimensions in **Last** and edit or disable the child heel band in **Parts**. The sizes are editable examples. Verify fit on a physical last before making footwear.

For an upper only, select **PU Studio** or **Upper → Design PU upper** and try Pillow, Cross, Sculpt or Trio. Drag the outline points toward the toe or heel, or drag the fill to move the whole panel. Turn on symmetry to reflect the first half of the outline. Add up to four panels and adjust their order, PU finish, color, padding, thread, piping and studs. **Upper only** isolates the custom layers. **On footwear** shows them on the current design.

Add a PNG, JPEG or WebP graphic under **Panel artwork**. A transparent PNG works well for logos. Adjust size, position and angle. Graphics are resampled locally to fit a 512 px square. The 3D and image exports include visible artwork. DXF contains outlines and guide lines only.

**Apply to footwear** updates the project. The back arrow discards draft edits. On open footwear the panels replace the strap assembly, and **Remove PU upper** restores it. On a closed shoe the panels overlay the existing shell. **Save upper** stores a reusable design in this browser. To use a PU bottom as well, open **Materials**, select the midsole or outsole, and choose **Polyurethane (PU)**.

Panel shapes scale with the last. Review cut drafts and validate physical fit, especially for overlapping layers. Material estimates exclude artwork printing. Browser storage is limited, particularly for projects with artwork.

## Bangladesh sizing for PU footwear

Choose Women's PU, Kids' PU, Toddler PU or Men's PU in **PU Studio** or **Category presets**. The size picker is in **PU Studio** and **Last**. Choose a size to resize the last, upper and patterns. The smaller number on each button is foot length in millimeters. The app adds the project's allowance once. Verify width, girth and physical fit on the intended last.

**Factory** accepts size codes and corresponding foot lengths from your Bangladesh supplier. Paste one pair per line in ascending foot length, with a comma, space or tab between columns. Both Bangla and English digits work. Use foot length in mm, excluding any allowance. The chart is stored with this project. Choose a code after saving the chart. In Studio, choose **Apply to footwear** to commit changes. Duplicate your project before switching categories.

**EU** and **UK** are estimated guides. No Bangladesh national standard or manufacturer chart has been verified for these conversions. The EU estimate uses (size − 2) × 20/3 mm. The UK estimate uses (size + 23) × 25.4/3 mm for adult numbering and (size + 10) × 25.4/3 mm for child numbers marked C. These are starting points for design. Use the Factory tab for a verified supplier chart.

With a size selected, **Last → Size grading** uses up to three consecutive chart entries, including the selected size. PDF, DXF and design review distinguish estimated and factory sizes. **Use mm** keeps the dimensions and returns to manual grading.

## Photo parts

1. Choose **Photo parts** and set **Import as** to Upper, Sole, Insole, Baby shoe buckle, Silicone sticker or Other material. Drop one or more PNG, JPEG or WebP files onto the editor, or use **Drop images or browse**. Each file becomes one independent part. For mixed imports, select each thumbnail and change **Part type** before sizing. Changing type resets the part's starting dimensions and placement.
2. Use a straight-on photo of a single component on a contrasting plain or transparent background. The editor estimates the largest outer boundary and up to eight internal openings. **Edit outline** lets you drag points, tap a line to add a point and delete a selected point. Use **Full image** to start a manual trace, **Add hole** for a buckle opening, or **Auto trace** to recover the initial trace.
3. Set the flat width, height and thickness in millimeters. Click **Linked** to adjust width and height independently. Dimensions refer to the outline's bounding box before rotation and bending. **Scale with shoe size** grades the flat dimensions and offsets as the last changes. Leave it off for fixed-size hardware.
4. **Part only** zooms in on a single piece. **On footwear** shows the assembly. Use **Place on footwear** and click a surface to attach the part at that point. You can also choose Top, Insole or Sole placement and adjust offsets, lift, rotation, bend and edge color. Inspect the result from several angles. Recheck placement after changing the last or upper.
5. In **Part only**, PNG, GLB and DXF export the selected piece. For a complete export, choose **On footwear**. The PDF includes visible parts with numbered full-size outlines and their unit costs, initially zero. The project JSON includes hidden parts as well.

These are textured cutouts with adjustable curvature and thickness. They add to the base model. A photo alone cannot establish physical scale, unseen surfaces or hardware mechanics. Use measured dimensions, review the trace and check a physical sample before cutting. Processing is local. Images are stored at up to 768 pixels on the longest side. Browser storage is limited, so watch the save indicator when working with many photos.

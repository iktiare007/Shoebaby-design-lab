# Shoe Baby Design Lab

A browser-based concept editor for shoes and sandals. Built with React, Vite, Three.js and Canvas 2D.

## Run

Use Node.js 22.12+ or 24 and a WebGL 2 browser.

```sh
npm ci
npm run dev
```

Run `npm test` for geometry checks. Use `npm run build` to generate the static site in `dist/` and `npm run preview` to serve it locally.

## Design workflow

- Open **Projects** to create a new design or pick a previous one. The title menu renames and duplicates designs. Projects are saved in the current browser's local storage.
- Choose a style in **Upper** or **Sketch**. Changing style replaces the strap layout and midsole thickness. Sketches are 2D overlays on the perspective view.
- Adjust length, width and arch in **Last**, edit straps in **Upper**, then adjust the sole profile in **Sole**. Dimensions use millimeters.
- In **Materials**, click the model or choose a component, then adjust surface, color and finish.
- Drag to orbit. Shift-drag to pan. Scroll to zoom. Use the camera menu for orthographic views and Fit to view to reset.
- **Export** downloads a PNG of the viewport, a GLB of the visible model in meters, or JSON design parameters. Switch out of Last to export the finished upper. Sketch lines appear in the Sketch PNG and JSON only.

The models are visual concepts. The editor does not check fit, collisions, tolerances or watertightness for manufacturing. It has no server or cloud synchronization.

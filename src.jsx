import { PhotoPanel, TraceEditor, usePhotos } from "./PhotoParts";
import { sizeLabel, nearby } from "./sizing";
import {
  useStudio,
  StudioHeader,
  StudioTools,
  StudioPanel,
  Contour,
} from "./PuStudio";
import { PenTool } from "lucide-react";
import { Categories, PartsPanel, Review, Sheet } from "./PartsEditor";
import {
  allowed,
  categoryNames,
  categories,
  checks,
  preset,
  replaceCategory,
  studioPreview,
  restoreDesign,
  library,
} from "./workshop";
import { dxf, bill, total } from "./patterns";
import {
  Component,
  Scissors,
  FileText,
  BadgeCheck,
  TriangleAlert,
  LayoutGrid,
} from "lucide-react";

import React, { useState, useRef, useEffect } from "react";
import { createRoot } from "react-dom/client";
import {
  PencilLine,
  Footprints,
  Layers,
  SwatchBook,
  Undo2,
  Redo2,
  Download,
  ChevronDown,
  CloudCheck,
  Box,
  Grid2x2,
  Maximize,
  Minimize,
  Orbit,
  Hand,
  Minus,
  Plus,
  Scan,
  CircleHelp,
  FolderOpen,
  X,
  Check,
  FileImage,
  Copy,
  Trash2,
  Save,
  FileJson,
  RotateCcw,
} from "lucide-react";
import "@fontsource-variable/inter";
import "./style.css";
import "./workshop.css";
import { Panel, Btn, Select } from "./controls";
import { styles, parts } from "./design";
import { stage, views } from "./stage";

function Upper() {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.7"
      strokeLinejoin="round"
      strokeLinecap="round"
    >
      <path d="M3 8c0-1 1-1 2 0 2 3 5 3 7-2l5 6 4 2q1 1 1 4H2zM2 15l19 1M11 10l3-2m-1 4 3-2" />
    </svg>
  );
}
const tabs = {
  "Photo parts": FileImage,
  Sketch: PencilLine,
  Parts: Component,
  Last: Footprints,
  Upper,
  Sole: Layers,
  Materials: SwatchBook,
};
const storeKey = "shoebaby.projects.1";
function restore() {
  try {
    return (
      JSON.parse(localStorage.getItem(storeKey))?.map(restoreDesign) || [
        preset(),
      ]
    );
  } catch {
    return [preset()];
  }
}
function draw(canvas, lines) {
  const rect = canvas.getBoundingClientRect(),
    w = (canvas.width = rect.width * 2),
    h = (canvas.height = rect.height * 2);
  const ctx = canvas.getContext("2d");
  ctx.translate(w / 2, h / 2);
  const s = Math.min(w / 900, h / 684);
  ctx.scale(s, s);
  ctx.lineCap = ctx.lineJoin = "round";
  for (const l of lines) {
    ctx.globalCompositeOperation = l.erase ? "destination-out" : "source-over";
    ctx.strokeStyle = l.color;
    ctx.lineWidth = l.size * (l.erase ? 4 : 1);
    ctx.beginPath();
    l.points.forEach(([x, y]) => ctx.lineTo(x, y));
    ctx.lineTo(...l.points.at(-1));
    ctx.stroke();
  }
}
function download(blob, name) {
  const a = document.createElement("a");
  a.href = URL.createObjectURL(blob);
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(a.href), 30000);
}
function App() {
  const [projects, setProjects] = useState(restore),
    d = projects[0];
  const [tab, setTab] = useState("Materials"),
    [part, setPart] = useState(0),
    [modal, setModal] = useState(""),
    [menu, setMenu] = useState(false),
    [panel, open] = useState(false);
  const [view, setView] = useState("Perspective"),
    [grid, setGrid] = useState(true),
    [full, setFull] = useState(false),
    [pan, setPan] = useState(false),
    [zoom, setZoom] = useState(100),
    [saved, setSaved] = useState(true),
    [busy, setBusy] = useState(false);
  const [sk, setSk] = useState({
    color: "#252426",
    size: 3,
    opacity: 36,
    erase: false,
  });
  const [colorway, setColorway] = useState(d.colorway);
  const [title, setTitle] = useState(""),
    [style, setStyle] = useState(styles[0]),
    [error, setError] = useState("");
  const past = useRef([]),
    future = useRef([]),
    canvas = useRef(),
    ink = useRef(),
    api = useRef(),
    drag = useRef(),
    stroke = useRef(),
    prev = useRef({});
  const [category, choose] = useState(d.category),
    [selectedId, pick] = useState("strap0"),
    [flat, setFlat] = useState(true);
  const id = library(d, true).some((q) => q.id === selectedId)
    ? selectedId
    : library(d)[0].id;
  const studio = useStudio();
  const editing = !!studio.draft;
  const photos = usePhotos(d, update, (v) => changeView(v));
  const photoTab = tab === "Photo parts";
  const [tracing, trace] = useState(false),
    [dropping, drop] = useState(false);
  const preview = React.useMemo(
    () => studioPreview(d, studio.draft),
    [d, studio.draft],
  );
  function beginStudio() {
    studio.start(d);
    reset();
    open(false);
    setTab("Upper");
    setFull(false);
    document.querySelector(".panel").scrollTop = 0;
  }
  function leaveStudio(apply = false) {
    if (apply) {
      update(
        studio.draft.fit || studio.draft.sizeChoice
          ? preview
          : { pu: preview.pu },
      );
      if (studio.draft.fit) setPart(0);
      pick("pu0");
    }
    studio.stop();
    reset();
    setTab("Upper");
    open(window.innerWidth > 900);
  }
  const sheet = tab === "Parts" && flat;
  const warnings = checks(d);
  const cost = React.useMemo(() => total(bill(d)), [d]);
  const [ready, setReady] = useState(false);
  const sketch = tab === "Sketch";
  function update(change) {
    const field = Object.keys(change)[0],
      now = Date.now();
    if (
      field === "pu" ||
      field === "photos" ||
      field === "lines" ||
      field === "category" ||
      field === "name" ||
      prev.current.field !== field ||
      now - prev.current.time > 350
    ) {
      past.current = [...past.current.slice(-49), d];
    }
    prev.current = { field, time: now };
    future.current = [];
    setProjects([{ ...d, ...change }, ...projects.slice(1)]);
  }
  function history(from, to) {
    if (!from.current.length) return;
    to.current.push(d);
    prev.current = {};
    setProjects([from.current.pop(), ...projects.slice(1)]);
  }
  const undo = () => history(past, future),
    redo = () => history(future, past);
  useEffect(() => {
    try {
      localStorage.setItem(storeKey, JSON.stringify(projects));
      setSaved(true);
    } catch {
      setSaved(false);
    }
  }, [projects]);
  useEffect(() => {
    try {
      api.current = stage(
        canvas.current,
        () => setReady(true),
        () => setError("Failed to load material textures. Reload to retry."),
      );
    } catch {
      setError("Enable WebGL 2 in your browser to load the 3D editor.");
    }
  }, []);
  useEffect(() => {
    api.current?.update(preview, tab === "Last");
  }, [
    studio.draft,
    d.photos,
    d.pu,
    d.style,
    d.edits,
    d.girth,
    d.spring,
    d.instep,
    d.pitch,
    d.laces,
    d.hooks,
    d.mirror,
    d.grip,
    d.straps,
    d.finishes,
    d.mid,
    d.sole,
    d.heel,
    d.last,
    d.width,
    d.length,
    d.arch,
    d.stitch,
    d.hardware,
    d.crossTop,
    tab === "Last",
  ]);
  const soloId =
    photoTab && photos.solo && photos.part?.visible ? photos.part.id : null;
  useEffect(() => {
    api.current?.isolate(soloId || (editing && studio.solo));
  }, [editing, studio.solo, soloId]);
  useEffect(() => {
    api.current?.scale(zoom);
  }, [zoom]);
  useEffect(() => {
    if (!sketch) return;
    const render = () => draw(ink.current, d.lines);
    const o = new ResizeObserver(render);
    o.observe(ink.current);
    render();
    return () => o.disconnect();
  }, [sketch, d.lines]);
  useEffect(() => {
    function keys(e) {
      if (tracing) {
        if (e.key === "Escape") trace(false);
        return;
      }
      if (e.key === "Escape") {
        photos.place(false);
        setModal("");
        setMenu(false);
        setFull(false);
        open(false);
      }
      if (modal || /INPUT|SELECT|TEXTAREA/.test(e.target.tagName)) return;
      if ((e.metaKey || e.ctrlKey) && e.key.toLowerCase() === "z") {
        e.preventDefault();
        if (editing) e.shiftKey ? studio.redo() : studio.undo();
        else e.shiftKey ? redo() : undo();
      }
    }
    window.addEventListener("keydown", keys);
    return () => window.removeEventListener("keydown", keys);
  });
  const changeView = (v) => {
    api.current?.view(v);
    setView(v);
    setMenu(false);
  };
  function reset() {
    changeView("Perspective");
    setZoom(100);
    setPan(false);
  }
  function select(t) {
    if (t === "Sketch" || sketch) reset();

    photos.place(false);
    photos.isolate(false);
    setTab(t);
    open(true);
    setMenu(false);
    document.querySelector(".panel").scrollTop = 0;
  }
  function start(list) {
    setProjects(list);
    past.current = [];
    future.current = [];
    prev.current = {};
    setModal("");
    reset();
    setPart(0);
    pick(library(list[0])[0].id);
    setFlat(true);
    setTab("Materials");
    open(false);
  }
  function show(name) {
    setModal(name);
    setColorway(name === "New project" ? "Original" : d.colorway);
    setTitle(name === "New project" ? "" : d.name);
    choose(d.category);
    setStyle(categories[d.category].style);
    setMenu(false);
  }
  function adjust(n) {
    setZoom((z) => Math.max(40, Math.min(240, z + n)));
  }
  function point(e) {
    const b = ink.current.getBoundingClientRect(),
      s = Math.min(b.width / 900, b.height / 684);
    return [
      (e.clientX - b.left - b.width / 2) / s,
      (e.clientY - b.top - b.height / 2) / s,
    ];
  }
  function down(e) {
    if (drag.current || stroke.current) return;
    setMenu(false);
    e.target.setPointerCapture(e.pointerId);
    if (sketch)
      stroke.current = { ...sk, points: [point(e)], pointer: e.pointerId };
    else
      drag.current = {
        x: e.clientX,
        y: e.clientY,
        move: 0,
        pointer: e.pointerId,
        pan: pan || e.shiftKey || e.button !== 0,
      };
  }
  function move(e) {
    const a = drag.current,
      l = stroke.current;
    if (l?.pointer === e.pointerId) {
      l.points.push(point(e));
      draw(ink.current, [...d.lines, l]);
    }
    if (a?.pointer !== e.pointerId) return;
    const dx = e.clientX - a.x,
      dy = e.clientY - a.y;
    a.x = e.clientX;
    a.y = e.clientY;
    a.move += Math.hypot(dx, dy);
    if (a.move > 2) {
      api.current?.move(dx, dy, a.pan);
      if (!a.pan) setView("Custom");
    }
  }
  function up(e) {
    const a = drag.current;
    if (stroke.current?.pointer === e.pointerId) {
      update({ lines: [...d.lines, stroke.current] });
      stroke.current = null;
    }
    if (a?.pointer !== e.pointerId) return;
    if (a.move < 4 && editing) {
      const hit = api.current?.hit(e.clientX, e.clientY, true);
      if (/^pu[0-9]+$/.test(hit)) studio.pick(+hit.slice(2));
    }
    if (a.move < 4 && photoTab) {
      photos.onHit(
        api.current?.hit(
          e.clientX,
          e.clientY,
          photos.placing ? "surface" : true,
          photos.part?.id,
        ),
      );
    }
    if (a.move < 4 && tab === "Parts") {
      const hit = api.current?.hit(e.clientX, e.clientY, true);
      if (hit) {
        pick(hit);
        open(true);
      }
    }
    if (a.move < 4 && tab === "Materials") {
      const p = api.current?.hit(e.clientX, e.clientY);
      if (p != null && p < parts.length) {
        setPart(p);
        open(true);
      }
    }
    drag.current = null;
  }
  async function exportFile(ext) {
    setBusy(true);
    try {
      let blob;
      if (ext === "pdf") blob = (await import("./tech")).techPack(d);
      else if (ext === "dxf")
        blob = new Blob([dxf(d, soloId)], { type: "application/dxf" });
      else if (ext === "png") {
        await api.current.waitForArt();
        const c = document.createElement("canvas"),
          source = canvas.current;
        c.width = source.width;
        c.height = source.height;
        const ctx = c.getContext("2d");
        ctx.fillStyle = "#f7f7fa";
        ctx.fillRect(0, 0, c.width, c.height);
        ctx.globalAlpha = sketch ? sk.opacity / 100 : 1;
        ctx.drawImage(source, 0, 0);
        if (sketch) {
          ctx.globalAlpha = 1;
          ctx.drawImage(ink.current, 0, 0, c.width, c.height);
        }
        blob = await new Promise((resolve) => c.toBlob(resolve));
      } else if (ext === "glb") blob = await api.current.file();
      else blob = new Blob([JSON.stringify(d)], { type: "application/json" });
      download(
        blob,
        d.name +
          (soloId && ["png", "glb", "dxf"].includes(ext)
            ? " - " + photos.part.type
            : "") +
          (sizeLabel(d) ? " - " + sizeLabel(d).replace(/\.$/, "") : "") +
          "." +
          ext,
      );
      setModal("");
    } catch (e) {
      console.error(e);
      setError("Export failed. Try another format or reload this project.");
    } finally {
      setBusy(false);
    }
  }
  const pointer = {
    onPointerDown: down,
    onPointerMove: move,
    onPointerUp: up,
    onPointerCancel: () => {
      drag.current = null;
      stroke.current = null;
      if (sketch) draw(ink.current, d.lines);
    },
  };
  return (
    <main
      className={editing ? "puStudio" : full ? "full" : ""}
      onDragOver={(e) => {
        if (e.dataTransfer.types.includes("Files")) {
          e.preventDefault();
          if (!editing && !modal && !tracing) drop(true);
        }
      }}
      onDragLeave={(e) => {
        if (!e.currentTarget.contains(e.relatedTarget)) drop(false);
      }}
      onDrop={(e) => {
        e.preventDefault();
        drop(false);
        if (!e.dataTransfer.files.length || editing || modal || tracing) return;
        select("Photo parts");
        photos.add(e.dataTransfer.files);
      }}
    >
      {dropping && (
        <div className="dropMask">
          <FileImage size={36} />
          <b>Drop to add as {photos.type.toLowerCase()}</b>
        </div>
      )}
      {tracing && photos.part && (
        <TraceEditor
          p={photos.part}
          cancel={() => trace(false)}
          save={(loops) => {
            photos.edit({ loops });
            trace(false);
          }}
        />
      )}
      {editing ? (
        <StudioHeader
          studio={studio}
          exit={() => leaveStudio()}
          apply={() => leaveStudio(true)}
        />
      ) : (
        <header>
          <div className="brand" title="Shoe Baby Design Lab">
            <img src="/icon-192.png" alt="" />
            Shoe Baby Design Lab
          </div>
          <div className="project">
            <Btn title="Project menu" onClick={() => show("Project")}>
              {d.name}
              <ChevronDown size={15} />
            </Btn>
            <span
              title={
                saved
                  ? "Saved on this device"
                  : "Storage full. Export your design."
              }
            >
              <CloudCheck size={17} />
              {saved ? "Saved" : "Unsaved"}
            </span>
          </div>
          <div className="actions">
            <Btn
              title="Undo"
              icon={Undo2}
              disabled={!past.current.length}
              onClick={undo}
            />
            <Btn
              title="Redo"
              icon={Redo2}
              disabled={!future.current.length}
              onClick={redo}
            />
            <em />
            <Btn
              className="primary"
              icon={Download}
              title="Export"
              onClick={() => show("Export")}
            >
              Export
            </Btn>
          </div>
        </header>
      )}
      {!editing && (
        <nav>
          <Btn className="puEntry" icon={PenTool} onClick={beginStudio}>
            PU Studio
          </Btn>
          {Object.entries(tabs).map(([name, icon]) => (
            <Btn
              key={name}
              icon={icon}
              active={tab === name}
              onClick={() => select(name)}
            >
              {name}
            </Btn>
          ))}
          <div className="spacer" />
          <Btn icon={FolderOpen} onClick={() => show("Projects")}>
            Projects
          </Btn>
          <Btn icon={CircleHelp} onClick={() => show("Help")}>
            Help
          </Btn>
        </nav>
      )}
      <article
        className={grid ? "grid" : ""}
        onWheel={(e) => {
          if (!sketch && !sheet) adjust(e.deltaY > 0 ? -5 : 5);
        }}
        onContextMenu={(e) => e.preventDefault()}
      >
        {!ready &&
          (JSON.stringify(d) === JSON.stringify(preset()) ? (
            <img
              className="poster"
              src="/initial.webp"
              alt="Loading Terra Sandal"
            />
          ) : (
            <div className="loading">Loading design…</div>
          ))}
        <canvas
          ref={canvas}
          {...pointer}
          style={{
            cursor:
              photoTab && photos.placing ? "crosshair" : pan ? "move" : "grab",
            opacity: sketch ? sk.opacity / 100 : 1,
          }}
        />
        {photoTab && photos.placing && (
          <div className="photoPlace">Tap the shoe to attach this part</div>
        )}
        {sketch && <canvas className="ink" ref={ink} {...pointer} />}
        {sheet && <Sheet d={d} id={id} show={show} open={() => open(true)} />}
        {editing ? (
          <StudioTools {...{ studio, adjust, zoom, reset }} />
        ) : (
          <div className="top">
            <div className="flex viewgroup">
              <Btn
                className="float preset"
                title="Category presets"
                onClick={() => show("Category presets")}
                icon={LayoutGrid}
              >
                {d.category}
                <ChevronDown />
              </Btn>
              {sheet ? null : !sketch ? (
                <div className="dropdown">
                  <Btn
                    icon={Box}
                    className="float"
                    onClick={() => setMenu(!menu)}
                  >
                    {view}
                    <ChevronDown size={15} />
                  </Btn>
                  {menu && (
                    <div className="menu float">
                      {Object.keys(views).map((v) => (
                        <Btn key={v} onClick={() => changeView(v)}>
                          {v}
                          {view === v && <Check size={15} />}
                        </Btn>
                      ))}
                    </div>
                  )}
                </div>
              ) : (
                <Btn
                  className="float"
                  icon={sk.erase ? Trash2 : PencilLine}
                  onClick={() => open(true)}
                >
                  {sk.erase ? "Eraser" : "Sketch"}
                </Btn>
              )}
            </div>
            <div className="flex">
              <Btn
                title="Toggle grid"
                active={grid}
                className="float"
                icon={Grid2x2}
                onClick={() => setGrid(!grid)}
              />
              <Btn
                className="float"
                title={full ? "Exit full screen" : "Full screen"}
                icon={full ? Minimize : Maximize}
                onClick={() => setFull(!full)}
              />
            </div>
          </div>
        )}
        {!editing && !sketch && !sheet && (
          <>
            {" "}
            <Btn
              title="Design review"
              className={"float reviewBtn " + (warnings.length ? "issue" : "")}
              icon={warnings.length ? TriangleAlert : BadgeCheck}
              onClick={() => show("Design review")}
            >
              {warnings.length
                ? warnings.length + " to review"
                : "$" + cost.toFixed(2)}
            </Btn>
          </>
        )}
        {!editing && !sketch && !sheet && (
          <>
            <div className="axes">
              <svg viewBox="-10 -10 100 100" fill="currentColor">
                {[
                  ["Y", 40, 13, "#47a17d"],
                  ["X", 68, 53, "var(--green)"],
                  ["Z", 13, 56, "#6486ec"],
                ].map(([name, x, y, c]) => (
                  <g key={name} fill={c}>
                    <path
                      stroke={c}
                      strokeWidth="2"
                      d={"M40 41L" + x + " " + y}
                    />
                    <circle cx={x} cy={y} r="3" />
                    <text
                      x={x + (x - 40) * 0.32}
                      y={y + (y - 40) * 0.36 + 4}
                      textAnchor="middle"
                    >
                      {name}
                    </text>
                  </g>
                ))}
                <circle cx="40" cy="40" r="4" fill="#838692" />
              </svg>
            </div>
            <div className="toolbar float">
              <Btn
                icon={Orbit}
                active={!pan}
                title="Orbit"
                onClick={() => setPan(false)}
              />
              <Btn
                icon={Hand}
                active={pan}
                title="Pan"
                onClick={() => setPan(true)}
              />
              <em />
              <Btn icon={Minus} title="Zoom out" onClick={() => adjust(-10)} />
              <Btn onClick={() => setZoom(100)} title="Reset zoom">
                {zoom}%
              </Btn>
              <Btn icon={Plus} title="Zoom in" onClick={() => adjust(10)} />
              <em />
              <Btn icon={Scan} title="Fit to view" onClick={reset} />
            </div>
          </>
        )}
      </article>
      {editing && <Contour studio={studio} length={preview.length} />}
      <div
        className={editing ? "studioSide" : "panel " + (panel ? "open" : "")}
      >
        {editing ? (
          <StudioPanel d={preview} original={d} studio={studio} />
        ) : photoTab ? (
          <PhotoPanel
            d={d}
            update={update}
            photos={photos}
            close={() => open(false)}
            trace={() => trace(true)}
          />
        ) : tab === "Parts" ? (
          <PartsPanel
            {...{ d, update, id, pick, flat, setFlat, show }}
            beginStudio={beginStudio}
            close={() => open(false)}
          />
        ) : (
          <Panel
            {...{ tab, d, part, setPart, sk, setSk, update }}
            beginStudio={beginStudio}
            close={() => open(false)}
          />
        )}
      </div>
      {modal && (
        <div className="shade" onClick={() => !busy && setModal("")}>
          <div
            className={"dialog " + (modal === "Design review" ? "big" : "")}
            role="dialog"
            aria-label={modal}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="heading">
              <h2>{modal}</h2>
              <Btn
                title="Close"
                icon={X}
                onClick={() => setModal("")}
                disabled={busy}
              />
            </div>
            {modal === "Category presets" ? (
              <Categories
                d={d}
                choose={(cat) => {
                  const data = replaceCategory(d, cat);
                  update(data);
                  setModal("");
                  pick(library(data)[0].id);
                  document.querySelector(".panel").scrollTop = 0;
                  setPart(0);
                  reset();
                }}
              />
            ) : modal === "Design review" ? (
              <Review d={d} download={() => exportFile("pdf")} />
            ) : modal === "Export" ? (
              <>
                <p>
                  {busy
                    ? "Preparing download…"
                    : d.name +
                      " · " +
                      (sketch ? "Sketch" : tab === "Last" ? "Last" : "Design")}
                </p>
                {[
                  [FileText, "Tech pack · PDF", "pdf"],
                  [Scissors, "1:1 patterns · DXF", "dxf"],
                  [FileImage, "PNG image", "png"],
                  [Box, "GLB model", "glb"],
                  [FileJson, "Design data", "json"],
                ].map(([Icon, name, ext]) => (
                  <Btn
                    key={ext}
                    icon={Icon}
                    className="wide border"
                    disabled={busy || (!ready && ["png", "glb"].includes(ext))}
                    onClick={() => exportFile(ext)}
                  >
                    {name}
                  </Btn>
                ))}
                <p>
                  {soloId && (
                    <>
                      <b>Part only · {photos.part.type}</b>
                      <br />
                      PNG, GLB and DXF export the selected part. PDF and JSON
                      keep the whole design.
                      <br />
                    </>
                  )}
                  {sizeLabel(d) && <b>{sizeLabel(d)} · </b>}PDF and DXF include{" "}
                  {d.run
                    ? (nearby(d).length || 3) + " graded sizes"
                    : "the current size"}{" "}
                  in mm. Print at actual size and verify draft patterns before
                  cutting. PNG and GLB use the 3D view.
                </p>
                {sketch && (
                  <p>
                    Sketch marks are included in the PNG and design data only.
                  </p>
                )}
              </>
            ) : modal === "Help" ? (
              <>
                <p>
                  Drag to orbit, Shift-drag to pan, and scroll to zoom. Use Fit
                  to view to reset the camera.
                </p>
                <p>
                  Open Photo parts to import a photo, edit the cut line and set
                  its dimensions. Click Place on footwear and tap the shoe to
                  attach it. In PU Studio, drag the panel points or move the
                  filled shape. Apply to footwear saves it to the active
                  project. Save upper keeps a reusable copy in this browser.
                  Choose a category above the model. Use Parts to customize
                  pieces, compare 2D and 3D, and review costs. Select a style
                  template in Upper. Adjust the footbed in Last and build the
                  heel in Sole. In Materials, click a part of the model to
                  recolor it.
                </p>
                <p>
                  Sketch is a 2D layer over the perspective view. Use Ctrl or ⌘
                  + Z to undo and add Shift to redo.
                </p>
                <p>
                  Projects save automatically in this browser. Duplicate a
                  project before exploring a new version. GLB exports the
                  current 3D form in meters.
                </p>
              </>
            ) : modal === "Projects" ? (
              <>
                <Btn
                  className="primary wide"
                  icon={Plus}
                  onClick={() => show("New project")}
                >
                  New project
                </Btn>
                <p>Saved on this device</p>
                {projects.map((p, i) => (
                  <div className="row" key={i}>
                    <Btn
                      icon={i === 0 ? Check : Box}
                      onClick={() =>
                        start([p, ...projects.filter((_, j) => i !== j)])
                      }
                    >
                      {p.name}
                    </Btn>
                    {i > 0 && (
                      <Btn
                        icon={Trash2}
                        title="Delete project"
                        onClick={() => {
                          if (confirm("Delete " + p.name + "?"))
                            setProjects(projects.filter((_, j) => i !== j));
                        }}
                      />
                    )}
                  </div>
                ))}
              </>
            ) : (
              <>
                <form
                  onSubmit={(e) => {
                    e.preventDefault();
                    if (!title.trim()) return;
                    if (modal === "Project") {
                      update({
                        name: title.trim(),
                        colorway: colorway.trim() || "Original",
                      });
                      setModal("");
                    } else
                      start([
                        {
                          ...preset(category, style),
                          name: title.trim(),
                          colorway: colorway.trim() || "Original",
                        },
                        ...projects,
                      ]);
                  }}
                >
                  <strong>Project name</strong>
                  <input
                    required
                    maxLength={32}
                    autoFocus
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder="Untitled design"
                  />
                  <strong>Colorway</strong>
                  <input
                    aria-label="Colorway"
                    value={colorway}
                    maxLength={24}
                    onChange={(e) => setColorway(e.target.value)}
                    placeholder="Original"
                  />
                  {modal === "New project" && (
                    <>
                      <Select
                        label="Category"
                        options={categoryNames}
                        value={category}
                        onChange={(v) => {
                          choose(v);
                          setStyle(categories[v].style);
                        }}
                      />
                      <Select
                        label="Style template"
                        value={style}
                        options={allowed(category)}
                        onChange={setStyle}
                      />
                    </>
                  )}
                  <Btn
                    className="primary wide"
                    icon={Save}
                    disabled={!title.trim()}
                  >
                    {modal === "Project" ? "Save details" : "Create project"}
                  </Btn>
                </form>
                {modal === "Project" && (
                  <>
                    <Btn
                      className="wide border"
                      icon={Copy}
                      onClick={() =>
                        start([{ ...d, name: d.name + " copy" }, ...projects])
                      }
                    >
                      Duplicate project
                    </Btn>
                    <Btn
                      className="wide border"
                      icon={FolderOpen}
                      onClick={() => show("Projects")}
                    >
                      All projects
                    </Btn>
                  </>
                )}
              </>
            )}
          </div>
        </div>
      )}
      {error && (
        <button className="error" onClick={() => setError("")}>
          {error} ×
        </button>
      )}
    </main>
  );
}
createRoot(document.getElementById("root")).render(<App />);

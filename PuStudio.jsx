import { SizePicker } from "./SizePicker";
import React, { useState, useRef } from "react";
import {
  ArrowLeft,
  Check,
  ImagePlus,
  PenTool,
  Plus,
  Trash2,
  Undo2,
  Redo2,
  Minus,
  Scan,
  BookmarkPlus,
  Layers,
  Box,
  RotateCcw,
  ArrowUp,
  ArrowDown,
} from "lucide-react";
import { Btn } from "./controls";
import {
  outline,
  reshape,
  movePanel,
  crossPanels,
  templatesPU,
  upperTemplate,
  puPalette,
  finishesPU,
  newPanel,
} from "./pu";
import { studSize, preset, categoryNames, puCategories } from "./workshop";
import "./pu.css";

const shelfKey = "shoebaby.uppers.v1";
function readShelf() {
  try {
    return JSON.parse(localStorage.getItem(shelfKey)) || [];
  } catch {
    return [];
  }
}
export function useStudio() {
  const [draft, setDraft] = useState(null),
    [index, select] = useState(0),
    [solo, isolate] = useState(false);
  const [mirror, setMirror] = useState(false);
  const before = useRef([]),
    after = useRef([]),
    last = useRef(null);
  const active = draft?.panels[index] || draft?.panels[0];
  function start(d) {
    before.current = [];
    after.current = [];
    last.current = null;
    select(0);
    isolate(false);
    setMirror(false);
    setDraft(d.pu || upperTemplate());
  }
  function change(next, group) {
    if (!group || group !== last.current)
      before.current = [...before.current.slice(-39), draft];
    after.current = [];
    last.current = group;
    setDraft(next);
  }
  function edit(changes, group) {
    change(
      {
        ...draft,
        panels: draft.panels.map((p) =>
          p === active ? { ...p, ...changes } : p,
        ),
      },
      group,
    );
  }
  function load(next, fit) {
    const keep = fit === undefined;
    change({
      ...next,
      fit: keep ? draft.fit : fit,
      sizeChoice: keep ? draft.sizeChoice : null,
    });
    select(0);
    setMirror(false);
  }
  function pick(i) {
    select(i);
    setMirror(false);
    last.current = null;
  }
  function travel(src, dst) {
    if (!src.current.length) return;
    const next = src.current.pop();
    dst.current.push(draft);
    pick(Math.min(index, next.panels.length - 1));
    setDraft(next);
  }
  return {
    draft,
    start,
    stop: () => setDraft(null),
    load,
    index,
    pick,
    active,
    change,
    edit,
    solo,
    isolate,
    mirror,
    setMirror,
    undo: () => travel(before, after),
    redo: () => travel(after, before),
    canUndo: !!before.current.length,
    canRedo: !!after.current.length,
  };
}
export function StudioHeader({ studio, apply, exit }) {
  return (
    <header className="puHeader">
      <div className="flex">
        <Btn title="Cancel upper design" icon={ArrowLeft} onClick={exit} />
        <div className="brand">
          <PenTool /> PU Upper Studio
        </div>
      </div>
      <div className="actions">
        <Btn
          icon={Undo2}
          title="Undo upper edit"
          disabled={!studio.canUndo}
          onClick={studio.undo}
        />
        <Btn
          icon={Redo2}
          title="Redo upper edit"
          disabled={!studio.canRedo}
          onClick={studio.redo}
        />
        <em />
        <Btn
          title="Apply to footwear"
          className="primary"
          icon={Check}
          onClick={apply}
        >
          Apply<span> to footwear</span>
        </Btn>
      </div>
    </header>
  );
}
export function StudioTools({ studio, reset, adjust, zoom }) {
  return (
    <div className="top puTools">
      <div className="float flex">
        <Btn
          icon={Box}
          active={!studio.solo}
          onClick={() => studio.isolate(false)}
        >
          On footwear
        </Btn>
        <Btn
          icon={Layers}
          active={studio.solo}
          onClick={() => studio.isolate(true)}
        >
          Upper only
        </Btn>
      </div>
      <div className="float flex">
        <Btn title="Zoom out" icon={Minus} onClick={() => adjust(-10)} />
        <span>{zoom}%</span>
        <Btn title="Zoom in" icon={Plus} onClick={() => adjust(10)} />
        <Btn icon={Scan} title="Fit to view" onClick={reset} />
      </div>
    </div>
  );
}
export function Contour({ studio, length }) {
  const { draft, active, edit, mirror, setMirror } = studio;
  const svg = useRef(null),
    drag = useRef(null);
  function point(e) {
    const p = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM().inverse(),
    );
    return (p.y - 8) / 168;
  }
  function begin(e, key, i) {
    e.preventDefault();
    svg.current.setPointerCapture(e.pointerId);
    drag.current = { key, i, p: active, start: point(e) };
  }
  function move(e) {
    const g = drag.current;
    if (!g) return;
    const diff = point(e) - g.start;
    edit(
      g.key
        ? reshape(g.p, g.key, g.i, g.p[g.key][g.i] + diff, mirror)
        : movePanel(g.p, diff),
      g,
    );
  }
  function toggle() {
    if (!mirror) {
      const reflect = (row) => [row[0], row[1], row[2], row[1], row[0]];
      edit({ front: reflect(active.front), back: reflect(active.back) });
    }
    setMirror(!mirror);
  }
  return (
    <div className="contour">
      <div className="contourTitle">
        <b>Panel outline</b>
        <span>Drag points to shape · Drag fill to move</span>
        <label className="check">
          <input type="checkbox" checked={mirror} onChange={toggle} />
          Symmetry
        </label>
      </div>
      <div className="board">
        <svg
          ref={svg}
          viewBox="-18 0 536 176"
          onPointerMove={move}
          onPointerUp={() => (drag.current = null)}
          onPointerCancel={() => (drag.current = null)}
        >
          {Array.from({ length: 5 }, (_, i) => (
            <line
              key={i}
              x1={i * 125}
              x2={i * 125}
              y1="8"
              y2="163"
              stroke="var(--line)"
              strokeDasharray="4 5"
            />
          ))}
          {draft.panels.map((p, i) => (
            <polygon
              key={i}
              points={outline(p)
                .map(([x, y]) => [500 * x, 8 + y * 168].join(","))
                .join(" ")}
              fill={p.color}
              fillOpacity={active === p ? 0.47 : 0.1}
              stroke="var(--green)"
              strokeOpacity={active === p ? 1 : 0.4}
              strokeWidth={active === p ? 2 : 1}
              style={{ cursor: active === p ? "move" : "pointer" }}
              onPointerDown={(e) => (active === p ? begin(e) : studio.pick(i))}
            />
          ))}
          {["front", "back"].map((k) =>
            active[k].map((v, i) => (
              <circle
                key={k + i}
                aria-label={k + " point " + (i + 1)}
                tabIndex={0}
                role="slider"
                aria-valuenow={Math.round(v * 100)}
                onKeyDown={(e) => {
                  if (e.key === "ArrowUp" || e.key === "ArrowDown") {
                    e.preventDefault();
                    edit(
                      reshape(
                        active,
                        k,
                        i,
                        v + (e.key === "ArrowDown" ? 1 : -1) / length,
                        mirror,
                      ),
                    );
                  }
                }}
                onPointerDown={(e) => begin(e, k, i)}
                cx={i * 125}
                cy={8 + 168 * v}
                r="6.5"
                fill="var(--cream)"
                stroke="var(--green)"
                strokeWidth="2.5"
                style={{ cursor: "ns-resize" }}
              />
            )),
          )}
        </svg>
        <small>TOE</small>
        <small>HEEL</small>
      </div>
    </div>
  );
}
function Shelf({ studio }) {
  const [items, setItems] = useState(readShelf),
    [editing, setEditing] = useState(false),
    [name, setName] = useState(""),
    [error, setError] = useState(false);
  function write(next) {
    try {
      localStorage.setItem(shelfKey, JSON.stringify(next));
      setItems(next);
      setEditing(false);
      setName("");
      setError(false);
    } catch {
      setError(true);
    }
  }
  return (
    <section className="puShelf">
      <div className="row">
        <strong>Saved uppers</strong>
        <Btn icon={BookmarkPlus} onClick={() => setEditing(!editing)}>
          {editing ? "Cancel" : "Save upper"}
        </Btn>
      </div>
      {editing && (
        <form
          className="flex"
          onSubmit={(e) => {
            e.preventDefault();
            if (name.trim())
              write([
                {
                  name: name.trim(),
                  pu: { name: studio.draft.name, panels: studio.draft.panels },
                },
                ...items,
              ]);
          }}
        >
          <input
            placeholder="Upper name"
            required
            maxLength={30}
            value={name}
            onChange={(e) => setName(e.target.value)}
          />
          <Btn className="primary">Save</Btn>
        </form>
      )}
      {error && <p>Browser storage is full or unavailable.</p>}
      {!items.length && !editing && (
        <p>Save a design here to use it on another pair.</p>
      )}
      {items.map((item, i) => (
        <div key={i} className="row">
          <Btn onClick={() => studio.load(item.pu)}>
            <i style={{ background: item.pu.panels[0].color }} />
            {item.name}
          </Btn>
          <Btn
            icon={Trash2}
            title="Delete saved upper"
            onClick={() => {
              if (confirm("Delete " + item.name + " from saved uppers?"))
                write(items.filter((_, j) => j !== i));
            }}
          />
        </div>
      ))}
    </section>
  );
}
function Artwork({ p, edit }) {
  const [error, warn] = useState("");
  const input = useRef(),
    gesture = useRef();
  async function upload(e) {
    const file = e.target.files[0];
    if (!file) return;
    e.target.value = "";
    try {
      if (
        !["image/png", "image/jpeg", "image/webp"].includes(file.type) ||
        file.size > 16 * 1024 * 1024
      )
        throw Error();
      const image = await createImageBitmap(file);
      const c = document.createElement("canvas");
      c.width = c.height = 512;
      const factor = 498 / Math.max(image.width, image.height);
      const w = image.width * factor,
        h = image.height * factor;
      c.getContext("2d").drawImage(image, (512 - w) / 2, (512 - h) / 2, w, h);
      image.close();
      edit({
        art: {
          src: c.toDataURL("image/webp", 0.92),
          scale: 0.16,
          across: 0.5,
          along: 0.5,
          angle: 0,
        },
      });
      warn("");
    } catch {
      warn("Use a PNG, JPEG or WebP file under 16 MB.");
    }
  }
  return (
    <section className="puArt">
      <strong>Panel artwork</strong>
      <input
        hidden
        ref={input}
        type="file"
        aria-label="Upload artwork"
        accept="image/png,image/jpeg,image/webp"
        onChange={upload}
      />
      <div className="flex">
        {p.art && <img alt="" src={p.art.src} />}
        <Btn
          icon={ImagePlus}
          className="border wide"
          onClick={() => input.current.click()}
        >
          {p.art ? "Replace image" : "Add logo or artwork"}
        </Btn>
        {p.art && (
          <Btn
            icon={Trash2}
            title="Remove artwork"
            onClick={() => edit({ art: null })}
          />
        )}
      </div>
      {error && <p>{error}</p>}
      {p.art &&
        [
          ["scale", "Size", 3, 60],
          ["across", "Across foot", 5, 95],
          ["along", "Toe to heel", 0, 100],
          ["angle", "Rotation", -180, 180],
        ].map(([k, title, min, max]) => {
          const factor = k === "angle" ? 1 : 100,
            v = Math.round(p.art[k] * factor);
          return (
            <label key={k} className="range">
              <span>
                {title}
                <output>
                  {v}
                  {factor === 1 ? "°" : "%"}
                </output>
              </span>
              <input
                type="range"
                min={min}
                max={max}
                value={v}
                aria-label={title}
                style={{ "--fill": ((v - min) * 100) / (max - min) + "%" }}
                onPointerDown={() => (gesture.current = {})}
                onPointerUp={() => (gesture.current = null)}
                onChange={(e) =>
                  edit(
                    { art: { ...p.art, [k]: +e.target.value / factor } },
                    gesture.current,
                  )
                }
              />
            </label>
          );
        })}
    </section>
  );
}
export function StudioPanel({ studio, d, original }) {
  const { draft, index, active: p, pick, load, change, edit } = studio;
  const panels = draft.panels;
  const gesture = useRef(null);
  function reorder(step) {
    const list = panels.slice();
    list.splice(index, 1);
    list.splice(index + step, 0, p);
    change({ ...draft, panels: list });
    pick(index + step);
  }
  function range(name, value, min, max, step, set, unit = "mm") {
    return (
      <label className="range">
        <span>
          {name}
          <output>
            {value} {unit}
          </output>
        </span>
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          aria-label={name}
          style={{ "--fill": ((value - min) * 100) / (max - min) + "%" }}
          onPointerDown={() => (gesture.current = {})}
          onPointerUp={() => (gesture.current = null)}
          onChange={(e) => edit(set(+e.target.value), gesture.current)}
        />
      </label>
    );
  }
  const center = (Math.max(...p.back) + Math.min(...p.front)) / 2;
  const width = Math.round((p.back[2] - p.front[2]) * d.length);
  function resize(v) {
    const factor = v / width,
      front = [],
      back = [];
    p.front.forEach((a, i) => {
      const c = (a + p.back[i]) / 2,
        half = Math.max(
          0.028,
          Math.min(c - 0.07, 0.92 - c, ((p.back[i] - a) * factor) / 2),
        );
      front.push(c - half);
      back.push(c + half);
    });
    return { front, back };
  }
  return (
    <aside className="puPanel">
      <section>
        <div className="row">
          <h2>Upper design</h2>
          <Btn
            title="Reset upper"
            icon={RotateCcw}
            onClick={() => load(original.pu || upperTemplate(), null)}
          />
        </div>
        <strong>Footwear presets</strong>
        <div className="puTemplates puFits">
          {puCategories.map((cat) => {
            const i = categoryNames.indexOf(cat);
            return (
              <Btn
                key={cat}
                active={draft.fit === cat}
                onClick={() => load(preset(cat).pu, cat)}
              >
                <img
                  alt=""
                  src={
                    window.images?.categories?.[i] || "/category" + i + ".webp"
                  }
                />
                {cat}
              </Btn>
            );
          })}
        </div>
        {draft.fit ? (
          <div className="row puFitInfo">
            <span>
              {d.length} mm last · {d.heel} mm heel
            </span>
            <Btn className="border" onClick={() => load(draft, null)}>
              Keep current fit
            </Btn>
          </div>
        ) : (
          <p>Choose a preset to change the upper, sole and size.</p>
        )}
        <SizePicker
          key={d.category}
          d={d}
          choose={(sizeChoice) => change({ ...draft, sizeChoice })}
        />
      </section>
      <section>
        <strong>Upper templates</strong>
        <div className="puTemplates">
          {templatesPU.map((name, i) => (
            <Btn
              key={name}
              active={draft.name === name}
              onClick={() => load(upperTemplate(name))}
            >
              <img src={window.images?.pu?.[i] || "/pu" + i + ".webp"} alt="" />
              {name}
            </Btn>
          ))}
        </div>
        <p>
          {d.style === "Closed shoe"
            ? "Panels wrap over your closed shoe."
            : "These change just the upper on the previewed pair."}
        </p>
      </section>
      <section>
        <div className="row">
          <strong>Panels</strong>
          <Btn
            icon={Plus}
            disabled={panels.length >= 4}
            onClick={() => {
              change({
                ...draft,
                panels: [...panels, newPanel(panels.length)],
              });
              pick(panels.length);
            }}
          >
            Add panel
          </Btn>
        </div>
        <div className="puLayers">
          {panels.map((q, j) => (
            <Btn
              key={j}
              active={p === q}
              title={"Panel " + (j + 1)}
              onClick={() => pick(j)}
            >
              <i style={{ background: q.color }} />
              {j + 1}
            </Btn>
          ))}
          <div className="spacer" />
          <Btn
            title="Move layer down"
            icon={ArrowDown}
            disabled={index === 0}
            onClick={() => reorder(-1)}
          />
          <Btn
            title="Move layer up"
            icon={ArrowUp}
            disabled={index === panels.length - 1}
            onClick={() => reorder(1)}
          />
          <Btn
            title="Remove panel"
            icon={Trash2}
            disabled={panels.length === 1}
            onClick={() => {
              change({ ...draft, panels: panels.filter((q) => q !== p) });
              pick(Math.max(0, index - 1));
            }}
          />
        </div>
        {panels.length === 2 && (
          <Btn
            className="border wide crossButton"
            onClick={() => load(crossPanels(draft))}
          >
            Cross these two straps
          </Btn>
        )}
      </section>
      <section>
        <strong>PU finish</strong>
        <div className="puFinishes">
          {finishesPU.map((name) => (
            <Btn
              className="border"
              active={p.finish === name}
              key={name}
              onClick={() => edit({ finish: name })}
            >
              {name}
            </Btn>
          ))}
        </div>
        <div className="row puColor">
          <strong>Panel color</strong>
          <label>
            {p.color.toUpperCase()}
            <input
              type="color"
              aria-label="Panel color"
              value={p.color}
              onChange={(e) => edit({ color: e.target.value })}
            />
          </label>
        </div>
        <div className="puColors">
          {puPalette.map((color) => (
            <button
              key={color}
              title={color}
              aria-label={color}
              style={{ background: color }}
              className={color === p.color ? "chosen" : ""}
              onClick={() => edit({ color })}
            />
          ))}
        </div>
      </section>
      <section>
        <strong>Shape & fit</strong>
        {range(
          "Position from toe",
          Math.round(center * d.length),
          Math.round((center + 0.07 - Math.min(...p.front)) * d.length),
          Math.round((center + 0.92 - Math.max(...p.back)) * d.length),
          1,
          (v) => movePanel(p, v / d.length - center),
        )}
        {range(
          "Center width",
          width,
          Math.ceil(d.length * 0.056),
          Math.round(d.length * 0.68),
          1,
          resize,
        )}
        {range(
          "Texture size",
          p.textureSize ?? 100,
          25,
          300,
          5,
          (textureSize) => ({ textureSize }),
          "%",
        )}
        {range("Padding", p.pad, 0, 6, 0.5, (pad) => ({ pad }))}
      </section>
      <Artwork key={index} p={p} edit={edit} />
      <section>
        <strong>Details</strong>
        {["stitch", "piping", "studs"].map((k, i) => (
          <div key={k} className="row detail">
            <label className="check">
              <input
                type="checkbox"
                checked={p[k]}
                onChange={() => edit({ [k]: !p[k] })}
              />
              {["Edge stitching", "Rolled piping", "Gold studs"][i]}
            </label>
            {k === "stitch" && p.stitch && (
              <input
                type="color"
                aria-label="Thread color"
                value={p.thread}
                onChange={(e) => edit({ thread: e.target.value })}
              />
            )}
          </div>
        ))}
        {p.studs &&
          range("Stud diameter", studSize(d, p), 1, 12, 0.1, (studSize) => ({
            studSize,
          }))}
        {range("Seam allowance", p.seam ?? 3, 0, 10, 0.5, (seam) => ({ seam }))}
      </section>
      <Shelf studio={studio} />
    </aside>
  );
}

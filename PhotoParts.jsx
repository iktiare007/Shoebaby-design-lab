import React, { useState, useRef } from "react";
import {
  ImagePlus,
  Copy,
  Eye,
  EyeOff,
  Trash2,
  Check,
  X,
  ScanLine,
  LocateFixed,
  Undo2,
  Link2,
  Unlink,
  PenTool,
} from "lucide-react";
import { Btn, Select } from "./controls";
import { Field } from "./PartsEditor";
import {
  frame,
  photoTypes,
  newPhoto,
  readPhoto,
  validShape,
  photoDefaults,
} from "./photos";
import { round, clamp } from "./workshop";
import "./photos.css";

const uid = () =>
  "photo-" + crypto.getRandomValues(new Uint32Array(3)).join("-");
export function usePhotos(d, update, changeView) {
  const [id, pick] = useState(null),
    [type, choose] = useState(photoTypes[0]),
    [placing, place] = useState(false),
    [error, fail] = useState(""),
    [busy, wait] = useState(false);
  const [solo, isolate] = useState(false);
  const current = useRef(d);
  current.current = d;
  const part = d.photos.find((p) => p.id === id) || d.photos[0];
  function select(id) {
    pick(id);
    place(false);
    fail("");
  }
  function edit(changes) {
    update({
      photos: d.photos.map((p) => (p === part ? { ...p, ...changes } : p)),
    });
  }
  function send(assetType) {
    choose(assetType);
    if (assetType === "Sole") changeView("Bottom");
    else if (assetType === "Insole") changeView("Top");
    else changeView("Perspective");
  }
  async function add(files) {
    if (!files.length || busy) return;
    wait(true);
    fail("");
    const list = [],
      skipped = [];
    for (const file of Array.from(files)) {
      try {
        const asset = await readPhoto(file);
        list.push(newPhoto(asset, type, d, uid()));
      } catch {
        skipped.push(file.name);
      }
    }
    if (current.current === d) {
      if (list.length) {
        update({ photos: [...list, ...d.photos] });
        select(list[0].id);
        send(type);
      }
      if (skipped.length)
        fail(
          "Could not read " +
            skipped.join(", ") +
            ". Choose PNG, JPEG or WebP.",
        );
    } else
      fail("The project changed during import. Please drop the files again.");
    wait(false);
  }
  function onHit(hit) {
    if (!part) return;
    if (placing) {
      if (hit) {
        edit({
          anchor: hit,
          mount: "Surface",
          x: 0,
          z: 0,
          lift: 0,
          visible: true,
        });
        place(false);
      }
    } else if (typeof hit === "string" && hit.startsWith("photo-")) select(hit);
  }
  return {
    part,
    edit,
    select,
    placing,
    place,
    type,
    choose,
    add,
    send,
    busy,
    error,
    solo,
    isolate,
    onHit,
  };
}

export function PhotoPanel({ d, update, photos, close, trace }) {
  const {
    part: p,
    edit,
    select,
    placing,
    place,
    type,
    choose,
    add,
    send,
    busy,
    error,
  } = photos;
  const input = useRef(null);
  const number = (label, key, min, max, unit = "mm") => (
    <Field
      label={label}
      min={min}
      max={max}
      unit={unit}
      value={p[key]}
      set={(v) => {
        const result = { [key]: round(v) };
        if (p.locked && (key === "width" || key === "height")) {
          const other = key === "width" ? "height" : "width";
          result[other] = clamp(round((v * p[other]) / p[key]), 1, 500);
        }
        edit(result);
      }}
    />
  );
  return (
    <aside className="photoPanel">
      <div className="heading">
        <h2>Photo parts</h2>
        <Btn className="mobile" title="Close panel" icon={X} onClick={close} />
      </div>
      <section>
        <Select
          label="Import as"
          value={type}
          options={photoTypes}
          onChange={choose}
        />
        <input
          ref={input}
          type="file"
          multiple
          hidden
          accept="image/png,image/jpeg,image/webp"
          aria-label="Component images"
          onChange={(e) => {
            add(e.target.files);
            e.target.value = "";
          }}
        />
        <button
          className="photoDrop"
          disabled={busy}
          onClick={() => input.current.click()}
        >
          <ImagePlus />
          <b>{busy ? "Reading images…" : "Drop images or browse"}</b>
          <span>PNG, JPEG or WebP · Multiple files</span>
        </button>
        {error && <p role="alert">{error}</p>}
        {!p && (
          <p>
            Use a straight-on photo of one piece on a plain or transparent
            background. After import, check the outline and enter the measured
            size.
          </p>
        )}
      </section>
      {p && (
        <>
          <section>
            <div className="row">
              <strong>Parts · {d.photos.length}</strong>
              <div className="flex">
                <Btn
                  icon={p.visible ? Eye : EyeOff}
                  title={p.visible ? "Hide part" : "Show part"}
                  onClick={() => edit({ visible: !p.visible })}
                />
                <Btn
                  icon={Copy}
                  title="Duplicate part"
                  onClick={() => {
                    const copy = {
                      ...p,
                      id: uid(),
                      x: round(p.x + 12),
                      visible: true,
                    };
                    update({ photos: [copy, ...d.photos] });
                    select(copy.id);
                  }}
                />
                <Btn
                  icon={Trash2}
                  title="Remove part"
                  onClick={() => {
                    update({ photos: d.photos.filter((q) => q !== p) });
                    select(null);
                  }}
                />
              </div>
            </div>
            <div className="photoList">
              {d.photos.map((q, i) => (
                <button
                  key={q.id}
                  title={q.type + " " + (i + 1)}
                  aria-pressed={q === p}
                  className={q === p ? "active" : ""}
                  onClick={() => select(q.id)}
                >
                  <img src={q.asset.src} alt={q.type} />
                  {!q.visible && <EyeOff size={15} />}
                  <small>{i + 1}</small>
                </button>
              ))}
            </div>
            <div className="switch">
              <Btn
                active={!photos.solo || !p.visible}
                onClick={() => photos.isolate(false)}
              >
                On footwear
              </Btn>
              <Btn
                active={photos.solo && p.visible}
                disabled={!p.visible}
                onClick={() => {
                  photos.isolate(true);
                  place(false);
                }}
              >
                Part only
              </Btn>
            </div>
            <Select
              label="Part type"
              options={photoTypes}
              value={p.type}
              onChange={(v) => {
                edit(photoDefaults(v, d, p.asset));
                place(false);
                send(v);
              }}
            />
            <Btn icon={PenTool} className="primary wide" onClick={trace}>
              Edit outline
            </Btn>
          </section>
          <section>
            <div className="row">
              <strong>Size in mm</strong>
              <Btn
                active={p.locked}
                icon={p.locked ? Link2 : Unlink}
                title="Lock proportions"
                aria-pressed={p.locked}
                onClick={() => edit({ locked: !p.locked })}
              >
                {p.locked ? "Linked" : "Independent"}
              </Btn>
            </div>
            {number("Width", "width", 1, 500)}
            {number("Height", "height", 1, 500)}
            {number("Thickness", "depth", 0.1, 50)}
            <label className="check">
              <input
                type="checkbox"
                checked={p.scale}
                onChange={() => edit({ scale: !p.scale })}
              />
              Scale with shoe size
            </label>
            <p>
              Starting dimensions are estimates. Enter the actual flat
              measurements before cutting.
            </p>
          </section>
          <section>
            <strong>Placement</strong>
            <Btn
              active={placing}
              className="border wide"
              icon={LocateFixed}
              onClick={() => {
                photos.isolate(false);
                place(!placing);
              }}
            >
              {placing ? "Cancel placement" : "Place on footwear"}
            </Btn>
            <p>
              {placing
                ? "Tap the shoe where the center should attach."
                : "Attached to " +
                  {
                    Top: "the top of the shoe",
                    Surface: "a selected surface",
                    Sole: "the underside",
                    Insole: "the footbed",
                  }[p.mount] +
                  "."}
            </p>
            <div className="switch">
              {["Top", "Insole", "Sole"].map((m) => (
                <Btn
                  key={m}
                  active={m === p.mount}
                  onClick={() => {
                    edit({ mount: m, anchor: null, x: 0, z: 0, lift: 0 });
                    place(false);
                    send(m);
                  }}
                >
                  {m}
                </Btn>
              ))}
            </div>
            {number("Toe / heel", "x", -350, 350)}
            {number("Across", "z", -200, 200)}
            {number("Lift", "lift", -150, 150)}
            {number("Rotation", "angle", -360, 360, "°")}
            {number("Bend", "bend", -210, 210, "°")}
            <label className="number">
              Edge color
              <input
                type="color"
                value={p.color}
                onChange={(e) => edit({ color: e.target.value })}
              />
            </label>
            <Field
              label="Unit cost"
              value={p.price}
              set={(v) => edit({ price: Math.round(v * 100) / 100 })}
              max={1000}
              unit="USD"
            />
            <p>
              Visible photo parts are added to the original design. Hidden parts
              stay in the project and are omitted from the 3D model and cutting
              patterns.
            </p>
          </section>
        </>
      )}
    </aside>
  );
}

export function TraceEditor({ p, save, cancel }) {
  const [loops, set] = useState(p.loops),
    [chosen, choose] = useState(null),
    [past, remember] = useState([]),
    [error, fail] = useState("");
  const [adding, addHole] = useState(false);
  const svg = useRef(),
    drag = useRef(null);
  const ratio = p.asset.ratio,
    w = Math.min(590, 400 * ratio),
    h = w / ratio,
    x = (640 - w) / 2,
    y = (450 - h) / 2;
  const xy = ([a, b]) => [x + a * w, y + b * h];
  const path = (loop) => "M" + loop.map(xy).join("L") + "Z";
  const all = loops.map(path).join(" ");
  function point(e) {
    const a = new DOMPoint(e.clientX, e.clientY).matrixTransform(
      svg.current.getScreenCTM().inverse(),
    );
    return [clamp((a.x - x) / w, 0, 1), clamp((a.y - y) / h, 0, 1)];
  }
  function commit(next) {
    addHole(false);
    if (!validShape(next)) {
      fail("Keep the outline clear of other edges and holes.");
      return;
    }
    fail("");
    remember([...past.slice(-39), loops]);
    set(next);
    choose(null);
  }
  function remove() {
    if (chosen === null) return;
    if (loops[chosen.loop].length === 3) {
      fail("Keep at least three points.");
      return;
    }
    commit(
      loops.map((loop, k) =>
        k === chosen.loop ? loop.filter((_, i) => i !== chosen.index) : loop,
      ),
    );
  }
  function end() {
    if (!drag.current) return;
    const before = drag.current.before;
    drag.current = null;
    if (loops !== before) {
      if (validShape(loops)) {
        remember([...past.slice(-39), before]);
        fail("");
      } else {
        set(before);
        fail("Edges cannot cross. Try another point.");
      }
    }
  }
  return (
    <div
      className="shade traceShade"
      onKeyDown={(e) => {
        if (e.key === "Escape") cancel();
      }}
    >
      <div
        className="dialog traceDialog"
        role="dialog"
        aria-label="Edit outline"
      >
        <div className="heading">
          <h2>Edit outline</h2>
          <Btn icon={X} title="Cancel outline" onClick={cancel} />
        </div>
        <div className="traceTools">
          <Btn icon={ScanLine} onClick={() => commit(p.asset.trace)}>
            Auto trace
          </Btn>
          <Btn onClick={() => commit([frame])}>Full image</Btn>
          <Btn
            active={adding}
            onClick={() => {
              addHole(!adding);
              fail("");
            }}
          >
            {adding ? "Cancel hole" : "Add hole"}
          </Btn>
          {chosen?.loop > 0 ? (
            <Btn
              onClick={() => commit(loops.filter((_, k) => k !== chosen.loop))}
            >
              Remove hole
            </Btn>
          ) : (
            loops.length > 1 && (
              <Btn onClick={() => commit([loops[0]])}>Fill holes</Btn>
            )
          )}
          <div className="spacer" />
          <Btn
            icon={Undo2}
            title="Undo outline"
            disabled={!past.length}
            onClick={() => {
              addHole(false);
              set(past.at(-1));
              remember(past.slice(0, -1));
              choose(null);
              fail("");
            }}
          />
          <Btn
            icon={Trash2}
            title="Delete point"
            disabled={chosen === null}
            onClick={remove}
          />
        </div>
        <svg
          ref={svg}
          viewBox="0 0 640 450"
          onPointerMove={(e) => {
            if (!drag.current) return;
            const pos = point(e);
            set(
              loops.map((loop, k) =>
                k === drag.current.loop
                  ? loop.map((pt, i) => (i === drag.current.index ? pos : pt))
                  : loop,
              ),
            );
          }}
          onPointerUp={end}
          onPointerCancel={end}
        >
          <defs>
            <clipPath id="photoClip">
              <path d={all} clipRule="evenodd" />
            </clipPath>
          </defs>
          <image
            href={p.asset.src}
            x={x}
            y={y}
            width={w}
            height={h}
            opacity=".22"
          />
          <image
            href={p.asset.src}
            x={x}
            y={y}
            width={w}
            height={h}
            clipPath="url(#photoClip)"
          />
          <path d={all} stroke="var(--green)" strokeWidth="5" fill="none" />
          <path d={all} stroke="var(--cream)" strokeWidth="2" fill="none" />
          {loops.map((loop, k) => (
            <g key={k}>
              {loop.map((pt, i) => {
                const [a, b] = xy(pt),
                  [c, d] = xy(loop[(i + 1) % loop.length]);
                return (
                  <line
                    key={i}
                    x1={a}
                    y1={b}
                    x2={c}
                    y2={d}
                    stroke="transparent"
                    strokeWidth="16"
                    style={{ cursor: "copy" }}
                    onPointerDown={(e) => {
                      const outer = loop.slice();
                      outer.splice(i + 1, 0, point(e));
                      commit(loops.map((q, j) => (k === j ? outer : q)));
                    }}
                  />
                );
              })}
              {loop.map((pt, i) => {
                const selected = chosen?.loop === k && chosen.index === i;
                const [cx, cy] = xy(pt);
                return (
                  <circle
                    key={i}
                    cx={cx}
                    cy={cy}
                    r={selected ? 6 : 4.5}
                    stroke="var(--green)"
                    strokeWidth="2"
                    fill={selected ? "var(--lime)" : "var(--cream)"}
                    onPointerDown={(e) => {
                      svg.current.setPointerCapture(e.pointerId);
                      drag.current = { before: loops, index: i, loop: k };
                      choose({ index: i, loop: k });
                    }}
                  />
                );
              })}
            </g>
          ))}
          {adding && (
            <rect
              width="640"
              height="450"
              fill="transparent"
              style={{ cursor: "crosshair" }}
              onPointerDown={(e) => {
                const [x, y] = point(e);
                commit([
                  ...loops,
                  [
                    [x - 0.06, y - 0.06],
                    [x - 0.06, y + 0.06],
                    [x + 0.06, y + 0.06],
                    [x + 0.06, y - 0.06],
                  ],
                ]);
              }}
            />
          )}
        </svg>
        <p>
          {adding
            ? "Tap inside the outline to create an opening."
            : error ||
              "Drag points to trace the edge. Tap a line to add a point. Select a point to delete it."}
        </p>
        <div className="row">
          <b>
            {p.width} × {p.height} mm
          </b>
          <Btn icon={Check} className="primary" onClick={() => save(loops)}>
            Apply outline
          </Btn>
        </div>
      </div>
    </div>
  );
}

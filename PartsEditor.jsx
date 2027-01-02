import { SizePicker } from "./SizePicker";
import { nearby, sizeLabel } from "./sizing";
import React from "react";
import {
  ChevronDown,
  Check,
  Ruler,
  Box,
  Scissors,
  X,
  Layers,
  TriangleAlert,
  BadgeCheck,
  ArrowRight,
  FileDown,
  AlignCenter,
  Magnet,
} from "lucide-react";
import { Btn, Select } from "./controls";
import {
  categories,
  categoryNames,
  puCategories,
  library,
  checks,
  fabric,
  clamp,
  round,
  setEdit,
  sizePart,
  grade,
  applySize,
  preset,
} from "./workshop";
import { pieces, bill, total, sizes } from "./patterns";
import { materials } from "./design";

export function Field({ label, value, set, min = 0, max = 500, unit = "mm" }) {
  return (
    <label className="number">
      {label}
      <span>
        <input
          type="number"
          step="any"
          aria-label={label}
          key={value}
          defaultValue={value}
          min={min}
          max={max}
          onKeyDown={(e) => {
            if (e.key === "Enter") e.target.blur();
          }}
          onBlur={(e) => {
            const el = e.target;
            const v = el.value === "" ? value : clamp(+el.value, min, max);
            el.value = value;
            if (v !== value) set(v);
          }}
        />
        {unit}
      </span>
    </label>
  );
}
export function Categories({ d, choose }) {
  return (
    <div className="categories">
      <p>
        Choose a starting last, style and materials. This replaces the current
        setup. Undo restores it.
      </p>
      {[
        ...puCategories,
        ...categoryNames.filter((cat) => !categories[cat].upper),
      ].map((cat) => {
        const i = categoryNames.indexOf(cat);
        return (
          <Btn
            className="category"
            key={cat}
            active={d.category === cat}
            onClick={() => choose(cat)}
          >
            <img
              alt=""
              src={window.images?.categories?.[i] || "/category" + i + ".webp"}
            />
            <span>
              {cat}
              <small>{categories[cat].description}</small>
            </span>
            {cat === d.category ? <Check /> : <ArrowRight />}
          </Btn>
        );
      })}
    </div>
  );
}
export function LastFields({ d, update }) {
  const number = (label, key, min, max) => (
    <Field
      {...{ label, min, max }}
      value={d[key]}
      set={(v) => update({ [key]: round(v) })}
    />
  );
  const runRows = nearby(d);
  const resize = (length, room) => {
    const g = grade(d, (length - d.length) / d.step);
    update({
      length: g.length,
      room: round(room),
      straps: g.straps,
      edits: g.edits,
      ...(d.sizing && room === d.room
        ? { sizing: { ...d.sizing, code: null }, run: false }
        : {}),
    });
  };
  return (
    <>
      {puCategories.includes(d.category) && (
        <section>
          <SizePicker
            key={d.category}
            d={d}
            choose={(choice) => update(applySize(d, choice))}
          />
        </section>
      )}
      <section>
        <strong>Fit measurements</strong>
        <Field
          label="Foot length"
          value={round(d.length - d.room)}
          min={80}
          max={335}
          set={(n) => resize(n + d.room, d.room)}
        />
        <Field
          label="Growing room"
          value={d.room}
          min={0}
          max={25}
          set={(n) => resize(d.length - d.room + n, n)}
        />
        <div className="summary">
          Last length <b>{d.length} mm</b>
        </div>
        {number("Forefoot width", "width", 35, 150)}
        {number("Ball girth", "girth", 75, 355)}
        {number("Instep height", "instep", 20, 105)}
        {number("Toe spring", "spring", 0, 24)}
        {number("Arch support", "arch", 0, 18)}
        <p>
          Measure the larger foot to the longest toe. Check growing room with a
          fitter.
        </p>
      </section>
      <section>
        <strong>Size grading</strong>
        {runRows.length ? (
          <div className="flex grades bdGrades">
            {runRows.map(({ code, foot }) => (
              <button
                className={
                  "wide border" + (code === d.sizing.code ? " active" : "")
                }
                key={code}
                onClick={() =>
                  update(applySize(d, { sizing: { ...d.sizing, code } }))
                }
              >
                <b>{code}</b>
                <span>{foot} mm</span>
              </button>
            ))}
          </div>
        ) : (
          <>
            {number("Size step", "step", 1, 10)}
            <div className="flex grades">
              {[-1, 0, 1].map((n) => (
                <Btn
                  key={n}
                  active={!n}
                  className="wide border"
                  disabled={
                    d.length + n * d.step < 85 || d.length + n * d.step > 355
                  }
                  onClick={() => n && update(grade(d, n))}
                >
                  {round(d.length + n * d.step)}
                </Btn>
              ))}
            </div>
          </>
        )}
        {runRows.length !== 1 && (
          <label className="check">
            <input
              type="checkbox"
              checked={!!d.run}
              onChange={() => update({ run: !d.run })}
            />
            {runRows.length === 2
              ? "Export both sizes"
              : "Export all three sizes"}
          </label>
        )}
        <p>
          Adjacent sizes scale the width, girth, upper and instep
          proportionally. Fine-tune each size in a duplicate project.
        </p>
      </section>
    </>
  );
}
export function PartsPanel({
  beginStudio,
  d,
  update,
  id,
  pick,
  flat,
  setFlat,
  close,
  show,
}) {
  const all = library(d, true),
    p = all.find((x) => x.id === id) || all[0];
  const active = library(d);
  const edit = (changes) => update(sizePart(d, p, changes));
  const strap = p.id.startsWith("strap"),
    i = +p.id.slice(5);
  const number = (label, key, min, max, unit) => (
    <Field
      {...{ label, min, max, unit }}
      value={p[key]}
      set={(v) => edit({ [key]: round(v) })}
    />
  );
  const zones = [...new Set(all.map((q) => q.zone))];
  const setPos = (x) =>
    update({ straps: d.straps.map((s, j) => (i === j ? [x, s[1], s[2]] : s)) });
  const reset = () => {
    const edits = { ...d.edits };
    delete edits[p.id];
    if (p.optional) edits[p.id] = { enabled: true };
    update({ edits });
  };
  return (
    <aside>
      <div className="heading">
        <h2>Parts</h2>
        <Btn icon={X} className="mobile" title="Close panel" onClick={close} />
      </div>
      <section>
        <div className="switch">
          <Btn active={flat} icon={Scissors} onClick={() => setFlat(true)}>
            2D pattern
          </Btn>
          <Btn icon={Box} active={!flat} onClick={() => setFlat(false)}>
            3D model
          </Btn>
        </div>
        <label>
          <strong>Component library</strong>
          <div className="select">
            <select
              aria-label="Component library"
              value={p.id}
              onChange={(e) => pick(e.target.value)}
            >
              {zones.map((zone) => (
                <optgroup key={zone} label={zone}>
                  {all
                    .filter((q) => q.zone === zone)
                    .map((q) => (
                      <option value={q.id} key={q.id}>
                        {q.name}
                        {!q.enabled ? " · off" : ""}
                      </option>
                    ))}
                </optgroup>
              ))}
            </select>
            <ChevronDown size={16} />
          </div>
        </label>
        {p.optional && (
          <label className="check">
            <input
              type="checkbox"
              checked={p.enabled}
              onChange={() => edit({ enabled: !p.enabled })}
            />
            Include {p.name.toLowerCase()}
          </label>
        )}
      </section>
      {p.panel ? (
        <section>
          <strong>{p.panel.finish} PU</strong>
          <p>
            {p.width} mm wide · {p.seam} mm seam allowance
          </p>
          <Btn className="primary wide" onClick={beginStudio}>
            Edit PU upper
          </Btn>
        </section>
      ) : p.enabled ? (
        <>
          <section>
            <strong>Dimensions</strong>
            <div className="switch">
              <Btn
                active={p.mode === "Template"}
                onClick={() => edit({ mode: "Template" })}
              >
                Template
              </Btn>
              <Btn
                active={p.mode === "Measurements"}
                onClick={() => edit({ mode: "Measurements" })}
              >
                Measurements
              </Btn>
            </div>
            {p.mode === "Template" ? (
              <>
                <Select
                  label="Profile"
                  options={
                    p.shape === "round"
                      ? ["Standard", "Rounded", "Tapered"]
                      : ["Standard", "Slim", "Broad"]
                  }
                  value={p.template}
                  onChange={(template) =>
                    edit({
                      template,
                      width: round(
                        p.baseWidth *
                          (template === "Slim"
                            ? 0.9
                            : template === "Broad"
                              ? 1.1
                              : 1),
                      ),
                    })
                  }
                />
                <Field
                  label={strap ? "Strap width" : "Scale width"}
                  value={
                    strap ? p.width : Math.round((p.width / p.baseWidth) * 100)
                  }
                  min={strap ? 6 : 40}
                  max={strap ? 100 : 165}
                  unit={strap ? "mm" : "%"}
                  set={(v) =>
                    edit({
                      width: strap ? round(v) : round((p.baseWidth * v) / 100),
                    })
                  }
                />
              </>
            ) : (
              <>
                {number("Length", "length", 6, 1200)}
                {number("Width", "width", 4, 250)}
              </>
            )}
            {strap && d.style !== "Flip-flop" && (
              <>
                <Field
                  label="Position"
                  value={d.straps[i][0]}
                  min={-d.length / 2}
                  max={d.length / 2}
                  set={(x) => setPos(round(x))}
                />
                <div className="flex">
                  <Btn
                    className="border wide"
                    icon={AlignCenter}
                    onClick={() => setPos(0)}
                  >
                    Center
                  </Btn>
                  <Btn
                    className="border wide"
                    icon={Magnet}
                    onClick={() => {
                      const end = Math.max(0, (d.length - p.width) / 2 - 3);
                      setPos(
                        round(
                          clamp(Math.round(d.straps[i][0] / 5) * 5, -end, end),
                        ),
                      );
                    }}
                  >
                    Snap 5 mm
                  </Btn>
                </div>
              </>
            )}
            <label className="check">
              <input
                type="checkbox"
                checked={d.mirror}
                onChange={() => update({ mirror: !d.mirror })}
              />
              Mirror entire design
            </label>
          </section>
          <section>
            <strong>Part material</strong>
            <div className="flex partMat">
              <Select
                label=""
                options={materials}
                value={materials[p.type]}
                onChange={(v) => {
                  const data = fabric(materials.indexOf(v));
                  if (["outsole", "midsole", "heel"].includes(id))
                    delete data.thickness;
                  edit(data);
                }}
              />
              <input
                aria-label="Part color"
                type="color"
                value={p.color}
                onChange={(e) => edit({ color: e.target.value })}
              />
            </div>
            {number(
              "Thickness",
              "thickness",
              p.id === "outsole" ? 4 : p.id === "midsole" ? 5 : 0.5,
              p.id === "heel" ? 70 : 40,
            )}
            {number("Stretch", "stretch", 0, 35, "%")}
            {number("Material rate", "rate", 0, 2000, "$/m²")}
            <button className="link" onClick={reset}>
              Reset part overrides
            </button>
          </section>
          <section>
            <strong>Finishing</strong>
            {number("Seam allowance", "seam", 0, 18)}
            {number("Skive depth", "skive", 0, p.thickness)}
            <Select
              label="Edge finish"
              options={["Painted", "Folded", "Bound"]}
              value={p.edge}
              onChange={(edge) => edit({ edge })}
            />
            <label className="check">
              <input
                type="checkbox"
                checked={p.stitch}
                onChange={() => edit({ stitch: !p.stitch })}
              />
              Stitch line
            </label>
          </section>
        </>
      ) : (
        <p>
          Enable this part to edit its pattern and include it in your assembly
          and materials list.
        </p>
      )}
      <section>
        <Btn
          className="border wide"
          icon={Layers}
          onClick={() => show("Design review")}
        >
          {active.length} parts · Review costs
        </Btn>
      </section>
    </aside>
  );
}

export function Sheet({ d, id, show, open }) {
  const all = library(d, true);
  const p = all.find((q) => q.id === id) || all[0];
  const parts = pieces(d).filter((q) => q.id === p.id);
  return (
    <div className="sheet">
      <div className="sheetTitle">
        <span>
          {p.zone} &nbsp; / &nbsp; {p.name}
        </span>
        <button onClick={open}>
          <Ruler size={15} /> {round(p.length)} × {p.width} mm
        </button>
      </div>
      {!parts.length && <p>Part excluded</p>}
      {parts.map((q) => {
        const { cut, line, stitch, box } = q.path;
        const { w, h, left: x, top: y } = box,
          scale = Math.max(w / 560, h / (parts.length === 1 ? 310 : 145));
        const path = (a) => a.map(([x, y]) => [x, y].join(",")).join(" ");
        return (
          <div className="drawing" key={q.number}>
            <b>
              {String(q.number).padStart(2, "0")} &nbsp; {q.name} &nbsp; ·
              &nbsp; Cut {q.count}
              <span className="cutSize">
                {" "}
                · {round(w)} × {round(h)} mm
              </span>
            </b>
            <svg
              viewBox={[
                x - 55 * scale,
                y - 20 * scale,
                w + 110 * scale,
                h + 72 * scale,
              ].join(" ")}
            >
              <polygon
                points={path(cut)}
                fill="white"
                stroke="var(--green)"
                strokeWidth={1.6 * scale}
              />
              {p.id === "footbed" && p.twoTone && (
                <defs>
                  <linearGradient id="insoleSplit">
                    <stop offset={(p.split ?? 55) + "%"} stopColor={p.color} />
                    <stop
                      offset={(p.split ?? 55) + "%"}
                      stopColor={p.accent ?? "#344969"}
                    />
                  </linearGradient>
                </defs>
              )}
              <polygon
                points={path(line)}
                fill={
                  p.id === "footbed" && p.twoTone
                    ? "url(#insoleSplit)"
                    : p.color
                }
                fillOpacity=".22"
                stroke="var(--green)"
                strokeDasharray={`${scale * 1.5} ${scale * 3}`}
                strokeWidth={1.45 * scale}
              />
              {stitch.length > 0 && (
                <polygon
                  points={path(stitch)}
                  fill="none"
                  stroke="var(--muted)"
                  strokeWidth={1.15 * scale}
                  strokeDasharray={[scale * 4, scale * 4].join(" ")}
                />
              )}
              <g
                transform={
                  "translate(" + x + " " + y + ") scale(" + scale + ")"
                }
                textAnchor="middle"
                fontSize={14}
                fill="var(--green)"
              >
                <path
                  stroke="var(--green)"
                  d={
                    "M0 " +
                    (h / scale + 13) +
                    "v10m0 -5h" +
                    w / scale +
                    "m0 5v-10 M-12 0h-10m5 0v" +
                    h / scale +
                    "m5 0h-10"
                  }
                />
                <text x={w / scale / 2} y={h / scale + 39}>
                  {round(w)} mm
                </text>
                <text
                  transform={"translate(-28 " + h / scale / 2 + ") rotate(-90)"}
                >
                  {round(h)} mm
                </text>
              </g>
            </svg>
          </div>
        );
      })}
      <div className="legend">
        <span>Cut</span>
        <span>Finish</span>
        {p.stitch && <span>Stitch</span>}
        <button onClick={() => show("Export")}>
          <FileDown />
          Export 1:1
        </button>
      </div>
    </div>
  );
}
export function Review({ d, download }) {
  const warnings = checks(d);
  return (
    <div className="review">
      <h3>
        {d.category} · {d.pu ? "PU " + d.pu.name : d.style}
      </h3>
      <p>
        {d.colorway} · {d.last} last · {d.length} × {d.width} mm · {d.room} mm
        allowance
      </p>
      {warnings.length ? (
        warnings.map((w) => (
          <p className="warn" key={w}>
            <TriangleAlert size={16} />
            {w}
          </p>
        ))
      ) : (
        <p className="ok">
          <BadgeCheck size={18} />
          Basic dimension checks passed
        </p>
      )}
      <p>
        Draft patterns use material stretch and bending estimates. Test on a
        physical last before cutting. Prices are estimated in USD per shoe,
        excluding labor and waste.
      </p>
      {sizes(d).map((g) => {
        const rows = bill(g);
        return (
          <details key={g.length} open={g === d}>
            <summary>
              {sizeLabel(g) && sizeLabel(g) + " · "}
              {g.length} mm · Bill of materials <b>${total(rows).toFixed(2)}</b>
            </summary>
            <table>
              <thead>
                <tr>
                  <th>Part</th>
                  <th>Material</th>
                  <th>Quantity</th>
                  <th>USD</th>
                </tr>
              </thead>
              <tbody>
                {rows.map((q) => (
                  <tr key={q.name}>
                    <td>{q.name}</td>
                    <td>{q.material}</td>
                    <td>
                      {q.qty.toFixed(q.unit === "pcs" ? 0 : 4)} {q.unit}
                    </td>
                    <td>{q.cost.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </details>
        );
      })}
      <Btn className="primary wide" icon={FileDown} onClick={download}>
        Export tech pack
      </Btn>
    </div>
  );
}

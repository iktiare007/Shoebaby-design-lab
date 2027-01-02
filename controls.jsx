import { PenTool } from "lucide-react";
import { LastFields, Field } from "./PartsEditor";
import { crossPanels } from "./pu";
import {
  crossed,
  library,
  sizePart,
  setEdit,
  buckleSize,
  eyeSize,
  studSize,
  allowed,
  preset,
  changeStyle as switchStyle,
  round,
} from "./workshop";
import React from "react";
import {
  Check,
  ChevronDown,
  RotateCcw,
  Plus,
  Trash2,
  PenLine,
  Eraser,
  Layers2,
  Pipette,
  X,
} from "lucide-react";
import { materials, parts, swatches, lasts } from "./design";

export function Btn({
  icon: Icon,
  title,
  onClick,
  active,
  children,
  className = "",
  ...props
}) {
  return (
    <button
      aria-label={title}
      title={title}
      onClick={onClick}
      className={className + (active ? " active" : "")}
      {...props}
    >
      {Icon && <Icon />}
      {children}
    </button>
  );
}
export function Select({ label, value, options, onChange, icon }) {
  return (
    <label>
      {label && <strong>{label}</strong>}
      <div className={"select " + (icon ? "padded" : "")}>
        {icon}
        <select
          aria-label={label || "Selection"}
          value={value}
          onChange={(e) => onChange(e.target.value)}
        >
          {options.map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <ChevronDown size={16} />
      </div>
    </label>
  );
}
function Range({ name, value, min = 0, max = 100, unit = "mm", set }) {
  return (
    <label className="range">
      <span>
        {name}
        <output>
          {value}
          {unit === "mm" ? " " : ""}
          {unit}
        </output>
      </span>
      <input
        type="range"
        aria-label={name}
        value={value}
        min={min}
        max={max}
        style={{ "--fill": ((value - min) * 100) / (max - min) + "%" }}
        onChange={(e) => set(+e.target.value)}
      />
    </label>
  );
}
function Palette({ color, set }) {
  return (
    <>
      <div className="palette">
        {swatches.map((c) => (
          <button
            aria-label={c}
            title={c}
            key={c}
            className={color === c ? "chosen" : ""}
            style={{ background: c }}
            onClick={() => set(c)}
          />
        ))}
      </div>
      <div className="flex">
        <div className="hex">
          <label style={{ background: color }}>
            <input
              type="color"
              aria-label="Custom color"
              value={color}
              onChange={(e) => set(e.target.value.toUpperCase())}
            />
          </label>
          <input
            aria-label="Hex color"
            key={color}
            defaultValue={color}
            maxLength={7}
            onKeyDown={(e) => {
              if (e.key === "Enter") e.target.blur();
            }}
            onBlur={(e) => {
              let v = e.target.value.replace("#", "");
              if (/^[0-9a-f]{6}$/i.test(v)) set("#" + v.toUpperCase());
              else e.target.value = color;
            }}
          />
        </div>
        <Btn
          icon={Pipette}
          className="border"
          title="Pick color"
          onClick={async (e) => {
            const picker =
              e.currentTarget.previousSibling.querySelector("input");
            if (window.EyeDropper) {
              try {
                set(
                  (await new window.EyeDropper().open()).sRGBHex.toUpperCase(),
                );
              } catch {}
            } else picker.click();
          }}
        />
      </div>
    </>
  );
}
function InsoleColors({ d, update }) {
  const f = d.finishes[1];
  const toe = d.edits.footbed?.color ?? f.color;
  const heel = f.accent ?? "#344969";
  function change(patch) {
    update({
      finishes: d.finishes.map((v, i) => (i === 1 ? { ...v, ...patch } : v)),
      ...(patch.color && d.edits.footbed?.color
        ? setEdit(d, "footbed", { color: patch.color })
        : {}),
    });
  }
  return (
    <section>
      <label className="check">
        <input
          type="checkbox"
          checked={!!f.twoTone}
          onChange={() => change({ twoTone: !f.twoTone })}
        />
        Two-color insole
      </label>
      {f.twoTone && (
        <>
          <div className="insolePaint">
            {[
              ["Toe", toe, "color"],
              ["Heel", heel, "accent"],
            ].map(([name, color, key]) => (
              <label key={key}>
                <input
                  type="color"
                  aria-label={name + " color"}
                  value={color}
                  onChange={(e) =>
                    change({ [key]: e.target.value.toUpperCase() })
                  }
                />
                {name}
              </label>
            ))}
            <Btn
              className="border"
              onClick={() => change({ color: heel, accent: toe })}
            >
              Swap
            </Btn>
          </div>
          <Range
            name="Split from toe"
            min={15}
            max={85}
            value={f.split ?? 55}
            unit="%"
            set={(split) => change({ split })}
          />
          <div
            className="toneSample"
            style={{
              background: `linear-gradient(to right, ${toe} ${f.split ?? 55}%, ${heel} ${f.split ?? 55}%)`,
            }}
          />
        </>
      )}
    </section>
  );
}

function MaterialSize({ d, part, update }) {
  const pieces = library(d).filter((p) => p.slot === part && !p.panel);
  const [selected, pick] = React.useState("");
  const p = pieces.find((q) => q.id === selected) ?? pieces[0];
  if (!p) return null;
  return (
    <section>
      <strong>Material size</strong>
      {pieces.length > 1 && (
        <Select
          label="Piece"
          options={pieces.map((q) => q.name)}
          value={p.name}
          onChange={(name) => pick(pieces.find((q) => q.name === name).id)}
        />
      )}
      {["length", "width", "thickness"].map((key, i) => (
        <Field
          key={key}
          label={["Length", "Width", "Thickness"][i]}
          value={p[key]}
          min={[6, 4, p.id === "outsole" ? 4 : p.id === "midsole" ? 5 : 0.5][i]}
          max={[1200, 250, p.id === "heel" ? 70 : 40][i]}
          set={(v) => update(sizePart(d, p, { [key]: round(v) }))}
        />
      ))}
      <Range
        name="Texture size"
        unit="%"
        min={25}
        max={300}
        value={p.textureSize ?? 100}
        set={(textureSize) => update(setEdit(d, p.id, { textureSize }))}
      />
    </section>
  );
}

function HardwareSize({ d, update }) {
  const closed = d.style === "Closed shoe";
  const buckles =
    !d.pu && !closed && d.style !== "Flip-flop" && d.hardware !== "None";
  const eyes = closed && d.laces !== false;
  const studs = d.pu?.panels.some((p) => p.studs);
  if (!buckles && !eyes && !studs)
    return (
      <p>
        Enable buckles or lacing in Upper, or gold studs in PU Studio, to size
        the hardware.
      </p>
    );
  return (
    <section>
      <strong>Hardware size</strong>
      {eyes && (
        <Field
          label={d.hooks ? "Hook diameter" : "Eyelet diameter"}
          value={eyeSize(d)}
          min={1}
          max={16}
          set={(v) =>
            update({
              finishes: d.finishes.map((f, i) =>
                i === 4 ? { ...f, eyeSize: round(v) } : f,
              ),
            })
          }
        />
      )}
      {studs &&
        d.pu.panels.map(
          (p, i) =>
            p.studs && (
              <Field
                key={i}
                label={"Panel " + (i + 1) + " stud diameter"}
                value={studSize(d, p)}
                min={1}
                max={12}
                set={(v) =>
                  update({
                    pu: {
                      ...d.pu,
                      panels: d.pu.panels.map((q) =>
                        q === p ? { ...q, studSize: round(v) } : q,
                      ),
                    },
                  })
                }
              />
            ),
        )}
      {buckles &&
        d.straps.map((s, i) => {
          const size = buckleSize(d, i);
          return (
            <div key={i}>
              <div className="row">
                <b>Strap {i + 1}</b>
                <button
                  className="link"
                  onClick={() =>
                    update(
                      setEdit(d, "strap" + i, {
                        span: undefined,
                        depth: undefined,
                        rivet: undefined,
                      }),
                    )
                  }
                >
                  Auto fit
                </button>
              </div>
              {[
                ["Buckle width", "span", 6, 120],
                ["Buckle height", "depth", 6, 60],
                ["Rivet diameter", "rivet", 1, 14],
              ].map(([label, key, min, max]) => (
                <Field
                  key={key}
                  {...{ label, min, max }}
                  value={size[key]}
                  set={(v) =>
                    update(setEdit(d, "strap" + i, { [key]: round(v) }))
                  }
                />
              ))}
            </div>
          );
        })}
      {buckles && (
        <p>
          Frame dimensions are measured along the bar centerlines. Auto fit
          follows the strap width and shoe size.
        </p>
      )}
    </section>
  );
}

export function Panel({
  beginStudio,
  tab,
  d,
  update,
  part,
  setPart,
  sk,
  setSk,
  close,
}) {
  if (!d.pu && d.style === "Flip-flop" && part >= 4) part = 0;
  const f = d.finishes[part],
    setF = (change) =>
      update({
        finishes: d.finishes.map((v, i) =>
          i === part ? { ...v, ...change } : v,
        ),
      });
  const control = (name, key, min, max) => (
    <Range
      {...{ name, min, max }}
      value={d[key]}
      set={(v) => update({ [key]: v })}
    />
  );
  const defaults = preset(d.category, d.style);
  const changeStyle = (style) => {
    update(switchStyle(d, style));
  };
  const closed = d.style === "Closed shoe",
    r = d.length / 270;
  const flip = d.style === "Flip-flop";
  return (
    <aside>
      <div className="heading">
        <h2>{tab}</h2>
        {tab === "Materials" && (
          <Btn
            icon={RotateCcw}
            title="Reset component material"
            onClick={() =>
              update({
                finishes: d.finishes.map((v, i) =>
                  i === part ? defaults.finishes[part] : v,
                ),
              })
            }
          />
        )}
        <Btn icon={X} className="mobile" title="Close panel" onClick={close} />
      </div>
      {(tab === "Upper" || (tab === "Materials" && part === 0)) && (
        <div className="launchPu">
          <Btn icon={PenTool} className="wide" onClick={beginStudio}>
            {d.pu ? "Edit PU upper" : "Design PU upper"}
          </Btn>
          {d.pu && tab === "Upper" && (
            <>
              <p>
                {d.pu.panels.length} custom PU{" "}
                {d.pu.panels.length === 1 ? "panel" : "panels"} applied.
                {!defaults.pu &&
                  " Changing the style template replaces this design."}
              </p>
              <Btn className="border wide" onClick={() => update({ pu: null })}>
                Remove PU upper
              </Btn>
            </>
          )}
        </div>
      )}
      {tab === "Materials" && d.pu && !closed && part === 0 ? (
        <section>
          <Select
            label="Apply to"
            value="PU upper"
            options={["PU upper", ...parts.slice(1)]}
            onChange={(name) => setPart(parts.indexOf(name))}
          />
          <p>
            Each PU panel has its own color and finish. Open PU Studio to edit
            them.
          </p>
        </section>
      ) : tab === "Materials" ? (
        <>
          <section>
            <Select
              label="Apply to"
              value={
                closed && part === 0
                  ? "Upper shell"
                  : part === 0 && d.pu
                    ? "PU upper"
                    : parts[part]
              }
              options={parts
                .map((name, i) =>
                  closed && i === 0
                    ? "Upper shell"
                    : d.pu && i === 0
                      ? "PU upper"
                      : name,
                )
                .filter((_, i) => d.pu || !flip || i < 4)}
              icon={<Layers2 size={17} />}
              onChange={(name) =>
                setPart(
                  name === "Upper shell" || name === "PU upper"
                    ? 0
                    : parts.indexOf(name),
                )
              }
            />
          </section>
          {part === 1 && <InsoleColors d={d} update={update} />}
          {part === 4 && <HardwareSize d={d} update={update} />}
          {Object.values(d.edits).some((e) => e.type != null || e.color) && (
            <p>Individual materials in Parts override these group settings.</p>
          )}
          {part < 4 && (
            <section>
              <strong>Material library</strong>
              <div className="tiles">
                {materials.slice(0, 6).map((name, i) => (
                  <button
                    key={name}
                    className={f.type === i ? "selected" : ""}
                    onClick={() =>
                      setF({ type: i, rough: [45, 85, 77, 74, 66, 84][i] })
                    }
                  >
                    <i
                      style={{
                        backgroundPosition:
                          (i % 3) * 50 + "% " + Math.floor(i / 3) * 100 + "%",
                      }}
                    >
                      {f.type === i && <Check size={11} strokeWidth={3} />}
                    </i>
                    {name}
                  </button>
                ))}
              </div>
              <Btn
                active={f.type === 6}
                onClick={() => setF({ type: 6, rough: 44 })}
                className="border wide puMaterial"
              >
                {f.type === 6 && <Check />}Polyurethane (PU)
              </Btn>
            </section>
          )}
          <section>
            <strong>Color</strong>
            <Palette color={f.color} set={(color) => setF({ color })} />
          </section>
          {part < 4 && (
            <MaterialSize key={part} d={d} part={part} update={update} />
          )}
          <section>
            <strong>Finish</strong>
            <Range
              name="Roughness"
              value={f.rough}
              set={(rough) => setF({ rough })}
              unit="%"
            />
            <Range
              name="Metallic"
              value={f.metal}
              set={(metal) => setF({ metal })}
              unit="%"
            />
          </section>
        </>
      ) : tab === "Last" ? (
        <>
          <section>
            <Select
              label="Last template"
              options={lasts}
              value={d.last}
              onChange={(last) =>
                update({
                  last,
                  width: round(
                    { Classic: 104, Narrow: 92, "Wide toe": 110 }[last] * r,
                  ),
                })
              }
            />
          </section>
          <LastFields d={d} update={update} />
        </>
      ) : tab === "Upper" ? (
        <>
          <section>
            <Select
              label={d.pu ? "Base style" : "Style template"}
              options={allowed(d.category)}
              value={d.style}
              onChange={changeStyle}
            />
          </section>
          {d.pu && (
            <section>
              <Btn
                className="wide border"
                onClick={() => update({ pu: crossPanels(d.pu) })}
              >
                Cross two PU straps
              </Btn>
              <p>
                Creates two crossing panels using the first two finishes.
                Replaces all panel outlines and removes extra panels.
              </p>
              {d.pu.panels.length === 2 && (
                <Btn
                  className="wide border"
                  onClick={() =>
                    update({
                      pu: { ...d.pu, panels: [...d.pu.panels].reverse() },
                    })
                  }
                >
                  Swap top strap
                </Btn>
              )}
            </section>
          )}
          {!d.pu && !flip && !closed && d.straps.length === 2 && (
            <section>
              <label className="check">
                <input
                  type="checkbox"
                  checked={crossed(d)}
                  onChange={() => update({ crossTop: crossed(d) ? null : 1 })}
                />
                Cross two straps
              </label>
              {crossed(d) && (
                <Select
                  label="Top strap"
                  value={"Strap " + (d.crossTop + 1)}
                  options={["Strap 1", "Strap 2"]}
                  onChange={(v) =>
                    update({ crossTop: v === "Strap 1" ? 0 : 1 })
                  }
                />
              )}
            </section>
          )}
          {d.pu && !closed ? null : closed ? (
            <section>
              <Select
                label="Lacing"
                value={
                  d.laces === false
                    ? "None"
                    : d.hooks
                      ? "Lace hooks"
                      : "Eyelets"
                }
                options={["Eyelets", "Lace hooks", "None"]}
                onChange={(v) =>
                  update({ laces: v !== "None", hooks: v === "Lace hooks" })
                }
              />
              <label className="check">
                <input
                  type="checkbox"
                  checked={d.stitch}
                  onChange={() => update({ stitch: !d.stitch })}
                />
                Upper stitching
              </label>
              <p>
                Use Parts to edit the vamp, quarter, tongue, lining and
                reinforcements.
              </p>
            </section>
          ) : (
            <>
              {!flip && (
                <section>
                  <Select
                    label="Buckle"
                    value={d.hardware}
                    options={["Gold", "Silver", "Bronze", "None"]}
                    onChange={(hardware) =>
                      update({
                        hardware,
                        finishes: d.finishes.map((v, i) =>
                          i !== 4 || hardware === "None"
                            ? v
                            : {
                                ...v,
                                color: {
                                  Gold: "#CB954F",
                                  Silver: "#D1CFCA",
                                  Bronze: "#975834",
                                }[hardware],
                              },
                        ),
                      })
                    }
                  />
                  <label className="check">
                    <input
                      type="checkbox"
                      checked={d.stitch}
                      onChange={() => update({ stitch: !d.stitch })}
                    />
                    Edge stitching
                  </label>
                </section>
              )}
              {d.straps.map((s, i) => (
                <section key={i}>
                  <div className="row">
                    <strong>{flip ? "Thong strap" : "Strap " + (i + 1)}</strong>
                    {d.straps.length > 1 && (
                      <Btn
                        title="Remove strap"
                        icon={Trash2}
                        onClick={() =>
                          update({
                            crossTop: null,
                            straps: d.straps.filter((_, k) => k !== i),
                            edits: Object.fromEntries(
                              Object.entries(d.edits).flatMap(([id, v]) => {
                                const m = id.match(/^(strap|lining)(\d+)$/);
                                if (!m || +m[2] < i) return [[id, v]];
                                return +m[2] === i
                                  ? []
                                  : [[m[1] + (+m[2] - 1), v]];
                              }),
                            ),
                          })
                        }
                      />
                    )}
                  </div>
                  {["Position", "Width", "Height"].map((name, k) => (
                    <Range
                      key={k}
                      name={name}
                      min={Math.round([flip ? -10 : -78, 12, 14][k] * r)}
                      max={Math.round(
                        [flip ? 42 : 70, flip ? 28 : 78, 115][k] * r,
                      )}
                      value={s[k]}
                      set={(v) =>
                        update({
                          straps: d.straps.map((item, j) =>
                            i === j ? s.map((a, l) => (k === l ? v : a)) : item,
                          ),
                        })
                      }
                    />
                  ))}
                </section>
              ))}
              {!flip && d.straps.length < 5 && (
                <section>
                  <Btn
                    className="border wide"
                    icon={Plus}
                    onClick={() =>
                      update({
                        crossTop: null,
                        straps: [
                          ...d.straps,
                          [60, 22, 52].map((v) => round(v * r)),
                        ],
                      })
                    }
                  >
                    Add strap
                  </Btn>
                </section>
              )}
            </>
          )}
          {!flip && <HardwareSize d={d} update={update} />}
        </>
      ) : tab === "Sole" ? (
        <>
          <InsoleColors d={d} update={update} />
          <section>
            <strong>Sole profile</strong>
            <div className="flex">
              {[
                ["Flat", 8, 0],
                ["Wedge", 12, 28],
                ["Platform", 32, 5],
              ].map(([name, mid, heel]) => (
                <Btn
                  className="border wide"
                  active={mid === d.mid && heel === d.heel}
                  key={name}
                  onClick={() => update({ mid, heel })}
                >
                  {name}
                </Btn>
              ))}
            </div>
          </section>
          <section>
            <strong>Thickness</strong>
            {control("Outsole", "sole", 4, 18)}
            {control("Midsole", "mid", 5, 40)}
            {control("Heel lift", "heel", 0, 70)}
            <Field
              label="Pitch exponent"
              value={d.pitch}
              set={(pitch) => update({ pitch })}
              min={1}
              max={4}
              unit="×"
            />
            <label className="check">
              <input
                type="checkbox"
                checked={d.grip}
                onChange={() => update({ grip: !d.grip })}
              />
              Grip tread
            </label>
          </section>
        </>
      ) : (
        <>
          <section>
            <Select
              label="Sketch template"
              options={allowed(d.category)}
              value={d.style}
              onChange={changeStyle}
            />
            <p>
              Draw over this view. Changing the template updates the 3D design.
            </p>
          </section>
          <section>
            <strong>Tools</strong>
            <div className="flex">
              <Btn
                className="wide border"
                icon={PenLine}
                active={!sk.erase}
                onClick={() => setSk({ ...sk, erase: false })}
              >
                Pen
              </Btn>
              <Btn
                className="wide border"
                icon={Eraser}
                active={sk.erase}
                onClick={() => setSk({ ...sk, erase: true })}
              >
                Eraser
              </Btn>
            </div>
            <Range
              name="Brush size"
              min={1}
              max={25}
              unit=" px"
              value={sk.size}
              set={(size) => setSk({ ...sk, size })}
            />
            <Palette
              color={sk.color}
              set={(color) => setSk({ ...sk, color, erase: false })}
            />
          </section>
          <section>
            <Range
              name="Template opacity"
              unit="%"
              value={sk.opacity}
              set={(opacity) => setSk({ ...sk, opacity })}
            />
            <Btn
              icon={Trash2}
              className="wide border"
              onClick={() => update({ lines: [] })}
            >
              Clear sketch
            </Btn>
          </section>
        </>
      )}
    </aside>
  );
}

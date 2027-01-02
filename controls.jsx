import { PenTool } from "lucide-react";
import { LastFields, Field } from "./PartsEditor";
import { allowed, preset, changeStyle as switchStyle, round } from "./workshop";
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
            onClick={() => setF(defaults.finishes[part])}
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
          )}{" "}
        </>
      ) : tab === "Sole" ? (
        <>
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

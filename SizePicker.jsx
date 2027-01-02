import React, { useState } from "react";
import { chart, guides, selectedSize, parseTable } from "./sizing";
import { round } from "./workshop";

function FactoryEditor({ table, save, cancel }) {
  const [text, setText] = useState(
    table.map((r) => r.code + ", " + r.foot).join("\n"),
  );
  const [error, setError] = useState("");
  return (
    <form
      className="factoryEdit"
      onSubmit={(e) => {
        e.preventDefault();
        try {
          save(parseTable(text));
        } catch (e) {
          setError(e.message);
        }
      }}
    >
      <label>
        Paste size and foot length in mm, one pair per line, shortest first.
        Bangla and English digits are supported.
        <textarea
          aria-label="Factory size chart"
          maxLength={1400}
          rows={5}
          placeholder={"Example format\n37, 233\n38, 240"}
          value={text}
          onChange={(e) => {
            setText(e.target.value);
            setError("");
          }}
        />
      </label>
      {error && <p role="alert">{error}</p>}
      <div className="flex">
        <button className="primary" type="submit">
          Save chart
        </button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
      </div>
    </form>
  );
}

export function SizePicker({ d, choose }) {
  const [editing, setEditing] = useState(false);
  if (!guides[d.category]) return null;
  const { system = "EU", table = [] } = d.sizing || {};
  const active = selectedSize(d);
  const foot = round(d.length - d.room);
  const factory = system === "Factory";
  const rows = chart(d);
  const change = (system, code = null, tableRows = table) => {
    setEditing(false);
    choose({ sizing: { system, table: tableRows, code }, foot });
  };
  return (
    <div className="bdSize">
      <div className="row">
        <strong>Bangladesh sizing</strong>
        {active && (
          <button className="link" onClick={() => change(system)}>
            Use mm
          </button>
        )}
      </div>
      <div className="switch" role="group" aria-label="Size system">
        {["EU", "UK", "Factory"].map((s) => (
          <button
            key={s}
            className={system === s ? "active" : ""}
            aria-pressed={system === s}
            onClick={() => s !== system && change(s)}
          >
            {s}
          </button>
        ))}
      </div>
      {factory && editing ? (
        <FactoryEditor
          table={table}
          save={(next) =>
            change(
              system,
              next.find((r) => r.code === active?.code)?.code ||
                next.find((r) => r.foot === foot)?.code ||
                null,
              next,
            )
          }
          cancel={() => setEditing(false)}
        />
      ) : (
        <>
          {rows.length > 0 && (
            <div className="bdGrid">
              {rows.map(({ code, foot }) => (
                <button
                  key={code}
                  aria-label={system + " " + code + ", " + foot + " mm"}
                  title={foot + " mm foot"}
                  aria-pressed={code === active?.code}
                  className={code === active?.code ? "active" : ""}
                  onClick={() => change(system, code)}
                >
                  <b>{code}</b>
                  <small>{foot}</small>
                </button>
              ))}
            </div>
          )}
          {factory ? (
            <>
              <p>
                {rows.length
                  ? "Project chart · Foot lengths in mm"
                  : "Enter the exact size codes and foot lengths from your factory chart."}
              </p>
              <button className="border wide" onClick={() => setEditing(true)}>
                {rows.length ? "Edit factory chart" : "Add factory chart"}
              </button>
            </>
          ) : (
            <p>
              Estimated foot lengths in mm
              {system === "UK" ? " · C = child" : ""}. Use Factory for your
              supplier’s chart.
            </p>
          )}
        </>
      )}
      <div className="bdTotal">
        <span>
          Foot <b>{foot}</b>
        </span>
        <span>+ {d.room}</span>
        <span>
          Last <b>{d.length} mm</b>
        </span>
      </div>
    </div>
  );
}

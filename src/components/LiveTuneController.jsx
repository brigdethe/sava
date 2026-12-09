import { useEffect, useRef, useState } from "react";
import "./live-tune.css";
import { useDraggablePanel } from "./useDraggablePanel.js";

const FINE_STEP = 0.01;

function clampNumber(value, min, max, step) {
  const snapped = Math.round(value / step) * step;
  const digits = String(step).split(".")[1]?.length ?? 0;
  return Math.min(max, Math.max(min, Number(snapped.toFixed(digits))));
}

async function loadTune() {
  const response = await fetch("/__live-tune");
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("application/json")
  )
    throw new Error("LOAD_FAILED");
  return response.json();
}

async function saveTune(values) {
  const response = await fetch("/__live-tune", {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(values),
  });
  if (
    !response.ok ||
    !response.headers.get("content-type")?.includes("application/json")
  )
    throw new Error("SAVE_FAILED");
  return response.json();
}

/**
 * @param {{
 *   targets: { id: string, label: string }[],
 *   knobs: { key: string, label?: string, type?: "number" | "color", min?: number, max?: number, step?: number, fineStep?: number }[],
 *   defaults?: Record<string, { profiles: {phone: object, desktop: object} }>,
 *   phoneMaxWidth?: number,
 *   onValues?: (values: object, profile: "phone" | "desktop") => void,
 * }} props
 */
export function LiveTuneController({
  targets,
  knobs,
  defaults = {},
  phoneMaxWidth = 809,
  onValues,
}) {
  const { panelRef, panelStyle, dragHandleProps, isDragging } =
    useDraggablePanel();
  const [activeId, setActiveId] = useState(targets[0]?.id);
  const [values, setValues] = useState(defaults);
  const [ready, setReady] = useState(false);
  const [saved, setSaved] = useState({}); // what the project file actually holds
  const [status, setStatus] = useState("Loading saved values…");
  const [collapsed, setCollapsed] = useState(false);
  const [profile, setProfile] = useState(() =>
    window.matchMedia(`(max-width:${phoneMaxWidth}px)`).matches
      ? "phone"
      : "desktop",
  );
  const saveTimer = useRef(0);

  useEffect(() => {
    const query = window.matchMedia(`(max-width:${phoneMaxWidth}px)`);
    const update = () => setProfile(query.matches ? "phone" : "desktop");
    query.addEventListener("change", update);
    return () => query.removeEventListener("change", update);
  }, [phoneMaxWidth]);

  useEffect(() => {
    let cancelled = false;
    setReady(false);
    loadTune()
      .then((loaded) => {
        if (cancelled || !loaded || typeof loaded !== "object") return;
        setSaved(loaded);
        setValues((prev) => ({ ...defaults, ...prev, ...loaded }));
        setReady(true);
        setStatus("Saved values loaded");
      })
      .catch(() => {
        if (!cancelled) setStatus("Load failed — reload to retry");
      });
    return () => {
      cancelled = true;
    };
  }, [profile]);
  useEffect(() => () => window.clearTimeout(saveTimer.current), []);

  useEffect(() => {
    // The consumer renders values[target].profiles[profile], falling back to
    // the preserved legacy target/default only when that profile is unsaved.
    onValues?.(values, profile);
  }, [values, profile, onValues]);

  const save = async (next) => {
    setStatus("Saving…");
    try {
      const stored = await saveTune(next);
      if (stored && typeof stored === "object") setSaved(stored);
      setStatus("Saved to project");
    } catch {
      setStatus("Save failed — use Save to retry");
    }
  };

  const persist = (next, patch) => {
    setValues(next);
    window.clearTimeout(saveTimer.current);
    saveTimer.current = window.setTimeout(() => {
      save(patch);
    }, 200);
  };

  const setKnob = (key, raw, knob) => {
    const id = activeId;
    if (!id) return;
    let value = raw;
    if ((knob.type ?? "number") === "number") {
      value = clampNumber(
        Number(raw),
        knob.min ?? 0,
        knob.max ?? 1,
        knob.fineStep ?? FINE_STEP,
      );
    }
    const updated = { ...current, [key]: value };
    const target = values[id] || defaults[id] || {};
    persist(
      {
        ...values,
        [id]: {
          ...target,
          profiles: { ...target.profiles, [profile]: updated },
        },
      },
      { [id]: { profiles: { [profile]: updated } } },
    );
  };

  const target = values[activeId] || defaults[activeId] || {};
  const legacy = Object.fromEntries(
    Object.entries(target).filter(([key]) => key !== "profiles"),
  );
  // Saved fields win; any field not saved yet shows its default, not the knob minimum.
  const current = {
    ...defaults[activeId]?.profiles?.[profile],
    ...(target.profiles?.[profile] || (Object.keys(legacy).length ? legacy : {})),
  };

  return (
    <div
      ref={panelRef}
      style={panelStyle}
      className={`live-tune${isDragging ? " is-dragging" : ""}`}
    >
      <div className="live-tune__row">
        <button className="live-tune__drag" type="button" {...dragHandleProps}>
          {profile === "phone" ? "Phone" : "Desktop"} controller
        </button>
        <button
          type="button"
          onClick={() => setCollapsed(!collapsed)}
          aria-label={collapsed ? "Expand controller" : "Collapse controller"}
        >
          {collapsed ? "+" : "−"}
        </button>
      </div>
      {!collapsed && (
        <>
          <fieldset
            disabled={!ready}
            style={{ border: 0, padding: 0, margin: 0 }}
          >
            {targets.length > 1 ? (
              <label className="live-tune__row">
                Target
                <select
                  value={activeId}
                  onChange={(event) => setActiveId(event.target.value)}
                >
                  {targets.map((target) => (
                    <option key={target.id} value={target.id}>
                      {target.label}
                    </option>
                  ))}
                </select>
              </label>
            ) : null}
            {!saved[activeId]?.profiles?.[profile] && <p>Unsaved {profile} defaults</p>}
            {knobs.map((knob) => {
              const type = knob.type ?? "number";
              const label = knob.label ?? knob.key;
              const value = current[knob.key];
              if (type === "color") {
                return (
                  <label className="live-tune__row" key={knob.key}>
                    {label}
                    <input
                      type="color"
                      value={String(value ?? "#000000")}
                      onChange={(event) =>
                        setKnob(knob.key, event.target.value, knob)
                      }
                    />
                  </label>
                );
              }
              const min = knob.min ?? 0;
              const max = knob.max ?? 1;
              const step = knob.step ?? 0.05;
              const fine = knob.fineStep ?? FINE_STEP;
              const n = Number(value ?? min);
              return (
                <div className="live-tune__row" key={knob.key}>
                  <span>
                    {label} <output>{n}</output>
                  </span>
                  <button
                    type="button"
                    className="live-tune__step"
                    aria-label={`Decrease ${label}`}
                    onClick={() => setKnob(knob.key, n - fine, knob)}
                  >
                    {"<"}
                  </button>
                  <input
                    type="range"
                    min={min}
                    max={max}
                    step={step}
                    value={n}
                    aria-label={label}
                    onChange={(event) =>
                      setKnob(knob.key, event.target.value, knob)
                    }
                  />
                  <button
                    type="button"
                    className="live-tune__step"
                    aria-label={`Increase ${label}`}
                    onClick={() => setKnob(knob.key, n + fine, knob)}
                  >
                    {">"}
                  </button>
                </div>
              );
            })}
          </fieldset>
          <div className="live-tune__row">
            <span role="status">{status}</span>
            <button
              type="button"
              disabled={!ready}
              onClick={() => {
                window.clearTimeout(saveTimer.current);
                save({ [activeId]: { profiles: { [profile]: current } } });
              }}
            >
              Save
            </button>
          </div>
        </>
      )}
    </div>
  );
}

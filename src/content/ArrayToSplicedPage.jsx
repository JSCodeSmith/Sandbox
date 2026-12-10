import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayToSplicedPage.css";

/* ══════════════════════════════════════════════
   Reutilizables
   ══════════════════════════════════════════════ */
function CodeBlock({ code, language = "javascript" }) {
  return (
    <div className="code-block">
      <div className="code-block-header"><span>{language}</span></div>
      <Highlight theme={themes.nightOwl} code={code.trim()} language={language}>
        {({ className, style, tokens, getLineProps, getTokenProps }) => (
          <pre className={className} style={{ ...style, background: "transparent", margin: 0, padding: "16px 18px", overflowX: "auto" }}>
            {tokens.map((line, i) => (
              <div key={i} {...getLineProps({ line })}>
                {line.map((token, key) => <span key={key} {...getTokenProps({ token })} />)}
              </div>
            ))}
          </pre>
        )}
      </Highlight>
    </div>
  );
}

function Section({ emoji, title, children }) {
  return (
    <section className="push-section">
      <h2 className="push-section-title">
        <span className="push-section-emoji">{emoji}</span>{title}
      </h2>
      <div className="push-section-body">{children}</div>
    </section>
  );
}

const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));
const fmtArr = (list) => `[${list.map(fmt).join(", ")}]`;
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

// Normaliza start según especificación de toSpliced:
// - si se omite -> 0
// - si es negativo -> Math.max(len + start, 0)
// - si >= len -> len
function normalizeStart(rawStart, len) {
  if (rawStart === "" || rawStart === undefined || rawStart === null) return 0;
  const n = Number(rawStart);
  if (Number.isNaN(n)) return 0;
  const trunc = Math.trunc(n);
  if (trunc < 0) return Math.max(len + trunc, 0);
  return Math.min(trunc, len);
}

// Normaliza skipCount según especificación de toSpliced:
// - si se omite -> len - actualStart
// - si es "Infinity" -> len - actualStart
// - si es 0 o negativo (o NaN/undefined) -> 0
// - si > len - actualStart -> len - actualStart
function normalizeSkipCount(rawSkip, len, actualStart) {
  const str = String(rawSkip ?? "").trim().toLowerCase();
  if (str === "") return Math.max(len - actualStart, 0);
  if (str === "infinity" || str === "+infinity" || str === "∞") {
    return Math.max(len - actualStart, 0);
  }
  const n = Number(str);
  if (Number.isNaN(n)) return 0;
  const trunc = Math.trunc(n);
  if (trunc <= 0) return 0;
  return Math.min(trunc, Math.max(len - actualStart, 0));
}

function computeToSpliced(sourceArr, rawStart, rawSkip, rawItems) {
  const len = sourceArr.length;
  const actualStart = normalizeStart(rawStart, len);
  const actualSkip = normalizeSkipCount(rawSkip, len, actualStart);
  const items = Array.isArray(rawItems)
    ? rawItems
    : String(rawItems ?? "").split(",").map((s) => s.trim()).filter(Boolean);

  const before = sourceArr.slice(0, actualStart);
  const skipped = sourceArr.slice(actualStart, actualStart + actualSkip);
  const after = sourceArr.slice(actualStart + actualSkip);

  const result = [
    ...before.map((v, origIdx) => ({ v, kind: "keep", origIdx })),
    ...items.map((v) => ({ v, kind: "new", origIdx: null })),
    ...after.map((v, offset) => {
      const origIdx = actualStart + actualSkip + offset;
      return { v, kind: "shift", origIdx };
    }),
  ];

  return {
    actualStart,
    actualSkip,
    items,
    skipped,
    result,
    resultValues: result.map((r) => r.v),
  };
}

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ToSplicedFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div className="vflow-pulse" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function ToSplicedConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer", "--c": data.color, width: 190 }}>
      {["t", "b", "l", "r"].map((id) => {
        const pos = { t: Position.Top, b: Position.Bottom, l: Position.Left, r: Position.Right }[id];
        return (
          <Fragment key={id}>
            <Handle type="target" position={pos} id={id} style={{ opacity: 0 }} />
            <Handle type="source" position={pos} id={id} style={{ opacity: 0 }} />
          </Fragment>
        );
      })}
      <div className="concept-emoji">{data.emoji}</div>
      <div className="concept-title">{data.title}</div>
      <div className="concept-desc">{data.desc}</div>
      {data.isSelected && <div className="px-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { toSplicedFlow: ToSplicedFlowNode, toSplicedConcept: ToSplicedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const ORIGINAL = ["🍎", "🍌", "🍇", "🍓", "🥝"];

function ToSplicedSimulator() {
  const timers = useRef([]);
  const [startInput, setStartInput] = useState("1");
  const [skipInput, setSkipInput] = useState("2");
  const [itemsInput, setItemsInput] = useState("🍍, 🥭");

  const [computed, setComputed] = useState(() => computeToSpliced(ORIGINAL, "1", "2", "🍍, 🥭"));
  const [execCount, setExecCount] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | computing | ready

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "computing";
  const previewStart = normalizeStart(startInput, ORIGINAL.length);
  const previewSkip = normalizeSkipCount(skipInput, ORIGINAL.length, previewStart);
  const previewItems = itemsInput.split(",").map((s) => s.trim()).filter(Boolean);

  const runToSpliced = (sVal, kVal, iVal) => {
    if (busy) return;
    const s = sVal !== undefined ? sVal : startInput;
    const k = kVal !== undefined ? kVal : skipInput;
    const items = iVal !== undefined ? iVal : itemsInput;

    setPhase("computing");
    later(() => {
      setComputed(computeToSpliced(ORIGINAL, s, k, items));
      setExecCount((c) => c + 1);
      setPhase("ready");
      later(() => setPhase("idle"), 1100);
    }, 550);
  };

  const applyPreset = (s, k, items) => {
    if (busy) return;
    setStartInput(String(s));
    setSkipInput(k === undefined ? "" : String(k));
    setItemsInput(items.join(", "));
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    setStartInput("1");
    setSkipInput("2");
    setItemsInput("🍍, 🥭");
    setComputed(computeToSpliced(ORIGINAL, "1", "2", "🍍, 🥭"));
    setExecCount(0);
    setPhase("idle");
  };

  const activeStart = phase === "ready" ? computed.actualStart : previewStart;
  const activeSkip = phase === "ready" ? computed.actualSkip : previewSkip;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="ts-dual-arrays">
          {/* Fila 1: Arreglo original (nunca muta) */}
          <div className="ts-row-box">
            <div className="sim-array-label">
              🔒 Arreglo original (nunca muta · length = {ORIGINAL.length}) · corte en <code>start = {activeStart}</code>
              {Number(startInput) < 0 && (
                <> (<code>{ORIGINAL.length} + ({startInput}) = {activeStart}</code>)</>
              )}
            </div>
            <div className="sim-array ts-array">
              {ORIGINAL.map((v, i) => {
                const isCut = i === activeStart;
                const isSkipped = i >= activeStart && i < activeStart + activeSkip;
                return (
                  <div
                    key={i}
                    className={`sim-cell ${isSkipped ? "ts-skipped" : ""}`}
                  >
                    {isCut && <span className="ts-cut-badge">✂️ start [{i}]</span>}
                    {isSkipped && <span className="ts-skip-tag">omitido</span>}
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{v}</span>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Fila 2: Nuevo arreglo retornado */}
          <div className="ts-row-box result">
            <div className="sim-array-label">
              📤 Nuevo arreglo retornado (<code>toSpliced()</code> · length = {computed.result.length})
            </div>
            <div className="sim-array ts-array">
              <AnimatePresence initial={false} mode="popLayout">
                {computed.result.map((entry, newIdx) => {
                  const isNew = entry.kind === "new";
                  const isMoved = entry.kind === "shift" && entry.origIdx !== newIdx;
                  return (
                    <motion.div
                      key={`${entry.v}-${newIdx}`}
                      layout
                      className={`sim-cell ${isNew ? "ts-inserted" : ""} ${isMoved ? "ts-shifted" : ""}`}
                      initial={{ opacity: 0, scale: 0.65, y: 12 }}
                      animate={{ opacity: 1, scale: 1, y: 0 }}
                      exit={{ opacity: 0, scale: 0.65 }}
                      transition={{ type: "spring", stiffness: 320, damping: 24 }}
                    >
                      {isNew && <span className="ts-ins-tag">nuevo</span>}
                      {isMoved && <span className="ts-move-tag">era [{entry.origIdx}]</span>}
                      <span className="sim-cell-index">{newIdx}</span>
                      <span className="sim-cell-value">{entry.v}</span>
                    </motion.div>
                  );
                })}
              </AnimatePresence>
              {computed.result.length === 0 && (
                <span className="pop-empty-note">[ ] nuevo arreglo vacío</span>
              )}
            </div>
          </div>
        </div>

        <div className="pop-candidate-line">
          Elementos omitidos en la copia (no devueltos por <code>toSpliced()</code>):{" "}
          <code>{fmtArr(computed.skipped.length ? computed.skipped : [])}</code> · Insertados:{" "}
          <code>{fmtArr(computed.items)}</code>
          {previewItems.length !== computed.items.length && (
            <> · Vista previa de ítems a insertar: <code>{fmtArr(previewItems)}</code></>
          )}
        </div>

        {/* Controles de start, skipCount e items */}
        <div className="ts-params-bar">
          <div className="ts-field">
            <label>
              <span>start</span>
              <span className="ts-field-hint">norm: [{previewStart}]</span>
            </label>
            <input
              type="number"
              className="ts-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
          </div>
          <div className="ts-field">
            <label>
              <span>skipCount</span>
              <span className="ts-field-hint">norm: {previewSkip}</span>
            </label>
            <input
              type="text"
              className="ts-num-input"
              value={skipInput}
              placeholder="vacío o Infinity = hasta el final"
              onChange={(e) => setSkipInput(e.target.value)}
            />
          </div>
          <div className="ts-field">
            <label>
              <span>item1, ..., itemN</span>
              <span className="ts-field-hint">{previewItems.length} items</span>
            </label>
            <input
              type="text"
              className="sim-input"
              value={itemsInput}
              onChange={(e) => setItemsInput(e.target.value)}
              placeholder="ej: 🍍, 🥭"
            />
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => runToSpliced()} disabled={busy}>
            <Play size={14} /> Ejecutar toSpliced()
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="ts-presets">
          <span className="ts-preset-label">Presets:</span>
          <button className="ts-preset-btn" onClick={() => applyPreset(1, 2, ["🍍", "🥭"])} disabled={busy}>
            Reemplazar (1, 2, "🍍", "🥭")
          </button>
          <button className="ts-preset-btn" onClick={() => applyPreset(2, 0, ["🥥"])} disabled={busy}>
            Insertar (2, 0, "🥥")
          </button>
          <button className="ts-preset-btn" onClick={() => applyPreset(-2, 1, [])} disabled={busy}>
            Negativo (-2, 1)
          </button>
          <button className="ts-preset-btn" onClick={() => applyPreset(1, "Infinity", ["⭐"])} disabled={busy}>
            skipCount = Infinity (1, Infinity, "⭐")
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">original.length</span>
          <span className="state-value">{ORIGINAL.length}</span>
          <span className="state-desc">Permanece intacto (<code>{fmtArr(ORIGINAL)}</code>).</span>
        </div>
        <div className="state-card">
          <span className="state-label">copia.length (retorno)</span>
          <motion.span
            key={computed.result.length}
            className="state-value accent"
            initial={{ scale: 1.35 }}
            animate={{ scale: 1 }}
          >
            {computed.result.length}
          </motion.span>
          <span className="state-desc">Longitud del nuevo arreglo retornado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">omitidos (no retornados)</span>
          <span className="state-value">{computed.skipped.length}</span>
          <span className="state-desc">
            <code>{fmtArr(computed.skipped)}</code> — <code>toSpliced()</code> devuelve el arreglo nuevo, no estos ítems.
          </span>
        </div>
        <div className="state-card">
          <span className="state-label">ejecuciones</span>
          <span className="state-value">{execCount}</span>
          <span className="state-desc">Nuevas copias generadas en esta sesión.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ts-${phase}`}>
            {phase === "computing" && "⚙️ CONSTRUYENDO COPIA"}
            {phase === "ready" && "🟢 COPIA LISTA · ORIGINAL INTACTO"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "computing" && "Copiando segmentos y aplicando start / skipCount…"}
            {phase === "ready" && "Nuevo arreglo creado sin mutar el origen."}
            {phase === "idle" && "Ajustá parámetros o pulsá un preset."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar y densificar", line: "// Normalizar start y skipCount\n// Si el origen es disperso, un hueco se lee como undefined" },
  { tag: "paso 2 · copiar previos a start", line: "const out = [];\nfor (let i = 0; i < start; i++) out.push(src[i]);" },
  { tag: "paso 3 · omitir, insertar y copiar cola", line: "// Saltar skipCount ítems (start .. start + skipCount - 1)\n// Anexar item1..itemN y copiar desde start + skipCount" },
  { tag: "paso 4 · doble salida", line: "// src queda sin cambios\nreturn out; // Nuevo Array editado" },
];

function ToSplicedExecutionFlow() {
  const [mode, setMode] = useState("edit"); // edit | infinity
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isEdit = mode === "edit";
  const path = ["s1", "s2", "s3", "s4", "outs"];
  const lastStep = path.length - 1;
  const lineFor = [0, 1, 2, 3, 3];

  const reset = () => { setStep(-1); setRunning(false); };
  const changeMode = (m) => { setMode(m); reset(); };
  const run = () => { setStep(0); setRunning(true); };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1150);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const keyOf = (id) => (id === "outArr" || id === "outVal" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1", type: "toSplicedFlow", position: { x: 220, y: 0 },
      data: {
        tag: "1 · NORMALIZAR Y DENSIFICAR",
        title: isEdit ? "start = 1 · skipCount = 2" : "start = 1 · skipCount = Infinity",
        desc: "Huecos dispersos → undefined",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2", type: "toSplicedFlow", position: { x: 220, y: 135 },
      data: {
        tag: "2 · COPIAR PREVIOS A START",
        title: 'out = ["🍎"]',
        desc: "Copia índices 0 .. start - 1",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3", type: "toSplicedFlow", position: { x: 220, y: 270 },
      data: {
        tag: "3 · OMITIR, INSERTAR Y COPIAR RESTO",
        title: isEdit ? '+ ["🍍"] + cola ["🍓"]' : '+ ["⭐"] (sin cola)',
        desc: isEdit ? 'Omite ["🍌", "🍇"], inserta "🍍", copia "🍓"' : "Omite todo desde [1], inserta ⭐",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "s4", type: "toSplicedFlow", position: { x: 220, y: 405 },
      data: {
        tag: "4 · DOBLE SALIDA",
        title: "Entregar resultado",
        desc: "Original intacto vs. nuevo array",
        color: "#4ade80",
        state: stateOf("s4"),
      },
    },
    {
      id: "outArr", type: "toSplicedFlow", position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "src = [🍎, 🍌, 🍇, 🍓]",
        desc: "sin cambios (no muta)",
        color: "#60a5fa",
        state: stateOf("outArr"),
      },
    },
    {
      id: "outVal", type: "toSplicedFlow", position: { x: 390, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isEdit ? 'return [🍎, 🍍, 🍓]' : 'return [🍎, ⭐]',
        desc: "Nuevo Array editado",
        color: "#4ade80",
        state: stateOf("outVal"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", "start listo"],
    ["s2", "s3", "previos copiados"],
    ["s3", "s4", "copia armada"],
    ["s4", "outArr", "intacto"],
    ["s4", "outVal", "retorna"],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const act = step === idx;
    const done = step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
      },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineFor[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <div className="pop-toggle">
          <button className={isEdit ? "on" : ""} onClick={() => changeMode("edit")} disabled={running}>
            toSpliced(1, 2, "🍍")
          </button>
          <button className={!isEdit ? "on" : ""} onClick={() => changeMode("infinity")} disabled={running}>
            toSpliced(1, Infinity, "⭐")
          </button>
        </div>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="interactive-grid">
        <div className="diagram-wrap interactive-diagram">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            fitView
            onInit={refit}
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            zoomOnScroll={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Pseudocódigo interno de toSpliced()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isEdit && '✅ retorno = ["🍎", "🍍", "🍓"] · original sigue en ["🍎", "🍌", "🍇", "🍓"]'}
            {finished && !isEdit && '✅ retorno = ["🍎", "⭐"] · original sigue en ["🍎", "🍌", "🍇", "🍓"]'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN / COPIA INMUTABLE
   ══════════════════════════════════════════════ */
function ToSplicedMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [
    { v: "🍎", skip: false },
    { v: "🍌", skip: true },
    { v: "🍇", skip: true },
    { v: "🍓", skip: false },
  ];

  const copyOut = [
    { v: "🍎", kind: "keep" },
    { v: "🍍", kind: "new" },
    { v: "🍓", kind: "shift", was: 3 },
  ];

  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1100));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Generando copia…" : 'Ejecutar toSpliced(1, 2, "🍍")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔒 ORIGINAL</span>
            <span className="mut-side-title">arreglo base (no muta)</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className={`mut-cell mut-cell-frozen ${done && item.skip ? "ts-mut-skip" : ""}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item.v}</span>
                {done && item.skip && <span className="ts-mut-badge-skip">omitido en copia</span>}
              </div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value">4</span>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div
            animate={phase === "running" ? { x: [0, 10, 0] } : {}}
            transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}
          >
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">toSpliced()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO ARRAY" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · nuevo arreglo editado</span>
          </div>
          <div className="mut-array-row">
            {(done ? copyOut : before.map((b) => ({ v: b.v, kind: "keep" }))).map((item, i) => (
              <motion.div
                key={`${item.v}-${i}`}
                layout
                className={`mut-cell mut-cell-frozen ${done && item.kind === "new" ? "ts-mut-new" : ""} ${done && item.kind === "shift" ? "ts-mut-shift" : ""}`}
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
              >
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item.v}</span>
                {done && item.kind === "new" && <span className="ts-mut-badge-new">insertado</span>}
                {done && item.kind === "shift" && <span className="ts-mut-badge-was">era [{item.was}]</span>}
              </motion.div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span
              key={done ? 3 : 4}
              className="mut-meta-value green"
              initial={{ scale: 1.4 }}
              animate={{ scale: 1 }}
            >
              {done ? 3 : 4}
            </motion.span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · referencia y estado del original</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: done ? 1 : 0.35, scale: 1 }}
            >
              {done ? "copia !== original · original intacto" : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🛡️</span>
          <div>
            <strong>Sin mutación del arreglo origen</strong>
            <p>El arreglo original conserva todos sus elementos, incluidos <code>"🍌"</code> y <code>"🍇"</code>.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🆕</span>
          <div>
            <strong>Retorna el nuevo arreglo completo</strong>
            <p>Recibís <code>["🍎", "🍍", "🍓"]</code> como una nueva instancia en memoria (<code>copia !== original</code>).</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar toSpliced(1, 2, "🍍") para comparar original vs. copia.'}
        {phase === "running" && "⚙️ Construyendo nuevo arreglo sin alterar el original…"}
        {phase === "done" && '✅ Listo · retorno = ["🍎", "🍍", "🍓"] · original sigue en ["🍎", "🍌", "🍇", "🍓"]'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS CON RETROALIMENTACIÓN
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const arr = ["a", "b", "c", "d"];\nconst res = arr.toSpliced(1, 2);`,
    question: "¿Qué valores tienen `arr` y `res` al finalizar?",
    hint: "toSpliced() NO muta `arr` y devuelve el nuevo arreglo editado (no los elementos omitidos).",
    options: [
      { text: 'arr = ["a", "b", "c", "d"]   ·   res = ["a", "d"]', correct: true, feedback: '✅ arr queda intacto y res recibe el nuevo arreglo sin los 2 elementos omitidos desde [1].' },
      { text: 'arr = ["a", "d"]   ·   res = ["b", "c"]', correct: false, feedback: "❌ Ese es el comportamiento mutador de splice(), no de toSpliced()." },
      { text: 'arr = ["a", "b", "c", "d"]   ·   res = ["b", "c"]', correct: false, feedback: "❌ toSpliced() no devuelve los elementos omitidos, devuelve el nuevo arreglo resultante." },
      { text: 'arr = ["a", "d"]   ·   res = ["a", "d"]', correct: false, feedback: "❌ arr nunca es mutado por toSpliced()." },
    ],
    explanation: "toSpliced() devuelve el nuevo arreglo completo y deja el arreglo original sin modificar.",
  },
  {
    code: `const nums = [1, 2, 3, 4];\nnums.toSpliced(1, 1, 99);\nconsole.log(nums);`,
    question: "⚠️ Caso trampa: se llama a `toSpliced()` sin guardar su retorno. ¿Qué imprime `console.log(nums)`?",
    hint: "Al ser un método no mutador, ignorar el valor de retorno significa descartar el resultado.",
    options: [
      { text: "[1, 2, 3, 4]", correct: true, feedback: "✅ toSpliced() no modifica nums in-place; como no guardaste el retorno, el nuevo arreglo se pierde." },
      { text: "[1, 99, 3, 4]", correct: false, feedback: "❌ Eso pasaría si hicieras `nums = nums.toSpliced(1, 1, 99)` o si usaras `splice()`." },
      { text: "[1, 3, 4]", correct: false, feedback: "❌ nums permanece igual." },
      { text: "undefined", correct: false, feedback: "❌ nums sigue siendo el arreglo original." },
    ],
    explanation: "En métodos copying como toSpliced(), siempre debés capturar o retornar el valor devuelto.",
  },
  {
    code: `const a = ["x", "y", "z"];\nconst b = a.toSpliced(1, undefined, "NEW");`,
    question: "⚠️ Caso trampa: se pasa `undefined` como `skipCount` intentando borrar hasta el final. ¿Qué pasa?",
    hint: "En JavaScript, convertir `undefined` a entero para skipCount da `0` (no borra nada), a diferencia de omitir el argumento.",
    options: [
      { text: 'b = ["x", "NEW", "y", "z"]   (no omite "y" ni "z")', correct: true, feedback: '✅ undefined se convierte en 0, así que skipCount = 0: inserta "NEW" en [1] sin omitir elementos.' },
      { text: 'b = ["x", "NEW"]', correct: false, feedback: "❌ Para borrar hasta el final pasando ítems posteriores debés usar Infinity, no undefined." },
      { text: 'b = ["x", "y", "z"]', correct: false, feedback: "❌ Sí inserta 'NEW' en el índice 1." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ No lanza error; convierte undefined a 0." },
    ],
    explanation: "Omitir skipCount borra hasta el final, pero pasar `undefined` explícitamente lo convierte en 0.",
  },
  {
    code: `const a = ["x", "y", "z"];\nconst b = a.toSpliced(1, Infinity, "NEW");`,
    question: "Ahora se usa `Infinity` como `skipCount` con un ítem nuevo. ¿Cómo queda `b`?",
    hint: "skipCount = Infinity omite todos los elementos desde `start` hasta el final, y luego anexa `item1..itemN`.",
    options: [
      { text: 'b = ["x", "NEW"]', correct: true, feedback: '✅ Desde índice 1 hasta el final se omiten "y" y "z", y se agrega "NEW".' },
      { text: 'b = ["x", "NEW", "y", "z"]', correct: false, feedback: "❌ Eso ocurría con undefined (0), no con Infinity." },
      { text: 'b = ["NEW"]', correct: false, feedback: "❌ El elemento en el índice 0 ('x') está antes de start = 1 y se conserva." },
      { text: "RangeError: Invalid array length", correct: false, feedback: "❌ Infinity se acota al largo restante del arreglo." },
    ],
    explanation: "Usar `Infinity` como skipCount es la forma segura de omitir hasta el final y seguir pasando ítems a insertar.",
  },
  {
    code: `const arr = [10, 20, 30, 40, 50];\nconst out = arr.toSpliced(1, 3);`,
    question: "⚠️ Caso trampa: ¿qué significa el `3` en `arr.toSpliced(1, 3)`?",
    hint: "El segundo argumento es `skipCount` (cantidad de elementos omitidos desde start), no un índice final.",
    options: [
      { text: "Omite 3 elementos desde [1] (20, 30, 40) → out = [10, 50]", correct: true, feedback: "✅ Empieza en [1] y omite 3 elementos (20, 30 y 40); quedan 10 y 50." },
      { text: "Omite desde [1] hasta el índice 3 (20, 30) → out = [10, 40, 50]", correct: false, feedback: "❌ skipCount es cantidad de elementos a omitir, no un índice final." },
      { text: "Inserta el número 3 en el índice 1", correct: false, feedback: "❌ Los ítems a insertar van a partir del tercer argumento." },
      { text: "Omite los últimos 3 elementos", correct: false, feedback: "❌ Para contar desde el final va en el primer parámetro (`start`), no en el segundo." },
    ],
    explanation: "`skipCount` siempre indica cuántos elementos saltar desde `start`.",
  },
  {
    code: `const orig = [1, 2, 3];\nconst copy = orig.toSpliced(0, 0, 0);\nconsole.log(copy !== orig);`,
    question: "¿Qué imprime `console.log(copy !== orig)`?",
    hint: "Compará identidad de referencia en memoria, no el contenido de los elementos.",
    options: [
      { text: "true", correct: true, feedback: "✅ toSpliced() siempre crea y devuelve una nueva instancia de Array en memoria." },
      { text: "false", correct: false, feedback: "❌ No devuelve la misma referencia que orig." },
      { text: "Depende de si hubo cambios", correct: false, feedback: "❌ Siempre retorna un nuevo Array distinto al original." },
      { text: "TypeError", correct: false, feedback: "❌ La comparación !== es válida y devuelve un booleano." },
    ],
    explanation: "Inmutabilidad referencial: `copy !== orig` es `true`.",
  },
  {
    code: `const arr = ["a", "b", "c"];\nconst res = arr.toSpliced(-1, 1, "Z");`,
    question: "¿Cómo queda `res` con `start = -1`?",
    hint: "length es 3, así que start = 3 + (-1) = 2 ('c').",
    options: [
      { text: '["a", "b", "Z"]', correct: true, feedback: '✅ -1 apunta al último elemento ("c") y lo reemplaza por "Z" en la copia.' },
      { text: '["Z", "b", "c"]', correct: false, feedback: "❌ -1 cuenta desde el final, no desde el inicio." },
      { text: '["a", "b", "c", "Z"]', correct: false, feedback: "❌ skipCount es 1, por lo que reemplaza el elemento en -1." },
      { text: '["Z", "a", "b", "c"]', correct: false, feedback: "❌ Eso sería unshift/unshift-like en posición 0." },
    ],
    explanation: "start negativo se calcula como `array.length + start`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst res = arr.toSpliced(10, 1, 9);`,
    question: "¿Qué ocurre cuando `start` (10) supera `arr.length` (3)?",
    hint: "Cuando start >= length, no se omite ningún elemento y los nuevos ítems se agregan al final de la copia.",
    options: [
      { text: "res = [1, 2, 3, 9]   ·   arr = [1, 2, 3]", correct: true, feedback: "✅ start se acota al final (3), no omite nada y anexa 9 al final del nuevo array." },
      { text: "res = [1, 2, 3, undefined, 9]", correct: false, feedback: "❌ No rellena con undefined hasta el índice 10." },
      { text: "res = [1, 2, 3]", correct: false, feedback: "❌ El ítem 9 sí se anexa al final." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Un `start` mayor o igual a `length` ubica la inserción al final sin omitir elementos.",
  },
  {
    code: `const items = ["uno", "tres"];\nconst actualizado = items.with(1, "dos");`,
    question: '¿Qué diferencia clave tiene `with(1, "dos")` frente a `toSpliced(1, 1, "dos")`?',
    hint: "Ambos son métodos copying no mutadores, pero with() actúa sobre un único índice.",
    options: [
      { text: "with() reemplaza un único índice sin cambiar length; toSpliced() puede omitir o insertar varios ítems", correct: true, feedback: "✅ with(index, value) edita un solo índice manteniendo la longitud; toSpliced() soporta rangos e inserciones múltiples." },
      { text: "with() muta el arreglo original y toSpliced() no", correct: false, feedback: "❌ Ambos métodos son no mutadores (copian sin mutar)." },
      { text: "with() elimina el elemento del índice 1", correct: false, feedback: "❌ with() sustituye el valor en ese índice." },
      { text: "No existe diferencia alguna", correct: false, feedback: "❌ toSpliced() permite insertar/eliminar múltiples ítems y cambiar length." },
    ],
    explanation: "`with()` es ideal para cambiar un solo índice; `toSpliced()` para insertar, eliminar o reemplazar rangos.",
  },
  {
    code: `const arr = [5, 10, 15];\nconst r = arr.toSpliced();`,
    question: "¿Qué devuelve `arr.toSpliced()` sin argumentos?",
    hint: "Si se omite `start`, vale 0; si se omite `skipCount`, vale `len - 0 = 3`.",
    options: [
      { text: "r = [] (nuevo array vacío)   ·   arr = [5, 10, 15]", correct: true, feedback: "✅ start = 0 y skipCount = 3 (hasta el final), omitiendo los 3 elementos en la copia y dejando arr intacto." },
      { text: "r = [5, 10, 15]   ·   arr = [5, 10, 15]", correct: false, feedback: "❌ Al omitir skipCount se omite desde start (0) hasta el final." },
      { text: "r = []   ·   arr = []", correct: false, feedback: "❌ arr nunca se vacía porque toSpliced() no muta." },
      { text: "r = undefined", correct: false, feedback: "❌ Siempre devuelve un Array." },
    ],
    explanation: "Con 0 argumentos, start = 0 y skipCount = length, devolviendo una copia vacía [] sin tocar arr.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás toSpliced(): inmutabilidad, retorno del nuevo array, skipCount, Infinity y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Entendés lo esencial. Revisá los detalles marcados abajo." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá los errores comunes y probá más combinaciones en el simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Jugá con las dos filas del simulador de arriba y reintentá." };
}

function GameOverScreen({ answers, onRestart }) {
  const total = CHALLENGES.length;
  const correctCount = Object.values(answers).filter((a) => a.correct).length;
  const percentage = Math.round((correctCount / total) * 100);
  const congrats = getCongrats(percentage);
  const wrongOnes = CHALLENGES.map((ch, i) => ({ ch, i, ans: answers[i] })).filter((x) => x.ans && !x.ans.correct);

  return (
    <motion.div className="game-over" initial={{ opacity: 0, scale: 0.95 }} animate={{ opacity: 1, scale: 1 }}>
      <div className="game-over-hero">
        <div className="game-over-emoji">{congrats.emoji}</div>
        <h2 className="game-over-title">{congrats.title}</h2>
        <p className="game-over-msg">{congrats.msg}</p>
      </div>
      <div className="game-over-stats">
        <div className="stat-card"><span className="stat-label">Aciertos</span><span className="stat-value green">{correctCount} / {total}</span></div>
        <div className="stat-card"><span className="stat-label">Porcentaje</span><span className="stat-value">{percentage}%</span></div>
        <div className="stat-card"><span className="stat-label">Errores</span><span className="stat-value red">{total - correctCount}</span></div>
      </div>
      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171" }} />
      </div>
      {wrongOnes.length > 0 ? (
        <div className="game-over-wrong">
          <h3>🔍 Repaso de errores</h3>
          {wrongOnes.map(({ ch, i, ans }) => {
            const wrongPick = ch.options[ans.selected];
            const correctOpt = ch.options.find((o) => o.correct);
            return (
              <div key={i} className="review-card">
                <div className="review-header"><span className="review-num">#{i + 1}</span><span className="review-question">{ch.question}</span></div>
                <div className="review-line wrong"><X size={14} /> <strong>Tu respuesta:</strong> <code>{wrongPick.text}</code></div>
                <div className="review-line correct"><Check size={14} /> <strong>Correcta:</strong> <code>{correctOpt.text}</code></div>
                <div className="review-feedback"><Info size={14} /> {wrongPick.feedback}</div>
                <div className="review-explain"><strong>Explicación:</strong> {ch.explanation}</div>
              </div>
            );
          })}
        </div>
      ) : (
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯</div>
      )}
      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function ToSplicedChallenge() {
  const [current, setCurrent] = useState(0);
  const [selected, setSelected] = useState(null);
  const [answered, setAnswered] = useState(false);
  const [answers, setAnswers] = useState({});
  const [showHint, setShowHint] = useState(false);
  const [finished, setFinished] = useState(false);

  const ch = CHALLENGES[current];
  const picked = selected !== null ? ch.options[selected] : null;

  const handleAnswer = (idx) => {
    if (answered) return;
    setSelected(idx);
    setAnswered(true);
    setAnswers((a) => ({ ...a, [current]: { selected: idx, correct: ch.options[idx].correct } }));
  };
  const next = () => {
    if (current === CHALLENGES.length - 1) { setFinished(true); return; }
    setCurrent((c) => c + 1); setSelected(null); setAnswered(false); setShowHint(false);
  };
  const restart = () => {
    setCurrent(0); setSelected(null); setAnswered(false); setAnswers({}); setShowHint(false); setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>}
          <div className="challenge-dots">
            {CHALLENGES.map((_, i) => {
              let cls = "dot";
              if (i === current) cls += " active";
              if (answers[i]?.correct === true) cls += " done";
              if (answers[i]?.correct === false) cls += " wrong";
              return <span key={i} className={cls} />;
            })}
          </div>
        </div>
      </div>

      <CodeBlock code={ch.code} />
      <p className="challenge-question"><Target size={16} /> {ch.question}</p>

      <div className="hint-zone">
        <button className={`hint-btn ${showHint ? "active" : ""}`} onClick={() => setShowHint((s) => !s)}>
          <HintIcon size={14} /> {showHint ? "Ocultar pista" : "Ver pista"}
        </button>
        <AnimatePresence>
          {showHint && (
            <motion.div className="hint-box" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
              <strong>💡 Pista:</strong> {ch.hint}
            </motion.div>
          )}
        </AnimatePresence>
      </div>

      <div className="challenge-options">
        {ch.options.map((opt, i) => {
          const isCorrect = answered && opt.correct;
          const isWrongPick = answered && selected === i && !opt.correct;
          return (
            <button
              key={i}
              className={`challenge-option ${selected === i ? "selected" : ""} ${isCorrect ? "correct" : ""} ${isWrongPick ? "wrong" : ""}`}
              onClick={() => handleAnswer(i)}
              disabled={answered}
            >
              <span className="option-letter">{String.fromCharCode(65 + i)}</span>
              <span className="option-text">{opt.text}</span>
              {isCorrect && <Check size={18} className="opt-icon-ok" />}
              {isWrongPick && <X size={18} className="opt-icon-bad" />}
            </button>
          );
        })}
      </div>

      <AnimatePresence>
        {answered && (
          <motion.div className="challenge-feedback" initial={{ opacity: 0, y: -8 }} animate={{ opacity: 1, y: 0 }}>
            <div className={`feedback-badge ${picked.correct ? "ok" : "bad"}`}>
              {picked.correct ? "✅ ¡Correcto!" : "❌ No exactamente"}
            </div>
            <p className="feedback-text">{picked.feedback}</p>
            {picked.correct && <p className="feedback-explain"><strong>Explicación:</strong> {ch.explanation}</p>}
            <button className="feedback-next" onClick={next}>
              {current === CHALLENGES.length - 1 ? "Ver resultados 🏁" : "Siguiente reto"} <ArrowRight size={16} />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}

/* ══════════════════════════════════════════════
   MAPA CONCEPTUAL INTERACTIVO
   ══════════════════════════════════════════════ */
const CONCEPTS = {
  toSpliced: {
    emoji: "🪄",
    title: "toSpliced()",
    desc: "copia editada sin mutar",
    color: "#4ade80",
    code: `const arr = ["a", "b", "c", "d"];\nconst next = arr.toSpliced(1, 2, "X");\n// arr  → ["a", "b", "c", "d"] (intacto)\n// next → ["a", "X", "d"]       (nuevo array)`,
    role: "Centro de esta página: devuelve un nuevo arreglo con los elementos omitidos, insertados o reemplazados a partir de start, sin mutar el arreglo original.",
    extremo: "CUALQUIER ÍNDICE",
    accion: "COPIA Y EDITA",
    retorno: "nuevo Array completo",
    muta: "NO",
    costo: "O(n)",
  },
  splice: {
    emoji: "✂️",
    title: "splice() (mutador)",
    desc: "edita in-place y devuelve borrados",
    color: "#fbbf24",
    code: `const arr = ["a", "b", "c", "d"];\nconst removed = arr.splice(1, 2, "X");\n// arr     → ["a", "X", "d"] (mutado)\n// removed → ["b", "c"]      (eliminados)`,
    role: "Par mutador (splice()): hace la misma edición de rango/inserción, pero muta el arreglo original y devuelve los elementos eliminados; toSpliced() no muta y devuelve el nuevo arreglo.",
    extremo: "CUALQUIER ÍNDICE",
    accion: "MUTA Y CORTA",
    retorno: "Array de eliminados",
    muta: "SÍ",
    costo: "O(n)",
  },
  copyingFamily: {
    emoji: "🧬",
    title: "toReversed / toSorted / with",
    desc: "familia copying",
    color: "#a78bfa",
    code: `const a = [3, 1, 2];\na.toSorted();      // [1, 2, 3] sin mutar\na.toReversed();    // [2, 1, 3] sin mutar\na.with(1, 99);     // [3, 99, 2] un índice`,
    role: "Familia de métodos copying: toReversed(), toSorted() y with() (edición inmutable de un solo índice) comparten la filosofía de devolver copias sin mutar.",
    extremo: "INMUTABILIDAD",
    accion: "COPIA ESPECIALIZADA",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n) / O(n log n)",
  },
  sliceConcat: {
    emoji: "🧩",
    title: "slice() + concat()",
    desc: "alternativa previa",
    color: "#4a9eff",
    code: `const next = [\n  ...arr.slice(0, 1),\n  "X",\n  ...arr.slice(3),\n]; // equivalente manual a toSpliced(1, 2, "X")`,
    role: "Alternativa previa (slice() + concat() / spread): toSpliced() resuelve el mismo objetivo de copia editada de forma más directa, legible y eficiente.",
    extremo: "COMPOSICIÓN",
    accion: "CORTAR Y UNIR",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  refVsVal: {
    emoji: "🪞",
    title: "Referencia vs. contenido",
    desc: "copia !== arr",
    color: "#f472b6",
    code: `const arr = [{ id: 1 }, { id: 2 }];\nconst copy = arr.toSpliced(0, 1);\n// copy !== arr → true (nueva referencia)\n// copia superficial de los elementos`,
    role: "Inmutabilidad de referencia vs. contenido: el nuevo arreglo es una referencia distinta en memoria (copia !== arr), aunque los elementos internos se copian superficialmente (shallow copy).",
    extremo: "MEMORIA",
    accion: "NUEVA REFERENCIA",
    retorno: "Array !== original",
    muta: "NO",
    costo: "O(n)",
  },
};

function ToSplicedConceptMap() {
  const [selected, setSelected] = useState("toSpliced");

  const positions = {
    toSpliced: { x: 330, y: 170 },
    splice: { x: 30, y: 10 },
    copyingFamily: { x: 630, y: 10 },
    sliceConcat: { x: 30, y: 330 },
    refVsVal: { x: 630, y: 330 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toSplicedConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-splice", target: "splice", sh: "l", th: "b", label: "par mutador · sin mutar", color: "#fbbf24", animated: true },
    { id: "e-family", target: "copyingFamily", sh: "r", th: "b", label: "familia copying", color: "#a78bfa" },
    { id: "e-slice", target: "sliceConcat", sh: "l", th: "t", label: "reemplaza slice + concat", color: "#4a9eff", dashed: true },
    { id: "e-ref", target: "refVsVal", sh: "r", th: "t", label: "copia !== arr", color: "#f472b6" },
  ];

  const edges = defs.map((e) => {
    const related = selected === "toSpliced" || selected === e.target;
    return {
      id: e.id,
      source: "toSpliced",
      target: e.target,
      sourceHandle: e.sh,
      targetHandle: e.th,
      label: e.label,
      animated: !!e.animated,
      style: {
        stroke: e.color,
        strokeWidth: related ? 2.2 : 1.2,
        opacity: related ? 1 : 0.4,
        strokeDasharray: e.dashed ? "6 4" : undefined,
      },
      ...lbl(e.color),
    };
  });

  const info = CONCEPTS[selected];

  return (
    <div className="pop-concept">
      <div className="px-picker">
        <span className="px-picker-label">Elegí un concepto:</span>
        {Object.entries(CONCEPTS).map(([id, c]) => (
          <button
            key={id}
            className={`px-pick ${selected === id ? "on" : ""}`}
            style={{ "--c": c.color }}
            onClick={() => setSelected(id)}
          >
            {c.emoji} {c.title}
          </button>
        ))}
      </div>

      <div className="pop-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          onInit={refit}
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="pop-detail">
        <div className="pop-detail-header">
          <span className="pop-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="pop-detail-title">{info.title}</h3>
            <p className="pop-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="pop-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="pop-meta-grid">
          {[
            ["Ámbito", info.extremo],
            ["Acción", info.accion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
            ["Costo", info.costo],
          ].map(([k, v]) => (
            <div key={k} className="pop-meta-item">
              <span className="pop-meta-label">{k}</span>
              <span className="pop-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="pop-detail-hint">👆 Elegí un concepto con los botones o haciendo clic en un nodo del mapa.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-tospliced") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-tospliced", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre toSpliced() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayToSplicedPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🪄</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.toSpliced()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.toSpliced()</code> es la versión <strong>no mutadora</strong> (copia) de <code>Array.prototype.splice()</code>. Devuelve un <strong>nuevo arreglo</strong> con una cantidad de elementos eliminados/omitidos y/o nuevos elementos insertados en una posición dada, sin modificar el arreglo original.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método moderno de la familia <em>copying</em> de arrays en JavaScript (introducido en ES2023) que permite realizar operaciones de inserción, reemplazo o borrado por rango de forma <strong>inmutable</strong>. A diferencia de <code>splice()</code>, no altera el arreglo fuente ni devuelve los elementos eliminados: devuelve directamente el <strong>nuevo arreglo resultante</strong>.
        </p>
        <CodeBlock code={`const original = ["a", "b", "c", "d"];\nconst editado = original.toSpliced(1, 2, "X");\n// original → ["a", "b", "c", "d"] (intacto)\n// editado  → ["a", "X", "d"]      (nuevo arreglo)`} />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Actualizar listas en estado reactivo (React, Redux, Zustand) garantizando una nueva referencia de arreglo sin mutaciones.</li>
          <li>Insertar, reemplazar o quitar elementos de un arreglo manteniendo intacta la versión original para deshacer/comparar.</li>
          <li>Evitar efectos colaterales cuando varios componentes o funciones comparten la misma referencia de un arreglo.</li>
          <li>Reemplazar patrones verbosos de <code>slice()</code> + <code>concat()</code> o <code>[...spread]</code> por una expresión declarativa directa.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros + Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>toSpliced()</code> crea un nuevo arreglo en memoria a partir de los elementos anteriores a <code>start</code>, omite <code>skipCount</code> elementos desde esa posición, anexa los nuevos <code>item1, ..., itemN</code> y copia el resto posterior del arreglo original. Si el arreglo origen tiene huecos (<em>sparse array</em>), los lee como <code>undefined</code> al construir la copia. El arreglo original permanece intacto.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>
                <code>start</code>: índice base cero donde inicia el cambio (convertido a entero). Si es negativo, cuenta desde el final (<code>array.length + start</code>, acotado a <code>0</code> si queda por debajo de <code>-array.length</code>); si se omite, vale <code>0</code>; si es mayor o igual que <code>array.length</code>, no elimina nada y agrega los ítems indicados al final.
              </li>
              <li>
                <code>skipCount</code> <em>(también denominado deleteCount en la sintaxis de splice)</em>: cantidad de elementos a omitir/eliminar desde <code>start</code>. Si se omite o es mayor o igual al resto de elementos desde <code>start</code>, elimina hasta el final; si es <code>0</code> o negativo, no elimina ninguno (ojo: pasar <code>undefined</code> explícitamente se convierte en <code>0</code>, por lo que para borrar hasta el final pasando ítems se usa <code>Infinity</code>).
              </li>
              <li>
                <code>item1, ..., itemN</code> <em>(opcionales)</em>: elementos a insertar a partir de <code>start</code>.
              </li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> (nuevo arreglo editado)</p>
            <p className="param-note">
              Un nuevo arreglo (<code>Array</code>) compuesto por los elementos anteriores a <code>start</code>, los nuevos <code>item1..itemN</code> y los elementos posteriores a <code>start + skipCount</code>. <strong>No devuelve los elementos eliminados</strong> (esos permanecen accesibles en el arreglo original).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Observá dos filas paralelas: arriba el <strong>Arreglo original</strong> (que nunca muta) y abajo el <strong>Nuevo arreglo retornado</strong> (<code>toSpliced(...)</code>). Ajustá <code>start</code> (incluidos negativos), <code>skipCount</code> (o <code>Infinity</code>) y nuevos <code>items</code> para ver qué se omite, qué se inserta y cómo el original no cambia.
        </p>
        <ToSplicedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <p className="muted">
          Desglose paso a paso: normalizar <code>start</code> y <code>skipCount</code> (densificando huecos → <code>undefined</code>), copiar previos a <code>start</code>, omitir/insertar y copiar el resto, y entregar la doble salida.
        </p>
        <ToSplicedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación / copia — original intacto vs. nuevo arreglo</h3>
        <p className="muted">
          Comparación directa entre el arreglo original sin cambios y el nuevo arreglo editado devuelto por <code>toSpliced()</code>.
        </p>
        <ToSplicedMutationDiagram />
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Reemplazar elementos sin mutar el original</h4>
            <CodeBlock code={`const meses = ["Ene", "Feb", "Mar", "Abr"];\nconst copia = meses.toSpliced(1, 2, "FEBRERO", "MARZO");\nconsole.log(meses); // ["Ene", "Feb", "Mar", "Abr"]\nconsole.log(copia); // ["Ene", "FEBRERO", "MARZO", "Abr"]`} />
          </div>
          <div className="example-item">
            <h4>2. Insertar en una posición intermedia (skipCount = 0)</h4>
            <CodeBlock code={`const pasos = ["paso 1", "paso 3"];\nconst conPaso2 = pasos.toSpliced(1, 0, "paso 2");\nconsole.log(pasos);    // ["paso 1", "paso 3"]\nconsole.log(conPaso2); // ["paso 1", "paso 2", "paso 3"]`} />
          </div>
          <div className="example-item">
            <h4>3. Eliminar elementos sin insertar nuevos</h4>
            <CodeBlock code={`const nums = [10, 20, 30, 40];\nconst sin20 = nums.toSpliced(1, 1);\nconsole.log(nums);  // [10, 20, 30, 40]\nconsole.log(sin20); // [10, 30, 40]`} />
          </div>
          <div className="example-item">
            <h4>4. Usar skipCount = Infinity para omitir hasta el final e insertar ítems</h4>
            <CodeBlock code={`const cola = ["A", "B", "C", "D"];\nconst truncada = cola.toSpliced(1, Infinity, "FIN");\nconsole.log(truncada); // ["A", "FIN"]\nconsole.log(cola);     // ["A", "B", "C", "D"]`} />
          </div>
          <div className="example-item">
            <h4>5. Índice start negativo</h4>
            <CodeBlock code={`const letras = ["a", "b", "c", "d"];\nconst editada = letras.toSpliced(-2, 1, "C_NUEVA");\nconsole.log(editada); // ["a", "b", "C_NUEVA", "d"]`} />
          </div>
          <div className="example-item">
            <h4>⚠️ 6. Error clásico: pasar undefined para borrar hasta el final</h4>
            <CodeBlock code={`const arr = [1, 2, 3, 4];\n// ❌ undefined se convierte en 0 (no omite 2, 3 ni 4)\nconst mal = arr.toSpliced(1, undefined, 99); // [1, 99, 2, 3, 4]\n\n// ✅ Usá Infinity para omitir hasta el final\nconst bien = arr.toSpliced(1, Infinity, 99); // [1, 99]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que toSpliced() devuelva los elementos eliminados como lo hace splice()</strong>
              <code>toSpliced()</code> devuelve el <strong>nuevo arreglo completo</strong> ya editado, no los elementos omitidos. Si necesitás inspeccionar los omitidos, podés leerlos del arreglo original (que sigue intacto).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar el valor de retorno y creer que el arreglo original quedó modificado</strong>
              Ejecutar <code>arr.toSpliced(1, 1)</code> sin asignar ni retornar su resultado no muta <code>arr</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar undefined como segundo argumento para borrar hasta el final e insertar ítems</strong>
              Pasar <code>undefined</code> explícitamente convierte <code>skipCount</code> a <code>0</code> y no omite elementos; si querés borrar hasta el final pasando ítems, usá <code>Infinity</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir skipCount (cantidad de elementos omitidos) con un índice final</strong>
              <code>arr.toSpliced(1, 3)</code> omite <strong>3 elementos</strong> a partir del índice 1, no hasta el índice 3.
            </div>
          </div>
        </div>

        <ToSplicedChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Estado en React / Redux:</strong> agregar, quitar o reemplazar un elemento en un array del state sin mutar el estado anterior.</li>
          <li><Briefcase size={14} /> <strong>Listas con historial / Undo:</strong> guardar cada versión editada como un arreglo nuevo mientras conservás las versiones previas.</li>
          <li><Briefcase size={14} /> <strong>Edición segura de colecciones compartidas:</strong> insertar o filtrar rangos sobre un arreglo recibido por parámetro sin alterar el array del llamador.</li>
          <li><Briefcase size={14} /> <strong>Reemplazo limpio de segmentos:</strong> sustituir un bloque de ítems por nuevos valores en una sola expresión inmutable.</li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <p className="muted">
          Conectá <code>toSpliced()</code> con su par mutador <code>splice()</code>, la familia de métodos <em>copying</em> (<code>toReversed()</code>, <code>toSorted()</code>, <code>with()</code>), la alternativa previa <code>slice() + concat()</code> y la diferencia entre referencia y contenido.
        </p>
        <ToSplicedConceptMap />
        <div className="map-notes">
          <p><strong>Par mutador (splice()):</strong> hace la misma edición de rango/inserción, pero muta el arreglo original y devuelve los elementos eliminados; <code>toSpliced()</code> no muta y devuelve el nuevo arreglo.</p>
          <p><strong>Familia de métodos copying:</strong> <code>toReversed()</code>, <code>toSorted()</code> y <code>with()</code> (edición inmutable de un solo índice) siguen el mismo patrón sin mutar.</p>
          <p><strong>Alternativa previa (slice() + concat()):</strong> <code>toSpliced()</code> resuelve el mismo objetivo de copia editada de forma más directa y eficiente.</p>
          <p><strong>Inmutabilidad de referencia vs. contenido:</strong> el nuevo arreglo es una referencia distinta en memoria (<code>copia !== arr</code>).</p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toSpliced()</code> es como <strong>fotocopiar un plano y hacer las correcciones con lápiz rojo sobre la copia</strong>: el plano original en la mesa queda intacto, y lo que entregás es el nuevo plano editado.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/toSpliced" target="_blank" rel="noreferrer">
              Array.prototype.toSpliced()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.toSpliced ( start, skipCount, ...items )</code></li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
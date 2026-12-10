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
import "./ArraySplicePage.css";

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

// Normaliza start igual que la especificación ECMAScript
function normalizeStart(rawStart, len) {
  const s = Number.isNaN(Number(rawStart)) ? 0 : Math.trunc(Number(rawStart));
  if (s < 0) return Math.max(len + s, 0);
  return Math.min(s, len);
}

// Normaliza deleteCount igual que la especificación ECMAScript
function normalizeDeleteCount(rawDel, len, actualStart, hasDelArg) {
  if (!hasDelArg) return len - actualStart;
  const d = Number.isNaN(Number(rawDel)) ? 0 : Math.trunc(Number(rawDel));
  return Math.min(Math.max(d, 0), len - actualStart);
}

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function SpliceFlowNode({ data }) {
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

function SpliceConceptNode({ data }) {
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

const nodeTypes = { spliceFlow: SpliceFlowNode, spliceConcept: SpliceConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const START = ["🍎", "🍌", "🍇", "🍓", "🥝"];

function SpliceSimulator() {
  const nextId = useRef(START.length);
  const timers = useRef([]);
  const makeStart = () => START.map((v, i) => ({ id: i, v, badge: null }));

  const [arr, setArr] = useState(makeStart);
  const [startInput, setStartInput] = useState("1");
  const [deleteInput, setDeleteInput] = useState("2");
  const [itemsInput, setItemsInput] = useState("🍍, 🥭");

  const [retArr, setRetArr] = useState(null);
  const [retSeq, setRetSeq] = useState(0);
  const [calls, setCalls] = useState(0);
  const [lastStats, setLastStats] = useState({ deleted: 0, inserted: 0, shifted: 0 });
  const [phase, setPhase] = useState("idle"); // idle | splicing | mutated

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "splicing";
  const actualStart = normalizeStart(startInput === "" ? 0 : startInput, arr.length);
  const hasDel = deleteInput.trim() !== "";
  const actualDelete = normalizeDeleteCount(deleteInput, arr.length, actualStart, hasDel);
  const parsedItems = itemsInput.split(",").map((s) => s.trim()).filter(Boolean);

  const runSplice = (customStart, customDelete, customItems) => {
    if (busy) return;
    const sRaw = customStart !== undefined ? customStart : startInput;
    const dRaw = customDelete !== undefined ? customDelete : deleteInput;
    const iList = customItems !== undefined
      ? customItems
      : itemsInput.split(",").map((s) => s.trim()).filter(Boolean);

    const st = normalizeStart(sRaw === "" ? 0 : sRaw, arr.length);
    const delCount = normalizeDeleteCount(dRaw, arr.length, st, String(dRaw).trim() !== "");

    setPhase("splicing");
    later(() => {
      const removed = arr.slice(st, st + delCount).map((x) => x.v);
      const beforePart = arr.slice(0, st).map((item) => ({ ...item, badge: null }));
      const insertedPart = iList.map((v) => ({
        id: nextId.current++,
        v,
        badge: "insertado",
      }));
      const tailOriginal = arr.slice(st + delCount);
      const shiftedPart = tailOriginal.map((item, idx) => {
        const oldIdx = st + delCount + idx;
        const newIdx = st + insertedPart.length + idx;
        return {
          ...item,
          badge: oldIdx !== newIdx ? `antes [${oldIdx}]` : null,
        };
      });

      const updated = [...beforePart, ...insertedPart, ...shiftedPart];
      const shiftedCount = tailOriginal.filter((_, idx) => st + delCount + idx !== st + insertedPart.length + idx).length;

      setArr(updated);
      setRetArr(removed);
      setRetSeq((s) => s + 1);
      setCalls((c) => c + 1);
      setLastStats({
        deleted: removed.length,
        inserted: insertedPart.length,
        shifted: shiftedCount,
      });
      setPhase("mutated");
      later(() => setPhase("idle"), 1100);
    }, 650);
  };

  const applyPreset = (s, d, items) => {
    if (busy) return;
    setStartInput(String(s));
    setDeleteInput(d === undefined ? "" : String(d));
    setItemsInput(items.join(", "));
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    nextId.current = START.length;
    setArr(makeStart());
    setStartInput("1");
    setDeleteInput("2");
    setItemsInput("🍍, 🥭");
    setRetArr(null);
    setCalls(0);
    setLastStats({ deleted: 0, inserted: 0, shifted: 0 });
    setPhase("idle");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo actual · corte en <code>start = {actualStart}</code>
            {Number(startInput) < 0 && (
              <> (resuelto desde <code>{arr.length} + ({startInput}) = {actualStart}</code>)</>
            )}
          </div>

          <div className="sim-array splice-array">
            <AnimatePresence initial={false} mode="popLayout">
              {arr.map((item, i) => {
                const isCutPoint = i === actualStart;
                const willDelete = i >= actualStart && i < actualStart + actualDelete;
                const isInserted = item.badge === "insertado";
                const isShifted = item.badge && item.badge.startsWith("antes");

                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={`sim-cell ${willDelete ? "sp-delete" : ""} ${isInserted ? "sp-inserted" : ""} ${isShifted ? "sp-shifted" : ""}`}
                    initial={{ opacity: 0, scale: 0.55, y: -16 }}
                    animate={
                      busy && willDelete
                        ? { opacity: 0.45, scale: 0.85, y: -22 }
                        : { opacity: 1, scale: 1, y: 0 }
                    }
                    exit={{ opacity: 0, scale: 0.4, y: -42 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  >
                    {isCutPoint && <span className="sp-cut-badge">✂️ start [{i}]</span>}
                    {willDelete && <span className="sp-del-tag">eliminar</span>}
                    {!willDelete && isInserted && <span className="sp-ins-tag">nuevo</span>}
                    {!willDelete && isShifted && <span className="sp-move-tag">{item.badge}</span>}
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{item.v}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {arr.length === 0 && (
              <span className="pop-empty-note">[ ] arreglo vacío (start = 0 · solo inserción disponible)</span>
            )}
          </div>

          <div className="pop-candidate-line">
            Vista previa: desde índice <strong>{actualStart}</strong> se eliminarán{" "}
            <strong style={{ color: "#fda4af" }}>{actualDelete}</strong>{" "}
            {actualDelete === 1 ? "elemento" : "elementos"}
            {parsedItems.length > 0 ? (
              <> y se insertarán <strong style={{ color: "#86efac" }}>{parsedItems.length}</strong> (<code>{fmtArr(parsedItems)}</code>)</>
            ) : (
              <> sin insertar nuevos elementos</>
            )}
            .
          </div>
        </div>

        {/* Bloque separado de retorno */}
        <div className={`pop-return ${retArr !== null ? "has" : ""}`}>
          <div className="pop-return-label">📤 Arreglo retornado (elementos eliminados)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={retSeq}
              className="pop-return-value"
              initial={{ opacity: 0, y: -18, scale: 0.7 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {retArr !== null ? fmtArr(retArr) : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="pop-return-type">
            {retArr !== null
              ? `Array (${retArr.length} ${retArr.length === 1 ? "elemento eliminado" : "elementos eliminados"}) — NO es el arreglo restante`
              : "todavía no ejecutaste splice()"}
          </div>
        </div>

        {/* Parámetros configurables */}
        <div className="sp-params-bar">
          <div className="sp-field">
            <label>
              <span>start</span>
              <span className="sp-field-hint">real: [{actualStart}]</span>
            </label>
            <input
              type="number"
              className="sp-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
          </div>
          <div className="sp-field">
            <label>
              <span>deleteCount</span>
              <span className="sp-field-hint">real: {actualDelete}</span>
            </label>
            <input
              type="number"
              className="sp-num-input"
              value={deleteInput}
              placeholder="omitido = hasta el final"
              onChange={(e) => setDeleteInput(e.target.value)}
            />
          </div>
          <div className="sp-field">
            <label>
              <span>item1, ..., itemN</span>
              <span className="sp-field-hint">{parsedItems.length} items</span>
            </label>
            <input
              type="text"
              className="sim-input"
              value={itemsInput}
              onChange={(e) => setItemsInput(e.target.value)}
              placeholder="ej: 🍍, 🥭 (vacío = solo borrar)"
            />
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => runSplice()} disabled={busy}>
            <Play size={14} /> Ejecutar splice({startInput || 0}{deleteInput !== "" ? `, ${deleteInput}` : ""}{parsedItems.length ? `, ${parsedItems.map(fmt).join(", ")}` : ""})
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="sp-presets">
          <span className="sp-preset-label">Presets:</span>
          <button className="sp-preset-btn" onClick={() => applyPreset(1, 2, [])} disabled={busy}>
            Solo borrar (1, 2)
          </button>
          <button className="sp-preset-btn" onClick={() => applyPreset(2, 0, ["🥥"])} disabled={busy}>
            Solo insertar (2, 0, "🥥")
          </button>
          <button className="sp-preset-btn" onClick={() => applyPreset(1, 1, ["🍍", "🥭"])} disabled={busy}>
            Reemplazar (1, 1, "🍍", "🥭")
          </button>
          <button className="sp-preset-btn" onClick={() => applyPreset(-2, 1, [])} disabled={busy}>
            Negativo (-2, 1)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">arr.length</span>
          <motion.span
            key={arr.length}
            className="state-value"
            initial={{ scale: 1.4, color: "#4ade80" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.4 }}
          >
            {arr.length}
          </motion.span>
          <span className="state-desc">Cambia según <code>length - eliminados + insertados</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno (eliminados)</span>
          <span className="state-value accent">{retArr !== null ? fmtArr(retArr) : "—"}</span>
          <span className="state-desc">Siempre devuelve un <strong>Array</strong> con lo extraído (<code>[]</code> si <code>deleteCount === 0</code>).</span>
        </div>
        <div className="state-card">
          <span className="state-label">última operación</span>
          <span className="state-value">
            -{lastStats.deleted} / +{lastStats.inserted}
          </span>
          <span className="state-desc">
            Eliminados: <strong>{lastStats.deleted}</strong> · Insertados: <strong>{lastStats.inserted}</strong> · Reindexados: <strong>{lastStats.shifted}</strong>.
          </span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas splice()</span>
          <span className="state-value">{calls}</span>
          <span className="state-desc">Total de mutaciones ejecutadas en esta sesión.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge sp-${phase}`}>
            {phase === "splicing" && "✂️ CORTANDO E INSERTANDO"}
            {phase === "mutated" && "🟢 ARREGLO MUTADO"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "splicing" && "Extrayendo elementos y reajustando índices…"}
            {phase === "mutated" && "Índices reindexados y retorno entregado."}
            {phase === "idle" && "Configurá start, deleteCount e items arriba."}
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
  { tag: "paso 1 · normalizar start", line: "const start = rawStart < 0\n  ? Math.max(len + rawStart, 0)\n  : Math.min(rawStart, len);" },
  { tag: "paso 2 · extraer borrados", line: "const removed = this.slice(start, start + delCount);" },
  { tag: "paso 3 · insertar y reindexar", line: "// Colocar items en start .. start + k - 1\n// Desplazar cola y fijar this.length = len - delCount + k" },
  { tag: "paso 4 · doble salida", line: "return removed; // Array con los eliminados" },
];

function SpliceExecutionFlow() {
  const [mode, setMode] = useState("replace"); // replace | negative
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isReplace = mode === "replace";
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
      id: "s1", type: "spliceFlow", position: { x: 220, y: 0 },
      data: {
        tag: "1 · NORMALIZAR START",
        title: isReplace ? "start = 1 → [1]" : "start = -2 → 4 + (-2) = [2]",
        desc: "Base: [🍎, 🍌, 🍇, 🍓] (len = 4)",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2", type: "spliceFlow", position: { x: 220, y: 135 },
      data: {
        tag: "2 · EXTRAER ELIMINADOS",
        title: isReplace ? 'deleteCount = 2 → ["🍌", "🍇"]' : 'deleteCount = 1 → ["🍇"]',
        desc: "Construye el arreglo de retorno",
        color: "#f43f5e",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3", type: "spliceFlow", position: { x: 220, y: 270 },
      data: {
        tag: "3 · INSERTAR Y REINDEXAR",
        title: isReplace ? 'Insertar "🍍" en [1]' : "Sin inserciones (k = 0)",
        desc: isReplace ? '"🍓" pasa de [3]→[2] · length = 3' : '"🍓" pasa de [3]→[2] · length = 3',
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "s4", type: "spliceFlow", position: { x: 220, y: 405 },
      data: {
        tag: "4 · DOBLE SALIDA",
        title: "Entregar resultado",
        desc: "Original mutado vs. eliminados",
        color: "#4ade80",
        state: stateOf("s4"),
      },
    },
    {
      id: "outArr", type: "spliceFlow", position: { x: 50, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL MUTADO",
        title: isReplace ? "a = [🍎, 🍍, 🍓]" : "a = [🍎, 🍌, 🍓]",
        desc: "length actualizado a 3",
        color: "#fbbf24",
        state: stateOf("outArr"),
      },
    },
    {
      id: "outVal", type: "spliceFlow", position: { x: 390, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isReplace ? 'return ["🍌", "🍇"]' : 'return ["🍇"]',
        desc: "Array de elementos borrados",
        color: "#f43f5e",
        state: stateOf("outVal"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", "índice válido"],
    ["s2", "s3", "slice borrados"],
    ["s3", "s4", "reindexado"],
    ["s4", "outArr", "muta"],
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
          <button className={isReplace ? "on" : ""} onClick={() => changeMode("replace")} disabled={running}>
            a.splice(1, 2, "🍍")
          </button>
          <button className={!isReplace ? "on" : ""} onClick={() => changeMode("negative")} disabled={running}>
            a.splice(-2, 1) (índice negativo)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de splice()</div>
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
            {finished && isReplace && '✅ a = ["🍎", "🍍", "🍓"] · retorno = ["🍌", "🍇"]'}
            {finished && !isReplace && '✅ start -2 → [2] · a = ["🍎", "🍌", "🍓"] · retorno = ["🍇"]'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN
   ══════════════════════════════════════════════ */
function SpliceMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [
    { v: "🍎", del: false },
    { v: "🍌", del: true },
    { v: "🍇", del: true },
    { v: "🍓", del: false },
  ];

  const after = [
    { v: "🍎", type: "keep" },
    { v: "🍍", type: "new" },
    { v: "🍓", type: "shift", was: 3 },
  ];

  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1200));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Cortando e insertando…" : 'Mutar con splice(1, 2, "🍍")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo original (L = 4)</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className={`mut-cell mut-cell-frozen ${item.del ? "sp-mut-del" : ""}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item.v}</span>
                {item.del && <span className="sp-mut-badge-del">se borra</span>}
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
          <span className="mut-arrow-label">splice(1, 2, "🍍")</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · arreglo original mutado</span>
          </div>
          <div className="mut-array-row">
            <AnimatePresence initial={false} mode="popLayout">
              {(done ? after : before.map((b) => ({ v: b.v, type: "keep" }))).map((item, i) => (
                <motion.div
                  key={`${item.v}-${i}`}
                  layout
                  className={`mut-cell mut-cell-frozen ${done && item.type === "new" ? "sp-mut-new" : ""} ${done && item.type === "shift" ? "sp-mut-shift" : ""}`}
                  initial={{ opacity: 0, scale: 0.5 }}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.3, y: -26 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <span className="mut-cell-index">{i}</span>
                  <span className="mut-cell-value">{item.v}</span>
                  {done && item.type === "new" && <span className="sp-mut-badge-new">insertado</span>}
                  {done && item.type === "shift" && <span className="sp-mut-badge-was">antes [{item.was}]</span>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span
              key={done ? 3 : 4}
              className="mut-meta-value green"
              initial={{ scale: 1.5 }}
              animate={{ scale: 1 }}
            >
              {done ? 3 : 4}
            </motion.span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · arreglo retornado (elementos eliminados)</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: done ? 1 : 0.3, scale: 1 }}
            >
              {done ? '["🍌", "🍇"]' : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">✂️</span>
          <div>
            <strong>Doble efecto simultáneo</strong>
            <p>El arreglo original pierde 2 elementos, gana 1 en <code>[1]</code> y reindexa <code>"🍓"</code> de <code>[3]</code> a <code>[2]</code>.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">📦</span>
          <div>
            <strong>Retorno: siempre un Array de eliminados</strong>
            <p>Devuelve <code>["🍌", "🍇"]</code>. Si <code>deleteCount</code> hubiera sido <code>0</code>, devolvería <code>[]</code>.</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Mutar con splice(1, 2, "🍍") para observar ambas salidas.'}
        {phase === "running" && '⚙️ Extrayendo ["🍌", "🍇"], insertando "🍍" en [1] y reindexando…'}
        {phase === "done" && '✅ Mutación completa · arr = ["🍎", "🍍", "🍓"] · retorno = ["🍌", "🍇"]'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS CON RETROALIMENTACIÓN
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const arr = ["a", "b", "c", "d"];\nconst res = arr.splice(1, 2);`,
    question: "¿Qué valores tienen `arr` y `res` tras ejecutar este código?",
    hint: "splice(start, deleteCount) muta el arreglo original y retorna un nuevo array con los elementos eliminados.",
    options: [
      { text: 'arr = ["a", "d"]   ·   res = ["b", "c"]', correct: true, feedback: '✅ Se eliminan 2 elementos desde el índice 1 ("b" y "c"), y eso mismo es lo que retorna splice().' },
      { text: 'arr = ["b", "c"]   ·   res = ["a", "d"]', correct: false, feedback: "❌ Invertiste el arreglo restante con el arreglo retornado." },
      { text: 'arr = ["a", "c", "d"]   ·   res = ["b"]', correct: false, feedback: "❌ El segundo parámetro es deleteCount = 2 (cantidad), no el índice final 2." },
      { text: 'arr = ["a", "d"]   ·   res = 2', correct: false, feedback: "❌ splice() devuelve un Array con los elementos borrados, no la cantidad." },
    ],
    explanation: "splice(1, 2) quita 2 elementos empezando en [1] y los devuelve dentro de un array.",
  },
  {
    code: `const nums = [10, 20, 30, 40, 50];\nconst borrados = nums.splice(1, 3);`,
    question: "⚠️ Caso trampa: ¿cuántos elementos elimina `nums.splice(1, 3)`?",
    hint: "El segundo argumento es `deleteCount` (cantidad de elementos a borrar), NO el índice final como en slice(1, 3).",
    options: [
      { text: "3 elementos: borrados = [20, 30, 40]", correct: true, feedback: "✅ Empieza en índice 1 (20) y borra 3 elementos consecutivos: 20, 30 y 40." },
      { text: "2 elementos: borrados = [20, 30]", correct: false, feedback: "❌ Eso pasaría con slice(1, 3), donde 3 es el índice final exclusivo." },
      { text: "4 elementos: borrados = [20, 30, 40, 50]", correct: false, feedback: "❌ Solo se piden deleteCount = 3 elementos." },
      { text: "1 elemento: borrados = [40]", correct: false, feedback: "❌ start es 1 y deleteCount es 3." },
    ],
    explanation: "En splice(start, deleteCount), el segundo parámetro siempre es una cantidad, nunca una posición final.",
  },
  {
    code: `const letras = ["a", "c", "d"];\nconst res = letras.splice(1, 0, "b");`,
    question: "¿Qué ocurre cuando `deleteCount` es `0` y pasamos un elemento extra?",
    hint: "Con deleteCount = 0 no se borra nada, pero item1 se inserta exactamente en `start`.",
    options: [
      { text: 'letras = ["a", "b", "c", "d"]   ·   res = []', correct: true, feedback: '✅ Inserta "b" en el índice 1 desplazando "c" y "d", y devuelve [] porque no borró nada.' },
      { text: 'letras = ["a", "b", "c", "d"]   ·   res = ["b"]', correct: false, feedback: "❌ splice() solo devuelve los elementos eliminados, nunca los insertados." },
      { text: 'letras = ["a", "b", "d"]   ·   res = ["c"]', correct: false, feedback: "❌ deleteCount es 0, así que 'c' no se elimina." },
      { text: 'letras = ["a", "c", "d"]   ·   res = []', correct: false, feedback: "❌ Aunque no borra nada, sí inserta los argumentos adicionales." },
    ],
    explanation: "arr.splice(idx, 0, item) es el patrón clásico para insertar en cualquier posición intermedia.",
  },
  {
    code: `const colores = ["rojo", "verde", "azul", "amarillo"];\nconst res = colores.splice(-2, 1, "morado");`,
    question: "¿Cómo quedan `colores` y `res` usando un `start` negativo?",
    hint: "length es 4. Un start de -2 se resuelve como 4 + (-2) = 2 ('azul').",
    options: [
      { text: 'colores = ["rojo", "verde", "morado", "amarillo"]   ·   res = ["azul"]', correct: true, feedback: '✅ start = -2 apunta al índice 2 ("azul"), lo reemplaza por "morado" y retorna ["azul"].' },
      { text: 'colores = ["rojo", "morado", "azul", "amarillo"]   ·   res = ["verde"]', correct: false, feedback: "❌ -1 es 'amarillo' (índice 3) y -2 es 'azul' (índice 2)." },
      { text: 'colores = ["rojo", "verde", "azul", "morado"]   ·   res = ["amarillo"]', correct: false, feedback: "❌ Eso ocurriría con start = -1." },
      { text: "Lanza un RangeError por índice negativo", correct: false, feedback: "❌ splice() soporta índices negativos contando desde el final." },
    ],
    explanation: "Cuando start < 0, se calcula array.length + start (si sigue siendo < 0, se ajusta a 0).",
  },
  {
    code: `const items = [10, 20, 30, 40];\nconst cola = items.splice(2);`,
    question: "¿Qué sucede cuando se omite el segundo parámetro (`deleteCount`)?",
    hint: "Si omitís deleteCount, splice() elimina todos los elementos desde `start` hasta el final del arreglo.",
    options: [
      { text: "items = [10, 20]   ·   cola = [30, 40]", correct: true, feedback: "✅ Corta el arreglo a partir del índice 2 y devuelve todo el resto." },
      { text: "items = [10, 20, 40]   ·   cola = [30]", correct: false, feedback: "❌ Omitir deleteCount no equivale a 1, sino a borrar hasta el final." },
      { text: "items = [10, 20, 30, 40]   ·   cola = []", correct: false, feedback: "❌ Eso ocurre si pasás deleteCount = 0 explícitamente: items.splice(2, 0)." },
      { text: "items = []   ·   cola = [10, 20, 30, 40]", correct: false, feedback: "❌ Solo borra desde start = 2 en adelante." },
    ],
    explanation: "arr.splice(start) sin segundo argumento trunca el arreglo desde `start` y retorna los elementos cortados.",
  },
  {
    code: `const nums = [1, 2, 3, 4];\nfor (let i = 0; i < nums.length; i++) {\n  if (nums[i] % 2 === 0 || nums[i] < 4) {\n    nums.splice(i, 1);\n  }\n}\nconsole.log(nums);`,
    question: "⚠️ Caso trampa: bucle `for` hacia adelante eliminando con `splice()`. ¿Qué imprime?",
    hint: "Simulá cada iteración: en i=0 borra el 1, ahora el 2 pasa al índice 0, y luego `i++` salta directo al índice 1 (el 3).",
    options: [
      { text: "[2, 4]", correct: true, feedback: "✅ Al borrar en i=0, el 2 cae en [0] y se salta; luego se borra el 3 en i=1 y el 4 cae en [1] y también se salta." },
      { text: "[]", correct: false, feedback: "❌ El corrimiento de índices hace que se salten elementos tras cada borrado." },
      { text: "[4]", correct: false, feedback: "❌ También se saltó el 2 en la primera iteración." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ splice() sí muta nums dentro del bucle." },
    ],
    explanation: "Para eliminar múltiples items con splice(), recorré el arreglo de atrás hacia adelante (`for (let i = arr.length - 1; i >= 0; i--)`) o usá `.filter()`.",
  },
  {
    code: `const original = ["x", "y", "z"];\nconst copia = original.slice(1, 2);\nconsole.log(original, copia);`,
    question: "⚠️ Caso trampa: aquí se usó `slice()` (con c), no `splice()`. ¿Qué imprime?",
    hint: "slice() NO muta el arreglo original y su segundo argumento es el índice final exclusivo.",
    options: [
      { text: '["x", "y", "z"] ["y"]', correct: true, feedback: '✅ slice() deja original intacto y devuelve una copia superficial con ["y"].' },
      { text: '["x", "z"] ["y"]', correct: false, feedback: "❌ Eso pasaría con splice(1, 1), que sí muta." },
      { text: '["x", "y", "z"] ["y", "z"]', correct: false, feedback: "❌ En slice(1, 2) el índice 2 es exclusivo." },
      { text: '["x"] ["y", "z"]', correct: false, feedback: "❌ Ni muta ni incluye el índice 2." },
    ],
    explanation: "splice() = muta in-place; slice() = extrae copia sin mutar.",
  },
  {
    code: `const tareas = ["lavar", "cocinar", "estudiar"];\nconst idx = tareas.indexOf("dormir"); // -1\ntareas.splice(idx, 1);\nconsole.log(tareas);`,
    question: "⚠️ Caso trampa: `indexOf` no encontró el elemento y devolvió `-1`. ¿Qué hace `tareas.splice(-1, 1)`?",
    hint: "Como splice() interpreta índices negativos desde el final, -1 apunta al último elemento ('estudiar').",
    options: [
      { text: '["lavar", "cocinar"] (¡borra el último por accidente!)', correct: true, feedback: '✅ Trampa real muy frecuente: si no validás `if (idx !== -1)`, splice(-1, 1) elimina el último elemento.' },
      { text: '["lavar", "cocinar", "estudiar"] (no hace nada)', correct: false, feedback: "❌ -1 no se ignora; splice() lo resuelve como length - 1." },
      { text: '["cocinar", "estudiar"] (borra el primero)', correct: false, feedback: "❌ -1 apunta al final, no al inicio." },
      { text: "Lanza un Error de índice inválido", correct: false, feedback: "❌ No lanza ningún error." },
    ],
    explanation: "Siempre verificá `if (idx !== -1)` antes de llamar a `arr.splice(idx, 1)`.",
  },
  {
    code: `const a = [1, 2, 3, 4];\nconst b = a.toSpliced(1, 2, 99);`,
    question: "¿Cómo quedan `a` y `b` con la alternativa moderna `toSpliced()`?",
    hint: "toSpliced() realiza la misma operación sin mutar `a`, devolviendo el nuevo arreglo resultante.",
    options: [
      { text: "a = [1, 2, 3, 4]   ·   b = [1, 99, 4]", correct: true, feedback: "✅ a permanece intacto y b recibe el arreglo actualizado (OJO: no los borrados)." },
      { text: "a = [1, 99, 4]   ·   b = [2, 3]", correct: false, feedback: "❌ Eso sería el comportamiento mutador de splice()." },
      { text: "a = [1, 2, 3, 4]   ·   b = [2, 3]", correct: false, feedback: "❌ A diferencia de splice(), toSpliced() retorna el arreglo resultante completo, no los borrados." },
      { text: "a = [1, 99, 4]   ·   b = [1, 99, 4]", correct: false, feedback: "❌ toSpliced() no modifica el arreglo original." },
    ],
    explanation: "toSpliced() es inmutable y retorna el nuevo array completo (a diferencia de splice(), que retorna los eliminados).",
  },
  {
    code: `const arr = ["a", "b", "c"];\nconst r = arr.splice(10, 1, "d");`,
    question: "¿Qué pasa si `start` (10) es mayor que `arr.length` (3)?",
    hint: "Cuando start > length, se ajusta automáticamente a `arr.length` (el final del arreglo).",
    options: [
      { text: 'arr = ["a", "b", "c", "d"]   ·   r = []', correct: true, feedback: '✅ start se ajusta a 3, no borra nada e inserta "d" al final (equivale a push).' },
      { text: 'arr = ["a", "b", "c", empty × 7, "d"]   ·   r = []', correct: false, feedback: "❌ splice() nunca crea huecos vacíos (sparse slots) en el arreglo." },
      { text: 'arr = ["a", "b", "c"]   ·   r = []', correct: false, feedback: "❌ Aunque no haya elementos que borrar en índice 10, sí inserta 'd' al final." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ Se limita silenciosamente a arr.length." },
    ],
    explanation: "Si start >= arr.length, splice() no elimina nada y simplemente agrega los nuevos elementos al final.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás splice(): start negativo, deleteCount, inserciones, mutación y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos detalles que fallaron abajo." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Entendés la mecánica central. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la lista de errores comunes y probá más combinaciones en el simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Experimentá con los presets del simulador y volvé a intentarlo." };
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

function SpliceChallenge() {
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
  splice: {
    emoji: "✂️",
    title: "splice()",
    desc: "corta, inserta y muta",
    color: "#4ade80",
    code: `const arr = ["a", "b", "c", "d"];\nconst borrados = arr.splice(1, 2, "X");\n// arr      → ["a", "X", "d"]\n// borrados → ["b", "c"]`,
    role: "Centro de esta página: modifica un arreglo en cualquier índice eliminando, insertando o reemplazando elementos in-place y devuelve un array con lo eliminado.",
    extremo: "CUALQUIER ÍNDICE",
    accion: "BORRA / INSERTA",
    retorno: "Array de eliminados",
    muta: "SÍ",
    costo: "O(n)",
  },
  slice: {
    emoji: "🍰",
    title: "slice(inicio, fin)",
    desc: "copia sin mutar",
    color: "#fbbf24",
    code: `const arr = ["a", "b", "c", "d"];\nconst sub = arr.slice(1, 3);\n// arr → ["a", "b", "c", "d"] (intacto)\n// sub → ["b", "c"]`,
    role: "Contraste con slice(): slice(inicio, fin) no muta el arreglo original y extrae un subarreglo copiando (fin exclusivo); splice(start, deleteCount, ...items) sí muta y puede insertar/reemplazar.",
    extremo: "RANGO [inicio, fin)",
    accion: "COPIA SUBARREGLO",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(k)",
  },
  toSpliced: {
    emoji: "🪄",
    title: "toSpliced()",
    desc: "alternativa inmutable",
    color: "#4a9eff",
    code: `const arr = ["a", "b", "c", "d"];\nconst nuevo = arr.toSpliced(1, 2, "X");\n// arr   → ["a", "b", "c", "d"] (intacto)\n// nuevo → ["a", "X", "d"]`,
    role: "Alternativa inmutable moderna (ES2023): devuelve una copia modificada sin mutar el arreglo original. A diferencia de splice(), retorna el arreglo resultante completo.",
    extremo: "CUALQUIER ÍNDICE",
    accion: "COPIA MODIFICADA",
    retorno: "nuevo Array completo",
    muta: "NO",
    costo: "O(n)",
  },
  search: {
    emoji: "🔍",
    title: "indexOf() / findIndex()",
    desc: "ubica start antes",
    color: "#a78bfa",
    code: `const idx = arr.indexOf("b");\nif (idx !== -1) {\n  arr.splice(idx, 1);\n}`,
    role: "Búsqueda previa de índice: indexOf() o findIndex() permiten localizar la posición exacta `start` antes de llamar a splice(). ¡Recordá validar `idx !== -1`!",
    extremo: "BÚSQUEDA",
    accion: "LOCALIZA ÍNDICE",
    retorno: "number (-1 si no está)",
    muta: "NO",
    costo: "O(n)",
  },
  extremes: {
    emoji: "🔁",
    title: "push / pop / shift / unshift",
    desc: "extremos especializados",
    color: "#f472b6",
    code: `arr.splice(arr.length, 0, x); // equivale a push(x)\narr.splice(-1, 1);           // equivale a pop()\narr.splice(0, 1);            // equivale a shift()\narr.splice(0, 0, x);         // equivale a unshift(x)`,
    role: "Relación con push/pop/shift/unshift: splice() generaliza la inserción y borrado en cualquier índice, aunque para extremos simples se prefieren los métodos directos por claridad y rendimiento.",
    extremo: "INICIO O FINAL",
    accion: "CASOS PARTICULARES",
    retorno: "elemento o length",
    muta: "SÍ",
    costo: "O(1) final / O(n) inicio",
  },
};

function SpliceConceptMap() {
  const [selected, setSelected] = useState("splice");

  const positions = {
    splice: { x: 330, y: 170 },
    slice: { x: 30, y: 10 },
    toSpliced: { x: 630, y: 10 },
    search: { x: 30, y: 330 },
    extremes: { x: 630, y: 330 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "spliceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-slice", target: "slice", sh: "l", th: "b", label: "contraste · no muta", color: "#fbbf24" },
    { id: "e-tospliced", target: "toSpliced", sh: "r", th: "b", label: "inmutable moderno (ES2023)", color: "#4a9eff", animated: true, dashed: true },
    { id: "e-search", target: "search", sh: "l", th: "t", label: "ubica start previo", color: "#a78bfa" },
    { id: "e-extremes", target: "extremes", sh: "r", th: "t", label: "generaliza extremos", color: "#f472b6" },
  ];

  const edges = defs.map((e) => {
    const related = selected === "splice" || selected === e.target;
    return {
      id: e.id,
      source: "splice",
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-splice") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-splice", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre splice() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArraySplicePage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.splice()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.splice()</code> es un método <strong>mutador</strong> que cambia el contenido de un arreglo <strong>eliminando</strong> elementos existentes, <strong>insertando</strong> nuevos elementos en su lugar, o haciendo ambas cosas a partir de una posición específica (<code>start</code>), y devuelve un nuevo arreglo con los <strong>elementos eliminados</strong>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la "navaja suiza" de la mutación de arreglos en JavaScript: mientras <code>push</code>, <code>pop</code>, <code>shift</code> y <code>unshift</code> solo operan en los extremos, <code>splice()</code> permite cortar, insertar o reemplazar en <strong>cualquier índice</strong>. Modifica el arreglo original <em>in-place</em> y retorna exclusivamente los elementos extraídos (o <code>[]</code> si no se eliminó ninguno).
        </p>
        <CodeBlock code={`const letras = ["a", "b", "c", "d"];\nconst eliminados = letras.splice(1, 2, "X", "Y");\n// letras     → ["a", "X", "Y", "d"]  (arreglo mutado)\n// eliminados → ["b", "c"]            (valor retornado)`} />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li><strong>Eliminar</strong> uno o varios elementos en una posición intermedia sin dejar huecos <code>undefined</code>.</li>
          <li><strong>Insertar</strong> uno o más elementos en cualquier índice manteniendo ordenados los demás (<code>deleteCount = 0</code>).</li>
          <li><strong>Reemplazar</strong> elementos existentes por una cantidad igual o distinta de nuevos valores en una sola operación.</li>
          <li><strong>Truncar</strong> o extraer la cola completa de un arreglo a partir de un punto de corte.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros + Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al ejecutar <code>arr.splice(start, deleteCount, item1, ..., itemN)</code>, JavaScript normaliza <code>start</code> (si es negativo, calcula <code>length + start</code>), extrae los siguientes <code>deleteCount</code> elementos en un arreglo de retorno, inserta los nuevos <code>k</code> argumentos a partir de <code>start</code>, desplaza los elementos posteriores para cerrar o abrir espacio según la diferencia <code>k - deleteCount</code>, actualiza <code>length</code> y devuelve el arreglo con lo borrado. Su complejidad es <code>O(n)</code> porque reindexa los elementos posteriores al corte.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>
                <code>start</code> <em>(obligatorio en uso normal)</em>: índice donde comienza la modificación. Si es negativo, cuenta desde el final (<code>array.length + start</code>, limitado a <code>0</code> si excede por abajo).
              </li>
              <li>
                <code>deleteCount</code> <em>(opcional)</em>: cantidad de elementos a eliminar desde <code>start</code>. Si se omite en versiones modernas, elimina desde <code>start</code> hasta el final; si es <code>0</code> o negativo, no elimina ninguno.
              </li>
              <li>
                <code>item1, ..., itemN</code> <em>(opcionales)</em>: elementos a insertar a partir de <code>start</code>.
              </li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> (arreglo con los eliminados)</p>
            <p className="param-note">
              Un arreglo que contiene los <strong>elementos eliminados</strong> (en el mismo orden en que estaban). Si <code>deleteCount</code> es <code>0</code> (o negativo), devuelve <code>[]</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Configurá <code>start</code> (incluyendo negativos), <code>deleteCount</code> y uno o más <code>items</code> a insertar. Observá el punto de corte <code>✂️ start</code>, las celdas marcadas en rojo/rosa para eliminarse, las nuevas celdas en verde, el desplazamiento de índices y el arreglo retornado por separado.
        </p>
        <SpliceSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <p className="muted">
          Desglose paso a paso: normalizar <code>start</code>, extraer <code>deleteCount</code> elementos para el retorno, insertar nuevos items reindexando el resto y entregar la doble salida.
        </p>
        <SpliceExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación — original mutado vs. elementos eliminados</h3>
        <p className="muted">
          Comparación visual entre el arreglo original antes del corte y las dos salidas generadas tras ejecutar <code>splice()</code>.
        </p>
        <SpliceMutationDiagram />
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Eliminar elementos en una posición intermedia</h4>
            <CodeBlock code={`const frutas = ["🍎", "🍌", "🍇", "🍓"];\nconst borradas = frutas.splice(1, 2);\nconsole.log(frutas);   // ["🍎", "🍓"]\nconsole.log(borradas); // ["🍌", "🍇"]`} />
          </div>
          <div className="example-item">
            <h4>2. Insertar sin eliminar (deleteCount = 0)</h4>
            <CodeBlock code={`const meses = ["Ene", "Mar", "Abr"];\nconst res = meses.splice(1, 0, "Feb");\nconsole.log(meses); // ["Ene", "Feb", "Mar", "Abr"]\nconsole.log(res);   // []`} />
          </div>
          <div className="example-item">
            <h4>3. Reemplazar elementos (borrar e insertar a la vez)</h4>
            <CodeBlock code={`const pila = ["HTML", "CSS", "jQuery", "Node"];\nconst anterior = pila.splice(2, 1, "React", "TypeScript");\nconsole.log(pila);     // ["HTML", "CSS", "React", "TypeScript", "Node"]\nconsole.log(anterior); // ["jQuery"]`} />
          </div>
          <div className="example-item">
            <h4>4. Usar índice negativo desde el final</h4>
            <CodeBlock code={`const nums = [10, 20, 30, 40];\nnums.splice(-2, 1); // empieza en 4 + (-2) = 2 → borra 30\nconsole.log(nums);  // [10, 20, 40]`} />
          </div>
          <div className="example-item">
            <h4>5. Eliminar desde start hasta el final (omitiendo deleteCount)</h4>
            <CodeBlock code={`const pasos = ["init", "load", "error", "retry"];\nconst descartados = pasos.splice(2);\nconsole.log(pasos);       // ["init", "load"]\nconsole.log(descartados); // ["error", "retry"]`} />
          </div>
          <div className="example-item">
            <h4>6. Eliminar un elemento buscado previamente con indexOf()</h4>
            <CodeBlock code={`const tags = ["js", "react", "css"];\nconst idx = tags.indexOf("react");\nif (idx !== -1) {\n  tags.splice(idx, 1);\n}\nconsole.log(tags); // ["js", "css"]`} />
          </div>
          <div className="example-item">
            <h4>⚠️ 7. Error clásico: confundir el retorno con el arreglo restante</h4>
            <CodeBlock code={`let lista = ["a", "b", "c"];\nlista = lista.splice(1, 1); // ❌ lista ahora es ["b"] (lo borrado)\n\n// Correcto:\nconst listaOk = ["a", "b", "c"];\nlistaOk.splice(1, 1);       // ✅ listaOk = ["a", "c"]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el valor de retorno de splice() con el arreglo restante</strong>
              <code>const res = arr.splice(1, 1)</code> devuelve un arreglo con lo borrado, no lo que quedó. Si hacés <code>arr = arr.splice(1, 1)</code>, perdés el arreglo original.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el segundo argumento (deleteCount) con un índice final</strong>
              <code>arr.splice(1, 3)</code> elimina <strong>3 elementos</strong> empezando en el índice 1, no desde el índice 1 hasta el índice 3.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar splice() dentro de un bucle for hacia adelante mientras se eliminan elementos</strong>
              Al borrar un elemento, los siguientes se corren hacia la izquierda y el incremento <code>i++</code> provoca que se salten elementos. Iterá hacia atrás (<code>i--</code>) o usá <code>filter()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir splice() (mutador) con slice() (no mutador)</strong>
              <code>splice()</code> modifica el arreglo original y recibe <code>(start, deleteCount, ...items)</code>; <code>slice()</code> no muta y recibe <code>(inicio, finExclusivo)</code>.
            </div>
          </div>
        </div>

        <SpliceChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Eliminar un ítem específico por índice:</strong> borrar una tarea o producto tras localizarlo con <code>findIndex()</code> o <code>indexOf()</code>.</li>
          <li><Briefcase size={14} /> <strong>Reordenamiento Drag & Drop:</strong> extraer un elemento de su posición origen con <code>const [item] = list.splice(from, 1)</code> e insertarlo en el destino con <code>list.splice(to, 0, item)</code>.</li>
          <li><Briefcase size={14} /> <strong>Insertar en medio de una lista ordenada:</strong> colocar un separador, anuncio o elemento nuevo en una posición intermedia sin recrear el array.</li>
          <li><Briefcase size={14} /> <strong>Parchear o sustituir bloques de datos:</strong> reemplazar un rango de registros obsoletos por nuevos registros en memoria.</li>
          <li><Briefcase size={14} /> <strong>Recortar historial o buffer:</strong> descartar todos los elementos a partir de un umbral con <code>arr.splice(limite)</code>.</li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <p className="muted">
          Explorá cómo se relaciona <code>splice()</code> con <code>slice()</code>, la alternativa inmutable <code>toSpliced()</code>, los métodos de búsqueda <code>indexOf() / findIndex()</code> y los métodos de extremos <code>push / pop / shift / unshift</code>.
        </p>
        <SpliceConceptMap />
        <div className="map-notes">
          <p><strong>Contraste con slice():</strong> <code>slice(inicio, fin)</code> no muta el arreglo original y extrae un subarreglo copiando; <code>splice(start, deleteCount, ...items)</code> sí muta el arreglo original y puede insertar/reemplazar.</p>
          <p><strong>Alternativa inmutable moderna:</strong> <code>toSpliced()</code> devuelve una copia modificada sin mutar el arreglo original.</p>
          <p><strong>Búsqueda previa de índice:</strong> <code>indexOf()</code> / <code>findIndex()</code> permiten ubicar <code>start</code> antes de llamar a <code>splice()</code>.</p>
          <p><strong>Relación con push/pop/shift/unshift:</strong> <code>splice()</code> generaliza la inserción y borrado en cualquier índice, aunque para extremos simples suelen preferirse los métodos directos.</p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>splice()</code> es como <strong>editar un tren de vagones en la vía</strong>: vas hasta el vagón <code>start</code>, desenganchás <code>deleteCount</code> vagones (que te llevás en una vía aparte como <strong>valor de retorno</strong>), enganchás los vagones nuevos en ese hueco y volvés a unir el resto del tren para que no quede ningún espacio vacío.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/splice" target="_blank" rel="noreferrer">
              Array.prototype.splice()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.splice ( start, deleteCount, ...items )</code></li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
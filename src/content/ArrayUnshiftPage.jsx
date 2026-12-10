import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Trash2, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayUnshiftPage.css";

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
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function UnshiftFlowNode({ data }) {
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

function UnshiftConceptNode({ data }) {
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

const nodeTypes = { unshiftFlow: UnshiftFlowNode, unshiftConcept: UnshiftConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const START = ["🍌", "🍇"];

function UnshiftSimulator() {
  const nextId = useRef(START.length);
  const timers = useRef([]);
  const makeStart = () => START.map((v, i) => ({ id: i, v, tag: null }));

  const [arr, setArr] = useState(makeStart);
  const [input, setInput] = useState("🍎, 🍓");
  const [ret, setRet] = useState(null);
  const [retSeq, setRetSeq] = useState(0);
  const [calls, setCalls] = useState(0);
  const [lastMoved, setLastMoved] = useState(null);
  const [lastInsertedCount, setLastInsertedCount] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | shifting | mutated | noop

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "shifting";
  const parsedValues = input.split(",").map((s) => s.trim()).filter(Boolean);
  const kPreview = parsedValues.length;

  const executeUnshift = (rawValues) => {
    if (busy) return;
    const values = rawValues.map((s) => s.trim()).filter(Boolean);
    const k = values.length;

    if (k === 0) {
      setRet({ value: arr.length });
      setRetSeq((s) => s + 1);
      setCalls((c) => c + 1);
      setLastMoved(0);
      setLastInsertedCount(0);
      setPhase("noop");
      later(() => setPhase("idle"), 1400);
      return;
    }

    setPhase("shifting");
    later(() => {
      const prevLength = arr.length;
      const newItems = values.map((v) => ({
        id: nextId.current++,
        v,
        tag: "nuevo",
      }));
      const shiftedOld = arr.map((item, idx) => ({
        ...item,
        tag: `antes [${idx}]`,
      }));
      const updated = [...newItems, ...shiftedOld];

      setArr(updated);
      setRet({ value: updated.length });
      setRetSeq((s) => s + 1);
      setCalls((c) => c + 1);
      setLastMoved(prevLength);
      setLastInsertedCount(k);
      setInput("");
      setPhase("mutated");
      later(() => setPhase("idle"), 1100);
    }, 650);
  };

  const handleEmpty = () => {
    if (busy) return;
    setArr([]);
    setPhase("idle");
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    nextId.current = START.length;
    setArr(makeStart());
    setInput("🍎, 🍓");
    setRet(null);
    setCalls(0);
    setLastMoved(null);
    setLastInsertedCount(0);
    setPhase("idle");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">Arreglo actual (mutado en vivo)</div>
          <div className="sim-array unshift-array">
            <AnimatePresence initial={false} mode="popLayout">
              {arr.map((item, i) => {
                const isNew = item.tag === "nuevo";
                const isShifted = item.tag && item.tag.startsWith("antes");
                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={`sim-cell ${isNew ? "un-new" : ""} ${isShifted ? "un-shifted" : ""}`}
                    initial={{ opacity: 0, scale: 0.55, x: -28 }}
                    animate={
                      busy
                        ? { opacity: 1, scale: 1, x: 14 }
                        : { opacity: 1, scale: 1, x: 0 }
                    }
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  >
                    {busy ? (
                      <span className="un-move-tag live">→ [{i}]→[{i + Math.max(kPreview, 1)}]</span>
                    ) : isNew ? (
                      <span className="un-new-tag">nuevo</span>
                    ) : isShifted ? (
                      <span className="un-move-tag">{item.tag}</span>
                    ) : null}
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{item.v}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {arr.length === 0 && <span className="pop-empty-note">[ ] arreglo vacío (length = 0)</span>}
          </div>

          <div className="pop-candidate-line">
            {kPreview > 0 ? (
              <>
                Se insertarán <strong>{kPreview}</strong> {kPreview === 1 ? "elemento" : "elementos"} al inicio en orden:{" "}
                <code>[{parsedValues.map(fmt).join(", ")}]</code>
                {arr.length > 0 && <> · los {arr.length} existentes se correrán <strong>+{kPreview}</strong> {kPreview === 1 ? "posición" : "posiciones"} a la derecha</>}
              </>
            ) : (
              <>Sin argumentos: <code>arr.unshift()</code> no inserta nada y retorna el <code>length</code> actual (<strong>{arr.length}</strong>).</>
            )}
          </div>
        </div>

        <div className={`pop-return ${ret ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de retorno (nuevo length)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={retSeq}
              className="pop-return-value"
              initial={{ opacity: 0, y: -18, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {ret ? fmt(ret.value) : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="pop-return-type">
            {ret ? `typeof → ${typeof ret.value} (NO devuelve el arreglo)` : "todavía no ejecutaste unshift()"}
          </div>
        </div>

        <div className="sim-controls">
          <input
            className="sim-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && executeUnshift(parsedValues)}
            placeholder="Uno o varios valores separados por coma (ej: 🍎, 🍓)…"
          />
          <button className="sim-btn-primary" onClick={() => executeUnshift(parsedValues)} disabled={busy}>
            <Play size={14} /> Ejecutar unshift()
          </button>
        </div>

        <div className="un-quick-presets">
          <span className="un-preset-label">Pruebas rápidas:</span>
          <button className="un-preset-btn" onClick={() => executeUnshift(["🥝"])} disabled={busy}>
            unshift("🥝")
          </button>
          <button className="un-preset-btn" onClick={() => executeUnshift(["A", "B"])} disabled={busy}>
            unshift("A", "B")
          </button>
          <button className="un-preset-btn" onClick={() => executeUnshift([])} disabled={busy}>
            unshift() sin args
          </button>
          <button className="sim-btn-ghost" onClick={handleEmpty} disabled={busy}>
            <Trash2 size={14} /> Vaciar
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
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
          <span className="state-desc">Aumenta en <code>k</code> (cantidad de argumentos recibidos).</span>
        </div>
        <div className="state-card">
          <span className="state-label">último retorno</span>
          <span className="state-value accent">{ret ? fmt(ret.value) : "—"}</span>
          <span className="state-desc">Siempre es un <strong>number</strong> (el nuevo <code>length</code>), nunca el array.</span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas unshift()</span>
          <span className="state-value">{calls}</span>
          <span className="state-desc">Total de ejecuciones realizadas en el simulador.</span>
        </div>
        <div className="state-card">
          <span className="state-label">elementos desplazados</span>
          <span className="state-value">{lastMoved === null ? "—" : lastMoved}</span>
          <span className="state-desc">
            {lastInsertedCount > 0
              ? `Se corrieron ${lastMoved} elementos +${lastInsertedCount} posiciones a la derecha.`
              : "Cuántos elementos previos tuvieron que reindexarse."}
          </span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge un-${phase}`}>
            {phase === "shifting" && "🟡 DESPLAZANDO →"}
            {phase === "mutated" && "🟢 MUTADO AL INICIO"}
            {phase === "noop" && "🔵 SIN ARGUMENTOS"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "shifting" && "Corriendo celdas existentes hacia la derecha…"}
            {phase === "mutated" && "Nuevos elementos colocados en [0 .. k-1]."}
            {phase === "noop" && "k = 0: arreglo intacto, retorna length actual."}
            {phase === "idle" && "Listo para insertar al inicio."}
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
  { tag: "paso 1 · recibir k args", line: "const k = items.length; // v1, v2, ...\nconst L = this.length;" },
  { tag: "paso 2 · desplazar +k", line: "for (let i = L - 1; i >= 0; i--) {\n  this[i + k] = this[i];\n}" },
  { tag: "paso 3 · insertar 0..k-1", line: "for (let j = 0; j < k; j++) {\n  this[j] = items[j];\n}\nthis.length = L + k;" },
  { tag: "paso 4 · doble salida", line: "return this.length; // L + k" },
];

function UnshiftExecutionFlow() {
  const [mode, setMode] = useState("multi"); // multi | single
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const multi = mode === "multi";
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
      id: "s1", type: "unshiftFlow", position: { x: 220, y: 0 },
      data: {
        tag: "1 · RECIBIR ENTRADA",
        title: multi ? 'k = 2 ("🍎", "🍓")' : 'k = 1 ("🍎")',
        desc: "L = 2 elementos existentes ([🍌, 🍇])",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2", type: "unshiftFlow", position: { x: 220, y: 135 },
      data: {
        tag: "2 · DESPLAZAR +k",
        title: "this[i + k] = this[i]",
        desc: multi ? "[0]→[2], [1]→[3] hacia la derecha" : "[0]→[1], [1]→[2] hacia la derecha",
        color: "#fbbf24",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3", type: "unshiftFlow", position: { x: 220, y: 270 },
      data: {
        tag: "3 · INSERTAR Y LENGTH",
        title: multi ? "índices 0 .. 1 · length = 4" : "índice 0 · length = 3",
        desc: multi ? '[0]="🍎", [1]="🍓" en bloque' : '[0]="🍎" al frente',
        color: "#a78bfa",
        state: stateOf("s3"),
      },
    },
    {
      id: "s4", type: "unshiftFlow", position: { x: 220, y: 405 },
      data: {
        tag: "4 · DOBLE SALIDA",
        title: "Entregar resultado",
        desc: "Array mutado vs. nuevo length",
        color: "#4ade80",
        state: stateOf("s4"),
      },
    },
    {
      id: "outArr", type: "unshiftFlow", position: { x: 60, y: 545 },
      data: {
        tag: "SALIDA A · MUTACIÓN",
        title: multi ? "a = [🍎, 🍓, 🍌, 🍇]" : "a = [🍎, 🍌, 🍇]",
        desc: "índices desplazados +k",
        color: "#fbbf24",
        state: stateOf("outArr"),
      },
    },
    {
      id: "outVal", type: "unshiftFlow", position: { x: 380, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: multi ? "return 4 (number)" : "return 3 (number)",
        desc: "nuevo valor de a.length",
        color: "#4ade80",
        state: stateOf("outVal"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", "orden v1..vk"],
    ["s2", "s3", "i → i + k"],
    ["s3", "s4", "L + k"],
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
          <button className={multi ? "on" : ""} onClick={() => changeMode("multi")} disabled={running}>
            a.unshift("🍎", "🍓") (k = 2)
          </button>
          <button className={!multi ? "on" : ""} onClick={() => changeMode("single")} disabled={running}>
            a.unshift("🍎") (k = 1)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de unshift()</div>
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
            {finished && multi && "✅ retorno = 4 · a = [🍎, 🍓, 🍌, 🍇] · desplazados +2"}
            {finished && !multi && "✅ retorno = 3 · a = [🍎, 🍌, 🍇] · desplazados +1"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN
   ══════════════════════════════════════════════ */
function UnshiftMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = ["🍌", "🍇"];
  const after = [
    { v: "🍎", isNew: true },
    { v: "🍓", isNew: true },
    { v: "🍌", was: 0 },
    { v: "🍇", was: 1 },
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
          <Play size={14} /> {phase === "running" ? "Desplazando +2…" : 'Mutar con unshift("🍎", "🍓")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo original (L = 2)</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item}</span>
              </div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value">2</span>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div
            animate={phase === "running" ? { x: [0, 10, 0] } : {}}
            transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}
          >
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">unshift("🍎", "🍓")</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · arreglo mutado (L + k = 4)</span>
          </div>
          <div className="mut-array-row">
            <AnimatePresence initial={false} mode="popLayout">
              {(done ? after : before.map((v) => ({ v, isNew: false }))).map((item, i) => (
                <motion.div
                  key={`${item.v}-${i}`}
                  layout
                  className={`mut-cell mut-cell-frozen ${done && item.isNew ? "un-cell-new" : ""} ${done && !item.isNew ? "un-cell-shifted" : ""}`}
                  initial={{ opacity: 0, scale: 0.5, x: -20 }}
                  animate={{ opacity: 1, scale: 1, x: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <span className="mut-cell-index">{i}</span>
                  <span className="mut-cell-value">{item.v}</span>
                  {done && item.isNew && <span className="un-added-badge">nuevo</span>}
                  {done && !item.isNew && <span className="un-was">antes [{item.was}]</span>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span
              key={done ? 4 : 2}
              className="mut-meta-value green"
              initial={{ scale: 1.5 }}
              animate={{ scale: 1 }}
            >
              {done ? 4 : 2}
            </motion.span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · valor retornado (nuevo length)</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: done ? 1 : 0.3, scale: 1 }}
            >
              {done ? "4" : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">📦</span>
          <div>
            <strong>Inserción en bloque respetando el orden</strong>
            <p><code>"🍎"</code> queda en <code>[0]</code> y <code>"🍓"</code> en <code>[1]</code>. No se invierten.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🔢</span>
          <div>
            <strong>Retorno: el número 4, no el arreglo</strong>
            <p>Quien captura el retorno recibe <code>4</code> (<code>typeof === "number"</code>).</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Mutar con unshift("🍎", "🍓") para ver ambas salidas.'}
        {phase === "running" && "⚙️ Corriendo [0]→[2] y [1]→[3], e insertando los 2 nuevos al inicio…"}
        {phase === "done" && "✅ Mutación completa · length 2 → 4 · retorno = 4"}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS CON RETROALIMENTACIÓN
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const arr = ["b", "c"];\nconst res = arr.unshift("a");`,
    question: "¿Qué valores tienen `arr` y `res` al finalizar?",
    hint: "unshift() muta el arreglo original insertando al inicio y devuelve el nuevo length (un número).",
    options: [
      { text: 'arr = ["a", "b", "c"]   ·   res = 3', correct: true, feedback: "✅ arr recibe 'a' en [0] y res guarda la nueva longitud: 3." },
      { text: 'arr = ["a", "b", "c"]   ·   res = ["a", "b", "c"]', correct: false, feedback: "❌ Error clásico: unshift() NO devuelve el arreglo, devuelve el nuevo length." },
      { text: 'arr = ["b", "c", "a"]   ·   res = 3', correct: false, feedback: "❌ Eso sería push(), que inserta al final." },
      { text: 'arr = ["b", "c"]   ·   res = "a"', correct: false, feedback: "❌ unshift() sí muta el arreglo y retorna un número." },
    ],
    explanation: "unshift() muta arr in-place y retorna un number igual a arr.length después de insertar.",
  },
  {
    code: `const letras = ["C", "D"];\nletras.unshift("A", "B");`,
    question: "¿En qué orden quedan los elementos dentro de `letras`?",
    hint: "Cuando pasás varios argumentos juntos en una sola llamada, se insertan en bloque tal como fueron escritos.",
    options: [
      { text: '["A", "B", "C", "D"]', correct: true, feedback: '✅ Se insertan en bloque respetando el orden: "A" en [0] y "B" en [1].' },
      { text: '["B", "A", "C", "D"]', correct: false, feedback: '❌ No se invierten. Solo quedarían así si hicieras letras.unshift("A") y luego letras.unshift("B") por separado.' },
      { text: '["C", "D", "A", "B"]', correct: false, feedback: "❌ Eso ocurre con push(), no con unshift()." },
      { text: '[["A", "B"], "C", "D"]', correct: false, feedback: "❌ No crea un subarreglo anidado; cada argumento entra como un elemento." },
    ],
    explanation: "arr.unshift(v1, v2) coloca v1 en [0] y v2 en [1]. Es distinto a llamar unshift() dos veces seguidas.",
  },
  {
    code: `const nums = [10, 20];\nnums.unshift(1);\nnums.unshift(2);`,
    question: "⚠️ Caso trampa: ahora se llama unshift() DOS veces por separado. ¿Cómo queda `nums`?",
    hint: "En la primera línea el 1 pasa a ser [0]. En la segunda línea, el 2 se pone delante del 1.",
    options: [
      { text: "[2, 1, 10, 20]", correct: true, feedback: "✅ Paso 1: [1, 10, 20]. Paso 2: el 2 entra al frente → [2, 1, 10, 20]." },
      { text: "[1, 2, 10, 20]", correct: false, feedback: "❌ Eso pasaría con nums.unshift(1, 2) en una sola llamada." },
      { text: "[10, 20, 1, 2]", correct: false, feedback: "❌ Ambas llamadas insertan al índice 0." },
      { text: "[2, 10, 20]", correct: false, feedback: "❌ Ningún elemento se sobrescribe; todos se desplazan." },
    ],
    explanation: "Llamadas sucesivas apilan cada nuevo elemento en el índice 0, invirtiendo el orden de llegada.",
  },
  {
    code: `const items = ["x", "y", "z"];\nconst idxZ = items.indexOf("z"); // 2\nitems.unshift("w");\nconsole.log(items[idxZ]);`,
    question: "⚠️ Caso trampa: ¿qué imprime `console.log(items[idxZ])`?",
    hint: "idxZ vale 2. Al insertar 'w' al inicio (k = 1), todos los índices existentes aumentan en +1.",
    options: [
      { text: '"y"', correct: true, feedback: '✅ items ahora es ["w", "x", "y", "z"]. El índice 2 ahora contiene "y", mientras "z" pasó al 3.' },
      { text: '"z"', correct: false, feedback: '❌ "z" cambió de índice: pasó de [2] a [3].' },
      { text: '"x"', correct: false, feedback: '❌ "x" está en el índice 1.' },
      { text: "undefined", correct: false, feedback: "❌ El índice 2 sigue existiendo, pero apunta a otro elemento." },
    ],
    explanation: "unshift() desplaza todos los índices previos en +k, invalidando referencias basadas en índices guardados.",
  },
  {
    code: `const a = [1, 2, 3];\nconst r = a.unshift();`,
    question: "¿Qué ocurre si llamás `unshift()` sin pasar ningún argumento (k = 0)?",
    hint: "No hay elementos para insertar, pero unshift() siempre cumple su contrato de retorno.",
    options: [
      { text: "a = [1, 2, 3]   ·   r = 3", correct: true, feedback: "✅ No muta nada y devuelve el length actual (3)." },
      { text: "a = [undefined, 1, 2, 3]   ·   r = 4", correct: false, feedback: "❌ Sin argumentos (0 args) no inserta undefined; eso solo pasa con a.unshift(undefined)." },
      { text: "a = [1, 2, 3]   ·   r = undefined", correct: false, feedback: "❌ El retorno de unshift() siempre es un número (length)." },
      { text: "Lanza un SyntaxError", correct: false, feedback: "❌ Es completamente válido llamarlo con 0 argumentos." },
    ],
    explanation: "Con 0 argumentos, k = 0: se desplazan 0 posiciones y retorna this.length.",
  },
  {
    code: `const cola = ["segundo"];\nconst largo = cola.unshift("primero");\nconst atendido = cola.shift();`,
    question: "¿Cuánto valen `largo`, `atendido` y `cola`?",
    hint: "unshift() devuelve length (número); shift() quita del índice 0 y devuelve el elemento.",
    options: [
      { text: 'largo = 2   ·   atendido = "primero"   ·   cola = ["segundo"]', correct: true, feedback: '✅ unshift() devolvió 2 y dejó ["primero", "segundo"]; shift() sacó "primero".' },
      { text: 'largo = "primero"   ·   atendido = 2   ·   cola = ["segundo"]', correct: false, feedback: "❌ Invertiste los valores de retorno de ambos métodos." },
      { text: 'largo = 2   ·   atendido = "segundo"   ·   cola = ["primero"]', correct: false, feedback: "❌ shift() saca del inicio ([0]), no del final." },
      { text: 'largo = 2   ·   atendido = "primero"   ·   cola = ["primero", "segundo"]', correct: false, feedback: "❌ shift() muta el arreglo eliminando el primer elemento." },
    ],
    explanation: "unshift() y shift() son operaciones inversas en el extremo izquierdo (índice 0) del arreglo.",
  },
  {
    code: `const base = [2, 3];\nconst nuevo = [1, ...base];`,
    question: "¿Cómo quedan `base` y `nuevo` usando spread syntax?",
    hint: "La sintaxis de propagación dentro de un literal de array crea una copia nueva sin tocar el original.",
    options: [
      { text: "base = [2, 3]   ·   nuevo = [1, 2, 3]", correct: true, feedback: "✅ Es la alternativa inmutable: base queda intacto y nuevo tiene el elemento al frente." },
      { text: "base = [1, 2, 3]   ·   nuevo = [1, 2, 3]", correct: false, feedback: "❌ El operador spread (...) no muta base." },
      { text: "base = [2, 3]   ·   nuevo = 3", correct: false, feedback: "❌ Eso ocurre con unshift(), no al construir un nuevo literal [1, ...base]." },
      { text: "base = [2, 3]   ·   nuevo = [1, [2, 3]]", correct: false, feedback: "❌ Los tres puntos (...) expanden los elementos de base." },
    ],
    explanation: "En React o Redux, preferí `[nuevoItem, ...arr]` para evitar mutaciones in-place.",
  },
  {
    code: `const lista = ["b"];\nlista.unshift("a");\nconsole.log(lista);`,
    question: "⚠️ Caso trampa: `lista` fue declarada con `const`. ¿Qué ocurre?",
    hint: "`const` protege la referencia de la variable contra reasignación (`lista = ...`), no congela el contenido interno del objeto/array.",
    options: [
      { text: 'Imprime ["a", "b"]', correct: true, feedback: "✅ const permite mutar el contenido del arreglo con unshift(), push(), etc." },
      { text: "TypeError: Assignment to constant variable", correct: false, feedback: "❌ Eso solo pasaría si hicieras `lista = ['a', 'b']`." },
      { text: 'Imprime ["b"] sin cambios', correct: false, feedback: "❌ const no hace que el arreglo sea inmutable (para eso existe Object.freeze)." },
      { text: "Imprime 2", correct: false, feedback: "❌ Se imprimió `lista`, no el retorno de unshift()." },
    ],
    explanation: "const impide reasignar el identificador `lista`, pero permite mutar el arreglo al que apunta.",
  },
  {
    code: `const a = [3, 4];\nconst b = [1, 2];\na.unshift(b);`,
    question: "⚠️ Caso trampa: se pasa un arreglo `b` sin operador spread (`...`). ¿Cómo queda `a`?",
    hint: "unshift() recibe `b` como un único argumento (k = 1), sin desempacarlo.",
    options: [
      { text: "[[1, 2], 3, 4]   (length = 3)", correct: true, feedback: "✅ b entra entero como un solo elemento en a[0]. Para expandir sus items haría falta a.unshift(...b)." },
      { text: "[1, 2, 3, 4]   (length = 4)", correct: false, feedback: "❌ Para lograr eso debes usar spread: `a.unshift(...b)`." },
      { text: "[2, 1, 3, 4]   (length = 4)", correct: false, feedback: "❌ Ni expande ni invierte." },
      { text: "TypeError: Cannot unshift an array", correct: false, feedback: "❌ unshift() acepta elementos de cualquier tipo, incluidos otros arrays." },
    ],
    explanation: "Para anteponer todos los elementos de otro array debes usar `a.unshift(...b)`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst len = arr.unshift([0]);\nconsole.log(len, arr[0]);`,
    question: "¿Qué imprime exactamente este código?",
    hint: "Se pasa 1 argumento (el arreglo `[0]`). ¿Cuánto vale la nueva length y qué quedó en el índice 0?",
    options: [
      { text: "4 [0]", correct: true, feedback: "✅ La nueva length es 4 y arr[0] es el arreglo [0]." },
      { text: "4 0", correct: false, feedback: "❌ arr[0] es el arreglo `[0]`, no el número primitivo `0`." },
      { text: "3 [0]", correct: false, feedback: "❌ Había 3 elementos y se agregó 1 más → length es 4." },
      { text: "[0, 1, 2, 3] 0", correct: false, feedback: "❌ len es el número 4, no el arreglo." },
    ],
    explanation: "arr.length pasa de 3 a 4, y arr[0] almacena la referencia al array [0].",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás unshift(): retorno numérico, inserción en bloque, reindexado y alternativas inmutables." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los detalles marcados abajo." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la lista de errores comunes y volvé a probar en el simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Jugá un poco más con el simulador de arriba y reintentá el reto." };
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

function UnshiftChallenge() {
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
  unshift: {
    emoji: "➡️",
    title: "unshift()",
    desc: "agrega al INICIO",
    color: "#4ade80",
    code: `const arr = ["b", "c"];\nconst len = arr.unshift("a");\n// arr → ["a", "b", "c"]\n// len → 3`,
    role: "Centro de esta página: agrega uno o más elementos al inicio (índice 0), desplaza los existentes +k a la derecha y retorna el nuevo length.",
    extremo: "INICIO",
    accion: "AGREGA",
    retorno: "nuevo length (number)",
    muta: "SÍ",
    costo: "O(n)",
  },
  shift: {
    emoji: "⬅️",
    title: "shift()",
    desc: "quita del INICIO",
    color: "#a78bfa",
    code: `const arr = ["a", "b", "c"];\nconst first = arr.shift();\n// arr   → ["b", "c"]\n// first → "a"`,
    role: "Par opuesto: unshift() agrega al inicio y desplaza a la derecha; shift() quita del inicio y desplaza a la izquierda.",
    extremo: "INICIO",
    accion: "QUITA",
    retorno: "elemento removido",
    muta: "SÍ",
    costo: "O(n)",
  },
  push: {
    emoji: "➕",
    title: "push()",
    desc: "agrega al FINAL",
    color: "#fbbf24",
    code: `const arr = ["b", "c"];\nconst len = arr.push("d");\n// arr → ["b", "c", "d"]\n// len → 3 (sin reindexar)`,
    role: "Contraste con push(): ambos retornan la nueva length, pero push() agrega al final sin reindexar, mientras unshift() agrega al inicio y obliga a reindexar todo el arreglo.",
    extremo: "FINAL",
    accion: "AGREGA",
    retorno: "nuevo length (number)",
    muta: "SÍ",
    costo: "O(1) amortizado",
  },
  immutable: {
    emoji: "🧊",
    title: "[item, ...arr]",
    desc: "alternativa inmutable",
    color: "#4a9eff",
    code: `const arr = ["b", "c"];\nconst next = ["a", ...arr];\n// arr  → ["b", "c"] (intacto)\n// next → ["a", "b", "c"]`,
    role: "Alternativa inmutable: [nuevoItem, ...arr] crea un nuevo arreglo con el elemento al frente sin mutar arr. Ideal para estado en React o Redux.",
    extremo: "INICIO",
    accion: "COPIA + AGREGA",
    retorno: "nuevo arreglo",
    muta: "NO",
    costo: "O(n)",
  },
  constDecl: {
    emoji: "🔒",
    title: "Declaración const",
    desc: "referencia vs. mutación",
    color: "#f472b6",
    code: `const arr = ["b", "c"];\narr.unshift("a"); // ✅ permitido\n// arr = ["x"];   // ❌ TypeError`,
    role: "Declaración const: const impide reasignar la variable del arreglo, pero permite mutarlo con unshift() porque la referencia en memoria sigue siendo la misma.",
    extremo: "REFERENCIA",
    accion: "BLOQUEA REASIGNACIÓN",
    retorno: "N/A",
    muta: "PERMITE MUTAR",
    costo: "O(1)",
  },
};

function UnshiftConceptMap() {
  const [selected, setSelected] = useState("unshift");

  const positions = {
    unshift: { x: 330, y: 170 },
    shift: { x: 30, y: 10 },
    push: { x: 630, y: 10 },
    immutable: { x: 30, y: 330 },
    constDecl: { x: 630, y: 330 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "unshiftConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-shift", target: "shift", sh: "l", th: "b", label: "par opuesto · quita del inicio", color: "#a78bfa", animated: true },
    { id: "e-push", target: "push", sh: "r", th: "b", label: "contraste · final sin reindexar", color: "#fbbf24" },
    { id: "e-imm", target: "immutable", sh: "l", th: "t", label: "inmutable · sin mutar arr", color: "#4a9eff", dashed: true },
    { id: "e-const", target: "constDecl", sh: "r", th: "t", label: "const permite mutar", color: "#f472b6" },
  ];

  const edges = defs.map((e) => {
    const related = selected === "unshift" || selected === e.target;
    return {
      id: e.id,
      source: "unshift",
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
            ["Extremo", info.extremo],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-unshift") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-unshift", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre unshift() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayUnshiftPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">➡️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.unshift()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.unshift()</code> es un método <strong>mutador</strong> que agrega uno o más elementos al <strong>inicio</strong> (índice <code>0</code>) de un arreglo, desplaza todos los elementos existentes hacia la derecha y devuelve la <strong>nueva longitud</strong> (<code>length</code>) del arreglo.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la contraparte en el extremo izquierdo de <code>push()</code> y el opuesto directo de <code>shift()</code>. Opera <em>in-place</em> (modifica el arreglo original directamente) y <strong>no retorna el arreglo modificado</strong>, sino un número entero con el total de elementos tras la inserción.
        </p>
        <CodeBlock code={`const arr = ["b", "c"];\nconst nuevaLongitud = arr.unshift("a");\n// arr           → ["a", "b", "c"]\n// nuevaLongitud → 3`} />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Insertar un elemento prioritario o urgente al comienzo de una lista de tareas o cola.</li>
          <li>Anteponer elementos más recientes al tope de un historial, feed de notificaciones o registro de actividad.</li>
          <li>Agregar un encabezado, fila totalizadora o configuración por defecto en la posición <code>0</code> de una colección.</li>
          <li>Implementar estructuras tipo <strong>pila</strong> (<code>unshift</code> + <code>shift</code>) o <strong>cola de doble extremo (Deque)</strong>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.unshift(v1, ..., vk)</code>, el motor de JavaScript reserva <code>k</code> espacios al frente desplazando cada elemento existente desde su índice <code>i</code> hacia <code>i + k</code> (de atrás hacia adelante para no sobrescribir datos). Luego coloca los <code>k</code> argumentos en los índices <code>0 .. k - 1</code> respetando su orden de entrada, actualiza <code>length = L + k</code> y retorna ese número. Como requiere reindexar todo el arreglo, su complejidad temporal es <code>O(n)</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>elemento1, ..., elementoN</code></p>
            <p className="param-note">
              Acepta <strong>0, 1 o múltiples argumentos</strong> de cualquier tipo. Si se pasan varios (<code>arr.unshift("a", "b")</code>), se insertan <strong>en bloque respetando su orden</strong> (<code>"a"</code> en <code>[0]</code>, <code>"b"</code> en <code>[1]</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code> (entero ≥ 0)</p>
            <p className="param-note">
              Un número entero con el nuevo valor de <code>array.length</code> tras insertar los elementos (<strong>no devuelve el arreglo</strong>).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Ingresá uno o varios valores separados por coma, pulsá <strong>Ejecutar unshift()</strong> y observá cómo las celdas anteriores se desplazan a la derecha (<code>[0] → [1]</code>, etc.), aparecen las nuevas al inicio, se actualiza <code>length</code> y se muestra por separado el valor de retorno en tiempo real.
        </p>
        <UnshiftSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <p className="muted">
          Desglose paso a paso: recibir <code>k</code> argumentos en orden, desplazar los <code>L</code> elementos existentes <code>k</code> posiciones a la derecha (<code>i → i + k</code>), colocar los nuevos elementos en <code>0 .. k - 1</code> y entregar la doble salida.
        </p>
        <UnshiftExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación — arreglo desplazado vs. length retornado</h3>
        <p className="muted">
          Comparación visual entre el arreglo original y el estado mutado tras insertar un bloque de elementos al frente.
        </p>
        <UnshiftMutationDiagram />
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Insertar un único elemento al inicio</h4>
            <CodeBlock code={`const frutas = ["🍌", "🍇"];\nconst total = frutas.unshift("🍎");\nconsole.log(frutas); // ["🍎", "🍌", "🍇"]\nconsole.log(total);  // 3`} />
          </div>
          <div className="example-item">
            <h4>2. Insertar múltiples elementos en bloque</h4>
            <CodeBlock code={`const letras = ["C", "D"];\nletras.unshift("A", "B");\nconsole.log(letras); // ["A", "B", "C", "D"] ("A" queda en [0], "B" en [1])`} />
          </div>
          <div className="example-item">
            <h4>3. Llamadas separadas vs. llamada múltiple</h4>
            <CodeBlock code={`const a = [3, 4];\na.unshift(1, 2); // [1, 2, 3, 4]\n\nconst b = [3, 4];\nb.unshift(1);    // [1, 3, 4]\nb.unshift(2);    // [2, 1, 3, 4]`} />
          </div>
          <div className="example-item">
            <h4>4. Combinar con operador spread (...) para anteponer otro array</h4>
            <CodeBlock code={`const base = [3, 4];\nconst nuevos = [1, 2];\nbase.unshift(...nuevos);\nconsole.log(base); // [1, 2, 3, 4]`} />
          </div>
          <div className="example-item">
            <h4>5. Sobre un arreglo vacío o sin argumentos</h4>
            <CodeBlock code={`const vacio = [];\nvacio.unshift("inicio"); // 1 → vacio = ["inicio"]\nvacio.unshift();         // 1 → sin cambios`} />
          </div>
          <div className="example-item">
            <h4>6. Alternativa inmutable (sin mutar el original)</h4>
            <CodeBlock code={`const original = ["b", "c"];\nconst copia = ["a", ...original];\nconsole.log(original); // ["b", "c"]\nconsole.log(copia);    // ["a", "b", "c"]`} />
          </div>
          <div className="example-item">
            <h4>⚠️ 7. Error clásico: asignar el retorno creyendo que es el array</h4>
            <CodeBlock code={`let lista = [2, 3];\nlista = lista.unshift(1); // ❌ lista ahora es 3 (number)\n\n// Correcto:\nconst listaOk = [2, 3];\nlistaOk.unshift(1);       // ✅ listaOk = [1, 2, 3]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que unshift() retorna el arreglo actualizado en lugar de la nueva length</strong>
              <code>const res = arr.unshift("x")</code> guarda un número (<code>number</code>), no el array. Si hacés <code>arr = arr.unshift("x")</code>, destruís la referencia al arreglo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que múltiples valores quedan en orden inverso</strong>
              Al ejecutar <code>arr.unshift("A", "B")</code>, los argumentos se insertan en bloque respetando su orden (<code>"A"</code> en <code>[0]</code>, <code>"B"</code> en <code>[1]</code>), no invertidos como <code>("B", "A")</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No considerar que todos los índices existentes cambian (+k)</strong>
              Insertar <code>k</code> elementos al inicio desplaza todos los índices previos en <code>+k</code>, rompiendo cualquier referencia basada en índices fijos guardados anteriormente.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar unshift() repetidamente en arreglos muy grandes</strong>
              Cada llamada obliga a desplazar en memoria todos los elementos existentes (<code>O(n)</code>). Hacerlo dentro de bucles sobre miles de registros degrada el rendimiento; en esos casos conviene usar <code>push()</code> y luego <code>reverse()</code>.
            </div>
          </div>
        </div>

        <UnshiftChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Tareas urgentes / prioridad alta:</strong> colar una tarea crítica al frente de una cola de trabajo pendiente.</li>
          <li><Briefcase size={14} /> <strong>Feeds y notificaciones recientes:</strong> agregar el evento más nuevo al inicio de una lista cronológica inversa.</li>
          <li><Briefcase size={14} /> <strong>Historial de navegación o deshacer (Undo):</strong> registrar la acción más reciente en la posición <code>0</code>.</li>
          <li><Briefcase size={14} /> <strong>Encabezados de tablas o reportes:</strong> anteponer una fila de títulos antes de exportar datos a CSV.</li>
          <li><Briefcase size={14} /> <strong>Rutas y breadcrumbs:</strong> reconstruir un camino desde un nodo hijo hacia la raíz anteponiendo cada ancestro.</li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <p className="muted">
          Explorá cómo se conecta <code>unshift()</code> con su par opuesto <code>shift()</code>, su contraste <code>push()</code>, la alternativa inmutable <code>[nuevoItem, ...arr]</code> y la declaración con <code>const</code>.
        </p>
        <UnshiftConceptMap />
        <div className="map-notes">
          <p><strong>Par opuesto (shift()):</strong> <code>unshift()</code> agrega al inicio y desplaza a la derecha; <code>shift()</code> quita del inicio y desplaza a la izquierda.</p>
          <p><strong>Contraste con push():</strong> ambos retornan la nueva <code>length</code>, pero <code>push()</code> agrega al final sin reindexar, mientras <code>unshift()</code> agrega al inicio y obliga a reindexar todo el arreglo.</p>
          <p><strong>Alternativa inmutable:</strong> <code>[nuevoItem, ...arr]</code> crea un nuevo arreglo con el elemento al frente sin mutar <code>arr</code>.</p>
          <p><strong>Declaración const:</strong> <code>const</code> impide reasignar la variable del arreglo, pero permite mutarlo con <code>unshift()</code>.</p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>unshift()</code> es como <strong>sumar a una persona con pase VIP al principio de una fila</strong>: toda la fila tiene que dar un paso hacia atrás para hacerle lugar (el reindexado <code>i → i + k</code>), y el guardia de la puerta solo te dice <strong>cuántas personas hay ahora en total en la fila</strong> (el retorno numérico <code>length</code>).
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/unshift" target="_blank" rel="noreferrer">
              Array.prototype.unshift()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.unshift ( ...items )</code></li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
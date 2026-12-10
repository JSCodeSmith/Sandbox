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
import "./ArrayToSortedPage.css";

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

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ToSortedFlowNode({ data }) {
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

function ToSortedConceptNode({ data }) {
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

const nodeTypes = { toSortedFlow: ToSortedFlowNode, toSortedConcept: ToSortedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DATASETS = {
  numbers: {
    label: "Números [100, 20, 3, 1, 45]",
    values: [100, 20, 3, 1, 45],
  },
  strings: {
    label: 'Textos ["Zapato", "árbol", "casa", "Ángel"]',
    values: ["Zapato", "árbol", "casa", "Ángel"],
  },
  withUndef: {
    label: "Con undefined [30, undefined, 5, undefined, 100]",
    values: [30, undefined, 5, undefined, 100],
  },
};

const SORT_MODES = {
  utf16: {
    label: "Sin compareFn (UTF-16)",
    code: "arr.toSorted()",
    desc: "Convierte elementos no undefined a String y ordena por unidades de código UTF-16.",
    fn: undefined,
  },
  numAsc: {
    label: "Ascendente (a, b) => a - b",
    code: "arr.toSorted((a, b) => a - b)",
    desc: "Devuelve < 0 si a < b (a va antes), 0 si son iguales, > 0 si a > b (b va antes).",
    fn: (a, b) => Number(a) - Number(b),
  },
  numDesc: {
    label: "Descendente (a, b) => b - a",
    code: "arr.toSorted((a, b) => b - a)",
    desc: "Invierte el criterio numérico para ordenar de mayor a menor sin mutar el origen.",
    fn: (a, b) => Number(b) - Number(a),
  },
};

function computeSortedCopy(values, modeKey) {
  const indexed = values.map((v, origIdx) => ({ id: `${origIdx}-${String(v)}`, v, origIdx }));
  const mode = SORT_MODES[modeKey];
  const copy = [...indexed];

  if (mode.fn) {
    copy.sort((a, b) => {
      if (a.v === undefined && b.v === undefined) return 0;
      if (a.v === undefined) return 1;
      if (b.v === undefined) return -1;
      return mode.fn(a.v, b.v);
    });
  } else {
    copy.sort((a, b) => {
      if (a.v === undefined && b.v === undefined) return 0;
      if (a.v === undefined) return 1;
      if (b.v === undefined) return -1;
      const sA = String(a.v);
      const sB = String(b.v);
      return sA < sB ? -1 : sA > sB ? 1 : 0;
    });
  }

  return copy;
}

function ArrayToSortedSimulator() {
  const timers = useRef([]);
  const [datasetKey, setDatasetKey] = useState("numbers");
  const [modeKey, setModeKey] = useState("numAsc");

  const [resultCopy, setResultCopy] = useState(() => computeSortedCopy(DATASETS.numbers.values, "numAsc"));
  const [calls, setCalls] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | computing | ready

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "computing";
  const originalValues = DATASETS[datasetKey].values;
  const currentMode = SORT_MODES[modeKey];

  const selectDataset = (k) => {
    if (busy) return;
    timers.current.forEach(clearTimeout);
    setDatasetKey(k);
    setResultCopy(computeSortedCopy(DATASETS[k].values, modeKey));
    setPhase("idle");
  };

  const selectMode = (m) => {
    if (busy) return;
    setModeKey(m);
  };

  const runToSorted = () => {
    if (busy) return;
    setPhase("computing");
    later(() => {
      setResultCopy(computeSortedCopy(originalValues, modeKey));
      setCalls((c) => c + 1);
      setPhase("ready");
      later(() => setPhase("idle"), 1100);
    }, 550);
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    setDatasetKey("numbers");
    setModeKey("numAsc");
    setResultCopy(computeSortedCopy(DATASETS.numbers.values, "numAsc"));
    setCalls(0);
    setPhase("idle");
  };

  const movedCount = resultCopy.filter((item, idx) => item.origIdx !== idx).length;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Selectores de dataset y estrategia */}
        <div className="tso-toolbar">
          <div className="tso-pill-row">
            <span className="tso-row-label">Dataset:</span>
            {Object.entries(DATASETS).map(([k, ds]) => (
              <button
                key={k}
                className={`tso-pill-btn ${datasetKey === k ? "active" : ""}`}
                onClick={() => selectDataset(k)}
                disabled={busy}
              >
                {ds.label}
              </button>
            ))}
          </div>

          <div className="tso-pill-row">
            <span className="tso-row-label">Comparador:</span>
            {Object.entries(SORT_MODES).map(([k, m]) => (
              <button
                key={k}
                className={`tso-pill-btn ${modeKey === k ? "active" : ""}`}
                onClick={() => selectMode(k)}
                disabled={busy}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Dos filas paralelas: Original intacto vs. Nuevo arreglo retornado */}
        <div className="tso-dual-arrays">
          <div className="tso-row-box">
            <div className="sim-array-label">
              🔒 Arreglo original (<code>arr</code>) — fijo, nunca muta · length = {originalValues.length}
            </div>
            <div className="sim-array tso-array">
              {originalValues.map((v, i) => (
                <div key={i} className={`sim-cell ${v === undefined ? "tso-undef" : ""}`}>
                  <span className="sim-cell-index">{i}</span>
                  <span className="sim-cell-value">{fmt(v)}</span>
                </div>
              ))}
            </div>
          </div>

          <div className="tso-row-box result">
            <div className="sim-array-label">
              📤 Nuevo arreglo retornado (<code>{currentMode.code}</code>) · <code>copia !== arr → true</code>
            </div>
            <div className="sim-array tso-array">
              <AnimatePresence initial={false}>
                {resultCopy.map((item, newIdx) => {
                  const isUndef = item.v === undefined;
                  const moved = item.origIdx !== newIdx;
                  return (
                    <motion.div
                      key={item.id}
                      layout
                      className={`sim-cell ${isUndef ? "tso-undef" : moved ? "tso-moved" : "tso-same"}`}
                      transition={{ type: "spring", stiffness: 310, damping: 24 }}
                    >
                      {isUndef ? (
                        <span className="tso-pos-tag undef">al final</span>
                      ) : moved ? (
                        <span className="tso-pos-tag">era [{item.origIdx}]</span>
                      ) : (
                        <span className="tso-pos-tag same">igual [{newIdx}]</span>
                      )}

                      <span className="sim-cell-index">{newIdx}</span>
                      <span className="sim-cell-value">{fmt(item.v)}</span>

                      {modeKey === "utf16" && !isUndef && (
                        <span className="tso-utf-sub">"{String(item.v)}"</span>
                      )}
                    </motion.div>
                  );
                })}
              </AnimatePresence>
            </div>
          </div>
        </div>

        <div className="pop-candidate-line">
          Regla seleccionada: <code>{currentMode.code}</code> — {currentMode.desc}
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runToSorted} disabled={busy}>
            <Play size={14} /> Ejecutar {currentMode.code}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">original (arr)</span>
          <span className="state-value">{originalValues.length} ítems</span>
          <span className="state-desc">Intacto: <code>{fmtArr(originalValues)}</code></span>
        </div>
        <div className="state-card">
          <span className="state-label">copia !== original</span>
          <span className="state-value accent">true</span>
          <span className="state-desc">Nueva instancia de Array en memoria.</span>
        </div>
        <div className="state-card">
          <span className="state-label">índices reubicados</span>
          <span className="state-value">{movedCount}</span>
          <span className="state-desc">Elementos en nueva posición dentro de la copia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">ejecuciones</span>
          <span className="state-value">{calls}</span>
          <span className="state-desc">Copias ordenadas generadas en esta sesión.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge tso-${phase}`}>
            {phase === "computing" && "⚙️ ORDENANDO COPIA"}
            {phase === "ready" && "🟢 COPIA ORDENADA · ORIGINAL INTACTO"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "computing" && "Clonando arreglo y aplicando comparador…"}
            {phase === "ready" && "Nuevo arreglo devuelto sin alterar arr."}
            {phase === "idle" && "Elegí dataset o comparador y pulsá Ejecutar."}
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
  { tag: "paso 1 · copia interna densificada", line: "const copy = Array.from(this); // copia interna\n// Si el arreglo tiene huecos dispersos, se rellenan como undefined" },
  { tag: "paso 2 · aplicar regla de ordenamiento", line: "// Con compareFn: evaluar signo (< 0, 0, > 0)\n// Sin compareFn: convertir no-undefined a String UTF-16" },
  { tag: "paso 3 · construir nuevo arreglo", line: "// Ordenar la copia interna y ubicar undefined al final\n// El arreglo original permanece sin alterar" },
  { tag: "paso 4 · doble salida", line: "// original sin cambios\nreturn copy; // nuevo Array ordenado (copy !== original)" },
];

function ToSortedExecutionFlow() {
  const [mode, setMode] = useState("withFn"); // withFn | noFn
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const hasFn = mode === "withFn";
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
      id: "s1", type: "toSortedFlow", position: { x: 220, y: 0 },
      data: {
        tag: "1 · COPIA INTERNA",
        title: "Clonar [100, 20, 3]",
        desc: "Densifica huecos → undefined",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2", type: "toSortedFlow", position: { x: 220, y: 135 },
      data: {
        tag: "2 · REGLA DE ORDENAMIENTO",
        title: hasFn ? "compareFn: (a, b) => a - b" : "Sin compareFn → String UTF-16",
        desc: hasFn ? "20 - 100 = -80 (< 0)" : '"100" < "20" < "3"',
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3", type: "toSortedFlow", position: { x: 220, y: 270 },
      data: {
        tag: "3 · CONSTRUIR NUEVO ARRAY",
        title: "Ordenar sobre la copia",
        desc: "undefined al final · original intacto",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "s4", type: "toSortedFlow", position: { x: 220, y: 405 },
      data: {
        tag: "4 · DOBLE SALIDA",
        title: "Entregar resultado",
        desc: "Original intacto vs. nuevo array",
        color: "#4ade80",
        state: stateOf("s4"),
      },
    },
    {
      id: "outArr", type: "toSortedFlow", position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "arr = [100, 20, 3]",
        desc: "intacto (sin mutar)",
        color: "#60a5fa",
        state: stateOf("outArr"),
      },
    },
    {
      id: "outVal", type: "toSortedFlow", position: { x: 390, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: hasFn ? "return [3, 20, 100]" : "return [100, 20, 3]",
        desc: "nuevo Array (copia !== arr)",
        color: "#4ade80",
        state: stateOf("outVal"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", "copia lista"],
    ["s2", "s3", "pares evaluados"],
    ["s3", "s4", "nuevo array"],
    ["s4", "outArr", "intacto"],
    ["s4", "outVal", "retorna !=="],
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
          <button className={hasFn ? "on" : ""} onClick={() => changeMode("withFn")} disabled={running}>
            [100, 20, 3].toSorted((a, b) =&gt; a - b)
          </button>
          <button className={!hasFn ? "on" : ""} onClick={() => changeMode("noFn")} disabled={running}>
            [100, 20, 3].toSorted() (UTF-16)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de toSorted()</div>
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
            {finished && hasFn && "✅ retorno = [3, 20, 100] · arr sigue en [100, 20, 3]"}
            {finished && !hasFn && '✅ Orden UTF-16: "100" < "20" < "3" · retorno = [100, 20, 3] (nueva ref)'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN / COPIA INMUTABLE
   ══════════════════════════════════════════════ */
function ToSortedMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [100, undefined, 20, 3];
  const copyOut = [
    { v: 3, was: 3, undef: false },
    { v: 20, was: 2, undef: false },
    { v: 100, was: 0, undef: false },
    { v: undefined, was: 1, undef: true },
  ];

  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1150));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Generando copia ordenada…" : "Ejecutar toSorted((a, b) => a - b)"}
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
              <div key={i} className={`mut-cell mut-cell-frozen ${item === undefined ? "tso-mut-undef" : ""}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{fmt(item)}</span>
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
          <span className="mut-arrow-label">toSorted((a, b) =&gt; a - b)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO ARRAY" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · nuevo arreglo ordenado</span>
          </div>
          <div className="mut-array-row">
            {(done ? copyOut : before.map((v, i) => ({ v, was: i, undef: v === undefined }))).map((item, i) => (
              <motion.div
                key={`${String(item.v)}-${i}`}
                layout
                className={`mut-cell mut-cell-frozen ${done && item.undef ? "tso-mut-undef" : done ? "tso-mut-moved" : ""}`}
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
              >
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{fmt(item.v)}</span>
                {done && item.undef && <span className="tso-mut-badge-undef">undefined al final</span>}
                {done && !item.undef && <span className="tso-mut-badge-was">era [{item.was}]</span>}
              </motion.div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value green">4</span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · referencia e integridad</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: done ? 1 : 0.35, scale: 1 }}
            >
              {done ? "copia !== original → true" : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🛡️</span>
          <div>
            <strong>Sin mutación del arreglo origen</strong>
            <p>El arreglo original conserva sus posiciones exactas: <code>[100, undefined, 20, 3]</code>.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🆕</span>
          <div>
            <strong>Nueva instancia ordenada</strong>
            <p>Devuelve un nuevo <code>Array</code> ordenado con los <code>undefined</code> al final (<code>copia !== original</code>).</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar toSorted((a, b) => a - b) para comparar original vs. copia."}
        {phase === "running" && "⚙️ Generando copia interna y ordenando elementos…"}
        {phase === "done" && "✅ Listo · retorno = [3, 20, 100, undefined] · original sigue intacto"}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS CON RETROALIMENTACIÓN
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const arr = [40, 10, 30];\narr.toSorted((a, b) => a - b);\nconsole.log(arr);",
    question: "⚠️ Caso trampa: se llama a `toSorted()` sin guardar su retorno. ¿Qué imprime `console.log(arr)`?",
    hint: "toSorted() NO muta el arreglo original; el resultado ordenado se devuelve como un nuevo arreglo.",
    options: [
      { text: "[40, 10, 30]", correct: true, feedback: "✅ arr permanece sin cambios porque toSorted() no muta in-place y su retorno fue descartado." },
      { text: "[10, 30, 40]", correct: false, feedback: "❌ Eso pasaría si usaras arr.sort(...) o si asignaras const res = arr.toSorted(...)." },
      { text: "[40, 30, 10]", correct: false, feedback: "❌ arr nunca es modificado por toSorted()." },
      { text: "undefined", correct: false, feedback: "❌ arr sigue conservando sus valores originales." },
    ],
    explanation: "Como toSorted() es un método copying, siempre debés capturar o retornar el nuevo arreglo devuelto.",
  },
  {
    code: "const res = [10, 2, 1].toSorted();\nconsole.log(res);",
    question: "⚠️ Caso trampa: se omite `compareFn` con números (`[10, 2, 1].toSorted()`). ¿Qué devuelve?",
    hint: "Sin compareFn, toSorted() convierte los elementos a strings UTF-16 antes de compararlos.",
    options: [
      { text: "[1, 10, 2]", correct: true, feedback: '✅ En orden UTF-16 de strings, "1" < "10" < "2" porque el carácter "1" (49) precede a "2" (50).' },
      { text: "[1, 2, 10]", correct: false, feedback: "❌ Para orden numérico debés pasar `(a, b) => a - b`." },
      { text: "[10, 2, 1]", correct: false, feedback: "❌ Sí se ordena, pero lexicográficamente como cadenas UTF-16." },
      { text: "TypeError: compareFn is required", correct: false, feedback: "❌ compareFn es opcional." },
    ],
    explanation: "Al igual que sort(), omitir compareFn ordena según unidades de código UTF-16.",
  },
  {
    code: "const orig = [{ v: 2 }, { v: 1 }];\nconst copy = orig.toSorted((a, b) => a.v - b.v);\ncopy[0].v = 99;\nconsole.log(orig[1].v);",
    question: "⚠️ Caso trampa: `toSorted()` crea un nuevo arreglo, pero ¿qué ocurre con los objetos internos?",
    hint: "toSorted() hace una copia superficial (shallow copy) de las referencias de los elementos.",
    options: [
      { text: "Imprime 99 (comparten referencias a los mismos objetos internos)", correct: true, feedback: "✅ copy !== orig es true, pero copy[0] y orig[1] apuntan al mismo objeto { v: 99 } en memoria." },
      { text: "Imprime 1 (toSorted hace una copia profunda deep clone)", correct: false, feedback: "❌ Ningún método nativo de Array en JS hace deep clone automático." },
      { text: "Imprime 2", correct: false, feedback: "❌ orig[1] es el objeto { v: 1 } cuya propiedad fue mutada a 99." },
      { text: "Lanza TypeError por intentar mutar un arreglo inmutable", correct: false, feedback: "❌ toSorted() devuelve un Array normal y mutable." },
    ],
    explanation: "toSorted() evita mutar el arreglo contenedor, pero no clona profundamente los objetos dentro de él.",
  },
  {
    code: "const nums = [3, 1, 2];\nconst res = nums.toSorted((a, b) => a > b);",
    question: "⚠️ Caso trampa: `compareFn` devuelve un booleano (`a > b`) en lugar de un número con signo. ¿Cuál es el problema?",
    hint: "Cuando a < b, `a > b` devuelve `false`, que en JavaScript se convierte numéricamente a `0` (empate).",
    options: [
      { text: "false se convierte en 0 (empate) en vez de un negativo (< 0), corrompiendo el orden", correct: true, feedback: "✅ compareFn debe retornar < 0, 0 o > 0; retornar booleanos rompe la relación de orden." },
      { text: "Lanza un TypeError inmediatamente", correct: false, feedback: "❌ No lanza error; convierte true a 1 y false a 0." },
      { text: "Funciona exactamente igual que (a, b) => a - b", correct: false, feedback: "❌ Devolver 0 cuando a < b produce resultados erróneos." },
      { text: "Ordena de mayor a menor correctamente", correct: false, feedback: "❌ No garantiza un orden válido." },
    ],
    explanation: "Usá siempre diferencias numéricas (`a - b`) o retornos explícitos `-1`, `0`, `1`.",
  },
  {
    code: "const a = [3, 1, 2];\nconst b = a.toSorted((x, y) => x - y);\nconsole.log(b !== a, a, b);",
    question: "¿Qué valores se imprimen en consola?",
    hint: "b es una nueva instancia ordenada y a conserva su orden original.",
    options: [
      { text: "true, [3, 1, 2], [1, 2, 3]", correct: true, feedback: "✅ b es una nueva referencia distinta de a (true), a sigue intacto y b está ordenado." },
      { text: "false, [1, 2, 3], [1, 2, 3]", correct: false, feedback: "❌ Ese sería el resultado de sort(), no de toSorted()." },
      { text: "true, [1, 2, 3], [1, 2, 3]", correct: false, feedback: "❌ a no se muta." },
      { text: "false, [3, 1, 2], [1, 2, 3]", correct: false, feedback: "❌ Como son dos arreglos distintos en memoria, b !== a es true." },
    ],
    explanation: "`toSorted()` devuelve una referencia nueva (`b !== a`) con los elementos ordenados.",
  },
  {
    code: "const arr = [10, undefined, 2, undefined];\nconst out = arr.toSorted((a, b) => a - b);",
    question: "¿Dónde quedan ubicados los elementos `undefined` en `out`?",
    hint: "Al igual que sort(), los undefined siempre van al final sin invocar a compareFn.",
    options: [
      { text: "[2, 10, undefined, undefined]", correct: true, feedback: "✅ Todos los undefined se ubican al final de la copia ordenada sin pasar por compareFn." },
      { text: "[undefined, undefined, 2, 10]", correct: false, feedback: "❌ Nunca se colocan al principio." },
      { text: "[2, 10] (se eliminan los undefined)", correct: false, feedback: "❌ No se eliminan; se conservan al final." },
      { text: "[NaN, NaN, 2, 10]", correct: false, feedback: "❌ No se transforman en NaN." },
    ],
    explanation: "Los elementos `undefined` siempre van al final del arreglo resultante.",
  },
  {
    code: "const sparse = [3, , 1]; // hueco en índice 1\nconst sorted = sparse.toSorted((a, b) => a - b);",
    question: "¿Qué pasa con el hueco vacío (empty slot) de un arreglo disperso en `toSorted()`?",
    hint: "toSorted() trata los huecos vacíos como si tuvieran el valor `undefined`.",
    options: [
      { text: "Se densifica como undefined y se ubica al final: [1, 3, undefined]", correct: true, feedback: "✅ toSorted() convierte los huecos dispersos en undefined reales en la copia y los envía al final." },
      { text: "Mantiene el hueco vacío en el índice 1: [1, <empty>, 3]", correct: false, feedback: "❌ A diferencia de sort(), toSorted() nunca deja huecos vacíos en el arreglo retornado." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ Es completamente válido." },
      { text: "Ignora el hueco y devuelve un array de length 2", correct: false, feedback: "❌ Conserva length = 3 con undefined al final." },
    ],
    explanation: "Los métodos copying como toSorted() densifican huecos dispersos tratándolos como `undefined`.",
  },
  {
    code: "const base = [5, 2, 8];\nconst copia = [...base].sort((a, b) => a - b);",
    question: "¿Cómo se compara `[...base].sort(...)` con `base.toSorted(...)`?",
    hint: "Ambos devuelven una copia ordenada sin mutar `base`.",
    options: [
      { text: "Ambos ordenan sin mutar base; toSorted() es la forma nativa directa en ES2023", correct: true, feedback: "✅ [...base].sort() es el patrón previo equivalente para entornos anteriores a ES2023." },
      { text: "[...base].sort() muta base y toSorted() no", correct: false, feedback: "❌ [...base] crea primero una copia, por lo que base tampoco muta." },
      { text: "toSorted() muta base y [...base].sort() no", correct: false, feedback: "❌ Ninguno de los dos muta base." },
      { text: "[...base].sort() no necesita compareFn para números", correct: false, feedback: "❌ Ambos requieren compareFn para orden numérico." },
    ],
    explanation: "`toSorted()` reemplaza el patrón clásico `[...arr].sort()` con una sintaxis más limpia.",
  },
  {
    code: "const nums = [7, 1, 9, 4];\nconst desc = nums.toSorted((a, b) => b - a);",
    question: "¿Qué devuelve `desc` y cómo queda `nums`?",
    hint: "`b - a` coloca los valores mayores primero.",
    options: [
      { text: "desc = [9, 7, 4, 1]   ·   nums = [7, 1, 9, 4]", correct: true, feedback: "✅ desc queda ordenado descendentemente y nums conserva su orden original." },
      { text: "desc = [1, 4, 7, 9]   ·   nums = [7, 1, 9, 4]", correct: false, feedback: "❌ `b - a` es descendente, no ascendente." },
      { text: "desc = [9, 7, 4, 1]   ·   nums = [9, 7, 4, 1]", correct: false, feedback: "❌ nums no muta." },
      { text: "desc = [7, 1, 9, 4]   ·   nums = [9, 7, 4, 1]", correct: false, feedback: "❌ Está invertido: el nuevo arreglo ordenado es el retorno `desc`." },
    ],
    explanation: "Con `(a, b) => b - a`, `toSorted()` devuelve una copia ordenada de mayor a menor.",
  },
  {
    code: 'const palabras = ["ñandú", "nube", "árbol"];\nconst ord = palabras.toSorted((a, b) => a.localeCompare(b, "es"));',
    question: "¿Por qué conviene usar `localeCompare` dentro de `toSorted()` para textos en español?",
    hint: "En UTF-16 directo, caracteres con tilde o 'ñ' tienen códigos mayores que 'z'.",
    options: [
      { text: "Respeta reglas alfabéticas del idioma (tildes, ñ y mayúsculas) sin mutar el array", correct: true, feedback: '✅ En UTF-16 puro, "árbol" (225) y "ñandú" (241) irían después de "z" (122); localeCompare lo corrige.' },
      { text: "Porque toSorted() no acepta strings sin localeCompare", correct: false, feedback: "❌ Sí los acepta, pero los ordena por código UTF-16." },
      { text: "Para que toSorted() mute el arreglo original", correct: false, feedback: "❌ toSorted() nunca muta el arreglo original." },
      { text: "Para eliminar palabras con acentos", correct: false, feedback: "❌ Conserva todas las palabras ordenadas alfabéticamente." },
    ],
    explanation: "`toSorted((a, b) => a.localeCompare(b, 'es'))` combina orden alfabético local con inmutabilidad.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás toSorted(): inmutabilidad, retorno de copia, UTF-16 vs compareFn y shallow copy." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos casos trampa que fallaron abajo." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los detalles marcados abajo." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá los errores comunes y probá las estrategias en el simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Experimentá con las dos filas del simulador y volvé a intentarlo." };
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

function ToSortedChallenge() {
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
  toSorted: {
    emoji: "🪄",
    title: "toSorted()",
    desc: "copia ordenada sin mutar",
    color: "#4ade80",
    code: "const nums = [100, 20, 3];\nconst ordenados = nums.toSorted((a, b) => a - b);\n// nums      → [100, 20, 3] (intacto)\n// ordenados → [3, 20, 100] (ordenados !== nums)",
    role: "Centro de esta página: devuelve un nuevo arreglo con los elementos ordenados sin modificar el arreglo original.",
    extremo: "INMUTABILIDAD",
    accion: "COPIA Y ORDENA",
    retorno: "nuevo Array (!==)",
    muta: "NO",
    costo: "O(n log n)",
  },
  sort: {
    emoji: "🔀",
    title: "sort() (mutador)",
    desc: "ordena in-place",
    color: "#fbbf24",
    code: "const nums = [100, 20, 3];\nconst ref = nums.sort((a, b) => a - b);\n// nums → [3, 20, 100] (mutado)\n// ref === nums → true",
    role: "Par mutador (sort()): ordena in-place y devuelve la misma referencia (===); toSorted() devuelve una nueva referencia (!==) sin mutar.",
    extremo: "TODO EL ARREGLO",
    accion: "MUTA IN-PLACE",
    retorno: "misma referencia (===)",
    muta: "SÍ",
    costo: "O(n log n)",
  },
  spreadSort: {
    emoji: "📋",
    title: "[...arr].sort()",
    desc: "patrón previo",
    color: "#4a9eff",
    code: "const ordenados = [...arr].sort((a, b) => a - b);\n// Equivalente funcional previo a ES2023\n// (en arreglos dispersos mantiene huecos)",
    role: "Patrón previo ([...arr].sort(...)): copia superficial seguida de sort(), equivalente funcionalmente en muchos casos a toSorted().",
    extremo: "COMPATIBILIDAD",
    accion: "CLONA Y ORDENA",
    retorno: "nuevo Array",
    muta: "NO AL ORIGINAL",
    costo: "O(n log n)",
  },
  copyingFamily: {
    emoji: "🧬",
    title: "toReversed / toSpliced / with",
    desc: "familia copying",
    color: "#a78bfa",
    code: "const a = [10, 20, 30];\na.toReversed();           // [30, 20, 10]\na.toSpliced(1, 1, 99);   // [10, 99, 30]\na.with(1, 99);           // [10, 99, 30]",
    role: "Familia de métodos copying (ES2023): toReversed(), toSpliced() y with() comparten el diseño de devolver copias nuevas sin mutar el origen.",
    extremo: "FAMILIA ES2023",
    accion: "COPIA ESPECIALIZADA",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  compareFn: {
    emoji: "⚖️",
    title: "compareFn(a, b)",
    desc: "signos < 0, 0, > 0",
    color: "#f472b6",
    code: "// Con compareFn:\narr.toSorted((a, b) => a - b);\n// Sin compareFn → orden UTF-16:\n[10, 2, 1].toSorted(); // [1, 10, 2]",
    role: "Función comparadora (compareFn): misma lógica de signos (< 0, 0, > 0) y advertencia UTF-16 cuando no se pasa comparador.",
    extremo: "REGLA DE ORDEN",
    accion: "EVALÚA PARES",
    retorno: "number (<0, 0, >0)",
    muta: "N/A",
    costo: "O(1) por par",
  },
};

function ToSortedConceptMap() {
  const [selected, setSelected] = useState("toSorted");

  const positions = {
    toSorted: { x: 330, y: 170 },
    sort: { x: 30, y: 10 },
    spreadSort: { x: 630, y: 10 },
    copyingFamily: { x: 30, y: 330 },
    compareFn: { x: 630, y: 330 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toSortedConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-sort", target: "sort", sh: "l", th: "b", label: "par mutador · !== vs ===", color: "#fbbf24", animated: true },
    { id: "e-spread", target: "spreadSort", sh: "r", th: "b", label: "patrón previo [...arr].sort", color: "#4a9eff", dashed: true },
    { id: "e-family", target: "copyingFamily", sh: "l", th: "t", label: "familia copying", color: "#a78bfa" },
    { id: "e-compare", target: "compareFn", sh: "r", th: "t", label: "signos <0, 0, >0 / UTF-16", color: "#f472b6" },
  ];

  const edges = defs.map((e) => {
    const related = selected === "toSorted" || selected === e.target;
    return {
      id: e.id,
      source: "toSorted",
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-tosorted") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-tosorted", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre toSorted() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayToSortedPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🪄</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.toSorted()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.toSorted()</code> es la versión <strong>no mutadora</strong> (<em>copying</em>) de <code>Array.prototype.sort()</code>. Devuelve un <strong>nuevo arreglo</strong> con los elementos ordenados en orden ascendente o según una función comparadora (<code>compareFn</code>), dejando el arreglo original completamente sin cambios.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método moderno de JavaScript (introducido en ES2023) perteneciente a la familia de métodos <em>copying</em>. Al igual que <code>sort()</code>, realiza un ordenamiento estable y acepta la misma función comparadora <code>(a, b) =&gt; number</code>, pero en lugar de reorganizar el arreglo en su lugar, crea una <strong>nueva instancia de Array</strong> (<code>resultado !== arr</code>).
        </p>
        <CodeBlock code={"const precios = [100, 20, 3];\nconst ordenados = precios.toSorted((a, b) => a - b);\n// precios   → [100, 20, 3]  (intacto)\n// ordenados → [3, 20, 100]  (ordenados !== precios)"} />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Ordenar listas en estado reactivo (React, Redux, Zustand) sin mutar el estado anterior ni disparar bugs de renderizado.</li>
          <li>Mostrar vistas ordenadas (por precio, fecha o nombre) conservando el orden original de llegada de los datos.</li>
          <li>Encadenar transformaciones funcionales (<code>filter()</code> → <code>toSorted()</code> → <code>map()</code>) con total seguridad referencial.</li>
          <li>Reemplazar el patrón manual <code>[...arr].sort(...)</code> por una llamada nativa más expresa y limpia.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros + Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>toSorted()</code> crea una copia interna del arreglo de entrada (densificando huecos vacíos como <code>undefined</code>), separa los elementos <code>undefined</code> para ubicarlos siempre al final y ordena el resto mediante <code>compareFn</code> (o comparación lexicográfica de cadenas UTF-16 si se omite). Finalmente devuelve ese nuevo arreglo ordenado sin alterar el original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>
                <code>compareFn</code> <em>(opcional)</em>: función <code>(a, b) =&gt; number</code> que define el orden relativo de dos elementos:
                <ul className="push-list" style={{ marginTop: 4 }}>
                  <li><strong>Valor menor que 0:</strong> <code>a</code> va antes que <code>b</code>.</li>
                  <li><strong>Valor 0:</strong> se mantiene el orden relativo de <code>a</code> y <code>b</code>.</li>
                  <li><strong>Valor mayor que 0:</strong> <code>b</code> va antes que <code>a</code>.</li>
                </ul>
              </li>
              <li>
                Sin <code>compareFn</code>, convierte los elementos no <code>undefined</code> a cadenas de texto (<strong>UTF-16</strong>) para ordenarlos; los <code>undefined</code> se colocan al final.
              </li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> (nuevo arreglo ordenado)</p>
            <p className="param-note">
              Un nuevo arreglo (<code>Array</code>) con los elementos ordenados (<code>resultado !== arr</code>). El arreglo original permanece sin cambios.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Observá dos filas paralelas: arriba el <strong>Arreglo original</strong> (fijo, sin mutar) y abajo el <strong>Nuevo arreglo retornado</strong> (<code>toSorted(...)</code>). Probá conjuntos con números, textos o <code>undefined</code>, y alterná entre <strong>Sin compareFn (UTF-16)</strong>, <strong>Ascendente (a, b) =&gt; a - b</strong> y <strong>Descendente (a, b) =&gt; b - a</strong>.
        </p>
        <ArrayToSortedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <p className="muted">
          Desglose paso a paso: generar una copia interna densificando huecos, aplicar la regla de ordenamiento, construir el nuevo arreglo sin alterar el origen y entregar la doble salida.
        </p>
        <ToSortedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación / copia — original intacto vs. nuevo arreglo</h3>
        <p className="muted">
          Comparación visual entre el arreglo original sin cambios y el nuevo arreglo ordenado retornado por <code>toSorted()</code>.
        </p>
        <ToSortedMutationDiagram />
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Ordenar números ascendente y descendentemente sin mutar el original</h4>
            <CodeBlock code={"const nums = [100, 20, 3, 45];\nconst asc  = nums.toSorted((a, b) => a - b); // [3, 20, 45, 100]\nconst desc = nums.toSorted((a, b) => b - a); // [100, 45, 20, 3]\nconsole.log(nums); // [100, 20, 3, 45] (sin cambios)"} />
          </div>
          <div className="example-item">
            <h4>2. Orden alfabético local con localeCompare()</h4>
            <CodeBlock code={'const nombres = ["Zapato", "árbol", "casa", "Ángel"];\nconst ordenados = nombres.toSorted((a, b) => a.localeCompare(b, "es"));\nconsole.log(ordenados); // ["Ángel", "árbol", "casa", "Zapato"]'} />
          </div>
          <div className="example-item">
            <h4>3. Ordenar objetos en estado de React sin mutar</h4>
            <CodeBlock code={"const tareasOrdenadas = tareas.toSorted((a, b) => a.prioridad - b.prioridad);\n// tareas original permanece intacto; tareasOrdenadas es una nueva referencia"} />
          </div>
          <div className="example-item">
            <h4>4. Encadenamiento funcional limpio</h4>
            <CodeBlock code={"const top3 = puntajes\n  .filter((p) => p >= 50)\n  .toSorted((a, b) => b - a)\n  .slice(0, 3);"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 5. Error clásico: olvidar capturar el retorno u omitir compareFn</h4>
            <CodeBlock code={"const arr = [10, 2, 1];\narr.toSorted((a, b) => a - b); // ❌ retorno descartado, arr sigue [10, 2, 1]\nconst utf = arr.toSorted();    // ⚠️ [1, 10, 2] por ordenación UTF-16\nconst ok  = arr.toSorted((a, b) => a - b); // ✅ [1, 2, 10]"} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar el valor de retorno esperando que arr quede ordenado</strong>
              Ejecutar <code>arr.toSorted((a, b) =&gt; a - b)</code> sin guardar su resultado no modifica <code>arr</code>, porque <code>toSorted()</code> no muta el arreglo original.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Omitir compareFn con números y asumir orden numérico</strong>
              <code>[10, 2, 1].toSorted()</code> devuelve <code>[1, 10, 2]</code> porque convierte los números a cadenas UTF-16 antes de compararlos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que toSorted() realiza una copia profunda (deep clone) de objetos internos</strong>
              El nuevo arreglo tiene una referencia propia (<code>copia !== arr</code>), pero si los elementos son objetos, ambos arreglos comparten las referencias a esos mismos objetos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Retornar un booleano (a &gt; b) en compareFn en lugar de un número con signo</strong>
              <code>false</code> se evalúa como <code>0</code> (empate) en vez de un número negativo (<code>&lt; 0</code>), alterando el algoritmo de ordenamiento.
            </div>
          </div>
        </div>

        <ToSortedChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Renderizado ordenado en UI declarativa (React / Vue):</strong> derivar listas ordenadas en render o <code>useMemo</code> sin mutar props ni state.</li>
          <li><Briefcase size={14} /> <strong>Tablas con múltiples modos de ordenamiento:</strong> alternar entre orden original, ascendente o descendente sin perder la secuencia base.</li>
          <li><Briefcase size={14} /> <strong>Pipelines inmutables de datos:</strong> combinar <code>filter()</code>, <code>toSorted()</code> y <code>map()</code> en funciones puras sin efectos secundarios.</li>
          <li><Briefcase size={14} /> <strong>Comparación antes/después:</strong> conservar el arreglo original intacto para auditar cambios o permitir deshacer acciones.</li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <p className="muted">
          Conectá <code>toSorted()</code> con su par mutador <code>sort()</code>, el patrón previo <code>[...arr].sort(...)</code>, la familia de métodos <em>copying</em> (<code>toReversed()</code>, <code>toSpliced()</code>, <code>with()</code>) y la función comparadora <code>compareFn</code>.
        </p>
        <ToSortedConceptMap />
        <div className="map-notes">
          <p><strong>Par mutador (sort()):</strong> ordena in-place y devuelve la misma referencia (<code>===</code>); <code>toSorted()</code> devuelve una nueva referencia (<code>!==</code>) sin mutar.</p>
          <p><strong>Patrón previo ([...arr].sort(...)):</strong> copia superficial seguida de <code>sort()</code>, equivalente funcionalmente en muchos casos a <code>toSorted()</code>.</p>
          <p><strong>Familia de métodos copying:</strong> <code>toReversed()</code>, <code>toSpliced()</code> y <code>with()</code> comparten el mismo enfoque no mutador.</p>
          <p><strong>Función comparadora (compareFn):</strong> misma lógica de signos (<code>&lt; 0</code>, <code>0</code>, <code>&gt; 0</code>) y advertencia UTF-16 cuando no se pasa comparador.</p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toSorted()</code> es como <strong>escribir una nueva lista de invitados ordenada alfabéticamente en una hoja limpia</strong> a partir de una lista desordenada: la hoja original queda intacta con su orden de llegada, y obtenés una hoja nueva perfectamente ordenada.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/toSorted" target="_blank" rel="noreferrer">
              Array.prototype.toSorted()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.toSorted ( comparefn )</code></li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
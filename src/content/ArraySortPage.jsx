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
import "./ArraySortPage.css";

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
function SortFlowNode({ data }) {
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

function SortConceptNode({ data }) {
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

const nodeTypes = { sortFlow: SortFlowNode, sortConcept: SortConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DATASETS = {
  numbers: {
    label: "Números [100, 20, 3, 1, 45]",
    values: [100, 20, 3, 1, 45],
  },
  strings: {
    label: 'Textos ["árbol", "Zapato", "casa", "Ángel"]',
    values: ["árbol", "Zapato", "casa", "Ángel"],
  },
  withUndef: {
    label: "Con undefined [30, undefined, 5, undefined, 100]",
    values: [30, undefined, 5, undefined, 100],
  },
};

const SORT_MODES = {
  utf16: {
    label: "Sin compareFn (UTF-16)",
    code: "arr.sort()",
    desc: "Convierte cada elemento (excepto undefined) a String y ordena por unidades de código UTF-16.",
    fn: undefined,
  },
  numAsc: {
    label: "Ascendente (a - b)",
    code: "arr.sort((a, b) => a - b)",
    desc: "Si a < b devuelve negativo (a va antes); si a > b devuelve positivo (b va antes).",
    fn: (a, b) => Number(a) - Number(b),
  },
  numDesc: {
    label: "Descendente (b - a)",
    code: "arr.sort((a, b) => b - a)",
    desc: "Invierte el signo: valores mayores van primero.",
    fn: (a, b) => Number(b) - Number(a),
  },
  locale: {
    label: "Alfabético localeCompare",
    code: 'arr.sort((a, b) => String(a).localeCompare(String(b), "es"))',
    desc: "Orden alfabético sensible al idioma español (respeta mayúsculas/minúsculas y acentos).",
    fn: (a, b) => String(a).localeCompare(String(b), "es"),
  },
};

function buildItems(datasetKey) {
  return DATASETS[datasetKey].values.map((v, i) => ({
    id: `${datasetKey}-${i}`,
    v,
    prevIdx: null,
  }));
}

function ArraySortSimulator() {
  const timers = useRef([]);
  const [datasetKey, setDatasetKey] = useState("numbers");
  const [modeKey, setModeKey] = useState("utf16");
  const [arr, setArr] = useState(() => buildItems("numbers"));

  const [sortedOnce, setSortedOnce] = useState(false);
  const [calls, setCalls] = useState(0);
  const [movedCount, setMovedCount] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | sorting | sorted

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "sorting";
  const currentMode = SORT_MODES[modeKey];

  const loadDataset = (key) => {
    if (busy) return;
    timers.current.forEach(clearTimeout);
    setDatasetKey(key);
    setArr(buildItems(key));
    setSortedOnce(false);
    setMovedCount(0);
    setPhase("idle");
  };

  const runSort = () => {
    if (busy) return;
    setPhase("sorting");

    later(() => {
      const withOriginalPos = arr.map((item, idx) => ({ ...item, prevIdx: idx }));
      const copy = [...withOriginalPos];

      if (currentMode.fn) {
        copy.sort((itemA, itemB) => currentMode.fn(itemA.v, itemB.v));
      } else {
        copy.sort((itemA, itemB) => {
          if (itemA.v === undefined && itemB.v === undefined) return 0;
          if (itemA.v === undefined) return 1;
          if (itemB.v === undefined) return -1;
          const sA = String(itemA.v);
          const sB = String(itemB.v);
          return sA < sB ? -1 : sA > sB ? 1 : 0;
        });
      }

      const changes = copy.filter((item, newIdx) => item.prevIdx !== newIdx).length;
      setArr(copy);
      setSortedOnce(true);
      setCalls((c) => c + 1);
      setMovedCount(changes);
      setPhase("sorted");
      later(() => setPhase("idle"), 1100);
    }, 600);
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    setArr(buildItems(datasetKey));
    setSortedOnce(false);
    setCalls(0);
    setMovedCount(0);
    setPhase("idle");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Selectores de dataset y estrategia */}
        <div className="so-toolbar">
          <div className="so-pill-row">
            <span className="so-row-label">Dataset:</span>
            {Object.entries(DATASETS).map(([k, ds]) => (
              <button
                key={k}
                className={`so-pill-btn ${datasetKey === k ? "active" : ""}`}
                onClick={() => loadDataset(k)}
                disabled={busy}
              >
                {ds.label}
              </button>
            ))}
          </div>

          <div className="so-pill-row">
            <span className="so-row-label">Estrategia:</span>
            {Object.entries(SORT_MODES).map(([k, m]) => (
              <button
                key={k}
                className={`so-pill-btn ${modeKey === k ? "active" : ""}`}
                onClick={() => !busy && setModeKey(k)}
                disabled={busy}
              >
                {m.label}
              </button>
            ))}
          </div>
        </div>

        {/* Arreglo mutado in-place */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo en memoria (<code>arr</code>) · mutado in-place
          </div>
          <div className="sim-array sort-array">
            <AnimatePresence initial={false}>
              {arr.map((item, i) => {
                const isUndef = item.v === undefined;
                const hasMoved = item.prevIdx !== null && item.prevIdx !== i;
                const stayed = item.prevIdx !== null && item.prevIdx === i;

                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={`sim-cell ${isUndef ? "so-undef" : hasMoved ? "so-moved" : stayed ? "so-stayed" : ""}`}
                    transition={{ type: "spring", stiffness: 300, damping: 24 }}
                  >
                    {isUndef && sortedOnce ? (
                      <span className="so-pos-tag undef">al final</span>
                    ) : hasMoved ? (
                      <span className="so-pos-tag">antes [{item.prevIdx}]</span>
                    ) : stayed ? (
                      <span className="so-pos-tag same">igual [{i}]</span>
                    ) : null}

                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{fmt(item.v)}</span>

                    {modeKey === "utf16" && !isUndef && (
                      <span className="so-utf-sub">"{String(item.v)}"</span>
                    )}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>

          <div className="pop-candidate-line">
            Estrategia activa: <code>{currentMode.code}</code> — {currentMode.desc}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className={`pop-return ${sortedOnce ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de retorno (referencia al mismo arreglo)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${calls}-${modeKey}`}
              className="pop-return-value"
              initial={{ opacity: 0, y: -14, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {sortedOnce ? `${fmtArr(arr.map((x) => x.v))}   ·   resultado === arr → true` : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="pop-return-type">
            {sortedOnce
              ? "No crea una copia: devuelve exactamente la misma referencia de arreglo ya reordenada."
              : "Presioná Ejecutar sort() para reordenar el arreglo en su lugar."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runSort} disabled={busy}>
            <Play size={14} /> Ejecutar {currentMode.code}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset dataset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">arr.length</span>
          <span className="state-value">{arr.length}</span>
          <span className="state-desc"><code>sort()</code> reordena posiciones; nunca cambia <code>length</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado === arr</span>
          <span className="state-value accent">{sortedOnce ? "true" : "—"}</span>
          <span className="state-desc">Misma referencia en memoria (mutación in-place).</span>
        </div>
        <div className="state-card">
          <span className="state-label">celdas reubicadas</span>
          <span className="state-value">{sortedOnce ? movedCount : "—"}</span>
          <span className="state-desc">Elementos que cambiaron de índice en la última ejecución.</span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas sort()</span>
          <span className="state-value">{calls}</span>
          <span className="state-desc">Total de ordenamientos ejecutados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge so-${phase}`}>
            {phase === "sorting" && "🔀 COMPARANDO PARES"}
            {phase === "sorted" && "🟢 ORDENADO IN-PLACE"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "sorting" && "Evaluando pares (a, b) y reubicando celdas…"}
            {phase === "sorted" && "Arreglo mutado y misma referencia devuelta."}
            {phase === "idle" && "Elegí dataset y estrategia para probar."}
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
  { tag: "paso 1 · evaluar compareFn", line: "const hasFn = typeof compareFn === 'function';\n// Sin compareFn → convertir no-undefined a String (UTF-16)" },
  { tag: "paso 2 · comparar pares (a, b)", line: "const res = hasFn ? compareFn(a, b) : (strA < strB ? -1 : strA > strB ? 1 : 0);\n// < 0: a antes | 0: igual | > 0: b antes" },
  { tag: "paso 3 · reordenar in-place", line: "// Reubicar elementos en el mismo arreglo\n// Todos los undefined van al final sin llamar a compareFn" },
  { tag: "paso 4 · doble salida", line: "return this; // misma referencia mutada (res === arr)" },
];

function SortExecutionFlow() {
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
      id: "s1", type: "sortFlow", position: { x: 220, y: 0 },
      data: {
        tag: "1 · EVALUAR COMPARADOR",
        title: hasFn ? "compareFn = (a, b) => a - b" : "Sin compareFn → modo UTF-16",
        desc: hasFn ? "Entrada: [100, 20, 3]" : 'Convierte a "100", "20", "3"',
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2", type: "sortFlow", position: { x: 220, y: 135 },
      data: {
        tag: "2 · COMPARAR PARES (a, b)",
        title: hasFn ? "20 - 100 = -80 (< 0)" : '"100" < "20" → true (-1)',
        desc: hasFn ? "20 va antes que 100" : 'Por código "1" (49) < "2" (50)',
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3", type: "sortFlow", position: { x: 220, y: 270 },
      data: {
        tag: "3 · REORDENAR IN-PLACE",
        title: "Muta el arreglo original",
        desc: "undefined siempre al final sin compareFn",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "s4", type: "sortFlow", position: { x: 220, y: 405 },
      data: {
        tag: "4 · DOBLE SALIDA",
        title: "Entregar resultado",
        desc: "Posiciones mutadas + misma referencia",
        color: "#4ade80",
        state: stateOf("s4"),
      },
    },
    {
      id: "outArr", type: "sortFlow", position: { x: 50, y: 545 },
      data: {
        tag: "SALIDA A · ARREGLO MUTADO",
        title: hasFn ? "arr = [3, 20, 100]" : "arr = [100, 20, 3]",
        desc: "reordenado sobre la misma instancia",
        color: "#fbbf24",
        state: stateOf("outArr"),
      },
    },
    {
      id: "outVal", type: "sortFlow", position: { x: 390, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: "return arr (=== true)",
        desc: "la misma referencia del arreglo",
        color: "#4ade80",
        state: stateOf("outVal"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", hasFn ? "usa función" : "a string UTF-16"],
    ["s2", "s3", "signo < 0 / 0 / > 0"],
    ["s3", "s4", "in-place"],
    ["s4", "outArr", "muta"],
    ["s4", "outVal", "retorna ==="],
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
            [100, 20, 3].sort((a, b) =&gt; a - b)
          </button>
          <button className={!hasFn ? "on" : ""} onClick={() => changeMode("noFn")} disabled={running}>
            [100, 20, 3].sort() (sin compareFn)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de sort()</div>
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
            {finished && hasFn && "✅ arr = [3, 20, 100] · retorno === arr (true)"}
            {finished && !hasFn && '✅ Orden UTF-16: "100" < "20" < "3" → arr = [100, 20, 3]'}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN
   ══════════════════════════════════════════════ */
function SortMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [100, undefined, 20, 3];
  const after = [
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
          <Play size={14} /> {phase === "running" ? "Reordenando in-place…" : "Mutar con sort((a, b) => a - b)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo original (con undefined)</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className={`mut-cell mut-cell-frozen ${item === undefined ? "so-mut-undef" : ""}`}>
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
          <span className="mut-arrow-label">sort((a, b) =&gt; a - b)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · mismo arreglo mutado</span>
          </div>
          <div className="mut-array-row">
            {(done ? after : before.map((v, i) => ({ v, was: i, undef: v === undefined }))).map((item, i) => (
              <motion.div
                key={`${String(item.v)}-${i}`}
                layout
                className={`mut-cell mut-cell-frozen ${done && item.undef ? "so-mut-undef" : done ? "so-mut-moved" : ""}`}
                initial={{ opacity: 0.7 }}
                animate={{ opacity: 1 }}
              >
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{fmt(item.v)}</span>
                {done && item.undef && <span className="so-mut-badge-undef">undefined al final</span>}
                {done && !item.undef && <span className="so-mut-badge-was">antes [{item.was}]</span>}
              </motion.div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value green">4</span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · referencia devuelta</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.6 }}
              animate={{ opacity: done ? 1 : 0.35, scale: 1 }}
            >
              {done ? "resultado === arr → true" : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">📌</span>
          <div>
            <strong>Tratamiento especial de undefined</strong>
            <p>Todos los elementos <code>undefined</code> se mueven al final del arreglo sin invocar a <code>compareFn</code>.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🔗</span>
          <div>
            <strong>Misma referencia en memoria</strong>
            <p><code>sort()</code> no crea un nuevo arreglo: devuelve el mismo objeto array ya mutado (<code>res === arr</code>).</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Mutar con sort((a, b) => a - b) para ver el reordenamiento."}
        {phase === "running" && "⚙️ Ordenando números y enviando undefined al final…"}
        {phase === "done" && "✅ Mutación completa · [3, 20, 100, undefined] · resultado === arr (true)"}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS CON RETROALIMENTACIÓN
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const nums = [1, 10, 2, 20];\nnums.sort();\nconsole.log(nums);",
    question: "⚠️ Caso trampa: se llama a `nums.sort()` sin función comparadora. ¿Qué imprime?",
    hint: "Sin compareFn, sort() convierte los números a strings UTF-16 y los compara carácter por carácter.",
    options: [
      { text: "[1, 10, 2, 20]", correct: true, feedback: '✅ Como strings, "10" va antes que "2" porque el primer carácter "1" tiene menor código UTF-16 que "2".' },
      { text: "[1, 2, 10, 20]", correct: false, feedback: "❌ Ese orden numérico solo se obtiene pasando `(a, b) => a - b`." },
      { text: "[20, 10, 2, 1]", correct: false, feedback: "❌ No ordena descendentemente." },
      { text: "Lanza TypeError por comparar números como texto", correct: false, feedback: "❌ JavaScript los convierte implícitamente a String sin lanzar error." },
    ],
    explanation: "Por defecto, Array.prototype.sort() ordena lexicográficamente según unidades de código UTF-16.",
  },
  {
    code: "const original = [30, 10, 20];\nconst ordenados = original.sort((a, b) => a - b);\nconsole.log(original, ordenados === original);",
    question: "¿Qué imprime este bloque respecto a la mutación y referencia?",
    hint: "sort() muta el arreglo original in-place y devuelve esa misma referencia.",
    options: [
      { text: "[10, 20, 30] true", correct: true, feedback: "✅ original quedó mutado y ordenados apunta exactamente al mismo arreglo en memoria." },
      { text: "[30, 10, 20] false", correct: false, feedback: "❌ Eso pasaría con toSorted(), no con sort()." },
      { text: "[10, 20, 30] false", correct: false, feedback: "❌ sort() no crea una copia nueva; devuelve la misma referencia." },
      { text: "[30, 10, 20] true", correct: false, feedback: "❌ original sí fue reordenado in-place." },
    ],
    explanation: "sort() es mutador y devuelve `this` (la referencia al propio arreglo).",
  },
  {
    code: "const arr = [4, 2, 5, 1, 3];\narr.sort((a, b) => a > b);",
    question: "⚠️ Caso trampa: el comparador devuelve un booleano (`a > b`) en lugar de un número. ¿Por qué es un error?",
    hint: "compareFn debe devolver < 0, 0 o > 0. En JS, `false` se convierte a `0` (empate) en vez de `-1`.",
    options: [
      { text: "Porque false se convierte a 0 (empate) en lugar de negativo (< 0), rompiendo el ordenamiento", correct: true, feedback: "✅ Exacto: cuando a < b, a > b es false → 0, indicando erróneamente que son iguales." },
      { text: "Porque JavaScript lanza un TypeError si compareFn devuelve boolean", correct: false, feedback: "❌ No lanza TypeError; convierte el booleano a número (1 o 0), produciendo resultados inconsistentes." },
      { text: "No es un error: a > b funciona igual que a - b", correct: false, feedback: "❌ En motores modernos (TimSort) devolver 0 cuando a < b rompe la transitividad." },
      { text: "Porque ordena siempre de mayor a menor", correct: false, feedback: "❌ Produce un orden parcial o corrupto." },
    ],
    explanation: "compareFn debe devolver un número negativo, cero o positivo; nunca un booleano.",
  },
  {
    code: 'const items = ["b", undefined, "a", undefined];\nitems.sort((a, b) => a.localeCompare(b));',
    question: "¿Por qué NO se lanza un TypeError al ejecutar `a.localeCompare(b)` cuando hay `undefined` en el arreglo?",
    hint: "Recordá la regla especial de ECMAScript para los elementos `undefined` dentro de sort().",
    options: [
      { text: "Porque sort() mueve todos los undefined al final sin llamar a compareFn con ellos", correct: true, feedback: "✅ compareFn nunca recibe valores undefined; el motor los envía directo al final del arreglo." },
      { text: "Porque undefined tiene un método .localeCompare() nativo", correct: false, feedback: "❌ Llamar undefined.localeCompare() lanzaría TypeError si compareFn se ejecutara con él." },
      { text: "Porque sort() elimina los undefined del arreglo", correct: false, feedback: "❌ No los elimina; los conserva al final del arreglo." },
      { text: "Porque localeCompare ignora errores en tiempo de ejecución", correct: false, feedback: "❌ Nunca se llega a invocar compareFn sobre elementos undefined." },
    ],
    explanation: "Los elementos `undefined` siempre se desplazan al final del arreglo sin invocar a `compareFn`.",
  },
  {
    code: 'const productos = [{ nombre: "B" }, { nombre: "A" }];\nproductos.sort((a, b) => a.nombre - b.nombre);',
    question: "⚠️ Caso trampa: se restan dos strings (`a.nombre - b.nombre`) dentro de `compareFn`. ¿Qué devuelve esa resta?",
    hint: 'En JavaScript, restar dos cadenas no numéricas ("B" - "A") produce NaN.',
    options: [
      { text: "Devuelve NaN y deja el arreglo sin ordenar correctamente", correct: true, feedback: "✅ El operador `-` solo funciona con números. Para strings debés usar localeCompare() o operadores `<` / `>`." },
      { text: "Ordena alfabéticamente de A a Z", correct: false, feedback: "❌ La resta de strings produce NaN, que sort() trata como 0." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ No lanza error; NaN se interpreta como empate (0)." },
      { text: "Convierte las letras a códigos ASCII y las resta", correct: false, feedback: "❌ JS no convierte letras a ASCII con el operador `-`." },
    ],
    explanation: "Para ordenar objetos por propiedades de texto usá `a.nombre.localeCompare(b.nombre)`.",
  },
  {
    code: "const nums = [5, 1, 9, 3];\nnums.sort((a, b) => b - a);",
    question: "¿Qué orden produce `(a, b) => b - a`?",
    hint: "Probá con a = 5 y b = 9: 9 - 5 = +4 (> 0), lo que pone a b (9) antes que a (5).",
    options: [
      { text: "[9, 5, 3, 1] (descendente numérico)", correct: true, feedback: "✅ Cuando b > a, b - a es positivo y coloca el número mayor primero." },
      { text: "[1, 3, 5, 9] (ascendente numérico)", correct: false, feedback: "❌ Ascendente es `a - b`." },
      { text: "[5, 1, 9, 3] (sin cambios)", correct: false, feedback: "❌ El arreglo se ordena de mayor a menor." },
      { text: "[9, 5, 1, 3]", correct: false, feedback: "❌ 3 es mayor que 1, así que 3 va antes que 1." },
    ],
    explanation: "`(a, b) => b - a` ordena números de forma descendente.",
  },
  {
    code: "const base = [40, 10, 30];\nconst ordenado = [...base].sort((a, b) => a - b);",
    question: "¿Qué ventaja aporta `[...base].sort(...)` frente a `base.sort(...)`?",
    hint: "El spread `[...base]` crea primero una copia superficial en memoria.",
    options: [
      { text: "Ordena sobre una copia y deja intacto el arreglo original base", correct: true, feedback: "✅ Es el patrón clásico para evitar mutar estado o props antes de existir toSorted()." },
      { text: "Hace que sort() ordene números sin necesidad de compareFn", correct: false, feedback: "❌ Sin compareFn seguiría usando orden UTF-16." },
      { text: "Evita que undefined vaya al final", correct: false, feedback: "❌ La regla de undefined sigue aplicando igual." },
      { text: "Convierte el arreglo en inmutable con Object.freeze", correct: false, feedback: "❌ Solo crea un nuevo array mutable aparte de base." },
    ],
    explanation: "`[...arr].sort(fn)` (o `arr.slice().sort(fn)`) evita mutar el arreglo original.",
  },
  {
    code: "const base = [40, 10, 30];\nconst ordenado = base.toSorted((a, b) => a - b);",
    question: "¿Cuál es la diferencia principal entre `toSorted()` y `sort()`?",
    hint: "Pensá en la mutación del arreglo original y en la referencia devuelta.",
    options: [
      { text: "toSorted() no muta base y devuelve un nuevo arreglo (ordenado !== base)", correct: true, feedback: "✅ toSorted() es la versión copying moderna (ES2023) de sort()." },
      { text: "toSorted() ordena números sin necesitar compareFn", correct: false, feedback: "❌ Ambos usan orden UTF-16 si se omite compareFn." },
      { text: "toSorted() devuelve true o false si ya estaba ordenado", correct: false, feedback: "❌ Devuelve el nuevo arreglo ordenado." },
      { text: "No hay diferencia; son alias idénticos", correct: false, feedback: "❌ sort() muta in-place; toSorted() nunca muta el original." },
    ],
    explanation: "`toSorted()` crea una copia ordenada sin modificar el arreglo original.",
  },
  {
    code: 'const letras = ["B", "a"];\nletras.sort();',
    question: "⚠️ Caso trampa: en orden UTF-16 por defecto, ¿qué va primero: `\"B\"` (mayúscula) o `\"a\"` (minúscula)?",
    hint: 'En UTF-16 / ASCII, las mayúsculas A-Z tienen códigos 65-90, mientras las minúsculas a-z tienen 97-122.',
    options: [
      { text: '["B", "a"] ("B" va antes porque su código UTF-16 es 66 < 97)', correct: true, feedback: '✅ Todas las letras mayúsculas sin tilde tienen menor código UTF-16 que las minúsculas.' },
      { text: '["a", "B"] (orden alfabético natural)', correct: false, feedback: "❌ Ese orden solo se logra usando localeCompare()." },
      { text: '["B", "a"] pero solo si length es par', correct: false, feedback: "❌ Depende únicamente del valor numérico de su unidad de código UTF-16." },
      { text: "Lanza error por mezclar mayúsculas y minúsculas", correct: false, feedback: "❌ Las compara por su código UTF-16 sin errores." },
    ],
    explanation: "Sin compareFn, 'B' (66) precede a 'a' (97) porque 66 < 97.",
  },
  {
    code: "const usuarios = [\n  { nombre: 'Ana', edad: 30 },\n  { nombre: 'Luis', edad: 22 },\n  { nombre: 'Eva', edad: 25 },\n];\nusuarios.sort((a, b) => a.edad - b.edad);",
    question: "¿Cómo quedan ordenados los objetos de `usuarios`?",
    hint: "Se restan las propiedades numéricas `a.edad - b.edad`.",
    options: [
      { text: "Luis (22), Eva (25), Ana (30)", correct: true, feedback: "✅ Ordena los objetos de menor a mayor edad mutando el arreglo usuarios." },
      { text: "Ana (30), Eva (25), Luis (22)", correct: false, feedback: "❌ Eso sería `b.edad - a.edad`." },
      { text: "Ana, Eva, Luis (por nombre)", correct: false, feedback: "❌ El comparador evalúa la propiedad `edad`." },
      { text: "Sin cambios porque sort() no funciona con objetos", correct: false, feedback: "❌ sort() funciona con cualquier tipo de elemento si proveés un compareFn adecuado." },
    ],
    explanation: "Acceder a propiedades numéricas en compareFn permite ordenar listas de objetos fácilmente.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás sort(): orden UTF-16, compareFn (< 0, 0, > 0), mutación in-place y alternativas inmutables." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos casos trampa que fallaron abajo." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los detalles marcados abajo." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la lista de errores comunes y probá las estrategias en el simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Experimentá con los datasets del simulador y volvé a intentarlo." };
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

function SortChallenge() {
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
  sort: {
    emoji: "🔀",
    title: "sort()",
    desc: "ordena in-place",
    color: "#4ade80",
    code: "const nums = [100, 20, 3];\nconst ref = nums.sort((a, b) => a - b);\n// nums → [3, 20, 100] (mutado)\n// ref === nums → true",
    role: "Centro de esta página: ordena los elementos de un arreglo in-place (por defecto en UTF-16 o mediante compareFn) y devuelve la referencia al mismo arreglo.",
    extremo: "TODO EL ARREGLO",
    accion: "ORDENA IN-PLACE",
    retorno: "misma referencia (===)",
    muta: "SÍ",
    costo: "O(n log n)",
  },
  toSorted: {
    emoji: "🪄",
    title: "toSorted()",
    desc: "alternativa no mutante",
    color: "#4a9eff",
    code: "const nums = [100, 20, 3];\nconst copia = nums.toSorted((a, b) => a - b);\n// nums  → [100, 20, 3] (intacto)\n// copia → [3, 20, 100] (copia !== nums)",
    role: "Alternativa no mutante (ES2023): ordena y devuelve un nuevo arreglo sin mutar el original (copia !== arr).",
    extremo: "INMUTABILIDAD",
    accion: "COPIA Y ORDENA",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n log n)",
  },
  spreadSort: {
    emoji: "📋",
    title: "[...arr].sort()",
    desc: "patrón de copia previa",
    color: "#fbbf24",
    code: "const ordenados = [...arr].sort((a, b) => a - b);\n// Clon superficial previo + mutación sobre la copia\n// arr original queda sin cambios",
    role: "Patrón de copia previa ([...arr].sort(...)): cómo ordenar sin mutar cuando se trabaja con bases de código o entornos anteriores a toSorted().",
    extremo: "COMPATIBILIDAD",
    accion: "CLONA Y MUTA COPIA",
    retorno: "nuevo Array",
    muta: "NO AL ORIGINAL",
    costo: "O(n log n)",
  },
  compareFn: {
    emoji: "⚖️",
    title: "compareFn(a, b)",
    desc: "signo < 0, 0, > 0",
    color: "#a78bfa",
    code: "(a, b) => {\n  if (a < b) return -1; // a antes que b\n  if (a > b) return 1;  // b antes que a\n  return 0;             // mantienen orden\n}",
    role: "Función comparadora (compareFn) y signo de retorno (< 0, 0, > 0): el núcleo lógico para evitar el orden lexicográfico accidental en números y definir reglas propias.",
    extremo: "REGLA DE ORDEN",
    accion: "EVALÚA PARES",
    retorno: "number (<0, 0, >0)",
    muta: "N/A",
    costo: "O(1) por par",
  },
  localeCompare: {
    emoji: "🌐",
    title: "localeCompare()",
    desc: "orden alfabético por idioma",
    color: "#f472b6",
    code: '["árbol", "Zapato", "casa"].sort(\n  (a, b) => a.localeCompare(b, "es")\n);\n// ["árbol", "casa", "Zapato"]',
    role: "Comparación de cadenas / localeCompare: resuelve las diferencias entre unidades de código UTF-16 y el orden alfabético real sensible a idioma, acentos y mayúsculas.",
    extremo: "STRINGS / I18N",
    accion: "COMPARA TEXTO",
    retorno: "number (-1, 0, 1)",
    muta: "N/A",
    costo: "O(k)",
  },
};

function SortConceptMap() {
  const [selected, setSelected] = useState("sort");

  const positions = {
    sort: { x: 330, y: 170 },
    toSorted: { x: 30, y: 10 },
    spreadSort: { x: 630, y: 10 },
    compareFn: { x: 30, y: 330 },
    localeCompare: { x: 630, y: 330 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "sortConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-tosorted", target: "toSorted", sh: "l", th: "b", label: "no mutante · copia !== arr", color: "#4a9eff", animated: true, dashed: true },
    { id: "e-spread", target: "spreadSort", sh: "r", th: "b", label: "copia previa clásica", color: "#fbbf24" },
    { id: "e-compare", target: "compareFn", sh: "l", th: "t", label: "signo < 0, 0, > 0", color: "#a78bfa" },
    { id: "e-locale", target: "localeCompare", sh: "r", th: "t", label: "texto e idioma vs UTF-16", color: "#f472b6" },
  ];

  const edges = defs.map((e) => {
    const related = selected === "sort" || selected === e.target;
    return {
      id: e.id,
      source: "sort",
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-sort") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-sort", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre sort() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArraySortPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔀</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.sort()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.sort()</code> es un método <strong>mutador</strong> que ordena los elementos de un arreglo <strong>en su lugar</strong> (<em>in-place</em>) y devuelve la referencia al <strong>mismo arreglo ya ordenado</strong>. Por defecto ordena los elementos convertidos a cadenas según sus unidades de código UTF-16, o siguiendo el criterio definido por una función comparadora opcional (<code>compareFn</code>).
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el algoritmo de ordenamiento nativo de los arreglos en JavaScript (implementado con ordenamiento estable desde ES2019). A diferencia de métodos funcionales como <code>map()</code> o <code>filter()</code>, <code>sort()</code> <strong>no crea un arreglo nuevo</strong>: reorganiza directamente las celdas del arreglo original y retorna exactamente esa misma referencia.
        </p>
        <CodeBlock code={"const precios = [100, 20, 3];\nconst ref = precios.sort((a, b) => a - b);\n// precios     → [3, 20, 100]  (mutado in-place)\n// ref === precios → true"} />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Ordenar listas numéricas de menor a mayor o de mayor a menor mediante comparadores aritméticos.</li>
          <li>Ordenar catálogos de objetos por múltiples criterios (precio, fecha, prioridad, nombre).</li>
          <li>Organizar listas alfabéticas respetando reglas de idioma y acentos mediante <code>localeCompare()</code>.</li>
          <li>Clasificar colecciones en memoria cuando se busca eficiencia sin asignar copias adicionales.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros + Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.sort(compareFn)</code>, el motor primero separa los elementos <code>undefined</code> para ubicarlos siempre al final sin pasarlos al comparador. Para el resto, compara pares <code>(a, b)</code>: si se provee <code>compareFn</code>, evalúa el signo de su retorno; si se omite, convierte cada valor a <code>String</code> y compara sus códigos UTF-16 ascendentemente. Finalmente reubica los elementos sobre el mismo arreglo (<code>O(n log n)</code>) y devuelve su referencia.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>
                <code>compareFn</code> <em>(opcional)</em>: función <code>(a, b) =&gt; number</code> que define el orden relativo de dos elementos:
                <ul className="push-list" style={{ marginTop: 4 }}>
                  <li><strong>Valor &lt; 0 (negativo):</strong> <code>a</code> va antes que <code>b</code>.</li>
                  <li><strong>Valor 0:</strong> se mantiene el orden relativo de <code>a</code> y <code>b</code>.</li>
                  <li><strong>Valor &gt; 0 (positivo):</strong> <code>b</code> va antes que <code>a</code>.</li>
                </ul>
              </li>
              <li>
                Si se omite <code>compareFn</code>, los elementos no <code>undefined</code> se convierten a strings (<strong>UTF-16</strong>) y se ordenan ascendentemente en unidades de código; los <code>undefined</code> se envían al final sin llamar a <code>compareFn</code>.
              </li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> (misma referencia mutada)</p>
            <p className="param-note">
              La referencia al <strong>mismo arreglo mutado</strong> (<code>resultado === arr</code> es <code>true</code>). No crea un arreglo nuevo.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Probá distintos datasets (números, textos con mayúsculas/acentos, o arreglos con <code>undefined</code>) y alterná entre <strong>Sin compareFn (UTF-16)</strong>, <strong>Ascendente (a - b)</strong>, <strong>Descendente (b - a)</strong> y <strong>Alfabético localeCompare</strong>.
        </p>
        <ArraySortSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <p className="muted">
          Desglose paso a paso: evaluar si existe <code>compareFn</code>, comparar pares <code>(a, b)</code>, reordenar in-place enviando <code>undefined</code> al final y entregar la doble salida.
        </p>
        <SortExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación — reordenamiento in-place e identidad</h3>
        <p className="muted">
          Comparación visual de las posiciones antes y después de <code>sort()</code>, incluyendo el envío automático de <code>undefined</code> al final.
        </p>
        <SortMutationDiagram />
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Orden numérico ascendente y descendente</h4>
            <CodeBlock code={"const nums = [100, 20, 3, 45];\nnums.sort((a, b) => a - b); // [3, 20, 45, 100]\nnums.sort((a, b) => b - a); // [100, 45, 20, 3]"} />
          </div>
          <div className="example-item">
            <h4>2. Orden alfabético sensible a acentos y mayúsculas con localeCompare()</h4>
            <CodeBlock code={'const palabras = ["árbol", "Zapato", "casa", "Ángel"];\npalabras.sort((a, b) => a.localeCompare(b, "es"));\nconsole.log(palabras); // ["Ángel", "árbol", "casa", "Zapato"]'} />
          </div>
          <div className="example-item">
            <h4>3. Ordenar un arreglo de objetos por propiedad numérica y de texto</h4>
            <CodeBlock code={'const cursos = [\n  { titulo: "React", horas: 40 },\n  { titulo: "SQL", horas: 25 },\n  { titulo: "Java", horas: 50 },\n];\ncursos.sort((a, b) => a.horas - b.horas);\n// SQL (25) → React (40) → Java (50)'} />
          </div>
          <div className="example-item">
            <h4>4. Ordenamiento multinivel (desempate por segundo criterio)</h4>
            <CodeBlock code={"const alumnos = [\n  { grupo: 'A', nota: 18 },\n  { grupo: 'B', nota: 18 },\n  { grupo: 'A', nota: 15 },\n];\nalumnos.sort((a, b) => a.grupo.localeCompare(b.grupo) || b.nota - a.nota);"} />
          </div>
          <div className="example-item">
            <h4>5. Ordenar sin mutar el arreglo original</h4>
            <CodeBlock code={"const original = [30, 10, 20];\nconst copiaModerna = original.toSorted((a, b) => a - b);\nconst copiaClasica = [...original].sort((a, b) => a - b);\nconsole.log(original); // [30, 10, 20] (intacto)"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 6. Error clásico: sort() sin comparador en números</h4>
            <CodeBlock code={"const ids = [1, 10, 2, 20];\nids.sort(); // ❌ [1, 10, 2, 20] (compara strings UTF-16)\nids.sort((a, b) => a - b); // ✅ [1, 2, 10, 20]"} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar a nums.sort() sin comparador esperando orden numérico</strong>
              Obtenés <code>[1, 10, 2, 20]</code> porque sin <code>compareFn</code> JavaScript convierte los números a cadenas UTF-16 y <code>"10"</code> precede a <code>"2"</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que sort() devuelve un arreglo nuevo y mutar un estado compartido</strong>
              Hacer <code>const ordenados = original.sort(...)</code> altera <code>original</code> directamente porque ambos apuntan a la misma referencia. Cloná antes con <code>[...original]</code> o usá <code>toSorted()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Escribir un comparador que devuelve un booleano (a &gt; b) en lugar de un número</strong>
              <code>false</code> se convierte a <code>0</code> (empate) en lugar de un número negativo (<code>&lt; 0</code>), rompiendo la lógica de comparación.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Devolver NaN o valores inconsistentes en compareFn</strong>
              Por ejemplo, restar propiedades de tipo string (<code>a.nombre - b.nombre</code>) devuelve <code>NaN</code>, lo que impide ordenar correctamente.
            </div>
          </div>
        </div>

        <SortChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Rankings y tablas de posiciones:</strong> ordenar jugadores, puntajes o métricas financieras de mayor a menor.</li>
          <li><Briefcase size={14} /> <strong>Filtros y ordenamiento en e-commerce:</strong> clasificar productos por precio ascendente/descendente o relevancia.</li>
          <li><Briefcase size={14} /> <strong>Cronologías y agendas:</strong> ordenar eventos o transacciones comparando marcas de tiempo (<code>a.timestamp - b.timestamp</code>).</li>
          <li><Briefcase size={14} /> <strong>Directorios y listados alfabéticos:</strong> ordenar nombres de contactos o ciudades usando <code>localeCompare()</code>.</li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <p className="muted">
          Explorá cómo se relaciona <code>sort()</code> con su alternativa no mutante <code>toSorted()</code>, el patrón de copia previa <code>[...arr].sort(...)</code>, la función comparadora <code>compareFn</code> y <code>localeCompare()</code>.
        </p>
        <SortConceptMap />
        <div className="map-notes">
          <p><strong>Alternativa no mutante (toSorted()):</strong> ordena y devuelve un nuevo arreglo sin mutar el original (<code>copia !== arr</code>).</p>
          <p><strong>Patrón de copia previa ([...arr].sort(...)):</strong> permite ordenar sin mutar en bases de código o entornos anteriores a <code>toSorted()</code>.</p>
          <p><strong>Función comparadora (compareFn) y signo de retorno (&lt; 0, 0, &gt; 0):</strong> núcleo lógico para evitar el orden lexicográfico accidental en números.</p>
          <p><strong>Comparación de cadenas / localeCompare:</strong> resuelve las diferencias entre unidades de código UTF-16 y el orden alfabético sensible a idioma/mayúsculas.</p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>sort()</code> es como <strong>reacomodar a los estudiantes de una misma fila por estatura</strong>: no traés una fila nueva de otro salón (mutación <em>in-place</em>), sino que comparás parejas y los vas cambiando de lugar en esa misma fila; si alguien no tiene estatura registrada (<code>undefined</code>), lo mandás directo al final.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/sort" target="_blank" rel="noreferrer">
              Array.prototype.sort()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.sort ( comparefn )</code></li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
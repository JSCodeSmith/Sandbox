import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, StepForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";
import "./ArrayKeysPage.css";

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
function KeysFlowNode({ data }) {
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

function KeysConceptNode({ data }) {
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

const nodeTypes = { keysFlow: KeysFlowNode, keysConcept: KeysConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const KY_PRESETS = {
  items: {
    label: 'Tareas ["setup", "build", "deploy"]',
    cells: [
      { v: "setup", isHole: false },
      { v: "build", isHole: false },
      { v: "deploy", isHole: false },
    ],
  },
  nums: {
    label: "Números [5, 10, 15, 20]",
    cells: [
      { v: 5, isHole: false },
      { v: 10, isHole: false },
      { v: 15, isHole: false },
      { v: 20, isHole: false },
    ],
  },
  sparse: {
    label: "Disperso ['a', <hueco>, 'c'] (keys() emite índices 0, 1, 2)",
    cells: [
      { v: "a", isHole: false },
      { v: undefined, isHole: true },
      { v: "c", isHole: false },
    ],
  },
};

function KeysSimulator() {
  const [presetKey, setPresetKey] = useState("items");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en 1er .next()
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = KY_PRESETS[presetKey];
  const total = preset.cells.length;
  const clamped = Math.max(0, Math.min(stepCount, total));
  const isDone = clamped >= total;

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= total) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 800);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, total]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const nextIter = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < total ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  const currentIdx = clamped > 0 ? clamped - 1 : null;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(KY_PRESETS).map(([key, p]) => (
            <button
              key={key}
              className={`fe-pill-btn ${presetKey === key ? "active" : ""}`}
              onClick={() => selectPreset(key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo subyacente · iterador: <code>const it = arr.keys()</code> → llamadas a <code>it.next()</code>
          </div>
          <div className="sim-array ky-array">
            {preset.cells.map((cell, idx) => {
              const isCurrent = currentIdx === idx;
              const isVisited = idx < clamped && !isCurrent;
              return (
                <div
                  key={idx}
                  className={`sim-cell ${cell.isHole ? "ky-hole" : ""} ${isCurrent ? "ky-current" : ""} ${isVisited ? "ky-visited" : ""}`}
                >
                  {isCurrent && <span className="fe-step-badge">key={idx}</span>}
                  <span className="sim-cell-index">índice {idx}</span>
                  <span className="sim-cell-value">{cell.isHole ? "<empty>" : fmt(cell.v)}</span>
                </div>
              );
            })}
          </div>

          <div className="ky-keys-box">
            <div className="ky-keys-title">
              Claves / índices emitidos hasta ahora ({clamped} de {total}):
            </div>
            <div>
              {Array.from({ length: clamped }).map((_, idx) => (
                <span key={idx} className={`ky-key-chip ${currentIdx === idx ? "active" : ""}`}>
                  {idx}
                </span>
              ))}
              {clamped === 0 && <span className="muted">Todavía no se llamó a it.next().</span>}
            </div>
          </div>

          <div className="fe-args-line">
            <strong>Resultado de it.next():</strong>{" "}
            {isDone && stepCount === total
              ? `{ value: ${total - 1}, done: false } · siguiente next() → { value: undefined, done: true }`
              : clamped > 0
                ? `{ value: ${currentIdx}, done: false }`
                : "Esperando primera llamada a it.next()."}
          </div>
        </div>

        <div className={`pop-return ${isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Tipo de retorno de arr.keys()</div>
          <div className="pop-return-value">Array Iterator</div>
          <div className="pop-return-type">
            Devuelve un objeto iterador que emite únicamente los índices numéricos (<code>0</code> .. <code>length - 1</code>) bajo demanda.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={nextIter}>
            <StepForward size={14} /> Llamar it.next()
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-iterar"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice / clave actual</span>
          <motion.span key={String(currentIdx)} className="state-value accent" initial={{ scale: 1.2 }} animate={{ scale: 1 }}>
            {currentIdx !== null ? currentIdx : "—"}
          </motion.span>
          <span className="state-desc">Número de índice emitido en el paso actual.</span>
        </div>
        <div className="state-card">
          <span className="state-label">claves emitidas</span>
          <span className="state-value">{clamped} / {total}</span>
          <span className="state-desc">Cantidad de índices entregados por el iterador.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value">Intacto</span>
          <span className="state-desc"><code>keys()</code> no muta el arreglo original.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado del iterador</span>
          <span className={`state-value state-badge ${autoPlay ? "ky-iterating" : isDone ? "ky-done" : "ky-idle"}`}>
            {autoPlay ? "🔵 ITERANDO" : isDone ? "🟢 ÚLTIMA CLAVE EMITIDA" : "⚪ LISTO"}
          </span>
          <span className="state-desc">Avanza de 0 a length - 1 y termina con done: true.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · crear iterador", line: "const iterator = arr.keys(); // devuelve un Array Iterator" },
  { tag: "paso 2 · emitir índice con next()", line: "const step = iterator.next(); // { value: 0, done: false }" },
  { tag: "paso 3 · recorrer índices con for...of", line: "for (const index of arr.keys()) {\n  // index toma 0, 1, 2, ..., arr.length - 1\n}" },
  { tag: "paso 4 · agotar iterador", line: "// Tras length - 1: { value: undefined, done: true }" },
];

function KeysExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["k1", "k2", "k3", "k4"];
  const lastStep = path.length - 1;

  const reset = () => { setStep(-1); setRunning(false); };
  const run = () => { setStep(0); setRunning(true); };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const stateOf = (id) => {
    const idx = path.indexOf(id);
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "k1", type: "keysFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CREAR ITERADOR", title: "arr.keys()", desc: "Retorna Array Iterator", color: "#38bdf8", state: stateOf("k1") },
    },
    {
      id: "k2", type: "keysFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EMITIR ÍNDICE", title: "next() → value: index", desc: "Comienza en 0 hacia length - 1", color: "#4a9eff", state: stateOf("k2") },
    },
    {
      id: "k3", type: "keysFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CONSUMIR CLAVES", title: "for...of / spread", desc: "Itera sobre posiciones numéricas", color: "#fbbf24", state: stateOf("k3") },
    },
    {
      id: "k4", type: "keysFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · FINALIZAR", title: "done: true", desc: "No quedan más índices", color: "#4ade80", state: stateOf("k4") },
    },
  ];

  const edges = [
    ["k1", "k2", "iterador listo"],
    ["k2", "k3", "entrega índice"],
    ["k3", "k4", "alcanza length"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#38bdf8" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar secuencia"}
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
          <div className="exec-code-header">🖥️ Ciclo de vida del iterador keys()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo keys() emite los índices del arreglo."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · el iterador emite cada índice y finaliza con done: true"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE NO MUTACIÓN + ÍNDICES EMITIDOS
   ══════════════════════════════════════════════ */
function KeysMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = ["uno", "dos", "tres"];
  const keysList = ["0", "1", "2"];
  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1000));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : "Ejecutar [...arr.keys()]"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ORIGINAL INTACTO</span>
            <span className="mut-side-title">arreglo fuente</span>
          </div>
          <div className="mut-array-row">
            {original.map((v, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{`"${v}"`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">keys()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔑 ÍNDICES [0..2]" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">claves expandidas</span>
          </div>
          <div className="mut-array-row">
            {(done ? keysList : []).map((k, i) => (
              <div key={i} className="mut-cell mut-cell-added">
                <span className="mut-cell-index">clave {i}</span>
                <span className="mut-cell-value">{k}</span>
              </div>
            ))}
            {!done && <span className="muted">Sin ejecutar aún</span>}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar [...arr.keys()] para ver las claves numéricas emitidas sin mutar el arreglo original.'}
        {phase === "running" && "⚙️ Leyendo índices del arreglo…"}
        {phase === "done" && '✅ El arreglo original sigue siendo ["uno", "dos", "tres"] y [...arr.keys()] produce [0, 1, 2].'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const keys = ['a', 'b', 'c'].keys();\nconsole.log([...keys]);",
    question: "¿Qué imprime `[...['a', 'b', 'c'].keys()]`?",
    hint: "keys() emite los índices numéricos del arreglo desde 0 hasta length - 1.",
    options: [
      { text: "[0, 1, 2]", correct: true, feedback: "✅ El arreglo tiene 3 elementos (índices 0, 1 y 2) → [0, 1, 2]." },
      { text: "['a', 'b', 'c']", correct: false, feedback: "❌ Ese es el contenido de values(), no de keys()." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Los índices en JavaScript comienzan en 0." },
      { text: "[[0, 'a'], [1, 'b'], [2, 'c']]", correct: false, feedback: "❌ Esos pares los devuelve entries(), no keys()." },
    ],
    explanation: "`keys()` produce los índices enteros de cada posición (`0` .. `length - 1`).",
  },
  {
    code: "const it = ['x', 'y'].keys();\nconsole.log(it.next());",
    question: "¿Cuál es el objeto devuelto por la primera llamada `it.next()`?",
    hint: "El primer índice es 0 y todavía quedan elementos por iterar (done: false).",
    options: [
      { text: "{ value: 0, done: false }", correct: true, feedback: "✅ En el primer paso, value es el índice 0 y done es false." },
      { text: "{ value: 'x', done: false }", correct: false, feedback: "❌ keys() emite el índice (0), no el elemento ('x')." },
      { text: "0", correct: false, feedback: "❌ next() devuelve un objeto con { value, done }, no solo el número." },
      { text: "{ value: 0, done: true }", correct: false, feedback: "❌ done es true recién cuando no hay más índices por emitir." },
    ],
    explanation: "Cada llamada a `next()` en un iterador retorna `{ value, done }`.",
  },
  {
    code: "const sparse = ['m', , 'n'];\nconsole.log([...sparse.keys()]);",
    question: "⚠️ Caso trampa: en un arreglo disperso `['m', , 'n']` (longitud 3), ¿qué emite `keys()`?",
    hint: "keys() recorre los índices de 0 a length - 1 sin omitir los huecos vacíos.",
    options: [
      { text: "[0, 1, 2]", correct: true, feedback: "✅ keys() visita todos los índices de 0 a length - 1, incluyendo el índice 1 vacío." },
      { text: "[0, 2]", correct: false, feedback: "❌ A diferencia de forEach(), keys() sí incluye el índice 1." },
      { text: "[0, undefined, 2]", correct: false, feedback: "❌ keys() emite únicamente índices numéricos (0, 1, 2)." },
      { text: "[]", correct: false, feedback: "❌ El arreglo tiene longitud 3." },
    ],
    explanation: "`Array.prototype.keys()` itera por índices `0` hasta `length - 1` aunque existan huecos.",
  },
  {
    code: "const idxList = [];\nfor (const k of ['p', 'q', 'r'].keys()) {\n  idxList.push(k);\n}\nconsole.log(idxList);",
    question: "¿Qué imprime `idxList` tras el bucle `for...of`?",
    hint: "En cada iteración, k toma el índice actual (0, luego 1, luego 2).",
    options: [
      { text: "[0, 1, 2]", correct: true, feedback: "✅ k toma cada índice del arreglo: 0, 1 y 2." },
      { text: "['p', 'q', 'r']", correct: false, feedback: "❌ k es el índice, no el valor del elemento." },
      { text: "[2, 1, 0]", correct: false, feedback: "❌ keys() recorre en orden ascendente de índice (0 → length - 1)." },
      { text: "[3]", correct: false, feedback: "❌ Recorre cada índice individualmente." },
    ],
    explanation: "`for (const index of arr.keys())` itera directamente sobre los índices del arreglo.",
  },
  {
    code: "const arr = [10, 20];\narr.keys();\nconsole.log(arr);",
    question: "¿Modifica `keys()` el arreglo `arr`?",
    hint: "Solo crea un iterador sobre el arreglo.",
    options: [
      { text: "No, arr sigue siendo [10, 20]", correct: true, feedback: "✅ keys() no muta el arreglo original." },
      { text: "Sí, lo convierte en [0, 1]", correct: false, feedback: "❌ El arreglo original no se altera." },
      { text: "Sí, lo vacía", correct: false, feedback: "❌ No modifica ni vacía arr." },
      { text: "Devuelve [0, 1]", correct: false, feedback: "❌ Devuelve un Array Iterator, no un Array." },
    ],
    explanation: "`keys()` no modifica el arreglo original.",
  },
  {
    code: "const it = ['a'].keys();\nit.next();\nconsole.log(it.next());",
    question: "⚠️ Caso trampa: se consumió el único índice (0). ¿Qué retorna el siguiente `it.next()`?",
    hint: "Ya no quedan más índices por recorrer.",
    options: [
      { text: "{ value: undefined, done: true }", correct: true, feedback: "✅ Al agotarse los índices, next() retorna { value: undefined, done: true }." },
      { text: "{ value: 1, done: true }", correct: false, feedback: "❌ Tras el último índice válido (0), value es undefined." },
      { text: "{ value: 0, done: true }", correct: false, feedback: "❌ El índice 0 ya fue emitido en la llamada anterior." },
      { text: "false", correct: false, feedback: "❌ Retorna el objeto iterador { value: undefined, done: true }." },
    ],
    explanation: "Cuando el iterador termina, `value` es `undefined` y `done` es `true`.",
  },
  {
    code: "¿Cuál es la diferencia entre `for...in` y `arr.keys()` en un arreglo?",
    question: "Elegí la opción correcta:",
    hint: "Pensá en propiedades enumerables heredadas/agregadas vs. índices numéricos del arreglo.",
    options: [
      { text: "keys() emite índices de 0 a length - 1 como Array Iterator; for...in recorre claves enumerables (incluyendo propiedades no numéricas)", correct: true, feedback: "✅ Buena distinción: keys() se centra en los índices 0..length-1 del arreglo mediante un iterador." },
      { text: "keys() muta el arreglo y for...in no", correct: false, feedback: "❌ Ninguno muta el arreglo." },
      { text: "for...in devuelve un Array Iterator y keys() un objeto", correct: false, feedback: "❌ Es al revés: keys() devuelve un Array Iterator." },
      { text: "No hay ninguna diferencia", correct: false, feedback: "❌ Tienen comportamientos y tipos de retorno distintos." },
    ],
    explanation: "Usar `arr.keys()` con `for...of` evita sorpresas de propiedades arbitrarias o cadenas en `for...in`.",
  },
  {
    code: "console.log([...[].keys()]);",
    question: "¿Qué imprime `[...[].keys()]` sobre un arreglo vacío?",
    hint: "Un arreglo vacío tiene longitud 0, por lo que no tiene índices.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sin elementos, no hay índices que emitir → []." },
      { text: "[0]", correct: false, feedback: "❌ Un arreglo vacío no tiene índice 0." },
      { text: "[undefined]", correct: false, feedback: "❌ Devuelve un arreglo vacío []." },
      { text: "TypeError", correct: false, feedback: "❌ keys() funciona sin error sobre []." },
    ],
    explanation: "En un arreglo vacío, el iterador finaliza de inmediato y produce `[]`.",
  },
  {
    code: "const a = ['zero', 'one', 'two'];\nconst evenKeys = [...a.keys()].filter((i) => i % 2 === 0);\nconsole.log(evenKeys);",
    question: "¿Qué devuelve `evenKeys`?",
    hint: "Los índices del arreglo son 0, 1 y 2; los pares son 0 y 2.",
    options: [
      { text: "[0, 2]", correct: true, feedback: "✅ Filtra los índices pares de 0, 1, 2 → [0, 2]." },
      { text: "['zero', 'two']", correct: false, feedback: "❌ [...a.keys()] contiene los índices (0, 1, 2), no los strings." },
      { text: "[1]", correct: false, feedback: "❌ 1 es impar." },
      { text: "[0, 1, 2]", correct: false, feedback: "❌ Se filtra por i % 2 === 0." },
    ],
    explanation: "Convertir `arr.keys()` con `[...arr.keys()]` permite usar métodos de arreglo como `filter()` o `map()` sobre los índices.",
  },
  {
    code: "const it = ['uno', 'dos'].keys();\nconst a = [...it];\nconst b = [...it];\nconsole.log(a, b);",
    question: "⚠️ Caso trampa: se consume `it` con `[...it]` y luego se intenta leer de nuevo con `[...it]`. ¿Qué imprime?",
    hint: "Un iterador es de un solo recorrido: una vez agotado, queda en done: true.",
    options: [
      { text: "[0, 1] y []", correct: true, feedback: "✅ La primera expansión agota el iterador ([0, 1]); la segunda ya lo encuentra terminado ([])." },
      { text: "[0, 1] y [0, 1]", correct: false, feedback: "❌ El iterador no se rebobina automáticamente al agotarse." },
      { text: "[] y [0, 1]", correct: false, feedback: "❌ El primero es el que consume los elementos." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; simplemente ya no emite más valores." },
    ],
    explanation: "Los iteradores se consumen una sola vez; si necesitás recorrer de nuevo, llamá a `arr.keys()` otra vez.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.keys(): iterador de índices, next(), huecos, un solo consumo y no mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo keys() emite únicamente los índices del arreglo paso a paso." };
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
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : "#f87171" }} />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! Sin errores. 🎯</div>
      )}
      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function KeysChallenge() {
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
  keys: {
    emoji: "🔑",
    title: "keys()",
    desc: "iterador de índices del arreglo",
    color: "#38bdf8",
    code: "for (const idx of ['a', 'b', 'c'].keys()) {\n  console.log(idx); // 0, 1, 2\n}",
    role: "Centro de esta página: devuelve un nuevo objeto Array Iterator que emite los índices numéricos (0 .. length - 1) del arreglo.",
    extremo: "ITERADOR DE CLAVES",
    accion: "EMITE index",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  values: {
    emoji: "💎",
    title: "values()",
    desc: "iterador de valores del arreglo",
    color: "#4ade80",
    code: "for (const val of ['a', 'b', 'c'].values()) {\n  console.log(val); // 'a', 'b', 'c'\n}",
    role: "Iterador de valores: emite cada elemento del arreglo en orden ascendente de índice.",
    extremo: "ITERADOR DE VALORES",
    accion: "EMITE element",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  entries: {
    emoji: "🗂️",
    title: "entries()",
    desc: "iterador de pares [index, value]",
    color: "#c084fc",
    code: "for (const [idx, val] of ['a', 'b'].entries()) {\n  console.log(idx, val);\n}",
    role: "Iterador de pares: emite arreglos [index, element] en cada paso.",
    extremo: "ITERADOR DE ENTRADAS",
    accion: "EMITE [index, value]",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  length: {
    emoji: "📏",
    title: "length",
    desc: "límite superior (mayor índice + 1)",
    color: "#fbbf24",
    code: "const a = ['x', 'y'];\n// keys() emite 0 .. a.length - 1 (0 y 1)",
    role: "Propiedad de longitud: determina el rango superior de índices que keys() recorrerá.",
    extremo: "PROPIEDAD DE ARRAY",
    accion: "INDICA TAMAÑO",
    retorno: "entero >= 0",
    muta: "NO (al leer)",
    costo: "O(1)",
  },
};

function KeysConceptMap() {
  const [selected, setSelected] = useState("keys");

  const positions = {
    keys: { x: 330, y: 170 },
    values: { x: 40, y: 20 },
    entries: { x: 620, y: 20 },
    length: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "keysConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-vals", target: "values", sh: "l", th: "b", label: "índices vs valores", color: "#4ade80", animated: true },
    { id: "e-ens", target: "entries", sh: "r", th: "b", label: "índice vs [índice, valor]", color: "#c084fc" },
    { id: "e-len", target: "length", sh: "b", th: "t", label: "acota índices 0..length-1", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "keys",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "keys" || selected === e.target ? 2.2 : 1.2,
      strokeDasharray: e.dashed ? "6 4" : undefined,
    },
    labelStyle: { fill: e.color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  }));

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
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-keys") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-keys", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.keys() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayKeysPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔑</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.keys()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.keys()</code> es un método de arreglos que devuelve un <strong>nuevo objeto iterador de arreglos</strong> (<em>Array Iterator</em>) que contiene las claves (índices numéricos) para cada índice del arreglo.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un generador de índices bajo demanda: entrega secuencialmente las posiciones <code>0</code>, <code>1</code>, <code>2</code>, ..., <code>arr.length - 1</code> a través del protocolo de iteradores de JavaScript.
        </p>
        <CodeBlock code={'const modulos = ["auth", "ventas", "stock"];\nconsole.log([...modulos.keys()]); // [0, 1, 2]'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Iterar directamente sobre los índices numéricos de un arreglo usando <code>for...of</code>.</li>
          <li>Generar secuencias de índices <code>0..n-1</code> con <code>[...arr.keys()]</code> o <code>Array.from(arr.keys())</code>.</li>
          <li>Trabajar con rangos de posiciones sin depender de los valores almacenados en cada celda.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>keys()</code> retorna un objeto <em>Array Iterator</em>. En cada paso, al avanzar mediante <code>for...of</code>, <code>[...it]</code> o <code>it.next()</code>, emite el siguiente índice entero en orden ascendente desde <code>0</code> hasta <code>arr.length - 1</code> (incluyendo huecos vacíos). Al terminar, <code>next()</code> devuelve <code>&#123; value: undefined, done: true &#125;</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>No recibe parámetros.</p>
            <p className="param-note">
              Toma como base el arreglo sobre el que se invoca (<code>this</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Nuevo <code>Array Iterator</code></p>
            <p className="param-note">
              Iterador que produce cada índice del arreglo (<code>0</code> .. <code>length - 1</code>). No muta el arreglo original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Avanzá con <code>it.next()</code> o cambiá de preset para ver qué índice emite el iterador en cada paso.
        </p>
        <KeysSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <KeysExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no mutación e índices emitidos</h3>
        <KeysMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Recorrer índices con for...of</h4>
            <CodeBlock code={'const items = ["A", "B", "C", "D"];\nfor (const idx of items.keys()) {\n  console.log("Posición:", idx);\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Materializar los índices en un nuevo arreglo</h4>
            <CodeBlock code={'const lista = ["uno", "dos", "tres"];\nconst indices = [...lista.keys()];\nconsole.log(indices); // [0, 1, 2]'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: reutilizar un iterador ya agotado</h4>
            <CodeBlock code={'const it = ["x", "y"].keys();\nconsole.log([...it]); // [0, 1]\nconsole.log([...it]); // [] (ya se consumió por completo)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar los elementos en vez de los índices</strong>
              <code>keys()</code> emite los índices (<code>0, 1, 2...</code>); para los valores usá <code>values()</code> o <code>for...of</code> sobre el arreglo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Releer un iterador ya agotado</strong>
              Una vez que <code>next()</code> devuelve <code>done: true</code>, el iterador ya terminó su recorrido.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que omite huecos vacíos</strong>
              <code>keys()</code> recorre los índices de <code>0</code> a <code>length - 1</code> aunque existan huecos en el arreglo.
            </div>
          </div>
        </div>

        <KeysChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Iteración indexada con break/continue:</strong> recorrer posiciones <code>0..length-1</code> cuando necesitás el índice y control de flujo de bucle.</li>
          <li><Briefcase size={14} /> <strong>Generación de rangos de índices:</strong> obtener rápidamente <code>[0, 1, ..., n - 1]</code> para mapear o filtrar por posición.</li>
          <li><Briefcase size={14} /> <strong>Inspección de slots en arreglos dispersos:</strong> conocer todas las posiciones del rango de longitud del arreglo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <KeysConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>keys()</code> es como <strong>ir cantando únicamente los números de asiento (0, 1, 2, 3...) de una fila</strong> sin importar quién esté sentado en cada uno.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/keys" target="_blank" rel="noreferrer">
              Array.prototype.keys()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.keys ( )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
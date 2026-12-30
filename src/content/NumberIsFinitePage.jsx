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
import "./ArrayForEachPage.css";
import "./NumberIsFinitePage.css";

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

const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function FiniteFlowNode({ data }) {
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

function FiniteConceptNode({ data }) {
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

const nodeTypes = { finiteFlow: FiniteFlowNode, finiteConcept: FiniteConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "3.14", raw: "3.14" },
  { label: "-42", raw: "-42" },
  { label: "0", raw: "0" },
  { label: "Infinity", raw: "Infinity" },
  { label: "-Infinity", raw: "-Infinity" },
  { label: "NaN", raw: "NaN" },
  { label: '"10"', raw: '"10"' },
  { label: "null", raw: "null" },
  { label: "true", raw: "true" },
];

function parseFiniteInput(raw) {
  const s = raw.trim();
  if (s === "") return { value: "", display: '""' };
  if (s === "true") return { value: true, display: "true" };
  if (s === "false") return { value: false, display: "false" };
  if (s === "null") return { value: null, display: "null" };
  if (s === "undefined") return { value: undefined, display: "undefined" };
  if (s === "NaN") return { value: NaN, display: "NaN" };
  if (s === "Infinity") return { value: Infinity, display: "Infinity" };
  if (s === "-Infinity") return { value: -Infinity, display: "-Infinity" };
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return { value: inner, display: `"${inner}"` };
  }
  if (!Number.isNaN(Number(s)) && /^-?\d*(\.\d+)?(e[+-]?\d+)?$/i.test(s)) {
    return { value: Number(s), display: s };
  }
  return { value: s, display: `"${s}"` };
}

function evaluateFinite(val) {
  const isNumberType = typeof val === "number";
  const isNotNaN = isNumberType && !Number.isNaN(val);
  const isNotInfinite = isNotNaN && val !== Infinity && val !== -Infinity;
  const result = Number.isFinite(val);

  let reason = "";
  if (!isNumberType) {
    reason = `Falló en tipo: typeof es "${typeof val}" (no es "number"). Number.isFinite() no convierte tipos.`;
  } else if (!isNotNaN) {
    reason = "Es de tipo \"number\", pero el valor es NaN (no es un número finito).";
  } else if (!isNotInfinite) {
    reason = `Es de tipo "number", pero es ${String(val)} (infinito).`;
  } else {
    reason = "Es un primitivo de tipo \"number\", distinto de NaN y finito (admite enteros y decimales).";
  }

  return {
    typeStr: typeof val,
    isNumberType,
    isNotNaN,
    isNotInfinite,
    result,
    reason,
  };
}

function NumberIsFiniteSimulator() {
  const [rawInput, setRawInput] = useState("3.14");
  const { value, display } = parseFiniteInput(rawInput);
  const state = evaluateFinite(value);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${rawInput === p.raw ? "active" : ""}`}
              onClick={() => setRawInput(p.raw)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>Number.isFinite({display})</code>
          </div>

          <div className="nf-eval-card">
            <div className="nf-value-display">
              <span className="nf-value-raw">{display}</span>
              <span className="nf-value-type">typeof valor === "{state.typeStr}"</span>
            </div>
            <div className={`state-value state-badge ${state.result ? "nf-true" : "nf-false"}`}>
              {state.result ? "📏 true (finito)" : "🚫 false (no finito)"}
            </div>
          </div>

          <div className="nf-checks-row">
            <div className={`nf-check-pill ${state.isNumberType ? "pass" : "fail"}`}>
              <span className="nf-check-label">1. typeof === "number"</span>
              <span className="nf-check-val">{state.isNumberType ? "✅ Sí" : "❌ No"}</span>
            </div>
            <div className={`nf-check-pill ${!state.isNumberType ? "skip" : state.isNotNaN ? "pass" : "fail"}`}>
              <span className="nf-check-label">2. No es NaN</span>
              <span className="nf-check-val">
                {!state.isNumberType ? "— omitido" : state.isNotNaN ? "✅ Sí" : "❌ Es NaN"}
              </span>
            </div>
            <div className={`nf-check-pill ${!state.isNotNaN ? "skip" : state.isNotInfinite ? "pass" : "fail"}`}>
              <span className="nf-check-label">3. No es ±Infinity</span>
              <span className="nf-check-val">
                {!state.isNotNaN ? "— omitido" : state.isNotInfinite ? "✅ Sí" : "❌ Infinito"}
              </span>
            </div>
          </div>

          <div className="nf-controls-bar">
            <label className="muted" htmlFor="nf-input"><code>value</code>:</label>
            <input
              id="nf-input"
              type="text"
              className="nf-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='Ej: 3.14, Infinity, NaN, "10", null...'
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${state.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado</div>
          <div className="pop-return-value">{String(state.result)}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>boolean</code> · A diferencia de <code>isFinite(x)</code> global, no convierte <code>x</code> a número.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawInput("3.14")}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={String(state.result)}
            className={`state-value ${state.result ? "nf-true" : "nf-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.result)}
          </motion.span>
          <span className="state-desc">Verdadero para cualquier number finito.</span>
        </div>
        <div className="state-card">
          <span className="state-label">decimales</span>
          <span className="state-value" style={{ fontSize: 15 }}>Admitidos</span>
          <span className="state-desc">3.14 o -0.5 devuelven true.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coerción</span>
          <span className="state-value state-badge nf-false">NO</span>
          <span className="state-desc">"10" o null devuelven false.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">1</span>
          <span className="state-desc">El valor a comprobar.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar tipo primitivo", line: 'if (typeof value !== "number") return false;' },
  { tag: "paso 2 · descartar NaN", line: "if (Number.isNaN(value)) return false;" },
  { tag: "paso 3 · descartar infinito positivo o negativo", line: "if (value === Infinity || value === -Infinity) return false;" },
  { tag: "paso 4 · retornar booleano", line: "return true; // es un número finito (entero o decimal)" },
];

function NumberIsFiniteExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["f1", "f2", "f3", "f4"];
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
      id: "f1", type: "finiteFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO ESTRICTO", title: 'typeof x === "number"', desc: "Sin coerción: rechaza strings, null, booleanos y objetos", color: "#38bdf8", state: stateOf("f1") },
    },
    {
      id: "f2", type: "finiteFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SIN NaN", title: "x !== NaN", desc: "Descarta NaN aunque su typeof sea 'number'", color: "#fbbf24", state: stateOf("f2") },
    },
    {
      id: "f3", type: "finiteFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LÍMITE FINITO", title: "x !== ±Infinity", desc: "Descarta Infinity y -Infinity", color: "#4ade80", state: stateOf("f3") },
    },
    {
      id: "f4", type: "finiteFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return true / false", desc: "Devuelve true para enteros y flotantes finitos", color: "#c084fc", state: stateOf("f4") },
    },
  ];

  const edges = [
    ["f1", "f2", "es number"],
    ["f2", "f3", "no es NaN"],
    ["f3", "f4", "no es infinito"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.isFinite()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo filtra valores no finitos."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · solo devuelve true para number finitos reales"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA COMPARATIVO (NO COERCIÓN vs GLOBAL)
   ══════════════════════════════════════════════ */
function NumberIsFiniteDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : 'Evaluar Number.isFinite("0")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔤 STRING NUMÉRICO</span>
            <span className="mut-side-title">entrada sin convertir</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>"0" (string)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">isFinite()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📏 BOOLEANO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado estricto</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 18, color: done ? "#f87171" : undefined }}>
              {done ? "false" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar Number.isFinite("0") para comparar con isFinite("0") global.'}
        {phase === "running" && '⚙️ Verificando si typeof "0" === "number"…'}
        {phase === "done" && '✅ Number.isFinite("0") devuelve false (no convierte "0" a 0), mientras que la función global isFinite("0") convertiría "0" a 0 y devolvería true.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Number.isFinite(3.14));",
    question: "¿Qué devuelve `Number.isFinite(3.14)`?",
    hint: "3.14 es un número de tipo number y es finito (no importa que tenga decimales).",
    options: [
      { text: "true", correct: true, feedback: "✅ 3.14 es de tipo number y es finito → true." },
      { text: "false", correct: false, feedback: "❌ Number.isFinite() admite números decimales finitos." },
      { text: "3.14", correct: false, feedback: "❌ Siempre devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`Number.isFinite()` devuelve `true` para cualquier número finito, sea entero o decimal.",
  },
  {
    code: "console.log(Number.isFinite(Infinity));",
    question: "¿Qué devuelve `Number.isFinite(Infinity)`?",
    hint: "Infinity no es un valor finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ Infinity no es finito → false." },
      { text: "true", correct: false, feedback: "❌ Aunque typeof Infinity === 'number', no es finito." },
      { text: "Infinity", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Infinity` y `-Infinity` siempre devuelven `false`.",
  },
  {
    code: "console.log(Number.isFinite(NaN));",
    question: "¿Qué devuelve `Number.isFinite(NaN)`?",
    hint: "NaN representa un valor no numérico / no finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ NaN no es un número finito → false." },
      { text: "true", correct: false, feedback: "❌ NaN siempre devuelve false." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`NaN` devuelve `false` en `Number.isFinite()`.",
  },
  {
    code: 'console.log(Number.isFinite("42"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isFinite(\"42\")`?",
    hint: "A diferencia de isFinite() global, Number.isFinite() no convierte strings a número.",
    options: [
      { text: "false", correct: true, feedback: '✅ "42" es string, no number → false.' },
      { text: "true", correct: false, feedback: "❌ Ese sería el comportamiento de isFinite('42') global, con coerción." },
      { text: "42", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isFinite()` exige que el argumento ya sea de tipo `number`.",
  },
  {
    code: "console.log(Number.isFinite(null));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isFinite(null)`?",
    hint: "typeof null es 'object', no 'number' (y no hay coerción a 0).",
    options: [
      { text: "false", correct: true, feedback: "✅ null no es de tipo number → false." },
      { text: "true", correct: false, feedback: "❌ En isFinite(null) global se convertiría a 0, pero aquí no hay coerción." },
      { text: "0", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isFinite(null)` devuelve `false` porque `null` no es un número.",
  },
  {
    code: "console.log(Number.isFinite(0));",
    question: "¿Qué devuelve `Number.isFinite(0)`?",
    hint: "Cero es un número finito válido.",
    options: [
      { text: "true", correct: true, feedback: "✅ 0 es de tipo number y finito → true." },
      { text: "false", correct: false, feedback: "❌ 0 sí es un número finito." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`0` y `-0` son números finitos y devuelven `true`.",
  },
  {
    code: "console.log(Number.isFinite(-Infinity));",
    question: "¿Qué devuelve `Number.isFinite(-Infinity)`?",
    hint: "El infinito negativo tampoco es finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ -Infinity no es finito → false." },
      { text: "true", correct: false, feedback: "❌ Ningún infinito es finito." },
      { text: "-Infinity", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`-Infinity` siempre devuelve `false`.",
  },
  {
    code: "console.log(Number.isFinite(1 / 0));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isFinite(1 / 0)`?",
    hint: "En JavaScript, 1 / 0 se evalúa como Infinity.",
    options: [
      { text: "false", correct: true, feedback: "✅ 1 / 0 es Infinity, que no es finito → false." },
      { text: "true", correct: false, feedback: "❌ 1 / 0 produce Infinity, no un número finito." },
      { text: "Infinity", correct: false, feedback: "❌ Devuelve el booleano false." },
      { text: "SyntaxError", correct: false, feedback: "❌ Es una división válida en JS." },
    ],
    explanation: "`1 / 0` resulta en `Infinity`, por lo que `Number.isFinite(1 / 0)` es `false`.",
  },
  {
    code: "console.log(Number.isFinite(true));",
    question: "¿Qué devuelve `Number.isFinite(true)`?",
    hint: "true es de tipo boolean, no number.",
    options: [
      { text: "false", correct: true, feedback: "✅ true es booleano, no number → false." },
      { text: "true", correct: false, feedback: "❌ No convierte true a 1." },
      { text: "1", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Los booleanos devuelven `false` en `Number.isFinite()`.",
  },
  {
    code: "console.log(Number.isFinite(-99.75));",
    question: "¿Qué devuelve `Number.isFinite(-99.75)`?",
    hint: "Es un número decimal negativo y finito.",
    options: [
      { text: "true", correct: true, feedback: "✅ -99.75 es de tipo number y es finito → true." },
      { text: "false", correct: false, feedback: "❌ Es finito y de tipo number." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "Los números negativos y decimales finitos devuelven `true`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.isFinite(): enteros y decimales finitos, sin coerción y frente a NaN/Infinity." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: debe ser de tipo number y distinto de NaN, Infinity y -Infinity." };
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

function NumberIsFiniteChallenge() {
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
  isFinite: {
    emoji: "📏",
    title: "Number.isFinite()",
    desc: "es number y no es NaN ni ±Infinity",
    color: "#38bdf8",
    code: 'Number.isFinite(3.14);     // true\nNumber.isFinite("3.14");   // false',
    role: "Centro de esta página: verifica de forma estricta (sin coerción) si el valor es un número finito, incluyendo decimales y enteros.",
    extremo: "FINITUD ESTRICTA",
    accion: "COMPRUEBA FINITUD",
    retorno: "boolean",
    muta: "NO (método estático)",
    costo: "O(1)",
  },
  globalIsFinite: {
    emoji: "🌐",
    title: "isFinite() global",
    desc: "convierte el argumento a número antes de evaluar",
    color: "#fbbf24",
    code: 'isFinite("0");     // true (coerción)\nNumber.isFinite("0"); // false (sin coerción)',
    role: "Función global histórica: hace coerción con Number(x), lo que puede dar true con strings o valores vacíos.",
    extremo: "GLOBAL CON COERCIÓN",
    accion: "CONVIERTE Y EVALÚA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isInteger: {
    emoji: "🎯",
    title: "Number.isInteger()",
    desc: "es number, finito y sin parte decimal",
    color: "#4ade80",
    code: "Number.isFinite(3.14);  // true\nNumber.isInteger(3.14); // false",
    role: "Exige además ausencia de decimales: todo entero seguro o no seguro que es finito pasa Number.isFinite().",
    extremo: "VALIDACIÓN ENTERA",
    accion: "EXIGE SIN FRACCIÓN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isNaN: {
    emoji: "🚫",
    title: "Number.isNaN()",
    desc: "comprueba únicamente si el valor es NaN",
    color: "#c084fc",
    code: "Number.isNaN(Infinity);    // false\nNumber.isFinite(Infinity); // false",
    role: "Complemento diagnóstico: Infinity es finito=false y isNaN=false; NaN falla en ambos.",
    extremo: "DETECCIÓN NaN",
    accion: "FILTRA NaN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function NumberIsFiniteConceptMap() {
  const [selected, setSelected] = useState("isFinite");

  const positions = {
    isFinite: { x: 330, y: 170 },
    globalIsFinite: { x: 40, y: 20 },
    isInteger: { x: 620, y: 20 },
    isNaN: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "finiteConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-glob", target: "globalIsFinite", sh: "l", th: "b", label: "sin coerción vs con coerción", color: "#fbbf24", animated: true },
    { id: "e-int", target: "isInteger", sh: "r", th: "b", label: "permite decimales", color: "#4ade80" },
    { id: "e-nan", target: "isNaN", sh: "b", th: "t", label: "descarta NaN e ±Infinity", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "isFinite",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "isFinite" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-isfinite") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-isfinite", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.isFinite() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberIsFinitePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📏</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.isFinite()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.isFinite()</code> es un método estático de <code>Number</code> que determina si el valor pasado es un <strong>número finito</strong>: un valor primitivo de tipo <code>number</code> que no es <code>NaN</code>, <code>Infinity</code> ni <code>-Infinity</code>. Devuelve un <code>boolean</code> sin realizar coerción de tipos.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una comprobación de finitud estricta para números (tanto enteros como decimales). A diferencia de la función global <code>isFinite()</code>, no convierte strings, booleanos ni <code>null</code> antes de evaluar.
        </p>
        <CodeBlock code={'console.log(Number.isFinite(10));       // true\nconsole.log(Number.isFinite(3.14));     // true\nconsole.log(Number.isFinite(Infinity)); // false\nconsole.log(Number.isFinite("10"));     // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Evitar que <code>Infinity</code>, <code>-Infinity</code> o <code>NaN</code> (por ejemplo, tras divisiones o cálculos) entren a gráficos, precios o métricas.</li>
          <li>Comprobar si un valor numérico real (entero o flotante) es finito sin coerción implícita.</li>
          <li>Filtrar datos numéricos inválidos en pipelines y validaciones.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Comprueba en orden que <code>typeof value === "number"</code> y que el número no sea <code>NaN</code> ni infinito (<code>±Infinity</code>). Si pasa esas pruebas, devuelve <code>true</code>; en cualquier otro caso, devuelve <code>false</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value</code></p>
            <p className="param-note">
              El valor a comprobar si es un número finito. No se convierte a otro tipo.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code></p>
            <p className="param-note">
              <code>true</code> si <code>value</code> es un <code>number</code> finito; <code>false</code> en caso contrario.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí números, decimales, strings, <code>Infinity</code> o <code>NaN</code> para ver cómo responde <code>Number.isFinite()</code>.
        </p>
        <NumberIsFiniteSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberIsFiniteExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no coerción</h3>
        <NumberIsFiniteDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Enteros y decimales finitos</h4>
            <CodeBlock code={"Number.isFinite(0);      // true\nNumber.isFinite(-25.5); // true\nNumber.isFinite(100);    // true"} />
          </div>
          <div className="example-item">
            <h4>2. Valores infinitos y NaN</h4>
            <CodeBlock code={"Number.isFinite(Infinity);  // false\nNumber.isFinite(-Infinity); // false\nNumber.isFinite(NaN);       // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundirlo con isFinite() global</h4>
            <CodeBlock code={'isFinite("123");        // true  (convierte "123" a 123)\nNumber.isFinite("123"); // false (no convierte strings)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar coerción en strings o null</strong>
              <code>Number.isFinite("0")</code> y <code>Number.isFinite(null)</code> devuelven <code>false</code> porque no son de tipo <code>number</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever divisiones por cero o desbordes</strong>
              Operaciones como <code>1 / 0</code> generan <code>Infinity</code>, y <code>Number.isFinite()</code> lo detecta devolviendo <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir finitud con ser entero</strong>
              <code>Number.isFinite(3.14)</code> es <code>true</code>; si necesitás exigir sin decimales, usá <code>Number.isInteger()</code>.
            </div>
          </div>
        </div>

        <NumberIsFiniteChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cálculos financieros o de porcentajes:</strong> evitar que divisiones entre cero o <code>NaN</code> rompan reportes.</li>
          <li><Briefcase size={14} /> <strong>Gráficos y coordenadas:</strong> asegurar que valores <code>X</code>, <code>Y</code> o escalas sean números finitos antes de renderizar.</li>
          <li><Briefcase size={14} /> <strong>Validación estricta de payloads:</strong> rechazar strings numéricos o valores no finitos sin coerción oculta.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberIsFiniteConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.isFinite()</code> es como una <strong>regla de medición con tope real</strong>: mide cualquier número real (entero o con decimales), pero si el valor es un <em>“infinito sin límite”</em> o algo que no es un número real como <code>NaN</code> o un texto, no lo da por válido.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/isFinite" target="_blank" rel="noreferrer">
              Number.isFinite()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/isFinite" target="_blank" rel="noreferrer">
              isFinite() (función global)
            </a>
          </li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
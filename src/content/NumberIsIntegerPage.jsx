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
import "./NumberIsIntegerPage.css";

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
function IsIntFlowNode({ data }) {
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

function IsIntConceptNode({ data }) {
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

const nodeTypes = { isIntFlow: IsIntFlowNode, isIntConcept: IsIntConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "42", raw: "42", value: 42 },
  { label: "5.0", raw: "5.0", value: 5.0 },
  { label: "3.14", raw: "3.14", value: 3.14 },
  { label: '"10"', raw: '"10"', value: "10" },
  { label: "NaN", raw: "NaN", value: NaN },
  { label: "Infinity", raw: "Infinity", value: Infinity },
  { label: "true", raw: "true", value: true },
  { label: "null", raw: "null", value: null },
  { label: "[1]", raw: "[1]", value: [1] },
];

function parseInputToJS(raw) {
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
  if (s.startsWith("[") && s.endsWith("]")) {
    try {
      const parsed = JSON.parse(s);
      if (Array.isArray(parsed)) return { value: parsed, display: s };
    } catch {
      /* continúa como string */
    }
  }
  if (!Number.isNaN(Number(s)) && /^-?\d*(\.\d+)?(e[+-]?\d+)?$/i.test(s)) {
    return { value: Number(s), display: s };
  }
  return { value: s, display: `"${s}"` };
}

function evaluateIsInteger(val) {
  const isNumberType = typeof val === "number";
  const isFiniteNum = isNumberType && Number.isFinite(val);
  const noFraction = isFiniteNum && Math.floor(val) === val;
  const result = Number.isInteger(val);

  let reason = "";
  if (!isNumberType) {
    reason = `Falló el paso 1: typeof es "${typeof val}" (no es "number"). Number.isInteger() no hace coerción de tipos.`;
  } else if (!isFiniteNum) {
    reason = `Pasó el tipo "number", pero falló el paso 2: ${String(val)} no es un número finito.`;
  } else if (!noFraction) {
    reason = `Es un número finito, pero falló el paso 3: tiene parte decimal distinta de .0.`;
  } else {
    reason = "Cumple los 3 requisitos: es de tipo \"number\", es finito y no tiene parte decimal.";
  }

  return {
    typeStr: typeof val,
    isNumberType,
    isFiniteNum,
    noFraction,
    result,
    reason,
  };
}

function NumberIsIntegerSimulator() {
  const [rawInput, setRawInput] = useState("5.0");
  const { value, display } = parseInputToJS(rawInput);
  const state = evaluateIsInteger(value);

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
            Evaluando: <code>Number.isInteger({display})</code>
          </div>

          <div className="ni-eval-card">
            <div className="ni-value-display">
              <span className="ni-value-raw">{display}</span>
              <span className="ni-value-type">typeof valor === "{state.typeStr}"</span>
            </div>
            <div className={`state-value state-badge ${state.result ? "ni-true" : "ni-false"}`}>
              {state.result ? "✓ true" : "✗ false"}
            </div>
          </div>

          <div className="ni-checks-row">
            <div className={`ni-check-pill ${state.isNumberType ? "pass" : "fail"}`}>
              <span className="ni-check-label">1. ¿typeof === "number"?</span>
              <span className="ni-check-val">{state.isNumberType ? "✅ Sí" : "❌ No"}</span>
            </div>
            <div className={`ni-check-pill ${!state.isNumberType ? "skip" : state.isFiniteNum ? "pass" : "fail"}`}>
              <span className="ni-check-label">2. ¿Es finito (isFinite)?</span>
              <span className="ni-check-val">
                {!state.isNumberType ? "— omitido" : state.isFiniteNum ? "✅ Sí" : "❌ No"}
              </span>
            </div>
            <div className={`ni-check-pill ${!state.isFiniteNum ? "skip" : state.noFraction ? "pass" : "fail"}`}>
              <span className="ni-check-label">3. ¿Sin fracción (floor === x)?</span>
              <span className="ni-check-val">
                {!state.isFiniteNum ? "— omitido" : state.noFraction ? "✅ Sí" : "❌ No"}
              </span>
            </div>
          </div>

          <div className="ni-controls-bar">
            <label className="muted" htmlFor="ni-input"><code>value</code>:</label>
            <input
              id="ni-input"
              type="text"
              className="ni-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='Ej: 42, 5.0, "10", NaN, true...'
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${state.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado</div>
          <div className="pop-return-value">{String(state.result)}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>boolean</code> · Método estático de <code>Number</code> (sin coerción).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawInput("5.0")}>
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
            className={`state-value ${state.result ? "ni-true" : "ni-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.result)}
          </motion.span>
          <span className="state-desc">Siempre devuelve un booleano.</span>
        </div>
        <div className="state-card">
          <span className="state-label">typeof entrada</span>
          <span className="state-value" style={{ fontSize: 16 }}>{state.typeStr}</span>
          <span className="state-desc">No convierte strings ni booleanos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">1</span>
          <span className="state-desc">El valor a comprobar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coerción</span>
          <span className="state-value state-badge ni-false">NO</span>
          <span className="state-desc">Estrictamente estático en Number.</span>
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
  { tag: "paso 2 · descartar NaN e Infinity", line: "if (!Number.isFinite(value)) return false;" },
  { tag: "paso 3 · comprobar parte fraccionaria", line: "const isInt = Math.floor(value) === value;" },
  { tag: "paso 4 · retornar booleano", line: "return isInt; // true solo si cumple los 3 pasos" },
];

function NumberIsIntegerExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ni1", "ni2", "ni3", "ni4"];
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
      id: "ni1", type: "isIntFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO ESTRICTO", title: 'typeof x === "number"', desc: "Descarta strings, booleanos, null y objetos", color: "#38bdf8", state: stateOf("ni1") },
    },
    {
      id: "ni2", type: "isIntFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · FINITUD", title: "Number.isFinite(x)", desc: "Descarta NaN, Infinity y -Infinity", color: "#fbbf24", state: stateOf("ni2") },
    },
    {
      id: "ni3", type: "isIntFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SIN DECIMALES", title: "Math.floor(x) === x", desc: "Comprueba que la parte fraccionaria sea 0", color: "#4ade80", state: stateOf("ni3") },
    },
    {
      id: "ni4", type: "isIntFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return true / false", desc: "Devuelve un booleano sin mutar nada", color: "#c084fc", state: stateOf("ni4") },
    },
  ];

  const edges = [
    ["ni1", "ni2", "es number"],
    ["ni2", "ni3", "es finito"],
    ["ni3", "ni4", "resultado final"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.isInteger()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver los 3 filtros internos."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · sin coerción y con resultado booleano"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN (NO COERCIÓN)
   ══════════════════════════════════════════════ */
function NumberIsIntegerDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : 'Evaluar Number.isInteger("42")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 SIN COERCIÓN</span>
            <span className="mut-side-title">entrada de tipo string</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>"42" (string)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">isInteger()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔍 BOOLEANO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado</span>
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
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar Number.isInteger("42") para comprobar la no coerción.'}
        {phase === "running" && '⚙️ Comprobando typeof "42" === "number"…'}
        {phase === "done" && '✅ Devuelve false porque "42" es un string, aunque represente un número entero.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Number.isInteger(0));",
    question: "¿Qué devuelve `Number.isInteger(0)`?",
    hint: "El 0 es un número finito sin parte decimal.",
    options: [
      { text: "true", correct: true, feedback: "✅ 0 es de tipo number, es finito y no tiene parte fraccionaria." },
      { text: "false", correct: false, feedback: "❌ 0 sí es un número entero." },
      { text: "0", correct: false, feedback: "❌ Siempre devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es completamente válido." },
    ],
    explanation: "Tanto `0`, `-0` como los enteros positivos y negativos devuelven `true`.",
  },
  {
    code: "console.log(Number.isInteger(5.0));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isInteger(5.0)`?",
    hint: "En JavaScript todos los números son flotantes IEEE 754; 5.0 se almacena exactamente igual que 5.",
    options: [
      { text: "true", correct: true, feedback: "✅ 5.0 es exactamente igual a 5 en JS, no tiene parte fraccionaria." },
      { text: "false", correct: false, feedback: "❌ El punto decimal .0 no lo convierte en no entero." },
      { text: "undefined", correct: false, feedback: "❌ Siempre retorna true o false." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "En JavaScript `5.0 === 5`, por lo tanto `Number.isInteger(5.0)` es `true`.",
  },
  {
    code: 'console.log(Number.isInteger("5"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isInteger(\"5\")`?",
    hint: "Number.isInteger() nunca convierte strings a números.",
    options: [
      { text: "false", correct: true, feedback: '✅ "5" es de tipo "string", no "number" → false.' },
      { text: "true", correct: false, feedback: "❌ No realiza coerción de tipos." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; simplemente devuelve false." },
      { text: "5", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si el argumento no es de tipo `number`, `Number.isInteger()` siempre devuelve `false`.",
  },
  {
    code: "console.log(Number.isInteger(5.0000000000000001));",
    question: "⚠️ Caso trampa de precisión IEEE 754: ¿qué devuelve `Number.isInteger(5.0000000000000001)`?",
    hint: "Los números en JS tienen 53 bits de mantisa; un decimal tan pequeño se redondea a 5.",
    options: [
      { text: "true", correct: true, feedback: "✅ Por pérdida de precisión en float64, ese literal se evalúa como 5." },
      { text: "false", correct: false, feedback: "❌ Matemáticamente no es entero, pero en IEEE 754 se redondea exactamente a 5." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "Por límites de precisión en coma flotante (IEEE 754), `5.0000000000000001 === 5`.",
  },
  {
    code: "console.log(Number.isInteger(Infinity));",
    question: "¿Qué devuelve `Number.isInteger(Infinity)`?",
    hint: "Para ser entero debe ser un número finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ Infinity y -Infinity no son finitos, por lo que devuelven false." },
      { text: "true", correct: false, feedback: "❌ Aunque typeof Infinity === \"number\", no es finito." },
      { text: "Infinity", correct: false, feedback: "❌ Siempre devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isInteger()` requiere `Number.isFinite(val) === true`.",
  },
  {
    code: "console.log(Number.isInteger(NaN));",
    question: "¿Qué devuelve `Number.isInteger(NaN)`?",
    hint: "NaN es de tipo number, pero no es finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ NaN no es un número finito ni un entero → false." },
      { text: "true", correct: false, feedback: "❌ NaN nunca es un entero." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`NaN` falla la comprobación de finitud y devuelve `false`.",
  },
  {
    code: "console.log(Number.isInteger(true));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isInteger(true)`?",
    hint: "Aunque Number(true) es 1, aquí no hay coerción.",
    options: [
      { text: "false", correct: true, feedback: "✅ typeof true es \"boolean\", no \"number\" → false." },
      { text: "true", correct: false, feedback: "❌ No convierte booleanos a 1/0." },
      { text: "1", correct: false, feedback: "❌ Retorna un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Los booleanos (`true` / `false`) siempre devuelven `false`.",
  },
  {
    code: "console.log(Number.isInteger([1]));",
    question: "¿Qué devuelve `Number.isInteger([1])`?",
    hint: "Un array es un objeto, no un número primitivo.",
    options: [
      { text: "false", correct: true, feedback: "✅ Un array tiene typeof \"object\", por lo que devuelve false." },
      { text: "true", correct: false, feedback: "❌ No convierte [1] a 1." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
      { text: "undefined", correct: false, feedback: "❌ Retorna false." },
    ],
    explanation: "Solo valores primitivos de tipo `number` pueden devolver `true`.",
  },
  {
    code: "console.log(Number.isInteger(-100000));",
    question: "¿Qué devuelve `Number.isInteger(-100000)`?",
    hint: "Los enteros negativos también son enteros.",
    options: [
      { text: "true", correct: true, feedback: "✅ -100000 es finito y no tiene parte fraccionaria → true." },
      { text: "false", correct: false, feedback: "❌ El signo negativo no afecta ser entero." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "El método evalúa enteros tanto positivos como negativos y cero.",
  },
  {
    code: "console.log(Number.isInteger(5n));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isInteger(5n)` (un BigInt)?",
    hint: 'typeof 5n es "bigint", no "number".',
    options: [
      { text: "false", correct: true, feedback: '✅ typeof 5n es "bigint", no "number" → false.' },
      { text: "true", correct: false, feedback: "❌ BigInt no es de tipo number en JavaScript." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; simplemente devuelve false." },
      { text: "5", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Aunque `BigInt` representa enteros arbitrarios, `Number.isInteger()` solo acepta primitivos de tipo `number`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.isInteger(): sin coerción, finitud, IEEE 754 y BigInt." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: typeof number + finito + sin fracción = true." };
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

function NumberIsIntegerChallenge() {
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
  isInteger: {
    emoji: "🎯",
    title: "Number.isInteger()",
    desc: "es number, finito y sin decimales",
    color: "#4a9eff",
    code: 'Number.isInteger(5.0); // true\nNumber.isInteger("5"); // false',
    role: "Centro de esta página: verifica de forma estricta (sin coerción) si el valor es un número entero.",
    extremo: "VALIDACIÓN",
    accion: "COMPRUEBA ENTERO",
    retorno: "boolean",
    muta: "NO (método estático)",
    costo: "O(1)",
  },
  isSafeInteger: {
    emoji: "🛡️",
    title: "Number.isSafeInteger()",
    desc: "entero dentro del rango seguro IEEE 754",
    color: "#4ade80",
    code: "Number.isSafeInteger(2 ** 53);     // false\nNumber.isSafeInteger(2 ** 53 - 1); // true",
    role: "Versión más estricta: además de ser entero, verifica que esté entre -(2⁵³ - 1) y 2⁵³ - 1.",
    extremo: "SEGURIDAD",
    accion: "VALIDA RANGO SEGURO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isFinite: {
    emoji: "📏",
    title: "Number.isFinite()",
    desc: "es number y no es NaN ni ±Infinity",
    color: "#fbbf24",
    code: 'Number.isFinite(3.14);     // true\nNumber.isFinite(Infinity); // false',
    role: "Paso intermedio de isInteger(): comprueba finitud, permitiendo decimales como 3.14.",
    extremo: "FINITUD",
    accion: "DESCARTA INFINITOS",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isNaN: {
    emoji: "🚫",
    title: "Number.isNaN()",
    desc: "detecta específicamente el valor NaN",
    color: "#c084fc",
    code: 'Number.isNaN(NaN);   // true\nNumber.isNaN("abc"); // false',
    role: "Detector estricto de NaN (sin coerción). Si Number.isNaN(x) es true, Number.isInteger(x) siempre es false.",
    extremo: "DETECCIÓN NaN",
    accion: "FILTRA INVÁLIDOS",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function NumberIsIntegerConceptMap() {
  const [selected, setSelected] = useState("isInteger");

  const positions = {
    isInteger: { x: 330, y: 170 },
    isSafeInteger: { x: 40, y: 20 },
    isFinite: { x: 620, y: 20 },
    isNaN: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "isIntConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-safe", target: "isSafeInteger", sh: "l", th: "b", label: "más estricto (rango seguro)", color: "#4ade80", animated: true },
    { id: "e-fin", target: "isFinite", sh: "r", th: "b", label: "permite decimales", color: "#fbbf24" },
    { id: "e-nan", target: "isNaN", sh: "b", th: "t", label: "sin coerción de tipo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "isInteger",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "isInteger" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-isinteger") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-isinteger", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.isInteger() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberIsIntegerPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🎯</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.isInteger()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.isInteger()</code> es un método estático del objeto <code>Number</code> que determina si el valor pasado como argumento es un <strong>número entero</strong> (de tipo <code>number</code>, finito y sin parte fraccionaria). Devuelve un <code>boolean</code> (<code>true</code> o <code>false</code>) sin realizar coerción de tipos.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una comprobación estricta: a diferencia de funciones globales antiguas, nunca intenta convertir strings, booleanos u objetos a números. Si el valor no es un primitivo de tipo <code>number</code>, devuelve <code>false</code> de inmediato.
        </p>
        <CodeBlock code={'console.log(Number.isInteger(42));    // true\nconsole.log(Number.isInteger(5.0));   // true\nconsole.log(Number.isInteger(3.14));  // false\nconsole.log(Number.isInteger("42"));  // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Validar cantidades, índices, edades o IDs numéricos antes de operar con ellos.</li>
          <li>Evitar errores silenciosos causados por strings numéricos (<code>"10"</code>), <code>NaN</code> o <code>Infinity</code>.</li>
          <li>Asegurar contratos estrictos en funciones y validaciones de APIs.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Internamente evalúa tres condiciones en orden estricto: que <code>typeof value === "number"</code>, que el número sea finito (descarta <code>NaN</code> e <code>±Infinity</code>) y que su parte fraccionaria sea cero (<code>Math.floor(value) === value</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value</code></p>
            <p className="param-note">
              El valor a comprobar si es un número entero. Puede ser de cualquier tipo.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code></p>
            <p className="param-note">
              <code>true</code> si el valor es un número finito sin parte decimal; <code>false</code> en cualquier otro caso.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí cualquier valor (números, strings entre comillas, booleanos, <code>NaN</code>, <code>Infinity</code> o arrays) para ver cada validación interna.
        </p>
        <NumberIsIntegerSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberIsIntegerExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación sin coerción</h3>
        <NumberIsIntegerDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Enteros positivos, negativos, cero y .0</h4>
            <CodeBlock code={"Number.isInteger(0);      // true\nNumber.isInteger(-100);   // true\nNumber.isInteger(5.0);    // true"} />
          </div>
          <div className="example-item">
            <h4>2. Decimales y valores especiales</h4>
            <CodeBlock code={"Number.isInteger(0.1);       // false\nNumber.isInteger(NaN);       // false\nNumber.isInteger(Infinity);  // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar coerción de tipos</h4>
            <CodeBlock code={'Number.isInteger("10");  // false (es string)\nNumber.isInteger(true);  // false (es boolean)\nNumber.isInteger(5n);    // false (es bigint)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que 5.0 devuelve false</strong>
              En JavaScript no existe un tipo separado para enteros y flotantes: <code>5.0 === 5</code>, así que devuelve <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar strings desde un &lt;input&gt;</strong>
              Los valores de formularios HTML llegan como <code>string</code>. Si querés validarlos con <code>Number.isInteger()</code>, primero convertilos explícitamente con <code>Number(input)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundirlo con Number.isSafeInteger()</strong>
              Para valores enormes mayores a <code>2 ** 53 - 1</code>, <code>Number.isInteger()</code> puede seguir dando <code>true</code> aunque haya pérdida de precisión.
            </div>
          </div>
        </div>

        <NumberIsIntegerChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de índices y paginación:</strong> asegurar que <code>page</code> o <code>limit</code> sean números enteros válidos.</li>
          <li><Briefcase size={14} /> <strong>Carritos y stock:</strong> impedir cantidades fraccionarias o tipos incorrectos al actualizar inventario.</li>
          <li><Briefcase size={14} /> <strong>Guards de TypeScript / JavaScript:</strong> filtrar arrays mixtos con <code>items.filter(Number.isInteger)</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberIsIntegerConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.isInteger()</code> es como un <strong>inspector estricto en la entrada de un evento</strong>: solo deja pasar a quienes traen credencial real de <code>number</code>, no son infinitos y no traen decimales sueltos. Si alguien muestra un papel que dice <code>"42"</code> escrito a mano (un string), no lo acepta.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/isInteger" target="_blank" rel="noreferrer">
              Number.isInteger()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger" target="_blank" rel="noreferrer">
              Number.isSafeInteger()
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
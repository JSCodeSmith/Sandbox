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
import "./NumberIsNaNPage.css";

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
function IsNaNFlowNode({ data }) {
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

function IsNaNConceptNode({ data }) {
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

const nodeTypes = { isNaNFlow: IsNaNFlowNode, isNaNConcept: IsNaNConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "NaN", raw: "NaN" },
  { label: "0 / 0", raw: "0 / 0" },
  { label: '"abc"', raw: '"abc"' },
  { label: "undefined", raw: "undefined" },
  { label: "42", raw: "42" },
  { label: "Infinity", raw: "Infinity" },
  { label: "null", raw: "null" },
  { label: "true", raw: "true" },
];

function parseNaNInput(raw) {
  const s = raw.trim();
  if (s === "") return { value: "", display: '""' };
  if (s === "true") return { value: true, display: "true" };
  if (s === "false") return { value: false, display: "false" };
  if (s === "null") return { value: null, display: "null" };
  if (s === "undefined") return { value: undefined, display: "undefined" };
  if (s === "NaN" || s === "0 / 0" || s === "0/0") return { value: NaN, display: s === "NaN" ? "NaN" : "0 / 0" };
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

function evaluateNaN(val) {
  const isNumberType = typeof val === "number";
  const isActuallyNaN = isNumberType && Number.isNaN(val);
  const result = Number.isNaN(val);

  let reason = "";
  if (!isNumberType) {
    reason = `Falló en tipo: typeof es "${typeof val}" (no es "number"). Number.isNaN() no convierte tipos a número.`;
  } else if (!isActuallyNaN) {
    reason = `Es de tipo "number" (${String(val)}), pero no es NaN.`;
  } else {
    reason = "Es de tipo \"number\" y su valor es exactamente NaN.";
  }

  return {
    typeStr: typeof val,
    isNumberType,
    isActuallyNaN,
    result,
    reason,
  };
}

function NumberIsNaNSimulator() {
  const [rawInput, setRawInput] = useState("NaN");
  const { value, display } = parseNaNInput(rawInput);
  const state = evaluateNaN(value);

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
            Evaluando: <code>Number.isNaN({display})</code>
          </div>

          <div className="nn-eval-card">
            <div className="nn-value-display">
              <span className="nn-value-raw">{display}</span>
              <span className="nn-value-type">typeof valor === "{state.typeStr}"</span>
            </div>
            <div className={`state-value state-badge ${state.result ? "nn-true" : "nn-false"}`}>
              {state.result ? "🚫 true (es NaN)" : "✓ false (no es NaN)"}
            </div>
          </div>

          <div className="nn-checks-row">
            <div className={`nn-check-pill ${state.isNumberType ? "pass" : "fail"}`}>
              <span className="nn-check-label">1. typeof === "number"</span>
              <span className="nn-check-val">{state.isNumberType ? "✅ Sí" : "❌ No"}</span>
            </div>
            <div className={`nn-check-pill ${!state.isNumberType ? "skip" : state.isActuallyNaN ? "pass" : "fail"}`}>
              <span className="nn-check-label">2. El valor es NaN</span>
              <span className="nn-check-val">
                {!state.isNumberType ? "— omitido (false)" : state.isActuallyNaN ? "✅ Sí (NaN)" : "❌ No"}
              </span>
            </div>
          </div>

          <div className="nn-controls-bar">
            <label className="muted" htmlFor="nn-input"><code>value</code>:</label>
            <input
              id="nn-input"
              type="text"
              className="nn-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='Ej: NaN, "abc", undefined, 42, null...'
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${state.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado</div>
          <div className="pop-return-value">{String(state.result)}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>boolean</code> · A diferencia de <code>isNaN(x)</code> global, <code>"abc"</code> devuelve <code>false</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawInput("NaN")}>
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
            className={`state-value ${state.result ? "nn-true" : "nn-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.result)}
          </motion.span>
          <span className="state-desc">Solo true si es number y NaN.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coerción</span>
          <span className="state-value state-badge nn-false">NO</span>
          <span className="state-desc">No convierte "abc" ni undefined.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">1</span>
          <span className="state-desc">El valor a comprobar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">NaN === NaN</span>
          <span className="state-value" style={{ fontSize: 15 }}>false</span>
          <span className="state-desc">Por eso se usa Number.isNaN().</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (3 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar tipo primitivo", line: 'if (typeof value !== "number") return false;' },
  { tag: "paso 2 · comprobar si es NaN", line: "const esNaN = value !== value; // verdadero solo para NaN" },
  { tag: "paso 3 · retornar booleano", line: "return esNaN; // true únicamente si es number y NaN" },
];

function NumberIsNaNExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["n1", "n2", "n3"];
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
      id: "n1", type: "isNaNFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO ESTRICTO", title: 'typeof x === "number"', desc: "Sin coerción: rechaza strings, undefined, null y objetos", color: "#38bdf8", state: stateOf("n1") },
    },
    {
      id: "n2", type: "isNaNFlow", position: { x: 220, y: 145 },
      data: { tag: "2 · IDENTIDAD NaN", title: "Comprobar valor NaN", desc: "Verifica si el número es exactamente NaN", color: "#c084fc", state: stateOf("n2") },
    },
    {
      id: "n3", type: "isNaNFlow", position: { x: 220, y: 290 },
      data: { tag: "3 · RETORNO", title: "return true / false", desc: "Devuelve true solo para NaN real", color: "#4ade80", state: stateOf("n3") },
    },
  ];

  const edges = [
    ["n1", "n2", "es number"],
    ["n2", "n3", "resultado"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#c084fc" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
        <div className="diagram-wrap interactive-diagram" style={{ height: 520 }}>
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.isNaN()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo detecta NaN sin coerción."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · solo devuelve true si es number y NaN"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA COMPARATIVO (NO COERCIÓN vs GLOBAL)
   ══════════════════════════════════════════════ */
function NumberIsNaNDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : 'Evaluar Number.isNaN("hola")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔤 TEXTO NO NUMÉRICO</span>
            <span className="mut-side-title">entrada de tipo string</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>"hola" (string)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">isNaN()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🚫 BOOLEANO" : "⏳ ESPERANDO"}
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
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar Number.isNaN("hola") para comparar con isNaN("hola") global.'}
        {phase === "running" && '⚙️ Comprobando si typeof "hola" === "number"…'}
        {phase === "done" && '✅ Number.isNaN("hola") devuelve false porque "hola" no es NaN ni de tipo number (mientras isNaN("hola") global devolvería true tras intentar convertirlo a número).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Number.isNaN(NaN));",
    question: "¿Qué devuelve `Number.isNaN(NaN)`?",
    hint: "NaN es de tipo number y su valor es NaN.",
    options: [
      { text: "true", correct: true, feedback: "✅ NaN es de tipo number y es NaN → true." },
      { text: "false", correct: false, feedback: "❌ Number.isNaN(NaN) siempre es true." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`Number.isNaN(NaN)` devuelve `true`.",
  },
  {
    code: 'console.log(Number.isNaN("NaN"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isNaN(\"NaN\")`?",
    hint: '"NaN" es un string, no el valor numérico NaN, y Number.isNaN() no hace coerción.',
    options: [
      { text: "false", correct: true, feedback: '✅ "NaN" es de tipo "string", no "number" → false.' },
      { text: "true", correct: false, feedback: "❌ Ese sería el resultado de isNaN('NaN') global con coerción." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve el booleano false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isNaN()` no convierte strings a número; `\"NaN\"` devuelve `false`.",
  },
  {
    code: 'console.log(Number.isNaN("abc"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isNaN(\"abc\")`?",
    hint: "Aunque Number('abc') sea NaN, Number.isNaN() no convierte el argumento previamente.",
    options: [
      { text: "false", correct: true, feedback: '✅ "abc" no es de tipo number → false.' },
      { text: "true", correct: false, feedback: "❌ La función global isNaN('abc') daría true, pero Number.isNaN('abc') da false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isNaN(\"abc\")` retorna `false` porque `typeof \"abc\" !== \"number\"`.",
  },
  {
    code: "console.log(Number.isNaN(0 / 0));",
    question: "¿Qué devuelve `Number.isNaN(0 / 0)`?",
    hint: "0 / 0 en JavaScript produce el valor NaN.",
    options: [
      { text: "true", correct: true, feedback: "✅ 0 / 0 evalúa a NaN (de tipo number) → true." },
      { text: "false", correct: false, feedback: "❌ 0 / 0 produce NaN, por lo que Number.isNaN(0 / 0) es true." },
      { text: "0", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "Infinity", correct: false, feedback: "❌ 0 / 0 produce NaN, no Infinity." },
    ],
    explanation: "Cualquier operación que resulte en `NaN` (como `0 / 0`) devuelve `true` en `Number.isNaN()`.",
  },
  {
    code: "console.log(Number.isNaN(undefined));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isNaN(undefined)`?",
    hint: "undefined no es de tipo number.",
    options: [
      { text: "false", correct: true, feedback: '✅ typeof undefined es "undefined", no "number" → false.' },
      { text: "true", correct: false, feedback: "❌ isNaN(undefined) global da true, pero Number.isNaN(undefined) da false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isNaN(undefined)` devuelve `false`.",
  },
  {
    code: "console.log(Number.isNaN(123));",
    question: "¿Qué devuelve `Number.isNaN(123)`?",
    hint: "123 es un número válido, no NaN.",
    options: [
      { text: "false", correct: true, feedback: "✅ 123 es un número normal, no NaN → false." },
      { text: "true", correct: false, feedback: "❌ 123 no es NaN." },
      { text: "123", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "Los números reales o infinitos no son `NaN` y devuelven `false`.",
  },
  {
    code: "console.log(Number.isNaN(Infinity));",
    question: "¿Qué devuelve `Number.isNaN(Infinity)`?",
    hint: "Infinity es un valor infinito, no NaN.",
    options: [
      { text: "false", correct: true, feedback: "✅ Infinity no es NaN → false." },
      { text: "true", correct: false, feedback: "❌ Infinity es infinito, no NaN." },
      { text: "Infinity", correct: false, feedback: "❌ Devuelve el booleano false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Infinity` y `-Infinity` no son `NaN`, por lo que devuelven `false`.",
  },
  {
    code: "console.log(Number.isNaN({}));",
    question: "¿Qué devuelve `Number.isNaN({})`?",
    hint: "Un objeto vacío no es de tipo number ni es NaN.",
    options: [
      { text: "false", correct: true, feedback: "✅ {} tiene typeof 'object', no 'number' → false." },
      { text: "true", correct: false, feedback: "❌ isNaN({}) global daría true, pero Number.isNaN({}) da false." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.isNaN({})` devuelve `false` sin coerción.",
  },
  {
    code: "console.log(Number.isNaN(Number('42')));",
    question: "¿Qué devuelve `Number.isNaN(Number('42'))`?",
    hint: "Number('42') convierte '42' al número 42 antes de pasarlo a Number.isNaN().",
    options: [
      { text: "false", correct: true, feedback: "✅ Number('42') es 42, que no es NaN → false." },
      { text: "true", correct: false, feedback: "❌ '42' se convierte en el número 42, no en NaN." },
      { text: "42", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "Si convertís explícitamente con `Number(x)`, `Number.isNaN()` evalúa el número resultante (`42` → `false`).",
  },
  {
    code: "console.log(Number.isNaN(Number('no-numero')));",
    question: "¿Qué devuelve `Number.isNaN(Number('no-numero'))`?",
    hint: "Number('no-numero') devuelve NaN, y luego Number.isNaN(NaN) devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ Number('no-numero') es NaN, y Number.isNaN(NaN) retorna true." },
      { text: "false", correct: false, feedback: "❌ La conversión produce NaN, por lo que retorna true." },
      { text: "NaN", correct: false, feedback: "❌ Number.isNaN() devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Combinar `Number(entrada)` con `Number.isNaN(...)` es la forma segura de saber si una conversión numérica falló.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.isNaN(): detección exacta de NaN sin coerción y diferencia con isNaN() global." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Number.isNaN() solo devuelve true cuando el valor es number y es NaN." };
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

function NumberIsNaNChallenge() {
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
  isNaN: {
    emoji: "🚫",
    title: "Number.isNaN()",
    desc: "detecta NaN estrictamente sin coerción",
    color: "#c084fc",
    code: 'Number.isNaN(NaN);   // true\nNumber.isNaN("abc"); // false',
    role: "Centro de esta página: devuelve true únicamente si el argumento es de tipo number y su valor es NaN.",
    extremo: "DETECCIÓN ESTRICTA",
    accion: "IDENTIFICA NaN",
    retorno: "boolean",
    muta: "NO (método estático)",
    costo: "O(1)",
  },
  globalIsNaN: {
    emoji: "🌐",
    title: "isNaN() global",
    desc: "convierte el valor a número antes de comprobar",
    color: "#fbbf24",
    code: 'isNaN("abc");        // true (coerción)\nNumber.isNaN("abc"); // false (sin coerción)',
    role: "Función global: convierte el argumento con Number(x) y devuelve true si el resultado es NaN.",
    extremo: "GLOBAL CON COERCIÓN",
    accion: "CONVIERTE A NUMBER",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isFinite: {
    emoji: "📏",
    title: "Number.isFinite()",
    desc: "es number y no es NaN ni ±Infinity",
    color: "#38bdf8",
    code: "Number.isNaN(NaN);    // true\nNumber.isFinite(NaN); // false",
    role: "Comprobación de finitud: si Number.isNaN(x) es true, Number.isFinite(x) es false.",
    extremo: "FINITUD",
    accion: "DESCARTA NaN E ∞",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isInteger: {
    emoji: "🎯",
    title: "Number.isInteger()",
    desc: "es number, finito y sin parte decimal",
    color: "#4ade80",
    code: "Number.isNaN(NaN);     // true\nNumber.isInteger(NaN); // false",
    role: "Comprobación de entero: NaN nunca es entero, por lo que Number.isInteger(NaN) siempre es false.",
    extremo: "ENTERO",
    accion: "VALIDA ENTERO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function NumberIsNaNConceptMap() {
  const [selected, setSelected] = useState("isNaN");

  const positions = {
    isNaN: { x: 330, y: 170 },
    globalIsNaN: { x: 40, y: 20 },
    isFinite: { x: 620, y: 20 },
    isInteger: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "isNaNConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-glob", target: "globalIsNaN", sh: "l", th: "b", label: "sin coerción vs con coerción", color: "#fbbf24", animated: true },
    { id: "e-fin", target: "isFinite", sh: "r", th: "b", label: "NaN no es finito", color: "#38bdf8" },
    { id: "e-int", target: "isInteger", sh: "b", th: "t", label: "NaN no es entero", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "isNaN",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "isNaN" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-isnan") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-isnan", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.isNaN() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberIsNaNPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🚫</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.isNaN()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.isNaN()</code> es un método estático de <code>Number</code> que determina si el valor pasado es <code>NaN</code> y de tipo <code>number</code>. Devuelve un <code>boolean</code> (<code>true</code> o <code>false</code>) sin convertir el argumento a otro tipo.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          En JavaScript, <code>NaN</code> no es igual a sí mismo (<code>NaN === NaN</code> es <code>false</code>) y la función global <code>isNaN()</code> convierte valores a número antes de evaluar (haciendo que strings como <code>"abc"</code> o <code>undefined</code> devuelvan <code>true</code>). <code>Number.isNaN()</code> evita esa coerción y devuelve <code>true</code> solo cuando el valor es realmente <code>NaN</code>.
        </p>
        <CodeBlock code={'console.log(Number.isNaN(NaN));       // true\nconsole.log(Number.isNaN(0 / 0));     // true\nconsole.log(Number.isNaN("abc"));     // false\nconsole.log(Number.isNaN(undefined)); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Detectar de forma fiable cuándo una operación matemática produjo <code>NaN</code>.</li>
          <li>Evitar falsos positivos con cadenas de texto, objetos o <code>undefined</code> al validar datos.</li>
          <li>Comprobar si una conversión numérica explícita (<code>Number(valor)</code>) falló.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Comprueba primero si <code>typeof value === "number"</code>; si no lo es, devuelve <code>false</code> inmediatamente. Si es de tipo <code>number</code>, verifica si su valor es <code>NaN</code> (devolviendo <code>true</code>) o cualquier otro número (devolviendo <code>false</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value</code></p>
            <p className="param-note">
              El valor a comprobar si es <code>NaN</code>. No se realiza coerción a número.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code></p>
            <p className="param-note">
              <code>true</code> si <code>value</code> es de tipo <code>number</code> y es <code>NaN</code>; en caso contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí <code>NaN</code>, <code>0 / 0</code>, <code>"abc"</code>, <code>undefined</code> o números para ver cómo responde <code>Number.isNaN()</code>.
        </p>
        <NumberIsNaNSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberIsNaNExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no coerción</h3>
        <NumberIsNaNDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Detectar NaN directo o por operación inválida</h4>
            <CodeBlock code={'Number.isNaN(NaN);           // true\nNumber.isNaN(0 / 0);         // true\nNumber.isNaN(parseInt("x")); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Diferencia frente a isNaN() global</h4>
            <CodeBlock code={'isNaN("texto");        // true  (convierte "texto" a NaN)\nNumber.isNaN("texto"); // false (no convierte strings)'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: usar === NaN en lugar de Number.isNaN()</h4>
            <CodeBlock code={"const x = 0 / 0;\nx === NaN;           // false (NaN nunca es === a nada)\nNumber.isNaN(x);     // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar true con strings o undefined</strong>
              <code>Number.isNaN("abc")</code> y <code>Number.isNaN(undefined)</code> devuelven <code>false</code> porque no son de tipo <code>number</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar detectar NaN con ===</strong>
              La expresión <code>valor === NaN</code> siempre es <code>false</code>; usá siempre <code>Number.isNaN(valor)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar convertir entradas de texto antes de validar</strong>
              Si querés saber si un input de texto no es un número válido, convertilo con <code>Number(input)</code> y luego aplicá <code>Number.isNaN()</code>.
            </div>
          </div>
        </div>

        <NumberIsNaNChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de cálculos numéricos:</strong> detectar si una fórmula o conversión produjo <code>NaN</code> antes de guardar o mostrar resultados.</li>
          <li><Briefcase size={14} /> <strong>Formularios y parsers:</strong> verificar con <code>Number.isNaN(Number(val))</code> si un campo numérico no pudo convertirse.</li>
          <li><Briefcase size={14} /> <strong>Limpieza de arreglos numéricos:</strong> filtrar valores <code>NaN</code> sin confundirlos con strings válidos.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberIsNaNConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.isNaN()</code> es como un <strong>detector específico de “error de cálculo numérico”</strong>: si le mostrás la palabra <em>“manzana”</em> (un string), no dice que sea un error de cálculo porque ni siquiera es un número; solo avisa cuando el resultado numérico mismo es <code>NaN</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/isNaN" target="_blank" rel="noreferrer">
              Number.isNaN()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/isNaN" target="_blank" rel="noreferrer">
              isNaN() (función global)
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
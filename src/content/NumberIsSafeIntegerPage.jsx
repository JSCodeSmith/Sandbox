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
import "./NumberIsSafeIntegerPage.css";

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
function SafeIntFlowNode({ data }) {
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

function SafeIntConceptNode({ data }) {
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

const nodeTypes = { safeIntFlow: SafeIntFlowNode, safeIntConcept: SafeIntConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "9007199254740991", raw: "9007199254740991" },
  { label: "9007199254740992", raw: "9007199254740992" },
  { label: "-9007199254740991", raw: "-9007199254740991" },
  { label: "10.0", raw: "10.0" },
  { label: "10.5", raw: "10.5" },
  { label: '"100"', raw: '"100"' },
  { label: "NaN", raw: "NaN" },
  { label: "Infinity", raw: "Infinity" },
  { label: "10n", raw: "10n" },
];

function parseSafeInput(raw) {
  const s = raw.trim();
  if (s === "") return { value: "", display: '""' };
  if (s === "true") return { value: true, display: "true" };
  if (s === "false") return { value: false, display: "false" };
  if (s === "null") return { value: null, display: "null" };
  if (s === "undefined") return { value: undefined, display: "undefined" };
  if (s === "NaN") return { value: NaN, display: "NaN" };
  if (s === "Infinity") return { value: Infinity, display: "Infinity" };
  if (s === "-Infinity") return { value: -Infinity, display: "-Infinity" };
  if (/^-?\d+n$/i.test(s)) {
    return { value: BigInt(s.slice(0, -1)), display: s };
  }
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return { value: inner, display: `"${inner}"` };
  }
  if (!Number.isNaN(Number(s)) && /^-?\d*(\.\d+)?(e[+-]?\d+)?$/i.test(s)) {
    return { value: Number(s), display: s };
  }
  return { value: s, display: `"${s}"` };
}

function evaluateSafeInteger(val) {
  const isNumberType = typeof val === "number";
  const isIntegerNum = isNumberType && Number.isInteger(val);
  const inSafeRange =
    isIntegerNum &&
    val >= Number.MIN_SAFE_INTEGER &&
    val <= Number.MAX_SAFE_INTEGER;
  const result = Number.isSafeInteger(val);

  let reason = "";
  if (!isNumberType) {
    reason = `Falló en tipo: typeof es "${typeof val}" (no es "number"). No se aplica coerción de tipos.`;
  } else if (!isIntegerNum) {
    reason = `Es de tipo "number", pero no es un número entero finito sin decimales.`;
  } else if (!inSafeRange) {
    reason = `Es entero (Number.isInteger === true), pero excede el rango seguro [-9007199254740991, 9007199254740991].`;
  } else {
    reason = "Es número, entero finito y está dentro del rango seguro IEEE 754 (2^53 - 1).";
  }

  return {
    typeStr: typeof val,
    isNumberType,
    isIntegerNum,
    inSafeRange,
    result,
    reason,
  };
}

function NumberIsSafeIntegerSimulator() {
  const [rawInput, setRawInput] = useState("9007199254740991");
  const { value, display } = parseSafeInput(rawInput);
  const state = evaluateSafeInteger(value);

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
            Evaluando: <code>Number.isSafeInteger({display})</code>
          </div>

          <div className="nsi-eval-card">
            <div className="nsi-value-display">
              <span className="nsi-value-raw">{display}</span>
              <span className="nsi-value-type">typeof valor === "{state.typeStr}"</span>
            </div>
            <div className={`state-value state-badge ${state.result ? "nsi-true" : "nsi-false"}`}>
              {state.result ? "🛡️ true (seguro)" : "⚠️ false (no seguro)"}
            </div>
          </div>

          <div className="nsi-checks-row">
            <div className={`nsi-check-pill ${state.isNumberType ? "pass" : "fail"}`}>
              <span className="nsi-check-label">1. typeof === "number"</span>
              <span className="nsi-check-val">{state.isNumberType ? "✅ Sí" : "❌ No"}</span>
            </div>
            <div className={`nsi-check-pill ${!state.isNumberType ? "skip" : state.isIntegerNum ? "pass" : "fail"}`}>
              <span className="nsi-check-label">2. Es entero finito</span>
              <span className="nsi-check-val">
                {!state.isNumberType ? "— omitido" : state.isIntegerNum ? "✅ Sí" : "❌ No"}
              </span>
            </div>
            <div className={`nsi-check-pill ${!state.isIntegerNum ? "skip" : state.inSafeRange ? "pass" : "fail"}`}>
              <span className="nsi-check-label">3. En rango ±(2⁵³ - 1)</span>
              <span className="nsi-check-val">
                {!state.isIntegerNum ? "— omitido" : state.inSafeRange ? "✅ Sí" : "❌ Fuera"}
              </span>
            </div>
          </div>

          <div className="nsi-controls-bar">
            <label className="muted" htmlFor="nsi-input"><code>value</code>:</label>
            <input
              id="nsi-input"
              type="text"
              className="nsi-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder="Ej: 9007199254740991, 9007199254740992..."
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${state.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado</div>
          <div className="pop-return-value">{String(state.result)}</div>
          <div className="pop-return-type">
            Rango seguro: <code>Number.MIN_SAFE_INTEGER</code> (-9007199254740991) a <code>Number.MAX_SAFE_INTEGER</code> (9007199254740991).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawInput("9007199254740991")}>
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
            className={`state-value ${state.result ? "nsi-true" : "nsi-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.result)}
          </motion.span>
          <span className="state-desc">Indica representación exacta sin pérdida.</span>
        </div>
        <div className="state-card">
          <span className="state-label">max seguro</span>
          <span className="state-value" style={{ fontSize: 13 }}>2^53 - 1</span>
          <span className="state-desc">9,007,199,254,740,991.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coerción</span>
          <span className="state-value state-badge nsi-false">NO</span>
          <span className="state-desc">No convierte otros tipos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">alternativa &gt; límite</span>
          <span className="state-value" style={{ fontSize: 15 }}>BigInt</span>
          <span className="state-desc">Para enteros mayores sin perder precisión.</span>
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
  { tag: "paso 2 · verificar entero finito", line: "if (!Number.isInteger(value)) return false;" },
  { tag: "paso 3 · validar frontera IEEE 754", line: "const safe = Math.abs(value) <= Number.MAX_SAFE_INTEGER;" },
  { tag: "paso 4 · retornar booleano", line: "return safe; // true solo dentro del rango seguro" },
];

function NumberIsSafeIntegerExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["si1", "si2", "si3", "si4"];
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
      id: "si1", type: "safeIntFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO ESTRICTO", title: 'typeof x === "number"', desc: "Rechaza strings, booleanos, BigInt y objetos", color: "#38bdf8", state: stateOf("si1") },
    },
    {
      id: "si2", type: "safeIntFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ENTERO FINITO", title: "Number.isInteger(x)", desc: "Rechaza decimales, NaN, Infinity y -Infinity", color: "#fbbf24", state: stateOf("si2") },
    },
    {
      id: "si3", type: "safeIntFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RANGO SEGURO", title: "|x| <= 9007199254740991", desc: "Comprueba que no supere 2^53 - 1 en magnitud", color: "#4ade80", state: stateOf("si3") },
    },
    {
      id: "si4", type: "safeIntFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return true / false", desc: "Devuelve un booleano sin mutar nada", color: "#c084fc", state: stateOf("si4") },
    },
  ];

  const edges = [
    ["si1", "si2", "es number"],
    ["si2", "si3", "es entero"],
    ["si3", "si4", "evaluación final"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#c084fc" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.isSafeInteger()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se valida la seguridad del entero."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · garantiza representación exacta en float64"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE FRONTERA DE SEGURIDAD (2^53 - 1)
   ══════════════════════════════════════════════ */
function NumberIsSafeIntegerDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Comprobando…" : "Evaluar Number.isSafeInteger(9007199254740992)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔢 ENTERO JUSTO SOBRE EL LÍMITE</span>
            <span className="mut-side-title">2^53 (MAX_SAFE_INTEGER + 1)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 14 }}>9007199254740992</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">isSafeInteger()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🛡️ RESULTADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">seguridad en float64</span>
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
        {phase === "idle" && "⏸️ Presioná ▶ Evaluar Number.isSafeInteger(9007199254740992) para ver qué ocurre al superar el máximo seguro."}
        {phase === "running" && "⚙️ Comparando contra Number.MAX_SAFE_INTEGER (9007199254740991)…"}
        {phase === "done" && "✅ Devuelve false: 9007199254740992 está fuera del rango seguro de enteros en Number."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Number.isSafeInteger(9007199254740991));",
    question: "¿Qué devuelve `Number.isSafeInteger(9007199254740991)` (`Number.MAX_SAFE_INTEGER`)?",
    hint: "9007199254740991 es 2^53 - 1, el mayor entero seguro en JavaScript.",
    options: [
      { text: "true", correct: true, feedback: "✅ 9007199254740991 es exactamente Number.MAX_SAFE_INTEGER → true." },
      { text: "false", correct: false, feedback: "❌ Ese valor aún está dentro del rango seguro." },
      { text: "Infinity", correct: false, feedback: "❌ Siempre devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`Number.MAX_SAFE_INTEGER` vale `2 ** 53 - 1` (9007199254740991) y devuelve `true`.",
  },
  {
    code: "console.log(Number.isSafeInteger(9007199254740992));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isSafeInteger(9007199254740992)` (`Number.MAX_SAFE_INTEGER + 1`)?",
    hint: "Supera el límite máximo de enteros seguros en punto flotante de 64 bits.",
    options: [
      { text: "false", correct: true, feedback: "✅ Excede Number.MAX_SAFE_INTEGER por 1 → false." },
      { text: "true", correct: false, feedback: "❌ A partir de 2^53 ya no es un entero seguro." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Cualquier entero fuera de `[-9007199254740991, 9007199254740991]` devuelve `false`.",
  },
  {
    code: "console.log(Number.isInteger(9007199254740992) && Number.isSafeInteger(9007199254740992));",
    question: "⚠️ Caso trampa: ¿qué imprime esta expresión combinada?",
    hint: "Number.isInteger() solo mira si es entero finito; Number.isSafeInteger() exige además estar en el rango seguro.",
    options: [
      { text: "false", correct: true, feedback: "✅ isInteger es true, pero isSafeInteger es false → true && false === false." },
      { text: "true", correct: false, feedback: "❌ isSafeInteger() devuelve false para ese valor." },
      { text: "undefined", correct: false, feedback: "❌ Ambos métodos devuelven booleanos." },
      { text: "TypeError", correct: false, feedback: "❌ Es una expresión lógica válida." },
    ],
    explanation: "Un número puede ser `Number.isInteger(x) === true` sin ser `Number.isSafeInteger(x)`.",
  },
  {
    code: "console.log(Number.isSafeInteger(-9007199254740991));",
    question: "¿Qué devuelve `Number.isSafeInteger(-9007199254740991)` (`Number.MIN_SAFE_INTEGER`)?",
    hint: "Es el límite inferior seguro: -(2^53 - 1).",
    options: [
      { text: "true", correct: true, feedback: "✅ Coincide con Number.MIN_SAFE_INTEGER → true." },
      { text: "false", correct: false, feedback: "❌ -9007199254740991 sí está dentro del rango seguro." },
      { text: "-9007199254740991", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`Number.MIN_SAFE_INTEGER` es `-9007199254740991` y devuelve `true`.",
  },
  {
    code: "console.log(Number.isSafeInteger(3.0));",
    question: "¿Qué devuelve `Number.isSafeInteger(3.0)`?",
    hint: "3.0 es el entero 3 y está bien dentro del rango seguro.",
    options: [
      { text: "true", correct: true, feedback: "✅ 3.0 equivale al entero seguro 3 → true." },
      { text: "false", correct: false, feedback: "❌ No tiene parte fraccionaria y está dentro del rango." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "Al no tener fracción y estar en rango, `Number.isSafeInteger(3.0)` devuelve `true`.",
  },
  {
    code: "console.log(Number.isSafeInteger(3.5));",
    question: "¿Qué devuelve `Number.isSafeInteger(3.5)`?",
    hint: "Tiene parte decimal (.5), por lo que no es entero.",
    options: [
      { text: "false", correct: true, feedback: "✅ 3.5 tiene decimales y no es un entero → false." },
      { text: "true", correct: false, feedback: "❌ Los números con parte fraccionaria devuelven false." },
      { text: "3", correct: false, feedback: "❌ No redondea; devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "Todo número con parte decimal distinta de cero devuelve `false`.",
  },
  {
    code: 'console.log(Number.isSafeInteger("42"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isSafeInteger(\"42\")`?",
    hint: "No convierte strings a number.",
    options: [
      { text: "false", correct: true, feedback: '✅ "42" es string, no number → false.' },
      { text: "true", correct: false, feedback: "❌ No realiza coerción de tipos." },
      { text: "42", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Si `typeof value !== \"number\"`, siempre retorna `false`.",
  },
  {
    code: "console.log(Number.isSafeInteger(42n));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.isSafeInteger(42n)`?",
    hint: '42n es de tipo "bigint", no "number".',
    options: [
      { text: "false", correct: true, feedback: '✅ typeof 42n es "bigint", no "number" → false.' },
      { text: "true", correct: false, feedback: "❌ BigInt no es de tipo number." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "42", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`BigInt` es un tipo primitivo distinto de `number`, por lo que `Number.isSafeInteger(42n)` es `false`.",
  },
  {
    code: "console.log(Number.isSafeInteger(Infinity));",
    question: "¿Qué devuelve `Number.isSafeInteger(Infinity)`?",
    hint: "Infinity no es un entero seguro ni finito.",
    options: [
      { text: "false", correct: true, feedback: "✅ Infinity no es un entero seguro → false." },
      { text: "true", correct: false, feedback: "❌ Infinity devuelve false." },
      { text: "Infinity", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Infinity`, `-Infinity` y `NaN` siempre devuelven `false`.",
  },
  {
    code: "console.log(Number.isSafeInteger(-0));",
    question: "¿Qué devuelve `Number.isSafeInteger(-0)`?",
    hint: "-0 es un número entero dentro del rango seguro.",
    options: [
      { text: "true", correct: true, feedback: "✅ -0 está dentro del rango seguro y es un entero → true." },
      { text: "false", correct: false, feedback: "❌ -0 es un entero seguro válido." },
      { text: "-0", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`-0` es un entero seguro en JavaScript y devuelve `true`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.isSafeInteger(): rango ±(2^53 - 1), diferencia con isInteger() y sin coerción." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los límites en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: entero + finito + dentro de [-9007199254740991, 9007199254740991]." };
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

function NumberIsSafeIntegerChallenge() {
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
  isSafeInteger: {
    emoji: "🛡️",
    title: "Number.isSafeInteger()",
    desc: "entero dentro del rango seguro IEEE 754",
    color: "#4ade80",
    code: "Number.isSafeInteger(9007199254740991); // true\nNumber.isSafeInteger(9007199254740992); // false",
    role: "Centro de esta página: verifica que el valor sea un número entero finito y esté entre -(2^53 - 1) y 2^53 - 1.",
    extremo: "SEGURIDAD NUMÉRICA",
    accion: "VALIDA RANGO SEGURO",
    retorno: "boolean",
    muta: "NO (método estático)",
    costo: "O(1)",
  },
  isInteger: {
    emoji: "🎯",
    title: "Number.isInteger()",
    desc: "es number, finito y sin decimales",
    color: "#4a9eff",
    code: "Number.isInteger(9007199254740992); // true",
    role: "No comprueba el límite de precisión seguro: devuelve true para enteros mayores a 2^53 - 1.",
    extremo: "ENTERO GENERAL",
    accion: "COMPRUEBA ENTERO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  maxSafe: {
    emoji: "🔝",
    title: "Number.MAX_SAFE_INTEGER",
    desc: "constante 9007199254740991 (2^53 - 1)",
    color: "#fbbf24",
    code: "console.log(Number.MAX_SAFE_INTEGER); // 9007199254740991",
    role: "Cota superior del rango seguro de enteros representables exactamente como Number en JavaScript.",
    extremo: "LÍMITE SUPERIOR",
    accion: "DEFINE COTA MÁXIMA",
    retorno: "number",
    muta: "NO (constante)",
    costo: "O(1)",
  },
  bigInt: {
    emoji: "🧱",
    title: "BigInt",
    desc: "enteros de precisión arbitraria",
    color: "#c084fc",
    code: "const idGrande = 9007199254740993n;",
    role: "Tipo primitivo para manejar enteros mayores que MAX_SAFE_INTEGER sin perder precisión.",
    extremo: "ALTA PRECISIÓN",
    accion: "REPRESENTA ENTEROS GRANDES",
    retorno: "bigint",
    muta: "NO",
    costo: "O(n dígitos)",
  },
};

function NumberIsSafeIntegerConceptMap() {
  const [selected, setSelected] = useState("isSafeInteger");

  const positions = {
    isSafeInteger: { x: 330, y: 170 },
    isInteger: { x: 40, y: 20 },
    maxSafe: { x: 620, y: 20 },
    bigInt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "safeIntConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-int", target: "isInteger", sh: "l", th: "b", label: "agrega límite de seguridad", color: "#4a9eff", animated: true },
    { id: "e-max", target: "maxSafe", sh: "r", th: "b", label: "comprueba hasta este límite", color: "#fbbf24" },
    { id: "e-big", target: "bigInt", sh: "b", th: "t", label: "alternativa si supera el rango", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "isSafeInteger",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "isSafeInteger" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-issafeinteger") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-issafeinteger", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.isSafeInteger() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberIsSafeIntegerPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🛡️</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.isSafeInteger()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.isSafeInteger()</code> es un método estático de <code>Number</code> que determina si el valor pasado es un <strong>entero seguro</strong>: un número de tipo <code>number</code>, entero, finito y comprendido dentro del rango <code>[Number.MIN_SAFE_INTEGER, Number.MAX_SAFE_INTEGER]</code> (de <code>-(2^53 - 1)</code> a <code>2^53 - 1</code>), sin coerción de tipos.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una validación de integridad numérica en punto flotante de 64 bits (IEEE 754). Fuera del rango seguro, dos enteros distintos pueden redondearse al mismo valor en <code>Number</code>, perdiendo exactitud en sumas, comparaciones o serialización.
        </p>
        <CodeBlock code={"console.log(Number.isSafeInteger(9007199254740991)); // true\nconsole.log(Number.isSafeInteger(9007199254740992)); // false\nconsole.log(Number.isSafeInteger(12.5));           // false"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar que identificadores numéricos, contadores o montos enteros no hayan perdido precisión en <code>Number</code>.</li>
          <li>Decidir cuándo es seguro operar con <code>Number</code> y cuándo conviene usar <code>BigInt</code> o strings.</li>
          <li>Evitar errores sutiles en cálculos o comparaciones con enteros grandes.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Verifica primero que el valor sea de tipo <code>number</code> y un entero finito (como <code>Number.isInteger()</code>), y además comprueba que su magnitud no supere <code>Number.MAX_SAFE_INTEGER</code> (<code>9007199254740991</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value</code></p>
            <p className="param-note">
              El valor a evaluar. No se convierte a otro tipo si no es un <code>number</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code></p>
            <p className="param-note">
              <code>true</code> solo si es un entero seguro dentro de <code>[-2^53 + 1, 2^53 - 1]</code>; en caso contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los límites de seguridad o escribí valores enteros, decimales, strings o <code>BigInt</code> para ver qué condición se cumple o falla.
        </p>
        <NumberIsSafeIntegerSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberIsSafeIntegerExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de frontera de seguridad</h3>
        <NumberIsSafeIntegerDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Límites exactos de seguridad</h4>
            <CodeBlock code={"Number.isSafeInteger(Number.MAX_SAFE_INTEGER); // true\nNumber.isSafeInteger(Number.MIN_SAFE_INTEGER); // true\nNumber.isSafeInteger(Number.MAX_SAFE_INTEGER + 1); // false"} />
          </div>
          <div className="example-item">
            <h4>2. Diferencia frente a Number.isInteger()</h4>
            <CodeBlock code={"const big = 9007199254740992;\nNumber.isInteger(big);     // true\nNumber.isSafeInteger(big); // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar strings o BigInt</h4>
            <CodeBlock code={'Number.isSafeInteger("100"); // false\nNumber.isSafeInteger(100n);  // false'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que todo entero válido es seguro</strong>
              A partir de <code>2^53</code> (<code>9007199254740992</code>), <code>Number.isInteger()</code> sigue dando <code>true</code> pero <code>Number.isSafeInteger()</code> da <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar true con valores BigInt</strong>
              Aunque un <code>BigInt</code> representa un entero exacto, su tipo es <code>"bigint"</code> y no <code>"number"</code>, por lo que devuelve <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confiar en coerción implícita</strong>
              Strings como <code>"42"</code> o booleanos como <code>true</code> devuelven <code>false</code> sin convertirlos.
            </div>
          </div>
        </div>

        <NumberIsSafeIntegerChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>IDs de bases de datos o sistemas externos:</strong> validar si un ID numérico cabe sin pérdida de precisión en <code>Number</code>.</li>
          <li><Briefcase size={14} /> <strong>Contadores y acumuladores financieros/operativos:</strong> evitar desbordes de precisión en sumas acumuladas grandes.</li>
          <li><Briefcase size={14} /> <strong>Migración hacia BigInt:</strong> detectar cuándo un valor supera el umbral seguro para cambiar la lógica.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberIsSafeIntegerConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.isSafeInteger()</code> es como una <strong>caja fuerte con tamaño exacto</strong>: no basta con que el paquete sea entero y sin decimales; además tiene que caber dentro de la caja para no aplastarse ni perder detalle.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/isSafeInteger" target="_blank" rel="noreferrer">
              Number.isSafeInteger()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/MAX_SAFE_INTEGER" target="_blank" rel="noreferrer">
              Number.MAX_SAFE_INTEGER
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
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
import "./NumberToFixedPage.css";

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
function ToFixedFlowNode({ data }) {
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

function ToFixedConceptNode({ data }) {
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

const nodeTypes = { toFixedFlow: ToFixedFlowNode, toFixedConcept: ToFixedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "19.99 · 2", num: "19.99", digits: 2 },
  { label: "5 · 2", num: "5", digits: 2 },
  { label: "3.456 · 2", num: "3.456", digits: 2 },
  { label: "3.456 · 0", num: "3.456", digits: 0 },
  { label: "12.5 · 4", num: "12.5", digits: 4 },
  { label: "-2.345 · 1", num: "-2.345", digits: 1 },
];

function evaluateToFixed(rawNum, digits) {
  const trimmed = rawNum.trim();
  const numVal = trimmed === "" ? NaN : Number(trimmed);
  if (Number.isNaN(numVal)) {
    return {
      numVal,
      displayNum: trimmed || "NaN",
      formatted: '"NaN"',
      isError: false,
      reason: "Si el número es NaN, toFixed() devuelve la cadena \"NaN\".",
    };
  }
  if (digits < 0 || digits > 100) {
    return {
      numVal,
      displayNum: String(numVal),
      formatted: "RangeError",
      isError: true,
      reason: "digits debe estar entre 0 y 100; fuera de ese rango lanza RangeError.",
    };
  }
  const out = numVal.toFixed(digits);
  return {
    numVal,
    displayNum: String(numVal),
    formatted: `"${out}"`,
    isError: false,
    reason: `Redondea/rellena ${numVal} a exactamente ${digits} decimal(es) y devuelve un string.`,
  };
}

function NumberToFixedSimulator() {
  const [rawNum, setRawNum] = useState("19.99");
  const [digits, setDigits] = useState(2);
  const state = evaluateToFixed(rawNum, digits);

  const applyPreset = (p) => {
    setRawNum(p.num);
    setDigits(p.digits);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${rawNum === p.num && digits === p.digits ? "active" : ""}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>({state.displayNum}).toFixed({digits})</code>
          </div>

          <div className="tf-eval-card">
            <div className="tf-value-display">
              <span className="tf-value-raw">{state.displayNum}</span>
              <span className="tf-value-type">decimales fijos: {digits}</span>
            </div>
            <div className={`state-value state-badge ${state.isError ? "tf-err" : "tf-str"}`}>
              {state.formatted}
            </div>
          </div>

          <div className="tf-checks-row">
            <div className="tf-check-pill info">
              <span className="tf-check-label">1. Decimales fijos</span>
              <span className="tf-check-val">{digits} cifra(s)</span>
            </div>
            <div className="tf-check-pill warn">
              <span className="tf-check-label">2. Ajuste / relleno</span>
              <span className="tf-check-val">Redondea o agrega 0s</span>
            </div>
            <div className={`tf-check-pill ${state.isError ? "fail" : "pass"}`}>
              <span className="tf-check-label">3. Tipo retornado</span>
              <span className="tf-check-val">{state.isError ? "Error" : "string"}</span>
            </div>
          </div>

          <div className="tf-controls-bar">
            <label className="muted" htmlFor="tf-num-input"><code>número</code>:</label>
            <input
              id="tf-num-input"
              type="text"
              className="tf-text-input"
              value={rawNum}
              onChange={(e) => setRawNum(e.target.value)}
              placeholder="Ej: 19.99, 5, 3.456..."
            />
            <label className="muted" htmlFor="tf-digits"><code>digits</code>:</label>
            <select
              id="tf-digits"
              className="tf-digits-select"
              value={digits}
              onChange={(e) => setDigits(Number(e.target.value))}
            >
              {[0, 1, 2, 3, 4, 5, 6].map((d) => (
                <option key={d} value={d}>{d}</option>
              ))}
            </select>
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${!state.isError ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado</div>
          <div className="pop-return-value">{state.formatted}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>string</code> · ¡Cuidado! No devuelve un <code>number</code>, sino una cadena de texto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => { setRawNum("19.99"); setDigits(2); }}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={`${state.formatted}-${digits}`}
            className={`state-value ${state.isError ? "tf-err" : "tf-str"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 16 }}
          >
            {state.formatted}
          </motion.span>
          <span className="state-desc">Cadena formateada.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo retorno</span>
          <span className="state-value" style={{ fontSize: 16 }}>string</span>
          <span className="state-desc">Si sumás con +, concatena texto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">digits por defecto</span>
          <span className="state-value">0</span>
          <span className="state-desc">Sin argumentos, usa 0 decimales.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rango digits</span>
          <span className="state-value" style={{ fontSize: 14 }}>0 a 100</span>
          <span className="state-desc">Fuera de rango lanza RangeError.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar parámetro digits", line: "const d = digits === undefined ? 0 : Math.trunc(digits); // 0..100" },
  { tag: "paso 2 · comprobar valores no finitos", line: "if (!Number.isFinite(this)) return String(this);" },
  { tag: "paso 3 · redondear o rellenar decimales", line: "// ajusta a d posiciones decimales (agrega ceros o redondea)" },
  { tag: "paso 4 · devolver string formateado", line: "return formattedString; // siempre devuelve un primitivo string" },
];

function NumberToFixedExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["t1", "t2", "t3", "t4"];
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
      id: "t1", type: "toFixedFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · DECIMALES", title: "Leer digits (por defecto 0)", desc: "Valida que esté en el rango de 0 a 100", color: "#38bdf8", state: stateOf("t1") },
    },
    {
      id: "t2", type: "toFixedFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · FINITUD", title: "Comprobar si es finito", desc: "NaN o ±Infinity se devuelven como texto", color: "#fbbf24", state: stateOf("t2") },
    },
    {
      id: "t3", type: "toFixedFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · FORMATO FIJO", title: "Redondear o completar ceros", desc: "Fija exactamente la cantidad de decimales", color: "#4ade80", state: stateOf("t3") },
    },
    {
      id: "t4", type: "toFixedFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return string", desc: "Devuelve un string (no un number)", color: "#c084fc", state: stateOf("t4") },
    },
  ];

  const edges = [
    ["t1", "t2", "digits válido"],
    ["t2", "t3", "número finito"],
    ["t3", "t4", "cadena final"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.prototype.toFixed()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo formatea y retorna un string."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · retorna un string con decimales fijos"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE RETORNO STRING vs NUMBER
   ══════════════════════════════════════════════ */
function NumberToFixedDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Evaluar (12.5).toFixed(2)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔢 ENTRADA NUMÉRICA</span>
            <span className="mut-side-title">typeof === "number"</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>12.5</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.toFixed(2)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔤 SALIDA STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">typeof === "string"</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 18, color: done ? "#4ade80" : undefined }}>
              {done ? '"12.50"' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Evaluar (12.5).toFixed(2) para ver el relleno con ceros y el tipo de retorno."}
        {phase === "running" && "⚙️ Completando con ceros a 2 decimales y convirtiendo a string…"}
        {phase === "done" && '✅ Devuelve "12.50" como string (con comillas): ideal para mostrar en UI, pero no para seguir sumando como número.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log((19.99).toFixed(2));",
    question: "¿Qué devuelve `(19.99).toFixed(2)`?",
    hint: "Ya tiene 2 decimales y toFixed() devuelve un string.",
    options: [
      { text: '"19.99"', correct: true, feedback: '✅ Devuelve la cadena "19.99" (typeof === "string").' },
      { text: "19.99", correct: false, feedback: "❌ toFixed() devuelve un string, no un number." },
      { text: '"20.00"', correct: false, feedback: "❌ 19.99 ya tiene dos decimales exactos." },
      { text: "TypeError", correct: false, feedback: "❌ Es válido." },
    ],
    explanation: "`Number.prototype.toFixed()` siempre devuelve un `string` formateado.",
  },
  {
    code: "console.log((7).toFixed(2));",
    question: "⚠️ Caso trampa: ¿qué devuelve `(7).toFixed(2)`?",
    hint: "Completa con ceros a la derecha hasta tener 2 decimales y devuelve un string.",
    options: [
      { text: '"7.00"', correct: true, feedback: '✅ Agrega el punto y dos ceros como string: "7.00".' },
      { text: "7.00", correct: false, feedback: "❌ Devuelve un string con comillas, no un número." },
      { text: '"7"', correct: false, feedback: "❌ Se solicitaron 2 decimales." },
      { text: "NaN", correct: false, feedback: "❌ 7 es un número válido." },
    ],
    explanation: "Cuando el número tiene menos decimales que `digits`, `toFixed()` rellena con ceros (`\"7.00\"`).",
  },
  {
    code: "console.log((4.567).toFixed(2));",
    question: "¿Qué devuelve `(4.567).toFixed(2)`?",
    hint: "Redondea a 2 decimales (el 7 hace subir al 6) y retorna un string.",
    options: [
      { text: '"4.57"', correct: true, feedback: '✅ Redondea a 2 decimales y retorna "4.57".' },
      { text: '"4.56"', correct: false, feedback: "❌ No trunca hacia abajo; redondea a 4.57." },
      { text: "4.57", correct: false, feedback: "❌ El retorno es de tipo string." },
      { text: '"4.6"', correct: false, feedback: "❌ Se pidieron 2 decimales." },
    ],
    explanation: "Al reducir decimales, `toFixed()` redondea el último dígito retenido.",
  },
  {
    code: "console.log((4.567).toFixed());",
    question: "⚠️ Caso trampa: ¿qué devuelve `(4.567).toFixed()` sin argumentos?",
    hint: "Cuando se omite digits, el valor por defecto es 0 decimales.",
    options: [
      { text: '"5"', correct: true, feedback: '✅ Sin argumentos equivale a toFixed(0) y devuelve "5" como string.' },
      { text: '"4.567"', correct: false, feedback: "❌ Sin argumentos usa 0 decimales, no conserva todos." },
      { text: "5", correct: false, feedback: "❌ Devuelve un string, no el número 5." },
      { text: "NaN", correct: false, feedback: "❌ digits es opcional y vale 0 por defecto." },
    ],
    explanation: "Si no pasás `digits`, se asume `0` decimales y se retorna un `string`.",
  },
  {
    code: 'console.log((10).toFixed(2) + (5).toFixed(2));',
    question: '⚠️ Caso trampa: ¿qué imprime `(10).toFixed(2) + (5).toFixed(2)`?',
    hint: "Ambos resultados son strings; el operador + con strings concatena texto.",
    options: [
      { text: '"10.005.00"', correct: true, feedback: '✅ "10.00" + "5.00" concatena cadenas y resulta en "10.005.00".' },
      { text: '"15.00"', correct: false, feedback: "❌ Al ser strings, + concatena en vez de sumar aritméticamente." },
      { text: "15", correct: false, feedback: "❌ Concatena strings, no suma números." },
      { text: "NaN", correct: false, feedback: "❌ Es una concatenación válida." },
    ],
    explanation: "Usá `toFixed()` al final para mostrar el resultado, nunca en medio de sumas numéricas.",
  },
  {
    code: "console.log((12.34).toFixed(-1));",
    question: "⚠️ Caso trampa: ¿qué pasa al ejecutar `(12.34).toFixed(-1)`?",
    hint: "digits debe estar en el rango de 0 a 100.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Pasar un valor negativo (fuera de 0..100) lanza RangeError." },
      { text: '"12"', correct: false, feedback: "❌ Un digits negativo lanza RangeError." },
      { text: "NaN", correct: false, feedback: "❌ Lanza una excepción RangeError." },
      { text: '"12.3"', correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "`toFixed()` lanza `RangeError` si `digits` es menor que `0` o mayor que `100`.",
  },
  {
    code: "console.log(typeof (25.5).toFixed(1));",
    question: "¿Qué devuelve `typeof (25.5).toFixed(1)`?",
    hint: "Pensá en el tipo de dato que retorna toFixed().",
    options: [
      { text: '"string"', correct: true, feedback: '✅ toFixed() siempre retorna un string ("25.5").' },
      { text: '"number"', correct: false, feedback: "❌ Aunque el contenido parezca numérico, su tipo es string." },
      { text: '"float"', correct: false, feedback: "❌ En JavaScript el tipo primitivo es 'string'." },
      { text: '"object"', correct: false, feedback: "❌ Es un primitivo string." },
    ],
    explanation: "`typeof (25.5).toFixed(1)` es siempre `\"string\"`.",
  },
  {
    code: "console.log((0.1 + 0.2).toFixed(2));",
    question: "¿Qué devuelve `(0.1 + 0.2).toFixed(2)`?",
    hint: "0.1 + 0.2 en float64 es 0.30000000000000004; con 2 decimales queda en '0.30'.",
    options: [
      { text: '"0.30"', correct: true, feedback: '✅ Formatea el resultado a dos decimales como "0.30".' },
      { text: '"0.3"', correct: false, feedback: "❌ Se pidieron 2 decimales, por lo que incluye el cero final: '0.30'." },
      { text: "0.3", correct: false, feedback: "❌ Retorna un string." },
      { text: "NaN", correct: false, feedback: "❌ Es una operación válida." },
    ],
    explanation: "`toFixed(2)` formatea a dos posiciones decimales devolviendo `\"0.30\"`.",
  },
  {
    code: "console.log((NaN).toFixed(2));",
    question: "¿Qué devuelve `(NaN).toFixed(2)`?",
    hint: "Si el número es NaN, toFixed() devuelve la cadena 'NaN'.",
    options: [
      { text: '"NaN"', correct: true, feedback: '✅ Devuelve la cadena "NaN".' },
      { text: "NaN", correct: false, feedback: "❌ Retorna un string con el texto 'NaN'." },
      { text: '"0.00"', correct: false, feedback: "❌ No convierte NaN a cero." },
      { text: "RangeError", correct: false, feedback: "❌ digits=2 está en rango; devuelve 'NaN'." },
    ],
    explanation: "`(NaN).toFixed(2)` devuelve el string `\"NaN\"`.",
  },
  {
    code: "console.log(Number((8.4).toFixed(2)));",
    question: "¿Cómo convertís el resultado de `toFixed(2)` nuevamente a `number` si lo necesitás?",
    hint: "Envolviendo la llamada con Number(...).",
    options: [
      { text: "8.4 (tipo number)", correct: true, feedback: '✅ Number("8.40") devuelve el número 8.4.' },
      { text: '"8.40" (tipo string)', correct: false, feedback: "❌ Number(...) convierte la cadena resultante a number." },
      { text: "NaN", correct: false, feedback: "❌ '8.40' es un string numérico válido." },
      { text: "TypeError", correct: false, feedback: "❌ Es una conversión válida." },
    ],
    explanation: "Si necesitás seguir operando como número, podés convertir con `Number(val.toFixed(2))` (sabiendo que los ceros finales no existen en `number`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.prototype.toFixed(): retorno string, decimales fijos, redondeo y RangeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de tipo string o rango de digits." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: toFixed() fija decimales y devuelve un string." };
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

function NumberToFixedChallenge() {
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
  toFixed: {
    emoji: "💲",
    title: "Number.prototype.toFixed()",
    desc: "formatea con cantidad fija de decimales y retorna string",
    color: "#4ade80",
    code: "(19.9).toFixed(2); // \"19.90\"\n(3.456).toFixed(2); // \"3.46\"",
    role: "Centro de esta página: método de instancia en Number para presentar un número con un número fijo de decimales como cadena.",
    extremo: "FORMATO FIJO",
    accion: "FIJA DECIMALES",
    retorno: "string",
    muta: "NO (retorna nuevo string)",
    costo: "O(d decimales)",
  },
  toPrecision: {
    emoji: "🎯",
    title: "Number.prototype.toPrecision()",
    desc: "formatea a una cantidad total de cifras significativas",
    color: "#38bdf8",
    code: "(123.45).toPrecision(4); // \"123.5\"\n(123.45).toFixed(2);     // \"123.45\"",
    role: "Cuenta cifras significativas totales (enteros + decimales), mientras toFixed() fija solo los decimales.",
    extremo: "CIFRAS SIGNIFICATIVAS",
    accion: "AJUSTA PRECISIÓN TOTAL",
    retorno: "string",
    muta: "NO",
    costo: "O(p)",
  },
  mathRound: {
    emoji: "📐",
    title: "Math.round()",
    desc: "redondea al entero más cercano y retorna number",
    color: "#fbbf24",
    code: "Math.round(4.567);    // 5 (number)\n(4.567).toFixed(0);   // \"5\" (string)",
    role: "Devuelve un número entero (tipo number), útil cuando necesitás calcular y no solo mostrar texto.",
    extremo: "REDONDEO NUMÉRICO",
    accion: "REDONDEA A ENTERO",
    retorno: "number",
    muta: "NO",
    costo: "O(1)",
  },
  numberFn: {
    emoji: "🔢",
    title: "Number(str)",
    desc: "convierte una cadena formateada de vuelta a number",
    color: "#c084fc",
    code: "const str = (12.5).toFixed(2); // \"12.50\"\nconst num = Number(str);       // 12.5",
    role: "Permite volver a tipo number si necesitás realizar operaciones matemáticas después de formatear.",
    extremo: "CONVERSIÓN INVERSA",
    accion: "RETORNA A NUMBER",
    retorno: "number",
    muta: "NO",
    costo: "O(n)",
  },
};

function NumberToFixedConceptMap() {
  const [selected, setSelected] = useState("toFixed");

  const positions = {
    toFixed: { x: 330, y: 170 },
    toPrecision: { x: 40, y: 20 },
    mathRound: { x: 620, y: 20 },
    numberFn: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toFixedConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-prec", target: "toPrecision", sh: "l", th: "b", label: "decimales vs cifras totales", color: "#38bdf8", animated: true },
    { id: "e-rnd", target: "mathRound", sh: "r", th: "b", label: "string vs number entero", color: "#fbbf24" },
    { id: "e-num", target: "numberFn", sh: "b", th: "t", label: "volver a operar como número", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toFixed",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toFixed" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-tofixed") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-tofixed", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.prototype.toFixed() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberToFixedPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">💲</div>
        <div>
          <span className="push-hero-badge">📄 Number.prototype</span>
          <h1 className="push-hero-title">Number.prototype.toFixed()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.prototype.toFixed()</code> es un método de instancia de <code>Number</code> que formatea un número utilizando <strong>notación de punto fijo</strong> con la cantidad indicada de dígitos decimales (<code>digits</code>) y devuelve el resultado como un <code>string</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una herramienta de presentación numérica que ajusta un número a una cantidad fija de decimales (redondeando si sobran o agregando ceros si faltan) y lo entrega como texto. No modifica el número original.
        </p>
        <CodeBlock code={'console.log((19.99).toFixed(2)); // "19.99"\nconsole.log((5).toFixed(2));     // "5.00"\nconsole.log((3.456).toFixed(1)); // "3.5"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar precios, subtotales, impuestos o métricas con dos decimales uniformes en interfaces.</li>
          <li>Completar ceros decimales a la derecha cuando se necesita alineación visual o formato fijo.</li>
          <li>Generar representaciones de texto con cantidad controlada de decimales.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Toma el parámetro <code>digits</code> (por defecto <code>0</code>, válido entre <code>0</code> y <code>100</code>), redondea o completa con ceros la parte decimal del número y devuelve una cadena de texto (<code>string</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>digits</code> (opcional)</p>
            <p className="param-note">
              Cantidad de dígitos después del punto decimal (de <code>0</code> a <code>100</code>; por defecto <code>0</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code></p>
            <p className="param-note">
              Una cadena que representa al número en notación de punto fijo con <code>digits</code> decimales.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí un número y cambiá <code>digits</code> para ver cómo ajusta los decimales y qué tipo devuelve.
        </p>
        <NumberToFixedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberToFixedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de retorno string vs number</h3>
        <NumberToFixedDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Formato con 2 decimales y relleno de ceros</h4>
            <CodeBlock code={'const precio = 12;\nprecio.toFixed(2); // "12.00"\n(8.5).toFixed(2);  // "8.50"'} />
          </div>
          <div className="example-item">
            <h4>2. Redondeo y 0 decimales</h4>
            <CodeBlock code={'(9.876).toFixed(1); // "9.9"\n(9.876).toFixed(0); // "10"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: operar como número tras usar toFixed()</h4>
            <CodeBlock code={'const totalTexto = (10).toFixed(2); // "10.00" (string)\ntotalTexto + 5;                   // "10.005" (concatena)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que devuelve un string</strong>
              <code>toFixed()</code> no retorna un <code>number</code>; si sumás con <code>+</code>, concatenará texto en vez de sumar valores numéricos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar digits fuera de 0..100</strong>
              Valores como <code>-1</code> o <code>101</code> lanzan <code>RangeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usarlo para redondeo intermedio de cálculos</strong>
              Aplicá <code>toFixed()</code> al mostrar el resultado final; para cálculos intermedios mantené los valores como <code>number</code>.
            </div>
          </div>
        </div>

        <NumberToFixedChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Tickets, facturas y totales de venta:</strong> mostrar importes con dos decimales consistentes (por ejemplo, <code>"24.50"</code>).</li>
          <li><Briefcase size={14} /> <strong>Indicadores y porcentajes en UI:</strong> formatear tasas, promedios o descuentos con cantidad fija de decimales.</li>
          <li><Briefcase size={14} /> <strong>Reportes y tablas:</strong> alinear columnas numéricas con la misma precisión decimal visible.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberToFixedConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.prototype.toFixed()</code> es como una <strong>etiqueta de precio impresa</strong>: toma el valor real, lo acomoda a dos decimales exactos (agregando ceros si hace falta) y lo imprime en una etiqueta de texto para que el cliente lo lea, pero la etiqueta en sí no es la moneda con la que hacés cuentas en caja.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/toFixed" target="_blank" rel="noreferrer">
              Number.prototype.toFixed()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/toPrecision" target="_blank" rel="noreferrer">
              Number.prototype.toPrecision()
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
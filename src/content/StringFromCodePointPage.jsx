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
import "./StringFromCodePointPage.css";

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
function FromCodePointFlowNode({ data }) {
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

function FromCodePointConceptNode({ data }) {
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

const nodeTypes = { fromCodePointFlow: FromCodePointFlowNode, fromCodePointConcept: FromCodePointConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeFromCodePoint(rawCodes) {
  const parts = String(rawCodes ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const entries = parts.map((tok, i) => {
    const num = Number(tok);
    let ch = "⚠️";
    let isError = false;
    let errMsg = "";

    try {
      ch = String.fromCodePoint(num);
    } catch (err) {
      isError = true;
      errMsg = err.message;
    }

    const hex = !Number.isNaN(num) && Number.isInteger(num) && num >= 0
      ? `0x${num.toString(16).toUpperCase()}`
      : tok;

    return { index: i, raw: tok, num, hex, ch, isError, errMsg };
  });

  const hasError = entries.some((e) => e.isError);
  const built = hasError ? null : entries.map((e) => e.ch).join("");

  return {
    entries,
    hasError,
    built,
    reason: hasError
      ? `RangeError: algún punto de código no es un entero válido en [0, 0x10FFFF] (${entries.find((e) => e.isError)?.errMsg}).`
      : entries.length > 0
        ? `Cada punto de código Unicode válido (0..0x10FFFF) se convierte y concatena en orden → "${built}".`
        : 'Sin argumentos, String.fromCodePoint() devuelve una cadena vacía "".',
  };
}

function StringFromCodePointSimulator() {
  const [codesInput, setCodesInput] = useState("128640, 32, 65");

  const evalState = computeFromCodePoint(codesInput);

  const applyPreset = (val) => {
    setCodesInput(val);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${codesInput === "128640, 32, 65" ? "active" : ""}`}
            onClick={() => applyPreset("128640, 32, 65")}
          >
            Emoji + espacio + "A"
          </button>
          <button
            className={`fe-pill-btn ${codesInput === "65, 66, 67" ? "active" : ""}`}
            onClick={() => applyPreset("65, 66, 67")}
          >
            "ABC" (65, 66, 67)
          </button>
          <button
            className={`fe-pill-btn ${codesInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("-1")}
          >
            Inválido -1 → RangeError
          </button>
          <button
            className={`fe-pill-btn ${codesInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("")}
          >
            Sin argumentos → ""
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Puntos de código: <code>{evalState.entries.length}</code> · Resultado:{" "}
            <code>{evalState.hasError ? "RangeError" : `"${evalState.built}"`}</code>
          </div>

          <div className="fcp-points-row">
            {evalState.entries.length > 0 ? (
              evalState.entries.map((item) => (
                <div
                  key={item.index}
                  className={`fcp-point-cell ${item.isError ? "error" : "built"}`}
                >
                  <span className="fe-step-badge">{item.raw}</span>
                  <span className="fcp-point-idx">{item.hex}</span>
                  <span className="fcp-point-val">{item.isError ? "ERR" : item.ch === " " ? "␣" : item.ch}</span>
                </div>
              ))
            ) : (
              <span className="muted">Sin argumentos → retorna <code>""</code></span>
            )}
          </div>

          <div className="fcp-controls-bar">
            <label className="muted" htmlFor="fcp-codes"><code>codePoints (separados por coma)</code>:</label>
            <input
              id="fcp-codes"
              type="text"
              className="fcp-text-input"
              value={codesInput}
              onChange={(e) => setCodesInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${!evalState.hasError && evalState.built && evalState.built.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de String.fromCodePoint()</div>
          <div className="pop-return-value">
            {evalState.hasError ? "RangeError" : `"${evalState.built}"`}
          </div>
          <div className="pop-return-type">
            {evalState.hasError
              ? "Lanza RangeError ante puntos de código inválidos (negativos, decimales o > 0x10FFFF)."
              : "Método estático de String: construye un string desde puntos de código Unicode completos."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("128640, 32, 65")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">códigos</span>
          <motion.span key={String(evalState.entries.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.entries.length}
          </motion.span>
          <span className="state-desc">Puntos evaluados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.hasError ? "—" : evalState.built.length}</span>
          <span className="state-desc">Unidades UTF-16 del string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">alcance</span>
          <span className="state-value">UNICODE</span>
          <span className="state-desc">Hasta 0x10FFFF (1114111).</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.hasError ? "fcp-err" : "fcp-ok"}`}>
            {evalState.hasError ? "⚠️ RANGE ERROR" : "🌐 CODE POINT"}
          </span>
          <span className="state-desc">{evalState.hasError ? "Entrada inválida." : "Construcción válida."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir puntos de código", line: "// Acepta cero, uno o más números de punto de código Unicode" },
  { tag: "paso 2 · validar rango [0, 0x10FFFF]", line: "// Verifica que sean enteros válidos dentro del rango Unicode; si no, lanza RangeError" },
  { tag: "paso 3 · codificar y concatenar", line: "// Genera las unidades UTF-16 correspondientes a cada punto de código en orden" },
  { tag: "paso 4 · retornar nuevo string", line: "return String.fromCodePoint(...cps); // devuelve string" },
];

function StringFromCodePointExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["fcp1", "fcp2", "fcp3", "fcp4"];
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
      id: "fcp1", type: "fromCodePointFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER ARGUMENTOS", title: "num1, num2, ...", desc: "Acepta 0 o más code points", color: "#38bdf8", state: stateOf("fcp1") },
    },
    {
      id: "fcp2", type: "fromCodePointFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDAR UNICODE", title: "Entero en [0, 0x10FFFF]", desc: "Inválido → RangeError", color: "#fbbf24", state: stateOf("fcp2") },
    },
    {
      id: "fcp3", type: "fromCodePointFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ENSAMBLAR CADENA", title: "Concatenar caracteres", desc: "Soporta planos suplementarios", color: "#4ade80", state: stateOf("fcp3") },
    },
    {
      id: "fcp4", type: "fromCodePointFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return String", desc: "Nueva cadena creada", color: "#c084fc", state: stateOf("fcp4") },
    },
  ];

  const edges = [
    ["fcp1", "fcp2", "puntos de código"],
    ["fcp2", "fcp3", "valores válidos"],
    ["fcp3", "fcp4", "cadena construida"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.fromCodePoint()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera String.fromCodePoint()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · String.fromCodePoint() crea un string desde puntos de código Unicode"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSTRUCCIÓN DE STRING
   ══════════════════════════════════════════════ */
function StringFromCodePointBuildDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const inputCodes = "128640";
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
          <Play size={14} /> {phase === "running" ? "Construyendo…" : "Ejecutar String.fromCodePoint(128640)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔢 PUNTO UNICODE</span>
            <span className="mut-side-title">argumento numérico</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`(${inputCodes})`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">fromCodePoint()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔤 NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"🚀"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar String.fromCodePoint(128640) para ver el resultado."}
        {phase === "running" && "⚙️ Codificando punto de código 128640 (0x1F680)..."}
        {phase === "done" && '✅ String.fromCodePoint(128640) devolvió el string "🚀".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log(String.fromCodePoint(65));',
    question: "¿Qué devuelve `String.fromCodePoint(65)`?",
    hint: "El punto de código 65 corresponde a la letra 'A'.",
    options: [
      { text: '"A"', correct: true, feedback: "✅ El punto de código 65 corresponde a \"A\"." },
      { text: "65", correct: false, feedback: "❌ Devuelve un string (\"A\"), no el número 65." },
      { text: '"a"', correct: false, feedback: "❌ \"a\" minúscula es 97." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"A\"." },
    ],
    explanation: "`String.fromCodePoint(65)` devuelve `\"A\"`.",
  },
  {
    code: 'console.log(String.fromCodePoint(128640));',
    question: "¿Qué devuelve `String.fromCodePoint(128640)` (`0x1F680`)?",
    hint: "128640 es el punto de código Unicode del cohete \"🚀\".",
    options: [
      { text: '"🚀"', correct: true, feedback: "✅ 128640 (0x1F680) corresponde al emoji \"🚀\"." },
      { text: "RangeError", correct: false, feedback: "❌ 128640 está dentro del rango válido de Unicode (hasta 0x10FFFF)." },
      { text: '"A"', correct: false, feedback: "❌ A diferencia de fromCharCode, fromCodePoint no reduce módulo 65536." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"🚀\"." },
    ],
    explanation: "`String.fromCodePoint(128640)` devuelve `\"🚀\"`.",
  },
  {
    code: 'console.log(String.fromCodePoint(-1));',
    question: "⚠️ Caso trampa: se pasa un punto de código negativo (`-1`). ¿Qué ocurre?",
    hint: "Los puntos de código Unicode no pueden ser negativos; lanza RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Un punto de código negativo lanza RangeError." },
      { text: '""', correct: false, feedback: "❌ No devuelve string vacío; lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción RangeError." },
      { text: '"?"', correct: false, feedback: "❌ No sustituye por '?'; lanza RangeError." },
    ],
    explanation: "`String.fromCodePoint(-1)` lanza `RangeError` porque `-1` es un punto de código inválido.",
  },
  {
    code: 'console.log(String.fromCodePoint());',
    question: "¿Qué devuelve `String.fromCodePoint()` sin argumentos?",
    hint: "Sin argumentos, retorna una cadena vacía.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sin argumentos devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\", no undefined." },
      { text: "RangeError", correct: false, feedback: "❌ Llamarlo sin argumentos es válido y retorna \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "`String.fromCodePoint()` sin argumentos devuelve `\"\"`.",
  },
  {
    code: 'console.log(String.fromCodePoint(72, 105));',
    question: "¿Qué devuelve `String.fromCodePoint(72, 105)`?",
    hint: "72 es 'H' y 105 es 'i'; une ambos caracteres en orden.",
    options: [
      { text: '"Hi"', correct: true, feedback: "✅ 72 → \"H\" y 105 → \"i\" → \"Hi\"." },
      { text: '["H", "i"]', correct: false, feedback: "❌ Devuelve un string (\"Hi\"), no un array." },
      { text: "177", correct: false, feedback: "❌ No suma los números; concatena sus caracteres." },
      { text: '"H"', correct: false, feedback: "❌ Procesa todos los argumentos." },
    ],
    explanation: "`String.fromCodePoint(72, 105)` devuelve `\"Hi\"`.",
  },
  {
    code: 'console.log(typeof String.fromCodePoint(97));',
    question: "¿Qué tipo devuelve `typeof String.fromCodePoint(97)`?",
    hint: "Siempre retorna un string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado es de tipo \"string\"." },
      { text: '"number"', correct: false, feedback: "❌ Devuelve un string, no un número." },
      { text: '"object"', correct: false, feedback: "❌ Es primitivo tipo string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`String.fromCodePoint()` siempre retorna un `string`.",
  },
  {
    code: 'console.log("🚀".codePointAt(0) === 128640);',
    question: "¿Qué evalúa `\"🚀\".codePointAt(0) === 128640`?",
    hint: "codePointAt(0) lee el punto de código 128640 de \"🚀\".",
    options: [
      { text: "true", correct: true, feedback: "✅ \"🚀\".codePointAt(0) es 128640, por lo que la igualdad es true." },
      { text: "false", correct: false, feedback: "❌ Ambos lados valen 128640." },
      { text: "NaN", correct: false, feedback: "❌ === devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Evalúa a true." },
    ],
    explanation: "`\"🚀\".codePointAt(0)` es `128640`, haciendo que la comparación sea `true`.",
  },
  {
    code: 'console.log(String.fromCodePoint(0x10FFFF + 1));',
    question: "⚠️ Caso trampa: `0x10FFFF + 1` excede el máximo punto de código Unicode (`0x10FFFF`). ¿Qué ocurre?",
    hint: "Cualquier valor mayor a 0x10FFFF (1114111) está fuera del espacio Unicode y lanza RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Superar 0x10FFFF lanza RangeError." },
      { text: '""', correct: false, feedback: "❌ No devuelve string vacío; lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza RangeError." },
      { text: '"?"', correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "El máximo punto de código Unicode es `0x10FFFF`; un valor superior lanza `RangeError`.",
  },
  {
    code: 'console.log(String.fromCodePoint(65, 66).length);',
    question: "¿Cuál es la longitud de `String.fromCodePoint(65, 66)`?",
    hint: "\"AB\" tiene 2 caracteres/unidades UTF-16.",
    options: [
      { text: "2", correct: true, feedback: "✅ \"AB\" tiene longitud 2." },
      { text: "65", correct: false, feedback: "❌ La longitud es la cantidad de unidades del string (2)." },
      { text: "1", correct: false, feedback: "❌ Son dos puntos de código: \"AB\"." },
      { text: "0", correct: false, feedback: "❌ Tiene 2 caracteres." },
    ],
    explanation: "`String.fromCodePoint(65, 66)` devuelve `\"AB\"`, cuya longitud es `2`.",
  },
  {
    code: 'console.log(String.fromCodePoint(49));',
    question: "¿Qué devuelve `String.fromCodePoint(49)`?",
    hint: "48 es '0' y 49 es '1'.",
    options: [
      { text: '"1"', correct: true, feedback: "✅ El punto de código 49 corresponde al carácter \"1\"." },
      { text: "1", correct: false, feedback: "❌ Devuelve el string \"1\", no el número 1." },
      { text: '"0"', correct: false, feedback: "❌ \"0\" es 48." },
      { text: '"A"', correct: false, feedback: "❌ \"A\" es 65." },
    ],
    explanation: "`String.fromCodePoint(49)` devuelve el string `\"1\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.fromCodePoint(): puntos Unicode, emojis, validación de rango y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que String.fromCodePoint() crea un string desde puntos de código Unicode y lanza RangeError si están fuera de rango." };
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

function StringFromCodePointChallenge() {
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
  fromCodePoint: {
    emoji: "🌐",
    title: "String.fromCodePoint()",
    desc: "crea un string a partir de puntos de código Unicode completos",
    color: "#fbbf24",
    code: 'console.log(String.fromCodePoint(128640)); // "🚀"',
    role: "Centro de esta página: método estático de String que construye una cadena a partir de puntos de código Unicode válidos (incluyendo caracteres fuera del plano básico) y lanza RangeError si algún argumento es inválido.",
    extremo: "CONSTRUCTOR ESTÁTICO UNICODE",
    accion: "CREA STRING DESDE CODE POINT",
    retorno: "string (o RangeError)",
    muta: "NO (crea un string nuevo)",
    costo: "O(n)",
  },
  fromCharCode: {
    emoji: "⚡",
    title: "String.fromCharCode()",
    desc: "crea un string a partir de unidades UTF-16 de 16 bits",
    color: "#38bdf8",
    code: 'console.log(String.fromCharCode(65, 66)); // "AB"',
    role: "Unidades de 16 bits vs puntos Unicode: fromCharCode() opera sobre unidades UTF-16 de 16 bits (reduciendo módulo 65536), mientras fromCodePoint() acepta puntos de código Unicode completos hasta 0x10FFFF.",
    extremo: "UNIDADES UTF-16 (16 BITS)",
    accion: "CREA STRING DESDE CÓDIGOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "dirección inversa: lee el punto de código Unicode en una posición",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Operación inversa sobre instancia: codePointAt() obtiene el punto de código numérico en un string existente; String.fromCodePoint() construye un string desde esos códigos.",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  charCodeAt: {
    emoji: "🧮",
    title: "charCodeAt()",
    desc: "lee la unidad de código UTF-16 de 16 bits en un índice",
    color: "#4ade80",
    code: 'console.log("A".charCodeAt(0)); // 65',
    role: "Unidad UTF-16 en instancia: charCodeAt() devuelve una unidad de 16 bits (o NaN fuera de rango), a diferencia de codePointAt() que devuelve el punto de código Unicode completo.",
    extremo: "UNIDAD UTF-16 EN INSTANCIA",
    accion: "LEE CODE UNIT EN ÍNDICE",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringFromCodePointConceptMap() {
  const [selected, setSelected] = useState("fromCodePoint");

  const positions = {
    fromCodePoint: { x: 330, y: 170 },
    fromCharCode: { x: 40, y: 20 },
    codePointAt: { x: 620, y: 20 },
    charCodeAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "fromCodePointConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-fcc", target: "fromCharCode", sh: "l", th: "b", label: "code points vs unidades 16-bit", color: "#38bdf8", animated: true },
    { id: "e-cpa", target: "codePointAt", sh: "r", th: "b", label: "construir vs leer code point", color: "#c084fc" },
    { id: "e-cca", target: "charCodeAt", sh: "b", th: "t", label: "punto Unicode vs code unit", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "fromCodePoint",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "fromCodePoint" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-fromcodepoint") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-fromcodepoint", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.fromCodePoint() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringFromCodePointPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🌐</div>
        <div>
          <span className="push-hero-badge">📄 String (estático)</span>
          <h1 className="push-hero-title">String.fromCodePoint()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.fromCodePoint()</code> es un método estático de <code>String</code> que devuelve una nueva cadena creada a partir de una secuencia de puntos de código Unicode.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método estático moderno para construir cadenas a partir de puntos de código Unicode completos (incluyendo caracteres fuera del plano básico, como emojis y símbolos especiales), validando que los valores sean puntos de código legítimos.
        </p>
        <CodeBlock code={'console.log(String.fromCodePoint(65, 66)); // "AB"\nconsole.log(String.fromCodePoint(128640)); // "🚀"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Construir cadenas a partir de puntos de código Unicode numéricos (incluidos valores mayores a <code>65535</code>).</li>
          <li>Reconstruir texto desde códigos obtenidos con <code>codePointAt()</code>.</li>
          <li>Generar símbolos o emojis programáticamente con validación estricta del rango Unicode.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>String.fromCodePoint(num1, num2, ..., numN)</code> acepta cero o más números que representan puntos de código Unicode (enteros en el rango <code>0</code> a <code>0x10FFFF</code> / <code>1114111</code>). Si algún argumento es inválido (fuera de rango, decimal no entero o <code>NaN</code>), lanza un <code>RangeError</code>; en caso contrario, genera y concatena los caracteres en orden y devuelve un nuevo <code>String</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>num1, ..., numN</code> (opcional): enteros que representan puntos de código Unicode válidos (entre <code>0</code> y <code>0x10FFFF</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (o lanza <code>RangeError</code>)</p>
            <p className="param-note">
              Devuelve un nuevo string con los caracteres correspondientes o <code>""</code> sin argumentos; lanza <code>RangeError</code> si algún código es inválido.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de puntos Unicode + Simulador de estado</h3>
        <p className="muted">
          Probá puntos de código en decimal (como <code>128640</code> o <code>65</code>) o valores inválidos para ver cómo responde <code>String.fromCodePoint()</code>.
        </p>
        <StringFromCodePointSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringFromCodePointExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de construcción del string</h3>
        <StringFromCodePointBuildDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear un string con un emoji por su punto de código</h4>
            <CodeBlock code={'console.log(String.fromCodePoint(128640)); // "🚀"'} />
          </div>
          <div className="example-item">
            <h4>2. Combinar varios puntos de código</h4>
            <CodeBlock code={'console.log(String.fromCodePoint(72, 111, 108, 97)); // "Hola"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar puntos de código negativos o mayores a 0x10FFFF</h4>
            <CodeBlock code={'// String.fromCodePoint(-1) → lanza RangeError'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No capturar RangeError ante valores inválidos</strong>
              A diferencia de <code>fromCharCode()</code>, <code>fromCodePoint()</code> lanza <code>RangeError</code> si un argumento está fuera del rango Unicode o no es entero válido.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre un string en lugar de String</strong>
              Es un método estático de <code>String</code> (<code>String.fromCodePoint(...)</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir puntos de código Unicode con unidades UTF-16 de 16 bits</strong>
              <code>fromCodePoint()</code> maneja el espacio Unicode completo hasta <code>0x10FFFF</code>, no solo unidades de 16 bits.
            </div>
          </div>
        </div>

        <StringFromCodePointChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Renderizado de emojis y símbolos especiales:</strong> generar caracteres fuera del plano básico a partir de tablas o configuraciones numéricas.</li>
          <li><Briefcase size={14} /> <strong>Serialización y reconstrucción Unicode:</strong> convertir secuencias de puntos de código en cadenas legibles.</li>
          <li><Briefcase size={14} /> <strong>Validación estricta de códigos:</strong> asegurar que los puntos numéricos estén dentro del rango Unicode válido.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringFromCodePointConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>String.fromCodePoint(...)</code> es como <strong>buscar cada símbolo en el catálogo completo de Unicode por su número oficial y unirlos en una cadena</strong>, avisando con error si el número no existe en el catálogo.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/fromCodePoint" target="_blank" rel="noreferrer">
              String.fromCodePoint()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/codePointAt" target="_blank" rel="noreferrer">
              String.prototype.codePointAt()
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
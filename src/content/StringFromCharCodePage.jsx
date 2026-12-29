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
import "./StringFromCharCodePage.css";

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
function FromCharCodeFlowNode({ data }) {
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

function FromCharCodeConceptNode({ data }) {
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

const nodeTypes = { fromCharCodeFlow: FromCharCodeFlowNode, fromCharCodeConcept: FromCharCodeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeFromCharCode(rawCodes) {
  const parts = String(rawCodes ?? "")
    .split(",")
    .map((p) => p.trim())
    .filter((p) => p.length > 0);

  const entries = parts.map((tok, i) => {
    const n = Number(tok);
    const unit16 = Number.isNaN(n) ? 0 : ((Math.trunc(n) % 65536) + 65536) % 65536;
    const ch = String.fromCharCode(unit16);
    return {
      index: i,
      raw: tok,
      unit16,
      hex: `0x${unit16.toString(16).toUpperCase().padStart(4, "0")}`,
      ch,
    };
  });

  const built = entries.map((e) => e.ch).join("");

  return {
    entries,
    built,
    reason:
      entries.length > 0
        ? `Cada número se reduce módulo 2¹⁶ (0..65535) como unidad UTF-16 y se concatena en orden → "${built}".`
        : 'Sin argumentos numéricos, String.fromCharCode() devuelve una cadena vacía "".',
  };
}

function StringFromCharCodeSimulator() {
  const [codesInput, setCodesInput] = useState("72, 111, 108, 97");

  const evalState = computeFromCharCode(codesInput);

  const applyPreset = (val) => {
    setCodesInput(val);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${codesInput === "72, 111, 108, 97" ? "active" : ""}`}
            onClick={() => applyPreset("72, 111, 108, 97")}
          >
            "Hola" (72, 111, 108, 97)
          </button>
          <button
            className={`fe-pill-btn ${codesInput === "65, 66, 67" ? "active" : ""}`}
            onClick={() => applyPreset("65, 66, 67")}
          >
            "ABC" (65, 66, 67)
          </button>
          <button
            className={`fe-pill-btn ${codesInput === "65 + 65536" || codesInput === "65601" ? "active" : ""}`}
            onClick={() => applyPreset("65601")}
          >
            Módulo 65536 (65601 → "A")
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
            Unidades UTF-16: <code>{evalState.entries.length}</code> · Cadena construida: <code>"{evalState.built}"</code>
          </div>

          <div className="fcc-units-row">
            {evalState.entries.length > 0 ? (
              evalState.entries.map((item) => (
                <div key={item.index} className="fcc-unit-cell built">
                  <span className="fe-step-badge">{item.unit16}</span>
                  <span className="fcc-unit-idx">{item.hex}</span>
                  <span className="fcc-unit-val">{item.ch === " " ? "␣" : item.ch}</span>
                </div>
              ))
            ) : (
              <span className="muted">Sin unidades → retorna <code>""</code></span>
            )}
          </div>

          <div className="fcc-controls-bar">
            <label className="muted" htmlFor="fcc-codes"><code>códigos (separados por coma)</code>:</label>
            <input
              id="fcc-codes"
              type="text"
              className="fcc-text-input"
              value={codesInput}
              onChange={(e) => setCodesInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.built.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 String creado por String.fromCharCode()</div>
          <div className="pop-return-value">
            "{evalState.built}"
          </div>
          <div className="pop-return-type">
            Método estático de <code>String</code>: construye y retorna una nueva cadena a partir de unidades UTF-16.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("72, 111, 108, 97")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">unidades</span>
          <motion.span key={String(evalState.entries.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.entries.length}
          </motion.span>
          <span className="state-desc">Códigos procesados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.built.length}</span>
          <span className="state-desc">Unidades en el string final.</span>
        </div>
        <div className="state-card">
          <span className="state-label">alcance</span>
          <span className="state-value">UTF-16</span>
          <span className="state-desc">Valores de 16 bits (0..65535).</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo</span>
          <span className="state-value state-badge fcc-ok">⚡ ESTÁTICO</span>
          <span className="state-desc">Se llama en String, no en instancia.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer secuencia de números", line: "// Recibe cero, uno o más argumentos numéricos" },
  { tag: "paso 2 · truncar y reducir a 16 bits", line: "// Convierte cada número a unidad de código UTF-16 (módulo 65536)" },
  { tag: "paso 3 · concatenar unidades en orden", line: "// Une las unidades de 16 bits en una nueva cadena" },
  { tag: "paso 4 · retornar nuevo string", line: "return String.fromCharCode(...nums); // devuelve string" },
];

function StringFromCharCodeExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["fc1", "fc2", "fc3", "fc4"];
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
      id: "fc1", type: "fromCharCodeFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER ARGUMENTOS", title: "num1, num2, ...", desc: "Acepta 0 o más números", color: "#38bdf8", state: stateOf("fc1") },
    },
    {
      id: "fc2", type: "fromCharCodeFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · AJUSTAR A 16 BITS", title: "Unidad UTF-16", desc: "Entero módulo 65536", color: "#fbbf24", state: stateOf("fc2") },
    },
    {
      id: "fc3", type: "fromCharCodeFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ENSAMBLAR TEXTO", title: "Concatenar unidades", desc: "Forma la secuencia de texto", color: "#4ade80", state: stateOf("fc3") },
    },
    {
      id: "fc4", type: "fromCharCodeFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return String", desc: "Nueva cadena creada", color: "#c084fc", state: stateOf("fc4") },
    },
  ];

  const edges = [
    ["fc1", "fc2", "valores numéricos"],
    ["fc2", "fc3", "unidades UTF-16"],
    ["fc3", "fc4", "cadena construida"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.fromCharCode()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera String.fromCharCode()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · String.fromCharCode() crea un string a partir de unidades UTF-16"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSTRUCCIÓN DE STRING
   ══════════════════════════════════════════════ */
function StringFromCharCodeBuildDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const inputCodes = "68, 66";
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
          <Play size={14} /> {phase === "running" ? "Construyendo…" : "Ejecutar String.fromCharCode(68, 66)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔢 UNIDADES UTF-16</span>
            <span className="mut-side-title">argumentos numéricos</span>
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
          <span className="mut-arrow-label">fromCharCode()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '"DB"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar String.fromCharCode(68, 66) para ver el resultado."}
        {phase === "running" && "⚙️ Convirtiendo códigos 68 y 66 en caracteres..."}
        {phase === "done" && '✅ String.fromCharCode(68, 66) devolvió el nuevo string "DB".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log(String.fromCharCode(65));',
    question: "¿Qué devuelve `String.fromCharCode(65)`?",
    hint: "El código de unidad UTF-16 65 corresponde a la letra mayúscula 'A'.",
    options: [
      { text: '"A"', correct: true, feedback: "✅ El código 65 corresponde al carácter \"A\"." },
      { text: "65", correct: false, feedback: "❌ Devuelve un string (\"A\"), no el número 65." },
      { text: '"a"', correct: false, feedback: "❌ \"a\" minúscula corresponde al código 97." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el string \"A\"." },
    ],
    explanation: "`String.fromCharCode(65)` devuelve `\"A\"`.",
  },
  {
    code: 'console.log(String.fromCharCode(72, 105));',
    question: "¿Qué devuelve `String.fromCharCode(72, 105)` con varios argumentos?",
    hint: "72 es 'H' y 105 es 'i'; concatena ambos caracteres en orden.",
    options: [
      { text: '"Hi"', correct: true, feedback: "✅ 72 → \"H\" y 105 → \"i\", unidos forman \"Hi\"." },
      { text: '["H", "i"]', correct: false, feedback: "❌ Devuelve un string concatenado (\"Hi\"), no un array." },
      { text: "177", correct: false, feedback: "❌ No suma los números; los convierte en caracteres." },
      { text: '"H"', correct: false, feedback: "❌ Procesa todos los argumentos pasados." },
    ],
    explanation: "`String.fromCharCode(72, 105)` construye y devuelve `\"Hi\"`.",
  },
  {
    code: 'console.log(String.fromCharCode());',
    question: "⚠️ Caso trampa: se llama `String.fromCharCode()` sin argumentos. ¿Qué devuelve?",
    hint: "Sin argumentos, no hay unidades de código que agregar y retorna una cadena vacía.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sin argumentos devuelve un string vacío \"\"." },
      { text: "undefined", correct: false, feedback: "❌ No devuelve undefined; retorna \"\"." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un string vacío." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\"." },
    ],
    explanation: "`String.fromCharCode()` sin argumentos devuelve `\"\"`.",
  },
  {
    code: 'console.log(String.fromCharCode(65 + 65536));',
    question: "⚠️ Caso trampa: `fromCharCode()` trabaja con unidades UTF-16 de 16 bits (módulo 65536). ¿Qué devuelve `String.fromCharCode(65 + 65536)`?",
    hint: "65536 equivale a 0 en aritmética de 16 bits; queda 65 ('A').",
    options: [
      { text: '"A"', correct: true, feedback: "✅ Al reducirse a 16 bits (módulo 65536), queda 65 → \"A\"." },
      { text: '"🚀"', correct: false, feedback: "❌ fromCharCode() no codifica puntos de código > 0xFFFF directamente; usa fromCodePoint()." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError; trunca/reduce a 16 bits." },
      { text: '""', correct: false, feedback: "❌ Devuelve \"A\"." },
    ],
    explanation: "`String.fromCharCode()` toma unidades de 16 bits (módulo `65536`), por lo que `65 + 65536` equivale a `65` (`\"A\"`).",
  },
  {
    code: 'console.log(typeof String.fromCharCode(99));',
    question: "¿Qué tipo devuelve `typeof String.fromCharCode(99)`?",
    hint: "Es un método constructor de cadenas y siempre devuelve un string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado siempre es de tipo \"string\"." },
      { text: '"number"', correct: false, feedback: "❌ Recibe números, pero devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`String.fromCharCode()` retorna un `string`.",
  },
  {
    code: 'console.log(String.fromCharCode(97, 98, 99).length);',
    question: "¿Cuál es la longitud de `String.fromCharCode(97, 98, 99)`?",
    hint: "97 ('a'), 98 ('b') y 99 ('c') forman \"abc\", que tiene 3 caracteres.",
    options: [
      { text: "3", correct: true, feedback: "✅ \"abc\" tiene longitud 3." },
      { text: "97", correct: false, feedback: "❌ La longitud es la cantidad de unidades en el string (3)." },
      { text: "2", correct: false, feedback: "❌ Son tres argumentos: \"abc\"." },
      { text: "0", correct: false, feedback: "❌ Tiene 3 caracteres." },
    ],
    explanation: "`String.fromCharCode(97, 98, 99)` devuelve `\"abc\"` (`length === 3`).",
  },
  {
    code: 'console.log(String.fromCharCode(48));',
    question: "¿Qué devuelve `String.fromCharCode(48)`?",
    hint: "El código 48 corresponde al carácter dígito '0'.",
    options: [
      { text: '"0"', correct: true, feedback: "✅ 48 es el código del carácter \"0\"." },
      { text: "0", correct: false, feedback: "❌ Devuelve el string \"0\", no el número 0." },
      { text: '"A"', correct: false, feedback: "❌ \"A\" es 65." },
      { text: '""', correct: false, feedback: "❌ Devuelve \"0\"." },
    ],
    explanation: "`String.fromCharCode(48)` devuelve el string `\"0\"`.",
  },
  {
    code: 'console.log(String.fromCharCode("66".charCodeAt(0)));',
    question: "¿Qué devuelve `String.fromCharCode(\"66\".charCodeAt(0))`?",
    hint: "\"66\".charCodeAt(0) es 54 ('6'), no 66.",
    options: [
      { text: '"6"', correct: true, feedback: "✅ El primer carácter de \"66\" es '6' (código 54), y fromCharCode(54) es \"6\"." },
      { text: '"B"', correct: false, feedback: "❌ \"66\".charCodeAt(0) lee el carácter '6' (54), no el número 66." },
      { text: '"66"', correct: false, feedback: "❌ charCodeAt(0) lee solo el primer carácter ('6')." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve \"6\"." },
    ],
    explanation: "`\"66\".charCodeAt(0)` es `54` (`\"6\"`), y `String.fromCharCode(54)` retorna `\"6\"`.",
  },
  {
    code: 'const nums = [74, 83];\nconsole.log(String.fromCharCode(...nums));',
    question: "¿Qué devuelve `String.fromCharCode(...[74, 83])` usando spread?",
    hint: "74 es 'J' y 83 es 'S'.",
    options: [
      { text: '"JS"', correct: true, feedback: "✅ 74 → \"J\" y 83 → \"S\" → \"JS\"." },
      { text: '[74, 83]', correct: false, feedback: "❌ Devuelve el string \"JS\", no el array." },
      { text: '"SJ"', correct: false, feedback: "❌ Respeta el orden de los elementos: primero 74 ('J') y luego 83 ('S')." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"JS\"." },
    ],
    explanation: "Con spread `...nums`, pasa `74, 83` como argumentos y devuelve `\"JS\"`.",
  },
  {
    code: 'console.log(String.fromCharCode(100));',
    question: "¿Qué devuelve `String.fromCharCode(100)`?",
    hint: "97 es 'a', 98 es 'b', 99 es 'c', 100 es 'd'.",
    options: [
      { text: '"d"', correct: true, feedback: "✅ El código 100 corresponde a \"d\"." },
      { text: '"D"', correct: false, feedback: "❌ \"D\" mayúscula es 68; 100 es \"d\" minúscula." },
      { text: "100", correct: false, feedback: "❌ Devuelve el string \"d\"." },
      { text: '"c"', correct: false, feedback: "❌ \"c\" es 99." },
    ],
    explanation: "`String.fromCharCode(100)` devuelve `\"d\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.fromCharCode(): unidades UTF-16, múltiples argumentos, módulo 65536 y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que String.fromCharCode() es un método estático de String que construye una cadena a partir de unidades UTF-16." };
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

function StringFromCharCodeChallenge() {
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
  fromCharCode: {
    emoji: "⚡",
    title: "String.fromCharCode()",
    desc: "crea un string a partir de una secuencia de unidades UTF-16",
    color: "#38bdf8",
    code: 'console.log(String.fromCharCode(72, 111, 108, 97)); // "Hola"',
    role: "Centro de esta página: método estático de String que construye y retorna una nueva cadena a partir de valores numéricos de unidades de código UTF-16.",
    extremo: "CONSTRUCTOR ESTÁTICO UTF-16",
    accion: "CREA STRING DESDE CÓDIGOS",
    retorno: "string",
    muta: "NO (crea un string nuevo)",
    costo: "O(n)",
  },
  charCodeAt: {
    emoji: "🧮",
    title: "charCodeAt()",
    desc: "dirección inversa: lee la unidad UTF-16 de 16 bits en un índice",
    color: "#4ade80",
    code: 'console.log("Hola".charCodeAt(0)); // 72',
    role: "Operación inversa sobre instancia: charCodeAt() lee la unidad de código UTF-16 de un string existente; String.fromCharCode() construye un string desde esos códigos.",
    extremo: "LECTURA DE UNIDAD UTF-16",
    accion: "LEE CÓDIGO EN ÍNDICE",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
  fromCodePoint: {
    emoji: "🌐",
    title: "String.fromCodePoint()",
    desc: "crea un string desde puntos de código Unicode completos (incluye > 0xFFFF)",
    color: "#fbbf24",
    code: 'console.log(String.fromCodePoint(128640)); // "🚀"',
    role: "Puntos de código Unicode completos: String.fromCodePoint() admite puntos de código por encima de 65535 (como emojis), mientras String.fromCharCode() opera sobre unidades UTF-16.",
    extremo: "PUNTO DE CÓDIGO COMPLETO",
    accion: "CREA STRING DESDE CODE POINT",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "lee el punto de código Unicode en una posición del string",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Lectura de punto de código: codePointAt() obtiene el punto de código numérico de una posición en un string, complementando a String.fromCodePoint().",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringFromCharCodeConceptMap() {
  const [selected, setSelected] = useState("fromCharCode");

  const positions = {
    fromCharCode: { x: 330, y: 170 },
    charCodeAt: { x: 40, y: 20 },
    fromCodePoint: { x: 620, y: 20 },
    codePointAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "fromCharCodeConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-cca", target: "charCodeAt", sh: "l", th: "b", label: "construir vs leer unidad UTF-16", color: "#4ade80", animated: true },
    { id: "e-fcp", target: "fromCodePoint", sh: "r", th: "b", label: "unidades 16-bit vs code points", color: "#fbbf24" },
    { id: "e-cpa", target: "codePointAt", sh: "b", th: "t", label: "síntesis de string vs lectura", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "fromCharCode",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "fromCharCode" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-fromcharcode") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-fromcharcode", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.fromCharCode() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringFromCharCodePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⚡</div>
        <div>
          <span className="push-hero-badge">📄 String (estático)</span>
          <h1 className="push-hero-title">String.fromCharCode()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.fromCharCode()</code> es un método estático de <code>String</code> que devuelve una nueva cadena creada a partir de una secuencia de valores de unidades de código UTF-16.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático (se invoca sobre <code>String</code>, no sobre una instancia de string) que toma números y los interpreta como unidades de código UTF-16 de 16 bits para formar una cadena de texto.
        </p>
        <CodeBlock code={'console.log(String.fromCharCode(72, 79, 76, 65)); // "HOLA"\nconsole.log(String.fromCharCode()); // ""'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Generar caracteres o cadenas a partir de códigos numéricos de unidades UTF-16.</li>
          <li>Reconstruir texto desde secuencias numéricas de códigos (por ejemplo, inverso de <code>charCodeAt()</code>).</li>
          <li>Crear cadenas de forma limpia y estática sin depender de un string previo.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>String.fromCharCode(num1, num2, ..., numN)</code> acepta cero o más números. Convierte cada argumento a un entero de 16 bits sin signo (<code>0</code> a <code>65535</code>, reduciendo módulo <code>2¹⁶</code>), arma la secuencia de unidades UTF-16 en el orden recibido y devuelve un nuevo <code>String</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>num1, ..., numN</code> (opcional): números que representan unidades de código UTF-16 (valores entre <code>0</code> y <code>65535</code>; números mayores se reducen módulo <code>2¹⁶</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nueva cadena)</p>
            <p className="param-note">
              Devuelve una cadena formada por las unidades UTF-16 indicadas, o <code>""</code> si no se pasan argumentos.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de unidades + Simulador de estado</h3>
        <p className="muted">
          Ingresá códigos numéricos separados por coma (o usá los presets) para ver cómo <code>String.fromCharCode()</code> arma el string.
        </p>
        <StringFromCharCodeSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringFromCharCodeExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de construcción del string</h3>
        <StringFromCharCodeBuildDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear un string desde códigos ASCII / UTF-16</h4>
            <CodeBlock code={'console.log(String.fromCharCode(65, 66, 67)); // "ABC"'} />
          </div>
          <div className="example-item">
            <h4>2. Llamada sin argumentos</h4>
            <CodeBlock code={'console.log(String.fromCharCode()); // ""'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que un número mayor a 65535 actúe como code point directo</h4>
            <CodeBlock code={'// String.fromCharCode(128640) no devuelve "🚀" directamente; usa unidades de 16 bits (para code points usá String.fromCodePoint)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre un string en lugar de String</strong>
              <code>fromCharCode()</code> es un método estático de <code>String</code> (<code>String.fromCharCode(...)</code>), no de instancias de string.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir unidad UTF-16 (16 bits) con punto de código completo</strong>
              Valores fuera de 16 bits se reducen módulo <code>65536</code>; para puntos de código completos usá <code>String.fromCodePoint()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que sin argumentos devuelva undefined</strong>
              <code>String.fromCharCode()</code> sin argumentos devuelve una cadena vacía <code>""</code>.
            </div>
          </div>
        </div>

        <StringFromCharCodeChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Generación programática de caracteres:</strong> construir secuencias de letras o símbolos a partir de rangos numéricos.</li>
          <li><Briefcase size={14} /> <strong>Reconstrucción de cadenas:</strong> convertir secuencias numéricas de unidades UTF-16 de vuelta en texto.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y herramientas de codificación:</strong> inspeccionar cómo se representan los códigos de 16 bits en JavaScript.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringFromCharCodeConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>String.fromCharCode(...)</code> es como <strong>armar una palabra eligiendo fichas de 16 bits según su número de catálogo y pegándolas en fila</strong>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/fromCharCode" target="_blank" rel="noreferrer">
              String.fromCharCode()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/fromCodePoint" target="_blank" rel="noreferrer">
              String.fromCodePoint()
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
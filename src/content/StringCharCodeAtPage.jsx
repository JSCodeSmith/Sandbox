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
import "./StringCharCodeAtPage.css";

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
function CharCodeAtFlowNode({ data }) {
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

function CharCodeAtConceptNode({ data }) {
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

const nodeTypes = { charCodeAtFlow: CharCodeAtFlowNode, charCodeAtConcept: CharCodeAtConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeCharCodeAt(rawStr, rawIndex) {
  const base = String(rawStr);
  const trimmedIdx = String(rawIndex).trim();
  const parsed = trimmedIdx === "" ? 0 : Number(trimmedIdx);
  const indexInt = Number.isNaN(parsed) ? 0 : Math.trunc(parsed);

  const inRange = indexInt >= 0 && indexInt < base.length;
  const code = inRange ? base.charCodeAt(indexInt) : NaN;
  const ch = inRange ? base[indexInt] : null;
  const hex = inRange ? `0x${code.toString(16).toUpperCase().padStart(4, "0")}` : "—";

  return {
    base,
    indexInt,
    inRange,
    code,
    ch,
    hex,
    reason: inRange
      ? `En el índice ${indexInt} está "${ch === " " ? "␣" : ch}" → unidad de código UTF-16: ${code} (${hex}).`
      : `El índice ${indexInt} está fuera de [0, ${Math.max(base.length - 1, 0)}]: charCodeAt() devuelve NaN (no acepta negativos).`,
  };
}

function StringCharCodeAtSimulator() {
  const [textInput, setTextInput] = useState("ABCaz0");
  const [indexInput, setIndexInput] = useState("0");

  const evalState = computeCharCodeAt(textInput, indexInput);

  const applyPreset = (txt, idx) => {
    setTextInput(txt);
    setIndexInput(String(idx));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "ABCaz0" && indexInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("ABCaz0", 0)}
          >
            "A" → 65
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABCaz0" && indexInput === "3" ? "active" : ""}`}
            onClick={() => applyPreset("ABCaz0", 3)}
          >
            "a" → 97
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABCaz0" && indexInput === "5" ? "active" : ""}`}
            onClick={() => applyPreset("ABCaz0", 5)}
          >
            "0" → 48
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABCaz0" && indexInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("ABCaz0", -1)}
          >
            Índice -1 → NaN
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> (longitud {evalState.base.length}) · Índice consultado: <code>{evalState.indexInt}</code>
          </div>

          <div className="cca-chars-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((ch, idx) => {
                const isSel = evalState.inRange && idx === evalState.indexInt;
                return (
                  <div
                    key={idx}
                    className={`cca-char-cell ${isSel ? "selected" : ""}`}
                  >
                    {isSel && <span className="fe-step-badge">leído</span>}
                    <span className="cca-char-idx">{idx}</span>
                    <span className="cca-char-val">{ch === " " ? "␣" : ch}</span>
                    <span className="cca-char-code">{ch.charCodeAt(0)}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="cca-controls-bar">
            <label className="muted" htmlFor="cca-str"><code>str</code>:</label>
            <input
              id="cca-str"
              type="text"
              className="cca-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="cca-idx"><code>index</code>:</label>
            <input
              id="cca-idx"
              type="number"
              className="cca-num-input"
              value={indexInput}
              onChange={(e) => setIndexInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.inRange ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado por charCodeAt()</div>
          <div className="pop-return-value">
            {evalState.inRange ? String(evalState.code) : "NaN"}
          </div>
          <div className="pop-return-type">
            {evalState.inRange
              ? `Unidad UTF-16 (${evalState.hex}) para "${evalState.ch === " " ? " " : evalState.ch}".`
              : "Fuera de rango: retorna NaN y no muta el string."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("ABCaz0", 0)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">código UTF-16</span>
          <motion.span key={String(evalState.code)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.inRange ? evalState.code : "NaN"}
          </motion.span>
          <span className="state-desc">Entero entre 0 y 65535 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">hexadecimal</span>
          <span className="state-value">{evalState.hex}</span>
          <span className="state-desc">Representación en base 16.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">índice</span>
          <span className={`state-value state-badge ${evalState.inRange ? "cca-ok" : "cca-nan"}`}>
            {evalState.inRange ? "🟡 EN RANGO" : "🔴 FUERA DE RANGO"}
          </span>
          <span className="state-desc">{evalState.inRange ? "Índice válido." : "Retorna NaN."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir index a entero", line: "// Convierte index a entero (por defecto 0 si se omite)" },
  { tag: "paso 2 · validar rango [0, length - 1]", line: "// Si index < 0 o index >= str.length, devuelve NaN" },
  { tag: "paso 3 · leer unidad de código UTF-16", line: "// Obtiene el número de 16 bits (0..65535) en esa posición" },
  { tag: "paso 4 · retornar número o NaN", line: "return codeUnit; // nunca muta el string original" },
];

function StringCharCodeAtExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["cc1", "cc2", "cc3", "cc4"];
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
      id: "cc1", type: "charCodeAtFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · NORMALIZAR ÍNDICE", title: "Convertir index", desc: "Entero (0 si se omite)", color: "#38bdf8", state: stateOf("cc1") },
    },
    {
      id: "cc2", type: "charCodeAtFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · COMPROBAR LÍMITES", title: "Verificar 0 <= idx < len", desc: "Fuera de rango → NaN", color: "#f87171", state: stateOf("cc2") },
    },
    {
      id: "cc3", type: "charCodeAtFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LECTURA UTF-16", title: "Obtener unidad 16 bits", desc: "Valor numérico (0–65535)", color: "#fbbf24", state: stateOf("cc3") },
    },
    {
      id: "cc4", type: "charCodeAtFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO NUMÉRICO", title: "return number | NaN", desc: "Original permanece intacto", color: "#4ade80", state: stateOf("cc4") },
    },
  ];

  const edges = [
    ["cc1", "cc2", "índice entero"],
    ["cc2", "cc3", "en rango"],
    ["cc3", "cc4", "código UTF-16"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.charCodeAt()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera charCodeAt()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · charCodeAt() retorna código UTF-16 o NaN"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringCharCodeAtMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "HOLA";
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : 'Ejecutar "HOLA".charCodeAt(0)'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 STRING INMUTABLE</span>
            <span className="mut-side-title">cadena original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">charCodeAt(0)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 CÓDIGO UTF-16" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "72" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "HOLA".charCodeAt(0) para ver el código de "H".'}
        {phase === "running" && "⚙️ Leyendo unidad de código UTF-16 en el índice 0..."}
        {phase === "done" && '✅ El string original sigue siendo "HOLA" y charCodeAt(0) devolvió 72 (código ASCII/UTF-16 de "H").'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("ABC".charCodeAt(0));',
    question: "¿Qué devuelve `\"ABC\".charCodeAt(0)`?",
    hint: "El carácter 'A' en ASCII/UTF-16 tiene código 65.",
    options: [
      { text: "65", correct: true, feedback: "✅ 'A' corresponde al código 65." },
      { text: '"A"', correct: false, feedback: "❌ charCodeAt() devuelve el número de código UTF-16, no el carácter." },
      { text: "97", correct: false, feedback: "❌ 97 es el código de 'a' minúscula." },
      { text: "48", correct: false, feedback: "❌ 48 es el código de '0'." },
    ],
    explanation: "`charCodeAt(0)` devuelve la unidad de código UTF-16 de `'A'`, que es `65`.",
  },
  {
    code: 'console.log("abc".charCodeAt(0));',
    question: "¿Qué devuelve `\"abc\".charCodeAt(0)`?",
    hint: "'a' minúscula tiene código 97 (32 unidades más que 'A').",
    options: [
      { text: "97", correct: true, feedback: "✅ 'a' minúscula tiene código 97." },
      { text: "65", correct: false, feedback: "❌ 65 corresponde a 'A' mayúscula." },
      { text: "98", correct: false, feedback: "❌ 98 es 'b'." },
      { text: '"a"', correct: false, feedback: "❌ Retorna un número, no el carácter." },
    ],
    explanation: "La unidad de código UTF-16 de `'a'` es `97`.",
  },
  {
    code: 'console.log("hola".charCodeAt(-1));',
    question: "⚠️ Caso trampa: a diferencia de `at(-1)`, ¿qué devuelve `\"hola\".charCodeAt(-1)`?",
    hint: "charCodeAt() NO soporta índices negativos; cualquier índice < 0 está fuera de rango.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ charCodeAt() no acepta negativos y retorna NaN." },
      { text: "97", correct: false, feedback: "❌ No indexa desde el final como at(-1); retorna NaN." },
      { text: "-1", correct: false, feedback: "❌ Fuera de rango devuelve NaN, no -1." },
      { text: "undefined", correct: false, feedback: "❌ charCodeAt() devuelve NaN cuando el índice está fuera de rango." },
    ],
    explanation: "Si el índice es negativo o mayor/igual a `length`, `charCodeAt()` devuelve `NaN`.",
  },
  {
    code: 'console.log("hola".charCodeAt(10));',
    question: "¿Qué devuelve `\"hola\".charCodeAt(10)` cuando el índice supera la longitud?",
    hint: "\"hola\" tiene índices 0 a 3; el índice 10 está fuera de rango.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Índice fuera de rango → NaN." },
      { text: "undefined", correct: false, feedback: "❌ Retorna NaN, no undefined." },
      { text: "-1", correct: false, feedback: "❌ Retorna NaN." },
      { text: "0", correct: false, feedback: "❌ Retorna NaN." },
    ],
    explanation: "Un índice fuera de `[0, str.length - 1]` hace que `charCodeAt()` retorne `NaN`.",
  },
  {
    code: 'console.log("JS".charCodeAt());',
    question: "¿Qué devuelve `\"JS\".charCodeAt()` si se omite el argumento `index`?",
    hint: "Cuando se omite index, el valor por defecto es 0.",
    options: [
      { text: "74", correct: true, feedback: "✅ Sin argumento toma el índice 0 ('J'), cuyo código es 74." },
      { text: "83", correct: false, feedback: "❌ 83 es el código de 'S' (índice 1)." },
      { text: "NaN", correct: false, feedback: "❌ Omitir index equivale a pasar 0." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 74." },
    ],
    explanation: "Si no pasás `index`, `charCodeAt()` evalúa en el índice `0`.",
  },
  {
    code: 'console.log("019".charCodeAt(0));',
    question: "¿Qué devuelve `\"019\".charCodeAt(0)` sobre el carácter `'0'`?",
    hint: "El carácter '0' tiene código ASCII/UTF-16 48.",
    options: [
      { text: "48", correct: true, feedback: "✅ El código del carácter '0' es 48." },
      { text: "0", correct: false, feedback: "❌ 0 es el valor numérico del dígito, no su código de carácter." },
      { text: "49", correct: false, feedback: "❌ 49 es el código de '1'." },
      { text: "57", correct: false, feedback: "❌ 57 es el código de '9'." },
    ],
    explanation: "El carácter `'0'` equivale al código `48` (y `'9'` al `57`).",
  },
  {
    code: 'console.log(String.fromCharCode("Z".charCodeAt(0)));',
    question: "¿Qué devuelve `String.fromCharCode(\"Z\".charCodeAt(0))`?",
    hint: "charCodeAt(0) obtiene el código de 'Z' (90) y String.fromCharCode(90) lo convierte de vuelta a \"Z\".",
    options: [
      { text: '"Z"', correct: true, feedback: "✅ 90 → String.fromCharCode(90) → \"Z\"." },
      { text: "90", correct: false, feedback: "❌ String.fromCharCode() devuelve un string, no el número." },
      { text: '"z"', correct: false, feedback: "❌ 'Z' es mayúscula (90); 'z' es 122." },
      { text: "NaN", correct: false, feedback: "❌ Ambos métodos son válidos." },
    ],
    explanation: "`charCodeAt()` lee el código UTF-16 y `String.fromCharCode()` construye el carácter a partir de ese código.",
  },
  {
    code: 'console.log(" ".charCodeAt(0));',
    question: "¿Qué devuelve `\" \".charCodeAt(0)` para un espacio en blanco simple?",
    hint: "El carácter de espacio ' ' tiene código ASCII/UTF-16 32.",
    options: [
      { text: "32", correct: true, feedback: "✅ El espacio ' ' corresponde al código 32." },
      { text: "0", correct: false, feedback: "❌ El código del espacio es 32." },
      { text: "10", correct: false, feedback: "❌ 10 es salto de línea (\\n)." },
      { text: "NaN", correct: false, feedback: "❌ Existe carácter en el índice 0." },
    ],
    explanation: "El espacio en blanco `' '` tiene código `32`.",
  },
  {
    code: 'console.log("AB".charCodeAt(1.9));',
    question: "⚠️ Caso trampa: el índice es decimal (`1.9`). ¿Qué hace `\"AB\".charCodeAt(1.9)`?",
    hint: "El índice se convierte a entero truncando la parte decimal (1.9 → 1).",
    options: [
      { text: "66", correct: true, feedback: "✅ 1.9 se trunca al índice 1 ('B'), cuyo código es 66." },
      { text: "65", correct: false, feedback: "❌ No redondea hacia abajo a 0; trunca a 1 ('B' = 66)." },
      { text: "NaN", correct: false, feedback: "❌ 1.9 es un número válido y se convierte al entero 1." },
      { text: "67", correct: false, feedback: "❌ 67 sería 'C'." },
    ],
    explanation: "`charCodeAt()` convierte el índice a entero hacia cero (`1.9` → `1` → `'B'` → `66`).",
  },
  {
    code: 'console.log(typeof "A".charCodeAt(0));',
    question: "¿Qué tipo devuelve `typeof \"A\".charCodeAt(0)`?",
    hint: "charCodeAt() retorna un número (unidad de código UTF-16).",
    options: [
      { text: '"number"', correct: true, feedback: "✅ charCodeAt() retorna un valor de tipo \"number\"." },
      { text: '"string"', correct: false, feedback: "❌ Retorna un número, no un string." },
      { text: '"bigint"', correct: false, feedback: "❌ Retorna number estándar." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un número." },
    ],
    explanation: "`charCodeAt()` siempre retorna un `number` (entero de 16 bits o `NaN`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.charCodeAt(): códigos UTF-16, fuera de rango (NaN), decimales y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que charCodeAt() retorna el código UTF-16 (number) o NaN si el índice está fuera de rango." };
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

function StringCharCodeAtChallenge() {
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
  charCodeAt: {
    emoji: "🔢",
    title: "charCodeAt()",
    desc: "devuelve unidad de código UTF-16 (o NaN)",
    color: "#fbbf24",
    code: 'console.log("ABC".charCodeAt(1)); // 66',
    role: "Centro de esta página: devuelve un entero (0–65535) con la unidad de código UTF-16 del carácter en index, o NaN si el índice está fuera de rango.",
    extremo: "CÓDIGO NUMÉRICO UTF-16",
    accion: "LEE CÓDIGO POR ÍNDICE",
    retorno: "number | NaN",
    muta: "NO (strings inmutables)",
    costo: "O(1)",
  },
  at: {
    emoji: "🎯",
    title: "at()",
    desc: "devuelve el carácter (string) con soporte negativo",
    color: "#4ade80",
    code: 'console.log("ABC".at(-1)); // "C"',
    role: "Carácter vs código: at() devuelve el string del carácter (y soporta índices negativos), mientras charCodeAt() devuelve su código numérico UTF-16.",
    extremo: "CARÁCTER COMO STRING",
    accion: "LEE CARÁCTER (+ / -)",
    retorno: "string | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "busca índice de una subcadena",
    color: "#38bdf8",
    code: 'console.log("ABC".indexOf("B")); // 1',
    role: "Dirección inversa: indexOf() encuentra el índice a partir de un texto, mientras charCodeAt() lee el código numérico a partir de un índice.",
    extremo: "BÚSQUEDA POR TEXTO",
    accion: "DEVUELVE ÍNDICE",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae una subcadena entre índices",
    color: "#c084fc",
    code: 'console.log("ABC".slice(0, 2)); // "AB"',
    role: "Rango vs posición única: slice() devuelve un nuevo string con un tramo de caracteres, mientras charCodeAt() inspecciona una sola posición.",
    extremo: "EXTRACCIÓN DE RANGO",
    accion: "CORTA SUBCADENA",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
};

function StringCharCodeAtConceptMap() {
  const [selected, setSelected] = useState("charCodeAt");

  const positions = {
    charCodeAt: { x: 330, y: 170 },
    at: { x: 40, y: 20 },
    indexOf: { x: 620, y: 20 },
    slice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "charCodeAtConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-at", target: "at", sh: "l", th: "b", label: "código UTF-16 vs carácter", color: "#4ade80", animated: true },
    { id: "e-io", target: "indexOf", sh: "r", th: "b", label: "índice → código vs texto → índice", color: "#38bdf8" },
    { id: "e-sl", target: "slice", sh: "b", th: "t", label: "1 código vs tramo de texto", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "charCodeAt",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "charCodeAt" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-charcodeat") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-charcodeat", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.charCodeAt() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringCharCodeAtPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔢</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.charCodeAt()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.charCodeAt()</code> es un método de cadenas de texto que devuelve un número entero entre <code>0</code> y <code>65535</code> que representa la unidad de código UTF-16 en el índice especificado, o <code>NaN</code> si el índice está fuera del rango válido (<code>index &lt; 0</code> o <code>index &gt;= str.length</code>), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una consulta posicional de bajo nivel sobre la representación interna en UTF-16 de un string: en lugar de devolverte el carácter como texto, te entrega su código numérico de 16 bits.
        </p>
        <CodeBlock code={'const palabra = "Hola";\nconsole.log(palabra.charCodeAt(0)); // 72 ("H")\nconsole.log(palabra.charCodeAt(1)); // 111 ("o")'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar rangos numéricos de caracteres (por ejemplo, dígitos <code>"0"–"9"</code> o letras <code>"A"–"Z"</code>).</li>
          <li>Implementar algoritmos de hashing, codificación, cifrado o análisis carácter por carácter.</li>
          <li>Convertir o inspeccionar unidades de código UTF-16 en procesamiento de texto.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>charCodeAt(index)</code> convierte <code>index</code> a entero (<code>0</code> por defecto si se omite). Si el índice está dentro de <code>[0, str.length - 1]</code>, devuelve la unidad de código UTF-16 como <code>number</code>; si está fuera de rango, devuelve <code>NaN</code>. Nunca muta la cadena original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>index</code> (opcional): índice entero basado en 0 del carácter a consultar (por defecto <code>0</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code> (unidad UTF-16 o <code>NaN</code>)</p>
            <p className="param-note">
              Devuelve un entero entre <code>0</code> y <code>65535</code>, o <code>NaN</code> si el índice está fuera de rango.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí un string y cambiá el índice (incluyendo valores negativos o mayores a la longitud) para ver su código UTF-16 o <code>NaN</code>.
        </p>
        <StringCharCodeAtSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringCharCodeAtExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringCharCodeAtMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Obtener código UTF-16 de un carácter</h4>
            <CodeBlock code={'console.log("A".charCodeAt(0)); // 65'} />
          </div>
          <div className="example-item">
            <h4>2. Verificar si un carácter es un dígito ASCII ("0" a "9")</h4>
            <CodeBlock code={'const code = "7".charCodeAt(0);\nconsole.log(code >= 48 && code <= 57); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar indexación negativa como en at()</h4>
            <CodeBlock code={'// "abc".charCodeAt(-1) → NaN (no lee desde el final; usá str.charCodeAt(str.length - 1))'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar índices negativos esperando que cuenten desde el final</strong>
              <code>charCodeAt(-1)</code> retorna <code>NaN</code>; para el último carácter usá <code>str.length - 1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir unidad UTF-16 con punto de código completo en emojis/suplementarios</strong>
              Los caracteres fuera del plano BMP ocupan dos unidades UTF-16 (surrogate pair); para puntos de código completos existe <code>codePointAt()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que fuera de rango devuelve NaN</strong>
              Un índice mayor o igual a <code>str.length</code> o negativo produce <code>NaN</code>, lo que afecta comparaciones numéricas.
            </div>
          </div>
        </div>

        <StringCharCodeAtChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de rangos de caracteres:</strong> comprobar si un carácter cae dentro de un rango numérico de códigos.</li>
          <li><Briefcase size={14} /> <strong>Parsing y tokenización:</strong> inspeccionar caracteres de control o delimitadores a alta velocidad.</li>
          <li><Briefcase size={14} /> <strong>Algoritmos de texto y hashes:</strong> calcular valores numéricos acumulados a partir de los códigos de cada posición.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringCharCodeAtConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>charCodeAt(index)</code> es como <strong>mirar la ficha en la casilla <code>index</code> y anotar el número de catálogo en su reverso</strong> en lugar de copiar la ficha misma.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt" target="_blank" rel="noreferrer">
              String.prototype.charCodeAt()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/at" target="_blank" rel="noreferrer">
              String.prototype.at()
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
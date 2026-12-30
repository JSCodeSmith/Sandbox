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
import "./StringLengthPage.css";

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

const PRESETS = [
  { label: "Hola 🚀", value: "Hola 🚀" },
  { label: "Emojis 👨‍👩‍👧‍👦", value: "👨‍👩‍👧‍👦" },
  { label: "Vacío", value: "" },
  { label: "ASCII simple", value: "JavaScript" },
];

function buildUtf16Units(str) {
  return [...str].flatMap((ch) =>
    ch.length === 2
      ? [
          { unit: ch[0], code: `0x${ch.charCodeAt(0).toString(16).toUpperCase()}`, kind: "high surrogate", isSurrogate: true },
          { unit: ch[1], code: `0x${ch.charCodeAt(1).toString(16).toUpperCase()}`, kind: "low surrogate", isSurrogate: true },
        ]
      : [{ unit: ch, code: `0x${ch.charCodeAt(0).toString(16).toUpperCase()}`, kind: "BMP unit", isSurrogate: false }]
  );
}

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function StringLengthFlowNode({ data }) {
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

function StringLengthConceptNode({ data }) {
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

const nodeTypes = { slFlow: StringLengthFlowNode, slConcept: StringLengthConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
function StringLengthSimulator() {
  const [text, setText] = useState("Hola 🚀");
  const utf16Units = buildUtf16Units(text);
  const codePointCount = [...text].length;
  const surrogateCount = utf16Units.filter((u) => u.isSurrogate).length;
  const hasDiff = text.length !== codePointCount;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${text === p.value ? "active" : ""}`}
              onClick={() => setText(p.value)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Unidades de código UTF-16 · <code>str.length === {text.length}</code> · <code>[...str].length === {codePointCount}</code>
          </div>

          <input
            type="text"
            className="sl-input"
            value={text}
            onChange={(e) => setText(e.target.value)}
            placeholder="Escribí texto o pegá emojis..."
            aria-label="Texto para inspeccionar longitud"
          />

          <div className="sl-units-grid">
            {utf16Units.map((item, idx) => (
              <div key={idx} className={`sl-unit-cell ${item.isSurrogate ? "surrogate" : ""}`}>
                <span className="sl-unit-idx">idx {idx}</span>
                <span className="sl-unit-char">&quot;{item.unit === " " ? "␣" : item.unit}&quot;</span>
                <span className="sl-unit-code">{item.code}</span>
                <span className="sl-unit-kind">{item.kind}</span>
              </div>
            ))}
            {utf16Units.length === 0 && (
              <span className="muted">Cadena vacía (&quot;&quot;) · length === 0</span>
            )}
          </div>

          <div style={{ marginTop: 14 }}>
            <CodeBlock
              code={`const s = ${JSON.stringify(text)};\nconsole.log(s.length); // ${text.length}\nconsole.log([...s].length); // ${codePointCount}`}
            />
          </div>
        </div>

        <div className="pop-return has">
          <div className="pop-return-label">📏 Propiedad str.length (unidades UTF-16)</div>
          <div className="pop-return-value">{text.length}</div>
          <div className="pop-return-type">
            Cuenta unidades de código UTF-16 de 16 bits. Un carácter fuera del BMP (como 🚀) ocupa 2 unidades surrogate en <code>str.length</code>, pero cuenta como 1 elemento en <code>[...str]</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setText("Hola 🚀")}>
            <RotateCcw size={14} /> Restablecer &quot;Hola 🚀&quot;
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">str.length</span>
          <motion.span key={text.length} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {text.length}
          </motion.span>
          <span className="state-desc">Unidades UTF-16.</span>
        </div>
        <div className="state-card">
          <span className="state-label">[...str].length</span>
          <motion.span key={codePointCount} className="state-value" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {codePointCount}
          </motion.span>
          <span className="state-desc">Puntos de código.</span>
        </div>
        <div className="state-card">
          <span className="state-label">surrogates</span>
          <span className="state-value">{surrogateCount}</span>
          <span className="state-desc">Mitades de par sustituto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">comparación</span>
          <span className={`state-value state-badge ${hasDiff ? "sl-diff" : "sl-match"}`}>
            {hasDiff ? "🟡 DIFIEREN" : "🟢 IGUALES"}
          </span>
          <span className="state-desc">UTF-16 vs code points.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir cadena primitiva o String", line: 'const s = "Hola 🚀"; // cadena de texto' },
  { tag: "paso 2 · leer propiedad length", line: "const utf16Len = s.length; // cantidad de unidades UTF-16" },
  { tag: "paso 3 · comparar con puntos de código", line: "const cpLen = [...s].length; // cantidad de code points Unicode" },
  { tag: "paso 4 · recordar inmutabilidad de length", line: "s.length = 2; // en modo estricto lanza TypeError (es de solo lectura)" },
];

function StringLengthExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sl1", "sl2", "sl3", "sl4"];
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
      id: "sl1", type: "slFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ENTRADA", title: "Cadena de caracteres", desc: "Primitiva string o instancia String", color: "#38bdf8", state: stateOf("sl1") },
    },
    {
      id: "sl2", type: "slFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROPIEDAD", title: "str.length", desc: "Devuelve unidades de código UTF-16", color: "#fbbf24", state: stateOf("sl2") },
    },
    {
      id: "sl3", type: "slFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PUNTOS DE CÓDIGO", title: "[...str].length", desc: "Itera por code points Unicode", color: "#c084fc", state: stateOf("sl3") },
    },
    {
      id: "sl4", type: "slFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · SOLO LECTURA", title: "No mutable por asignación", desc: "Asignar length falla en strict mode", color: "#4ade80", state: stateOf("sl4") },
    },
  ];

  const edges = [
    ["sl1", "sl2", "lee unidades UTF-16"],
    ["sl2", "sl3", "contrasta con code points"],
    ["sl3", "sl4", "propiedad de solo lectura"],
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
          <div className="exec-code-header">🖥️ Lógica de String.prototype.length</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo evalúa length una cadena."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · str.length mide unidades UTF-16 y es de solo lectura"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA COMPARATIVO: str.length vs [...str].length
   ══════════════════════════════════════════════ */
function StringLengthCompareDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Comparando…" : 'Evaluar con "🚀"'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔤 CADENA</span>
            <span className="mut-side-title">&quot;🚀&quot; (1 emoji)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 16 }}>🚀</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">length</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📏 RESULTADOS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">UTF-16 vs code points</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">str.length / [...str].length</span>
            <span className="pop-extracted-value" style={{ fontSize: 14, color: done ? "#4ade80" : undefined }}>
              {done ? '"🚀".length === 2 · [..."🚀"].length === 1' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar con "🚀" para comparar unidades UTF-16 frente a puntos de código.'}
        {phase === "running" && "⚙️ Contando unidades de 16 bits vs puntos de código Unicode…"}
        {phase === "done" && '✅ "🚀" ocupa 2 unidades UTF-16 (str.length === 2), pero equivale a 1 punto de código ([..."🚀"].length === 1).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const s = "Hola";\nconsole.log(s.length);',
    question: "¿Qué devuelve `s.length` para la cadena `'Hola'`?",
    hint: "Tiene 4 caracteres ASCII, cada uno de 1 unidad de código UTF-16.",
    options: [
      { text: "4", correct: true, feedback: "✅ 'Hola' tiene 4 unidades de código UTF-16." },
      { text: "3", correct: false, feedback: "❌ Los índices van de 0 a 3, pero la longitud es 4." },
      { text: "5", correct: false, feedback: "❌ No hay carácter nulo final en las cadenas de JavaScript." },
      { text: "undefined", correct: false, feedback: "❌ length es un número." },
    ],
    explanation: "`s.length` devuelve el número de unidades de código UTF-16 de la cadena (`4`).",
  },
  {
    code: 'const rocket = "🚀";\nconsole.log(rocket.length);',
    question: "⚠️ Caso trampa: ¿cuánto vale `rocket.length` para el emoji `'🚀'`?",
    hint: "Los caracteres fuera del plano multilingüe básico (BMP) usan un par sustituto (2 unidades UTF-16).",
    options: [
      { text: "2", correct: true, feedback: "✅ '🚀' se representa con 2 unidades de código UTF-16 (high surrogate + low surrogate)." },
      { text: "1", correct: false, feedback: "❌ En UTF-16 este emoji ocupa 2 unidades de 16 bits; […rocket].length daría 1." },
      { text: "4", correct: false, feedback: "❌ Ocupa 2 unidades UTF-16, no 4." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve el número 2." },
    ],
    explanation: "`String.prototype.length` cuenta unidades de código UTF-16, por lo que `'🚀'.length` es `2`.",
  },
  {
    code: 'const rocket = "🚀";\nconsole.log([...rocket].length);',
    question: "¿Qué devuelve `[...rocket].length` para `'🚀'`?",
    hint: "El operador spread itera por puntos de código Unicode.",
    options: [
      { text: "1", correct: true, feedback: "✅ [...rocket] separa en puntos de código Unicode, resultando en 1 elemento." },
      { text: "2", correct: false, feedback: "❌ 2 es rocket.length (unidades UTF-16), no los code points." },
      { text: "0", correct: false, feedback: "❌ Tiene 1 punto de código." },
      { text: "TypeError", correct: false, feedback: "❌ Los strings son iterables por puntos de código." },
    ],
    explanation: "`[...str].length` cuenta los puntos de código Unicode en lugar de las unidades UTF-16 crudas.",
  },
  {
    code: 'const empty = "";\nconsole.log(empty.length);',
    question: "¿Qué devuelve `''.length` para una cadena vacía?",
    hint: "No contiene unidades de código.",
    options: [
      { text: "0", correct: true, feedback: "✅ Una cadena vacía siempre tiene length igual a 0." },
      { text: "undefined", correct: false, feedback: "❌ length es un número entero >= 0." },
      { text: "-1", correct: false, feedback: "❌ Nunca es negativo." },
      { text: "null", correct: false, feedback: "❌ Devuelve 0." },
    ],
    explanation: "La longitud de una cadena vacía es `0`.",
  },
  {
    code: '"use strict";\nlet s = "abc";\ns.length = 1;',
    question: "⚠️ Caso trampa: a diferencia de los arreglos, ¿qué ocurre al intentar asignar `s.length = 1` en modo estricto?",
    hint: "En las cadenas, length es una propiedad de solo lectura.",
    options: [
      { text: "Lanza TypeError porque length es de solo lectura en strings", correct: true, feedback: "✅ En strings la propiedad length es de solo lectura; asignarla en strict mode lanza TypeError." },
      { text: "Trunca s a 'a' como ocurre en un Array", correct: false, feedback: "❌ Las cadenas son inmutables y su length no trunca caracteres al asignarse." },
      { text: "Devuelve 1 sin modificar nada en modo no estricto, pero en strict mode arroja TypeError", correct: false, feedback: "❌ En strict mode lanza TypeError." },
      { text: "Convierte s en un arreglo", correct: false, feedback: "❌ No convierte la cadena en arreglo." },
    ],
    explanation: "En `String`, `length` es de solo lectura; intentar reasignarlo en modo estricto lanza `TypeError`.",
  },
  {
    code: 'const s = "abc";\nconsole.log(s.length());',
    question: "⚠️ Caso trampa: ¿qué pasa al escribir `s.length()` con paréntesis?",
    hint: "Es una propiedad numérica, no un método.",
    options: [
      { text: "Lanza TypeError: s.length is not a function", correct: true, feedback: "✅ length es una propiedad, no un método invocable." },
      { text: "Devuelve 3", correct: false, feedback: "❌ Invocar un número como función lanza TypeError." },
      { text: "Devuelve 'abc'", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve 0", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Se escribe `s.length` sin paréntesis.",
  },
  {
    code: 'const s = "hola mundo";\nconsole.log(s[s.length - 1]);',
    question: "¿Qué devuelve `s[s.length - 1]`?",
    hint: "Accede al carácter en el último índice UTF-16 (length - 1).",
    options: [
      { text: '"o"', correct: true, feedback: "✅ El último carácter de 'hola mundo' es 'o'." },
      { text: '"h"', correct: false, feedback: "❌ 'h' está en el índice 0." },
      { text: "10", correct: false, feedback: "❌ 10 es s.length, no el carácter en length - 1." },
      { text: "undefined", correct: false, feedback: "❌ La cadena no está vacía." },
    ],
    explanation: "`s[s.length - 1]` obtiene la última unidad de código de la cadena.",
  },
  {
    code: 'const s = "a b";\nconsole.log(s.length);',
    question: "¿Los espacios en blanco cuentan dentro de `s.length`?",
    hint: "El espacio ' ' también ocupa una unidad de código.",
    options: [
      { text: "3", correct: true, feedback: "✅ 'a', ' ' y 'b' suman 3 unidades de código." },
      { text: "2", correct: false, feedback: "❌ El espacio también se contabiliza." },
      { text: "1", correct: false, feedback: "❌ Son 3 caracteres en total." },
      { text: "4", correct: false, feedback: "❌ Solo hay 3 caracteres." },
    ],
    explanation: "Todo carácter —incluidos espacios, saltos de línea y puntuación— cuenta en `length`.",
  },
  {
    code: 'const s = "abc";\nconsole.log(typeof s.length);',
    question: "¿Qué devuelve `typeof s.length`?",
    hint: "Es un valor numérico.",
    options: [
      { text: '"number"', correct: true, feedback: '✅ str.length siempre es un número ("number").' },
      { text: '"string"', correct: false, feedback: "❌ La cadena es s, pero s.length es un número." },
      { text: '"object"', correct: false, feedback: "❌ No es un objeto." },
      { text: '"function"', correct: false, feedback: "❌ No es una función." },
    ],
    explanation: "`typeof str.length` es `\"number\"`.",
  },
  {
    code: 'const family = "👨\\u200d👩\\u200d👧";\nconsole.log(family.length > [...family].length);',
    question: "¿Por qué en secuencias con ZWJ (`\\u200d`) o emojis compuestos conviene tener cuidado al validar longitud visible para el usuario?",
    hint: "length mide unidades UTF-16 y [...str].length mide code points, no siempre grafemas visuales complejos.",
    options: [
      { text: "Porque UTF-16 y puntos de código pueden diferir de lo que el usuario percibe visualmente como un solo emoji o carácter compuesto", correct: true, feedback: "✅ Comprender unidades UTF-16 vs puntos de código evita bugs al medir o cortar textos con emojis." },
      { text: "Porque string.length siempre devuelve un string", correct: false, feedback: "❌ string.length devuelve un número." },
      { text: "Porque los emojis no tienen código Unicode", correct: false, feedback: "❌ Todos los emojis se representan mediante puntos de código Unicode." },
      { text: "Porque [...str] modifica la cadena original", correct: false, feedback: "❌ [...str] no muta la cadena original." },
    ],
    explanation: "Medir longitud con `str.length` refleja unidades UTF-16, no necesariamente caracteres visuales complejos.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.length: unidades UTF-16, surrogates, [...str].length y solo lectura." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos con emojis o solo lectura que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá distintas cadenas en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: str.length cuenta unidades de código UTF-16." };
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

function StringLengthChallenge() {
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
  strLength: {
    emoji: "📏",
    title: "String.length",
    desc: "cantidad de unidades de código UTF-16",
    color: "#38bdf8",
    code: 'console.log("Hola 🚀".length); // 7',
    role: "Centro de esta página: propiedad de solo lectura de String que indica cuántas unidades de código UTF-16 de 16 bits componen la cadena.",
    extremo: "PROPIEDAD DE STRING",
    accion: "CUENTA UNIDADES UTF-16",
    retorno: "entero >= 0",
    muta: "Solo lectura",
    costo: "O(1)",
  },
  codePoints: {
    emoji: "🔢",
    title: "[...str].length",
    desc: "cuenta puntos de código Unicode",
    color: "#4ade80",
    code: 'console.log([..."🚀"].length); // 1',
    role: "Alternativa al spread / iteración Unicode: cuenta code points completos en lugar de pares sustitutos separados.",
    extremo: "PUNTOS DE CÓDIGO",
    accion: "ITERA UNICODE",
    retorno: "entero >= 0",
    muta: "NO",
    costo: "O(n)",
  },
  arrayLength: {
    emoji: "📦",
    title: "Array.length",
    desc: "mayor índice + 1; mutable al asignar",
    color: "#fbbf24",
    code: "const a = [1, 2, 3];\na.length = 1; // muta a [1]",
    role: "Diferencia clave con arrays: en los arreglos length es escribible y puede truncar o crear huecos vacíos.",
    extremo: "COMPARACIÓN CON ARRAY",
    accion: "MODIFICA LÍMITE DE SLOTS",
    retorno: "entero >= 0",
    muta: "MUTA AL REDUCIR",
    costo: "O(1) lectura",
  },
  sliceTrim: {
    emoji: "✂️",
    title: "slice() / trim()",
    desc: "operaciones de cadena que generan nuevas strings",
    color: "#c084fc",
    code: 'const limpio = "  hola  ".trim();\nconsole.log(limpio.length); // 4',
    role: "Métodos de cadena que producen una nueva cadena y permiten inspeccionar su longitud resultante.",
    extremo: "MANIPULACIÓN DE TEXTO",
    accion: "TRANSFORMA Y MIDE",
    retorno: "nueva string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringLengthConceptMap() {
  const [selected, setSelected] = useState("strLength");

  const positions = {
    strLength: { x: 330, y: 170 },
    codePoints: { x: 40, y: 20 },
    arrayLength: { x: 620, y: 20 },
    sliceTrim: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "slConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-cp", target: "codePoints", sh: "l", th: "b", label: "contrasta con code points", color: "#4ade80", animated: true },
    { id: "e-al", target: "arrayLength", sh: "r", th: "b", label: "difiere de Array.length", color: "#fbbf24" },
    { id: "e-st", target: "sliceTrim", sh: "b", th: "t", label: "aplica sobre cadenas", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "strLength",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "strLength" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno / Tipo", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-length") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-length", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.length aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringLengthPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📏</div>
        <div>
          <span className="push-hero-badge">📄 String</span>
          <h1 className="push-hero-title">String: length</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          La propiedad de solo lectura <code>length</code> de una instancia de <code>String</code> representa la longitud de la cadena medida en <strong>unidades de código UTF-16</strong>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una propiedad numérica (no un método) que indica cuántas unidades de código de 16 bits en codificación UTF-16 ocupa la cadena. Para caracteres ASCII simples coincide con el número de caracteres, pero los caracteres fuera del BMP (como muchos emojis) requieren un par sustituto de 2 unidades UTF-16.
        </p>
        <CodeBlock code={'const saludo = "Hola";\nconsole.log(saludo.length); // 4\nconsole.log("🚀".length); // 2'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar si una cadena está vacía (<code>str.length === 0</code>) o validar mínimos/máximos de longitud.</li>
          <li>Acceder al último índice UTF-16 mediante <code>str[str.length - 1]</code>.</li>
          <li>Detectar cuándo una cadena contiene pares sustitutos comparando <code>str.length</code> con <code>[...str].length</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          JavaScript representa internamente las cadenas como secuencias de unidades de código UTF-16. <code>str.length</code> devuelve directamente esa cantidad de unidades. A diferencia de <code>Array.prototype.length</code>, en las cadenas es una propiedad de solo lectura: intentar asignarle un valor en modo estricto lanza un <code>TypeError</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Tipo y acceso</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>Se lee como propiedad: <code>str.length</code> (sin paréntesis).</li>
              <li>Es de solo lectura y devuelve un entero <code>&gt;= 0</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>UTF-16 vs Puntos de código</h4>
            <p><code>str.length</code> vs <code>[...str].length</code></p>
            <p className="param-note">
              <code>str.length</code> cuenta unidades UTF-16; <code>[...str].length</code> cuenta puntos de código Unicode.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador de unidades UTF-16 vs puntos de código + Panel de estado</h3>
        <p className="muted">
          Escribí texto, pegá emojis o elegí un preset para inspeccionar cada unidad UTF-16, sus códigos hexadecimales y la diferencia con <code>[...str].length</code>.
        </p>
        <StringLengthSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de evaluación</h3>
        <StringLengthExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama comparativo — str.length vs [...str].length</h3>
        <StringLengthCompareDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar texto no vacío y leer último carácter</h4>
            <CodeBlock code={'const usuario = "Josue";\nif (usuario.length > 0) {\n  console.log("Último:", usuario[usuario.length - 1]); // "e"\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Comparar unidades UTF-16 y puntos de código con emojis</h4>
            <CodeBlock code={'const msg = "Listo ✅🚀";\nconsole.log("UTF-16 length:", msg.length);\nconsole.log("Code points:", [...msg].length);'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: intentar asignar str.length o llamarla como función</h4>
            <CodeBlock code={'// "use strict";\n// const s = "abc";\n// s.length = 1; → TypeError (solo lectura en strings)\n// s.length(); → TypeError: s.length is not a function'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que 1 emoji equivale siempre a 1 en str.length</strong>
              Muchos emojis ocupan 2 unidades de código UTF-16 (surrogate pair), por lo que <code>str.length</code> es mayor que <code>[...str].length</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar truncar un string asignando str.length = n</strong>
              A diferencia de un <code>Array</code>, en <code>String</code> la propiedad <code>length</code> es de solo lectura.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Escribir str.length() con paréntesis</strong>
              Es una propiedad, no un método; invocarla con <code>()</code> lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <StringLengthChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de campos de texto:</strong> comprobar si un input está vacío o supera un límite de longitud.</li>
          <li><Briefcase size={14} /> <strong>Manejo de texto con emojis:</strong> distinguir entre longitud UTF-16 y cantidad de puntos de código (<code>[...str].length</code>).</li>
          <li><Briefcase size={14} /> <strong>Acceso posicional rápido:</strong> leer extremos de una cadena con índice <code>0</code> y <code>str.length - 1</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringLengthConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>str.length</code> es como <strong>contar vagones de 16 bits en un tren</strong>: un vagón normal lleva una letra simple, pero un emoji grande puede ocupar dos vagones acoplados (un par sustituto), mientras que <code>[...str].length</code> cuenta cuántos símbolos Unicode completos van en el tren.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/length" target="_blank" rel="noreferrer">
              String: length
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Propiedad <code>length</code> de instancias de <code>String</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
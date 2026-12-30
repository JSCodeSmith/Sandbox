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
import "./NumberParseIntPage.css";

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
function ParseIntFlowNode({ data }) {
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

function ParseIntConceptNode({ data }) {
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

const nodeTypes = { parseIntFlow: ParseIntFlowNode, parseIntConcept: ParseIntConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: '"42"', raw: "42", radix: 10 },
  { label: '"9.9"', raw: "9.9", radix: 10 },
  { label: '"120px"', raw: "120px", radix: 10 },
  { label: '"1010" (base 2)', raw: "1010", radix: 2 },
  { label: '"FF" (base 16)', raw: "FF", radix: 16 },
  { label: '"  -25  "', raw: "  -25  ", radix: 10 },
  { label: '"abc"', raw: "abc", radix: 10 },
];

function evaluateParseInt(raw, radix) {
  const parsed = Number.parseInt(raw, radix);
  const isNaNRes = Number.isNaN(parsed);
  const trimmed = raw.trimStart();
  const leadingSpaces = raw.length - trimmed.length;

  let reason = "";
  if (isNaNRes) {
    reason = `No se encontraron dígitos válidos en base ${radix} al inicio de "${raw}". Devuelve NaN.`;
  } else {
    reason = `Convirtió la parte entera válida en base ${radix} y descartó decimales o caracteres restantes.`;
  }

  return {
    parsed,
    isNaNRes,
    leadingSpaces,
    reason,
  };
}

function NumberParseIntSimulator() {
  const [rawInput, setRawInput] = useState("120px");
  const [radix, setRadix] = useState(10);
  const state = evaluateParseInt(rawInput, radix);

  const applyPreset = (p) => {
    setRawInput(p.raw);
    setRadix(p.radix);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${rawInput === p.raw && radix === p.radix ? "active" : ""}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Evaluando: <code>Number.parseInt("{rawInput}", {radix})</code>
          </div>

          <div className="pi-eval-card">
            <div className="pi-value-display">
              <span className="pi-value-raw">"{rawInput}"</span>
              <span className="pi-value-type">radix / base: {radix}</span>
            </div>
            <div className={`state-value state-badge ${state.isNaNRes ? "pi-nan" : "pi-ok"}`}>
              {state.isNaNRes ? "🚫 NaN" : `✂️ ${state.parsed}`}
            </div>
          </div>

          <div className="pi-checks-row">
            <div className="pi-check-pill info">
              <span className="pi-check-label">1. Espacios iniciales</span>
              <span className="pi-check-val">{state.leadingSpaces} omitidos</span>
            </div>
            <div className={`pi-check-pill ${state.isNaNRes ? "fail" : "pass"}`}>
              <span className="pi-check-label">2. Dígitos en base {radix}</span>
              <span className="pi-check-val">{state.isNaNRes ? "❌ Sin dígitos" : "✅ Leídos"}</span>
            </div>
            <div className={`pi-check-pill ${state.isNaNRes ? "fail" : "pass"}`}>
              <span className="pi-check-label">3. Resultado entero</span>
              <span className="pi-check-val">{String(state.parsed)}</span>
            </div>
          </div>

          <div className="pi-controls-bar">
            <label className="muted" htmlFor="pi-input"><code>string</code>:</label>
            <input
              id="pi-input"
              type="text"
              className="pi-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='Ej: "42", "9.9", "120px", "FF"...'
            />
            <label className="muted" htmlFor="pi-radix"><code>radix</code>:</label>
            <select
              id="pi-radix"
              className="pi-radix-select"
              value={radix}
              onChange={(e) => setRadix(Number(e.target.value))}
            >
              <option value={2}>2 (binario)</option>
              <option value={8}>8 (octal)</option>
              <option value={10}>10 (decimal)</option>
              <option value={16}>16 (hex)</option>
            </select>
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${!state.isNaNRes ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado</div>
          <div className="pop-return-value">{String(state.parsed)}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>number</code> (un entero de la base indicada o <code>NaN</code> si no puede parsearse).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => { setRawInput("120px"); setRadix(10); }}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={`${state.parsed}-${radix}`}
            className={`state-value ${state.isNaNRes ? "pi-nan" : "pi-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.parsed)}
          </motion.span>
          <span className="state-desc">Entero truncado o NaN.</span>
        </div>
        <div className="state-card">
          <span className="state-label">base (radix)</span>
          <span className="state-value">{radix}</span>
          <span className="state-desc">Siempre indicá radix explícito.</span>
        </div>
        <div className="state-card">
          <span className="state-label">decimales</span>
          <span className="state-value" style={{ fontSize: 15 }}>Trunca</span>
          <span className="state-desc">No redondea: "9.9" → 9.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">2</span>
          <span className="state-desc">string y radix (2 a 36).</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir argumento a string", line: "const str = String(value).trimStart();" },
  { tag: "paso 2 · validar signo y base (radix)", line: "// admite + o - opcional; lee caracteres válidos en base radix" },
  { tag: "paso 3 · detenerse ante decimal o letra inválida", line: "// se detiene en '.', espacio o carácter fuera de la base" },
  { tag: "paso 4 · retornar entero o NaN", line: "return integerValue; // o NaN si el primer carácter no es válido" },
];

function NumberParseIntExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["p1", "p2", "p3", "p4"];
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
      id: "p1", type: "parseIntFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · NORMALIZAR", title: "String(x) sin espacios iniciales", desc: "Ignora espacios en blanco al comienzo", color: "#38bdf8", state: stateOf("p1") },
    },
    {
      id: "p2", type: "parseIntFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LEER EN BASE", title: "Interpretar según radix", desc: "Lee dígitos válidos en la base (ej. 2, 10, 16)", color: "#fbbf24", state: stateOf("p2") },
    },
    {
      id: "p3", type: "parseIntFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CORTE DE LECTURA", title: "Para en decimal o no-dígito", desc: "Trunca decimales y corta en letras como 'px'", color: "#4ade80", state: stateOf("p3") },
    },
    {
      id: "p4", type: "parseIntFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return entero o NaN", desc: "Devuelve un number entero o NaN", color: "#c084fc", state: stateOf("p4") },
    },
  ];

  const edges = [
    ["p1", "p2", "cadena limpia"],
    ["p2", "p3", "dígitos en base"],
    ["p3", "p4", "valor entero"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.parseInt()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo lee y corta una cadena."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · lee carácter a carácter según radix"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE TRUNCAMIENTO / PARSEO
   ══════════════════════════════════════════════ */
function NumberParseIntDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Parseando…" : 'Evaluar Number.parseInt("88.95", 10)'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🔤 CADENA DECIMAL</span>
            <span className="mut-side-title">entrada original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>"88.95"</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">parseInt(..., 10)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✂️ ENTERO TRUNCADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado (sin redondear)</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 18, color: done ? "#4ade80" : undefined }}>
              {done ? "88" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar Number.parseInt("88.95", 10) para ver que trunca en vez de redondear.'}
        {phase === "running" && "⚙️ Leyendo '8' y '8', deteniéndose en el punto '.'…"}
        {phase === "done" && '✅ Devuelve 88 (no 89): Number.parseInt() corta en el punto decimal y descarta ".95".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log(Number.parseInt("42", 10));',
    question: '¿Qué devuelve `Number.parseInt("42", 10)`?',
    hint: "Lee la cadena '42' en base 10 y devuelve el número entero 42.",
    options: [
      { text: "42", correct: true, feedback: '✅ Convierte "42" en base 10 al entero 42.' },
      { text: '"42"', correct: false, feedback: "❌ Devuelve un número (number), no un string." },
      { text: "NaN", correct: false, feedback: "❌ Es una cadena numérica válida en base 10." },
      { text: "true", correct: false, feedback: "❌ Devuelve un número entero." },
    ],
    explanation: "`Number.parseInt(\"42\", 10)` devuelve el número entero `42`.",
  },
  {
    code: 'console.log(Number.parseInt("9.99", 10));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseInt("9.99", 10)`?',
    hint: "Number.parseInt() no redondea al entero más cercano; corta al encontrar el punto decimal.",
    options: [
      { text: "9", correct: true, feedback: '✅ Trunca en el punto decimal y devuelve 9 (no redondea a 10).' },
      { text: "10", correct: false, feedback: "❌ No redondea; descarta la parte decimal." },
      { text: "9.99", correct: false, feedback: "❌ Siempre devuelve un entero o NaN." },
      { text: "NaN", correct: false, feedback: "❌ Lee '9' antes del punto '.'." },
    ],
    explanation: "`Number.parseInt()` trunca los decimales: `\"9.99\"` resulta en `9`.",
  },
  {
    code: 'console.log(Number.parseInt("50px", 10));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseInt("50px", 10)`?',
    hint: "Lee los dígitos iniciales ('50') y se detiene cuando encuentra 'p'.",
    options: [
      { text: "50", correct: true, feedback: '✅ Extrae los dígitos iniciales "50" y se detiene en "px".' },
      { text: "NaN", correct: false, feedback: "❌ A diferencia de Number('50px'), parseInt() lee el prefijo numérico válido." },
      { text: '"50"', correct: false, feedback: "❌ Devuelve un number, no un string." },
      { text: "0", correct: false, feedback: "❌ Devuelve 50." },
    ],
    explanation: "`Number.parseInt()` lee de izquierda a derecha hasta encontrar un carácter que no pertenezca a la base.",
  },
  {
    code: 'console.log(Number.parseInt("px50", 10));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseInt("px50", 10)`?',
    hint: "El primer carácter no numérico es 'p'; no hay dígitos antes de él.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ Comienza con "p", que no es un dígito válido en base 10 → NaN.' },
      { text: "50", correct: false, feedback: "❌ No salta letras iniciales para buscar números más adelante." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Si el análisis comienza con un carácter no válido (tras espacios opcionales), retorna `NaN`.",
  },
  {
    code: 'console.log(Number.parseInt("101", 2));',
    question: '¿Qué devuelve `Number.parseInt("101", 2)`?',
    hint: "En binario (base 2), 101 equivale a 1·4 + 0·2 + 1·1.",
    options: [
      { text: "5", correct: true, feedback: "✅ 101 en base 2 es igual a 5 en decimal." },
      { text: "101", correct: false, feedback: "❌ 101 es su representación binaria, no su valor decimal." },
      { text: "3", correct: false, feedback: "❌ 4 + 0 + 1 = 5." },
      { text: "NaN", correct: false, feedback: "❌ '1' y '0' son dígitos válidos en base 2." },
    ],
    explanation: "En base 2, `\"101\"` representa el valor decimal `5`.",
  },
  {
    code: 'console.log(Number.parseInt("128", 2));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseInt("128", 2)`?',
    hint: "En base 2 solo existen los dígitos 0 y 1; '2' no es válido en binario.",
    options: [
      { text: "1", correct: true, feedback: '✅ Lee "1" (válido en base 2) y se detiene al encontrar "2" → 1.' },
      { text: "NaN", correct: false, feedback: "❌ El primer carácter '1' sí es válido en base 2, así que devuelve 1." },
      { text: "128", correct: false, feedback: "❌ En base 2 '2' y '8' no son dígitos válidos." },
      { text: "8", correct: false, feedback: "❌ Solo se parsea '1'." },
    ],
    explanation: "Parsea el prefijo válido (`\"1\"` → `1`) y corta en `\"2\"`.",
  },
  {
    code: 'console.log(Number.parseInt("FF", 16));',
    question: '¿Qué devuelve `Number.parseInt("FF", 16)`?',
    hint: "En hexadecimal (base 16), F vale 15: 15·16 + 15.",
    options: [
      { text: "255", correct: true, feedback: "✅ FF en hexadecimal equivale a 255." },
      { text: "16", correct: false, feedback: "❌ 15 * 16 + 15 = 255." },
      { text: "NaN", correct: false, feedback: "❌ F es un dígito hexadecimal válido." },
      { text: "100", correct: false, feedback: "❌ 255 es el valor decimal de FF." },
    ],
    explanation: "`\"FF\"` en base 16 corresponde a `255` en base 10.",
  },
  {
    code: 'console.log(Number.parseInt("   -17  ", 10));',
    question: '¿Qué devuelve `Number.parseInt("   -17  ", 10)`?',
    hint: "Ignora espacios al inicio y respeta el signo negativo '-'.",
    options: [
      { text: "-17", correct: true, feedback: "✅ Omite los espacios iniciales y parsea -17." },
      { text: "17", correct: false, feedback: "❌ Conserva el signo negativo '-'." },
      { text: "NaN", correct: false, feedback: "❌ Es un entero negativo válido." },
      { text: "0", correct: false, feedback: "❌ Devuelve -17." },
    ],
    explanation: "`Number.parseInt()` ignora espacios al inicio y reconoce signos `+` o `-`.",
  },
  {
    code: "console.log(Number.parseInt(null, 10));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.parseInt(null, 10)`?",
    hint: "Primero convierte null a string ('null'); 'n' no es un dígito en base 10.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ String(null) es "null", que no empieza con dígito → NaN.' },
      { text: "0", correct: false, feedback: "❌ A diferencia de Number(null), parseInt(null, 10) devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve el número NaN." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`parseInt` opera sobre cadenas: `String(null)` es `\"null\"`, cuyo primer carácter no es numérico.",
  },
  {
    code: 'console.log(Number.parseInt("", 10));',
    question: '¿Qué devuelve `Number.parseInt("", 10)`?',
    hint: "Una cadena vacía no contiene ningún dígito entero.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ Una cadena vacía devuelve NaN.' },
      { text: "0", correct: false, feedback: "❌ A diferencia de Number(''), parseInt('', 10) devuelve NaN." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "false", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Si no hay dígitos para convertir, `Number.parseInt()` devuelve `NaN`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.parseInt(): radix, truncamiento, sufijos como 'px' y diferencias con Number()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de base y corte de caracteres." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá distintas bases en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: trunca decimales, lee según radix y devuelve NaN si no empieza con dígito." };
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

function NumberParseIntChallenge() {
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
  parseInt: {
    emoji: "✂️",
    title: "Number.parseInt()",
    desc: "extrae un entero en base (radix) truncando decimales",
    color: "#fbbf24",
    code: 'Number.parseInt("42px", 10); // 42\nNumber.parseInt("9.8", 10);  // 9',
    role: "Centro de esta página: lee una cadena según una base numérica y devuelve un entero o NaN.",
    extremo: "PARSEO ENTERO",
    accion: "EXTRAE ENTERO",
    retorno: "number (entero o NaN)",
    muta: "NO",
    costo: "O(n caracteres leídos)",
  },
  parseFloat: {
    emoji: "💧",
    title: "Number.parseFloat()",
    desc: "extrae un número decimal (flotante) desde una cadena",
    color: "#38bdf8",
    code: 'Number.parseFloat("9.8px"); // 9.8\nNumber.parseInt("9.8px", 10); // 9',
    role: "A diferencia de parseInt(), admite un punto decimal (siempre en base 10).",
    extremo: "PARSEO DECIMAL",
    accion: "EXTRAE FLOTANTE",
    retorno: "number o NaN",
    muta: "NO",
    costo: "O(n)",
  },
  numberFn: {
    emoji: "🔢",
    title: "Number(val)",
    desc: "conversión numérica estricta de toda la entrada",
    color: "#4ade80",
    code: 'Number("42px");   // NaN\nNumber("  42 ");  // 42',
    role: "Exige que toda la cadena represente un número válido (conserva decimales y rechaza sufijos como 'px').",
    extremo: "CONVERSIÓN TOTAL",
    accion: "CONVIERTE VALOR",
    retorno: "number",
    muta: "NO",
    costo: "O(n)",
  },
  isInteger: {
    emoji: "🎯",
    title: "Number.isInteger()",
    desc: "verifica si un valor ya es un entero válido",
    color: "#c084fc",
    code: 'const n = Number.parseInt("10", 10);\nNumber.isInteger(n); // true',
    role: "Complemento ideal tras parsear: comprueba que el resultado obtenido sea un entero finito.",
    extremo: "VERIFICACIÓN",
    accion: "CONFIRMA ENTERO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function NumberParseIntConceptMap() {
  const [selected, setSelected] = useState("parseInt");

  const positions = {
    parseInt: { x: 330, y: 170 },
    parseFloat: { x: 40, y: 20 },
    numberFn: { x: 620, y: 20 },
    isInteger: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "parseIntConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pf", target: "parseFloat", sh: "l", th: "b", label: "conserva decimales", color: "#38bdf8", animated: true },
    { id: "e-num", target: "numberFn", sh: "r", th: "b", label: "rechaza sufijos como 'px'", color: "#4ade80" },
    { id: "e-int", target: "isInteger", sh: "b", th: "t", label: "valida el resultado", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "parseInt",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "parseInt" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-parseint") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-parseint", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.parseInt() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberParseIntPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.parseInt()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.parseInt()</code> es un método estático de <code>Number</code> que analiza una cadena (o convierte el primer argumento a cadena si no lo es) y devuelve un <strong>número entero</strong> de la base (<code>radix</code>) especificada. Si el primer carácter no puede convertirse en un dígito válido en esa base, devuelve <code>NaN</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un analizador de enteros orientado a texto: ignora espacios iniciales, acepta signos <code>+</code> o <code>-</code>, lee dígitos válidos según la base indicada y se detiene (truncando) en cuanto encuentra un punto decimal o un carácter fuera de la base.
        </p>
        <CodeBlock code={'console.log(Number.parseInt("42", 10));    // 42\nconsole.log(Number.parseInt("9.99", 10));  // 9\nconsole.log(Number.parseInt("120px", 10)); // 120\nconsole.log(Number.parseInt("1010", 2));   // 10'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer cantidades enteras desde cadenas con unidades o sufijos (por ejemplo, <code>"16px"</code> o <code>"25un"</code>).</li>
          <li>Convertir texto en base decimal (<code>10</code>), binaria (<code>2</code>), octal (<code>8</code>) o hexadecimal (<code>16</code>).</li>
          <li>Obtener la parte entera truncada de un valor numérico representado en texto.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Convierte <code>string</code> con <code>String(...)</code>, omite espacios al inicio y lee caracteres válidos según <code>radix</code>. Cuando encuentra un carácter que no pertenece a la base (como un punto decimal o una letra no hexadecimal), corta ahí y devuelve el entero acumulado.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>string, radix</code></p>
            <p className="param-note">
              <code>string</code>: valor a analizar. <code>radix</code> (opcional, entre 2 y 36): base numérica; se recomienda pasar siempre <code>10</code> para decimal.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code></p>
            <p className="param-note">
              Un número entero parseado en la base indicada, o <code>NaN</code> si no se puede analizar.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí un texto y cambiá la base (<code>radix</code>) para ver cómo lee, corta o devuelve <code>NaN</code>.
        </p>
        <NumberParseIntSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberParseIntExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de truncamiento en decimal</h3>
        <NumberParseIntDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Base decimal explícita y truncamiento</h4>
            <CodeBlock code={'Number.parseInt("125", 10);   // 125\nNumber.parseInt("125.89", 10);// 125\nNumber.parseInt("  -30", 10); // -30'} />
          </div>
          <div className="example-item">
            <h4>2. Distintas bases numéricas (radix)</h4>
            <CodeBlock code={'Number.parseInt("1111", 2); // 15 (binario)\nNumber.parseInt("77", 8);   // 63 (octal)\nNumber.parseInt("1A", 16);  // 26 (hexadecimal)'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: omitir radix o esperar redondeo</h4>
            <CodeBlock code={'Number.parseInt("4.9", 10);   // 4 (trunca, no redondea)\nNumber.parseInt("abc", 10); // NaN (no inicia con dígito)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que redondea decimales</strong>
              <code>Number.parseInt("9.9", 10)</code> devuelve <code>9</code>, no <code>10</code>; corta en el punto decimal.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Omitir el parámetro radix</strong>
              Pasar siempre la base (por ejemplo, <code>10</code>) evita interpretaciones ambiguas o inesperadas en cadenas con prefijos o ceros.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usarlo cuando necesitás validar toda la cadena como número</strong>
              <code>Number.parseInt("42abc", 10)</code> devuelve <code>42</code>; si necesitás rechazar cadenas con basura al final, usá <code>Number(str)</code> y validá con <code>Number.isInteger()</code>.
            </div>
          </div>
        </div>

        <NumberParseIntChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Lectura de valores con unidades o prefijos:</strong> extraer enteros de cadenas como <code>"24px"</code> o <code>"15items"</code>.</li>
          <li><Briefcase size={14} /> <strong>Conversión de bases:</strong> decodificar valores binarios, octales o hexadecimales recibidos como texto.</li>
          <li><Briefcase size={14} /> <strong>Paginación y parámetros de consulta:</strong> convertir parámetros numéricos de URL o formularios a enteros en base 10.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberParseIntConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.parseInt()</code> es como un <strong>lector de código numérico que avanza de izquierda a derecha con tijera</strong>: salta los espacios del principio, anota los dígitos válidos de su base y, en cuanto ve un punto decimal o una letra que no encaja, hace <em>clic</em> con la tijera y se queda solo con el entero armado hasta ahí.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/parseInt" target="_blank" rel="noreferrer">
              Number.parseInt()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/parseFloat" target="_blank" rel="noreferrer">
              Number.parseFloat()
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
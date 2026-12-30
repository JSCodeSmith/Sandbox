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
import "./NumberParseFloatPage.css";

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
function ParseFloatFlowNode({ data }) {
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

function ParseFloatConceptNode({ data }) {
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

const nodeTypes = { parseFloatFlow: ParseFloatFlowNode, parseFloatConcept: ParseFloatConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: '"3.14"', raw: "3.14" },
  { label: '"18.50 kg"', raw: "18.50 kg" },
  { label: '"2.5e3"', raw: "2.5e3" },
  { label: '"  -12.75  "', raw: "  -12.75  " },
  { label: '"Infinity"', raw: "Infinity" },
  { label: '"$"', raw: "$" },
  { label: '""', raw: "" },
];

function evaluateParseFloat(raw) {
  const parsed = Number.parseFloat(raw);
  const isNaNRes = Number.isNaN(parsed);
  const trimmed = raw.trimStart();
  const leadingSpaces = raw.length - trimmed.length;
  const hasDecimalPoint = !isNaNRes && String(parsed).includes(".");

  let reason = "";
  if (isNaNRes) {
    reason = `No comienza con un número flotante válido en base 10 ("${raw}"). Devuelve NaN.`;
  } else {
    reason = `Leyó el número decimal en base 10 (${parsed}) y descartó caracteres o sufijos posteriores.`;
  }

  return {
    parsed,
    isNaNRes,
    leadingSpaces,
    hasDecimalPoint,
    reason,
  };
}

function NumberParseFloatSimulator() {
  const [rawInput, setRawInput] = useState("18.50 kg");
  const state = evaluateParseFloat(rawInput);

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
            Evaluando: <code>Number.parseFloat("{rawInput}")</code>
          </div>

          <div className="pf-eval-card">
            <div className="pf-value-display">
              <span className="pf-value-raw">"{rawInput}"</span>
              <span className="pf-value-type">base decimal fija: 10</span>
            </div>
            <div className={`state-value state-badge ${state.isNaNRes ? "pf-nan" : "pf-ok"}`}>
              {state.isNaNRes ? "🚫 NaN" : `💧 ${state.parsed}`}
            </div>
          </div>

          <div className="pf-checks-row">
            <div className="pf-check-pill info">
              <span className="pf-check-label">1. Espacios iniciales</span>
              <span className="pf-check-val">{state.leadingSpaces} omitidos</span>
            </div>
            <div className={`pf-check-pill ${state.isNaNRes ? "fail" : "pass"}`}>
              <span className="pf-check-label">2. Flotante base 10</span>
              <span className="pf-check-val">{state.isNaNRes ? "❌ No válido" : "✅ Extraído"}</span>
            </div>
            <div className={`pf-check-pill ${state.isNaNRes ? "fail" : "info"}`}>
              <span className="pf-check-label">3. Parte decimal</span>
              <span className="pf-check-val">
                {state.isNaNRes ? "—" : state.hasDecimalPoint ? "Con decimales" : "Sin decimales visibles"}
              </span>
            </div>
          </div>

          <div className="pf-controls-bar">
            <label className="muted" htmlFor="pf-input"><code>string</code>:</label>
            <input
              id="pf-input"
              type="text"
              className="pf-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
              placeholder='Ej: "3.14", "18.50 kg", "2.5e3"...'
            />
          </div>

          <div className="fe-args-line">{state.reason}</div>
        </div>

        <div className={`pop-return ${!state.isNaNRes ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado</div>
          <div className="pop-return-value">{String(state.parsed)}</div>
          <div className="pop-return-type">
            Tipo de retorno: <code>number</code> (siempre en base 10; no acepta argumento de base/radix).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setRawInput("18.50 kg")}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={String(state.parsed)}
            className={`state-value ${state.isNaNRes ? "pf-nan" : "pf-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
          >
            {String(state.parsed)}
          </motion.span>
          <span className="state-desc">Flotante en base 10 o NaN.</span>
        </div>
        <div className="state-card">
          <span className="state-label">base</span>
          <span className="state-value">10</span>
          <span className="state-desc">Siempre decimal (sin radix).</span>
        </div>
        <div className="state-card">
          <span className="state-label">decimales</span>
          <span className="state-value" style={{ fontSize: 15 }}>Conserva</span>
          <span className="state-desc">Mantiene la parte fraccionaria.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">1</span>
          <span className="state-desc">Solo el valor/cadena a analizar.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir a string y omitir espacios", line: "const str = String(value).trimStart();" },
  { tag: "paso 2 · leer signo, dígitos y punto decimal", line: "// admite signo +/-, parte entera, '.' opcional y exponente e/E" },
  { tag: "paso 3 · detenerse ante carácter no numérico", line: "// corta al encontrar un espacio o letra fuera de notación numérica" },
  { tag: "paso 4 · retornar flotante o NaN", line: "return floatValue; // o NaN si no comienza con un número válido" },
];

function NumberParseFloatExecutionFlow() {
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
      id: "f1", type: "parseFloatFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · NORMALIZAR", title: "String(x) sin espacios iniciales", desc: "Ignora espacios al inicio", color: "#38bdf8", state: stateOf("f1") },
    },
    {
      id: "f2", type: "parseFloatFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LEER DECIMAL", title: "Interpretar flotante base 10", desc: "Reconoce signo, punto '.' y notación científica", color: "#4ade80", state: stateOf("f2") },
    },
    {
      id: "f3", type: "parseFloatFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CORTE DE LECTURA", title: "Para en texto/sufijo no válido", desc: "Corta en unidades como 'kg' o 'px'", color: "#fbbf24", state: stateOf("f3") },
    },
    {
      id: "f4", type: "parseFloatFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return número o NaN", desc: "Devuelve un number decimal/entero o NaN", color: "#c084fc", state: stateOf("f4") },
    },
  ];

  const edges = [
    ["f1", "f2", "cadena limpia"],
    ["f2", "f3", "número decimal"],
    ["f3", "f4", "resultado final"],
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
          <div className="exec-code-header">🖥️ Lógica interna de Number.parseFloat()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo extrae números decimales."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · conserva decimales en base 10"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN CON UNIDAD
   ══════════════════════════════════════════════ */
function NumberParseFloatDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : 'Evaluar Number.parseFloat("14.75 USD")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">💵 TEXTO CON DECIMAL Y UNIDAD</span>
            <span className="mut-side-title">entrada original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 15 }}>"14.75 USD"</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">parseFloat()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "💧 NÚMERO DECIMAL" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 18, color: done ? "#38bdf8" : undefined }}>
              {done ? "14.75" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Evaluar Number.parseFloat("14.75 USD") para ver cómo conserva ".75" y corta en " USD".'}
        {phase === "running" && "⚙️ Leyendo '14.75' y deteniéndose en el espacio antes de 'USD'…"}
        {phase === "done" && '✅ Devuelve 14.75: conserva el punto decimal y descarta el sufijo " USD".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log(Number.parseFloat("3.14"));',
    question: '¿Qué devuelve `Number.parseFloat("3.14")`?',
    hint: "Lee la cadena decimal en base 10 y devuelve el número 3.14.",
    options: [
      { text: "3.14", correct: true, feedback: '✅ Convierte "3.14" al número flotante 3.14.' },
      { text: "3", correct: false, feedback: "❌ A diferencia de parseInt(), parseFloat() conserva la parte decimal." },
      { text: '"3.14"', correct: false, feedback: "❌ Devuelve un number, no un string." },
      { text: "NaN", correct: false, feedback: "❌ Es una cadena numérica decimal válida." },
    ],
    explanation: "`Number.parseFloat(\"3.14\")` devuelve el número `3.14`.",
  },
  {
    code: 'console.log(Number.parseFloat("12.5rem"));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseFloat("12.5rem")`?',
    hint: "Lee '12.5' y se detiene cuando encuentra 'r'.",
    options: [
      { text: "12.5", correct: true, feedback: '✅ Extrae 12.5 y descarta el sufijo "rem".' },
      { text: "NaN", correct: false, feedback: "❌ parseFloat() lee el prefijo numérico válido antes de 'rem'." },
      { text: "12", correct: false, feedback: "❌ Conserva el decimal .5." },
      { text: "0", correct: false, feedback: "❌ Devuelve 12.5." },
    ],
    explanation: "Lee caracteres numéricos válidos en base 10 hasta encontrar `'r'`.",
  },
  {
    code: 'console.log(Number.parseFloat("rem12.5"));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseFloat("rem12.5")`?',
    hint: "Comienza con 'r', que no es un inicio válido para un número.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ Empieza con "r" y no hay dígitos antes → NaN.' },
      { text: "12.5", correct: false, feedback: "❌ No salta letras iniciales para encontrar números más adelante." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Si el primer carácter no numérico aparece antes de cualquier dígito, devuelve `NaN`.",
  },
  {
    code: 'console.log(Number.parseFloat("10.00"));',
    question: '¿Qué devuelve `Number.parseFloat("10.00")`?',
    hint: "El valor numérico es 10; en JavaScript los ceros decimales finales no se muestran en el literal numérico.",
    options: [
      { text: "10", correct: true, feedback: "✅ Devuelve el número 10 (numéricamente idéntico a 10.00 en JS)." },
      { text: "10.00", correct: false, feedback: "❌ Como number en JS, 10.00 se representa como 10." },
      { text: '"10.00"', correct: false, feedback: "❌ Devuelve un number, no un string." },
      { text: "NaN", correct: false, feedback: "❌ Es un número válido." },
    ],
    explanation: "El valor retornado es `10` de tipo `number`.",
  },
  {
    code: 'console.log(Number.parseFloat("  -4.25  "));',
    question: '¿Qué devuelve `Number.parseFloat("  -4.25  ")`?',
    hint: "Ignora espacios iniciales y conserva el signo negativo y los decimales.",
    options: [
      { text: "-4.25", correct: true, feedback: "✅ Omite espacios iniciales y devuelve -4.25." },
      { text: "4.25", correct: false, feedback: "❌ Mantiene el signo negativo '-'." },
      { text: "-4", correct: false, feedback: "❌ Conserva la parte fraccionaria -.25." },
      { text: "NaN", correct: false, feedback: "❌ Es un flotante negativo válido." },
    ],
    explanation: "`Number.parseFloat()` respeta signos `+`/`-` y decimales tras omitir espacios iniciales.",
  },
  {
    code: 'console.log(Number.parseFloat("1.5e2"));',
    question: '¿Qué devuelve `Number.parseFloat("1.5e2")`?',
    hint: "Reconoce notación científica exponencial (1.5 × 10²).",
    options: [
      { text: "150", correct: true, feedback: "✅ 1.5e2 equivale a 1.5 * 100 = 150." },
      { text: "1.5", correct: false, feedback: "❌ También interpreta el exponente e2." },
      { text: "NaN", correct: false, feedback: "❌ La notación científica es válida en parseFloat()." },
      { text: "3", correct: false, feedback: "❌ 1.5 * 100 = 150." },
    ],
    explanation: "`Number.parseFloat()` soporta notación exponencial (`e` o `E`).",
  },
  {
    code: 'console.log(Number.parseFloat("Infinity"));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseFloat("Infinity")`?',
    hint: "Reconoce la cadena 'Infinity' como el valor infinito.",
    options: [
      { text: "Infinity", correct: true, feedback: '✅ "Infinity" se analiza como el número Infinity.' },
      { text: "NaN", correct: false, feedback: "❌ parseFloat() reconoce 'Infinity' y '-Infinity'." },
      { text: "false", correct: false, feedback: "❌ Devuelve el número Infinity." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`Number.parseFloat(\"Infinity\")` devuelve `Infinity`.",
  },
  {
    code: 'console.log(Number.parseFloat(""));',
    question: '¿Qué devuelve `Number.parseFloat("")`?',
    hint: "Una cadena vacía no contiene ningún número.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ Una cadena vacía devuelve NaN.' },
      { text: "0", correct: false, feedback: "❌ A diferencia de Number(''), parseFloat('') devuelve NaN." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Si no hay dígitos ni signo numérico válido, devuelve `NaN`.",
  },
  {
    code: "console.log(Number.parseFloat(null));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Number.parseFloat(null)`?",
    hint: "Convierte null a 'null', que no empieza con un número válido.",
    options: [
      { text: "NaN", correct: true, feedback: '✅ String(null) es "null", lo que produce NaN.' },
      { text: "0", correct: false, feedback: "❌ A diferencia de Number(null), parseFloat(null) da NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Primero convierte el argumento a string (`\"null\"`), y al no iniciar con número válido retorna `NaN`.",
  },
  {
    code: 'console.log(Number.parseFloat("7.8.9"));',
    question: '⚠️ Caso trampa: ¿qué devuelve `Number.parseFloat("7.8.9")`?',
    hint: "Un número decimal solo tiene un punto decimal; el segundo punto detiene la lectura.",
    options: [
      { text: "7.8", correct: true, feedback: '✅ Lee "7.8" y se detiene al encontrar el segundo punto ".".' },
      { text: "NaN", correct: false, feedback: "❌ El prefijo '7.8' sí es un número decimal válido." },
      { text: "7.89", correct: false, feedback: "❌ El segundo punto corta la lectura." },
      { text: "7", correct: false, feedback: "❌ Lee hasta antes del segundo punto: 7.8." },
    ],
    explanation: "Corta en el segundo punto decimal y devuelve `7.8`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Number.parseFloat(): decimales, sufijos, notación científica y diferencias con parseInt()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de corte o coerción que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: siempre en base 10, conserva decimales y corta en caracteres no válidos." };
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

function NumberParseFloatChallenge() {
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
  parseFloat: {
    emoji: "💧",
    title: "Number.parseFloat()",
    desc: "extrae un número decimal en base 10 desde texto",
    color: "#38bdf8",
    code: 'Number.parseFloat("19.99 USD"); // 19.99\nNumber.parseFloat("abc");       // NaN',
    role: "Centro de esta página: analiza una cadena y retorna un número de punto flotante en base 10 o NaN.",
    extremo: "PARSEO DECIMAL",
    accion: "EXTRAE FLOTANTE",
    retorno: "number o NaN",
    muta: "NO",
    costo: "O(n caracteres leídos)",
  },
  parseInt: {
    emoji: "✂️",
    title: "Number.parseInt()",
    desc: "extrae un entero en base (radix) truncando decimales",
    color: "#fbbf24",
    code: 'Number.parseInt("19.99", 10);  // 19\nNumber.parseFloat("19.99");    // 19.99',
    role: "Corta en el punto decimal y acepta base (radix); parseFloat() conserva decimales y siempre opera en base 10.",
    extremo: "PARSEO ENTERO",
    accion: "EXTRAE ENTERO",
    retorno: "number o NaN",
    muta: "NO",
    costo: "O(n)",
  },
  isFinite: {
    emoji: "📏",
    title: "Number.isFinite()",
    desc: "verifica si un número es finito (entero o decimal)",
    color: "#4ade80",
    code: 'const n = Number.parseFloat("3.14");\nNumber.isFinite(n); // true',
    role: "Útil tras parseFloat() para descartar Infinity o NaN antes de operar.",
    extremo: "FINITUD",
    accion: "VALIDA FINITUD",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  numberFn: {
    emoji: "🔢",
    title: "Number(val)",
    desc: "convierte toda la cadena estrictamente sin sufijos",
    color: "#c084fc",
    code: 'Number("19.99 USD");     // NaN\nNumber.parseFloat("19.99 USD"); // 19.99',
    role: "Si necesitás exigir que todo el texto sea un número válido sin sufijos extra, usá Number().",
    extremo: "CONVERSIÓN TOTAL",
    accion: "CONVIERTE ENTRADA",
    retorno: "number",
    muta: "NO",
    costo: "O(n)",
  },
};

function NumberParseFloatConceptMap() {
  const [selected, setSelected] = useState("parseFloat");

  const positions = {
    parseFloat: { x: 330, y: 170 },
    parseInt: { x: 40, y: 20 },
    isFinite: { x: 620, y: 20 },
    numberFn: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "parseFloatConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pi", target: "parseInt", sh: "l", th: "b", label: "conserva decimales", color: "#fbbf24", animated: true },
    { id: "e-fin", target: "isFinite", sh: "r", th: "b", label: "verifica si es finito", color: "#4ade80" },
    { id: "e-num", target: "numberFn", sh: "b", th: "t", label: "admite sufijos al inicio", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "parseFloat",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "parseFloat" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:number-parsefloat") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:number-parsefloat", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Number.parseFloat() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NumberParseFloatPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">💧</div>
        <div>
          <span className="push-hero-badge">📄 Number</span>
          <h1 className="push-hero-title">Number.parseFloat()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Number.parseFloat()</code> es un método estático de <code>Number</code> que analiza una cadena (o convierte el argumento a cadena si no lo es) y devuelve un <strong>número de punto flotante</strong> en base 10. Si no puede analizar un número válido al inicio, devuelve <code>NaN</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un analizador numérico decimal para texto: ignora espacios iniciales, acepta signos <code>+</code> o <code>-</code>, conserva la parte fraccionaria (el punto decimal) y soporta notación científica, deteniéndose en cuanto encuentra un carácter no numérico.
        </p>
        <CodeBlock code={'console.log(Number.parseFloat("3.14"));     // 3.14\nconsole.log(Number.parseFloat("18.50 kg")); // 18.5\nconsole.log(Number.parseFloat("2.5e2"));    // 250\nconsole.log(Number.parseFloat("abc"));      // NaN'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer montos, pesos, medidas o porcentajes decimales desde textos con unidades (como <code>"12.75 kg"</code> o <code>"0.5rem"</code>).</li>
          <li>Convertir cadenas con decimales o notación científica a valores numéricos en base 10.</li>
          <li>Obtener un número flotante sin truncar los decimales como haría <code>Number.parseInt()</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Convierte la entrada a cadena, omite espacios en blanco al comienzo y lee caracteres válidos de un número decimal en base 10 (incluyendo signo, punto decimal y exponente). Cuando encuentra un carácter inválido (como letras de unidad o un segundo punto), corta ahí y devuelve el número obtenido.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>string</code></p>
            <p className="param-note">
              El valor o cadena a analizar como número de punto flotante en base 10.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code></p>
            <p className="param-note">
              Un número flotante (o entero si no tiene fracción) en base 10, o <code>NaN</code> si no comienza con un número válido.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los presets o escribí un texto con decimales, unidades o notación científica para ver qué extrae <code>Number.parseFloat()</code>.
        </p>
        <NumberParseFloatSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NumberParseFloatExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción con unidad</h3>
        <NumberParseFloatDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Decimales y signos</h4>
            <CodeBlock code={'Number.parseFloat("45.8");     // 45.8\nNumber.parseFloat("  -9.25 "); // -9.25\nNumber.parseFloat("10.0");     // 10'} />
          </div>
          <div className="example-item">
            <h4>2. Cadenas con unidades y notación científica</h4>
            <CodeBlock code={'Number.parseFloat("19.95 USD"); // 19.95\nNumber.parseFloat("3.2e-1");    // 0.32'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que rechace texto al final</h4>
            <CodeBlock code={'Number.parseFloat("12.5abc"); // 12.5 (lee el prefijo válido)\nNumber.parseFloat("abc12.5"); // NaN  (no empieza con número)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que valida toda la cadena</strong>
              <code>Number.parseFloat("10.5xyz")</code> devuelve <code>10.5</code>; si necesitás rechazar sufijos extra, usá <code>Number(str)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir coma decimal con punto decimal</strong>
              <code>Number.parseFloat()</code> espera punto (<code>.</code>) como separador decimal; en <code>"12,5"</code> se detiene en la coma y devuelve <code>12</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar base (radix)</strong>
              A diferencia de <code>Number.parseInt()</code>, <code>Number.parseFloat()</code> no admite un parámetro de base y siempre interpreta en base 10.
            </div>
          </div>
        </div>

        <NumberParseFloatChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Precios, pesos y medidas desde texto:</strong> extraer valores decimales de cadenas con moneda o unidad.</li>
          <li><Briefcase size={14} /> <strong>Estilos y dimensiones CSS/UI:</strong> leer valores fraccionarios o porcentuales iniciales desde cadenas.</li>
          <li><Briefcase size={14} /> <strong>Lectura de datos externos o formularios:</strong> convertir entradas numéricas con decimales en base 10 y validar luego con <code>Number.isFinite()</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NumberParseFloatConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Number.parseFloat()</code> es como un <strong>catador de precisión decimal</strong>: salta los espacios del principio, anota el número entero, sigue anotando después del punto decimal y solo se detiene cuando aparece algo que ya no forma parte de un número decimal en base 10.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/parseFloat" target="_blank" rel="noreferrer">
              Number.parseFloat()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Number/parseInt" target="_blank" rel="noreferrer">
              Number.parseInt()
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
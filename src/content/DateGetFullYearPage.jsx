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
import "./DateGetFullYearPage.css";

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
function GetFullYearFlowNode({ data }) {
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

function GetFullYearConceptNode({ data }) {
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

const nodeTypes = { gfyFlow: GetFullYearFlowNode, gfyConcept: GetFullYearConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const YEAR_CASES = [
  {
    id: "LOCAL_2026",
    tag: "FECHA LOCAL",
    title: "new Date(2026, 4, 23)",
    code: "const d = new Date(2026, 4, 23);\nconst anio = d.getFullYear();",
    getYear: () => new Date(2026, 4, 23).getFullYear(),
    note: "Devuelve el año de 4 dígitos (2026) de la fecha especificada según la hora local.",
  },
  {
    id: "NOW_LOCAL",
    tag: "INSTANCIA ACTUAL",
    title: "new Date()",
    code: "const d = new Date();\nconst anio = d.getFullYear();",
    getYear: () => new Date().getFullYear(),
    note: "Obtiene el año según la hora local de la instancia Date actual.",
  },
  {
    id: "UTC_BOUNDARY",
    tag: "HORA LOCAL VS UTC",
    title: 'new Date("2026-01-01T00:00:00.000Z")',
    code: 'const d = new Date("2026-01-01T00:00:00.000Z");\n// getFullYear() usa hora local; getUTCFullYear() usa UTC',
    getYear: () => new Date("2026-01-01T00:00:00.000Z").getFullYear(),
    note: "getFullYear() devuelve el año según la hora local (en husos horarios negativos como UTC-5, 2026-01-01T00:00:00Z en hora local es 31 de diciembre de 2025 -> 2025).",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst anio = d.getFullYear(); // NaN',
    getYear: () => new Date("fecha-invalida").getFullYear(),
    note: "Si la fecha es inválida (Invalid Date), getFullYear() devuelve NaN.",
  },
];

function DateGetFullYearSimulator() {
  const [selectedId, setSelectedId] = useState("LOCAL_2026");
  const [yearVal, setYearVal] = useState(() => new Date(2026, 4, 23).getFullYear());

  const current = YEAR_CASES.find((c) => c.id === selectedId) || YEAR_CASES[0];

  const pickCase = (id) => {
    const found = YEAR_CASES.find((c) => c.id === id) || YEAR_CASES[0];
    setSelectedId(found.id);
    setYearVal(found.getYear());
  };

  const reset = () => {
    pickCase("LOCAL_2026");
  };

  const isNaNResult = Number.isNaN(yearVal);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {YEAR_CASES.map((c) => (
            <button
              key={c.id}
              className={`fe-pill-btn ${selectedId === c.id ? "active" : ""}`}
              onClick={() => pickCase(c.id)}
            >
              {c.tag}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Elegí una instancia <code>Date</code> y ejecutá <code>.getFullYear()</code>:
          </div>

          <div className="dgfy-cases-grid">
            {YEAR_CASES.map((c) => {
              const val = c.getYear();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgfy-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgfy-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "number"}</span>
                  </div>
                  <div className="dgfy-case-key">{c.title}</div>
                  <div className="dgfy-case-val">getFullYear() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(yearVal)}`} />
          </div>

          <div className="dgfy-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getFullYear()</div>
          <div className="pop-return-value">{String(yearVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> con el año de 4 dígitos (para años entre 1000 y 9999) según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getFullYear()
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>number</span>
          <span className="state-desc">Año en hora local (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">zona</span>
          <span className="state-value" style={{ fontSize: 11 }}>Local</span>
          <span className="state-desc">Según hora local del entorno.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgfy-nan" : "dgfy-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "VÁLIDO"}
          </motion.span>
          <span className="state-desc">Resultado de getFullYear().</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee el año.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · crear o recibir una instancia Date", line: "const fecha = new Date(2026, 11, 31);" },
  { tag: "paso 2 · invocar fecha.getFullYear() sin argumentos", line: "const anio = fecha.getFullYear(); // devuelve número según hora local" },
  { tag: "paso 3 · distinguir hora local de UTC si es necesario", line: "// getFullYear() -> hora local | getUTCFullYear() -> hora UTC" },
  { tag: "paso 4 · usar el año obtenido (4 dígitos para 1000–9999)", line: "console.log(`Año: ${anio}`);" },
];

function DateGetFullYearExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gf1", "gf2", "gf3", "gf4"];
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
      id: "gf1", type: "gfyFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gf1") },
    },
    {
      id: "gf2", type: "gfyFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getFullYear()", desc: "Evalúa el año según hora local", color: "#fbbf24", state: stateOf("gf2") },
    },
    {
      id: "gf3", type: "gfyFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO NUMÉRICO", title: "Año (4 dígitos en 1000–9999)", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gf3") },
    },
    {
      id: "gf4", type: "gfyFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCFullYear()", desc: "Si necesitás el año en UTC", color: "#c084fc", state: stateOf("gf4") },
    },
  ];

  const edges = [
    ["gf1", "gf2", "invoca .getFullYear()"],
    ["gf2", "gf3", "retorna number / NaN"],
    ["gf3", "gf4", "o UTC con getUTCFullYear()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getFullYear()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene el año getFullYear()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getFullYear() devuelve el año según la hora local (o NaN si es inválida)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE AÑO
   ══════════════════════════════════════════════ */
function DateGetFullYearDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo año…" : "Simular date.getFullYear()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🕒 INSTANCIA</span>
            <span className="mut-side-title">date</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>Date (hora local)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.getFullYear()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📆 AÑO" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "YYYY (number)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getFullYear() para ver la lectura del año."}
        {phase === "running" && "⚙️ Obteniendo el año según la hora local…"}
        {phase === "done" && "✅ Leído: getFullYear() devuelve el año de 4 dígitos (para años entre 1000 y 9999) según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 8, 10);\nconsole.log(d.getFullYear());",
    question: "¿Qué devuelve `getFullYear()` para una fecha en el año `2026`?",
    hint: "Devuelve el año de cuatro dígitos (2026) según la hora local.",
    options: [
      { text: "2026", correct: true, feedback: "✅ getFullYear() devuelve 2026 (el año completo de 4 dígitos según la hora local)." },
      { text: "26", correct: false, feedback: "❌ A diferencia del antiguo getYear(), getFullYear() devuelve el año de 4 dígitos (2026)." },
      { text: "126", correct: false, feedback: "❌ No resta 1900." },
      { text: '"2026" (string)', correct: false, feedback: "❌ Devuelve un número (number), no una cadena." },
    ],
    explanation: "`getFullYear()` devuelve un número con el año de cuatro dígitos (para años entre 1000 y 9999) según la hora local.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getFullYear()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getFullYear()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getFullYear() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN para fechas inválidas." },
      { text: "1970", correct: false, feedback: "❌ No recurre a 1970; devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Para una instancia de `Date` inválida, `getFullYear()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getFullYear()?",
    question: "¿Según qué hora evalúa el año `Date.prototype.getFullYear()`?",
    hint: "Según la hora local (mientras que getUTCFullYear() lo hace según UTC).",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getFullYear() devuelve el año según la hora local." },
      { text: "Siempre en UTC ignorando la hora local", correct: false, feedback: "❌ El método que devuelve el año según UTC es getUTCFullYear()." },
      { text: "En hora de Greenwich fija sin importar la configuración local", correct: false, feedback: "❌ getFullYear() usa la hora local." },
      { text: "En un formato de cadena de texto", correct: false, feedback: "❌ Devuelve un número en hora local." },
    ],
    explanation: "`getFullYear()` devuelve el año según la hora local; `getUTCFullYear()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener el año en UTC en lugar de la hora local?",
    question: "¿Qué método devuelve el año de una fecha según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCFullYear().",
    options: [
      { text: "Date.prototype.getUTCFullYear()", correct: true, feedback: "✅ getUTCFullYear() devuelve el año según UTC." },
      { text: "Date.prototype.getFullYearUTC()", correct: false, feedback: "❌ El nombre estándar del método es getUTCFullYear()." },
      { text: "Date.prototype.getYear()", correct: false, feedback: "❌ getYear() es un método obsoleto." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCFullYear()` obtiene el año según UTC.",
  },
  {
    code: "// ¿Qué método se usa para modificar el año de una instancia Date?",
    question: "¿Qué método de `Date.prototype` establece el año completo de una instancia `Date` (según la hora local)?",
    hint: "Date.prototype.setFullYear().",
    options: [
      { text: "Date.prototype.setFullYear()", correct: true, feedback: "✅ setFullYear() establece el año completo para una fecha dada según la hora local." },
      { text: "Date.prototype.getFullYear(2028)", correct: false, feedback: "❌ getFullYear() es para leer el año, no para modificarlo." },
      { text: "Date.prototype.updateYear()", correct: false, feedback: "❌ El método estándar es setFullYear()." },
      { text: "Date.prototype.setYear()", correct: false, feedback: "❌ setYear() está obsoleto; se recomienda setFullYear()." },
    ],
    explanation: "`Date.prototype.setFullYear()` establece el año completo en una instancia `Date`.",
  },
  {
    code: "console.log(typeof new Date().getFullYear());",
    question: "¿Qué devuelve `typeof new Date().getFullYear()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getFullYear() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number, no un string." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un número." },
    ],
    explanation: "`Date.prototype.getFullYear()` devuelve un `number`.",
  },
  {
    code: "// Para años entre 1000 y 9999, ¿cuántos dígitos tiene el año devuelto por getFullYear()?",
    question: "Para años comprendidos entre `1000` y `9999`, ¿cómo devuelve el año `getFullYear()`?",
    hint: "Como un número de cuatro dígitos (por ejemplo, 2026).",
    options: [
      { text: "Como un valor de cuatro dígitos (por ejemplo, 2026)", correct: true, feedback: "✅ Para años entre 1000 y 9999, getFullYear() devuelve el año de cuatro dígitos." },
      { text: "Siempre de dos dígitos", correct: false, feedback: "❌ Devuelve cuatro dígitos para años entre 1000 y 9999." },
      { text: "En números romanos", correct: false, feedback: "❌ Devuelve un número arábigo." },
      { text: "Como índice basado en 0", correct: false, feedback: "❌ A diferencia de getMonth() (0–11), el año es el valor del año (p. ej., 2026)." },
    ],
    explanation: "Para años entre `1000` y `9999`, `getFullYear()` devuelve el año de cuatro dígitos.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getFullYear()?",
    question: "¿Cuántos parámetros acepta `date.getFullYear()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getFullYear() no acepta parámetros." },
      { text: "El formato de salida", correct: false, feedback: "❌ No recibe parámetros." },
      { text: "La zona horaria", correct: false, feedback: "❌ No recibe parámetros." },
      { text: "Un booleano para UTC", correct: false, feedback: "❌ Para UTC existe getUTCFullYear()." },
    ],
    explanation: "`Date.prototype.getFullYear()` no recibe argumentos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿qué diferencia hay entre getMonth() y getFullYear()?",
    question: "¿Qué diferencia clave hay entre `getMonth()` y `getFullYear()` en una instancia `Date`?",
    hint: "getMonth() está indexado desde 0 (0–11); getFullYear() devuelve el año completo (p. ej., 2026).",
    options: [
      { text: "getMonth() empieza en 0 (0 = enero, 11 = diciembre), mientras que getFullYear() devuelve el año completo (ej. 2026)", correct: true, feedback: "✅ getMonth() es base 0 (0–11) y getFullYear() devuelve el año tal cual (ej. 2026)." },
      { text: "getFullYear() empieza en 0 desde el año 2000", correct: false, feedback: "❌ getFullYear() devuelve 2026, no un índice desde 2000." },
      { text: "getMonth() devuelve un string y getFullYear() un booleano", correct: false, feedback: "❌ Ambos devuelven números." },
      { text: "No hay diferencia", correct: false, feedback: "❌ getMonth() es base 0; getFullYear() es el año completo." },
    ],
    explanation: "`getMonth()` devuelve un índice de `0` a `11`, mientras que `getFullYear()` devuelve el año completo.",
  },
  {
    code: "const f = new Date(2026, 11, 31);\nconst anioActual = new Date().getFullYear();\nconsole.log(f.getFullYear(), anioActual);",
    question: "¿Para qué se utiliza habitualmente `getFullYear()` en interfaces y lógica de fechas?",
    hint: "Para mostrar el año actual (p. ej., en pies de página o encabezados) o filtrar/agrupar fechas por año.",
    options: [
      { text: "Para obtener el año de una fecha (como el año actual en un pie de página o filtros por año)", correct: true, feedback: "✅ Obtener el año actual o el año de una fecha específica es un uso directo y habitual de getFullYear()." },
      { text: "Para calcular milisegundos desde 1970", correct: false, feedback: "❌ Para milisegundos desde 1970 se usa getTime() o Date.now()." },
      { text: "Para validar direcciones de correo electrónico", correct: false, feedback: "❌ No tiene relación con correos electrónicos." },
      { text: "Para convertir un arreglo en cadena", correct: false, feedback: "❌ Es un método de Date." },
    ],
    explanation: "`getFullYear()` permite extraer el año de una instancia `Date` para mostrarlo, filtrarlo o compararlo.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getFullYear(): año en hora local, 4 dígitos, NaN en fechas inválidas y diferencia con getUTCFullYear()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de hora local vs UTC o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getFullYear() devuelve el año de 4 dígitos (para 1000–9999) según la hora local, o NaN si es inválida." };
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

function DateGetFullYearChallenge() {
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
  getFullYear: {
    emoji: "📆",
    title: "Date.prototype.getFullYear()",
    desc: "devuelve el año de cuatro dígitos (1000–9999) según la hora local",
    color: "#38bdf8",
    code: "const anio = new Date().getFullYear();",
    role: "Centro de esta página: método de instancia de Date que retorna el año en hora local (o NaN si la fecha es inválida).",
    extremo: "LECTURA DE AÑO",
    accion: "RETORNA AÑO LOCAL",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcFullYear: {
    emoji: "🌐",
    title: "getUTCFullYear()",
    desc: "devuelve el año de la fecha según la hora universal coordinada (UTC)",
    color: "#4ade80",
    code: "const anioUtc = new Date().getUTCFullYear();",
    role: "Alternativa cuando necesitás el año en UTC en lugar de la hora local del dispositivo.",
    extremo: "ZONA UTC",
    accion: "RETORNA AÑO UTC",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setFullYear: {
    emoji: "🛠️",
    title: "setFullYear()",
    desc: "establece el año completo para una fecha dada según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setFullYear(2027);",
    role: "Permite modificar el año de una instancia Date existente según la hora local.",
    extremo: "ESCRITURA DE AÑO",
    accion: "MODIFICA AÑO",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  getMonthPart: {
    emoji: "🗓️",
    title: "getMonth() (0–11)",
    desc: "otro componente de lectura de Date, pero con índice base 0",
    color: "#c084fc",
    code: "const mesIdx = new Date().getMonth(); // 0 = enero",
    role: "Contrasta con getFullYear(): getMonth() empieza en 0, mientras que getFullYear() entrega el año completo.",
    extremo: "OTRO COMPONENTE",
    accion: "LEE MES BASE 0",
    retorno: "number (0–11)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetFullYearConceptMap() {
  const [selected, setSelected] = useState("getFullYear");

  const positions = {
    getFullYear: { x: 330, y: 170 },
    utcFullYear: { x: 40, y: 20 },
    setFullYear: { x: 620, y: 20 },
    getMonthPart: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gfyConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-uf", target: "utcFullYear", sh: "l", th: "b", label: "hora local vs UTC", color: "#4ade80", animated: true },
    { id: "e-sf", target: "setFullYear", sh: "r", th: "b", label: "modifica con setFullYear()", color: "#fbbf24" },
    { id: "e-gm", target: "getMonthPart", sh: "b", th: "t", label: "vs getMonth() (0–11)", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getFullYear",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getFullYear" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getfullyear") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getfullyear", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getFullYear() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetFullYearPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📆</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getFullYear()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getFullYear()</code> de las instancias de <code>Date</code> devuelve el año de la fecha especificada según la hora local (devolviendo un valor de cuatro dígitos para años entre 1000 y 9999, o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para extraer el año completo según la hora local, evitando las ambigüedades históricas de métodos obsoletos como <code>getYear()</code>.
        </p>
        <CodeBlock code={'const fecha = new Date("2026-07-20T10:00:00");\nconsole.log(fecha.getFullYear()); // 2026'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el año actual o el año de una fecha específica según la hora local</li>
          <li>Mostrar el año en interfaces (encabezados, pies de página, etiquetas o resúmenes)</li>
          <li>Filtrar, agrupar o validar registros por año</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee la fecha de la instancia de <code>Date</code> según la hora local. Devuelve un número que representa el año (de cuatro dígitos para años entre 1000 y 9999), o <code>NaN</code> si la fecha no es válida. Si necesitás el año en UTC en lugar de la hora local, usá <code>getUTCFullYear()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getFullYear()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Año de cuatro dígitos (para años entre 1000 y 9999) según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getFullYear()</code> sobre fechas en hora local, el límite cerca de medianoche UTC y una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetFullYearSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetFullYearExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de año</h3>
        <DateGetFullYearDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Leer el año actual en hora local</h4>
            <CodeBlock code={'const anioActual = new Date().getFullYear();\nconsole.log(anioActual);'} />
          </div>
          <div className="example-item">
            <h4>2. Comparar getFullYear() (hora local) con getUTCFullYear() (UTC)</h4>
            <CodeBlock code={'const inst = new Date("2026-01-01T00:00:00.000Z");\nconsole.log("Local:", inst.getFullYear());\nconsole.log("UTC:", inst.getUTCFullYear()); // 2026'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve NaN</h4>
            <CodeBlock code={'const invalida = new Date("no-valida");\nconsole.log(invalida.getFullYear()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getFullYear()</code> devuelve <code>NaN</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar la diferencia entre hora local y UTC cerca del cambio de año</strong>
              <code>getFullYear()</code> usa la hora local; si necesitás UTC, usá <code>getUTCFullYear()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Aplicar la lógica de mes base 0 al año</strong>
              <code>getMonth()</code> empieza en <code>0</code> (enero), mientras que <code>getFullYear()</code> devuelve el año completo.
            </div>
          </div>
        </div>

        <DateGetFullYearChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Año en interfaz:</strong> mostrar el año vigente en pies de página, derechos de autor o encabezados.</li>
          <li><Briefcase size={14} /> <strong>Filtros por año:</strong> agrupar o filtrar eventos, facturas o registros según su año local.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas comprobando si <code>getFullYear()</code> resulta en <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetFullYearConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getFullYear()</code> es como <strong>mirar la página del año en el calendario de pared de tu habitación (hora local)</strong>: te dice el año completo de cuatro dígitos directamente, a diferencia de <code>getUTCFullYear()</code> que mira el reloj universal UTC.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getFullYear" target="_blank" rel="noreferrer">
              Date.prototype.getFullYear()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getfullyear)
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
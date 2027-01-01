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
import "./DateGetDatePage.css";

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
function GetDateFlowNode({ data }) {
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

function GetDateConceptNode({ data }) {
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

const nodeTypes = { gdFlow: GetDateFlowNode, gdConcept: GetDateConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const DAY_CASES = [
  {
    id: "DAY_23",
    tag: "DÍA DEL MES (1–31)",
    title: "new Date(2026, 4, 23)",
    code: "const d = new Date(2026, 4, 23);\nconst diaMes = d.getDate(); // 23",
    getDayNum: () => new Date(2026, 4, 23).getDate(),
    note: "Devuelve el día del mes (un número entero de 1 a 31) de la fecha especificada según la hora local.",
  },
  {
    id: "DAY_31",
    tag: "FIN DE MES",
    title: "new Date(2026, 11, 31)",
    code: "const d = new Date(2026, 11, 31);\nconst diaMes = d.getDate(); // 31",
    getDayNum: () => new Date(2026, 11, 31).getDate(),
    note: "A diferencia de getMonth() (0–11) y getDay() (0–6), getDate() comienza en 1 para el primer día del mes.",
  },
  {
    id: "NOW_LOCAL",
    tag: "INSTANCIA ACTUAL",
    title: "new Date()",
    code: "const d = new Date();\nconst diaMes = d.getDate();",
    getDayNum: () => new Date().getDate(),
    note: "Extrae el día del mes en hora local para la instancia Date actual.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst diaMes = d.getDate(); // NaN',
    getDayNum: () => new Date("fecha-invalida").getDate(),
    note: "Si la instancia de Date es inválida (Invalid Date), getDate() devuelve NaN.",
  },
];

function DateGetDateSimulator() {
  const [selectedId, setSelectedId] = useState("DAY_23");
  const [dayVal, setDayVal] = useState(() => new Date(2026, 4, 23).getDate());

  const current = DAY_CASES.find((c) => c.id === selectedId) || DAY_CASES[0];

  const pickCase = (id) => {
    const found = DAY_CASES.find((c) => c.id === id) || DAY_CASES[0];
    setSelectedId(found.id);
    setDayVal(found.getDayNum());
  };

  const reset = () => {
    pickCase("DAY_23");
  };

  const isNaNResult = Number.isNaN(dayVal);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {DAY_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getDate()</code>:
          </div>

          <div className="dgd-cases-grid">
            {DAY_CASES.map((c) => {
              const val = c.getDayNum();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgd-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgd-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "1–31"}</span>
                  </div>
                  <div className="dgd-case-key">{c.title}</div>
                  <div className="dgd-case-val">getDate() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(dayVal)}`} />
          </div>

          <div className="dgd-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getDate()</div>
          <div className="pop-return-value">{String(dayVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> entero del <code>1</code> al <code>31</code> con el día del mes según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getDate()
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
          <span className="state-desc">1 a 31 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">base</span>
          <span className="state-value">1</span>
          <span className="state-desc">Empieza en 1, no 0.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgd-nan" : "dgd-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "1–31"}
          </motion.span>
          <span className="state-desc">Día del mes local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee el día.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener o crear una instancia Date", line: "const fecha = new Date(2026, 11, 31);" },
  { tag: "paso 2 · invocar fecha.getDate() sin argumentos", line: "const diaMes = fecha.getDate(); // devuelve 1..31 según hora local" },
  { tag: "paso 3 · no confundir con getDay() (día de la semana 0..6)", line: "// getDate() -> día del mes (1..31) | getDay() -> día de la semana (0..6)" },
  { tag: "paso 4 · usar el día del mes en lógica o formato", line: "console.log(`Día del mes: ${diaMes}`);" },
];

function DateGetDateExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gd1", "gd2", "gd3", "gd4"];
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
      id: "gd1", type: "gdFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gd1") },
    },
    {
      id: "gd2", type: "gdFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getDate()", desc: "Lee el día del mes según hora local", color: "#fbbf24", state: stateOf("gd2") },
    },
    {
      id: "gd3", type: "gdFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO 1–31", title: "Día del mes (base 1)", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gd3") },
    },
    {
      id: "gd4", type: "gdFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCDate()", desc: "Si necesitás el día del mes en UTC", color: "#c084fc", state: stateOf("gd4") },
    },
  ];

  const edges = [
    ["gd1", "gd2", "invoca .getDate()"],
    ["gd2", "gd3", "retorna 1–31 o NaN"],
    ["gd3", "gd4", "o UTC con getUTCDate()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getDate()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene el día del mes getDate()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getDate() devuelve un número del 1 al 31 según la hora local (o NaN si es inválida)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DEL DÍA DEL MES
   ══════════════════════════════════════════════ */
function DateGetDateDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo día…" : "Simular date.getDate()"}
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
          <span className="mut-arrow-label">.getDate()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📍 DÍA 1–31" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "1..31 (o NaN)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getDate() para ver cómo extrae el día del mes."}
        {phase === "running" && "⚙️ Obteniendo el día del mes (1–31) según la hora local…"}
        {phase === "done" && "✅ Leído: getDate() devuelve un número entero del 1 al 31 según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 0, 1);\nconsole.log(d.getDate());",
    question: "¿Qué devuelve `getDate()` para el primer día de enero?",
    hint: "El día del mes empieza en 1 (1–31).",
    options: [
      { text: "1", correct: true, feedback: "✅ El primer día del mes devuelve 1 en getDate()." },
      { text: "0", correct: false, feedback: "❌ A diferencia de getMonth() (0–11) y getDay() (0–6), getDate() empieza en 1." },
      { text: "31", correct: false, feedback: "❌ Es el día 1 del mes." },
      { text: "NaN", correct: false, feedback: "❌ Es una fecha válida y su día del mes es 1." },
    ],
    explanation: "`getDate()` devuelve un número del `1` al `31` para el día del mes; el primer día es `1`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿qué diferencia hay entre getDate() y getDay()?",
    question: "¿En qué se diferencian `Date.prototype.getDate()` y `Date.prototype.getDay()`?",
    hint: "getDate() devuelve el día del mes (1–31); getDay() devuelve el día de la semana (0 = domingo, 6 = sábado).",
    options: [
      { text: "getDate() devuelve el día del mes (1–31), mientras que getDay() devuelve el día de la semana (0–6)", correct: true, feedback: "✅ getDate() es el día del mes (1–31) y getDay() es el día de la semana (0–6)." },
      { text: "getDate() devuelve el día de la semana y getDay() el día del mes", correct: false, feedback: "❌ Es al revés: getDate() es el día del mes (1–31) y getDay() el día de la semana (0–6)." },
      { text: "Ambos devuelven el mes del año", correct: false, feedback: "❌ Para el mes se usa getMonth()." },
      { text: "No hay diferencia", correct: false, feedback: "❌ Representan magnitudes distintas del calendario." },
    ],
    explanation: "`getDate()` devuelve el día del mes (`1`–`31`), mientras que `getDay()` devuelve el día de la semana (`0`–`6`).",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getDate()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getDate()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getDate() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN para una fecha inválida." },
      { text: "1", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Cuando la instancia de `Date` es inválida, `getDate()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getDate()?",
    question: "¿Según qué hora devuelve el día del mes `Date.prototype.getDate()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getDate() devuelve el día del mes según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para obtener el día del mes en UTC existe getUTCDate()." },
      { text: "En formato de cadena", correct: false, feedback: "❌ Devuelve un número (1–31 o NaN)." },
      { text: "En milisegundos", correct: false, feedback: "❌ Devuelve el número de día del mes (1–31)." },
    ],
    explanation: "`getDate()` devuelve el día del mes según la hora local; `getUTCDate()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener el día del mes según UTC?",
    question: "¿Qué método devuelve el día del mes (1–31) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCDate().",
    options: [
      { text: "Date.prototype.getUTCDate()", correct: true, feedback: "✅ getUTCDate() devuelve el día del mes según UTC." },
      { text: "Date.prototype.getDateUTC()", correct: false, feedback: "❌ El método estándar es getUTCDate()." },
      { text: "Date.prototype.getUTCDay()", correct: false, feedback: "❌ getUTCDay() devuelve el día de la semana (0–6) en UTC." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCDate()` devuelve el día del mes según UTC.",
  },
  {
    code: "// ¿Qué método establece el día del mes en una instancia Date según la hora local?",
    question: "¿Qué método de `Date.prototype` establece el día del mes para una fecha dada según la hora local?",
    hint: "Date.prototype.setDate().",
    options: [
      { text: "Date.prototype.setDate()", correct: true, feedback: "✅ setDate() establece el día del mes de la instancia Date según la hora local." },
      { text: "Date.prototype.getDate(15)", correct: false, feedback: "❌ getDate() lee el día del mes, no lo modifica." },
      { text: "Date.prototype.updateDate()", correct: false, feedback: "❌ El método estándar es setDate()." },
      { text: "Date.prototype.setDayOfMonth()", correct: false, feedback: "❌ El método estándar es setDate()." },
    ],
    explanation: "`Date.prototype.setDate()` asigna el día del mes en la instancia `Date` según la hora local.",
  },
  {
    code: "console.log(typeof new Date().getDate());",
    question: "¿Qué devuelve `typeof new Date().getDate()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getDate() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.getDate()` devuelve un `number`.",
  },
  {
    code: "const d = new Date(2026, 4, 23);\nconsole.log(d.getDate());",
    question: "¿Qué devuelve `d.getDate()` para `new Date(2026, 4, 23)`?",
    hint: "23.",
    options: [
      { text: "23", correct: true, feedback: "✅ El tercer argumento de new Date(año, mes, día) es el día del mes: 23." },
      { text: "4", correct: false, feedback: "❌ 4 es el mes (mayo en base 0)." },
      { text: "2026", correct: false, feedback: "❌ 2026 es el año." },
      { text: "24", correct: false, feedback: "❌ getDate() es base 1 y el argumento es 23." },
    ],
    explanation: "En `new Date(2026, 4, 23)`, el día del mes es `23`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getDate()?",
    question: "¿Cuántos argumentos acepta `date.getDate()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getDate() no acepta argumentos." },
      { text: "El mes", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "La zona horaria", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "Un formato de fecha", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getDate()` no toma parámetros.",
  },
  {
    code: "// ¿Cuál es el rango válido de días del mes devueltos por getDate() en una fecha válida?",
    question: "¿Entre qué valores enteros se encuentra el día del mes devuelto por `getDate()` en una fecha válida?",
    hint: "De 1 a 31.",
    options: [
      { text: "De 1 a 31", correct: true, feedback: "✅ El día del mes va de 1 a 31." },
      { text: "De 0 a 30", correct: false, feedback: "❌ El día del mes empieza en 1, no en 0." },
      { text: "De 0 a 6", correct: false, feedback: "❌ 0 a 6 corresponde al día de la semana (getDay())." },
      { text: "De 0 a 11", correct: false, feedback: "❌ 0 a 11 corresponde al mes (getMonth())." },
    ],
    explanation: "Para una fecha válida, `getDate()` devuelve un entero entre `1` y `31`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getDate(): día del mes (1–31), diferencia con getDay() y getMonth(), NaN en fechas inválidas y getUTCDate()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de getDate() vs getDay() o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getDate() devuelve el día del mes (1–31) según la hora local, o NaN si la fecha es inválida." };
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

function DateGetDateChallenge() {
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
  getDate: {
    emoji: "📍",
    title: "Date.prototype.getDate()",
    desc: "devuelve el día del mes (1–31) según la hora local (o NaN si es inválida)",
    color: "#38bdf8",
    code: "const diaMes = new Date().getDate(); // 1..31",
    role: "Centro de esta página: método de instancia de Date que retorna el número de día del mes según la hora local.",
    extremo: "LECTURA DE DÍA",
    accion: "RETORNA DÍA DEL MES",
    retorno: "number (1–31 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  getDayComp: {
    emoji: "📅",
    title: "getDay() (0–6)",
    desc: "devuelve el día de la semana (0 = domingo), no el día del mes",
    color: "#4ade80",
    code: "const diaSemana = new Date().getDay(); // 0..6",
    role: "Diferencia clave: getDate() es el día del mes (1–31), mientras getDay() es el día de la semana (0–6).",
    extremo: "DÍA DE SEMANA",
    accion: "RETORNA DÍA SEMANA",
    retorno: "number (0–6)",
    muta: "NO",
    costo: "O(1)",
  },
  setDateComp: {
    emoji: "🛠️",
    title: "setDate()",
    desc: "establece el día del mes de una instancia Date según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setDate(15);",
    role: "Permite modificar el día del mes de una instancia Date existente.",
    extremo: "ESCRITURA DE DÍA",
    accion: "MODIFICA DÍA MES",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  utcDateComp: {
    emoji: "🌐",
    title: "getUTCDate()",
    desc: "devuelve el día del mes (1–31) según la hora universal coordinada (UTC)",
    color: "#c084fc",
    code: "const diaUtc = new Date().getUTCDate(); // 1..31",
    role: "Variante en UTC cuando necesitás el día del mes en tiempo universal.",
    extremo: "ZONA UTC",
    accion: "RETORNA DÍA UTC",
    retorno: "number (1–31 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetDateConceptMap() {
  const [selected, setSelected] = useState("getDate");

  const positions = {
    getDate: { x: 330, y: 170 },
    getDayComp: { x: 40, y: 20 },
    setDateComp: { x: 620, y: 20 },
    utcDateComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gdConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gd", target: "getDayComp", sh: "l", th: "b", label: "día del mes vs semana", color: "#4ade80", animated: true },
    { id: "e-sd", target: "setDateComp", sh: "r", th: "b", label: "modifica con setDate()", color: "#fbbf24" },
    { id: "e-ud", target: "utcDateComp", sh: "b", th: "t", label: "hora local vs UTC", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getDate",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getDate" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getdate") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getdate", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getDate() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetDatePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📍</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getDate()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getDate()</code> de las instancias de <code>Date</code> devuelve el día del mes para la fecha especificada según la hora local, como un número entero entre <code>1</code> y <code>31</code> (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> que lee el número de día dentro del mes (`1` a `31`) según la hora local, sin modificar la instancia.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 23);\nconsole.log(fecha.getDate()); // 23'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el día del mes (1–31) de una fecha según la hora local</li>
          <li>Construir o formatear fechas legibles junto con mes y año</li>
          <li>Aplicar reglas recurrentes según el día del mes (vencimientos, cortes o recordatorios)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee el día del mes de la instancia de <code>Date</code> según la hora local, devolviendo un número entero de <code>1</code> a <code>31</code> (o <code>NaN</code> si la fecha es inválida). A diferencia de <code>getMonth()</code> (0–11) y <code>getDay()</code> (0–6), <code>getDate()</code> comienza en <code>1</code>. Si necesitás el día del mes en UTC, usá <code>getUTCDate()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getDate()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Entero del <code>1</code> al <code>31</code> con el día del mes según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getDate()</code> en distintos días del mes (1–31) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetDateSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetDateExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción del día del mes</h3>
        <DateGetDateDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Leer el día del mes actual en hora local</h4>
            <CodeBlock code={'const diaHoy = new Date().getDate();\nconsole.log(diaHoy); // número entre 1 y 31'} />
          </div>
          <div className="example-item">
            <h4>2. Diferenciar getDate() (día del mes 1–31) de getDay() (día de la semana 0–6)</h4>
            <CodeBlock code={'const d = new Date(2026, 4, 23);\nconsole.log("Día del mes:", d.getDate()); // 23\nconsole.log("Día de la semana:", d.getDay()); // 0..6'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve NaN</h4>
            <CodeBlock code={'const invalida = new Date("invalida");\nconsole.log(invalida.getDate()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir getDate() con getDay()</strong>
              <code>getDate()</code> devuelve el día del mes (<code>1–31</code>), mientras que <code>getDay()</code> devuelve el día de la semana (<code>0–6</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar getDate() como base 0 igual que getMonth()</strong>
              El día del mes empieza en <code>1</code>, no en <code>0</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la fecha es inválida, <code>getDate()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateGetDateChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Formateo de fechas:</strong> combinar <code>getDate()</code>, <code>getMonth() + 1</code> y <code>getFullYear()</code> para mostrar fechas legibles.</li>
          <li><Briefcase size={14} /> <strong>Reglas por día de mes:</strong> ejecutar comprobaciones o recordatorios en días específicos del mes.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas si <code>getDate()</code> devuelve <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetDateConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getDate()</code> es como <strong>leer el número grande del día impreso en el cuadro del calendario de hoy (del 1 al 31)</strong>, sin confundirlo con el nombre del día de la semana (<code>getDay()</code>) ni con el número de mes (<code>getMonth()</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getDate" target="_blank" rel="noreferrer">
              Date.prototype.getDate()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getdate)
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
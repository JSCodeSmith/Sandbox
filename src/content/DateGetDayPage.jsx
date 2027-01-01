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
import "./DateGetDayPage.css";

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
function GetDayFlowNode({ data }) {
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

function GetDayConceptNode({ data }) {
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

const nodeTypes = { gdyFlow: GetDayFlowNode, gdyConcept: GetDayConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const WEEKDAY_NAMES = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"];

const WEEKDAY_CASES = [
  {
    id: "SUN_0",
    tag: "DOMINGO = 0",
    title: "new Date(2026, 4, 24)",
    code: "const d = new Date(2026, 4, 24);\nconst diaSem = d.getDay(); // 0 (domingo)",
    getDayVal: () => new Date(2026, 4, 24).getDay(),
    note: "0 corresponde a domingo (no a lunes). El rango válido para una fecha válida es 0 (domingo) a 6 (sábado).",
  },
  {
    id: "THU_4",
    tag: "DÍA INTERMEDIO",
    title: "new Date(2026, 11, 31)",
    code: "const d = new Date(2026, 11, 31);\nconst diaSem = d.getDay(); // 4 (jueves)",
    getDayVal: () => new Date(2026, 11, 31).getDay(),
    note: "Devuelve el día de la semana (0–6) de la fecha especificada según la hora local.",
  },
  {
    id: "SAT_6",
    tag: "SÁBADO = 6",
    title: "new Date(2026, 4, 23)",
    code: "const d = new Date(2026, 4, 23);\nconst diaSem = d.getDay(); // 6 (sábado)",
    getDayVal: () => new Date(2026, 4, 23).getDay(),
    note: "Sábado corresponde al valor 6.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst diaSem = d.getDay(); // NaN',
    getDayVal: () => new Date("fecha-invalida").getDay(),
    note: "Si la instancia de Date es inválida (Invalid Date), getDay() devuelve NaN.",
  },
];

function DateGetDaySimulator() {
  const [selectedId, setSelectedId] = useState("SUN_0");
  const [dayVal, setDayVal] = useState(() => new Date(2026, 4, 24).getDay());

  const current = WEEKDAY_CASES.find((c) => c.id === selectedId) || WEEKDAY_CASES[0];

  const pickCase = (id) => {
    const found = WEEKDAY_CASES.find((c) => c.id === id) || WEEKDAY_CASES[0];
    setSelectedId(found.id);
    setDayVal(found.getDayVal());
  };

  const reset = () => {
    pickCase("SUN_0");
  };

  const isNaNResult = Number.isNaN(dayVal);
  const weekdayLabel = !isNaNResult && WEEKDAY_NAMES[dayVal] ? WEEKDAY_NAMES[dayVal] : "NaN";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {WEEKDAY_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getDay()</code>:
          </div>

          <div className="dgdy-cases-grid">
            {WEEKDAY_CASES.map((c) => {
              const val = c.getDayVal();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgdy-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgdy-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "0–6"}</span>
                  </div>
                  <div className="dgdy-case-key">{c.title}</div>
                  <div className="dgdy-case-val">getDay() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// getDay() -> ${String(dayVal)} (${weekdayLabel})`} />
          </div>

          <div className="dgdy-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getDay()</div>
          <div className="pop-return-value">{String(dayVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> entero del <code>0</code> (domingo) al <code>6</code> (sábado) según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getDay()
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
          <span className="state-desc">0 a 6 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">0 equivale a</span>
          <span className="state-value" style={{ fontSize: 10 }}>domingo</span>
          <span className="state-desc">6 es sábado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgdy-nan" : "dgdy-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "0–6"}
          </motion.span>
          <span className="state-desc">Día de la semana.</span>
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
  { tag: "paso 1 · obtener o crear una instancia Date", line: "const fecha = new Date(2026, 4, 24);" },
  { tag: "paso 2 · invocar fecha.getDay() sin argumentos", line: "const diaSemana = fecha.getDay(); // 0 = domingo .. 6 = sábado" },
  { tag: "paso 3 · mapear el índice (0–6) al nombre del día", line: "const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];" },
  { tag: "paso 4 · recordar: getDay() != getDate()", line: "// getDay() = día de la semana (0–6) | getDate() = día del mes (1–31)" },
];

function DateGetDayExecutionFlow() {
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
      id: "gd1", type: "gdyFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gd1") },
    },
    {
      id: "gd2", type: "gdyFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getDay()", desc: "0 = domingo, 6 = sábado", color: "#fbbf24", state: stateOf("gd2") },
    },
    {
      id: "gd3", type: "gdyFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO 0–6", title: "Índice de día semanal", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gd3") },
    },
    {
      id: "gd4", type: "gdyFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCDay()", desc: "Si necesitás el día de la semana en UTC", color: "#c084fc", state: stateOf("gd4") },
    },
  ];

  const edges = [
    ["gd1", "gd2", "invoca .getDay()"],
    ["gd2", "gd3", "retorna 0–6 o NaN"],
    ["gd3", "gd4", "o UTC con getUTCDay()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getDay()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene el día de la semana getDay()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getDay() devuelve un número del 0 (domingo) al 6 (sábado) según la hora local"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DEL DÍA DE LA SEMANA
   ══════════════════════════════════════════════ */
function DateGetDayDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo día…" : "Simular date.getDay()"}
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
          <span className="mut-arrow-label">.getDay()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧭 SEMANA 0–6" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "0..6 (o NaN)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getDay() para ver cómo extrae el día de la semana."}
        {phase === "running" && "⚙️ Obteniendo el día de la semana (0 = domingo .. 6 = sábado) según la hora local…"}
        {phase === "done" && "✅ Leído: getDay() devuelve un entero del 0 (domingo) al 6 (sábado) según la hora local, o NaN si es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "// ¿Qué día de la semana representa el valor 0 en Date.prototype.getDay()?",
    question: "⚠️ Caso trampa: cuando `getDay()` devuelve `0`, ¿a qué día de la semana corresponde?",
    hint: "0 corresponde a domingo (y 6 a sábado).",
    options: [
      { text: "Domingo", correct: true, feedback: "✅ En getDay(), 0 es domingo y 6 es sábado." },
      { text: "Lunes", correct: false, feedback: "❌ Error frecuente: 0 es domingo, no lunes." },
      { text: "Sábado", correct: false, feedback: "❌ Sábado es 6; 0 es domingo." },
      { text: "Miércoles", correct: false, feedback: "❌ Miércoles es 3; 0 es domingo." },
    ],
    explanation: "`getDay()` devuelve un número del `0` al `6` donde `0` es domingo y `6` es sábado.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getDay()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getDay()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getDay() devuelve NaN." },
      { text: "-1", correct: false, feedback: "❌ Devuelve NaN para una fecha inválida." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Cuando la instancia de `Date` es inválida, `getDay()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué rango numérico devuelve getDay() para una fecha válida?",
    question: "¿Entre qué valores enteros se encuentra el retorno de `getDay()` en una fecha válida?",
    hint: "De 0 a 6.",
    options: [
      { text: "De 0 a 6 (0 = domingo, 6 = sábado)", correct: true, feedback: "✅ getDay() devuelve un entero entre 0 y 6." },
      { text: "De 1 a 7", correct: false, feedback: "❌ Empieza en 0 (domingo) y termina en 6 (sábado)." },
      { text: "De 1 a 31", correct: false, feedback: "❌ 1 a 31 corresponde al día del mes (getDate())." },
      { text: "De 0 a 11", correct: false, feedback: "❌ 0 a 11 corresponde al mes (getMonth())." },
    ],
    explanation: "Para una fecha válida, `getDay()` devuelve un entero entre `0` y `6`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getDay()?",
    question: "¿Según qué hora devuelve el día de la semana `Date.prototype.getDay()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getDay() devuelve el día de la semana según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para obtener el día de la semana en UTC existe getUTCDay()." },
      { text: "En formato de texto", correct: false, feedback: "❌ Devuelve un número (0–6 o NaN)." },
      { text: "En milisegundos", correct: false, feedback: "❌ Devuelve el índice del día de la semana (0–6)." },
    ],
    explanation: "`getDay()` devuelve el día de la semana según la hora local; `getUTCDay()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener el día de la semana según UTC?",
    question: "¿Qué método devuelve el día de la semana (0–6) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCDay().",
    options: [
      { text: "Date.prototype.getUTCDay()", correct: true, feedback: "✅ getUTCDay() devuelve el día de la semana según UTC." },
      { text: "Date.prototype.getDayUTC()", correct: false, feedback: "❌ El método estándar es getUTCDay()." },
      { text: "Date.prototype.getUTCDate()", correct: false, feedback: "❌ getUTCDate() devuelve el día del mes (1–31) en UTC." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCDay()` devuelve el día de la semana según UTC.",
  },
  {
    code: "const dias = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'];\nconst d = new Date(2026, 4, 24);\nconsole.log(dias[d.getDay()]);",
    question: "¿Qué imprime `dias[d.getDay()]` para `new Date(2026, 4, 24)` (domingo)?",
    hint: "d.getDay() es 0, y dias[0] es 'Dom'.",
    options: [
      { text: "'Dom'", correct: true, feedback: "✅ 24 de mayo de 2026 es domingo (0), por lo que dias[0] es 'Dom'." },
      { text: "'Lun'", correct: false, feedback: "❌ 'Lun' está en el índice 1." },
      { text: "'Sáb'", correct: false, feedback: "❌ 'Sáb' está en el índice 6." },
      { text: "undefined", correct: false, feedback: "❌ 0 es un índice válido del arreglo dias." },
    ],
    explanation: "Como `getDay()` devuelve `0` para domingo, `dias[0]` evalúa a `'Dom'`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getDay()?",
    question: "¿Cuántos parámetros acepta `date.getDay()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getDay() no acepta argumentos." },
      { text: "Si la semana empieza en lunes", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "El idioma del día", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "La zona horaria", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getDay()` no toma argumentos.",
  },
  {
    code: "console.log(typeof new Date().getDay());",
    question: "¿Qué devuelve `typeof new Date().getDay()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getDay() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number, no un string." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.getDay()` devuelve un `number`.",
  },
  {
    code: "// ¿Qué método devuelve el día del mes (1–31) y no el día de la semana?",
    question: "¿Qué método de `Date.prototype` devuelve el día del mes (1–31) en lugar del día de la semana?",
    hint: "Date.prototype.getDate().",
    options: [
      { text: "Date.prototype.getDate()", correct: true, feedback: "✅ getDate() devuelve el día del mes (1–31), mientras getDay() devuelve el día de la semana (0–6)." },
      { text: "Date.prototype.getDay()", correct: false, feedback: "❌ getDay() devuelve el día de la semana (0–6)." },
      { text: "Date.prototype.getMonth()", correct: false, feedback: "❌ getMonth() devuelve el mes (0–11)." },
      { text: "Date.prototype.getFullYear()", correct: false, feedback: "❌ getFullYear() devuelve el año." },
    ],
    explanation: "`getDate()` devuelve el día del mes (`1–31`); `getDay()` devuelve el día de la semana (`0–6`).",
  },
  {
    code: "const d = new Date(2026, 4, 23); // sábado\nconst esFinDeSemana = d.getDay() === 0 || d.getDay() === 6;",
    question: "¿Qué valor tiene `esFinDeSemana` en este ejemplo?",
    hint: "23 de mayo de 2026 es sábado, por lo que getDay() es 6.",
    options: [
      { text: "true", correct: true, feedback: "✅ Sábado es 6, por lo que d.getDay() === 6 es true." },
      { text: "false", correct: false, feedback: "❌ 23 de mayo de 2026 es sábado (6), por lo que es true." },
      { text: "6", correct: false, feedback: "❌ La expresión con || y === evalúa a un booleano (true)." },
      { text: "NaN", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "Comprobar `0` (domingo) o `6` (sábado) con `getDay()` es una forma directa de detectar fines de semana.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getDay(): 0 = domingo, 6 = sábado, diferencia con getDate(), NaN en fechas inválidas y getUTCDay()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de 0 = domingo o getDay() vs getDate() que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getDay() devuelve un entero del 0 (domingo) al 6 (sábado) según la hora local, o NaN si la fecha es inválida." };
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

function DateGetDayChallenge() {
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
  getDay: {
    emoji: "🧭",
    title: "Date.prototype.getDay()",
    desc: "devuelve el día de la semana (0 = domingo .. 6 = sábado) según la hora local",
    color: "#38bdf8",
    code: "const diaSem = new Date().getDay(); // 0..6",
    role: "Centro de esta página: método de instancia de Date que retorna el día de la semana en hora local (o NaN si es inválida).",
    extremo: "DÍA DE SEMANA",
    accion: "RETORNA ÍNDICE 0–6",
    retorno: "number (0–6 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  getDateComp: {
    emoji: "📍",
    title: "getDate() (1–31)",
    desc: "devuelve el día del mes (1–31), no el día de la semana",
    color: "#4ade80",
    code: "const diaMes = new Date().getDate(); // 1..31",
    role: "Diferencia clave: getDay() es día de la semana (0–6) y getDate() es día del mes (1–31).",
    extremo: "DÍA DEL MES",
    accion: "RETORNA DÍA MES",
    retorno: "number (1–31 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcDayComp: {
    emoji: "🌐",
    title: "getUTCDay()",
    desc: "devuelve el día de la semana (0–6) según la hora universal coordinada (UTC)",
    color: "#fbbf24",
    code: "const diaUtc = new Date().getUTCDay(); // 0..6",
    role: "Alternativa para obtener el día de la semana en UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "RETORNA DÍA UTC",
    retorno: "number (0–6 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  weekArray: {
    emoji: "🗂️",
    title: "Arreglo de 7 días",
    desc: "el índice 0–6 encaja directo con un arreglo donde el índice 0 es domingo",
    color: "#c084fc",
    code: "const nombre = ['Dom', 'Lun', 'Mar', 'Mié', 'Jue', 'Vie', 'Sáb'][new Date().getDay()];",
    role: "Permite obtener el nombre o abreviatura del día de la semana sin condicionales repetitivos.",
    extremo: "FORMATO",
    accion: "MAPEA NOMBRE DÍA",
    retorno: "string / undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetDayConceptMap() {
  const [selected, setSelected] = useState("getDay");

  const positions = {
    getDay: { x: 330, y: 170 },
    getDateComp: { x: 40, y: 20 },
    utcDayComp: { x: 620, y: 20 },
    weekArray: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gdyConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gd", target: "getDateComp", sh: "l", th: "b", label: "semana (0–6) vs mes (1–31)", color: "#4ade80", animated: true },
    { id: "e-ud", target: "utcDayComp", sh: "r", th: "b", label: "hora local vs UTC", color: "#fbbf24" },
    { id: "e-wa", target: "weekArray", sh: "b", th: "t", label: "indexa arreglo de 7 días", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getDay",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getDay" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getday") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getday", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getDay() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetDayPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧭</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getDay()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getDay()</code> de las instancias de <code>Date</code> devuelve el día de la semana para la fecha especificada según la hora local, como un valor basado en cero donde <code>0</code> representa el domingo (y <code>6</code> el sábado), o <code>NaN</code> si la fecha es inválida.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para consultar en qué día de la semana cae una fecha según la hora local, devolviendo un entero de <code>0</code> a <code>6</code>.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 24);\nconsole.log(fecha.getDay()); // 0 (domingo)'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el día de la semana (0 = domingo .. 6 = sábado) de una fecha según la hora local</li>
          <li>Mostrar el nombre o abreviatura del día de la semana desde un arreglo</li>
          <li>Aplicar reglas según días hábiles o fines de semana</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee el día de la semana de la instancia de <code>Date</code> según la hora local: devuelve <code>0</code> para domingo, <code>1</code> para lunes, <code>2</code> para martes, <code>3</code> para miércoles, <code>4</code> para jueves, <code>5</code> para viernes y <code>6</code> para sábado (o <code>NaN</code> si la fecha es inválida). Si necesitás el día de la semana según UTC, usá <code>getUTCDay()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getDay()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Entero del <code>0</code> (domingo) al <code>6</code> (sábado) según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getDay()</code> en domingo (<code>0</code>), jueves (<code>4</code>), sábado (<code>6</code>) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetDaySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetDayExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción del día de la semana</h3>
        <DateGetDayDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Obtener nombre del día de la semana desde un arreglo</h4>
            <CodeBlock code={'const diasSemana = ["Domingo", "Lunes", "Martes", "Miércoles", "Jueves", "Viernes", "Sábado"];\nconst hoy = new Date();\nconsole.log(diasSemana[hoy.getDay()]);'} />
          </div>
          <div className="example-item">
            <h4>2. Detectar si una fecha cae en fin de semana (domingo = 0 o sábado = 6)</h4>
            <CodeBlock code={'const d = new Date(2026, 4, 23);\nconst esFinDeSemana = d.getDay() === 0 || d.getDay() === 6;\nconsole.log(esFinDeSemana); // true (sábado)'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: asumir que 0 es lunes o no prever NaN</h4>
            <CodeBlock code={'// 0 es domingo, no lunes:\nconsole.log(new Date(2026, 4, 24).getDay()); // 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").getDay()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que 0 es lunes</strong>
              En <code>getDay()</code>, <code>0</code> es domingo y <code>6</code> es sábado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir getDay() con getDate()</strong>
              <code>getDay()</code> es el día de la semana (<code>0–6</code>); <code>getDate()</code> es el día del mes (<code>1–31</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getDay()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateGetDayChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Etiquetas de día de semana:</strong> mostrar el día de la semana en calendarios, agendas o tarjetas de evento.</li>
          <li><Briefcase size={14} /> <strong>Reglas de programación:</strong> diferenciar atención o disponibilidad entre días de semana y fines de semana.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas si <code>getDay()</code> retorna <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetDayConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getDay()</code> es como <strong>mirar qué día de la semana cae hoy en un carrusel de 7 posiciones que empieza en Domingo (0) y termina en Sábado (6)</strong>, distinto del número del día dentro del mes (<code>getDate()</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getDay" target="_blank" rel="noreferrer">
              Date.prototype.getDay()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getday)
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
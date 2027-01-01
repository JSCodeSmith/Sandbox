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
import "./DateGetHoursPage.css";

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
function GetHoursFlowNode({ data }) {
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

function GetHoursConceptNode({ data }) {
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

const nodeTypes = { ghFlow: GetHoursFlowNode, ghConcept: GetHoursConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const HOUR_CASES = [
  {
    id: "AFTERNOON_15",
    tag: "FORMATO 24H (0–23)",
    title: "new Date(2026, 4, 23, 15, 30)",
    code: "const d = new Date(2026, 4, 23, 15, 30);\nconst hora = d.getHours(); // 15",
    getHourVal: () => new Date(2026, 4, 23, 15, 30).getHours(),
    note: "Devuelve un número entero de 0 a 23 según la hora local (15 representa las 3:00 p. m.).",
  },
  {
    id: "MIDNIGHT_0",
    tag: "MEDIANOCHE = 0",
    title: "new Date(2026, 4, 23, 0, 15)",
    code: "const d = new Date(2026, 4, 23, 0, 15);\nconst hora = d.getHours(); // 0",
    getHourVal: () => new Date(2026, 4, 23, 0, 15).getHours(),
    note: "La primera hora del día comienza en 0 (00:00 a 00:59).",
  },
  {
    id: "NIGHT_23",
    tag: "ÚLTIMA HORA = 23",
    title: "new Date(2026, 11, 31, 23, 0)",
    code: "const d = new Date(2026, 11, 31, 23, 0);\nconst hora = d.getHours(); // 23",
    getHourVal: () => new Date(2026, 11, 31, 23, 0).getHours(),
    note: "El valor máximo válido para la hora es 23 (23:00 a 23:59).",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst hora = d.getHours(); // NaN',
    getHourVal: () => new Date("fecha-invalida").getHours(),
    note: "Si la instancia de Date es inválida (Invalid Date), getHours() devuelve NaN.",
  },
];

function DateGetHoursSimulator() {
  const [selectedId, setSelectedId] = useState("AFTERNOON_15");
  const [hourVal, setHourVal] = useState(() => new Date(2026, 4, 23, 15, 30).getHours());

  const current = HOUR_CASES.find((c) => c.id === selectedId) || HOUR_CASES[0];

  const pickCase = (id) => {
    const found = HOUR_CASES.find((c) => c.id === id) || HOUR_CASES[0];
    setSelectedId(found.id);
    setHourVal(found.getHourVal());
  };

  const reset = () => {
    pickCase("AFTERNOON_15");
  };

  const isNaNResult = Number.isNaN(hourVal);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {HOUR_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getHours()</code>:
          </div>

          <div className="dgh-cases-grid">
            {HOUR_CASES.map((c) => {
              const val = c.getHourVal();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgh-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgh-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "0–23"}</span>
                  </div>
                  <div className="dgh-case-key">{c.title}</div>
                  <div className="dgh-case-val">getHours() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(hourVal)}`} />
          </div>

          <div className="dgh-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getHours()</div>
          <div className="pop-return-value">{String(hourVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> entero del <code>0</code> al <code>23</code> con la hora según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getHours()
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
          <span className="state-desc">0 a 23 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">formato</span>
          <span className="state-value" style={{ fontSize: 11 }}>24 horas</span>
          <span className="state-desc">0 es medianoche; 23 es 11 p. m.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgh-nan" : "dgh-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "0–23"}
          </motion.span>
          <span className="state-desc">Hora local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee la hora.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener o crear una instancia Date", line: "const fecha = new Date(2026, 11, 31, 22, 56);" },
  { tag: "paso 2 · invocar fecha.getHours() sin argumentos", line: "const hora = fecha.getHours(); // 0..23 según hora local" },
  { tag: "paso 3 · interpretar en formato 24 horas", line: "// 0 = 00:xx | 12 = 12:xx | 15 = 15:xx (3 p. m.) | 23 = 23:xx" },
  { tag: "paso 4 · usar para reglas horarias o formato", line: "console.log(`Hora local: ${hora}`);" },
];

function DateGetHoursExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gh1", "gh2", "gh3", "gh4"];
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
      id: "gh1", type: "ghFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gh1") },
    },
    {
      id: "gh2", type: "ghFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getHours()", desc: "Lee la hora (0–23) en hora local", color: "#fbbf24", state: stateOf("gh2") },
    },
    {
      id: "gh3", type: "ghFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO 0–23", title: "Hora del día (24h)", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gh3") },
    },
    {
      id: "gh4", type: "ghFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCHours()", desc: "Si necesitás la hora (0–23) en UTC", color: "#c084fc", state: stateOf("gh4") },
    },
  ];

  const edges = [
    ["gh1", "gh2", "invoca .getHours()"],
    ["gh2", "gh3", "retorna 0–23 o NaN"],
    ["gh3", "gh4", "o UTC con getUTCHours()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getHours()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene la hora getHours()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getHours() devuelve un entero del 0 al 23 según la hora local (o NaN si es inválida)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE HORA
   ══════════════════════════════════════════════ */
function DateGetHoursDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo hora…" : "Simular date.getHours()"}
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
          <span className="mut-arrow-label">.getHours()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏰ HORA 0–23" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "0..23 (o NaN)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getHours() para ver cómo extrae la hora local."}
        {phase === "running" && "⚙️ Obteniendo la hora (0–23) según la hora local…"}
        {phase === "done" && "✅ Leído: getHours() devuelve un entero del 0 al 23 según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 4, 23, 14, 45);\nconsole.log(d.getHours());",
    question: "¿Qué devuelve `getHours()` para las 14:45 en hora local?",
    hint: "Devuelve un número entero entre 0 y 23 (en este caso 14).",
    options: [
      { text: "14", correct: true, feedback: "✅ getHours() usa formato de 0 a 23, por lo que 14:45 devuelve 14." },
      { text: "2", correct: false, feedback: "❌ getHours() no convierte a formato 12h AM/PM; devuelve 14." },
      { text: "45", correct: false, feedback: "❌ 45 son los minutos (getMinutes()); la hora es 14." },
      { text: '"14:45"', correct: false, feedback: "❌ Devuelve un número (14), no una cadena." },
    ],
    explanation: "`getHours()` devuelve la hora en formato de 0 a 23 según la hora local.",
  },
  {
    code: "const d = new Date(2026, 4, 23, 0, 5);\nconsole.log(d.getHours());",
    question: "⚠️ Caso trampa: ¿qué devuelve `getHours()` a las `00:05` (medianoche y cinco minutos)?",
    hint: "0.",
    options: [
      { text: "0", correct: true, feedback: "✅ La hora a las 00:05 es 0." },
      { text: "24", correct: false, feedback: "❌ El rango de getHours() va de 0 a 23; medianoche es 0." },
      { text: "12", correct: false, feedback: "❌ 00:05 devuelve 0." },
      { text: "5", correct: false, feedback: "❌ 5 son los minutos; la hora es 0." },
    ],
    explanation: "La medianoche corresponde a la hora `0` (`0` a `23`).",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getHours()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getHours()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getHours() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN para fechas inválidas." },
      { text: "-1", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Para una instancia de `Date` inválida, `getHours()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué rango numérico devuelve getHours() para una fecha válida?",
    question: "¿Entre qué valores enteros se encuentra el retorno de `getHours()` en una fecha válida?",
    hint: "De 0 a 23.",
    options: [
      { text: "De 0 a 23", correct: true, feedback: "✅ getHours() devuelve un entero entre 0 y 23." },
      { text: "De 1 a 24", correct: false, feedback: "❌ Empieza en 0 y termina en 23." },
      { text: "De 1 a 12", correct: false, feedback: "❌ Devuelve horas en escala de 0 a 23." },
      { text: "De 0 a 59", correct: false, feedback: "❌ 0 a 59 corresponde a minutos (getMinutes()) o segundos (getSeconds())." },
    ],
    explanation: "Para una fecha válida, `getHours()` devuelve un entero entre `0` y `23`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getHours()?",
    question: "¿Según qué hora devuelve la hora `Date.prototype.getHours()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getHours() devuelve la hora según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para la hora en UTC existe getUTCHours()." },
      { text: "En milisegundos", correct: false, feedback: "❌ Devuelve la hora (0–23)." },
      { text: "En una cadena con zona horaria", correct: false, feedback: "❌ Devuelve un número (0–23 o NaN)." },
    ],
    explanation: "`getHours()` devuelve la hora según la hora local; `getUTCHours()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener la hora (0–23) según UTC?",
    question: "¿Qué método devuelve la hora (0–23) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCHours().",
    options: [
      { text: "Date.prototype.getUTCHours()", correct: true, feedback: "✅ getUTCHours() devuelve la hora (0–23) según UTC." },
      { text: "Date.prototype.getHoursUTC()", correct: false, feedback: "❌ El método estándar es getUTCHours()." },
      { text: "Date.prototype.getHour()", correct: false, feedback: "❌ El método en Date.prototype se llama getHours()." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCHours()` obtiene la hora según UTC.",
  },
  {
    code: "// ¿Qué método establece la hora de una instancia Date según la hora local?",
    question: "¿Qué método de `Date.prototype` establece las horas para una fecha dada según la hora local?",
    hint: "Date.prototype.setHours().",
    options: [
      { text: "Date.prototype.setHours()", correct: true, feedback: "✅ setHours() establece las horas de la instancia Date según la hora local." },
      { text: "Date.prototype.getHours(18)", correct: false, feedback: "❌ getHours() lee la hora, no la modifica." },
      { text: "Date.prototype.updateHours()", correct: false, feedback: "❌ El método estándar es setHours()." },
      { text: "Date.prototype.setTimeOfDay()", correct: false, feedback: "❌ El método estándar es setHours()." },
    ],
    explanation: "`Date.prototype.setHours()` asigna la hora en la instancia `Date` según la hora local.",
  },
  {
    code: "console.log(typeof new Date().getHours());",
    question: "¿Qué devuelve `typeof new Date().getHours()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getHours() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.getHours()` devuelve un `number`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getHours()?",
    question: "¿Cuántos parámetros acepta `date.getHours()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getHours() no acepta argumentos." },
      { text: "Si es formato 12h o 24h", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "El desplazamiento horario", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "Los minutos", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getHours()` no toma parámetros.",
  },
  {
    code: "const h = new Date(2026, 4, 23, 9, 0).getHours();\nconst esHorarioManana = h >= 6 && h < 12;\nconsole.log(esHorarioManana);",
    question: "¿Qué valor tiene `esHorarioManana` para las `09:00`?",
    hint: "h vale 9; 9 >= 6 && 9 < 12 es true.",
    options: [
      { text: "true", correct: true, feedback: "✅ 9 está entre 6 (inclusive) y 12 (exclusivo), por lo que es true." },
      { text: "false", correct: false, feedback: "❌ 9 cumple h >= 6 && h < 12." },
      { text: "9", correct: false, feedback: "❌ La expresión con >=, && y < evalúa a un booleano (true)." },
      { text: "NaN", correct: false, feedback: "❌ Es una hora válida." },
    ],
    explanation: "Comparar `getHours()` con rangos numéricos (`0` a `23`) es habitual para franjas horarias.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getHours(): rango 0–23 en hora local, medianoche = 0, NaN en fechas inválidas y getUTCHours()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de medianoche (0), formato 24h o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getHours() devuelve un entero del 0 al 23 según la hora local, o NaN si la fecha es inválida." };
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

function DateGetHoursChallenge() {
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
  getHours: {
    emoji: "⏰",
    title: "Date.prototype.getHours()",
    desc: "devuelve la hora (0–23) según la hora local (o NaN si la fecha es inválida)",
    color: "#38bdf8",
    code: "const hora = new Date().getHours(); // 0..23",
    role: "Centro de esta página: método de instancia de Date que retorna la hora en formato de 0 a 23 según la hora local.",
    extremo: "LECTURA DE HORA",
    accion: "RETORNA HORA 0–23",
    retorno: "number (0–23 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcHoursComp: {
    emoji: "🌐",
    title: "getUTCHours()",
    desc: "devuelve la hora (0–23) según la hora universal coordinada (UTC)",
    color: "#4ade80",
    code: "const horaUtc = new Date().getUTCHours(); // 0..23",
    role: "Alternativa para obtener la hora en UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "RETORNA HORA UTC",
    retorno: "number (0–23 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setHoursComp: {
    emoji: "🛠️",
    title: "setHours()",
    desc: "establece las horas para una fecha dada según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setHours(18, 0, 0, 0);",
    role: "Permite modificar la hora (y opcionalmente minutos, segundos y milisegundos) de una instancia Date.",
    extremo: "ESCRITURA DE HORA",
    accion: "MODIFICA HORA",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  minutesComp: {
    emoji: "⏱️",
    title: "getMinutes() (0–59)",
    desc: "componente de minutos de la fecha según la hora local",
    color: "#c084fc",
    code: "const mins = new Date().getMinutes(); // 0..59",
    role: "Complementa a getHours() al leer la parte horaria completa de una instancia Date.",
    extremo: "MINUTOS",
    accion: "LEE MINUTOS 0–59",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetHoursConceptMap() {
  const [selected, setSelected] = useState("getHours");

  const positions = {
    getHours: { x: 330, y: 170 },
    utcHoursComp: { x: 40, y: 20 },
    setHoursComp: { x: 620, y: 20 },
    minutesComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ghConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-uh", target: "utcHoursComp", sh: "l", th: "b", label: "hora local vs UTC", color: "#4ade80", animated: true },
    { id: "e-sh", target: "setHoursComp", sh: "r", th: "b", label: "modifica con setHours()", color: "#fbbf24" },
    { id: "e-mc", target: "minutesComp", sh: "b", th: "t", label: "junto con getMinutes()", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getHours",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getHours" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-gethours") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-gethours", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getHours() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetHoursPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏰</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getHours()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getHours()</code> de las instancias de <code>Date</code> devuelve la hora para la fecha especificada según la hora local, como un número entero entre <code>0</code> y <code>23</code> (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para obtener la hora del día en formato de 0 a 23 según la hora local, sin modificar el objeto <code>Date</code>.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 23, 15, 0);\nconsole.log(fecha.getHours()); // 15'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener la hora (0–23) de una fecha según la hora local</li>
          <li>Evaluar franjas horarias (mañana, tarde, noche o horarios de atención)</li>
          <li>Combinar la hora con minutos y segundos para mostrar o formatear relojes</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee la hora de la instancia de <code>Date</code> según la hora local, devolviendo un número entero entre <code>0</code> y <code>23</code> (o <code>NaN</code> si la instancia de <code>Date</code> es inválida). Si necesitás la hora según UTC, usá <code>getUTCHours()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getHours()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Entero del <code>0</code> al <code>23</code> con la hora según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getHours()</code> en distintos momentos del día (0 a 23) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetHoursSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetHoursExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de hora</h3>
        <DateGetHoursDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Obtener la hora actual (0–23) en hora local</h4>
            <CodeBlock code={'const horaActual = new Date().getHours();\nconsole.log(horaActual); // 0..23'} />
          </div>
          <div className="example-item">
            <h4>2. Verificar si una hora cae en horario vespertino</h4>
            <CodeBlock code={'const d = new Date(2026, 4, 23, 17, 10);\nconst esTarde = d.getHours() >= 12 && d.getHours() < 20;\nconsole.log(esTarde); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar 24 en medianoche o no prever NaN</h4>
            <CodeBlock code={'// Medianoche es 0, no 24:\nconsole.log(new Date(2026, 4, 23, 0, 0).getHours()); // 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").getHours()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar 24 en lugar de 0 a medianoche</strong>
              El rango de <code>getHours()</code> va de <code>0</code> a <code>23</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getHours()</code> devuelve <code>NaN</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir hora local con UTC</strong>
              <code>getHours()</code> devuelve la hora según la hora local; para UTC usá <code>getUTCHours()</code>.
            </div>
          </div>
        </div>

        <DateGetHoursChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Reglas por franja horaria:</strong> habilitar o restringir acciones según la hora del día (0–23).</li>
          <li><Briefcase size={14} /> <strong>Saludos o estados dinámicos:</strong> adaptar mensajes o interfaces según el tramo horario local.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas si <code>getHours()</code> devuelve <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetHoursConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getHours()</code> es como <strong>mirar la aguja de las horas de un reloj de 24 horas en tu pared local (de 0 a 23)</strong>: te dice en qué hora del día estás sin tocar los minutos ni modificar la fecha.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getHours" target="_blank" rel="noreferrer">
              Date.prototype.getHours()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.gethours)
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
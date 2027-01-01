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
import "./DateGetMinutesPage.css";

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
function GetMinutesFlowNode({ data }) {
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

function GetMinutesConceptNode({ data }) {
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

const nodeTypes = { gmFlow: GetMinutesFlowNode, gmConcept: GetMinutesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const MINUTE_CASES = [
  {
    id: "MIN_45",
    tag: "MINUTOS (0–59)",
    title: "new Date(2026, 4, 23, 15, 45)",
    code: "const d = new Date(2026, 4, 23, 15, 45);\nconst mins = d.getMinutes(); // 45",
    getMinVal: () => new Date(2026, 4, 23, 15, 45).getMinutes(),
    note: "Devuelve los minutos (un número entero de 0 a 59) de la fecha especificada según la hora local.",
  },
  {
    id: "MIN_0",
    tag: "EN PUNTO = 0",
    title: "new Date(2026, 4, 23, 8, 0)",
    code: "const d = new Date(2026, 4, 23, 8, 0);\nconst mins = d.getMinutes(); // 0",
    getMinVal: () => new Date(2026, 4, 23, 8, 0).getMinutes(),
    note: "El primer minuto de cada hora es 0.",
  },
  {
    id: "MIN_59",
    tag: "ÚLTIMO MINUTO = 59",
    title: "new Date(2026, 11, 31, 22, 59)",
    code: "const d = new Date(2026, 11, 31, 22, 59);\nconst mins = d.getMinutes(); // 59",
    getMinVal: () => new Date(2026, 11, 31, 22, 59).getMinutes(),
    note: "El valor máximo válido para los minutos es 59.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst mins = d.getMinutes(); // NaN',
    getMinVal: () => new Date("fecha-invalida").getMinutes(),
    note: "Si la instancia de Date es inválida (Invalid Date), getMinutes() devuelve NaN.",
  },
];

function DateGetMinutesSimulator() {
  const [selectedId, setSelectedId] = useState("MIN_45");
  const [minVal, setMinVal] = useState(() => new Date(2026, 4, 23, 15, 45).getMinutes());

  const current = MINUTE_CASES.find((c) => c.id === selectedId) || MINUTE_CASES[0];

  const pickCase = (id) => {
    const found = MINUTE_CASES.find((c) => c.id === id) || MINUTE_CASES[0];
    setSelectedId(found.id);
    setMinVal(found.getMinVal());
  };

  const reset = () => {
    pickCase("MIN_45");
  };

  const isNaNResult = Number.isNaN(minVal);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {MINUTE_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getMinutes()</code>:
          </div>

          <div className="dgmn-cases-grid">
            {MINUTE_CASES.map((c) => {
              const val = c.getMinVal();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgmn-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgmn-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "0–59"}</span>
                  </div>
                  <div className="dgmn-case-key">{c.title}</div>
                  <div className="dgmn-case-val">getMinutes() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(minVal)}`} />
          </div>

          <div className="dgmn-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getMinutes()</div>
          <div className="pop-return-value">{String(minVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> entero del <code>0</code> al <code>59</code> con los minutos según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getMinutes()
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
          <span className="state-desc">0 a 59 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">rango</span>
          <span className="state-value" style={{ fontSize: 11 }}>0..59</span>
          <span className="state-desc">Entero en hora local.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgmn-nan" : "dgmn-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "0–59"}
          </motion.span>
          <span className="state-desc">Minutos locales.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee los minutos.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener o crear una instancia Date", line: "const fecha = new Date(2026, 11, 31, 22, 59);" },
  { tag: "paso 2 · invocar fecha.getMinutes() sin argumentos", line: "const mins = fecha.getMinutes(); // 0..59 según hora local" },
  { tag: "paso 3 · rellenar con cero si necesitás dos dígitos", line: "const mm = String(mins).padStart(2, '0'); // '00'..'59'" },
  { tag: "paso 4 · usar para relojes, marcas de tiempo o lógica", line: "console.log(`Minutos: ${mm}`);" },
];

function DateGetMinutesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gm1", "gm2", "gm3", "gm4"];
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
      id: "gm1", type: "gmFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gm1") },
    },
    {
      id: "gm2", type: "gmFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getMinutes()", desc: "Lee los minutos (0–59) en hora local", color: "#fbbf24", state: stateOf("gm2") },
    },
    {
      id: "gm3", type: "gmFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO 0–59", title: "Minutos del reloj", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gm3") },
    },
    {
      id: "gm4", type: "gmFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCMinutes()", desc: "Si necesitás los minutos en UTC", color: "#c084fc", state: stateOf("gm4") },
    },
  ];

  const edges = [
    ["gm1", "gm2", "invoca .getMinutes()"],
    ["gm2", "gm3", "retorna 0–59 o NaN"],
    ["gm3", "gm4", "o UTC con getUTCMinutes()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getMinutes()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene los minutos getMinutes()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getMinutes() devuelve un entero del 0 al 59 según la hora local (o NaN si es inválida)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE MINUTOS
   ══════════════════════════════════════════════ */
function DateGetMinutesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo minutos…" : "Simular date.getMinutes()"}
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
          <span className="mut-arrow-label">.getMinutes()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏱️ MIN 0–59" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "0..59 (o NaN)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getMinutes() para ver cómo extrae los minutos locales."}
        {phase === "running" && "⚙️ Obteniendo los minutos (0–59) según la hora local…"}
        {phase === "done" && "✅ Leído: getMinutes() devuelve un entero del 0 al 59 según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 4, 23, 10, 35);\nconsole.log(d.getMinutes());",
    question: "¿Qué devuelve `getMinutes()` para las `10:35` en hora local?",
    hint: "Devuelve los minutos (35), un entero entre 0 y 59.",
    options: [
      { text: "35", correct: true, feedback: "✅ El componente de minutos en 10:35 es 35." },
      { text: "10", correct: false, feedback: "❌ 10 es la hora (getHours()); los minutos son 35." },
      { text: "0", correct: false, feedback: "❌ Los minutos son 35." },
      { text: '"35"', correct: false, feedback: "❌ Devuelve un número (35), no una cadena." },
    ],
    explanation: "`getMinutes()` devuelve un entero del `0` al `59` con los minutos según la hora local.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getMinutes()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getMinutes()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getMinutes() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN para fechas inválidas." },
      { text: "-1", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Cuando la instancia de `Date` es inválida, `getMinutes()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué rango numérico devuelve getMinutes() para una fecha válida?",
    question: "¿Entre qué valores enteros se encuentra el retorno de `getMinutes()` en una fecha válida?",
    hint: "De 0 a 59.",
    options: [
      { text: "De 0 a 59", correct: true, feedback: "✅ getMinutes() devuelve un entero entre 0 y 59." },
      { text: "De 1 a 60", correct: false, feedback: "❌ Empieza en 0 y termina en 59." },
      { text: "De 0 a 23", correct: false, feedback: "❌ 0 a 23 corresponde a las horas (getHours())." },
      { text: "De 1 a 31", correct: false, feedback: "❌ 1 a 31 corresponde al día del mes (getDate())." },
    ],
    explanation: "Para una fecha válida, `getMinutes()` devuelve un entero entre `0` y `59`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getMinutes()?",
    question: "¿Según qué hora devuelve los minutos `Date.prototype.getMinutes()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getMinutes() devuelve los minutos según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para los minutos en UTC existe getUTCMinutes()." },
      { text: "En segundos", correct: false, feedback: "❌ Devuelve los minutos (0–59)." },
      { text: "En formato de cadena", correct: false, feedback: "❌ Devuelve un número (0–59 o NaN)." },
    ],
    explanation: "`getMinutes()` devuelve los minutos según la hora local; `getUTCMinutes()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener los minutos (0–59) según UTC?",
    question: "¿Qué método devuelve los minutos (0–59) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCMinutes().",
    options: [
      { text: "Date.prototype.getUTCMinutes()", correct: true, feedback: "✅ getUTCMinutes() devuelve los minutos (0–59) según UTC." },
      { text: "Date.prototype.getMinutesUTC()", correct: false, feedback: "❌ El método estándar es getUTCMinutes()." },
      { text: "Date.prototype.getMinute()", correct: false, feedback: "❌ El método en Date.prototype es getMinutes()." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCMinutes()` obtiene los minutos según UTC.",
  },
  {
    code: "// ¿Qué método establece los minutos de una instancia Date según la hora local?",
    question: "¿Qué método de `Date.prototype` establece los minutos para una fecha dada según la hora local?",
    hint: "Date.prototype.setMinutes().",
    options: [
      { text: "Date.prototype.setMinutes()", correct: true, feedback: "✅ setMinutes() establece los minutos de la instancia Date según la hora local." },
      { text: "Date.prototype.getMinutes(30)", correct: false, feedback: "❌ getMinutes() lee los minutos, no los modifica." },
      { text: "Date.prototype.updateMinutes()", correct: false, feedback: "❌ El método estándar es setMinutes()." },
      { text: "Date.prototype.setMinute()", correct: false, feedback: "❌ El método estándar es setMinutes()." },
    ],
    explanation: "`Date.prototype.setMinutes()` asigna los minutos en la instancia `Date` según la hora local.",
  },
  {
    code: "const mins = new Date(2026, 4, 23, 9, 4).getMinutes();\nconsole.log(String(mins).padStart(2, '0'));",
    question: "⚠️ Caso trampa: ¿qué imprime `String(mins).padStart(2, '0')` cuando `mins` vale `4`?",
    hint: "padStart(2, '0') completa con '0' a la izquierda hasta llegar a longitud 2 -> '04'.",
    options: [
      { text: "'04'", correct: true, feedback: "✅ getMinutes() devuelve el número 4, y padStart(2, '0') lo formatea como '04'." },
      { text: "4", correct: false, feedback: "❌ padStart() es un método de String y devuelve la cadena '04'." },
      { text: "'40'", correct: false, feedback: "❌ padStart rellena al inicio (izquierda), no al final." },
      { text: "NaN", correct: false, feedback: "❌ 4 es un minuto válido." },
    ],
    explanation: "Como `getMinutes()` devuelve un número sin ceros a la izquierda (`0`–`59`), suele usarse `String(mins).padStart(2, '0')` para relojes.",
  },
  {
    code: "console.log(typeof new Date().getMinutes());",
    question: "¿Qué devuelve `typeof new Date().getMinutes()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getMinutes() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.getMinutes()` devuelve un `number`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getMinutes()?",
    question: "¿Cuántos parámetros acepta `date.getMinutes()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getMinutes() no acepta argumentos." },
      { text: "Si debe incluir ceros a la izquierda", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "La hora", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "Los segundos", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getMinutes()` no toma argumentos.",
  },
  {
    code: "const d = new Date(2026, 4, 23, 12, 0);\nconsole.log(d.getMinutes());",
    question: "¿Qué devuelve `d.getMinutes()` a las `12:00` en punto?",
    hint: "0.",
    options: [
      { text: "0", correct: true, feedback: "✅ A las 12:00 en punto, los minutos son 0." },
      { text: "60", correct: false, feedback: "❌ El rango de getMinutes() va de 0 a 59; en punto es 0." },
      { text: "12", correct: false, feedback: "❌ 12 es la hora; los minutos son 0." },
      { text: "NaN", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "En una hora exacta (`:00`), `getMinutes()` devuelve `0`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getMinutes(): rango 0–59 en hora local, formato con padStart, NaN en fechas inválidas y getUTCMinutes()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de rango 0–59, formato o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getMinutes() devuelve un entero del 0 al 59 según la hora local, o NaN si la fecha es inválida." };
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

function DateGetMinutesChallenge() {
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
  getMinutes: {
    emoji: "⏱️",
    title: "Date.prototype.getMinutes()",
    desc: "devuelve los minutos (0–59) según la hora local (o NaN si la fecha es inválida)",
    color: "#38bdf8",
    code: "const mins = new Date().getMinutes(); // 0..59",
    role: "Centro de esta página: método de instancia de Date que retorna los minutos en hora local.",
    extremo: "LECTURA DE MINUTOS",
    accion: "RETORNA MIN 0–59",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcMinutesComp: {
    emoji: "🌐",
    title: "getUTCMinutes()",
    desc: "devuelve los minutos (0–59) según la hora universal coordinada (UTC)",
    color: "#4ade80",
    code: "const minsUtc = new Date().getUTCMinutes(); // 0..59",
    role: "Alternativa para obtener los minutos según UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "RETORNA MIN UTC",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setMinutesComp: {
    emoji: "🛠️",
    title: "setMinutes()",
    desc: "establece los minutos para una fecha dada según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setMinutes(30);",
    role: "Permite modificar los minutos (y opcionalmente segundos y milisegundos) de una instancia Date.",
    extremo: "ESCRITURA DE MINUTOS",
    accion: "MODIFICA MINUTOS",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  hoursComp: {
    emoji: "⏰",
    title: "getHours() (0–23)",
    desc: "componente de horas de la fecha según la hora local",
    color: "#c084fc",
    code: "const hora = new Date().getHours(); // 0..23",
    role: "Se combina con getMinutes() para leer la hora y los minutos de la instancia Date.",
    extremo: "HORA DEL DÍA",
    accion: "LEE HORA 0–23",
    retorno: "number (0–23 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetMinutesConceptMap() {
  const [selected, setSelected] = useState("getMinutes");

  const positions = {
    getMinutes: { x: 330, y: 170 },
    utcMinutesComp: { x: 40, y: 20 },
    setMinutesComp: { x: 620, y: 20 },
    hoursComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gmConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-um", target: "utcMinutesComp", sh: "l", th: "b", label: "hora local vs UTC", color: "#4ade80", animated: true },
    { id: "e-sm", target: "setMinutesComp", sh: "r", th: "b", label: "modifica con setMinutes()", color: "#fbbf24" },
    { id: "e-hc", target: "hoursComp", sh: "b", th: "t", label: "junto con getHours()", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getMinutes",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getMinutes" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getminutes") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getminutes", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getMinutes() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetMinutesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏱️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getMinutes()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getMinutes()</code> de las instancias de <code>Date</code> devuelve los minutos para la fecha especificada según la hora local, como un número entero entre <code>0</code> y <code>59</code> (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para leer los minutos (`0` a `59`) de un instante temporal según la hora local, sin modificar la instancia.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 23, 15, 45);\nconsole.log(fecha.getMinutes()); // 45'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener los minutos (0–59) de una fecha según la hora local</li>
          <li>Formatear relojes o marcas de tiempo junto con <code>getHours()</code></li>
          <li>Evaluar condiciones o intervalos basados en minutos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee los minutos de la instancia de <code>Date</code> según la hora local, devolviendo un número entero entre <code>0</code> y <code>59</code> (o <code>NaN</code> si la fecha es inválida). Si necesitás los minutos según UTC, usá <code>getUTCMinutes()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getMinutes()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Entero del <code>0</code> al <code>59</code> con los minutos según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getMinutes()</code> en distintos valores de minutos (0 a 59) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetMinutesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetMinutesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de minutos</h3>
        <DateGetMinutesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Formatear hora y minutos con dos dígitos</h4>
            <CodeBlock code={'const d = new Date(2026, 4, 23, 9, 5);\nconst hh = String(d.getHours()).padStart(2, "0");\nconst mm = String(d.getMinutes()).padStart(2, "0");\nconsole.log(`${hh}:${mm}`); // "09:05"'} />
          </div>
          <div className="example-item">
            <h4>2. Leer los minutos actuales en hora local</h4>
            <CodeBlock code={'const minutosAhora = new Date().getMinutes();\nconsole.log(minutosAhora); // 0..59'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar 60 en lugar de 0 o no prever NaN</h4>
            <CodeBlock code={'// El rango es 0..59:\nconsole.log(new Date(2026, 4, 23, 10, 0).getMinutes()); // 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").getMinutes()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que el rango es de 0 a 59</strong>
              El valor máximo es <code>59</code> y el mínimo es <code>0</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar ceros a la izquierda en el número devuelto</strong>
              <code>getMinutes()</code> devuelve un <code>number</code> (por ejemplo <code>5</code>); para <code>"05"</code> aplicá <code>padStart(2, "0")</code> al convertirlo a string.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getMinutes()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateGetMinutesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Relojes y marcas de tiempo:</strong> componer horas y minutos legibles en interfaces o registros.</li>
          <li><Briefcase size={14} /> <strong>Reglas o cortes horarios:</strong> evaluar minutos específicos dentro de una hora dada.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas si <code>getMinutes()</code> devuelve <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetMinutesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getMinutes()</code> es como <strong>leer el minutero de tu reloj local (de 0 a 59)</strong>: te dice qué minuto de la hora actual es sin cambiar el reloj ni tocar las horas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getMinutes" target="_blank" rel="noreferrer">
              Date.prototype.getMinutes()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getminutes)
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
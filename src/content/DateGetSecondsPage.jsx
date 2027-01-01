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
import "./DateGetSecondsPage.css";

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
function GetSecondsFlowNode({ data }) {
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

function GetSecondsConceptNode({ data }) {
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

const nodeTypes = { gsFlow: GetSecondsFlowNode, gsConcept: GetSecondsConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const SECOND_CASES = [
  {
    id: "SEC_38",
    tag: "SEGUNDOS (0–59)",
    title: "new Date(2026, 4, 23, 15, 30, 38)",
    code: "const d = new Date(2026, 4, 23, 15, 30, 38);\nconst segs = d.getSeconds(); // 38",
    getSecVal: () => new Date(2026, 4, 23, 15, 30, 38).getSeconds(),
    note: "Devuelve los segundos (un número entero de 0 a 59) de la fecha especificada según la hora local.",
  },
  {
    id: "SEC_0",
    tag: "SEGUNDO CERO = 0",
    title: "new Date(2026, 4, 23, 8, 15, 0)",
    code: "const d = new Date(2026, 4, 23, 8, 15, 0);\nconst segs = d.getSeconds(); // 0",
    getSecVal: () => new Date(2026, 4, 23, 8, 15, 0).getSeconds(),
    note: "El primer segundo de cada minuto es 0.",
  },
  {
    id: "SEC_59",
    tag: "ÚLTIMO SEGUNDO = 59",
    title: "new Date(2026, 11, 31, 23, 59, 59)",
    code: "const d = new Date(2026, 11, 31, 23, 59, 59);\nconst segs = d.getSeconds(); // 59",
    getSecVal: () => new Date(2026, 11, 31, 23, 59, 59).getSeconds(),
    note: "El valor máximo válido para los segundos es 59.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst segs = d.getSeconds(); // NaN',
    getSecVal: () => new Date("fecha-invalida").getSeconds(),
    note: "Si la instancia de Date es inválida (Invalid Date), getSeconds() devuelve NaN.",
  },
];

function DateGetSecondsSimulator() {
  const [selectedId, setSelectedId] = useState("SEC_38");
  const [secVal, setSecVal] = useState(() => new Date(2026, 4, 23, 15, 30, 38).getSeconds());

  const current = SECOND_CASES.find((c) => c.id === selectedId) || SECOND_CASES[0];

  const pickCase = (id) => {
    const found = SECOND_CASES.find((c) => c.id === id) || SECOND_CASES[0];
    setSelectedId(found.id);
    setSecVal(found.getSecVal());
  };

  const reset = () => {
    pickCase("SEC_38");
  };

  const isNaNResult = Number.isNaN(secVal);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {SECOND_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getSeconds()</code>:
          </div>

          <div className="dgs-cases-grid">
            {SECOND_CASES.map((c) => {
              const val = c.getSecVal();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgs-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgs-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "0–59"}</span>
                  </div>
                  <div className="dgs-case-key">{c.title}</div>
                  <div className="dgs-case-val">getSeconds() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(secVal)}`} />
          </div>

          <div className="dgs-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getSeconds()</div>
          <div className="pop-return-value">{String(secVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> entero del <code>0</code> al <code>59</code> con los segundos según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getSeconds()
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
            className={`state-value state-badge ${isNaNResult ? "dgs-nan" : "dgs-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "0–59"}
          </motion.span>
          <span className="state-desc">Segundos locales.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee los segundos.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener o crear una instancia Date", line: "const fecha = new Date(2026, 11, 31, 23, 59, 42);" },
  { tag: "paso 2 · invocar fecha.getSeconds() sin argumentos", line: "const segs = fecha.getSeconds(); // 0..59 según hora local" },
  { tag: "paso 3 · rellenar con cero si necesitás dos dígitos", line: "const ss = String(segs).padStart(2, '0'); // '00'..'59'" },
  { tag: "paso 4 · usar en relojes, cronómetros o registros", line: "console.log(`Segundos: ${ss}`);" },
];

function DateGetSecondsExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gs1", "gs2", "gs3", "gs4"];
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
      id: "gs1", type: "gsFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("gs1") },
    },
    {
      id: "gs2", type: "gsFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LECTURA LOCAL", title: "date.getSeconds()", desc: "Lee los segundos (0–59) en hora local", color: "#fbbf24", state: stateOf("gs2") },
    },
    {
      id: "gs3", type: "gsFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RETORNO 0–59", title: "Segundos del minuto", desc: "O NaN si la fecha es inválida", color: "#4ade80", state: stateOf("gs3") },
    },
    {
      id: "gs4", type: "gsFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCSeconds()", desc: "Si necesitás los segundos en UTC", color: "#c084fc", state: stateOf("gs4") },
    },
  ];

  const edges = [
    ["gs1", "gs2", "invoca .getSeconds()"],
    ["gs2", "gs3", "retorna 0–59 o NaN"],
    ["gs3", "gs4", "o UTC con getUTCSeconds()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getSeconds()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo obtiene los segundos getSeconds()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getSeconds() devuelve un entero del 0 al 59 según la hora local (o NaN si es inválida)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE SEGUNDOS
   ══════════════════════════════════════════════ */
function DateGetSecondsDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo segundos…" : "Simular date.getSeconds()"}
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
          <span className="mut-arrow-label">.getSeconds()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⏲️ SEG 0–59" : "⏳ LEYENDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getSeconds() para ver cómo extrae los segundos locales."}
        {phase === "running" && "⚙️ Obteniendo los segundos (0–59) según la hora local…"}
        {phase === "done" && "✅ Leído: getSeconds() devuelve un entero del 0 al 59 según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 4, 23, 10, 35, 19);\nconsole.log(d.getSeconds());",
    question: "¿Qué devuelve `getSeconds()` para esta instancia `Date`?",
    hint: "Devuelve los segundos (19), un entero entre 0 y 59.",
    options: [
      { text: "19", correct: true, feedback: "✅ El componente de segundos de la fecha es 19." },
      { text: "35", correct: false, feedback: "❌ 35 son los minutos (getMinutes()); los segundos son 19." },
      { text: "10", correct: false, feedback: "❌ 10 es la hora (getHours()); los segundos son 19." },
      { text: '"19"', correct: false, feedback: "❌ Devuelve un número (19), no una cadena." },
    ],
    explanation: "`getSeconds()` devuelve un entero del `0` al `59` con los segundos según la hora local.",
  },
  {
    code: "const bad = new Date('fecha-invalida');\nconsole.log(Number.isNaN(bad.getSeconds()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getSeconds()` cuando la fecha es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getSeconds() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ Devuelve NaN para fechas inválidas." },
      { text: "-1", correct: false, feedback: "❌ Devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Cuando la instancia de `Date` es inválida, `getSeconds()` retorna `NaN`.",
  },
  {
    code: "// ¿Qué rango numérico devuelve getSeconds() para una fecha válida?",
    question: "¿Entre qué valores enteros se encuentra el retorno de `getSeconds()` en una fecha válida?",
    hint: "De 0 a 59.",
    options: [
      { text: "De 0 a 59", correct: true, feedback: "✅ getSeconds() devuelve un entero entre 0 y 59." },
      { text: "De 1 a 60", correct: false, feedback: "❌ Empieza en 0 y termina en 59." },
      { text: "De 0 a 999", correct: false, feedback: "❌ 0 a 999 corresponde a milisegundos (getMilliseconds())." },
      { text: "De 0 a 23", correct: false, feedback: "❌ 0 a 23 corresponde a las horas (getHours())." },
    ],
    explanation: "Para una fecha válida, `getSeconds()` devuelve un entero entre `0` y `59`.",
  },
  {
    code: "// ¿Qué zona horaria utiliza Date.prototype.getSeconds()?",
    question: "¿Según qué hora devuelve los segundos `Date.prototype.getSeconds()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getSeconds() devuelve los segundos según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para los segundos en UTC existe getUTCSeconds()." },
      { text: "En milisegundos", correct: false, feedback: "❌ Devuelve los segundos (0–59)." },
      { text: "En formato de cadena", correct: false, feedback: "❌ Devuelve un número (0–59 o NaN)." },
    ],
    explanation: "`getSeconds()` devuelve los segundos según la hora local; `getUTCSeconds()` lo devuelve en UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener los segundos (0–59) según UTC?",
    question: "¿Qué método devuelve los segundos (0–59) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCSeconds().",
    options: [
      { text: "Date.prototype.getUTCSeconds()", correct: true, feedback: "✅ getUTCSeconds() devuelve los segundos (0–59) según UTC." },
      { text: "Date.prototype.getSecondsUTC()", correct: false, feedback: "❌ El método estándar es getUTCSeconds()." },
      { text: "Date.prototype.getSecond()", correct: false, feedback: "❌ El método en Date.prototype es getSeconds()." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCSeconds()` obtiene los segundos según UTC.",
  },
  {
    code: "// ¿Qué método establece los segundos de una instancia Date según la hora local?",
    question: "¿Qué método de `Date.prototype` establece los segundos para una fecha dada según la hora local?",
    hint: "Date.prototype.setSeconds().",
    options: [
      { text: "Date.prototype.setSeconds()", correct: true, feedback: "✅ setSeconds() establece los segundos de la instancia Date según la hora local." },
      { text: "Date.prototype.getSeconds(30)", correct: false, feedback: "❌ getSeconds() lee los segundos, no los modifica." },
      { text: "Date.prototype.updateSeconds()", correct: false, feedback: "❌ El método estándar es setSeconds()." },
      { text: "Date.prototype.setSecond()", correct: false, feedback: "❌ El método estándar es setSeconds()." },
    ],
    explanation: "`Date.prototype.setSeconds()` asigna los segundos en la instancia `Date` según la hora local.",
  },
  {
    code: "const segs = new Date(2026, 4, 23, 9, 4, 7).getSeconds();\nconsole.log(String(segs).padStart(2, '0'));",
    question: "¿Qué imprime `String(segs).padStart(2, '0')` cuando `segs` vale `7`?",
    hint: "padStart(2, '0') completa con '0' a la izquierda hasta llegar a longitud 2 -> '07'.",
    options: [
      { text: "'07'", correct: true, feedback: "✅ getSeconds() devuelve el número 7, y padStart(2, '0') lo formatea como '07'." },
      { text: "7", correct: false, feedback: "❌ padStart() devuelve la cadena '07'." },
      { text: "'70'", correct: false, feedback: "❌ padStart rellena al inicio (izquierda), no al final." },
      { text: "NaN", correct: false, feedback: "❌ 7 es un segundo válido." },
    ],
    explanation: "Usar `String(segs).padStart(2, '0')` es común para mostrar segundos con dos dígitos (`00`–`59`).",
  },
  {
    code: "console.log(typeof new Date().getSeconds());",
    question: "¿Qué devuelve `typeof new Date().getSeconds()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getSeconds() devuelve un número (number)." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
    ],
    explanation: "`Date.prototype.getSeconds()` devuelve un `number`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getSeconds()?",
    question: "¿Cuántos parámetros acepta `date.getSeconds()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getSeconds() no acepta argumentos." },
      { text: "Los milisegundos", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "La zona horaria", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "Un booleano para UTC", correct: false, feedback: "❌ Para UTC existe getUTCSeconds()." },
    ],
    explanation: "`Date.prototype.getSeconds()` no toma argumentos.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿qué diferencia hay entre getSeconds() y getTime()?",
    question: "¿Qué diferencia hay entre `Date.prototype.getSeconds()` y `Date.prototype.getTime()`?",
    hint: "getSeconds() devuelve los segundos (0–59) del minuto actual; getTime() devuelve los milisegundos desde el 1 de enero de 1970 00:00:00 UTC.",
    options: [
      { text: "getSeconds() devuelve los segundos (0–59) según hora local; getTime() devuelve milisegundos desde 1970-01-01T00:00:00 UTC", correct: true, feedback: "✅ getSeconds() lee el componente de segundos (0–59) y getTime() retorna el timestamp en milisegundos desde el epoch UTC." },
      { text: "getSeconds() devuelve el timestamp total en segundos desde 1970", correct: false, feedback: "❌ getSeconds() solo devuelve el componente de 0 a 59 del minuto, no el total desde 1970." },
      { text: "getTime() devuelve un string y getSeconds() un objeto", correct: false, feedback: "❌ Ambos devuelven un número (o NaN en fechas inválidas)." },
      { text: "No hay diferencia", correct: false, feedback: "❌ Sus rangos y significados son distintos." },
    ],
    explanation: "`getSeconds()` extrae los segundos (`0`–`59`), mientras que `getTime()` retorna los milisegundos desde el 1 de enero de 1970 00:00:00 UTC.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getSeconds(): rango 0–59 en hora local, diferencia con getTime(), NaN en fechas inválidas y getUTCSeconds()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de rango 0–59, getTime() o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getSeconds() devuelve un entero del 0 al 59 según la hora local, o NaN si la fecha es inválida." };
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

function DateGetSecondsChallenge() {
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
  getSeconds: {
    emoji: "⏲️",
    title: "Date.prototype.getSeconds()",
    desc: "devuelve los segundos (0–59) según la hora local (o NaN si la fecha es inválida)",
    color: "#38bdf8",
    code: "const segs = new Date().getSeconds(); // 0..59",
    role: "Centro de esta página: método de instancia de Date que retorna los segundos en hora local.",
    extremo: "LECTURA DE SEGUNDOS",
    accion: "RETORNA SEG 0–59",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcSecondsComp: {
    emoji: "🌐",
    title: "getUTCSeconds()",
    desc: "devuelve los segundos (0–59) según la hora universal coordinada (UTC)",
    color: "#4ade80",
    code: "const segsUtc = new Date().getUTCSeconds(); // 0..59",
    role: "Alternativa para obtener los segundos según UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "RETORNA SEG UTC",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setSecondsComp: {
    emoji: "🛠️",
    title: "setSeconds()",
    desc: "establece los segundos para una fecha dada según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setSeconds(0);",
    role: "Permite modificar los segundos (y opcionalmente milisegundos) de una instancia Date.",
    extremo: "ESCRITURA DE SEGUNDOS",
    accion: "MODIFICA SEGUNDOS",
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
    role: "Se combina con getHours() y getSeconds() para construir marcas de tiempo legibles.",
    extremo: "MINUTOS",
    accion: "LEE MINUTOS 0–59",
    retorno: "number (0–59 o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetSecondsConceptMap() {
  const [selected, setSelected] = useState("getSeconds");

  const positions = {
    getSeconds: { x: 330, y: 170 },
    utcSecondsComp: { x: 40, y: 20 },
    setSecondsComp: { x: 620, y: 20 },
    minutesComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gsConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-us", target: "utcSecondsComp", sh: "l", th: "b", label: "hora local vs UTC", color: "#4ade80", animated: true },
    { id: "e-ss", target: "setSecondsComp", sh: "r", th: "b", label: "modifica con setSeconds()", color: "#fbbf24" },
    { id: "e-mc", target: "minutesComp", sh: "b", th: "t", label: "junto con getMinutes()", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getSeconds",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getSeconds" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getseconds") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getseconds", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getSeconds() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetSecondsPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⏲️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getSeconds()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getSeconds()</code> de las instancias de <code>Date</code> devuelve los segundos para la fecha especificada según la hora local, como un número entero entre <code>0</code> y <code>59</code> (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> que lee únicamente los segundos (`0` a `59`) de una fecha según la hora local, sin modificar la instancia.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 23, 15, 30, 38);\nconsole.log(fecha.getSeconds()); // 38'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener los segundos (0–59) de una fecha según la hora local</li>
          <li>Completar formatos de hora (<code>HH:MM:SS</code>) junto con <code>getHours()</code> y <code>getMinutes()</code></li>
          <li>Actualizar o evaluar intervalos basados en segundos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee los segundos de la instancia de <code>Date</code> según la hora local, devolviendo un número entero entre <code>0</code> y <code>59</code> (o <code>NaN</code> si la fecha es inválida). Si necesitás los segundos según UTC, usá <code>getUTCSeconds()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getSeconds()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Entero del <code>0</code> al <code>59</code> con los segundos según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getSeconds()</code> en distintos valores de segundos (0 a 59) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetSecondsSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetSecondsExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de segundos</h3>
        <DateGetSecondsDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Formatear hora completa HH:MM:SS con dos dígitos</h4>
            <CodeBlock code={'const d = new Date(2026, 4, 23, 9, 5, 8);\nconst hh = String(d.getHours()).padStart(2, "0");\nconst mm = String(d.getMinutes()).padStart(2, "0");\nconst ss = String(d.getSeconds()).padStart(2, "0");\nconsole.log(`${hh}:${mm}:${ss}`); // "09:05:08"'} />
          </div>
          <div className="example-item">
            <h4>2. Leer los segundos actuales en hora local</h4>
            <CodeBlock code={'const segsAhora = new Date().getSeconds();\nconsole.log(segsAhora); // 0..59'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir getSeconds() con getTime() o no prever NaN</h4>
            <CodeBlock code={'// getSeconds() devuelve 0..59, no milisegundos desde 1970:\nconsole.log(new Date(2026, 4, 23, 10, 0, 25).getSeconds()); // 25\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").getSeconds()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir getSeconds() (0–59) con getTime()</strong>
              <code>getSeconds()</code> retorna los segundos del minuto actual (`0`–`59`), mientras que <code>getTime()</code> retorna los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar ceros a la izquierda en el número devuelto</strong>
              <code>getSeconds()</code> devuelve un <code>number</code> (`0`–`59`); usá <code>String(segs).padStart(2, "0")</code> si necesitás dos dígitos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getSeconds()</code> devuelve <code>NaN</code>.
            </div>
          </div>
        </div>

        <DateGetSecondsChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Relojes y cronómetros:</strong> mostrar segundos en tiempo real o marcas de tiempo detalladas.</li>
          <li><Briefcase size={14} /> <strong>Registros y auditorías:</strong> incluir segundos al formatear horas de eventos.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas si <code>getSeconds()</code> devuelve <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetSecondsConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getSeconds()</code> es como <strong>mirar el segundero de tu reloj local (de 0 a 59)</strong>: te dice qué segundo de este minuto es en este instante, sin alterar la fecha ni cambiar la hora.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getSeconds" target="_blank" rel="noreferrer">
              Date.prototype.getSeconds()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getseconds)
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
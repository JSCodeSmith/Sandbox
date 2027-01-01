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
import "./DateGetTimePage.css";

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
function GetTimeFlowNode({ data }) {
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

function GetTimeConceptNode({ data }) {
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

const nodeTypes = { gtFlow: GetTimeFlowNode, gtConcept: GetTimeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const DATE_SAMPLES = [
  {
    id: "ISO_UTC",
    tag: "FECHA POST-1970",
    title: 'new Date("2026-12-31T00:00:00.000Z")',
    code: 'const d = new Date("2026-12-31T00:00:00.000Z");\nconst ms = d.getTime();',
    getMs: () => new Date("2026-12-31T00:00:00.000Z").getTime(),
    note: "Devuelve un número positivo con los milisegundos desde el 1 de enero de 1970 00:00:00 UTC hasta esa fecha.",
  },
  {
    id: "PRE_1970",
    tag: "FECHA ANTERIOR A 1970",
    title: 'new Date("1969-12-31T23:59:59.000Z")',
    code: 'const d = new Date("1969-12-31T23:59:59.000Z");\nconst ms = d.getTime(); // negativo',
    getMs: () => new Date("1969-12-31T23:59:59.000Z").getTime(),
    note: "Para fechas anteriores al 1 de enero de 1970 00:00:00 UTC, getTime() devuelve un valor negativo.",
  },
  {
    id: "NOW_INST",
    tag: "INSTANCIA ACTUAL",
    title: "new Date()",
    code: "const d = new Date();\nconst ms = d.getTime();",
    getMs: () => new Date().getTime(),
    note: "Extrae el timestamp numérico en milisegundos correspondiente al instante almacenado en la instancia Date.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst ms = d.getTime(); // NaN',
    getMs: () => new Date("fecha-invalida").getTime(),
    note: "Si la instancia de Date es inválida (Invalid Date), getTime() devuelve NaN.",
  },
];

function DateGetTimeSimulator() {
  const [selectedId, setSelectedId] = useState("ISO_UTC");
  const [msValue, setMsValue] = useState(() => new Date("2026-12-31T00:00:00.000Z").getTime());

  const current = DATE_SAMPLES.find((s) => s.id === selectedId) || DATE_SAMPLES[0];

  const evaluateSample = (id) => {
    const item = DATE_SAMPLES.find((s) => s.id === id) || DATE_SAMPLES[0];
    setSelectedId(item.id);
    setMsValue(item.getMs());
  };

  const reset = () => {
    evaluateSample("ISO_UTC");
  };

  const isNaNResult = Number.isNaN(msValue);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {DATE_SAMPLES.map((s) => (
            <button
              key={s.id}
              className={`fe-pill-btn ${selectedId === s.id ? "active" : ""}`}
              onClick={() => evaluateSample(s.id)}
            >
              {s.tag}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Elegí una instancia <code>Date</code> y ejecutá <code>.getTime()</code>:
          </div>

          <div className="dgt-cases-grid">
            {DATE_SAMPLES.map((s) => {
              const val = s.getMs();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={s.id}
                  type="button"
                  className={`dgt-case-card ${selectedId === s.id ? "active" : ""} ${bad ? "invalid" : "valid"}`}
                  onClick={() => evaluateSample(s.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgt-case-top">
                    <span>{s.tag}</span>
                    <span>{bad ? "NaN" : "number"}</span>
                  </div>
                  <div className="dgt-case-key">{s.title}</div>
                  <div className="dgt-case-val">getTime() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${current.code}\n// Resultado: ${String(msValue)}`} />
          </div>

          <div className="dgt-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getTime()</div>
          <div className="pop-return-value">{String(msValue)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> con los milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o <code>NaN</code> si la fecha es inválida).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => evaluateSample(selectedId)}>
            <Play size={14} /> Ejecutar .getTime()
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
          <span className="state-desc">Milisegundos (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value" style={{ fontSize: 10 }}>Ninguno</span>
          <span className="state-desc">No recibe argumentos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgt-nan" : "dgt-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "VÁLIDO"}
          </motion.span>
          <span className="state-desc">Resultado de getTime().</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No modifica la instancia.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · tener una instancia de Date", line: "const d1 = new Date('2026-06-15T12:00:00Z');" },
  { tag: "paso 2 · invocar d1.getTime() sin argumentos", line: "const ms1 = d1.getTime(); // milisegundos desde 1970-01-01T00:00:00Z" },
  { tag: "paso 3 · comparar o calcular diferencias", line: "const d2 = new Date(ms1); // crea otra instancia con el mismo timestamp" },
  { tag: "paso 4 · verificar igualdad temporal", line: "console.log(d1.getTime() === d2.getTime()); // true" },
];

function DateGetTimeExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gt1", "gt2", "gt3", "gt4"];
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
      id: "gt1", type: "gtFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Representa una fecha/hora (o Invalid Date)", color: "#38bdf8", state: stateOf("gt1") },
    },
    {
      id: "gt2", type: "gtFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LLAMADA AL MÉTODO", title: "date.getTime()", desc: "Sin argumentos; lee el timestamp", color: "#fbbf24", state: stateOf("gt2") },
    },
    {
      id: "gt3", type: "gtFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · VALOR EN MS", title: "Número desde 1970 UTC", desc: "Positivo, negativo o NaN si es inválida", color: "#c084fc", state: stateOf("gt3") },
    },
    {
      id: "gt4", type: "gtFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · USO TÍPICO", title: "Comparar / clonar / restar", desc: "Útil para comparar instantes o crear Date(ms)", color: "#4ade80", state: stateOf("gt4") },
    },
  ];

  const edges = [
    ["gt1", "gt2", "invoca .getTime()"],
    ["gt2", "gt3", "retorna number / NaN"],
    ["gt3", "gt4", "compara o reutiliza"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getTime()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo funciona getTime()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getTime() retorna los milisegundos desde 1970-01-01T00:00:00 UTC"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE TIMESTAMP
   ══════════════════════════════════════════════ */
function DateGetTimeDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : "Simular date.getTime()"}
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
              <span className="mut-cell-value" style={{ fontSize: 12 }}>Date instance</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.getTime()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 TIMESTAMP" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "ms (number)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getTime() para ver cómo extrae los milisegundos."}
        {phase === "running" && "⚙️ Obteniendo valor numérico en milisegundos desde 1970-01-01T00:00:00 UTC…"}
        {phase === "done" && "✅ Extraído: getTime() devuelve el número de milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si la fecha es inválida)."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const epoch = new Date('1970-01-01T00:00:00.000Z');\nconsole.log(epoch.getTime());",
    question: "¿Qué devuelve `getTime()` para una instancia `Date` situada exactamente en `1970-01-01T00:00:00.000Z`?",
    hint: "0 milisegundos transcurridos desde la medianoche al inicio del 1 de enero de 1970 UTC.",
    options: [
      { text: "0", correct: true, feedback: "✅ El 1 de enero de 1970 a las 00:00:00 UTC corresponde a 0 milisegundos." },
      { text: "1970", correct: false, feedback: "❌ Devuelve milisegundos desde 1970-01-01T00:00:00Z, por lo que ese instante es 0." },
      { text: "NaN", correct: false, feedback: "❌ Es una fecha válida y representa el origen 0." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un número (0)." },
    ],
    explanation: "`getTime()` devuelve los milisegundos desde el 1 de enero de 1970 00:00:00 UTC; en ese instante exacto vale `0`.",
  },
  {
    code: "const invalid = new Date('no-es-una-fecha');\nconsole.log(Number.isNaN(invalid.getTime()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getTime()` cuando la instancia de `Date` es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getTime() devuelve NaN." },
      { text: "0", correct: false, feedback: "❌ 0 es el timestamp del 1 de enero de 1970 UTC; una fecha inválida retorna NaN." },
      { text: "-1", correct: false, feedback: "❌ Retorna NaN." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ No lanza error en la llamada a getTime(); devuelve NaN." },
    ],
    explanation: "Para una fecha inválida, `getTime()` devuelve `NaN`.",
  },
  {
    code: "const antes = new Date('1960-01-01T00:00:00.000Z');\nconsole.log(antes.getTime() < 0);",
    question: "¿Qué signo tiene el valor devuelto por `getTime()` para fechas anteriores al 1 de enero de 1970 00:00:00 UTC?",
    hint: "Negativo (< 0).",
    options: [
      { text: "Negativo (un número menor que 0)", correct: true, feedback: "✅ Las fechas anteriores al 1 de enero de 1970 00:00:00 UTC producen valores negativos." },
      { text: "Siempre positivo", correct: false, feedback: "❌ Son negativos cuando la fecha es anterior a la época UTC." },
      { text: "Siempre NaN", correct: false, feedback: "❌ Las fechas históricas válidas anteriores a 1970 son válidas y dan un número negativo." },
      { text: "Un string con signo menos", correct: false, feedback: "❌ Devuelve un number negativo." },
    ],
    explanation: "Las fechas anteriores a `1970-01-01T00:00:00.000Z` devuelven un número negativo.",
  },
  {
    code: "const a = new Date(2026, 4, 23);\nconst b = new Date(2026, 4, 23);\nconsole.log(a === b);\nconsole.log(a.getTime() === b.getTime());",
    question: "⚠️ Caso trampa: ¿por qué se usa `a.getTime() === b.getTime()` para comprobar si dos instancias `Date` representan el mismo instante?",
    hint: "Porque a === b compara referencias de objeto, mientras que getTime() compara el valor numérico en milisegundos.",
    options: [
      { text: "Porque a === b compara si son el mismo objeto en memoria (false), mientras getTime() compara el instante en milisegundos (true)", correct: true, feedback: "✅ getTime() permite comparar valores temporales numéricos entre distintas instancias de Date." },
      { text: "Porque getTime() convierte las fechas a strings", correct: false, feedback: "❌ getTime() devuelve un number." },
      { text: "Porque a === b siempre lanza un error", correct: false, feedback: "❌ a === b evalúa a false sin lanzar error." },
      { text: "Porque getTime() modifica la fecha a UTC", correct: false, feedback: "❌ No modifica la instancia." },
    ],
    explanation: "`getTime()` devuelve el valor numérico en milisegundos, lo que facilita comparar instantes o calcular diferencias.",
  },
  {
    code: "const d = new Date(1700000000000);\nconsole.log(d.getTime());",
    question: "¿Qué devuelve `d.getTime()` si `d` fue creada con `new Date(1700000000000)`?",
    hint: "1700000000000.",
    options: [
      { text: "1700000000000", correct: true, feedback: "✅ Devuelve el valor numérico en milisegundos (1700000000000)." },
      { text: "Una cadena ISO", correct: false, feedback: "❌ Devuelve un número, no una cadena." },
      { text: "Un objeto Date", correct: false, feedback: "❌ Devuelve un número." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el número en milisegundos." },
    ],
    explanation: "`d.getTime()` devuelve `1700000000000`.",
  },
  {
    code: "// ¿Qué método equivalente a getTime() devuelve también el valor primitivo numérico en milisegundos?",
    question: "¿Qué método de `Date.prototype` es equivalente a `getTime()` al devolver el valor numérico en milisegundos?",
    hint: "Date.prototype.valueOf().",
    options: [
      { text: "Date.prototype.valueOf()", correct: true, feedback: "✅ Date.prototype.valueOf() es equivalente a getTime() y devuelve el timestamp numérico en milisegundos." },
      { text: "Date.prototype.toString()", correct: false, feedback: "❌ toString() devuelve una representación en cadena." },
      { text: "Date.prototype.getDay()", correct: false, feedback: "❌ getDay() devuelve el día de la semana (0–6)." },
      { text: "Date.prototype.getYear()", correct: false, feedback: "❌ getYear() es un método obsoleto." },
    ],
    explanation: "`Date.prototype.valueOf()` es equivalente a `Date.prototype.getTime()`.",
  },
  {
    code: "// ¿Qué método se puede usar para asignar una fecha a partir de un valor en milisegundos en una instancia Date?",
    question: "¿Qué método de `Date.prototype` establece la fecha y hora de una instancia `Date` a partir de milisegundos desde 1970-01-01T00:00:00 UTC?",
    hint: "Date.prototype.setTime().",
    options: [
      { text: "Date.prototype.setTime()", correct: true, feedback: "✅ setTime() actualiza la instancia Date según el número de milisegundos desde 1970-01-01T00:00:00 UTC." },
      { text: "Date.prototype.resetTime()", correct: false, feedback: "❌ El método estándar es setTime()." },
      { text: "Date.prototype.pushTime()", correct: false, feedback: "❌ No existe pushTime() en Date." },
      { text: "Date.prototype.now()", correct: false, feedback: "❌ now() es un método estático de Date, no de instancia." },
    ],
    explanation: "`Date.prototype.setTime()` establece el tiempo de la instancia `Date` a partir de milisegundos desde la época UTC.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getTime()?",
    question: "¿Cuántos argumentos acepta `date.getTime()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getTime() no acepta argumentos." },
      { text: "Una zona horaria", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "El formato de salida", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "Un multiplicador", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getTime()` no toma parámetros.",
  },
  {
    code: "const inicio = new Date('2026-01-01T00:00:00Z');\nconst fin = new Date('2026-01-01T00:01:00Z');\nconst diffMs = fin.getTime() - inicio.getTime();",
    question: "¿Cuál es el valor de `diffMs` en este ejemplo?",
    hint: "1 minuto son 60 segundos = 60000 milisegundos.",
    options: [
      { text: "60000", correct: true, feedback: "✅ 1 minuto equivale a 60 * 1000 = 60000 milisegundos." },
      { text: "60", correct: false, feedback: "❌ getTime() trabaja en milisegundos, por lo que 1 minuto son 60000 ms." },
      { text: "1", correct: false, feedback: "❌ 1 es 1 milisegundo." },
      { text: "NaN", correct: false, feedback: "❌ Ambas fechas son válidas, por lo que la diferencia es 60000 ms." },
    ],
    explanation: "La diferencia entre dos timestamps en milisegundos separadas por un minuto es `60000` ms.",
  },
  {
    code: "console.log(typeof new Date().getTime());",
    question: "¿Qué devuelve `typeof new Date().getTime()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getTime() devuelve un valor numérico (number)." },
      { text: '"object"', correct: false, feedback: "❌ El objeto es new Date(), pero .getTime() devuelve un número." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un número, no un string." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un número." },
    ],
    explanation: "`Date.prototype.getTime()` devuelve un `number`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getTime(): milisegundos desde 1970 UTC, valores negativos, NaN y comparaciones." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de Invalid Date o comparaciones que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las distintas instancias en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getTime() devuelve los milisegundos desde el 1 de enero de 1970 00:00:00 UTC (o NaN si la fecha es inválida)." };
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

function DateGetTimeChallenge() {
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
  getTime: {
    emoji: "🔢",
    title: "Date.prototype.getTime()",
    desc: "devuelve los milisegundos transcurridos desde 1970-01-01T00:00:00 UTC para la instancia",
    color: "#38bdf8",
    code: "const ms = new Date().getTime();",
    role: "Centro de esta página: método de instancia de Date que retorna el valor numérico en milisegundos desde la época UTC (o NaN si es inválida).",
    extremo: "LECTURA DE TIMESTAMP",
    accion: "EXTRAE MS DE INSTANCIA",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  valueOfComp: {
    emoji: "⚖️",
    title: "valueOf() y comparaciones",
    desc: "valueOf() es equivalente a getTime(); facilita comparar o restar fechas",
    color: "#4ade80",
    code: "const mismoInstante = d1.getTime() === d2.getTime();",
    role: "Permite comparar instantes exactos o calcular diferencias en milisegundos entre dos Date.",
    extremo: "COMPARACIÓN",
    accion: "COMPARA INSTANTES",
    retorno: "number / boolean",
    muta: "NO",
    costo: "O(1)",
  },
  setTimeComp: {
    emoji: "🛠️",
    title: "setTime()",
    desc: "establece el instante de una instancia Date a partir de milisegundos desde 1970-01-01 UTC",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setTime(1700000000000);",
    role: "Complemento de escritura en milisegundos sobre una instancia Date existente.",
    extremo: "ASIGNACIÓN EN MS",
    accion: "FIJA TIMESTAMP",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  invalidDate: {
    emoji: "⚠️",
    title: "Invalid Date → NaN",
    desc: "si la fecha es inválida, getTime() devuelve NaN",
    color: "#c084fc",
    code: 'const bad = new Date("invalida");\nNumber.isNaN(bad.getTime()); // true',
    role: "Sirve también como comprobación práctica para detectar si una instancia Date es inválida.",
    extremo: "VALIDEZ",
    accion: "RETORNA NaN SI INVÁLIDA",
    retorno: "NaN",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetTimeConceptMap() {
  const [selected, setSelected] = useState("getTime");

  const positions = {
    getTime: { x: 330, y: 170 },
    valueOfComp: { x: 40, y: 20 },
    setTimeComp: { x: 620, y: 20 },
    invalidDate: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gtConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-vc", target: "valueOfComp", sh: "l", th: "b", label: "equiv. valueOf() / compara", color: "#4ade80", animated: true },
    { id: "e-sc", target: "setTimeComp", sh: "r", th: "b", label: "pareja con setTime()", color: "#fbbf24" },
    { id: "e-id", target: "invalidDate", sh: "b", th: "t", label: "NaN si es inválida", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getTime",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getTime" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-gettime") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-gettime", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getTime() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetTimePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔢</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getTime()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getTime()</code> de las instancias de <code>Date</code> devuelve el valor numérico correspondiente a la hora para la fecha especificada según la hora universal (UTC), expresado en milisegundos transcurridos desde el 1 de enero de 1970 a las 00:00:00 UTC (o <code>NaN</code> si la fecha es inválida).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> que extrae el <em>timestamp</em> numérico en milisegundos de una fecha concreta, facilitando comparaciones, clonación de instantes y cálculos de diferencias temporales.
        </p>
        <CodeBlock code={'const cumple = new Date("2026-05-23T00:00:00.000Z");\nconsole.log(cumple.getTime()); // milisegundos desde 1970-01-01T00:00:00Z'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comparar dos instancias de <code>Date</code> por su instante temporal exacto</li>
          <li>Calcular la diferencia en milisegundos entre dos fechas o eventos</li>
          <li>Crear o actualizar otra instancia de <code>Date</code> usando el mismo valor en milisegundos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y lee el valor temporal interno de la instancia de <code>Date</code>. Devuelve un número que representa los milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC (negativo si es anterior a esa fecha), o <code>NaN</code> si la instancia de <code>Date</code> es inválida. Es equivalente a <code>Date.prototype.valueOf()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getTime()</code> no toma argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Milisegundos desde el 1 de enero de 1970 00:00:00 UTC (negativo si es anterior a esa época), o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getTime()</code> sobre fechas posteriores a 1970, anteriores a 1970 (negativas), la fecha actual o una <code>Date</code> inválida (<code>NaN</code>).
        </p>
        <DateGetTimeSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetTimeExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de timestamp</h3>
        <DateGetTimeDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comparar dos instancias de Date por su instante</h4>
            <CodeBlock code={'const d1 = new Date("2026-12-31T12:00:00Z");\nconst d2 = new Date(d1.getTime());\nconsole.log(d1.getTime() === d2.getTime()); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Calcular diferencia en milisegundos entre dos fechas</h4>
            <CodeBlock code={'const inicio = new Date("2026-12-31T10:00:00Z");\nconst fin = new Date("2026-12-31T10:05:00Z");\nconst diffMs = fin.getTime() - inicio.getTime(); // 300000'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve NaN</h4>
            <CodeBlock code={'const invalida = new Date("abc");\nconsole.log(invalida.getTime()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la instancia de <code>Date</code> es inválida, <code>getTime()</code> devuelve <code>NaN</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que fechas anteriores a 1970-01-01T00:00:00Z son negativas</strong>
              Al tomar como origen el 1 de enero de 1970 00:00:00 UTC, las fechas anteriores dan un valor negativo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo como método estático (Date.getTime())</strong>
              <code>getTime()</code> pertenece a <code>Date.prototype</code> y se invoca sobre una instancia de <code>Date</code>.
            </div>
          </div>
        </div>

        <DateGetTimeChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Ordenamiento y comparación cronológica:</strong> comparar instantes representados por objetos <code>Date</code> de forma inequívoca.</li>
          <li><Briefcase size={14} /> <strong>Cálculo de intervalos:</strong> restar timestamps en milisegundos para medir lapsos entre dos fechas.</li>
          <li><Briefcase size={14} /> <strong>Validación y clonación de fechas:</strong> detectar fechas inválidas (<code>NaN</code>) o construir nuevas fechas a partir del mismo valor en milisegundos.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetTimeConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getTime()</code> es como <strong>traducir una fecha escrita en calendario a su distancia exacta en milisegundos desde el kilómetro cero UTC (1 de enero de 1970)</strong>: así podés sumar, restar o comparar dos fechas con aritmética numérica simple.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getTime" target="_blank" rel="noreferrer">
              Date.prototype.getTime()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.gettime)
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
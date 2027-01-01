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
import "./DateToLocaleTimeStringPage.css";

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
function ToLocaleTimeFlowNode({ data }) {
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

function ToLocaleTimeConceptNode({ data }) {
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

const nodeTypes = { ltFlow: ToLocaleTimeFlowNode, ltConcept: ToLocaleTimeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const LOCALE_TIME_CASES = [
  {
    id: "ES_PE_LIMA",
    tag: 'LOCALE "es-PE"',
    title: 'd.toLocaleTimeString("es-PE", { timeZone: "America/Lima" })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconst out = d.toLocaleTimeString("es-PE", { timeZone: "America/Lima" });',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));
      const out = d.toLocaleTimeString("es-PE", { timeZone: "America/Lima" });
      return { valid: true, value: out, locale: "es-PE / America/Lima" };
    },
    note: "Devuelve solo la parte de hora según la configuración regional y zona horaria sin mutar la instancia Date.",
  },
  {
    id: "EN_US_12H",
    tag: "FORMATO 12H (AM/PM)",
    title: 'd.toLocaleTimeString("en-US", { timeZone: "UTC", hour12: true })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconst out = d.toLocaleTimeString("en-US", {\n  timeZone: "UTC",\n  hour12: true,\n});',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));
      const out = d.toLocaleTimeString("en-US", {
        timeZone: "UTC",
        hour12: true,
      });
      return { valid: true, value: out, locale: "en-US / UTC" };
    },
    note: "Podés controlar reloj de 12 o 24 horas y campos visibles mediante options.",
  },
  {
    id: "UTC_24H",
    tag: "FORMATO 24H (UTC)",
    title: 'd.toLocaleTimeString("es-PE", { timeZone: "UTC", hour12: false })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconst out = d.toLocaleTimeString("es-PE", {\n  timeZone: "UTC",\n  hour12: false,\n});',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));
      const out = d.toLocaleTimeString("es-PE", {
        timeZone: "UTC",
        hour12: false,
      });
      return { valid: true, value: out, locale: "es-PE / UTC" };
    },
    note: "Con hour12: false y timeZone: 'UTC' obtenés la hora en formato de 24 horas en UTC.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").toLocaleTimeString()',
    code: 'const d = new Date("invalida");\nconst out = d.toLocaleTimeString(); // "Invalid Date"',
    run: () => {
      const d = new Date("invalida");
      const out = d.toLocaleTimeString();
      return { valid: false, value: out, locale: "Invalid Date" };
    },
    note: 'Caso trampa: si la fecha es inválida, toLocaleTimeString() devuelve "Invalid Date".',
  },
];

function DateToLocaleTimeStringSimulator() {
  const [selectedId, setSelectedId] = useState("ES_PE_LIMA");
  const [simResult, setSimResult] = useState(() => LOCALE_TIME_CASES[0].run());

  const current = LOCALE_TIME_CASES.find((c) => c.id === selectedId) || LOCALE_TIME_CASES[0];

  const pickCase = (id) => {
    const found = LOCALE_TIME_CASES.find((c) => c.id === id) || LOCALE_TIME_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("ES_PE_LIMA");
  };

  const isInvalid = !simResult.valid;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {LOCALE_TIME_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.toLocaleTimeString()</code>:
          </div>

          <div className="dtlt-cases-grid">
            {LOCALE_TIME_CASES.map((c) => {
              const preview = c.run();
              const bad = !preview.valid;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dtlt-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "invalid" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dtlt-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "INVALID" : "SOLO HORA"}</span>
                  </div>
                  <div className="dtlt-case-key">{c.title}</div>
                  <div className="dtlt-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Resultado: ${JSON.stringify(simResult.value)}`}
            />
          </div>

          <div className="dtlt-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isInvalid ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de date.toLocaleTimeString()</div>
          <div className="pop-return-value" style={{ fontSize: 16 }}>
            {JSON.stringify(simResult.value)}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>string</code> con la parte de hora formateada según <code>locales</code> y <code>options</code> (o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida), sin mutar la instancia <code>Date</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .toLocaleTimeString()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>hora string</span>
          <span className="state-desc">Sin parte de fecha.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(locales?, opts?)</span>
          <span className="state-desc">Ambos opcionales.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isInvalid)}
            className={`state-value state-badge ${isInvalid ? "dtlt-inv" : "dtlt-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isInvalid ? "Invalid Date" : "Hora OK"}
          </motion.span>
          <span className="state-desc">{simResult.locale}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No altera la Date.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · partir de una instancia Date", line: "const fecha = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));" },
  { tag: "paso 2 · invocar toLocaleTimeString(locales?, options?)", line: 'const soloHora = fecha.toLocaleTimeString("es-PE", { timeZone: "America/Lima" });' },
  { tag: "paso 3 · formatear solo la hora según configuración regional", line: "// Aplica locales/options (o configuración predeterminada del entorno) sin fecha" },
  { tag: "paso 4 · retorna string (o 'Invalid Date')", line: '// No muta la instancia Date; si es inválida devuelve "Invalid Date"' },
];

function DateToLocaleTimeStringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["lt1", "lt2", "lt3", "lt4"];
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
      id: "lt1", type: "ltFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("lt1") },
    },
    {
      id: "lt2", type: "ltFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PARÁMETROS OPCIONALES", title: "locales y options", desc: "Idioma, timeZone, hour12, estilos", color: "#fbbf24", state: stateOf("lt2") },
    },
    {
      id: "lt3", type: "ltFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SOLO HORA REGIONAL", title: "toLocaleTimeString()", desc: "Formatea la hora sin mutar la Date", color: "#4ade80", state: stateOf("lt3") },
    },
    {
      id: "lt4", type: "ltFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLEMENTO", title: "toLocaleDateString()", desc: "Para formatear solo la fecha regional", color: "#c084fc", state: stateOf("lt4") },
    },
  ];

  const edges = [
    ["lt1", "lt2", "pasa locales/options"],
    ["lt2", "lt3", "formatea solo hora"],
    ["lt3", "lt4", "o solo fecha con toLocaleDateString"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.toLocaleTimeString()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo formatea la hora toLocaleTimeString()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toLocaleTimeString() devuelve solo la hora regional sin mutar la Date"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE FORMATEO DE HORA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function DateToLocaleTimeStringDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Simular date.toLocaleTimeString()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🕒 INSTANCIA</span>
            <span className="mut-side-title">date (intacta)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Instancia Date sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.toLocaleTimeString()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🕒 SOLO HORA" : "⏳ FORMATEANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "string (o 'Invalid Date')" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.toLocaleTimeString() para ver que no muta y devuelve solo la hora regional."}
        {phase === "running" && "⚙️ Aplicando configuración regional (locales) y opciones a la hora…"}
        {phase === "done" && "✅ Listo: la instancia Date no se muta y toLocaleTimeString() devuelve la cadena de hora."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const bad = new Date("no-es-hora");\nconsole.log(bad.toLocaleTimeString());',
    question: "⚠️ Caso trampa: ¿qué devuelve `toLocaleTimeString()` sobre una instancia `Invalid Date`?",
    hint: 'Devuelve "Invalid Date".',
    options: [
      { text: '"Invalid Date"', correct: true, feedback: '✅ Si la fecha es inválida, toLocaleTimeString() devuelve "Invalid Date".' },
      { text: "NaN", correct: false, feedback: "❌ Devuelve la cadena 'Invalid Date', no NaN." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ toLocaleTimeString() devuelve 'Invalid Date', no lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve la cadena 'Invalid Date'." },
    ],
    explanation: "`toLocaleTimeString()` devuelve `\"Invalid Date\"` cuando la instancia `Date` es inválida.",
  },
  {
    code: "// ¿Qué representa la cadena devuelta por Date.prototype.toLocaleTimeString()?",
    question: "¿Qué devuelve `Date.prototype.toLocaleTimeString()`?",
    hint: "Una cadena sensible a la configuración regional con la parte de la hora.",
    options: [
      { text: "Una cadena sensible a la configuración regional con la parte de la hora", correct: true, feedback: "✅ toLocaleTimeString() devuelve una cadena con la representación de la hora sensible a la configuración regional." },
      { text: "Una cadena con fecha y hora completas", correct: false, feedback: "❌ Para fecha y hora juntas se usa toLocaleString(); toLocaleTimeString() es para la parte de la hora." },
      { text: "Solo los segundos como número", correct: false, feedback: "❌ Devuelve un string formateado de hora, no un número." },
      { text: "El timestamp en milisegundos", correct: false, feedback: "❌ Eso corresponde a getTime() o Date.now()." },
    ],
    explanation: "`toLocaleTimeString()` devuelve una cadena con la parte de la hora según la configuración regional.",
  },
  {
    code: "// ¿Qué parámetros opcionales acepta Date.prototype.toLocaleTimeString()?",
    question: "¿Qué parámetros acepta `date.toLocaleTimeString(locales, options)`?",
    hint: "locales (opcional) y options (opcional).",
    options: [
      { text: "locales (opcional) y options (opcional)", correct: true, feedback: "✅ Ambos parámetros son opcionales." },
      { text: "Solo options", correct: false, feedback: "❌ Acepta (locales, options), ambos opcionales." },
      { text: "Solo locales", correct: false, feedback: "❌ También acepta options de forma opcional." },
      { text: "Ninguno", correct: false, feedback: "❌ Acepta locales y options opcionales." },
    ],
    explanation: "`toLocaleTimeString(locales, options)` admite `locales` y `options` opcionales.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date al llamar a toLocaleTimeString()?",
    question: "¿`Date.prototype.toLocaleTimeString()` modifica la instancia original de `Date`?",
    hint: "No, no muta la instancia Date.",
    options: [
      { text: "No, no muta la instancia Date", correct: true, feedback: "✅ toLocaleTimeString() devuelve una cadena sin modificar la instancia Date." },
      { text: "Sí, pone la fecha en 00:00:00", correct: false, feedback: "❌ No muta la instancia Date." },
      { text: "Sí, cambia la zona horaria del objeto Date", correct: false, feedback: "❌ No altera la instancia Date." },
      { text: "Devuelve una copia de Date", correct: false, feedback: "❌ Devuelve un string, no un objeto Date." },
    ],
    explanation: "`toLocaleTimeString()` no muta la instancia `Date` sobre la que se llama.",
  },
  {
    code: "// ¿Qué configuración regional se usa si omitís locales y options?",
    question: "¿Qué configuración regional se utiliza si omitís `locales` al llamar `date.toLocaleTimeString()`?",
    hint: "La configuración regional predeterminada de la implementación / entorno.",
    options: [
      { text: "La configuración regional predeterminada de la implementación", correct: true, feedback: "✅ Si se omiten, se usa la configuración regional predeterminada del entorno." },
      { text: "Siempre 'en-US'", correct: false, feedback: "❌ Depende de la configuración regional predeterminada del entorno." },
      { text: "Siempre 'UTC'", correct: false, feedback: "❌ 'UTC' es una zona horaria (timeZone), no un locale." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ locales es opcional." },
    ],
    explanation: "Cuando `locales` se omite, se aplica la configuración regional predeterminada de la implementación.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconsole.log(typeof d.toLocaleTimeString("es-PE", { timeZone: "America/Lima" }));',
    question: "¿Qué devuelve `typeof` sobre el resultado de `toLocaleTimeString()`?",
    hint: '"string".',
    options: [
      { text: '"string"', correct: true, feedback: "✅ toLocaleTimeString() devuelve un string." },
      { text: '"number"', correct: false, feedback: "❌ Devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`Date.prototype.toLocaleTimeString()` devuelve un `string`.",
  },
  {
    code: "// ¿Qué método devuelve solo la parte de la fecha según la configuración regional?",
    question: "¿Qué método complementa a `toLocaleTimeString()` devolviendo solo la parte de la fecha?",
    hint: "Date.prototype.toLocaleDateString().",
    options: [
      { text: "Date.prototype.toLocaleDateString()", correct: true, feedback: "✅ toLocaleDateString() devuelve una cadena con la parte de la fecha sensible a la configuración regional." },
      { text: "Date.prototype.getHours()", correct: false, feedback: "❌ getHours() devuelve un número (0–23) de la hora en hora local." },
      { text: "Date.prototype.setMinutes()", correct: false, feedback: "❌ setMinutes() muta los minutos de la instancia Date." },
      { text: "Date.prototype.toISOString()", correct: false, feedback: "❌ toISOString() devuelve formato ISO 8601 completo en UTC con sufijo Z." },
    ],
    explanation: "`toLocaleDateString()` formatea solo la fecha según la configuración regional.",
  },
  {
    code: "// ¿Cómo se indica la zona horaria en toLocaleTimeString()?",
    question: "¿Dónde se especifica la zona horaria deseada (por ejemplo `'America/Lima'` o `'UTC'`)?",
    hint: "En la propiedad timeZone del objeto options.",
    options: [
      { text: "En options.timeZone", correct: true, feedback: "✅ Pasando { timeZone: ... } dentro del objeto options." },
      { text: "Como primer argumento", correct: false, feedback: "❌ El primer argumento es locales y el segundo es options." },
      { text: "En Date.now()", correct: false, feedback: "❌ Date.now() no recibe opciones de zona horaria." },
      { text: "No se puede indicar zona horaria", correct: false, feedback: "❌ Sí se puede mediante options.timeZone." },
    ],
    explanation: "`options.timeZone` permite formatear la hora en la zona horaria especificada.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 0, 0));\n// 17:00 UTC equivale a 12:00 en America/Lima (UTC-5)\nconsole.log(d.toLocaleTimeString("es-PE", { timeZone: "America/Lima", hour12: false }).startsWith("12"));',
    question: "⚠️ Caso trampa: ¿qué imprime `console.log` para `17:00 UTC` en `America/Lima` (`UTC-5`)?",
    hint: "17:00 UTC menos 5 horas son las 12:00.",
    options: [
      { text: "true", correct: true, feedback: "✅ 17:00 UTC en America/Lima (UTC-5) corresponde a las 12:00." },
      { text: "false", correct: false, feedback: "❌ 17 - 5 = 12, por lo que comienza con '12'." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ Es una fecha y zona horaria válidas." },
      { text: "Devuelve 'Invalid Date'", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "La zona horaria (`timeZone`) ajusta la hora mostrada respecto al instante UTC subyacente.",
  },
  {
    code: "// ¿Cuál es la diferencia principal entre getHours() y toLocaleTimeString()?",
    question: "¿En qué se diferencian `getHours()` y `toLocaleTimeString()`?",
    hint: "getHours() devuelve un número (0–23) de la hora en hora local; toLocaleTimeString() devuelve una cadena formateada según configuración regional y opciones.",
    options: [
      { text: "getHours() devuelve un número (0–23); toLocaleTimeString() devuelve un string formateado según locales/options", correct: true, feedback: "✅ getHours() retorna un número de hora (0–23), mientras que toLocaleTimeString() retorna una cadena formateada según configuración regional." },
      { text: "getHours() muta la fecha y toLocaleTimeString() no", correct: false, feedback: "❌ Ninguno de los dos muta la fecha; getHours() es un lector numérico." },
      { text: "toLocaleTimeString() devuelve un número y getHours() un string", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "No tienen ninguna diferencia", correct: false, feedback: "❌ Difieren en tipo de retorno, formato y soporte de locales/options." },
    ],
    explanation: "`getHours()` devuelve el número de hora (`0–23`) y `toLocaleTimeString()` devuelve un `string` formateado según configuración regional y opciones.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.toLocaleTimeString(): representación de hora sensible a locales y options, no mutación, 'Invalid Date' y efecto de timeZone." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de 'Invalid Date', timeZone o diferencias con getHours() que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: toLocaleTimeString() devuelve solo la hora formateada según locales y options sin mutar la Date, o 'Invalid Date' si es inválida." };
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

function DateToLocaleTimeStringChallenge() {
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
  toLocaleTimeString: {
    emoji: "🕒",
    title: "Date.prototype.toLocaleTimeString()",
    desc: "devuelve cadena sensible a la configuración regional con la parte de hora; 'Invalid Date' si es inválida",
    color: "#38bdf8",
    code: 'const h = fecha.toLocaleTimeString("es-PE", { timeZone: "America/Lima" });',
    role: "Centro de esta página: formatea solo la parte de la hora de una instancia Date según locales y options sin mutarla.",
    extremo: "HORA REGIONAL",
    accion: "FORMATEA SOLO HORA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toLocaleDateComp: {
    emoji: "🗓️",
    title: "toLocaleDateString()",
    desc: "devuelve cadena sensible a la configuración regional con la parte de fecha",
    color: "#4ade80",
    code: 'const f = fecha.toLocaleDateString("es-PE", { timeZone: "America/Lima" });',
    role: "Complemento directo para obtener solo la representación regional de la fecha.",
    extremo: "FECHA REGIONAL",
    accion: "FORMATEA SOLO FECHA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toLocaleStringComp: {
    emoji: "🌍",
    title: "toLocaleString()",
    desc: "devuelve la representación regional completa de fecha y hora",
    color: "#fbbf24",
    code: 'const fh = fecha.toLocaleString("es-PE", { timeZone: "America/Lima" });',
    role: "Incluye fecha y hora juntas según la configuración regional y opciones.",
    extremo: "FECHA + HORA",
    accion: "FORMATEO COMPLETO",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  getHoursComp: {
    emoji: "⏰",
    title: "getHours() / getMinutes() / getSeconds()",
    desc: "lectores numéricos de componentes horarios en hora local",
    color: "#c084fc",
    code: "const hora = fecha.getHours(); // 0..23",
    role: "Devuelven números de hora, minutos o segundos en hora local en lugar de una cadena formateada.",
    extremo: "LECTURA NUMÉRICA",
    accion: "LEE COMPONENTES",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateToLocaleTimeStringConceptMap() {
  const [selected, setSelected] = useState("toLocaleTimeString");

  const positions = {
    toLocaleTimeString: { x: 330, y: 170 },
    toLocaleDateComp: { x: 40, y: 20 },
    toLocaleStringComp: { x: 620, y: 20 },
    getHoursComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ltConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ld", target: "toLocaleDateComp", sh: "l", th: "b", label: "complemento fecha", color: "#4ade80", animated: true },
    { id: "e-ls", target: "toLocaleStringComp", sh: "r", th: "b", label: "fecha + hora", color: "#fbbf24" },
    { id: "e-gh", target: "getHoursComp", sh: "b", th: "t", label: "string vs números locales", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toLocaleTimeString",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toLocaleTimeString" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-tolocaletimestring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-tolocaletimestring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.toLocaleTimeString() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateToLocaleTimeStringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🕒</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.toLocaleTimeString()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>toLocaleTimeString()</code> de las instancias de <code>Date</code> devuelve una cadena con una representación sensible a la configuración regional de la parte de la hora de esta fecha. Los parámetros <code>locales</code> y <code>options</code> permiten especificar el idioma, convenciones de formato y opciones como zona horaria o formato de 12/24 horas; si se omiten, se usa la configuración regional predeterminada de la implementación.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para obtener únicamente la hora formateada según una configuración regional y opciones, sin mutar la instancia original.
        </p>
        <CodeBlock code={'const fecha = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconsole.log(fecha.toLocaleTimeString("es-PE", { timeZone: "America/Lima" }));'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar solo la hora (sin la fecha) adaptada a <code>locales</code> y <code>options</code></li>
          <li>Presentar la hora correspondiente a una <code>timeZone</code> o formato de 12/24 horas sin mutar la <code>Date</code></li>
          <li>Formatear horas de forma legible en interfaces, relojes o registros</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe dos argumentos opcionales: <code>locales</code> y <code>options</code>. Aplica la configuración regional y las opciones indicadas (o la configuración regional predeterminada de la implementación si se omiten) para devolver una cadena con la parte de la hora. No muta la instancia <code>Date</code>, y si la fecha es inválida devuelve <code>&quot;Invalid Date&quot;</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>locales?</code>, <code>options?</code></p>
            <p className="param-note">
              Ambos son opcionales; permiten definir idioma/región y opciones de formato (como <code>timeZone</code> o <code>hour12</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>string</code></p>
            <p className="param-note">
              Cadena con la parte de la hora formateada según la configuración regional, o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.toLocaleTimeString()</code> con distintas configuraciones regionales, opciones de 12/24h o zona horaria, o en una fecha inválida.
        </p>
        <DateToLocaleTimeStringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateToLocaleTimeStringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de formateo de hora sin mutación</h3>
        <DateToLocaleTimeStringDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Hora con locale y zona horaria</h4>
            <CodeBlock code={'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconsole.log(d.toLocaleTimeString("es-PE", { timeZone: "America/Lima" }));'} />
          </div>
          <div className="example-item">
            <h4>2. Hora en formato de 12 horas (AM/PM)</h4>
            <CodeBlock code={'const d = new Date(Date.UTC(2027, 0, 1, 17, 28, 45));\nconsole.log(d.toLocaleTimeString("en-US", { timeZone: "UTC", hour12: true }));'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve "Invalid Date"</h4>
            <CodeBlock code={'const bad = new Date("invalida");\nconsole.log(bad.toLocaleTimeString()); // "Invalid Date"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No considerar el efecto de timeZone sobre la hora mostrada</strong>
              Un mismo instante en UTC se traduce a horas distintas según la <code>timeZone</code> indicada en <code>options</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que incluya la fecha</strong>
              <code>toLocaleTimeString()</code> representa la parte de la hora; para la fecha se usa <code>toLocaleDateString()</code> y para ambas, <code>toLocaleString()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que muta la instancia Date o lanza RangeError en fecha inválida</strong>
              No muta la instancia <code>Date</code> y devuelve <code>&quot;Invalid Date&quot;</code> si la fecha es inválida.
            </div>
          </div>
        </div>

        <DateToLocaleTimeStringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Relojes y horarios en interfaz:</strong> mostrar la hora en el formato regional del usuario.</li>
          <li><Briefcase size={14} /> <strong>Horarios de atención o eventos por zona:</strong> presentar la hora de un mismo instante en distintas zonas mediante <code>options.timeZone</code>.</li>
          <li><Briefcase size={14} /> <strong>Marcas horarias en logs o tablas:</strong> mostrar la hora formateada sin alterar la instancia <code>Date</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateToLocaleTimeStringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.toLocaleTimeString()</code> es como <strong>mirar solo la carátula del reloj expresada según las costumbres horarias del lugar</strong>, sin tocar las manecillas de la instancia original ni fijarte en el calendario (o diciendo <code>&quot;Invalid Date&quot;</code> si la fecha no es válida).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleTimeString" target="_blank" rel="noreferrer">
              Date.prototype.toLocaleTimeString()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.tolocaletimestring)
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
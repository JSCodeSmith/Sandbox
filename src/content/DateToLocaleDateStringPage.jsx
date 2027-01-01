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
import "./DateToLocaleDateStringPage.css";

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
function ToLocaleDateFlowNode({ data }) {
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

function ToLocaleDateConceptNode({ data }) {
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

const nodeTypes = { ldFlow: ToLocaleDateFlowNode, ldConcept: ToLocaleDateConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const LOCALE_DATE_CASES = [
  {
    id: "ES_PE_LIMA",
    tag: 'LOCALE "es-PE"',
    title: 'd.toLocaleDateString("es-PE", { timeZone: "America/Lima" })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 2, 30, 0));\nconst out = d.toLocaleDateString("es-PE", { timeZone: "America/Lima" });',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 2, 30, 0));
      const out = d.toLocaleDateString("es-PE", { timeZone: "America/Lima" });
      return { valid: true, value: out, locale: "es-PE / America/Lima" };
    },
    note: "Devuelve solo la parte de fecha según la configuración regional y zona horaria sin mutar la instancia Date.",
  },
  {
    id: "EN_US_LONG",
    tag: "OPCIONES DE ESTILO",
    title: 'd.toLocaleDateString("en-US", { weekday: "long", year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })',
    code: 'const d = new Date(Date.UTC(2027, 4, 23, 12, 0, 0));\nconst out = d.toLocaleDateString("en-US", {\n  weekday: "long",\n  year: "numeric",\n  month: "long",\n  day: "numeric",\n  timeZone: "UTC",\n});',
    run: () => {
      const d = new Date(Date.UTC(2027, 4, 23, 12, 0, 0));
      const out = d.toLocaleDateString("en-US", {
        weekday: "long",
        year: "numeric",
        month: "long",
        day: "numeric",
        timeZone: "UTC",
      });
      return { valid: true, value: out, locale: "en-US / UTC" };
    },
    note: "Podés personalizar qué componentes de fecha mostrar y su formato mediante options.",
  },
  {
    id: "DE_DE_UTC",
    tag: 'LOCALE "de-DE"',
    title: 'd.toLocaleDateString("de-DE", { timeZone: "UTC" })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));\nconst out = d.toLocaleDateString("de-DE", { timeZone: "UTC" });',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));
      const out = d.toLocaleDateString("de-DE", { timeZone: "UTC" });
      return { valid: true, value: out, locale: "de-DE / UTC" };
    },
    note: "El orden y los separadores de día, mes y año cambian según la configuración regional.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").toLocaleDateString()',
    code: 'const d = new Date("invalida");\nconst out = d.toLocaleDateString(); // "Invalid Date"',
    run: () => {
      const d = new Date("invalida");
      const out = d.toLocaleDateString();
      return { valid: false, value: out, locale: "Invalid Date" };
    },
    note: 'Caso trampa: si la fecha es inválida, toLocaleDateString() devuelve "Invalid Date".',
  },
];

function DateToLocaleDateStringSimulator() {
  const [selectedId, setSelectedId] = useState("ES_PE_LIMA");
  const [simResult, setSimResult] = useState(() => LOCALE_DATE_CASES[0].run());

  const current = LOCALE_DATE_CASES.find((c) => c.id === selectedId) || LOCALE_DATE_CASES[0];

  const pickCase = (id) => {
    const found = LOCALE_DATE_CASES.find((c) => c.id === id) || LOCALE_DATE_CASES[0];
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
          {LOCALE_DATE_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.toLocaleDateString()</code>:
          </div>

          <div className="dtld-cases-grid">
            {LOCALE_DATE_CASES.map((c) => {
              const preview = c.run();
              const bad = !preview.valid;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dtld-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "invalid" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dtld-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "INVALID" : "SOLO FECHA"}</span>
                  </div>
                  <div className="dtld-case-key">{c.title}</div>
                  <div className="dtld-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Resultado: ${JSON.stringify(simResult.value)}`}
            />
          </div>

          <div className="dtld-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isInvalid ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de date.toLocaleDateString()</div>
          <div className="pop-return-value" style={{ fontSize: 16 }}>
            {JSON.stringify(simResult.value)}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>string</code> con la parte de fecha formateada según <code>locales</code> y <code>options</code> (o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida), sin mutar la instancia <code>Date</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .toLocaleDateString()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>fecha string</span>
          <span className="state-desc">Sin parte horaria.</span>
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
            className={`state-value state-badge ${isInvalid ? "dtld-inv" : "dtld-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isInvalid ? "Invalid Date" : "Fecha OK"}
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
  { tag: "paso 1 · partir de una instancia Date", line: "const fecha = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));" },
  { tag: "paso 2 · invocar toLocaleDateString(locales?, options?)", line: 'const soloFecha = fecha.toLocaleDateString("es-PE", { timeZone: "America/Lima" });' },
  { tag: "paso 3 · formatear solo la fecha según configuración regional", line: "// Aplica locales/options (o configuración predeterminada del entorno) sin hora" },
  { tag: "paso 4 · retorna string (o 'Invalid Date')", line: '// No muta la instancia Date; si es inválida devuelve "Invalid Date"' },
];

function DateToLocaleDateStringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ld1", "ld2", "ld3", "ld4"];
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
      id: "ld1", type: "ldFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("ld1") },
    },
    {
      id: "ld2", type: "ldFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PARÁMETROS OPCIONALES", title: "locales y options", desc: "Idioma, región, timeZone, estilos", color: "#fbbf24", state: stateOf("ld2") },
    },
    {
      id: "ld3", type: "ldFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SOLO FECHA REGIONAL", title: "toLocaleDateString()", desc: "Formatea la fecha sin mutar la Date", color: "#4ade80", state: stateOf("ld3") },
    },
    {
      id: "ld4", type: "ldFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · COMPLEMENTO", title: "toLocaleTimeString()", desc: "Para formatear solo la hora regional", color: "#c084fc", state: stateOf("ld4") },
    },
  ];

  const edges = [
    ["ld1", "ld2", "pasa locales/options"],
    ["ld2", "ld3", "formatea solo fecha"],
    ["ld3", "ld4", "o solo hora con toLocaleTimeString"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.toLocaleDateString()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo formatea la fecha toLocaleDateString()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toLocaleDateString() devuelve solo la fecha regional sin mutar la Date"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE FORMATEO DE FECHA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function DateToLocaleDateStringDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Simular date.toLocaleDateString()"}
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
          <span className="mut-arrow-label">.toLocaleDateString()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🗓️ SOLO FECHA" : "⏳ FORMATEANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.toLocaleDateString() para ver que no muta y devuelve solo la fecha regional."}
        {phase === "running" && "⚙️ Aplicando configuración regional (locales) y opciones a la fecha…"}
        {phase === "done" && "✅ Listo: la instancia Date no se muta y toLocaleDateString() devuelve la cadena de fecha."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const bad = new Date("fecha-invalida");\nconsole.log(bad.toLocaleDateString());',
    question: "⚠️ Caso trampa: ¿qué devuelve `toLocaleDateString()` sobre una instancia `Invalid Date`?",
    hint: 'Devuelve "Invalid Date".',
    options: [
      { text: '"Invalid Date"', correct: true, feedback: '✅ Si la fecha es inválida, toLocaleDateString() devuelve "Invalid Date".' },
      { text: "NaN", correct: false, feedback: "❌ Devuelve el string 'Invalid Date', no NaN." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ toLocaleDateString() devuelve 'Invalid Date', no lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve la cadena 'Invalid Date'." },
    ],
    explanation: "`toLocaleDateString()` devuelve `\"Invalid Date\"` cuando la fecha es inválida.",
  },
  {
    code: "// ¿Qué parte de la fecha y hora representa toLocaleDateString()?",
    question: "¿Qué devuelve `Date.prototype.toLocaleDateString()`?",
    hint: "Una cadena sensible a la configuración regional con la parte de la fecha (sin la hora).",
    options: [
      { text: "Una cadena sensible a la configuración regional con la parte de la fecha", correct: true, feedback: "✅ toLocaleDateString() devuelve una cadena con la representación de la fecha sensible a la configuración regional." },
      { text: "Una cadena con fecha y hora completas", correct: false, feedback: "❌ Para fecha y hora juntas se usa toLocaleString(); toLocaleDateString() es para la parte de la fecha." },
      { text: "Solo el día del mes como número", correct: false, feedback: "❌ Devuelve un string formateado de fecha, no un número." },
      { text: "Una instancia Date nueva", correct: false, feedback: "❌ Devuelve un string, no un objeto Date." },
    ],
    explanation: "`toLocaleDateString()` devuelve una cadena con la parte de la fecha según la configuración regional.",
  },
  {
    code: "// ¿Qué parámetros opcionales acepta Date.prototype.toLocaleDateString()?",
    question: "¿Qué parámetros acepta `date.toLocaleDateString(locales, options)`?",
    hint: "locales (opcional) y options (opcional).",
    options: [
      { text: "locales (opcional) y options (opcional)", correct: true, feedback: "✅ Ambos parámetros son opcionales." },
      { text: "Solo locales", correct: false, feedback: "❌ También acepta options de forma opcional." },
      { text: "Solo options", correct: false, feedback: "❌ Acepta (locales, options), ambos opcionales." },
      { text: "Ninguno", correct: false, feedback: "❌ Acepta locales y options opcionales." },
    ],
    explanation: "`toLocaleDateString(locales, options)` permite pasar `locales` y `options` opcionales.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date al llamar a toLocaleDateString()?",
    question: "¿`Date.prototype.toLocaleDateString()` modifica la instancia original de `Date`?",
    hint: "No, no muta la instancia Date.",
    options: [
      { text: "No, no muta la instancia Date", correct: true, feedback: "✅ toLocaleDateString() devuelve una cadena sin modificar la instancia Date." },
      { text: "Sí, borra la parte de la hora de la instancia Date", correct: false, feedback: "❌ No muta la instancia Date." },
      { text: "Sí, cambia su zona horaria interna", correct: false, feedback: "❌ No altera la instancia Date." },
      { text: "Solo si se pasa timeZone", correct: false, feedback: "❌ Nunca muta la instancia Date." },
    ],
    explanation: "`toLocaleDateString()` no muta la instancia `Date` sobre la que se llama.",
  },
  {
    code: "// ¿Qué ocurre si se omiten locales y options en toLocaleDateString()?",
    question: "¿Qué configuración regional se utiliza si omitís `locales` y `options`?",
    hint: "La configuración regional predeterminada de la implementación / entorno.",
    options: [
      { text: "La configuración regional predeterminada de la implementación", correct: true, feedback: "✅ Si se omiten, se usa la configuración regional predeterminada del entorno." },
      { text: "Siempre 'en-GB'", correct: false, feedback: "❌ Depende de la configuración regional predeterminada del entorno." },
      { text: "Siempre 'es-PE'", correct: false, feedback: "❌ Depende de la configuración regional predeterminada del entorno, a menos que la pases explícitamente." },
      { text: "Lanza un Error", correct: false, feedback: "❌ Ambos parámetros son opcionales." },
    ],
    explanation: "Cuando `locales` y `options` se omiten, se aplica la configuración regional predeterminada de la implementación.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));\nconsole.log(typeof d.toLocaleDateString("es-PE", { timeZone: "America/Lima" }));',
    question: "¿Qué devuelve `typeof` sobre el resultado de `toLocaleDateString()`?",
    hint: '"string".',
    options: [
      { text: '"string"', correct: true, feedback: "✅ toLocaleDateString() devuelve una cadena (string)." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un string." },
      { text: '"number"', correct: false, feedback: "❌ Devuelve un string." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`Date.prototype.toLocaleDateString()` devuelve un `string`.",
  },
  {
    code: "// ¿Qué método devuelve solo la parte de la hora según la configuración regional?",
    question: "¿Qué método complementa a `toLocaleDateString()` devolviendo solo la parte de la hora?",
    hint: "Date.prototype.toLocaleTimeString().",
    options: [
      { text: "Date.prototype.toLocaleTimeString()", correct: true, feedback: "✅ toLocaleTimeString() devuelve una cadena con la parte de la hora sensible a la configuración regional." },
      { text: "Date.prototype.toISOString()", correct: false, feedback: "❌ toISOString() devuelve formato ISO 8601 en UTC con fecha, hora y sufijo Z." },
      { text: "Date.prototype.getMonth()", correct: false, feedback: "❌ getMonth() devuelve un número (0–11) del mes." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`toLocaleTimeString()` formatea solo la hora según la configuración regional.",
  },
  {
    code: "// ¿Dónde se puede indicar la zona horaria al llamar toLocaleDateString()?",
    question: "¿Cómo especificás la zona horaria (por ejemplo `'America/Lima'` o `'UTC'`) en `toLocaleDateString()`?",
    hint: "En la propiedad timeZone del objeto options.",
    options: [
      { text: "En options.timeZone", correct: true, feedback: "✅ Pasando { timeZone: ... } como segundo argumento (options)." },
      { text: "Como primer argumento antes de locales", correct: false, feedback: "❌ El primer argumento es locales y el segundo es options." },
      { text: "No admite timeZone", correct: false, feedback: "❌ Sí admite timeZone dentro de options." },
      { text: "Como tercer argumento", correct: false, feedback: "❌ Acepta (locales, options)." },
    ],
    explanation: "`options.timeZone` permite calcular la fecha en la zona horaria indicada.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 2, 0, 0));\n// En America/Lima (UTC-5), las 02:00 UTC del 1 de enero son las 21:00 del 31 de diciembre del año anterior.\nconsole.log(d.toLocaleDateString("es-PE", { timeZone: "America/Lima" }) !== d.toLocaleDateString("es-PE", { timeZone: "UTC" }));',
    question: "⚠️ Caso trampa: ¿puede cambiar el día mostrado según `timeZone` para el mismo instante?",
    hint: "Sí: un instante cerca de la medianoche UTC puede caer en un día distinto según la zona horaria.",
    options: [
      { text: "true", correct: true, feedback: "✅ Dependiendo de timeZone y el desfase horario, el día de calendario puede diferir del día UTC." },
      { text: "false", correct: false, feedback: "❌ La zona horaria puede desplazar el instante al día anterior o siguiente." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ Ambas llamadas usan zonas horarias válidas." },
      { text: "Devuelve 'Invalid Date'", correct: false, feedback: "❌ Es una fecha válida." },
    ],
    explanation: "La zona horaria (`timeZone`) determina en qué fecha de calendario cae el instante.",
  },
  {
    code: "// ¿Con qué API estándar de internacionalización se relaciona el formateo regional de fechas?",
    question: "¿Qué objeto de JavaScript proporciona formateo internacionalizado sensible a la configuración regional?",
    hint: "Intl (por ejemplo, Intl.DateTimeFormat).",
    options: [
      { text: "Intl (Intl.DateTimeFormat)", correct: true, feedback: "✅ El formateo sensible a locales y options se apoya en la especificación de internacionalización (Intl)." },
      { text: "Math", correct: false, feedback: "❌ Math es para operaciones y constantes matemáticas." },
      { text: "JSON", correct: false, feedback: "❌ JSON es para serializar y parsear datos JSON." },
      { text: "Promise", correct: false, feedback: "❌ Promise representa valores asíncronos." },
    ],
    explanation: "`toLocaleDateString()` aplica reglas de formateo regional propias de la internacionalización de JavaScript (`Intl`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.toLocaleDateString(): representación de fecha sensible a locales y options, no mutación, 'Invalid Date' y efecto de timeZone." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de 'Invalid Date', timeZone o parámetros opcionales que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: toLocaleDateString() devuelve solo la fecha formateada según locales y options sin mutar la Date, o 'Invalid Date' si es inválida." };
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

function DateToLocaleDateStringChallenge() {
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
  toLocaleDateString: {
    emoji: "🗓️",
    title: "Date.prototype.toLocaleDateString()",
    desc: "devuelve cadena sensible a la configuración regional con la parte de fecha; 'Invalid Date' si es inválida",
    color: "#38bdf8",
    code: 'const f = fecha.toLocaleDateString("es-PE", { timeZone: "America/Lima" });',
    role: "Centro de esta página: formatea solo la parte de la fecha de una instancia Date según locales y options sin mutarla.",
    extremo: "FECHA REGIONAL",
    accion: "FORMATEA SOLO FECHA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toLocaleTimeComp: {
    emoji: "🕒",
    title: "toLocaleTimeString()",
    desc: "devuelve cadena sensible a la configuración regional con la parte de hora",
    color: "#4ade80",
    code: 'const h = fecha.toLocaleTimeString("es-PE", { timeZone: "America/Lima" });',
    role: "Complemento directo para obtener solo la representación horaria regional.",
    extremo: "HORA REGIONAL",
    accion: "FORMATEA SOLO HORA",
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
  getDateComp: {
    emoji: "📍",
    title: "getDate() / getMonth() / getFullYear()",
    desc: "lectores numéricos de componentes de fecha en hora local",
    color: "#c084fc",
    code: "const dia = fecha.getDate(); // 1..31",
    role: "Devuelven componentes numéricos individuales en hora local en lugar de una cadena formateada.",
    extremo: "LECTURA NUMÉRICA",
    accion: "LEE COMPONENTES",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateToLocaleDateStringConceptMap() {
  const [selected, setSelected] = useState("toLocaleDateString");

  const positions = {
    toLocaleDateString: { x: 330, y: 170 },
    toLocaleTimeComp: { x: 40, y: 20 },
    toLocaleStringComp: { x: 620, y: 20 },
    getDateComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ldConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-lt", target: "toLocaleTimeComp", sh: "l", th: "b", label: "complemento hora", color: "#4ade80", animated: true },
    { id: "e-ls", target: "toLocaleStringComp", sh: "r", th: "b", label: "fecha + hora", color: "#fbbf24" },
    { id: "e-gd", target: "getDateComp", sh: "b", th: "t", label: "string vs números locales", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toLocaleDateString",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toLocaleDateString" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-tolocaledatestring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-tolocaledatestring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.toLocaleDateString() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateToLocaleDateStringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗓️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.toLocaleDateString()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>toLocaleDateString()</code> de las instancias de <code>Date</code> devuelve una cadena con una representación sensible a la configuración regional de la parte de la fecha de esta fecha. Los parámetros <code>locales</code> y <code>options</code> permiten especificar el idioma, convenciones de formato y opciones como zona horaria o estilos; si se omiten, se usa la configuración regional predeterminada de la implementación.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para obtener únicamente la fecha formateada según una configuración regional y opciones, sin mutar la instancia original.
        </p>
        <CodeBlock code={'const fecha = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));\nconsole.log(fecha.toLocaleDateString("es-PE", { timeZone: "America/Lima" }));'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar solo la fecha (sin la hora) adaptada a <code>locales</code> y <code>options</code></li>
          <li>Calcular y presentar la fecha de calendario correspondiente a una <code>timeZone</code> específica</li>
          <li>Formatear fechas de forma legible sin alterar la instancia <code>Date</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe dos argumentos opcionales: <code>locales</code> y <code>options</code>. Aplica la configuración regional y las opciones indicadas (o la configuración regional predeterminada de la implementación si se omiten) para devolver una cadena con la parte de la fecha. No muta la instancia <code>Date</code>, y si la fecha es inválida devuelve <code>&quot;Invalid Date&quot;</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>locales?</code>, <code>options?</code></p>
            <p className="param-note">
              Ambos son opcionales; permiten definir idioma/región y opciones de formato (como <code>timeZone</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>string</code></p>
            <p className="param-note">
              Cadena con la parte de la fecha formateada según la configuración regional, o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.toLocaleDateString()</code> con distintas configuraciones regionales, opciones de estilo/zona horaria o en una fecha inválida.
        </p>
        <DateToLocaleDateStringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateToLocaleDateStringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de formateo de fecha sin mutación</h3>
        <DateToLocaleDateStringDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Fecha con locale y zona horaria</h4>
            <CodeBlock code={'const d = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));\nconsole.log(d.toLocaleDateString("es-PE", { timeZone: "America/Lima" }));'} />
          </div>
          <div className="example-item">
            <h4>2. Fecha con opciones detalladas</h4>
            <CodeBlock code={'const d = new Date(Date.UTC(2027, 4, 23, 12, 0, 0));\nconsole.log(d.toLocaleDateString("en-US", {\n  weekday: "long",\n  year: "numeric",\n  month: "long",\n  day: "numeric",\n  timeZone: "UTC",\n}));'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve "Invalid Date"</h4>
            <CodeBlock code={'const bad = new Date("invalida");\nconsole.log(bad.toLocaleDateString()); // "Invalid Date"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar el efecto de timeZone cerca de la medianoche</strong>
              Un mismo instante puede corresponder a días distintos según la zona horaria indicada en <code>options</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que incluya la hora</strong>
              <code>toLocaleDateString()</code> representa la parte de la fecha; para la hora se usa <code>toLocaleTimeString()</code> y para ambas, <code>toLocaleString()</code>.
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

        <DateToLocaleDateStringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Etiquetas de fecha en tablas o tarjetas:</strong> mostrar el día, mes y año en el formato regional del usuario.</li>
          <li><Briefcase size={14} /> <strong>Agrupación y encabezados diarios:</strong> presentar fechas de corte o entregas sin ruido horario.</li>
          <li><Briefcase size={14} /> <strong>Vistas multi-región:</strong> formatear fechas respetando el idioma y la zona horaria configurada.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateToLocaleDateStringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.toLocaleDateString()</code> es como <strong>mirar solo la hoja del calendario en el idioma del lugar donde estás</strong>, dejando de lado la hora del reloj y sin arrancar ni alterar la hoja original (o diciendo <code>&quot;Invalid Date&quot;</code> si la fecha no existe).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleDateString" target="_blank" rel="noreferrer">
              Date.prototype.toLocaleDateString()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.tolocaledatestring)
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
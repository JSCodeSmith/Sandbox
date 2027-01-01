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
import "./DateToLocaleStringPage.css";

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
function ToLocaleFlowNode({ data }) {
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

function ToLocaleConceptNode({ data }) {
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

const nodeTypes = { locFlow: ToLocaleFlowNode, locConcept: ToLocaleConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const LOCALE_CASES = [
  {
    id: "ES_PE_LIMA",
    tag: 'LOCALE "es-PE"',
    title: 'd.toLocaleString("es-PE", { timeZone: "America/Lima" })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));\nconst out = d.toLocaleString("es-PE", {\n  timeZone: "America/Lima",\n  dateStyle: "medium",\n  timeStyle: "short",\n});',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));
      const out = d.toLocaleString("es-PE", {
        timeZone: "America/Lima",
        dateStyle: "medium",
        timeStyle: "short",
      });
      return { valid: true, value: out, locale: "es-PE / America/Lima" };
    },
    note: "Adapta fecha y hora a la configuración regional y zona horaria indicada sin mutar la instancia Date.",
  },
  {
    id: "EN_US_12H",
    tag: 'LOCALE "en-US"',
    title: 'd.toLocaleString("en-US", { timeZone: "UTC", hour12: true })',
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));\nconst out = d.toLocaleString("en-US", {\n  timeZone: "UTC",\n  hour12: true,\n});',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));
      const out = d.toLocaleString("en-US", {
        timeZone: "UTC",
        hour12: true,
      });
      return { valid: true, value: out, locale: "en-US / UTC" };
    },
    note: "Podés combinar locales y options (como timeZone, hour12, weekday, year, month, day, etc.).",
  },
  {
    id: "JA_JP_UTC",
    tag: 'LOCALE "ja-JP"',
    title: 'd.toLocaleString("ja-JP", { timeZone: "UTC" })',
    code: 'const d = new Date(Date.UTC(2027, 4, 23, 8, 5, 0));\nconst out = d.toLocaleString("ja-JP", { timeZone: "UTC" });',
    run: () => {
      const d = new Date(Date.UTC(2027, 4, 23, 8, 5, 0));
      const out = d.toLocaleString("ja-JP", { timeZone: "UTC" });
      return { valid: true, value: out, locale: "ja-JP / UTC" };
    },
    note: "El orden de día/mes/año, separadores y formato horario cambian según el locale elegido.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("invalida").toLocaleString()',
    code: 'const d = new Date("invalida");\nconst out = d.toLocaleString(); // "Invalid Date"',
    run: () => {
      const d = new Date("invalida");
      const out = d.toLocaleString();
      return { valid: false, value: out, locale: "Invalid Date" };
    },
    note: 'Caso trampa: si la fecha es inválida, toLocaleString() devuelve "Invalid Date" (a diferencia de toISOString(), que lanza RangeError).',
  },
];

function DateToLocaleStringSimulator() {
  const [selectedId, setSelectedId] = useState("ES_PE_LIMA");
  const [simResult, setSimResult] = useState(() => LOCALE_CASES[0].run());

  const current = LOCALE_CASES.find((c) => c.id === selectedId) || LOCALE_CASES[0];

  const pickCase = (id) => {
    const found = LOCALE_CASES.find((c) => c.id === id) || LOCALE_CASES[0];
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
          {LOCALE_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.toLocaleString()</code>:
          </div>

          <div className="dtloc-cases-grid">
            {LOCALE_CASES.map((c) => {
              const preview = c.run();
              const bad = !preview.valid;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dtloc-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "invalid" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dtloc-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "INVALID" : "STRING"}</span>
                  </div>
                  <div className="dtloc-case-key">{c.title}</div>
                  <div className="dtloc-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Resultado: ${JSON.stringify(simResult.value)}`}
            />
          </div>

          <div className="dtloc-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isInvalid ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de date.toLocaleString()</div>
          <div className="pop-return-value" style={{ fontSize: 16 }}>
            {JSON.stringify(simResult.value)}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>string</code> formateado según <code>locales</code> y <code>options</code> (o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida), sin mutar la instancia <code>Date</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .toLocaleString()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>locale string</span>
          <span className="state-desc">Sensible al entorno.</span>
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
            className={`state-value state-badge ${isInvalid ? "dtloc-inv" : "dtloc-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isInvalid ? "Invalid Date" : "Formateado"}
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
  { tag: "paso 1 · partir de una instancia Date", line: "const fecha = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));" },
  { tag: "paso 2 · invocar toLocaleString(locales?, options?)", line: 'const texto = fecha.toLocaleString("es-PE", { timeZone: "America/Lima" });' },
  { tag: "paso 3 · aplicar configuración regional y opciones", line: "// Formatea fecha y hora según locales/options (o del entorno si se omiten)" },
  { tag: "paso 4 · retorna string (o 'Invalid Date')", line: '// No muta la instancia Date; si es inválida devuelve "Invalid Date"' },
];

function DateToLocaleStringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["loc1", "loc2", "loc3", "loc4"];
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
      id: "loc1", type: "locFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Contiene el instante temporal", color: "#38bdf8", state: stateOf("loc1") },
    },
    {
      id: "loc2", type: "locFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PARÁMETROS OPCIONALES", title: "locales y options", desc: "Idioma, región, timeZone, estilos", color: "#fbbf24", state: stateOf("loc2") },
    },
    {
      id: "loc3", type: "locFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · FORMATEO REGIONAL", title: "toLocaleString()", desc: "Genera cadena legible sin mutar", color: "#4ade80", state: stateOf("loc3") },
    },
    {
      id: "loc4", type: "locFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVAS", title: "toLocaleDateString / TimeString", desc: "Solo fecha o solo hora regional", color: "#c084fc", state: stateOf("loc4") },
    },
  ];

  const edges = [
    ["loc1", "loc2", "pasa locales/options"],
    ["loc2", "loc3", "formatea fecha y hora"],
    ["loc3", "loc4", "o solo fecha/hora local"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.toLocaleString()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo formatea toLocaleString()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toLocaleString() devuelve una cadena legible según locales/options sin mutar la Date"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE FORMATEO REGIONAL SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function DateToLocaleStringDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Simular date.toLocaleString()"}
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
          <span className="mut-arrow-label">.toLocaleString()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🌍 TEXTO REGIONAL" : "⏳ FORMATEANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.toLocaleString() para ver que no muta y devuelve una cadena regional."}
        {phase === "running" && "⚙️ Aplicando configuración regional (locales) y opciones de formato…"}
        {phase === "done" && "✅ Listo: la instancia Date no se muta y toLocaleString() devuelve la cadena formateada."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const bad = new Date("no-valida");\nconsole.log(bad.toLocaleString());',
    question: "⚠️ Caso trampa: ¿qué devuelve `toLocaleString()` sobre una instancia `Invalid Date`?",
    hint: 'Devuelve la cadena "Invalid Date" (a diferencia de toISOString(), que lanza RangeError).',
    options: [
      { text: '"Invalid Date"', correct: true, feedback: '✅ Si la fecha es inválida, toLocaleString() devuelve "Invalid Date".' },
      { text: "Lanza RangeError", correct: false, feedback: "❌ Quien lanza RangeError en fechas inválidas es toISOString(), no toLocaleString()." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve una cadena ('Invalid Date'), no NaN." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve la cadena 'Invalid Date'." },
    ],
    explanation: "`toLocaleString()` retorna `\"Invalid Date\"` cuando la instancia `Date` es inválida.",
  },
  {
    code: "// ¿Qué parámetros acepta Date.prototype.toLocaleString()?",
    question: "¿Qué argumentos opcionales acepta `date.toLocaleString(locales, options)`?",
    hint: "locales (opcional) y options (opcional).",
    options: [
      { text: "locales (opcional) y options (opcional)", correct: true, feedback: "✅ Ambos parámetros, locales y options, son opcionales." },
      { text: "locales es obligatorio y options es opcional", correct: false, feedback: "❌ locales también es opcional; si se omite, se usa la configuración regional predeterminada del entorno." },
      { text: "No acepta ningún argumento", correct: false, feedback: "❌ Acepta locales y options opcionales." },
      { text: "Solo acepta una zona horaria como string", correct: false, feedback: "❌ La zona horaria (timeZone) se pasa dentro del objeto options." },
    ],
    explanation: "`toLocaleString(locales, options)` recibe dos parámetros opcionales para configurar idioma/región y opciones de formato.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date al llamar a toLocaleString()?",
    question: "¿`Date.prototype.toLocaleString()` modifica la instancia original de `Date`?",
    hint: "No, no muta la instancia Date.",
    options: [
      { text: "No, no muta la instancia Date", correct: true, feedback: "✅ toLocaleString() devuelve una cadena sin alterar la instancia Date." },
      { text: "Sí, ajusta la fecha a la zona horaria pasada en options", correct: false, feedback: "❌ No muta la instancia Date; solo formatea la salida como string." },
      { text: "Sí, pero solo si se pasa el parámetro locales", correct: false, feedback: "❌ Nunca muta la instancia Date." },
      { text: "Devuelve una nueva instancia Date", correct: false, feedback: "❌ Devuelve un string, no una instancia Date." },
    ],
    explanation: "`toLocaleString()` es un método de formateo que no muta la instancia `Date`.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));\nconsole.log(typeof d.toLocaleString("es-PE", { timeZone: "America/Lima" }));',
    question: "¿Cuál es el tipo de dato (`typeof`) del retorno de `toLocaleString()`?",
    hint: '"string".',
    options: [
      { text: '"string"', correct: true, feedback: "✅ toLocaleString() devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ No devuelve un objeto; devuelve un string." },
      { text: '"number"', correct: false, feedback: "❌ No devuelve un número; devuelve un string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`toLocaleString()` siempre retorna un `string`.",
  },
  {
    code: "// ¿Qué ocurre si se omite el parámetro locales en toLocaleString()?",
    question: "¿Qué configuración regional se usa si omitís `locales` al llamar `date.toLocaleString()`?",
    hint: "La configuración regional predeterminada de la implementación / entorno.",
    options: [
      { text: "La configuración regional predeterminada del entorno", correct: true, feedback: "✅ Si se omite locales, se utiliza la configuración regional predeterminada del entorno de ejecución." },
      { text: "Siempre 'en-US'", correct: false, feedback: "❌ No es fijo 'en-US'; depende de la configuración regional predeterminada del entorno." },
      { text: "Siempre 'es-ES'", correct: false, feedback: "❌ Depende del entorno de ejecución, no de un idioma fijo." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ locales es opcional; no lanza error por omitirlo." },
    ],
    explanation: "Cuando `locales` se omite o es `undefined`, se aplica la configuración regional predeterminada del entorno.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿en qué se diferencia toLocaleString() de toISOString() respecto a la zona horaria?",
    question: "¿Cuál es una diferencia clave entre `toLocaleString()` y `toISOString()`?",
    hint: "toISOString() siempre es UTC (con sufijo Z); toLocaleString() adapta la salida a la configuración regional y opciones (como timeZone).",
    options: [
      { text: "toISOString() siempre es UTC (Z); toLocaleString() adapta según configuración regional y opciones", correct: true, feedback: "✅ toISOString() fija formato ISO 8601 en UTC con Z, mientras que toLocaleString() formatea según locales y options." },
      { text: "toLocaleString() siempre devuelve en UTC y toISOString() en hora local", correct: false, feedback: "❌ Es al revés: toISOString() siempre es en UTC (Z)." },
      { text: "Ambos devuelven exactamente el mismo string", correct: false, feedback: "❌ Sus formatos y reglas de zona horaria son distintos." },
      { text: "toLocaleString() lanza RangeError en fechas inválidas y toISOString() devuelve 'Invalid Date'", correct: false, feedback: "❌ Es al revés: toISOString() lanza RangeError y toLocaleString() devuelve 'Invalid Date'." },
    ],
    explanation: "`toISOString()` es un formato fijo en UTC (`Z`), mientras que `toLocaleString()` es sensible a `locales` y `options`.",
  },
  {
    code: "// ¿Dónde se especifica la zona horaria (por ejemplo 'America/Lima' o 'UTC') en toLocaleString()?",
    question: "¿Cómo se indica la zona horaria deseada al llamar `date.toLocaleString(locales, options)`?",
    hint: "Mediante la propiedad timeZone dentro del objeto options.",
    options: [
      { text: "En la propiedad timeZone del objeto options", correct: true, feedback: "✅ Dentro de options podés pasar timeZone (por ejemplo, { timeZone: 'America/Lima' })." },
      { text: "Como tercer argumento de toLocaleString()", correct: false, feedback: "❌ toLocaleString() acepta (locales, options); timeZone va dentro de options." },
      { text: "Concatenando la zona al string locales con '#'", correct: false, feedback: "❌ La zona horaria se pasa en options.timeZone." },
      { text: "No se puede especificar zona horaria en toLocaleString()", correct: false, feedback: "❌ Sí se puede mediante options.timeZone." },
    ],
    explanation: "El objeto `options` de `toLocaleString()` acepta `timeZone` para formatear el instante en esa zona horaria.",
  },
  {
    code: "// ¿Qué método devuelve solo la parte de fecha según la configuración regional?",
    question: "¿Qué método de `Date.prototype` formatea solo la fecha (sin la hora) según la configuración regional?",
    hint: "Date.prototype.toLocaleDateString().",
    options: [
      { text: "Date.prototype.toLocaleDateString()", correct: true, feedback: "✅ toLocaleDateString() devuelve una cadena con la representación de la fecha sensible a la configuración regional." },
      { text: "Date.prototype.toLocaleTimeString()", correct: false, feedback: "❌ toLocaleTimeString() devuelve solo la parte de la hora." },
      { text: "Date.prototype.getDate()", correct: false, feedback: "❌ getDate() devuelve un número (día del mes 1–31), no un string formateado." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.toLocaleDateString()` formatea solo la fecha según configuración regional y opciones.",
  },
  {
    code: "// ¿Qué método devuelve solo la parte de hora según la configuración regional?",
    question: "¿Qué método de `Date.prototype` formatea solo la hora según la configuración regional?",
    hint: "Date.prototype.toLocaleTimeString().",
    options: [
      { text: "Date.prototype.toLocaleTimeString()", correct: true, feedback: "✅ toLocaleTimeString() devuelve una cadena con la parte de la hora sensible a la configuración regional." },
      { text: "Date.prototype.toLocaleDateString()", correct: false, feedback: "❌ toLocaleDateString() devuelve solo la parte de la fecha." },
      { text: "Date.prototype.getHours()", correct: false, feedback: "❌ getHours() devuelve un número (0–23), no un string formateado." },
      { text: "Date.prototype.toISOString()", correct: false, feedback: "❌ toISOString() devuelve fecha y hora en formato ISO 8601 UTC." },
    ],
    explanation: "`Date.prototype.toLocaleTimeString()` formatea solo la hora según configuración regional y opciones.",
  },
  {
    code: 'const a = new Date(Date.UTC(2027, 0, 1, 15, 0, 0));\nconst b = new Date(Date.UTC(2027, 0, 1, 15, 0, 0));\nconsole.log(a.toLocaleString("en-US", { timeZone: "UTC" }) === b.toLocaleString("en-US", { timeZone: "UTC" }));',
    question: "¿Qué imprime `console.log` al comparar dos `Date` con el mismo instante formateadas con los mismos `locales` y `options`?",
    hint: "true: para el mismo instante, locale y options, producen la misma cadena.",
    options: [
      { text: "true", correct: true, feedback: "✅ Ambas instancias representan el mismo instante y se formatean con los mismos locales y options." },
      { text: "false", correct: false, feedback: "❌ toLocaleString() no muta la instancia ni genera valores aleatorios; produce el mismo string para el mismo instante y opciones." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ Es código válido." },
      { text: "Devuelve 'Invalid Date'", correct: false, feedback: "❌ Ambas fechas son válidas." },
    ],
    explanation: "Formatear el mismo instante con los mismos `locales` y `options` devuelve cadenas equivalentes.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.toLocaleString(): formato sensible a locales y options, no mutación, 'Invalid Date' en fechas inválidas y diferencias con toISOString()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de 'Invalid Date', opciones o métodos hermanos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: toLocaleString() formatea según locales y options sin mutar la Date, y devuelve 'Invalid Date' si la fecha es inválida." };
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

function DateToLocaleStringChallenge() {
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
  toLocaleString: {
    emoji: "🌍",
    title: "Date.prototype.toLocaleString()",
    desc: "devuelve cadena sensible a la configuración regional (locales y options); 'Invalid Date' si es inválida",
    color: "#38bdf8",
    code: 'const txt = fecha.toLocaleString("es-PE", { timeZone: "America/Lima" });',
    role: "Centro de esta página: formatea una instancia Date como cadena legible según locales y options sin mutarla.",
    extremo: "FORMATO REGIONAL",
    accion: "FORMATEA FECHA Y HORA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toLocaleDateComp: {
    emoji: "📅",
    title: "toLocaleDateString()",
    desc: "devuelve solo la parte de la fecha sensible a la configuración regional",
    color: "#4ade80",
    code: 'const soloFecha = fecha.toLocaleDateString("es-PE");',
    role: "Variante enfocada únicamente en la representación regional de la fecha.",
    extremo: "SOLO FECHA",
    accion: "FORMATEA FECHA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toLocaleTimeComp: {
    emoji: "🕒",
    title: "toLocaleTimeString()",
    desc: "devuelve solo la parte de la hora sensible a la configuración regional",
    color: "#fbbf24",
    code: 'const soloHora = fecha.toLocaleTimeString("es-PE");',
    role: "Variante enfocada únicamente en la representación regional de la hora.",
    extremo: "SOLO HORA",
    accion: "FORMATEA HORA",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toISOStringComp: {
    emoji: "🧾",
    title: "toISOString()",
    desc: "formato fijo ISO 8601 en UTC (sufijo Z); lanza RangeError si es inválida",
    color: "#c084fc",
    code: 'const iso = fecha.toISOString(); // YYYY-MM-DDTHH:mm:ss.sssZ',
    role: "Contrasta con toLocaleString(): siempre usa UTC con sufijo Z y lanza RangeError si la fecha es inválida.",
    extremo: "ESTÁNDAR UTC",
    accion: "FORMATO ISO 8601",
    retorno: "string (o RangeError)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateToLocaleStringConceptMap() {
  const [selected, setSelected] = useState("toLocaleString");

  const positions = {
    toLocaleString: { x: 330, y: 170 },
    toLocaleDateComp: { x: 40, y: 20 },
    toLocaleTimeComp: { x: 620, y: 20 },
    toISOStringComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "locConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ld", target: "toLocaleDateComp", sh: "l", th: "b", label: "solo fecha", color: "#4ade80", animated: true },
    { id: "e-lt", target: "toLocaleTimeComp", sh: "r", th: "b", label: "solo hora", color: "#fbbf24" },
    { id: "e-is", target: "toISOStringComp", sh: "b", th: "t", label: "regional vs ISO UTC", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toLocaleString",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toLocaleString" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-tolocalestring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-tolocalestring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.toLocaleString() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateToLocaleStringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🌍</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.toLocaleString()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>toLocaleString()</code> de las instancias de <code>Date</code> devuelve una cadena con una representación sensible a la configuración regional de esta fecha y hora. Los parámetros <code>locales</code> y <code>options</code> permiten especificar el idioma, convenciones de formato y opciones como zona horaria o estilos de fecha y hora; si se omiten, se usa la configuración regional predeterminada de la implementación.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> para mostrar una fecha y hora en un formato legible adaptado a una configuración regional y a opciones de formateo, sin modificar la instancia original.
        </p>
        <CodeBlock code={'const fecha = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));\nconsole.log(fecha.toLocaleString("es-PE", { timeZone: "America/Lima" }));'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mostrar fechas y horas en la interfaz de usuario según la configuración regional (<code>locales</code>) y opciones (<code>options</code>)</li>
          <li>Formatear un instante en una zona horaria específica mediante <code>options.timeZone</code> sin mutar la <code>Date</code></li>
          <li>Adaptar el estilo visual de fecha y hora (como formato de 12 o 24 horas o estilos cortos/medios)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe dos argumentos opcionales: <code>locales</code> y <code>options</code>. Aplica la configuración regional y las opciones indicadas (o la configuración regional predeterminada del entorno si se omiten) para construir una cadena legible con la fecha y hora. No muta la instancia <code>Date</code>, y si la fecha es inválida devuelve <code>&quot;Invalid Date&quot;</code>.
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
              Cadena con la fecha y hora formateada según la configuración regional, o <code>&quot;Invalid Date&quot;</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.toLocaleString()</code> con distintas configuraciones regionales, opciones como <code>timeZone</code> o <code>hour12</code>, y en una fecha inválida.
        </p>
        <DateToLocaleStringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateToLocaleStringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de formateo regional sin mutación</h3>
        <DateToLocaleStringDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Formato con locale y zona horaria en options</h4>
            <CodeBlock code={'const d = new Date(Date.UTC(2027, 0, 1, 17, 26, 0));\nconsole.log(d.toLocaleString("es-PE", { timeZone: "America/Lima" }));'} />
          </div>
          <div className="example-item">
            <h4>2. Con configuración regional predeterminada del entorno</h4>
            <CodeBlock code={'const d = new Date();\nconsole.log(typeof d.toLocaleString()); // "string"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida devuelve "Invalid Date"</h4>
            <CodeBlock code={'const bad = new Date("invalida");\nconsole.log(bad.toLocaleString()); // "Invalid Date"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir un formato idéntico en todos los entornos o locales</strong>
              El resultado depende de <code>locales</code>, <code>options</code> y la configuración regional del entorno.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que lance RangeError en fecha inválida como toISOString()</strong>
              En una fecha inválida, <code>toLocaleString()</code> devuelve <code>&quot;Invalid Date&quot;</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que muta la instancia Date al pasar una timeZone</strong>
              <code>toLocaleString()</code> no muta la instancia <code>Date</code>; solo formatea la salida en texto.
            </div>
          </div>
        </div>

        <DateToLocaleStringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Interfaces orientadas al usuario:</strong> mostrar fechas y horas amigables según el idioma y región del usuario.</li>
          <li><Briefcase size={14} /> <strong>Reportes y vistas multi-zona:</strong> presentar un mismo instante en distintas zonas horarias mediante <code>options.timeZone</code>.</li>
          <li><Briefcase size={14} /> <strong>Visualización de marcas temporales:</strong> convertir un objeto <code>Date</code> a texto legible sin alterarlo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateToLocaleStringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.toLocaleString()</code> es como <strong>leer la misma hora en el cartel de una estación según el idioma y costumbres del país donde estás parado</strong>: el momento real no cambia, pero la forma de escribirlo se adapta al lugar (o dice <code>&quot;Invalid Date&quot;</code> si el reloj no tiene una hora válida).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toLocaleString" target="_blank" rel="noreferrer">
              Date.prototype.toLocaleString()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.tolocalestring)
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
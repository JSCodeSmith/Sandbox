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
import "./DateToISOStringPage.css";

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
function ToISOFlowNode({ data }) {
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

function ToISOConceptNode({ data }) {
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

const nodeTypes = { isoFlow: ToISOFlowNode, isoConcept: ToISOConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const ISO_CASES = [
  {
    id: "EPOCH_ZERO",
    tag: "ÉPOCA UTC (24 CHARS)",
    title: "new Date(0).toISOString()",
    code: 'const d = new Date(0);\nconst iso = d.toISOString();\n// "1970-01-01T00:00:00.000Z" (24 caracteres)',
    run: () => {
      const d = new Date(0);
      const iso = d.toISOString();
      return { ok: true, value: iso, len: iso.length };
    },
    note: "Devuelve siempre en UTC con sufijo Z en el formato YYYY-MM-DDTHH:mm:ss.sssZ (24 caracteres).",
  },
  {
    id: "UTC_FIXED",
    tag: "FECHA UTC EXACTA",
    title: "new Date(Date.UTC(2027, 0, 1, 17, 25, 0)).toISOString()",
    code: 'const d = new Date(Date.UTC(2027, 0, 1, 17, 25, 0));\nconst iso = d.toISOString();\n// "2027-01-01T17:25:00.000Z"',
    run: () => {
      const d = new Date(Date.UTC(2027, 0, 1, 17, 25, 0));
      const iso = d.toISOString();
      return { ok: true, value: iso, len: iso.length };
    },
    note: "El huso horario de salida es siempre UTC (sufijo Z), sin mutar la instancia Date.",
  },
  {
    id: "EXTENDED_YEAR",
    tag: "AÑO EXTENDIDO (27 CHARS)",
    title: "new Date(Date.UTC(10000, 0, 1)).toISOString()",
    code: 'const d = new Date(Date.UTC(10000, 0, 1));\nconst iso = d.toISOString();\n// "+010000-01-01T00:00:00.000Z" (27 caracteres)',
    run: () => {
      const d = new Date(Date.UTC(10000, 0, 1));
      const iso = d.toISOString();
      return { ok: true, value: iso, len: iso.length };
    },
    note: "Los años fuera del rango 0000–9999 usan el formato extendido ±YYYYYY-MM-DDTHH:mm:ss.sssZ (27 caracteres).",
  },
  {
    id: "RANGE_ERROR",
    tag: "FECHA INVÁLIDA (ERROR)",
    title: 'new Date("invalida").toISOString()',
    code: 'const d = new Date("invalida");\nd.toISOString(); // lanza RangeError',
    run: () => {
      try {
        const d = new Date("invalida");
        const iso = d.toISOString();
        return { ok: true, value: iso, len: iso.length };
      } catch (err) {
        return { ok: false, value: `${err.name}: ${err.message}`, len: 0 };
      }
    },
    note: "Caso trampa: si la fecha es inválida o su año no puede representarse, toISOString() lanza RangeError.",
  },
];

function DateToISOStringSimulator() {
  const [selectedId, setSelectedId] = useState("EPOCH_ZERO");
  const [simResult, setSimResult] = useState(() => ISO_CASES[0].run());

  const current = ISO_CASES.find((c) => c.id === selectedId) || ISO_CASES[0];

  const pickCase = (id) => {
    const found = ISO_CASES.find((c) => c.id === id) || ISO_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("EPOCH_ZERO");
  };

  const isError = !simResult.ok;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {ISO_CASES.map((c) => (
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
            Elegí un escenario y ejecutá <code>.toISOString()</code>:
          </div>

          <div className="dtiso-cases-grid">
            {ISO_CASES.map((c) => {
              const preview = c.run();
              const bad = !preview.ok;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dtiso-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "err" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dtiso-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "ERROR" : `${preview.len} CHARS`}</span>
                  </div>
                  <div className="dtiso-case-key">{c.title}</div>
                  <div className="dtiso-case-val">
                    {bad ? "lanza RangeError" : preview.value}
                  </div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Resultado: ${isError ? simResult.value : JSON.stringify(simResult.value)}`}
            />
          </div>

          <div className="dtiso-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isError ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de date.toISOString()</div>
          <div className="pop-return-value" style={{ fontSize: isError ? 15 : 18 }}>
            {isError ? simResult.value : JSON.stringify(simResult.value)}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>string</code> en formato ISO 8601 simplificado en UTC (sufijo <code>Z</code>) o lanza <code>RangeError</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .toISOString()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>ISO string</span>
          <span className="state-desc">Siempre en UTC (Z).</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value" style={{ fontSize: 10 }}>{isError ? "—" : `${simResult.len} chars`}</span>
          <span className="state-desc">24 o 27 caracteres.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isError)}
            className={`state-value state-badge ${isError ? "dtiso-err" : "dtiso-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isError ? "RangeError" : "UTC (Z)"}
          </motion.span>
          <span className="state-desc">{isError ? "Fecha inválida." : "Formato ISO 8601."}</span>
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
  { tag: "paso 1 · validar que la Date sea válida", line: "const fecha = new Date(Date.UTC(2027, 0, 1, 12, 0, 0));" },
  { tag: "paso 2 · invocar toISOString() sin argumentos", line: "const iso = fecha.toISOString();" },
  { tag: "paso 3 · convertir a UTC con sufijo Z", line: '// Formato: YYYY-MM-DDTHH:mm:ss.sssZ (24 chars) o ±YYYYYY... (27 chars)' },
  { tag: "paso 4 · retorna string (o lanza RangeError)", line: '// Si es Invalid Date o año no representable -> RangeError' },
];

function DateToISOStringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["iso1", "iso2", "iso3", "iso4"];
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
      id: "iso1", type: "isoFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA DATE", title: "Objeto Date", desc: "Verifica validez y rango de año", color: "#38bdf8", state: stateOf("iso1") },
    },
    {
      id: "iso2", type: "isoFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · FORMATO UTC", title: "toISOString()", desc: "Expresa el instante en UTC (Z)", color: "#4ade80", state: stateOf("iso2") },
    },
    {
      id: "iso3", type: "isoFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CADENA ISO 8601", title: "24 o 27 caracteres", desc: "YYYY-MM-DDTHH:mm:ss.sssZ", color: "#c084fc", state: stateOf("iso3") },
    },
    {
      id: "iso4", type: "isoFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · EXCEPCIÓN", title: "RangeError", desc: "Si la fecha es inválida o fuera de rango", color: "#f87171", state: stateOf("iso4") },
    },
  ];

  const edges = [
    ["iso1", "iso2", "invoca .toISOString()"],
    ["iso2", "iso3", "formatea en UTC"],
    ["iso3", "iso4", "si es inválida -> RangeError"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.toISOString()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo serializa a ISO 8601 UTC toISOString()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toISOString() devuelve una cadena ISO 8601 en UTC (o lanza RangeError)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SERIALIZACIÓN UTC SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function DateToISOStringDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Simular date.toISOString()"}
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
          <span className="mut-arrow-label">.toISOString()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧾 STRING UTC" : "⏳ FORMATEANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "YYYY-MM-DDTHH:mm:ss.sssZ" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.toISOString() para ver que no muta y devuelve un string en UTC."}
        {phase === "running" && "⚙️ Generando representación ISO 8601 en UTC con sufijo Z…"}
        {phase === "done" && "✅ Listo: la instancia Date permanece intacta y toISOString() devuelve la cadena en UTC."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const d = new Date(0);\nconsole.log(d.toISOString());',
    question: "¿Qué devuelve `new Date(0).toISOString()`?",
    hint: "El instante 0 en milisegundos es el 1 de enero de 1970 a las 00:00:00.000 UTC.",
    options: [
      { text: '"1970-01-01T00:00:00.000Z"', correct: true, feedback: "✅ new Date(0).toISOString() devuelve \"1970-01-01T00:00:00.000Z\"." },
      { text: '"1970-01-01T00:00:00.000"', correct: false, feedback: "❌ Siempre incluye el sufijo Z indicando UTC." },
      { text: '"1969-12-31T19:00:00.000Z"', correct: false, feedback: "❌ toISOString() siempre representa el tiempo en UTC, no en una zona horaria local." },
      { text: "0", correct: false, feedback: "❌ Devuelve una cadena (string), no un número." },
    ],
    explanation: "`toISOString()` formatea la fecha según UTC con milisegundos y sufijo `Z`.",
  },
  {
    code: "// ¿En qué zona horaria devuelve el resultado Date.prototype.toISOString()?",
    question: "¿Qué zona horaria utiliza siempre `Date.prototype.toISOString()`?",
    hint: "UTC (indicado con el sufijo Z).",
    options: [
      { text: "Siempre en UTC (con el sufijo Z)", correct: true, feedback: "✅ La zona horaria de salida es siempre UTC, denotada por el sufijo Z." },
      { text: "Según la zona horaria local del sistema", correct: false, feedback: "❌ No usa la hora local; siempre es UTC (sufijo Z)." },
      { text: "Según el offset configurado en el navegador", correct: false, feedback: "❌ Siempre devuelve en UTC con sufijo Z." },
      { text: "Depende del segundo argumento", correct: false, feedback: "❌ toISOString() no recibe argumentos y siempre devuelve en UTC." },
    ],
    explanation: "El formato de `toISOString()` siempre está en UTC y termina en `Z`.",
  },
  {
    code: 'const bad = new Date("no-es-fecha");\ntry {\n  bad.toISOString();\n} catch (e) {\n  console.log(e.name);\n}',
    question: "⚠️ Caso trampa: ¿qué error lanza `toISOString()` sobre una instancia `Invalid Date`?",
    hint: "RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ toISOString() lanza RangeError si la fecha es inválida o tiene un año no representable." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; lanza RangeError." },
      { text: "No lanza error y devuelve 'Invalid Date'", correct: false, feedback: "❌ A diferencia de toString(), toISOString() lanza RangeError en fechas inválidas." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza una excepción RangeError." },
    ],
    explanation: "Si la fecha es inválida o no puede representarse en el formato de cadena de fecha, `toISOString()` lanza `RangeError`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta la instancia Date al llamar a toISOString()?",
    question: "¿`Date.prototype.toISOString()` modifica la instancia original de `Date`?",
    hint: "No, es un método de lectura/formateo; no muta la instancia Date.",
    options: [
      { text: "No, no muta la instancia Date", correct: true, feedback: "✅ toISOString() devuelve una cadena sin modificar la instancia Date." },
      { text: "Sí, convierte la Date a UTC mutándola", correct: false, feedback: "❌ No muta la instancia Date; solo devuelve un string en formato ISO." },
      { text: "Sí, pero solo si se usa en Node.js", correct: false, feedback: "❌ No muta en ningún entorno." },
      { text: "Devuelve una nueva instancia Date", correct: false, feedback: "❌ Devuelve un string, no una instancia Date." },
    ],
    explanation: "`toISOString()` no muta la instancia `Date` sobre la que se invoca.",
  },
  {
    code: "// ¿Qué longitud tiene la cadena devuelta por toISOString()?",
    question: "⚠️ Caso trampa: ¿qué longitud puede tener la cadena devuelta por `toISOString()`?",
    hint: "24 o 27 caracteres (YYYY-MM-DDTHH:mm:ss.sssZ o ±YYYYYY-MM-DDTHH:mm:ss.sssZ).",
    options: [
      { text: "Siempre 24 o 27 caracteres", correct: true, feedback: "✅ Mide 24 caracteres en el formato estándar o 27 en el formato extendido con signo y 6 dígitos de año." },
      { text: "Siempre exactamente 10 caracteres", correct: false, feedback: "❌ 10 caracteres es solo YYYY-MM-DD; toISOString() incluye fecha, T, hora, milisegundos y Z." },
      { text: "Variable según el idioma del sistema", correct: false, feedback: "❌ El formato ISO 8601 es fijo (24 o 27 caracteres), no depende del idioma." },
      { text: "Siempre 20 caracteres", correct: false, feedback: "❌ Son 24 o 27 caracteres." },
    ],
    explanation: "El formato simplificado extendido ISO 8601 de `toISOString()` siempre tiene 24 o 27 caracteres.",
  },
  {
    code: "// ¿Con qué método estático de Date coincide el formato devuelto por toISOString()?",
    question: "¿Qué método de `Date` requiere el mismo formato de cadena que produce `toISOString()`?",
    hint: "Date.parse().",
    options: [
      { text: "Date.parse()", correct: true, feedback: "✅ Es el mismo formato requerido para ser reconocido por Date.parse()." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() no recibe argumentos; devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
      { text: "Date.prototype.getDay()", correct: false, feedback: "❌ getDay() devuelve el día de la semana (0–6)." },
      { text: "Date.prototype.setHours()", correct: false, feedback: "❌ setHours() muta la hora de la instancia Date." },
    ],
    explanation: "El string devuelto por `toISOString()` cumple el formato de fecha y hora reconocido por `Date.parse()`.",
  },
  {
    code: 'const ext = new Date(Date.UTC(10000, 0, 1));\nconsole.log(ext.toISOString().startsWith("+"));',
    question: "¿Qué imprime `ext.toISOString().startsWith(\"+\")` para el año `10000` en UTC?",
    hint: "Los años fuera de 0000–9999 usan el formato extendido ±YYYYYY-MM-DDTHH:mm:ss.sssZ.",
    options: [
      { text: "true", correct: true, feedback: "✅ El año 10000 usa el formato extendido con signo (+010000-01-01T00:00:00.000Z)." },
      { text: "false", correct: false, feedback: "❌ Para años de 6 dígitos fuera de 0–9999 se antepone + o -." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ No lanza SyntaxError." },
      { text: "Devuelve 'Invalid Date'", correct: false, feedback: "❌ Es un año representable en el formato extendido de 27 caracteres." },
    ],
    explanation: "El formato extendido `±YYYYYY-MM-DDTHH:mm:ss.sssZ` incluye signo para años de seis dígitos.",
  },
  {
    code: 'const d = new Date(Date.UTC(2027, 4, 23, 8, 5, 9, 4));\nconsole.log(d.toISOString());',
    question: "¿Qué devuelve `d.toISOString()` para `2027-05-23` a las `08:05:09.004` UTC?",
    hint: "Los meses y campos de tiempo se completan con ceros a la izquierda (mayo es mes 05 en ISO, milisegundos con 3 dígitos como 004).",
    options: [
      { text: '"2027-05-23T08:05:09.004Z"', correct: true, feedback: "✅ En ISO 8601 el mes es 05 (mayo) y los milisegundos tienen 3 dígitos (004)." },
      { text: '"2027-04-23T08:05:09.004Z"', correct: false, feedback: "❌ El argumento 4 en Date.UTC es mayo (05 en ISO 8601), no abril." },
      { text: '"2027-05-23T08:05:09.4Z"', correct: false, feedback: "❌ Los milisegundos siempre se muestran con 3 dígitos (004)." },
      { text: '"2027-05-23 08:05:09.004Z"', correct: false, feedback: "❌ Incluye la letra T separando fecha y hora." },
    ],
    explanation: "En la salida ISO 8601 los meses van de `01` a `12`, la hora se separa con `T` y los milisegundos ocupan 3 dígitos con `Z` al final.",
  },
  {
    code: 'const d = new Date(0);\nconsole.log(typeof d.toISOString());',
    question: "¿Cuál es el tipo de dato (`typeof`) del valor devuelto por `d.toISOString()`?",
    hint: '"string".',
    options: [
      { text: '"string"', correct: true, feedback: "✅ toISOString() devuelve una cadena de texto (string)." },
      { text: '"object"', correct: false, feedback: "❌ No devuelve un objeto; devuelve un string." },
      { text: '"number"', correct: false, feedback: "❌ No devuelve un número; devuelve un string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`Date.prototype.toISOString()` siempre retorna un `string` cuando la fecha es válida.",
  },
  {
    code: "// ¿Qué ocurre si una fecha tiene un año demasiado grande como para representarse en el formato?",
    question: "¿Qué lanza `toISOString()` si la fecha corresponde a un año no representable en el formato de cadena de fecha?",
    hint: "RangeError.",
    options: [
      { text: "RangeError", correct: true, feedback: "✅ Lanza RangeError si la fecha es inválida o corresponde a un año que no puede representarse." },
      { text: "URIError", correct: false, feedback: "❌ No lanza URIError; lanza RangeError." },
      { text: "EvalError", correct: false, feedback: "❌ No lanza EvalError; lanza RangeError." },
      { text: "Devuelve 'NaN'", correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "Si el año no puede representarse en el formato de cadena de fecha, `toISOString()` lanza `RangeError`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.toISOString(): formato ISO 8601 en UTC con sufijo Z, 24 o 27 caracteres, no mutación y RangeError en fechas inválidas." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de RangeError, longitud de cadena o sufijo Z que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: toISOString() devuelve un string ISO 8601 en UTC (terminado en Z) y lanza RangeError si la fecha es inválida." };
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

function DateToISOStringChallenge() {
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
  toISOString: {
    emoji: "🧾",
    title: "Date.prototype.toISOString()",
    desc: "devuelve cadena ISO 8601 en UTC (sufijo Z); lanza RangeError si es inválida",
    color: "#38bdf8",
    code: 'const iso = new Date(0).toISOString();\n// "1970-01-01T00:00:00.000Z"',
    role: "Centro de esta página: formatea una instancia Date como cadena ISO 8601 simplificada en UTC (24 o 27 caracteres) sin mutarla.",
    extremo: "FORMATO ISO 8601",
    accion: "SERIALIZA EN UTC (Z)",
    retorno: "string (o RangeError)",
    muta: "NO",
    costo: "O(1)",
  },
  dateParseComp: {
    emoji: "🔎",
    title: "Date.parse()",
    desc: "analiza cadenas de fecha y hora; reconoce este formato ISO",
    color: "#4ade80",
    code: 'const ms = Date.parse("1970-01-01T00:00:00.000Z"); // 0',
    role: "El formato producido por toISOString() coincide con el requerido para ser reconocido por Date.parse().",
    extremo: "PARSEO DE CADENAS",
    accion: "LEE FORMATO ISO",
    retorno: "number (timestamp ms o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  toJSONComp: {
    emoji: "📦",
    title: "Date.prototype.toJSON()",
    desc: "serialización JSON de instancias Date basada en toISOString()",
    color: "#fbbf24",
    code: "JSON.stringify({ fecha: new Date(0) });\n// '{\"fecha\":\"1970-01-01T00:00:00.000Z\"}'",
    role: "Conecta la representación ISO en UTC con la serialización JSON estándar.",
    extremo: "INTERCAMBIO JSON",
    accion: "EXPORTA COMO TEXTO ISO",
    retorno: "string | null",
    muta: "NO",
    costo: "O(1)",
  },
  rangeErrorComp: {
    emoji: "🚨",
    title: "RangeError",
    desc: "excepción lanzada si la fecha es inválida o su año no es representable",
    color: "#f87171",
    code: 'new Date("invalida").toISOString(); // RangeError',
    role: "Protege contra fechas inválidas o años fuera del rango representable en el formato de cadena de fecha.",
    extremo: "MANEJO DE ERRORES",
    accion: "LANZA EXCEPCIÓN",
    retorno: "lanza RangeError",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateToISOStringConceptMap() {
  const [selected, setSelected] = useState("toISOString");

  const positions = {
    toISOString: { x: 330, y: 170 },
    dateParseComp: { x: 40, y: 20 },
    toJSONComp: { x: 620, y: 20 },
    rangeErrorComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "isoConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-dp", target: "dateParseComp", sh: "l", th: "b", label: "formato de Date.parse()", color: "#4ade80", animated: true },
    { id: "e-tj", target: "toJSONComp", sh: "r", th: "b", label: "serialización JSON", color: "#fbbf24" },
    { id: "e-re", target: "rangeErrorComp", sh: "b", th: "t", label: "si es inválida -> RangeError", color: "#f87171", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toISOString",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toISOString" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-toisostring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-toisostring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.toISOString() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateToISOStringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧾</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.toISOString()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>toISOString()</code> de las instancias de <code>Date</code> devuelve una cadena en formato simplificado extendido ISO 8601, que siempre tiene 24 o 27 caracteres de largo (<code>YYYY-MM-DDTHH:mm:ss.sssZ</code> o <code>±YYYYYY-MM-DDTHH:mm:ss.sssZ</code>, respectivamente), con zona horaria siempre en UTC indicada por el sufijo <code>Z</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> que serializa el instante representado por el objeto en el formato de cadena de fecha y hora en tiempo universal (UTC), compatible con el formato reconocido por <code>Date.parse()</code>.
        </p>
        <CodeBlock code={'const epoch = new Date(0);\nconsole.log(epoch.toISOString()); // "1970-01-01T00:00:00.000Z"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Representar fechas y horas de forma estandarizada en UTC (sufijo <code>Z</code>) para intercambio de datos o registros</li>
          <li>Obtener una cadena ISO 8601 compatible con <code>Date.parse()</code></li>
          <li>Serializar un instante <code>Date</code> a texto sin alterar la instancia original</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe parámetros. Toma el valor de tiempo de la instancia de <code>Date</code> y lo formatea según la hora universal (UTC) como <code>YYYY-MM-DDTHH:mm:ss.sssZ</code> (24 caracteres) o en formato extendido <code>±YYYYYY-MM-DDTHH:mm:ss.sssZ</code> (27 caracteres). Si la fecha es inválida o corresponde a un año que no puede representarse en el formato de cadena de fecha, lanza un <code>RangeError</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>toISOString()</code> no toma argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno / Excepciones</h4>
            <p><code>string</code> · lanza <code>RangeError</code></p>
            <p className="param-note">
              Cadena ISO 8601 en UTC (24 o 27 caracteres); lanza <code>RangeError</code> si la fecha es inválida o su año no es representable.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.toISOString()</code> con la época UTC, una fecha en UTC, un año extendido de 27 caracteres o una fecha inválida que lanza <code>RangeError</code>.
        </p>
        <DateToISOStringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateToISOStringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de serialización UTC sin mutación</h3>
        <DateToISOStringDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Época Unix en UTC</h4>
            <CodeBlock code={'const d = new Date(0);\nconsole.log(d.toISOString()); // "1970-01-01T00:00:00.000Z"'} />
          </div>
          <div className="example-item">
            <h4>2. Fecha construida con Date.UTC()</h4>
            <CodeBlock code={'const evento = new Date(Date.UTC(2027, 0, 1, 17, 25, 0));\nconsole.log(evento.toISOString()); // "2027-01-01T17:25:00.000Z"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: fecha inválida lanza RangeError</h4>
            <CodeBlock code={'const invalida = new Date("invalida");\ntry {\n  invalida.toISOString();\n} catch (err) {\n  console.log(err instanceof RangeError); // true\n}'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No capturar RangeError en fechas inválidas o años no representables</strong>
              <code>toISOString()</code> lanza <code>RangeError</code> si la fecha es inválida o el año excede el formato representable.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir UTC (sufijo Z) con la hora local</strong>
              La salida de <code>toISOString()</code> siempre está en UTC, denotado por el sufijo <code>Z</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer una longitud única fija sin contemplar el formato extendido</strong>
              La cadena mide 24 caracteres (<code>YYYY-MM-DDTHH:mm:ss.sssZ</code>) o 27 caracteres (<code>±YYYYYY-MM-DDTHH:mm:ss.sssZ</code>).
            </div>
          </div>
        </div>

        <DateToISOStringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>APIs y payloads JSON:</strong> enviar marcas de tiempo estandarizadas en UTC con sufijo <code>Z</code>.</li>
          <li><Briefcase size={14} /> <strong>Registros y auditoría:</strong> guardar instantes en un formato uniforme comparable y legible en UTC.</li>
          <li><Briefcase size={14} /> <strong>Intercambio con Date.parse():</strong> generar cadenas ISO 8601 válidas para análisis temporal.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateToISOStringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.toISOString()</code> es como <strong>traducir la hora de un reloj a un pasaporte universal en UTC marcado con una <code>Z</code></strong>: el reloj no cambia de lugar, pero el sello de tiempo queda en un formato estándar internacional (o te avisa con un <code>RangeError</code> si el reloj está roto).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/toISOString" target="_blank" rel="noreferrer">
              Date.prototype.toISOString()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.toisostring)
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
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
import "./DateGetMonthPage.css";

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
function GetMonthFlowNode({ data }) {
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

function GetMonthConceptNode({ data }) {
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

const nodeTypes = { gmFlow: GetMonthFlowNode, gmConcept: GetMonthConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const MONTH_NAMES = [
  "enero", "febrero", "marzo", "abril", "mayo", "junio",
  "julio", "agosto", "septiembre", "octubre", "noviembre", "diciembre",
];

const MONTH_CASES = [
  {
    id: "MAY_4",
    tag: "ÍNDICE BASE 0",
    title: "new Date(2026, 4, 23)",
    code: "const d = new Date(2026, 4, 23);\nconst mesIdx = d.getMonth(); // 4 (mayo)",
    getMonth: () => new Date(2026, 4, 23).getMonth(),
    note: "El valor devuelto está basado en cero (0 = enero, 1 = febrero, ..., 11 = diciembre); 4 corresponde a mayo.",
  },
  {
    id: "JAN_0",
    tag: "PRIMER MES = 0",
    title: "new Date(2026, 0, 1)",
    code: "const d = new Date(2026, 0, 1);\nconst mesIdx = d.getMonth(); // 0 (enero)",
    getMonth: () => new Date(2026, 0, 1).getMonth(),
    note: "Enero corresponde al índice 0, no al 1.",
  },
  {
    id: "DEC_11",
    tag: "ÚLTIMO MES = 11",
    title: "new Date(2026, 11, 31)",
    code: "const d = new Date(2026, 11, 31);\nconst mesIdx = d.getMonth(); // 11 (diciembre)",
    getMonth: () => new Date(2026, 11, 31).getMonth(),
    note: "Diciembre corresponde al índice 11.",
  },
  {
    id: "INVALID_DATE",
    tag: "FECHA INVÁLIDA",
    title: 'new Date("fecha-invalida")',
    code: 'const d = new Date("fecha-invalida");\nconst mesIdx = d.getMonth(); // NaN',
    getMonth: () => new Date("fecha-invalida").getMonth(),
    note: "Si la fecha es inválida (Invalid Date), getMonth() devuelve NaN.",
  },
];

function DateGetMonthSimulator() {
  const [selectedId, setSelectedId] = useState("MAY_4");
  const [monthVal, setMonthVal] = useState(() => new Date(2026, 4, 23).getMonth());

  const current = MONTH_CASES.find((c) => c.id === selectedId) || MONTH_CASES[0];

  const pickCase = (id) => {
    const found = MONTH_CASES.find((c) => c.id === id) || MONTH_CASES[0];
    setSelectedId(found.id);
    setMonthVal(found.getMonth());
  };

  const reset = () => {
    pickCase("MAY_4");
  };

  const isNaNResult = Number.isNaN(monthVal);
  const humanMonth = !isNaNResult ? monthVal + 1 : NaN;
  const monthLabel = !isNaNResult && MONTH_NAMES[monthVal] ? MONTH_NAMES[monthVal] : "NaN";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {MONTH_CASES.map((c) => (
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
            Elegí una instancia <code>Date</code> y ejecutá <code>.getMonth()</code>:
          </div>

          <div className="dgm-cases-grid">
            {MONTH_CASES.map((c) => {
              const val = c.getMonth();
              const bad = Number.isNaN(val);
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`dgm-case-card ${selectedId === c.id ? "active" : ""} ${bad ? "nan" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="dgm-case-top">
                    <span>{c.tag}</span>
                    <span>{bad ? "NaN" : "0–11"}</span>
                  </div>
                  <div className="dgm-case-key">{c.title}</div>
                  <div className="dgm-case-val">getMonth() → {String(val)}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// getMonth() -> ${String(monthVal)} (${monthLabel}) | Mes 1-12: ${String(humanMonth)}`}
            />
          </div>

          <div className="dgm-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isNaNResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de date.getMonth()</div>
          <div className="pop-return-value">{String(monthVal)}</div>
          <div className="pop-return-type">
            Devuelve un <code>Number</code> basado en cero (<code>0</code> = enero, <code>11</code> = diciembre) según la hora local, o <code>NaN</code> si la fecha es inválida.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Ejecutar .getMonth()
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
          <span className="state-desc">0 a 11 (o NaN).</span>
        </div>
        <div className="state-card">
          <span className="state-label">mes 1–12</span>
          <span className="state-value">{String(humanMonth)}</span>
          <span className="state-desc">getMonth() + 1.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isNaNResult)}
            className={`state-value state-badge ${isNaNResult ? "dgm-nan" : "dgm-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isNaNResult ? "NaN" : "0–11"}
          </motion.span>
          <span className="state-desc">Índice base 0.</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lee el mes.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener o construir una instancia Date", line: "const fecha = new Date(2026, 4, 23);" },
  { tag: "paso 2 · invocar fecha.getMonth() sin argumentos", line: "const mesIdx = fecha.getMonth(); // devuelve 0..11 según hora local" },
  { tag: "paso 3 · ajustar si necesitás numeración del 1 al 12", line: "const mesHumano = mesIdx + 1; // 1 = enero, 12 = diciembre" },
  { tag: "paso 4 · usar el índice para consultar un arreglo de meses", line: "const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];" },
];

function DateGetMonthExecutionFlow() {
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
      data: { tag: "2 · LECTURA LOCAL", title: "date.getMonth()", desc: "Retorna 0 (enero) a 11 (diciembre)", color: "#fbbf24", state: stateOf("gm2") },
    },
    {
      id: "gm3", type: "gmFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SUMA +1 SI APLICA", title: "getMonth() + 1", desc: "Para mostrar mes 1–12 al usuario", color: "#4ade80", state: stateOf("gm3") },
    },
    {
      id: "gm4", type: "gmFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ALTERNATIVA UTC", title: "getUTCMonth()", desc: "Si necesitás el mes en UTC", color: "#c084fc", state: stateOf("gm4") },
    },
  ];

  const edges = [
    ["gm1", "gm2", "invoca .getMonth()"],
    ["gm2", "gm3", "retorna 0–11 o NaN"],
    ["gm3", "gm4", "o UTC con getUTCMonth()"],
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
          <div className="exec-code-header">🖥️ Lógica de Date.prototype.getMonth()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo funciona getMonth()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · getMonth() devuelve un número de 0 a 11 (0 = enero) según la hora local"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EXTRACCIÓN DE MES
   ══════════════════════════════════════════════ */
function DateGetMonthDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Leyendo mes…" : "Simular date.getMonth()"}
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
          <span className="mut-arrow-label">.getMonth()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🗓️ ÍNDICE 0–11" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "0..11 (o NaN)" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular date.getMonth() para ver cómo obtiene el mes basado en cero."}
        {phase === "running" && "⚙️ Obteniendo el mes (0 = enero, 11 = diciembre) según la hora local…"}
        {phase === "done" && "✅ Leído: getMonth() devuelve un valor basado en cero (0 a 11) según la hora local, o NaN si la fecha es inválida."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const d = new Date(2026, 0, 10);\nconsole.log(d.getMonth());",
    question: "¿Qué devuelve `getMonth()` para una fecha en enero?",
    hint: "El valor devuelto está basado en cero: 0 corresponde a enero.",
    options: [
      { text: "0", correct: true, feedback: "✅ En getMonth(), enero corresponde al valor 0." },
      { text: "1", correct: false, feedback: "❌ 1 corresponde a febrero; enero es 0." },
      { text: '"enero"', correct: false, feedback: "❌ Devuelve un número (0), no el nombre del mes." },
      { text: "12", correct: false, feedback: "❌ Los meses van de 0 a 11." },
    ],
    explanation: "`getMonth()` devuelve un valor basado en cero (`0` = enero, `11` = diciembre).",
  },
  {
    code: "const d = new Date(2026, 11, 25);\nconsole.log(d.getMonth());",
    question: "⚠️ Caso trampa: ¿qué devuelve `getMonth()` para una fecha en diciembre?",
    hint: "Como empieza en 0, diciembre es 11.",
    options: [
      { text: "11", correct: true, feedback: "✅ Con índice base 0 (0 a 11), diciembre es 11." },
      { text: "12", correct: false, feedback: "❌ 12 excede el rango 0–11 de getMonth()." },
      { text: "0", correct: false, feedback: "❌ 0 es enero." },
      { text: "10", correct: false, feedback: "❌ 10 es noviembre; diciembre es 11." },
    ],
    explanation: "Como `getMonth()` está basado en cero, diciembre devuelve `11`.",
  },
  {
    code: "const bad = new Date('invalida');\nconsole.log(Number.isNaN(bad.getMonth()));",
    question: "⚠️ Caso trampa: ¿qué devuelve `getMonth()` cuando la instancia de `Date` es inválida (`Invalid Date`)?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Si la fecha es inválida, getMonth() devuelve NaN." },
      { text: "-1", correct: false, feedback: "❌ Devuelve NaN para fechas inválidas." },
      { text: "0", correct: false, feedback: "❌ 0 es enero en una fecha válida; para una fecha inválida devuelve NaN." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Para una fecha inválida, `getMonth()` devuelve `NaN`.",
  },
  {
    code: "// ¿Qué zona horaria usa Date.prototype.getMonth()?",
    question: "¿Según qué hora devuelve el mes `Date.prototype.getMonth()`?",
    hint: "Según la hora local.",
    options: [
      { text: "Según la hora local", correct: true, feedback: "✅ getMonth() devuelve el mes de la fecha especificada según la hora local." },
      { text: "Siempre según UTC", correct: false, feedback: "❌ Para UTC se utiliza getUTCMonth()." },
      { text: "En un formato de cadena de texto", correct: false, feedback: "❌ Devuelve un número (0–11 o NaN)." },
      { text: "En milisegundos", correct: false, feedback: "❌ Devuelve el índice del mes (0–11)." },
    ],
    explanation: "`getMonth()` devuelve el mes según la hora local; `getUTCMonth()` lo devuelve según UTC.",
  },
  {
    code: "// ¿Cuál es el método para obtener el mes según UTC?",
    question: "¿Qué método devuelve el mes (0–11) según la hora universal coordinada (UTC)?",
    hint: "Date.prototype.getUTCMonth().",
    options: [
      { text: "Date.prototype.getUTCMonth()", correct: true, feedback: "✅ getUTCMonth() devuelve el mes basado en cero según UTC." },
      { text: "Date.prototype.getMonthUTC()", correct: false, feedback: "❌ El método estándar es getUTCMonth()." },
      { text: "Date.prototype.getFullMonth()", correct: false, feedback: "❌ No existe getFullMonth()." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve milisegundos desde 1970-01-01T00:00:00 UTC." },
    ],
    explanation: "`Date.prototype.getUTCMonth()` devuelve el mes según UTC.",
  },
  {
    code: "const meses = ['Ene', 'Feb', 'Mar', 'Abr', 'May', 'Jun', 'Jul', 'Ago', 'Sep', 'Oct', 'Nov', 'Dic'];\nconst d = new Date(2026, 4, 23);\nconsole.log(meses[d.getMonth()]);",
    question: "¿Qué imprime `meses[d.getMonth()]` en este ejemplo?",
    hint: "d.getMonth() vale 4, que corresponde al índice 4 del arreglo meses ('May').",
    options: [
      { text: "'May'", correct: true, feedback: "✅ d.getMonth() es 4, por lo que meses[4] es 'May'." },
      { text: "'Abr'", correct: false, feedback: "❌ 'Abr' está en el índice 3." },
      { text: "'Jun'", correct: false, feedback: "❌ 'Jun' está en el índice 5." },
      { text: "undefined", correct: false, feedback: "❌ 4 está dentro del rango 0–11 y devuelve 'May'." },
    ],
    explanation: "Como `getMonth()` devuelve un índice de `0` a `11`, encaja directamente con arreglos de 12 meses indexados desde `0`.",
  },
  {
    code: "const d = new Date(2026, 2, 10);\nconsole.log(d.getMonth() + 1);",
    question: "¿Por qué suele sumarse `+ 1` a `d.getMonth()` al mostrar el mes en formato numérico del 1 al 12?",
    hint: "Porque getMonth() está basado en cero (0 = enero), mientras que la numeración habitual de meses va de 1 a 12.",
    options: [
      { text: "Porque getMonth() empieza en 0 (0 = enero), mientras que la numeración habitual de 1 a 12 empieza en 1", correct: true, feedback: "✅ Sumar 1 convierte el índice 0–11 en la numeración 1–12." },
      { text: "Porque getMonth() devuelve un string que requiere concatenar '1'", correct: false, feedback: "❌ getMonth() devuelve un number, por lo que + 1 suma numéricamente." },
      { text: "Porque sin + 1 siempre devuelve NaN", correct: false, feedback: "❌ Sin + 1 devuelve el número 0–11." },
      { text: "Para convertir el año en mes", correct: false, feedback: "❌ Convierte el índice base 0 del mes a base 1." },
    ],
    explanation: "Sumar `1` a `getMonth()` traduce el índice base `0` (`0–11`) al número de mes del `1` al `12`.",
  },
  {
    code: "// ¿Qué método establece el mes de una instancia Date según la hora local?",
    question: "¿Qué método de `Date.prototype` establece el mes para una fecha dada según la hora local?",
    hint: "Date.prototype.setMonth().",
    options: [
      { text: "Date.prototype.setMonth()", correct: true, feedback: "✅ setMonth() establece el mes de una instancia Date según la hora local." },
      { text: "Date.prototype.getMonth(6)", correct: false, feedback: "❌ getMonth() es para leer el mes, no para asignarlo." },
      { text: "Date.prototype.changeMonth()", correct: false, feedback: "❌ El método estándar es setMonth()." },
      { text: "Date.prototype.setFullMonth()", correct: false, feedback: "❌ El método estándar es setMonth()." },
    ],
    explanation: "`Date.prototype.setMonth()` modifica el mes de la instancia `Date` según la hora local.",
  },
  {
    code: "console.log(typeof new Date().getMonth());",
    question: "¿Qué devuelve `typeof new Date().getMonth()`?",
    hint: '"number".',
    options: [
      { text: '"number"', correct: true, feedback: "✅ getMonth() devuelve un number." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un number." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un primitivo numérico." },
    ],
    explanation: "`Date.prototype.getMonth()` devuelve un `number`.",
  },
  {
    code: "// ¿Recibe argumentos Date.prototype.getMonth()?",
    question: "¿Cuántos parámetros acepta `date.getMonth()`?",
    hint: "Ninguno.",
    options: [
      { text: "Ninguno", correct: true, feedback: "✅ getMonth() no acepta argumentos." },
      { text: "Un booleano para base 1", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "El idioma del mes", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "El año", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`Date.prototype.getMonth()` no recibe argumentos.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Date.prototype.getMonth(): índice base 0 (0–11), NaN en fechas inválidas, + 1 para 1–12 y getUTCMonth()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de índice base 0 o fechas inválidas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: getMonth() devuelve un valor basado en cero (0 = enero, 11 = diciembre) según la hora local." };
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

function DateGetMonthChallenge() {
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
  getMonth: {
    emoji: "🗓️",
    title: "Date.prototype.getMonth()",
    desc: "devuelve el mes basado en cero (0 = enero, 11 = diciembre) según la hora local",
    color: "#38bdf8",
    code: "const mesIdx = new Date().getMonth(); // 0..11",
    role: "Centro de esta página: método de instancia de Date que retorna el índice del mes en hora local (o NaN si la fecha es inválida).",
    extremo: "LECTURA DE MES",
    accion: "RETORNA ÍNDICE 0–11",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  utcMonth: {
    emoji: "🌐",
    title: "getUTCMonth()",
    desc: "devuelve el mes basado en cero según la hora universal coordinada (UTC)",
    color: "#4ade80",
    code: "const mesUtc = new Date().getUTCMonth(); // 0..11",
    role: "Alternativa para obtener el mes según UTC en lugar de la hora local.",
    extremo: "ZONA UTC",
    accion: "RETORNA MES UTC",
    retorno: "number (o NaN)",
    muta: "NO",
    costo: "O(1)",
  },
  setMonth: {
    emoji: "🛠️",
    title: "setMonth()",
    desc: "establece el mes para una fecha dada según la hora local",
    color: "#fbbf24",
    code: "const d = new Date();\nd.setMonth(11); // diciembre",
    role: "Modifica el mes de una instancia Date existente según la hora local.",
    extremo: "ESCRITURA DE MES",
    accion: "MODIFICA MES",
    retorno: "number (nuevo ms)",
    muta: "SÍ (la instancia Date)",
    costo: "O(1)",
  },
  oneBasedDisplay: {
    emoji: "🔢",
    title: "Numeración 1–12 (+ 1)",
    desc: "sumar 1 convierte el índice 0–11 a formato humano 1–12",
    color: "#c084fc",
    code: "const mesNumero = new Date().getMonth() + 1; // 1..12",
    role: "Evita confusiones al mostrar meses como números del 1 al 12 en interfaces o reportes.",
    extremo: "FORMATO HUMANO",
    accion: "AJUSTA A BASE 1",
    retorno: "number (1–12)",
    muta: "NO",
    costo: "O(1)",
  },
};

function DateGetMonthConceptMap() {
  const [selected, setSelected] = useState("getMonth");

  const positions = {
    getMonth: { x: 330, y: 170 },
    utcMonth: { x: 40, y: 20 },
    setMonth: { x: 620, y: 20 },
    oneBasedDisplay: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "gmConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-um", target: "utcMonth", sh: "l", th: "b", label: "hora local vs UTC", color: "#4ade80", animated: true },
    { id: "e-sm", target: "setMonth", sh: "r", th: "b", label: "modifica con setMonth()", color: "#fbbf24" },
    { id: "e-ob", target: "oneBasedDisplay", sh: "b", th: "t", label: "+ 1 para mes 1–12", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getMonth",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getMonth" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:date-getmonth") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:date-getmonth", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Date.prototype.getMonth() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function DateGetMonthPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗓️</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">Date.prototype.getMonth()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>getMonth()</code> de las instancias de <code>Date</code> devuelve el mes de la fecha especificada según la hora local, como un valor basado en cero (donde <code>0</code> indica el primer mes del año, enero), o <code>NaN</code> si la fecha es inválida.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Date</code> que obtiene el índice del mes (`0` a `11`) en hora local, ideal para indexar arreglos de nombres de meses o calcular meses transcurridos.
        </p>
        <CodeBlock code={'const fecha = new Date(2026, 4, 23);\nconsole.log(fecha.getMonth()); // 4 (mayo, basado en 0)'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el índice del mes (0–11) de una fecha según la hora local</li>
          <li>Seleccionar el nombre del mes desde un arreglo de 12 elementos</li>
          <li>Agrupar, filtrar o calcular diferencias por mes</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          No recibe argumentos y devuelve un número basado en cero correspondiente al mes según la hora local: <code>0</code> para enero, <code>1</code> para febrero y así sucesivamente hasta <code>11</code> para diciembre (o <code>NaN</code> si la instancia de <code>Date</code> es inválida). Si necesitás el mes según UTC, usá <code>getUTCMonth()</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno</p>
            <p className="param-note">
              <code>date.getMonth()</code> no acepta argumentos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">
              Valor basado en cero (<code>0</code> = enero, <code>11</code> = diciembre) según la hora local, o <code>NaN</code> si la fecha es inválida.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>.getMonth()</code> en distintos meses (recordando que enero es <code>0</code> y diciembre es <code>11</code>) y en una fecha inválida (<code>NaN</code>).
        </p>
        <DateGetMonthSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <DateGetMonthExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de extracción de mes</h3>
        <DateGetMonthDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Obtener nombre del mes desde un arreglo (índice base 0)</h4>
            <CodeBlock code={'const nombresMeses = [\n  "Enero", "Febrero", "Marzo", "Abril", "Mayo", "Junio",\n  "Julio", "Agosto", "Septiembre", "Octubre", "Noviembre", "Diciembre"\n];\nconst d = new Date(2026, 11, 31);\nconsole.log(nombresMeses[d.getMonth()]); // "Diciembre"'} />
          </div>
          <div className="example-item">
            <h4>2. Mostrar mes numérico del 1 al 12 sumando 1</h4>
            <CodeBlock code={'const hoy = new Date();\nconst mesDel1Al12 = hoy.getMonth() + 1;\nconsole.log(mesDel1Al12);'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar 1 para enero o no prever NaN</h4>
            <CodeBlock code={'// Enero es 0, no 1:\nconsole.log(new Date(2026, 0, 1).getMonth()); // 0\n\n// Fecha inválida devuelve NaN:\nconsole.log(new Date("invalida").getMonth()); // NaN'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que el retorno está basado en cero (0–11)</strong>
              Enero es <code>0</code> y diciembre es <code>11</code>; para mostrar meses del 1 al 12, sumá <code>1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un número distinto de NaN en una fecha inválida</strong>
              Si la fecha es inválida, <code>getMonth()</code> devuelve <code>NaN</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir hora local con UTC</strong>
              <code>getMonth()</code> evalúa según la hora local; para UTC usá <code>getUTCMonth()</code>.
            </div>
          </div>
        </div>

        <DateGetMonthChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Etiquetas de mes:</strong> obtener el índice para mapear nombres o abreviaturas de meses.</li>
          <li><Briefcase size={14} /> <strong>Reportes mensuales:</strong> agrupar o filtrar movimientos y registros por mes.</li>
          <li><Briefcase size={14} /> <strong>Validación de fechas:</strong> detectar fechas inválidas cuando <code>getMonth()</code> resulta en <code>NaN</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <DateGetMonthConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>date.getMonth()</code> es como <strong>mirar el número de casillero de un arreglo de 12 meses que empieza en 0</strong>: enero ocupa el casillero <code>0</code> y diciembre el <code>11</code>, así que si querés el número humano del 1 al 12 le sumás <code>1</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/getMonth" target="_blank" rel="noreferrer">
              Date.prototype.getMonth()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-date.prototype.getmonth)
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
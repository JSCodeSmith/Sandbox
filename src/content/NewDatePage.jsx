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
import "./NewDatePage.css";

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
function DateFlowNode({ data }) {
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

function DateConceptNode({ data }) {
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

const nodeTypes = { ndFlow: DateFlowNode, ndConcept: DateConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const DATE_MODES = [
  {
    id: "NOW",
    tag: "SIN ARGUMENTOS",
    title: "new Date()",
    code: "const d = new Date();",
    build: () => new Date(),
    note: "Sin argumentos, crea una instancia de Date con la fecha y hora actuales (o el instante en que se evalúa).",
  },
  {
    id: "TIMESTAMP",
    tag: "MILISEGUNDOS EPOCH",
    title: "new Date(1700000000000)",
    code: "const d = new Date(1700000000000);",
    build: () => new Date(1700000000000),
    note: "Con un argumento numérico, se interpreta como milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC.",
  },
  {
    id: "ISO_STRING",
    tag: "CADENA DE FECHA",
    title: 'new Date("2026-12-31T10:00:00Z")',
    code: 'const d = new Date("2026-12-31T10:00:00Z");',
    build: () => new Date("2026-12-31T10:00:00Z"),
    note: "Con una cadena, intenta analizar la fecha/hora según la cadena proporcionada (el formato ISO es el más predecible).",
  },
  {
    id: "PARTS_OVERFLOW",
    tag: "MES BASE 0 + DESBORDE",
    title: "new Date(2026, 0, 0)",
    code: "const d = new Date(2026, 0, 0); // mes 0 = enero, día 0 = día anterior al 1 de enero",
    build: () => new Date(2026, 0, 0),
    note: "En múltiples argumentos, el mes empieza en 0 (enero = 0, diciembre = 11) y los valores fuera de rango desbordan o retroceden automáticamente.",
  },
];

function NewDateSimulator() {
  const [modeId, setModeId] = useState("NOW");
  const [instance, setInstance] = useState(() => new Date());
  const [status, setStatus] = useState("READY"); // READY | CREATED

  const currentMode = DATE_MODES.find((m) => m.id === modeId) || DATE_MODES[0];

  const selectMode = (id) => {
    const found = DATE_MODES.find((m) => m.id === id) || DATE_MODES[0];
    setModeId(found.id);
    setInstance(found.build());
    setStatus("CREATED");
  };

  const reset = () => {
    setModeId("NOW");
    setInstance(new Date());
    setStatus("READY");
  };

  const isValid = instance instanceof Date && !Number.isNaN(instance.getTime());
  const isoStr = isValid ? instance.toISOString() : "Invalid Date";
  const msVal = isValid ? instance.getTime() : NaN;
  const monthIdx = isValid ? instance.getMonth() : -1;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {DATE_MODES.map((m) => (
            <button
              key={m.id}
              className={`fe-pill-btn ${modeId === m.id ? "active" : ""}`}
              onClick={() => selectMode(m.id)}
            >
              {m.title}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Elegí una forma de invocar <code>new Date(...)</code> para inspeccionar la instancia creada:
          </div>

          <div className="nd-modes-grid">
            {DATE_MODES.map((m) => (
              <button
                key={m.id}
                type="button"
                className={`nd-mode-card ${modeId === m.id ? "active" : ""} ${status === "CREATED" && modeId === m.id ? "created" : ""}`}
                onClick={() => selectMode(m.id)}
                style={{ textAlign: "left", cursor: "pointer" }}
              >
                <div className="nd-mode-top">
                  <span>{m.tag}</span>
                  <span>Date</span>
                </div>
                <div className="nd-mode-key">{m.title}</div>
                <div className="nd-mode-val">{m.code}</div>
              </button>
            ))}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`${currentMode.code}\nconsole.log(d.toISOString()); // "${isoStr}"`} />
          </div>

          <div className="nd-log-box">{currentMode.note}</div>
        </div>

        <div className={`pop-return ${isValid ? "has" : ""}`}>
          <div className="pop-return-label">📤 Instancia creada por new Date()</div>
          <div className="pop-return-value">{isoStr}</div>
          <div className="pop-return-type">
            <code>d instanceof Date === true</code> · Timestamp: <code>{String(msVal)}</code> ms · <code>getMonth()</code> local: <code>{monthIdx}</code> (0 = enero)
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => selectMode(modeId)}>
            <Play size={14} /> Evaluar {currentMode.title}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">instancia</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>Date</span>
          <span className="state-desc">Objeto Date de JavaScript.</span>
        </div>
        <div className="state-card">
          <span className="state-label">getMonth()</span>
          <span className="state-value">{monthIdx}</span>
          <span className="state-desc">Basado en 0 (0–11).</span>
        </div>
        <div className="state-card">
          <span className="state-label">válida</span>
          <motion.span
            key={String(isValid)}
            className={`state-value state-badge ${isValid ? "nd-ok" : "nd-wait"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {String(isValid)}
          </motion.span>
          <span className="state-desc">¿Fecha válida?</span>
        </div>
        <div className="state-card">
          <span className="state-label">sin new</span>
          <span className="state-value" style={{ fontSize: 10 }}>string</span>
          <span className="state-desc">Date() sin new devuelve string.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · elegir argumentos (0, 1 o múltiples)", line: "// 0 args: fecha/hora actual | 1 arg: ms o string | varios: año, mes(0-11), día..." },
  { tag: "paso 2 · invocar constructor con new", line: "const fecha = new Date(2026, 11, 31); // 31 de diciembre de 2026 (mes 11 = diciembre)" },
  { tag: "paso 3 · normalizar valores y desbordamientos", line: "// Si un componente excede su rango (ej. mes 12 o día 0), ajusta los vecinos" },
  { tag: "paso 4 · leer propiedades o formatear", line: "console.log(fecha.getFullYear(), fecha.getMonth(), fecha.toISOString());" },
];

function NewDateExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["nd1", "nd2", "nd3", "nd4"];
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
      id: "nd1", type: "ndFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTOS", title: "0, 1 o varios args", desc: "Actual, ms/cadena o componentes", color: "#38bdf8", state: stateOf("nd1") },
    },
    {
      id: "nd2", type: "ndFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CONSTRUCCIÓN", title: "new Date(...)", desc: "Crea un objeto Date (mes 0–11)", color: "#fbbf24", state: stateOf("nd2") },
    },
    {
      id: "nd3", type: "ndFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · NORMALIZACIÓN", title: "Ajuste de desborde", desc: "Propaga valores fuera de rango", color: "#c084fc", state: stateOf("nd3") },
    },
    {
      id: "nd4", type: "ndFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · CONSULTA", title: "Métodos get* / to*", desc: "Obtiene año, mes, ms o ISO", color: "#4ade80", state: stateOf("nd4") },
    },
  ];

  const edges = [
    ["nd1", "nd2", "pasa argumentos"],
    ["nd2", "nd3", "construye Date"],
    ["nd3", "nd4", "lista para leer"],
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
          <div className="exec-code-header">🖥️ Lógica de new Date()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el ciclo de new Date()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · new Date() crea una instancia de Date a partir del instante o argumentos"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CREACIÓN DE INSTANCIA DATE
   ══════════════════════════════════════════════ */
function NewDateDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Creando…" : "Simular new Date()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ENTRADA</span>
            <span className="mut-side-title">args / ahora</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>() | (ms) | (str) | (y,m,d...)</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">new Date()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🕒 INSTANCIA" : "⏳ CREANDO"}
            </span>
            <span className="mut-side-title">objeto</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">tipo</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "Date object" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular new Date() para ver la creación de la instancia."}
        {phase === "running" && "⚙️ Construyendo instancia de Date…"}
        {phase === "done" && "✅ Creada: new Date() devuelve un objeto Date que representa un instante en el tiempo."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const ahora = new Date();\nconsole.log(ahora instanceof Date);",
    question: "¿Qué crea `new Date()` cuando se llama sin argumentos?",
    hint: "Un objeto Date que representa la fecha y hora actuales.",
    options: [
      { text: "Un objeto Date que representa la fecha y hora actuales", correct: true, feedback: "✅ Sin argumentos, new Date() crea una instancia de Date con la fecha y hora actuales." },
      { text: "Una cadena de texto con la fecha en formato DD/MM/YYYY", correct: false, feedback: "❌ new Date() devuelve un objeto Date, no una cadena." },
      { text: "El número de segundos desde 1970", correct: false, feedback: "❌ Devuelve un objeto Date." },
      { text: "Una fecha fija del 1 de enero de 2000", correct: false, feedback: "❌ Representa la fecha y hora actuales." },
    ],
    explanation: "`new Date()` sin argumentos crea una instancia de `Date` correspondiente a la fecha y hora actuales.",
  },
  {
    code: "console.log(typeof Date());\nconsole.log(typeof new Date());",
    question: "⚠️ Caso trampa: ¿qué ocurre si llamás a `Date()` SIN la palabra clave `new`?",
    hint: "Invocar Date() como función sin new devuelve una cadena de texto, no un objeto Date.",
    options: [
      { text: "Devuelve una cadena de texto (string) con la fecha/hora actual, mientras que new Date() devuelve un objeto Date", correct: true, feedback: "✅ Date() sin new devuelve una cadena; con new devuelve un objeto Date." },
      { text: "Lanza un SyntaxError en todos los casos", correct: false, feedback: "❌ No lanza SyntaxError; devuelve un string." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Devuelve una cadena de texto." },
      { text: "Devuelve un objeto Date idéntico a new Date()", correct: false, feedback: "❌ Sin new devuelve un string, no un objeto Date." },
    ],
    explanation: "`Date()` sin `new` devuelve una cadena; `new Date()` devuelve una instancia de `Date`.",
  },
  {
    code: "const d = new Date(2026, 0, 15);\nconsole.log(d.getMonth());",
    question: "⚠️ Caso trampa: al pasar el mes como argumento numérico a `new Date(año, mes, día)`, ¿qué valor representa `0`?",
    hint: "Los meses en Date están indexados desde 0 (enero = 0).",
    options: [
      { text: "Enero (0 = enero, 1 = febrero, ..., 11 = diciembre)", correct: true, feedback: "✅ En Date, los meses van de 0 (enero) a 11 (diciembre)." },
      { text: "Diciembre del año anterior", correct: false, feedback: "❌ 0 es enero; 11 es diciembre." },
      { text: "Un error de mes inválido", correct: false, feedback: "❌ 0 es un mes válido (enero)." },
      { text: "El día cero del mes", correct: false, feedback: "❌ El segundo argumento es el mes (0–11); el tercero es el día del mes." },
    ],
    explanation: "En `new Date(año, mes, ...)`, el mes es base 0 (`0` = enero, `11` = diciembre).",
  },
  {
    code: "const d = new Date(2026, 0, 0);\nconsole.log(d.getFullYear(), d.getMonth(), d.getDate());",
    question: "⚠️ Caso trampa: ¿qué sucede cuando un componente numérico de `new Date(...)` está fuera de su rango normal, como día `0` en `new Date(2026, 0, 0)`?",
    hint: "Los valores fuera de rango desbordan o retroceden automáticamente al período anterior.",
    options: [
      { text: "Retrocede automáticamente al último día del mes anterior (31 de diciembre de 2025)", correct: true, feedback: "✅ Al pasar día 0 a enero de 2026, retrocede al último día de diciembre de 2025." },
      { text: "Lanza RangeError", correct: false, feedback: "❌ JavaScript ajusta automáticamente los valores fuera de rango en Date." },
      { text: "Devuelve Invalid Date", correct: false, feedback: "❌ Produce una fecha válida ajustada." },
      { text: "Ignora el argumento del día y usa 1", correct: false, feedback: "❌ Día 0 retrocede un día respecto al 1 de enero." },
    ],
    explanation: "Los argumentos numéricos fuera de rango en `new Date(...)` ajustan o desbordan automáticamente los valores de la fecha.",
  },
  {
    code: "const d = new Date(0);\nconsole.log(d.getUTCFullYear());",
    question: "¿Qué representa un único argumento numérico en `new Date(valor)`?",
    hint: "Milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC.",
    options: [
      { text: "Los milisegundos transcurridos desde el 1 de enero de 1970 a las 00:00:00 UTC", correct: true, feedback: "✅ Un argumento numérico representa milisegundos desde la época UTC (1 de enero de 1970, 00:00:00 UTC)." },
      { text: "El año literal", correct: false, feedback: "❌ new Date(2026) interpreta 2026 como 2026 milisegundos después de 1970, no como el año 2026." },
      { text: "La cantidad de días desde el inicio del año", correct: false, feedback: "❌ Representa milisegundos desde 1970-01-01T00:00:00Z." },
      { text: "Segundos en zona horaria local", correct: false, feedback: "❌ Son milisegundos desde el 1 de enero de 1970 00:00:00 UTC." },
    ],
    explanation: "Un argumento numérico en `new Date(ms)` indica milisegundos desde `1970-01-01T00:00:00.000Z`.",
  },
  {
    code: "const inv = new Date('texto-no-valido');\nconsole.log(Number.isNaN(inv.getTime()));",
    question: "¿Qué devuelve `inv.getTime()` cuando se crea una fecha inválida como `new Date('texto-no-valido')`?",
    hint: "NaN.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Una instancia de Date inválida tiene getTime() igual a NaN." },
      { text: "0", correct: false, feedback: "❌ 0 corresponde al 1 de enero de 1970 UTC." },
      { text: "-1", correct: false, feedback: "❌ getTime() devuelve NaN para fechas inválidas." },
      { text: "null", correct: false, feedback: "❌ Devuelve NaN." },
    ],
    explanation: "Para una fecha inválida (`Invalid Date`), `getTime()` devuelve `NaN`.",
  },
  {
    code: "const f = new Date(2026, 5, 10);\nconsole.log(f.getFullYear());",
    question: "¿Qué devuelve `f.getFullYear()` para una fecha creada con año `2026`?",
    hint: "El año de 4 dígitos (2026).",
    options: [
      { text: "2026", correct: true, feedback: "✅ getFullYear() devuelve el año de 4 dígitos (2026)." },
      { text: "26", correct: false, feedback: "❌ getFullYear() devuelve el año completo (2026)." },
      { text: "126", correct: false, feedback: "❌ Eso correspondería a una resta respecto a 1900." },
      { text: "El mes", correct: false, feedback: "❌ El mes se obtiene con getMonth()." },
    ],
    explanation: "`getFullYear()` devuelve el año completo de la fecha.",
  },
  {
    code: "const d = new Date('2026-07-20T15:30:00Z');\nconsole.log(typeof d.toISOString());",
    question: "¿Qué devuelve el método `d.toISOString()` en una instancia de `Date`?",
    hint: "Una cadena con la fecha/hora en formato ISO simplificado (UTC).",
    options: [
      { text: 'Un "string" con la representación ISO en UTC', correct: true, feedback: "✅ toISOString() devuelve una cadena en formato ISO (UTC)." },
      { text: 'Un "number" con los milisegundos', correct: false, feedback: "❌ Devuelve una cadena (string)." },
      { text: 'Un objeto Date nuevo', correct: false, feedback: "❌ Devuelve una cadena." },
      { text: 'Un booleano', correct: false, feedback: "❌ Devuelve una cadena." },
    ],
    explanation: "`toISOString()` devuelve una cadena en formato ISO 8601 simplificado en UTC.",
  },
  {
    code: "// ¿Qué método estático de Date devuelve el timestamp actual en milisegundos sin crear instancia?",
    question: "¿Qué método estático devuelve el número de milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC?",
    hint: "Date.now().",
    options: [
      { text: "Date.now()", correct: true, feedback: "✅ Date.now() devuelve el timestamp actual en milisegundos desde 1970-01-01T00:00:00 UTC." },
      { text: "Date.today()", correct: false, feedback: "❌ El método estático estándar es Date.now()." },
      { text: "Date.current()", correct: false, feedback: "❌ El método estático estándar es Date.now()." },
      { text: "new Date().now()", correct: false, feedback: "❌ now() es un método estático en Date, no en la instancia." },
    ],
    explanation: "`Date.now()` devuelve el timestamp actual en milisegundos desde la época UTC.",
  },
  {
    code: "// Comparar dos instancias de Date con ===:\nconst a = new Date(2026, 0, 1);\nconst b = new Date(2026, 0, 1);\nconsole.log(a === b);",
    question: "⚠️ Caso trampa: ¿qué evalúa `a === b` entre dos objetos `Date` distintos aunque representen el mismo instante?",
    hint: "Con === se comparan referencias de objeto, no el instante temporal; usá getTime() o valueOf().",
    options: [
      { text: "false (porque son dos instancias/objetos distintos en memoria; para comparar el instante se usa getTime())", correct: true, feedback: "✅ Dos instancias distintas de Date no son === entre sí; comparar getTime() compara los milisegundos." },
      { text: "true siempre que tengan el mismo día", correct: false, feedback: "❌ === compara identidad de objeto, no el valor temporal." },
      { text: "Un error de comparación", correct: false, feedback: "❌ Evalúa a false." },
      { text: "undefined", correct: false, feedback: "❌ === devuelve un booleano (false)." },
    ],
    explanation: "Para comparar cronológicamente dos instancias de `Date`, conviene usar `getTime()` (o comparadores relacionales como `<` / `>`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás new Date(): argumentos, mes base 0, desbordes, Date() sin new y comparación con getTime()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de mes base 0 o desborde que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las distintas formas de crear fechas en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: new Date() crea una instancia de Date; el mes en argumentos numéricos empieza en 0." };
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

function NewDateChallenge() {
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
  newDate: {
    emoji: "🕒",
    title: "new Date()",
    desc: "crea una instancia de Date a partir del instante actual, ms, cadena o componentes",
    color: "#38bdf8",
    code: "const d = new Date();\nconst especifica = new Date(2026, 11, 31);",
    role: "Centro de esta página: constructor que instancia un objeto Date representando un momento en el tiempo.",
    extremo: "FECHAS Y TIEMPO",
    accion: "INSTANCIA DATE",
    retorno: "Date",
    muta: "NO (crea nueva)",
    costo: "O(1)",
  },
  monthZero: {
    emoji: "🗓️",
    title: "Mes base 0 y desborde",
    desc: "enero es 0 y diciembre es 11; valores fuera de rango se ajustan automáticamente",
    color: "#fbbf24",
    code: "new Date(2026, 0, 1); // 1 de enero de 2026 (mes 0)\nnew Date(2026, 0, 0); // 31 de diciembre de 2025",
    role: "Evita errores típicos recordando que getMonth() y el parámetro de mes comienzan en 0.",
    extremo: "ARGUMENTOS",
    accion: "INDEXA MESES 0–11",
    retorno: "Fecha normalizada",
    muta: "NO",
    costo: "O(1)",
  },
  timestamp: {
    emoji: "⏱️",
    title: "Timestamp / getTime()",
    desc: "milisegundos desde el 1 de enero de 1970 00:00:00 UTC para cálculos y comparaciones",
    color: "#4ade80",
    code: "const ms = new Date().getTime();\nconst ahoraMs = Date.now();",
    role: "Facilita diferencias de tiempo y comparaciones numéricas precisas entre fechas.",
    extremo: "CÁLCULO TEMPORAL",
    accion: "EXPRESA EN MS",
    retorno: "number",
    muta: "NO",
    costo: "O(1)",
  },
  formatting: {
    emoji: "🧾",
    title: "Formato y lectura",
    desc: "toISOString(), toLocaleDateString(), getFullYear(), getDate(), etc.",
    color: "#c084fc",
    code: "const iso = new Date().toISOString();",
    role: "Permite extraer componentes o presentar la fecha en formatos legibles o estándar.",
    extremo: "SALIDA",
    accion: "FORMATEA / LEE",
    retorno: "string / number",
    muta: "NO",
    costo: "O(1)",
  },
};

function NewDateConceptMap() {
  const [selected, setSelected] = useState("newDate");

  const positions = {
    newDate: { x: 330, y: 170 },
    monthZero: { x: 40, y: 20 },
    timestamp: { x: 620, y: 20 },
    formatting: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ndConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-mz", target: "monthZero", sh: "l", th: "b", label: "mes base 0 + desborde", color: "#fbbf24", animated: true },
    { id: "e-ts", target: "timestamp", sh: "r", th: "b", label: "milisegundos UTC", color: "#4ade80" },
    { id: "e-fm", target: "formatting", sh: "b", th: "t", label: "lectura y formato", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "newDate",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "newDate" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:new-date") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:new-date", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre new Date() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NewDatePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🕒</div>
        <div>
          <span className="push-hero-badge">📄 Fechas</span>
          <h1 className="push-hero-title">new Date()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El constructor <code>new Date()</code> crea una instancia de <code>Date</code> en JavaScript que representa un único momento en el tiempo, con un sistema de tiempo basado en los milisegundos transcurridos desde el 1 de enero de 1970 a las 00:00:00 UTC.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la forma estándar de construir objetos de fecha y hora en JavaScript a partir del instante actual, un número de milisegundos, una cadena de texto o componentes individuales (año, mes, día, hora, minuto, segundo y milisegundo).
        </p>
        <CodeBlock code={'const ahora = new Date();\nconst fechaEspecifica = new Date(2026, 11, 31);\nconsole.log(ahora instanceof Date, fechaEspecifica.getFullYear());'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Registrar marcas de tiempo de creación, actualización o eventos en aplicaciones</li>
          <li>Construir fechas específicas a partir de componentes o cadenas ISO y leer sus partes</li>
          <li>Calcular intervalos o comparar momentos temporales mediante milisegundos (<code>getTime()</code>)</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Según los argumentos recibidos, <code>new Date(...)</code> opera de distintas maneras: sin argumentos crea una fecha/hora actual; con un número lo interpreta como milisegundos desde el 1 de enero de 1970 UTC; con una cadena analiza la fecha/hora; y con múltiples argumentos toma año, mes (basado en 0, de 0 a 11), día y unidades menores, ajustando automáticamente cualquier valor fuera de rango.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Argumentos</h4>
            <p><code>()</code> | <code>(valor)</code> | <code>(año, mes, ...)</code></p>
            <p className="param-note">
              Sin argumentos (actual), un valor (ms o cadena) o componentes numéricos donde el mes comienza en <code>0</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Date</code></p>
            <p className="param-note">
              Devuelve un objeto instancia de <code>Date</code> (o <code>Invalid Date</code> si los datos no son válidos; sin <code>new</code>, <code>Date()</code> devuelve un <code>string</code>).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá distintas formas de invocar <code>new Date(...)</code> y observá el resultado ISO, el timestamp y el índice del mes (base 0).
        </p>
        <NewDateSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NewDateExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de creación de instancia Date</h3>
        <NewDateDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Fecha actual y fecha por componentes (recordando mes base 0)</h4>
            <CodeBlock code={'const hoy = new Date();\nconst cierreAnio = new Date(2026, 11, 31); // diciembre es 11\nconsole.log(cierreAnio.toISOString());'} />
          </div>
          <div className="example-item">
            <h4>2. Crear desde milisegundos o cadena ISO</h4>
            <CodeBlock code={'const desdeMs = new Date(1700000000000);\nconst desdeIso = new Date("2026-07-20T12:00:00Z");\nconsole.log(desdeMs.getTime(), desdeIso.getUTCFullYear());'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: mes indexado en 0 y llamar Date() sin new</h4>
            <CodeBlock code={'// Mes 0 = enero, mes 11 = diciembre:\nconst enero = new Date(2026, 0, 1);\n\n// Sin "new", Date() devuelve una cadena, no un objeto Date:\nconst textoFecha = Date();'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que los meses en Date empiezan en 0</strong>
              Enero es <code>0</code> y diciembre es <code>11</code> tanto al construir por componentes como al leer <code>getMonth()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Comparar dos instancias de Date con ===</strong>
              <code>new Date(...) === new Date(...)</code> evalúa <code>false</code> porque compara referencias de objeto; usá <code>getTime()</code> para comparar instantes.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Omitir new y esperar un objeto Date</strong>
              Invocar <code>Date()</code> sin <code>new</code> devuelve un <code>string</code>, no una instancia de <code>Date</code>.
            </div>
          </div>
        </div>

        <NewDateChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Registros y auditoría:</strong> guardar la fecha y hora de creación o modificación de registros.</li>
          <li><Briefcase size={14} /> <strong>Vencimientos y plazos:</strong> calcular diferencias o vencimientos convirtiendo fechas a milisegundos con <code>getTime()</code>.</li>
          <li><Briefcase size={14} /> <strong>Calendarios y filtros por fecha:</strong> construir límites de inicio y fin de día o mes para consultas y reportes.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NewDateConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>new Date()</code> es como <strong>anotar un instante exacto en una bitácora del tiempo</strong>: podés marcar «ahora mismo», indicar cuántos milisegundos pasaron desde el origen o dar año, mes (contando desde 0) y día para fijar ese momento.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date/Date" target="_blank" rel="noreferrer">
              Date() constructor
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Date" target="_blank" rel="noreferrer">
              Date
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
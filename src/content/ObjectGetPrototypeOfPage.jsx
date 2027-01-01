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
import "./ObjectGetPrototypeOfPage.css";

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
function GetProtoFlowNode({ data }) {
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

function GetProtoConceptNode({ data }) {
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

const nodeTypes = { ogpoFlow: GetProtoFlowNode, ogpoConcept: GetProtoConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_GET_PROTO_CASES = [
  {
    id: "PLAIN_OBJECT_PROTO",
    tag: "OBJETO LITERAL",
    title: "Prototipo Object.prototype",
    code: "const obj = { a: 1 };\nObject.getPrototypeOf(obj) === Object.prototype; // true",
    run: () => {
      const obj = { a: 1 };
      const proto = Object.getPrototypeOf(obj);
      return {
        trap: false,
        value: `=== Object.prototype: ${String(proto === Object.prototype)}`,
        detail: "Hereda de Object.prototype",
      };
    },
    note: "Un objeto creado con notación literal {} tiene como prototipo Object.prototype.",
  },
  {
    id: "NULL_PROTO_TRAP",
    tag: "TRAMPA NULL PROTOTIPO",
    title: "Object.create(null) devuelve null",
    code: "const dict = Object.create(null);\nObject.getPrototypeOf(dict); // null",
    run: () => {
      const dict = Object.create(null);
      const proto = Object.getPrototypeOf(dict);
      return {
        trap: true,
        value: String(proto),
        detail: "Sin prototipo (null)",
      };
    },
    note: "Caso trampa: un objeto creado con Object.create(null) no tiene prototipo; Object.getPrototypeOf() devuelve null.",
  },
  {
    id: "CUSTOM_PROTO_CHAIN",
    tag: "PROTOTIPO PERSONALIZADO",
    title: "Objeto creado con Object.create(base)",
    code: "const base = { saludo: 'hola' };\nconst hijo = Object.create(base);\nObject.getPrototypeOf(hijo) === base; // true",
    run: () => {
      const base = { saludo: "hola" };
      const hijo = Object.create(base);
      const proto = Object.getPrototypeOf(hijo);
      return {
        trap: false,
        value: `=== base: ${String(proto === base)} | saludo: '${proto.saludo}'`,
        detail: "Prototipo directo: base",
      };
    },
    note: "Object.getPrototypeOf(hijo) devuelve el prototipo inmediato de hijo (base), sin mutar hijo ni base.",
  },
  {
    id: "NULL_ARGUMENT_TRAP",
    tag: "ARGUMENTO NULL -> TYPEERROR",
    title: "Pasar null o undefined lanza TypeError",
    code: "Object.getPrototypeOf(null);\n// TypeError: Cannot convert undefined or null to object",
    run: () => {
      let errName = "Sin error";
      try {
        Object.getPrototypeOf(null);
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} al recibir null`,
        detail: "null / undefined lanza TypeError",
      };
    },
    note: "Caso trampa: pasar null o undefined a Object.getPrototypeOf() lanza TypeError.",
  },
];

function ObjectGetPrototypeOfSimulator() {
  const [selectedId, setSelectedId] = useState("PLAIN_OBJECT_PROTO");
  const [simResult, setSimResult] = useState(() => OBJECT_GET_PROTO_CASES[0].run());

  const current = OBJECT_GET_PROTO_CASES.find((c) => c.id === selectedId) || OBJECT_GET_PROTO_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_GET_PROTO_CASES.find((c) => c.id === id) || OBJECT_GET_PROTO_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("PLAIN_OBJECT_PROTO");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_GET_PROTO_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.getPrototypeOf(obj)</code>:
          </div>

          <div className="ogpo-cases-grid">
            {OBJECT_GET_PROTO_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ogpo-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "proto"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ogpo-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "PROTOTIPO"}</span>
                  </div>
                  <div className="ogpo-case-key">{c.title}</div>
                  <div className="ogpo-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ogpo-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.getPrototypeOf()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve el prototipo de <code>obj</code> (o <code>null</code>) sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.getPrototypeOf()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Object|null</span>
          <span className="state-desc">Prototipo de obj.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(obj)</span>
          <span className="state-desc">1 parámetro.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ogpo-trap" : "ogpo-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Resuelto"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo lectura.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto objetivo", line: "const user = { nombre: 'Josue' };" },
  { tag: "paso 2 · validar argumento", line: "// Si es null o undefined lanza TypeError; en ES2015+ envuelve primitivos" },
  { tag: "paso 3 · leer prototipo [[Prototype]]", line: "// Consulta el prototipo directo del objeto (no lo modifica)" },
  { tag: "paso 4 · devolver prototipo o null", line: "const proto = Object.getPrototypeOf(user); // Object.prototype" },
];

function ObjectGetPrototypeOfExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gp1", "gp2", "gp3", "gp4"];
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
      id: "gp1", type: "ogpoFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTO", title: "(obj)", desc: "Recibe el objeto cuyo prototipo se desea consultar", color: "#38bdf8", state: stateOf("gp1") },
    },
    {
      id: "gp2", type: "ogpoFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDACIÓN", title: "Verifica obj", desc: "null/undefined lanza TypeError; primitivos se convierten a objeto", color: "#fbbf24", state: stateOf("gp2") },
    },
    {
      id: "gp3", type: "ogpoFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LECTURA", title: "Consulta prototipo", desc: "Lee el prototipo directo sin mutar obj", color: "#4ade80", state: stateOf("gp3") },
    },
    {
      id: "gp4", type: "ogpoFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Prototipo | null", desc: "Devuelve el prototipo o null si no tiene", color: "#c084fc", state: stateOf("gp4") },
    },
  ];

  const edges = [
    ["gp1", "gp2", "valida"],
    ["gp2", "gp3", "lee [[Prototype]]"],
    ["gp3", "gp4", "retorna prototipo"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.getPrototypeOf()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.getPrototypeOf()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.getPrototypeOf() devuelve el prototipo sin mutar obj"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectGetPrototypeOfDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular Object.getPrototypeOf()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (sin mutar)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Objeto intacto · prototipo leído" : "Objeto a consultar"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">getPrototypeOf()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧬 PROTOTIPO" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "Prototipo | null" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.getPrototypeOf() para ver que devuelve el prototipo de obj (o null) sin mutarlo."}
        {phase === "running" && "⚙️ Consultando prototipo…"}
        {phase === "done" && "✅ Listo: se devolvió el prototipo (o null) y obj no fue mutado."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const sinProto = Object.create(null);\nconsole.log(Object.getPrototypeOf(sinProto));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.getPrototypeOf(Object.create(null))`?",
    hint: "Un objeto creado con Object.create(null) no tiene prototipo, por lo que su prototipo es null.",
    options: [
      { text: "null", correct: true, feedback: "✅ Object.create(null) crea un objeto sin prototipo; Object.getPrototypeOf() devuelve null." },
      { text: "Object.prototype", correct: false, feedback: "❌ Caso trampa: Object.create(null) no hereda de Object.prototype, devuelve null." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve null, no undefined." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve null." },
    ],
    explanation: "`Object.create(null)` produce un objeto sin prototipo (`null`).",
  },
  {
    code: "const arr = [1, 2, 3];\nconsole.log(Object.getPrototypeOf(arr) === Array.prototype);",
    question: "¿Qué imprime `console.log(Object.getPrototypeOf(arr) === Array.prototype)`?",
    hint: "Los arreglos literales tienen Array.prototype como su prototipo directo.",
    options: [
      { text: "true", correct: true, feedback: "✅ El prototipo directo de un arreglo [1, 2, 3] es Array.prototype." },
      { text: "false", correct: false, feedback: "❌ Un arreglo tiene a Array.prototype como prototipo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve Array.prototype, lo que hace que === Array.prototype sea true." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve true." },
    ],
    explanation: "El prototipo de un arreglo creado con `[]` es `Array.prototype`.",
  },
  {
    code: "const padre = { rol: 'base' };\nconst hijo = Object.create(padre);\nconst nieto = Object.create(hijo);\nconsole.log(Object.getPrototypeOf(nieto) === padre);",
    question: "⚠️ Caso trampa: `nieto` hereda de `hijo`, y `hijo` hereda de `padre`. ¿Qué imprime `Object.getPrototypeOf(nieto) === padre`?",
    hint: "Object.getPrototypeOf(obj) devuelve el prototipo inmediato de obj, no un ancestro más lejano.",
    options: [
      { text: "false (el prototipo inmediato de nieto es hijo)", correct: true, feedback: "✅ Object.getPrototypeOf(nieto) devuelve hijo, no padre." },
      { text: "true", correct: false, feedback: "❌ Caso trampa: nieto tiene como prototipo directo a hijo; padre está un nivel más arriba." },
      { text: "null", correct: false, feedback: "❌ El prototipo de nieto es hijo." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve false." },
    ],
    explanation: "`Object.getPrototypeOf()` retorna el prototipo directo del objeto pasado.",
  },
  {
    code: "// ¿Qué ocurre al llamar a Object.getPrototypeOf(null)?",
    question: "¿Qué sucede si se pasa `null` a `Object.getPrototypeOf(null)`?",
    hint: "null y undefined no se pueden convertir a objeto y lanzan TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Pasar null o undefined a Object.getPrototypeOf() lanza TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ No devuelve null; lanza TypeError." },
      { text: "Devuelve Object.prototype", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.getPrototypeOf(null)` lanza `TypeError`.",
  },
  {
    code: "// ¿Cuántos argumentos recibe Object.getPrototypeOf()?",
    question: "¿Cuál es la firma de `Object.getPrototypeOf()`?",
    hint: "Recibe un único argumento: el objeto del cual se quiere obtener el prototipo.",
    options: [
      { text: "Object.getPrototypeOf(obj) — un argumento", correct: true, feedback: "✅ Object.getPrototypeOf(obj) recibe un argumento: el objeto objetivo." },
      { text: "Object.getPrototypeOf(obj, proto) — dos argumentos", correct: false, feedback: "❌ Establecer el prototipo corresponde a Object.setPrototypeOf(obj, proto)." },
      { text: "Object.getPrototypeOf(obj, prop) — dos argumentos", correct: false, feedback: "❌ Ese es el patrón de inspección de propiedades, no de prototipos." },
      { text: "Sin argumentos", correct: false, feedback: "❌ Requiere el argumento obj." },
    ],
    explanation: "`Object.getPrototypeOf(obj)` toma un argumento (`obj`).",
  },
  {
    code: "console.log(Object.getPrototypeOf('hola') === String.prototype);",
    question: "En ES2015+, si se pasa un primitivo como `'hola'` a `Object.getPrototypeOf()`, ¿qué ocurre?",
    hint: "Los valores primitivos se convierten a su objeto envolvente correspondiente.",
    options: [
      { text: "true (convierte 'hola' a objeto envolvente con prototipo String.prototype)", correct: true, feedback: "✅ En ES2015+, un primitivo string se convierte a objeto envolvente y su prototipo es String.prototype." },
      { text: "false", correct: false, feedback: "❌ Su prototipo es String.prototype, por lo que === String.prototype es true." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Solo null y undefined lanzan TypeError; los primitivos se convierten a objeto." },
      { text: "Devuelve null", correct: false, feedback: "❌ Devuelve String.prototype." },
    ],
    explanation: "En ES2015+, los valores primitivos se envuelven en su objeto correspondiente al pasarse a `Object.getPrototypeOf()`.",
  },
  {
    code: "const obj = { x: 1 };\nObject.getPrototypeOf(obj);\nconsole.log(obj);",
    question: "¿`Object.getPrototypeOf()` muta el objeto pasado como argumento?",
    hint: "Es un método de consulta, no modifica el objeto.",
    options: [
      { text: "No, no muta obj", correct: true, feedback: "✅ Object.getPrototypeOf() solo consulta y devuelve el prototipo sin mutar obj." },
      { text: "Sí, elimina el prototipo de obj", correct: false, feedback: "❌ No modifica ni elimina el prototipo." },
      { text: "Sí, agrega propiedades a obj", correct: false, feedback: "❌ No agrega propiedades." },
      { text: "Solo si obj está congelado", correct: false, feedback: "❌ Nunca muta obj." },
    ],
    explanation: "`Object.getPrototypeOf()` no muta el objeto.",
  },
  {
    code: "console.log(Object.getPrototypeOf(Object.prototype));",
    question: "¿Qué devuelve `Object.getPrototypeOf(Object.prototype)`?",
    hint: "Object.prototype está en la base de la cadena de prototipos estándar y su prototipo es null.",
    options: [
      { text: "null", correct: true, feedback: "✅ El prototipo de Object.prototype es null (fin de la cadena de prototipos)." },
      { text: "Object", correct: false, feedback: "❌ Object es una función constructora; el prototipo de Object.prototype es null." },
      { text: "undefined", correct: false, feedback: "❌ Es null." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Object.prototype es un objeto válido y su prototipo es null." },
    ],
    explanation: "`Object.prototype` tiene prototipo `null`.",
  },
  {
    code: "// ¿Qué método permite cambiar el prototipo de un objeto existente?",
    question: "¿Qué método estático de `Object` establece el prototipo de un objeto?",
    hint: "Object.setPrototypeOf().",
    options: [
      { text: "Object.setPrototypeOf()", correct: true, feedback: "✅ Object.setPrototypeOf(obj, prototype) establece el prototipo de obj." },
      { text: "Object.getOwnPropertyDescriptor()", correct: false, feedback: "❌ Obtiene el descriptor de una propiedad propia." },
      { text: "Object.freeze()", correct: false, feedback: "❌ Congela superficialmente un objeto." },
      { text: "Object.assign()", correct: false, feedback: "❌ Copia propiedades enumerables propias." },
    ],
    explanation: "`Object.setPrototypeOf()` cambia el prototipo de un objeto.",
  },
  {
    code: "class Persona {}\nconst p = new Persona();\nconsole.log(Object.getPrototypeOf(p) === Persona.prototype);",
    question: "Si `p = new Persona()`, ¿qué imprime `console.log(Object.getPrototypeOf(p) === Persona.prototype)`?",
    hint: "Las instancias creadas con new tienen el .prototype del constructor como prototipo.",
    options: [
      { text: "true", correct: true, feedback: "✅ Una instancia creada con new Persona() tiene como prototipo a Persona.prototype." },
      { text: "false", correct: false, feedback: "❌ El prototipo de p es Persona.prototype." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve Persona.prototype." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve true." },
    ],
    explanation: "`new Persona()` asigna `Persona.prototype` como prototipo de la instancia.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.getPrototypeOf(): cadenas de prototipos, Object.create(null), null/undefined y sin mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de Object.create(null) o prototipos directos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.getPrototypeOf(obj) devuelve el prototipo directo de obj (o null) sin mutarlo." };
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

function ObjectGetPrototypeOfChallenge() {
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
  getPrototypeOf: {
    emoji: "🧬",
    title: "Object.getPrototypeOf()",
    desc: "devuelve el prototipo del objeto especificado (o null si no tiene prototipo), sin mutarlo",
    color: "#38bdf8",
    code: "Object.getPrototypeOf(obj);",
    role: "Centro de esta página: consulta el prototipo directo de un objeto.",
    extremo: "CONSULTA DE PROTOTIPO",
    accion: "LEE PROTOTIPO",
    retorno: "Object | null",
    muta: "NO",
    costo: "O(1)",
  },
  objectCreateComp: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto usando el prototipo especificado (o null)",
    color: "#4ade80",
    code: "const child = Object.create(parent);",
    role: "Define el prototipo al crear un objeto; Object.getPrototypeOf(child) devuelve parent.",
    extremo: "CREACIÓN CON PROTOTIPO",
    accion: "ASIGNA PROTOTIPO",
    retorno: "Nuevo Object",
    muta: "NO (crea uno nuevo)",
    costo: "O(1)",
  },
  hasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "comprueba si una propiedad es propia del objeto o si viene heredada desde su prototipo",
    color: "#fbbf24",
    code: "Object.hasOwn(obj, 'prop');",
    role: "Complementa el análisis de prototipos al distinguir propiedades propias de heredadas.",
    extremo: "PROPIEDAD PROPIA",
    accion: "DISTINGUE HERENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  isPrototypeOfComp: {
    emoji: "🔗",
    title: "Object.prototype.isPrototypeOf()",
    desc: "comprueba si un objeto aparece en la cadena de prototipos de otro objeto",
    color: "#c084fc",
    code: "proto.isPrototypeOf(obj);",
    role: "Verifica pertenencia en la cadena de prototipos; getPrototypeOf() devuelve el prototipo inmediato.",
    extremo: "CADENA DE PROTOTIPOS",
    accion: "VERIFICA CADENA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(cadena)",
  },
};

function ObjectGetPrototypeOfConceptMap() {
  const [selected, setSelected] = useState("getPrototypeOf");

  const positions = {
    getPrototypeOf: { x: 330, y: 170 },
    objectCreateComp: { x: 40, y: 20 },
    hasOwnComp: { x: 620, y: 20 },
    isPrototypeOfComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ogpoConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-oc", target: "objectCreateComp", sh: "l", th: "b", label: "crea con prototipo", color: "#4ade80", animated: true },
    { id: "e-ho", target: "hasOwnComp", sh: "r", th: "b", label: "propia vs heredada", color: "#fbbf24" },
    { id: "e-ipo", target: "isPrototypeOfComp", sh: "b", th: "t", label: "cadena de prototipos", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getPrototypeOf",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getPrototypeOf" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-get-prototype-of") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-get-prototype-of", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.getPrototypeOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectGetPrototypeOfPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧬</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.getPrototypeOf()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.getPrototypeOf()</code> devuelve el prototipo del objeto especificado (es decir, el valor de la propiedad interna <code>[[Prototype]]</code>).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que permite leer el prototipo directo de un objeto (o <code>null</code> si no tiene prototipo), sin mutar el objeto.
        </p>
        <CodeBlock code={"const proto = { tipo: 'base' };\nconst obj = Object.create(proto);\nconsole.log(Object.getPrototypeOf(obj) === proto); // true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Inspeccionar el prototipo directo de un objeto o instancia</li>
          <li>Detectar si un objeto no tiene prototipo (<code>Object.getPrototypeOf(obj) === null</code>)</li>
          <li>Depurar herencia prototípica y cadenas de prototipos sin mutar objetos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>(obj)</code> y devuelve su prototipo directo o <code>null</code>. No muta <code>obj</code>. Si se pasa <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>; en ES2015+, si se pasa un valor primitivo, se convierte a su objeto envolvente correspondiente.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              El objeto cuyo prototipo se va a devolver. Si es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object | null</code></p>
            <p className="param-note">
              El prototipo del objeto dado, o <code>null</code> si el objeto no tiene propiedades heredadas.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá el prototipo de un objeto literal, la trampa de <code>Object.create(null)</code> devolviendo <code>null</code>, un prototipo personalizado y el error <code>TypeError</code> al pasar <code>null</code>.
        </p>
        <ObjectGetPrototypeOfSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectGetPrototypeOfExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectGetPrototypeOfDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Prototipo de un objeto literal</h4>
            <CodeBlock code={"const item = { id: 1 };\nconsole.log(Object.getPrototypeOf(item) === Object.prototype); // true"} />
          </div>
          <div className="example-item">
            <h4>2. Objeto sin prototipo con Object.create(null)</h4>
            <CodeBlock code={"const mapa = Object.create(null);\nconsole.log(Object.getPrototypeOf(mapa)); // null"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: pasar null lanza TypeError</h4>
            <CodeBlock code={"try {\n  Object.getPrototypeOf(null);\n} catch (err) {\n  console.log(err.name); // 'TypeError'\n}"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que todo objeto tiene Object.prototype como prototipo</strong>
              Objetos creados con <code>Object.create(null)</code> tienen prototipo <code>null</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar null o undefined sin controlar TypeError</strong>
              Invocar <code>Object.getPrototypeOf(null)</code> o <code>Object.getPrototypeOf(undefined)</code> lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el prototipo directo con ancestros más lejanos</strong>
              Devuelve únicamente el prototipo inmediato del objeto pasado, no toda la cadena.
            </div>
          </div>
        </div>

        <ObjectGetPrototypeOfChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Inspección de herencia:</strong> comprobar desde qué objeto o constructor hereda directamente una instancia.</li>
          <li><Briefcase size={14} /> <strong>Detección de objetos sin prototipo:</strong> identificar objetos creados con <code>Object.create(null)</code> antes de usar métodos de <code>Object.prototype</code>.</li>
          <li><Briefcase size={14} /> <strong>Diagnóstico y depuración:</strong> revisar relaciones prototípicas de forma segura y sin mutar estructuras.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectGetPrototypeOfConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.getPrototypeOf(obj)</code> es como <strong>mirar de qué plantilla o molde inmediato proviene una pieza</strong>: te dice qué molde base está justo encima de ese objeto (o si fue fabricado sin molde alguno, devolviendo <code>null</code>), sin alterar la pieza.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getPrototypeOf" target="_blank" rel="noreferrer">
              Object.getPrototypeOf()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.getprototypeof)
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
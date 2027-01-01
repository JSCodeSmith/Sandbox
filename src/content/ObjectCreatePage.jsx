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
import "./ObjectCreatePage.css";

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
function CreateFlowNode({ data }) {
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

function CreateConceptNode({ data }) {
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

const nodeTypes = { ocFlow: CreateFlowNode, ocConcept: CreateConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_CREATE_CASES = [
  {
    id: "WITH_PROTO",
    tag: "CON PROTOTIPO",
    title: "Object.create(base)",
    code: "const base = { rol: ' lector' };\nconst user = Object.create(base);\n// Object.getPrototypeOf(user) === base -> true\n// user.rol -> ' lector' (heredado de base)",
    run: () => {
      const base = { rol: "lector" };
      const user = Object.create(base);
      return {
        trap: false,
        value: `rol: "${user.rol}"`,
        detail: "proto === base: " + String(Object.getPrototypeOf(user) === base),
      };
    },
    note: "Crea un objeto nuevo cuyo prototipo es base, sin mutar base.",
  },
  {
    id: "NULL_PROTO",
    tag: "PROTOTIPO NULL",
    title: "Object.create(null)",
    code: "const dict = Object.create(null);\ndict.clave = 'valor';\n// Object.getPrototypeOf(dict) -> null",
    run: () => {
      const dict = Object.create(null);
      dict.clave = "valor";
      return {
        trap: false,
        value: "proto: null",
        detail: "Sin Object.prototype",
      };
    },
    note: "Caso clave: pasar null crea un objeto sin cadena de prototipos heredada de Object.prototype.",
  },
  {
    id: "WITH_DESCRIPTORS",
    tag: "CON DESCRIPTORES",
    title: "Object.create(null, { id: { value: 1 } })",
    code: "const item = Object.create(null, {\n  id: { value: 1 },\n});\n// Si no se indica enumerable: true, por defecto es false",
    run: () => {
      const item = Object.create(null, { id: { value: 1 } });
      return {
        trap: false,
        value: `id: ${item.id} (enumerable: false)`,
        detail: "Descriptores por defecto en false",
      };
    },
    note: "Caso trampa: en descriptores de propiedad pasados a Object.create(), writable, enumerable y configurable son false por defecto si no se especifican.",
  },
  {
    id: "INVALID_PROTO_TRAP",
    tag: "PROTO INVÁLIDO",
    title: "Object.create(123) / Object.create(undefined)",
    code: "// Si proto no es un objeto ni null, lanza TypeError\nObject.create(123); // TypeError",
    run: () => ({
      trap: true,
      value: "TypeError (proto inválido)",
      detail: "proto debe ser objeto o null",
    }),
    note: "Caso trampa: proto solo puede ser un objeto o null; pasar un primitivo o undefined lanza TypeError.",
  },
];

function ObjectCreateSimulator() {
  const [selectedId, setSelectedId] = useState("WITH_PROTO");
  const [simResult, setSimResult] = useState(() => OBJECT_CREATE_CASES[0].run());

  const current = OBJECT_CREATE_CASES.find((c) => c.id === selectedId) || OBJECT_CREATE_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_CREATE_CASES.find((c) => c.id === id) || OBJECT_CREATE_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("WITH_PROTO");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_CREATE_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.create(proto, propertiesObject?)</code>:
          </div>

          <div className="oc-cases-grid">
            {OBJECT_CREATE_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oc-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "created"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oc-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "NUEVO OBJ"}</span>
                  </div>
                  <div className="oc-case-key">{c.title}</div>
                  <div className="oc-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oc-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de Object.create(proto, propertiesObject?)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>objeto</code> recién creado con el prototipo indicado (o <code>null</code>), sin mutar <code>proto</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Simular Object.create()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>nuevo objeto</span>
          <span className="state-desc">Prototipo fijado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(proto, desc?)</span>
          <span className="state-desc">proto obligatorio.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "oc-trap" : "oc-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Creado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta proto</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Crea uno nuevo.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar prototipo (proto)", line: "const proto = { saludar() { return 'hola'; } }; // debe ser objeto o null" },
  { tag: "paso 2 · asignar prototipo al nuevo objeto", line: "const obj = Object.create(proto);" },
  { tag: "paso 3 · aplicar descriptores opcionales", line: "// Si se pasa propertiesObject, define propiedades propias según sus descriptores" },
  { tag: "paso 4 · devolver el objeto recién creado", line: "// obj hereda de proto sin haber mutado proto" },
];

function ObjectCreateExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["oc1", "oc2", "oc3", "oc4"];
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
      id: "oc1", type: "ocFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PROTOTIPO OBJETIVO", title: "proto (o null)", desc: "Define el prototipo; si no es objeto ni null lanza TypeError", color: "#38bdf8", state: stateOf("oc1") },
    },
    {
      id: "oc2", type: "ocFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · NUEVO OBJETO", title: "Instancia con proto", desc: "Establece [[Prototype]] sin mutar proto", color: "#fbbf24", state: stateOf("oc2") },
    },
    {
      id: "oc3", type: "ocFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DESCRIPTORES OPCIONALES", title: "propertiesObject?", desc: "Define propiedades propias si se proporciona", color: "#4ade80", state: stateOf("oc3") },
    },
    {
      id: "oc4", type: "ocFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Devuelve nuevo objeto", desc: "Listo para usar con su cadena de prototipos", color: "#c084fc", state: stateOf("oc4") },
    },
  ];

  const edges = [
    ["oc1", "oc2", "enlaza prototipo"],
    ["oc2", "oc3", "aplica descriptores"],
    ["oc3", "oc4", "retorna nuevo objeto"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.create()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo crea objetos Object.create()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.create() devuelve un nuevo objeto sin mutar el prototipo"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CREACIÓN SIN MUTAR PROTOTIPO
   ══════════════════════════════════════════════ */
function ObjectCreateDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Creando…" : "Simular Object.create(proto)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧱 PROTOTIPO</span>
            <span className="mut-side-title">proto (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Prototipo sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.create()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🏗️ NUEVO OBJETO" : "⏳ CREANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "objeto con proto" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.create(proto) para ver que crea un objeto nuevo sin mutar proto."}
        {phase === "running" && "⚙️ Construyendo objeto con el prototipo indicado…"}
        {phase === "done" && "✅ Listo: se creó un objeto nuevo con el prototipo especificado sin mutar proto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "Object.create(undefined);",
    question: "⚠️ Caso trampa: ¿qué ocurre si llamás a `Object.create(undefined)` o `Object.create(42)`?",
    hint: "El primer argumento (proto) debe ser un objeto o null; cualquier otro valor lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ proto debe ser un objeto o null; pasar undefined, un número u otro primitivo lanza TypeError." },
      { text: "Crea un objeto con Object.prototype", correct: false, feedback: "❌ A diferencia de new Object(), Object.create() exige que proto sea un objeto o null y lanza TypeError en caso contrario." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.create(proto)` lanza `TypeError` si `proto` no es un objeto ni `null`.",
  },
  {
    code: "const p = { tipo: 'base' };\nconst hijo = Object.create(p);\nconsole.log(Object.getPrototypeOf(hijo) === p, hijo.tipo);",
    question: "¿Qué imprime `console.log` en este código?",
    hint: "El prototipo de hijo es p, y hijo accede a tipo ('base') mediante su cadena de prototipos.",
    options: [
      { text: "true base", correct: true, feedback: "✅ Object.getPrototypeOf(hijo) === p es true y hijo.tipo hereda 'base' desde p." },
      { text: "false base", correct: false, feedback: "❌ hijo fue creado con prototipo p, por lo que Object.getPrototypeOf(hijo) === p es true." },
      { text: "true undefined", correct: false, feedback: "❌ hijo hereda tipo: 'base' desde p." },
      { text: "false undefined", correct: false, feedback: "❌ Ambos valores son true y 'base'." },
    ],
    explanation: "`Object.create(p)` establece `p` como prototipo del nuevo objeto y permite heredar sus propiedades.",
  },
  {
    code: "const sinProto = Object.create(null);\nconsole.log(Object.getPrototypeOf(sinProto));",
    question: "¿Qué devuelve `Object.getPrototypeOf(sinProto)` cuando `sinProto` se creó con `Object.create(null)`?",
    hint: "null.",
    options: [
      { text: "null", correct: true, feedback: "✅ Object.create(null) crea un objeto cuyo prototipo es null." },
      { text: "Object.prototype", correct: false, feedback: "❌ Al pasar null, no hereda de Object.prototype; su prototipo es null." },
      { text: "undefined", correct: false, feedback: "❌ Su prototipo es null." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ null es un prototipo válido en Object.create(null)." },
    ],
    explanation: "`Object.create(null)` crea un objeto sin prototipo (`null`).",
  },
  {
    code: "const o = Object.create(null, {\n  codigo: { value: 7 },\n});\nconsole.log(Object.keys(o), o.codigo);",
    question: "⚠️ Caso trampa: ¿qué imprime `console.log(Object.keys(o), o.codigo)` cuando no se especifica `enumerable: true` en el descriptor?",
    hint: "En descriptores pasados a Object.create(), enumerable por defecto es false, por lo que Object.keys(o) es [].",
    options: [
      { text: "[] 7", correct: true, feedback: "✅ Al no indicar enumerable: true, la propiedad queda no enumerable (Object.keys(o) es []), pero o.codigo vale 7." },
      { text: '["codigo"] 7', correct: false, feedback: "❌ En descriptores de propiedad, enumerable es false por defecto si no se especifica." },
      { text: "[] undefined", correct: false, feedback: "❌ o.codigo sí tiene el valor 7." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ { value: 7 } es un descriptor de datos válido." },
    ],
    explanation: "En `Object.create(proto, propertiesObject)`, los atributos de descriptor omitidos (`writable`, `enumerable`, `configurable`) valen `false` por defecto.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.create(proto) el objeto pasado como proto?",
    question: "¿`Object.create(proto)` modifica el objeto `proto`?",
    hint: "No, no muta proto; crea y devuelve un nuevo objeto.",
    options: [
      { text: "No, no muta proto y devuelve un nuevo objeto", correct: true, feedback: "✅ Object.create() crea un nuevo objeto sin mutar proto." },
      { text: "Sí, le agrega propiedades del nuevo objeto", correct: false, feedback: "❌ No muta proto." },
      { text: "Sí, cambia el prototipo de proto", correct: false, feedback: "❌ No altera proto." },
      { text: "Devuelve proto mismo", correct: false, feedback: "❌ Devuelve un objeto recién creado." },
    ],
    explanation: "`Object.create()` no muta `proto`; construye y devuelve un objeto nuevo.",
  },
  {
    code: "// ¿Qué devuelve Object.create()?",
    question: "¿Cuál es el valor de retorno de `Object.create()`?",
    hint: "Un nuevo objeto con el prototipo especificado.",
    options: [
      { text: "Un nuevo objeto con el prototipo especificado", correct: true, feedback: "✅ Object.create() devuelve un objeto recién creado." },
      { text: "El objeto proto", correct: false, feedback: "❌ Devuelve un objeto nuevo que tiene a proto como prototipo." },
      { text: "Un boolean", correct: false, feedback: "❌ Devuelve un objeto." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el nuevo objeto creado." },
    ],
    explanation: "`Object.create()` devuelve un nuevo objeto con el prototipo indicado.",
  },
  {
    code: "const base = { a: 1 };\nconst inst = Object.create(base);\nconsole.log(Object.hasOwn(inst, 'a'), 'a' in inst);",
    question: "¿Qué imprime `console.log` para `Object.hasOwn(inst, 'a')` y `'a' in inst`?",
    hint: "'a' es heredada de base (no propia de inst -> false), pero existe en la cadena de prototipos ('a' in inst -> true).",
    options: [
      { text: "false true", correct: true, feedback: "✅ 'a' está en el prototipo base, por lo que no es propiedad propia de inst (false), pero sí es accesible vía 'in' (true)." },
      { text: "true true", correct: false, feedback: "❌ 'a' no fue definida como propiedad propia en inst." },
      { text: "false false", correct: false, feedback: "❌ 'a' sí es accesible en inst a través de base ('a' in inst es true)." },
      { text: "true false", correct: false, feedback: "❌ Es false para Object.hasOwn y true para 'in'." },
    ],
    explanation: "Las propiedades del prototipo son heredadas (`Object.hasOwn` es `false`), pero forman parte de la cadena (`in` es `true`).",
  },
  {
    code: "// ¿Es obligatorio pasar el segundo argumento (propertiesObject) a Object.create()?",
    question: "¿Qué ocurre si se omite `propertiesObject` en `Object.create(proto)`?",
    hint: "Es opcional; se crea el nuevo objeto solo con el prototipo proto.",
    options: [
      { text: "Es opcional; crea el nuevo objeto solo con el prototipo proto", correct: true, feedback: "✅ propertiesObject es opcional." },
      { text: "Lanza TypeError si se omite", correct: false, feedback: "❌ propertiesObject es opcional; solo proto es obligatorio." },
      { text: "Devuelve un objeto vacío con Object.prototype", correct: false, feedback: "❌ Usa el proto que hayas pasado como primer argumento." },
      { text: "Ignora proto si se omite", correct: false, feedback: "❌ proto sigue siendo el prototipo del nuevo objeto." },
    ],
    explanation: "`propertiesObject` es un parámetro opcional.",
  },
  {
    code: "const p = { n: 10 };\nconst c = Object.create(p);\nc.n = 25;\nconsole.log(c.n, p.n);",
    question: "⚠️ Caso trampa: al asignar `c.n = 25` sobre `c` (cuyo prototipo es `p` con `n: 10`), ¿qué imprime `console.log(c.n, p.n)`?",
    hint: "Asignar c.n crea/actualiza la propiedad propia n en c sin mutar p.n.",
    options: [
      { text: "25 10", correct: true, feedback: "✅ c.n queda en 25 como propiedad propia de c, mientras p.n permanece en 10." },
      { text: "25 25", correct: false, feedback: "❌ Asignar c.n = 25 no muta p.n; p.n sigue siendo 10." },
      { text: "10 25", correct: false, feedback: "❌ c.n vale 25 y p.n vale 10." },
      { text: "10 10", correct: false, feedback: "❌ c.n vale 25." },
    ],
    explanation: "Asignar una propiedad en la instancia creada no muta la propiedad del prototipo.",
  },
  {
    code: "// ¿Cuál es una diferencia clave entre Object.create(proto) y Object.assign(target, ...sources)?",
    question: "¿En qué se diferencian principalmente `Object.create(proto)` y `Object.assign(target, ...sources)`?",
    hint: "Object.create() crea un nuevo objeto estableciendo su prototipo; Object.assign() copia propiedades enumerables propias sobre un destino.",
    options: [
      { text: "Object.create() crea un objeto nuevo con el prototipo indicado; Object.assign() copia propiedades enumerables propias a un target", correct: true, feedback: "✅ Object.create() define el prototipo de un nuevo objeto, mientras Object.assign() copia propiedades enumerables propias hacia un objeto destino." },
      { text: "Object.create() muta proto y Object.assign() nunca muta target", correct: false, feedback: "❌ Es lo opuesto: Object.create() no muta proto, y Object.assign() sí muta target." },
      { text: "Object.assign() establece el prototipo y Object.create() copia valores", correct: false, feedback: "❌ Son roles invertidos." },
      { text: "No tienen ninguna diferencia", correct: false, feedback: "❌ Cumplen propósitos distintos en prototipos y copia de propiedades." },
    ],
    explanation: "`Object.create()` crea un nuevo objeto con el prototipo dado; `Object.assign()` copia propiedades enumerables propias sobre un destino.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.create(): prototipo y null, validación de TypeError, descriptores por defecto y no mutación del prototipo." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de proto inválido, descriptores o herencia que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.create(proto, desc?) crea un nuevo objeto con prototipo proto (o null) sin mutarlo, y lanza TypeError si proto no es objeto ni null." };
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

function ObjectCreateChallenge() {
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
  objectCreate: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto con el prototipo indicado (o null) y descriptores opcionales; no muta el prototipo",
    color: "#38bdf8",
    code: "const obj = Object.create(proto);\nconst sinProto = Object.create(null);",
    role: "Centro de esta página: método estático para crear objetos controlando su prototipo inicial y descriptores de propiedad.",
    extremo: "CREACIÓN Y PROTOTIPO",
    accion: "CREA OBJETO CON PROTO",
    retorno: "nuevo objeto",
    muta: "NO (proto)",
    costo: "O(propiedades)",
  },
  nullProtoComp: {
    emoji: "🕳️",
    title: "Object.create(null)",
    desc: "crea un objeto sin prototipo heredado de Object.prototype",
    color: "#4ade80",
    code: "const map = Object.create(null);",
    role: "Útil para diccionarios de claves sin colisiones con propiedades heredadas de Object.prototype.",
    extremo: "SIN PROTOTIPO",
    accion: "PROTOTIPO NULL",
    retorno: "objeto sin proto",
    muta: "NO",
    costo: "O(1)",
  },
  getProtoComp: {
    emoji: "🔗",
    title: "Object.getPrototypeOf()",
    desc: "lee el prototipo interno de un objeto existente",
    color: "#fbbf24",
    code: "Object.getPrototypeOf(obj) === proto; // true",
    role: "Permite inspeccionar el prototipo establecido al crear el objeto con Object.create().",
    extremo: "INSPECCIÓN DE PROTO",
    accion: "LEE PROTOTIPO",
    retorno: "objeto o null",
    muta: "NO",
    costo: "O(1)",
  },
  hasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "distingue propiedades propias de propiedades heredadas del prototipo",
    color: "#c084fc",
    code: 'Object.hasOwn(obj, "prop");',
    role: "Complementa a Object.create() para saber si una propiedad pertenece al objeto o proviene de su prototipo.",
    extremo: "PROPIA VS HEREDADA",
    accion: "COMPRUEBA CLAVE PROPIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectCreateConceptMap() {
  const [selected, setSelected] = useState("objectCreate");

  const positions = {
    objectCreate: { x: 330, y: 170 },
    nullProtoComp: { x: 40, y: 20 },
    getProtoComp: { x: 620, y: 20 },
    hasOwnComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ocConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-np", target: "nullProtoComp", sh: "l", th: "b", label: "sin prototipo", color: "#4ade80", animated: true },
    { id: "e-gp", target: "getProtoComp", sh: "r", th: "b", label: "verifica prototipo", color: "#fbbf24" },
    { id: "e-ho", target: "hasOwnComp", sh: "b", th: "t", label: "propia vs heredada", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectCreate",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectCreate" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-create") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-create", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.create() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectCreatePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🏗️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.create()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.create()</code> crea un objeto nuevo, utilizando un objeto existente como el prototipo del objeto recién creado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que construye un nuevo objeto enlazado al prototipo especificado (o a <code>null</code>), con descriptores de propiedades opcionales, sin mutar el prototipo.
        </p>
        <CodeBlock code={"const prototipo = { tipo: 'entidad' };\nconst instancia = Object.create(prototipo);\nconsole.log(instancia.tipo); // 'entidad'"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Crear un objeto nuevo heredando directamente desde un objeto prototipo específico</li>
          <li>Crear objetos sin prototipo mediante <code>Object.create(null)</code> para evitar interferencias de <code>Object.prototype</code></li>
          <li>Definir propiedades propias con descriptores explícitos mediante el segundo argumento opcional</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>proto</code> (que debe ser un objeto o <code>null</code>; si no lo es, lanza <code>TypeError</code>) y un parámetro opcional <code>propertiesObject</code> con descriptores de propiedad. Crea y devuelve un nuevo objeto con el prototipo indicado sin mutar <code>proto</code>; si se pasa <code>propertiesObject</code>, define esas propiedades propias y, para las omitidas en cada descriptor, <code>writable</code>, <code>enumerable</code> y <code>configurable</code> quedan en <code>false</code> por defecto.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>proto</code>, <code>propertiesObject?</code></p>
            <p className="param-note">
              Objeto prototipo o <code>null</code> (obligatorio), y un objeto opcional de descriptores de propiedades.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code> (nuevo objeto)</p>
            <p className="param-note">
              Devuelve el objeto recién creado con el prototipo especificado y las propiedades propias definidas.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.create()</code> con un objeto prototipo, con <code>null</code>, con descriptores de propiedad y el caso trampa con prototipo inválido.
        </p>
        <ObjectCreateSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectCreateExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de creación sin mutar prototipo</h3>
        <ObjectCreateDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear un objeto heredando de un prototipo</h4>
            <CodeBlock code={'const plantilla = { activa: true };\nconst obj = Object.create(plantilla);\nconsole.log(obj.activa); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Crear un objeto sin prototipo con Object.create(null)</h4>
            <CodeBlock code={'const mapa = Object.create(null);\nmapa.clave = "valor";\nconsole.log(Object.getPrototypeOf(mapa)); // null'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: proto inválido o descriptores no enumerables por defecto</h4>
            <CodeBlock code={"// Object.create(null); // válido -> sin prototipo\n// Object.create(123);  // TypeError\nconst d = Object.create(null, { x: { value: 1 } });\nconsole.log(Object.keys(d)); // [] (enumerable es false por defecto)"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un valor distinto de objeto o null como proto</strong>
              Valores como <code>undefined</code>, números o cadenas en <code>proto</code> lanzan <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que enumerable, writable y configurable son false por defecto en descriptores</strong>
              Al pasar <code>propertiesObject</code>, las propiedades no quedan enumerables salvo que indiques <code>enumerable: true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que Object.create(null) hereda de Object.prototype</strong>
              Un objeto creado con <code>Object.create(null)</code> tiene prototipo <code>null</code> y no hereda métodos de <code>Object.prototype</code>.
            </div>
          </div>
        </div>

        <ObjectCreateChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Diccionarios o tablas de consulta sin prototipo:</strong> usar <code>Object.create(null)</code> para evitar colisiones con claves de <code>Object.prototype</code>.</li>
          <li><Briefcase size={14} /> <strong>Herencia prototípica directa:</strong> construir instancias que deleguen propiedades o métodos compartidos en un objeto prototipo.</li>
          <li><Briefcase size={14} /> <strong>Definición controlada de propiedades:</strong> crear objetos con descriptores específicos mediante <code>propertiesObject</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectCreateConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.create(proto)</code> es como <strong>levantar un nuevo módulo conectado a un plano de respaldo (<code>proto</code>)</strong>—o directamente sin plano de respaldo si pasás <code>null</code>—sin alterar el plano original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/create" target="_blank" rel="noreferrer">
              Object.create()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.create)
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
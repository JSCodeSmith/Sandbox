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
import "./ObjectGetOwnPropertyDescriptorPage.css";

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
function GetOwnDescFlowNode({ data }) {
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

function GetOwnDescConceptNode({ data }) {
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

const nodeTypes = { ogopdFlow: GetOwnDescFlowNode, ogopdConcept: GetOwnDescConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_GET_OWN_DESC_CASES = [
  {
    id: "DATA_DESCRIPTOR_OWN",
    tag: "DESCRIPTOR DE DATOS",
    title: "Propiedad propia normal",
    code: "const user = { rol: 'dev' };\nObject.getOwnPropertyDescriptor(user, 'rol');\n// { value: 'dev', writable: true, enumerable: true, configurable: true }",
    run: () => {
      const user = { rol: "dev" };
      const desc = Object.getOwnPropertyDescriptor(user, "rol");
      return {
        trap: false,
        value: `value: '${desc.value}' | w:${desc.writable} e:${desc.enumerable} c:${desc.configurable}`,
        detail: "Propiedad propia de datos",
      };
    },
    note: "Para una propiedad propia de datos, devuelve un objeto con value, writable, enumerable y configurable.",
  },
  {
    id: "INHERITED_PROP_TRAP",
    tag: "TRAMPA HEREDADA -> UNDEFINED",
    title: "Propiedad heredada devuelve undefined",
    code: "const obj = { a: 1 };\nObject.getOwnPropertyDescriptor(obj, 'toString');\n// undefined (toString está en Object.prototype, no es propia de obj)",
    run: () => {
      const obj = { a: 1 };
      const desc = Object.getOwnPropertyDescriptor(obj, "toString");
      return {
        trap: true,
        value: String(desc),
        detail: "No busca en el prototipo",
      };
    },
    note: "Caso trampa: Object.getOwnPropertyDescriptor() solo inspecciona propiedades propias; si la clave solo existe en el prototipo, devuelve undefined.",
  },
  {
    id: "ACCESSOR_DESCRIPTOR",
    tag: "DESCRIPTOR DE ACCESO",
    title: "Propiedad con get / set",
    code: "let contador = 0;\nconst box = {};\nObject.defineProperty(box, 'valor', {\n  get() { contador += 1; return 99; },\n  enumerable: true,\n});\nconst d = Object.getOwnPropertyDescriptor(box, 'valor');\n// d.get es función, d.value es undefined, contador sigue en 0",
    run: () => {
      let contador = 0;
      const box = {};
      Object.defineProperty(box, "valor", {
        get() {
          contador += 1;
          return 99;
        },
        enumerable: true,
      });
      const d = Object.getOwnPropertyDescriptor(box, "valor");
      return {
        trap: false,
        value: `typeof d.get: ${typeof d.get} | d.value: ${String(d.value)} | get llamado: ${contador}`,
        detail: "Descriptor de acceso (sin invocar get)",
      };
    },
    note: "Para propiedades de acceso devuelve { get, set, enumerable, configurable } y no invoca el getter al inspeccionar el descriptor.",
  },
  {
    id: "NON_ENUMERABLE_OWN",
    tag: "PROPIEDAD NO ENUMERABLE",
    title: "Lee descriptores ocultos a Object.keys()",
    code: "const obj = {};\nObject.defineProperty(obj, 'claveInterna', { value: 'x1' });\nconst d = Object.getOwnPropertyDescriptor(obj, 'claveInterna');\n// d.enumerable es false, pero sí devuelve su descriptor",
    run: () => {
      const obj = {};
      Object.defineProperty(obj, "claveInterna", { value: "x1" });
      const d = Object.getOwnPropertyDescriptor(obj, "claveInterna");
      return {
        trap: false,
        value: `value: '${d.value}' | enumerable: ${String(d.enumerable)}`,
        detail: "Incluye no enumerables propias",
      };
    },
    note: "A diferencia de Object.keys(), Object.getOwnPropertyDescriptor() sí encuentra propiedades propias no enumerables.",
  },
];

function ObjectGetOwnPropertyDescriptorSimulator() {
  const [selectedId, setSelectedId] = useState("DATA_DESCRIPTOR_OWN");
  const [simResult, setSimResult] = useState(() => OBJECT_GET_OWN_DESC_CASES[0].run());

  const current = OBJECT_GET_OWN_DESC_CASES.find((c) => c.id === selectedId) || OBJECT_GET_OWN_DESC_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_GET_OWN_DESC_CASES.find((c) => c.id === id) || OBJECT_GET_OWN_DESC_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("DATA_DESCRIPTOR_OWN");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_GET_OWN_DESC_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.getOwnPropertyDescriptor(obj, prop)</code>:
          </div>

          <div className="ogopd-cases-grid">
            {OBJECT_GET_OWN_DESC_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ogopd-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "own"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ogopd-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "DESCRIPTOR"}</span>
                  </div>
                  <div className="ogopd-case-key">{c.title}</div>
                  <div className="ogopd-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ogopd-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.getOwnPropertyDescriptor()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 13 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve el descriptor de la propiedad propia o <code>undefined</code> si no es propia; no muta <code>obj</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar getOwnPropertyDescriptor()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Descriptor|undef</span>
          <span className="state-desc">Si no es propia: undef.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(obj, prop)</span>
          <span className="state-desc">2 parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ogopd-trap" : "ogopd-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "undefined" : "Leído"}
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
  { tag: "paso 1 · recibir objeto y clave de propiedad", line: "const item = { codigo: 'K-10' };\n// Inspecciona 'codigo' en item" },
  { tag: "paso 2 · buscar solo en propiedades propias", line: "// No recorre la cadena de prototipos; si no es propia, retorna undefined" },
  { tag: "paso 3 · construir objeto descriptor", line: "// Datos: { value, writable, enumerable, configurable }\n// Acceso: { get, set, enumerable, configurable }" },
  { tag: "paso 4 · devolver descriptor sin mutar obj", line: "const desc = Object.getOwnPropertyDescriptor(item, 'codigo');" },
];

function ObjectGetOwnPropertyDescriptorExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["gd1", "gd2", "gd3", "gd4"];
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
      id: "gd1", type: "ogopdFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTOS", title: "(obj, prop)", desc: "Recibe objeto y nombre/Symbol de propiedad", color: "#38bdf8", state: stateOf("gd1") },
    },
    {
      id: "gd2", type: "ogopdFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SOLO PROPIAS", title: "Busca en obj", desc: "Ignora prototipos; si falta como propia devuelve undefined", color: "#fbbf24", state: stateOf("gd2") },
    },
    {
      id: "gd3", type: "ogopdFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DESCRIPTOR", title: "Extrae atributos", desc: "Devuelve descriptor de datos o de acceso", color: "#4ade80", state: stateOf("gd3") },
    },
    {
      id: "gd4", type: "ogopdFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Descriptor | undefined", desc: "No muta obj", color: "#c084fc", state: stateOf("gd4") },
    },
  ];

  const edges = [
    ["gd1", "gd2", "verifica propia"],
    ["gd2", "gd3", "lee atributos"],
    ["gd3", "gd4", "retorna descriptor"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.getOwnPropertyDescriptor()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.getOwnPropertyDescriptor()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.getOwnPropertyDescriptor() lee el descriptor sin mutar obj"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INSPECCIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectGetOwnPropertyDescriptorDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Inspeccionando…" : "Simular getOwnPropertyDescriptor()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Sin mutar · propiedad propia leída" : "Propiedad propia a inspeccionar"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">inspecciona</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔎 DESCRIPTOR" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "{ value, writable, ... }" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular getOwnPropertyDescriptor() para ver que devuelve el descriptor de la propiedad propia sin mutar obj."}
        {phase === "running" && "⚙️ Consultando descriptor propio…"}
        {phase === "done" && "✅ Listo: se devolvió el descriptor (o undefined si no es propia) y obj no fue mutado."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { nombre: 'Ana' };\nconsole.log(Object.getOwnPropertyDescriptor(obj, 'toString'));",
    question: "⚠️ Caso trampa: `'toString'` existe en `Object.prototype`, pero no como propiedad propia de `obj`. ¿Qué devuelve `Object.getOwnPropertyDescriptor(obj, 'toString')`?",
    hint: "Object.getOwnPropertyDescriptor() solo busca en propiedades propias del objeto, no en la cadena de prototipos.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ 'toString' es heredada de Object.prototype, no una propiedad propia de obj, por lo que devuelve undefined." },
      { text: "{ value: [Function: toString], writable: true, enumerable: false, configurable: true }", correct: false, feedback: "❌ Caso trampa: no busca en prototipos; devuelve undefined si la propiedad no es propia de obj." },
      { text: "null", correct: false, feedback: "❌ Devuelve undefined cuando la propiedad no es propia." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve undefined." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` únicamente inspecciona propiedades propias de `obj`.",
  },
  {
    code: "const obj = {};\nObject.defineProperty(obj, 'oculto', { value: 7 });\nconst desc = Object.getOwnPropertyDescriptor(obj, 'oculto');\nconsole.log(desc.enumerable, desc.writable, desc.configurable);",
    question: "¿Qué imprime `console.log(desc.enumerable, desc.writable, desc.configurable)`?",
    hint: "Al definir 'oculto' solo con { value: 7 }, los atributos omitidos quedaron en false por defecto.",
    options: [
      { text: "false false false", correct: true, feedback: "✅ Al omitir enumerable, writable y configurable al definir 'oculto', todos quedaron en false." },
      { text: "true true true", correct: false, feedback: "❌ En Object.defineProperty(), los atributos omitidos en propiedades nuevas son false por defecto." },
      { text: "false true true", correct: false, feedback: "❌ writable y configurable también quedan en false por defecto." },
      { text: "undefined undefined undefined", correct: false, feedback: "❌ Cada atributo booleano del descriptor tiene valor true o false." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` revela los valores reales de `enumerable`, `writable` y `configurable`.",
  },
  {
    code: "const obj = { x: 10 };\nconst desc = Object.getOwnPropertyDescriptor(obj, 'x');\nconsole.log(desc.value, desc.writable);",
    question: "¿Qué imprime `console.log(desc.value, desc.writable)` para una propiedad creada con notación literal `{ x: 10 }`?",
    hint: "Las propiedades creadas en un literal de objeto son escribibles, enumerables y configurables por defecto.",
    options: [
      { text: "10 true", correct: true, feedback: "✅ El descriptor de datos tiene value: 10 y writable: true." },
      { text: "10 false", correct: false, feedback: "❌ Las propiedades definidas en un literal son writable: true por defecto." },
      { text: "undefined true", correct: false, feedback: "❌ value es 10." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ 'x' es una propiedad propia de datos." },
    ],
    explanation: "Un descriptor de datos contiene `value`, `writable`, `enumerable` y `configurable`.",
  },
  {
    code: "// ¿Cuántos argumentos recibe Object.getOwnPropertyDescriptor()?",
    question: "¿Cuáles son los 2 argumentos de `Object.getOwnPropertyDescriptor()`?",
    hint: "(obj, prop).",
    options: [
      { text: "obj (objeto) y prop (nombre o Symbol de la propiedad)", correct: true, feedback: "✅ La firma es Object.getOwnPropertyDescriptor(obj, prop)." },
      { text: "obj, prop y descriptor", correct: false, feedback: "❌ Esa firma corresponde a Object.defineProperty()." },
      { text: "Solo obj", correct: false, feedback: "❌ Requiere indicar la propiedad prop a inspeccionar." },
      { text: "prop y un arreglo de claves", correct: false, feedback: "❌ Recibe el objeto y el nombre/Symbol de propiedad." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` recibe `(obj, prop)`.",
  },
  {
    code: "const obj = {};\nObject.defineProperty(obj, 'calc', {\n  get() { return 5; },\n});\nconst desc = Object.getOwnPropertyDescriptor(obj, 'calc');\nconsole.log('value' in desc, typeof desc.get);",
    question: "⚠️ Caso trampa: en un descriptor de acceso con `get`, ¿qué imprime `console.log('value' in desc, typeof desc.get)`?",
    hint: "Un descriptor de acceso tiene get/set y no tiene value ni writable.",
    options: [
      { text: "false 'function'", correct: true, feedback: "✅ Los descriptores de acceso incluyen get y set (no value), y desc.get es una función." },
      { text: "true 'function'", correct: false, feedback: "❌ Los descriptores de acceso no tienen atributo value." },
      { text: "false 'undefined'", correct: false, feedback: "❌ desc.get es la función getter definida." },
      { text: "true 'undefined'", correct: false, feedback: "❌ 'value' no forma parte de un descriptor de acceso." },
    ],
    explanation: "Un descriptor de acceso tiene `get` y `set`, mientras que un descriptor de datos tiene `value` y `writable`.",
  },
  {
    code: "const obj = { a: 1 };\nconst desc = Object.getOwnPropertyDescriptor(obj, 'a');\nconsole.log(desc === Object.getOwnPropertyDescriptor(obj, 'a'));",
    question: "¿Cada llamada a `Object.getOwnPropertyDescriptor(obj, 'a')` devuelve un objeto descriptor distinto o el mismo objeto?",
    hint: "Devuelve un objeto descriptor nuevo cada vez que se consulta.",
    options: [
      { text: "false (devuelve un objeto descriptor nuevo en cada llamada)", correct: true, feedback: "✅ Object.getOwnPropertyDescriptor() construye y devuelve un objeto descriptor nuevo en cada llamada." },
      { text: "true (siempre devuelve el mismo objeto interno)", correct: false, feedback: "❌ Devuelve un nuevo objeto descriptor." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un objeto descriptor, no undefined." },
    ],
    explanation: "Cada invocación devuelve un nuevo objeto descriptor que representa el estado actual de la propiedad.",
  },
  {
    code: "const obj = { a: 1 };\nObject.getOwnPropertyDescriptor(obj, 'a');\nconsole.log(obj);",
    question: "¿`Object.getOwnPropertyDescriptor()` muta `obj`?",
    hint: "Es un método de inspección/lectura, no modifica el objeto.",
    options: [
      { text: "No, no muta obj", correct: true, feedback: "✅ Object.getOwnPropertyDescriptor() solo lee el descriptor de la propiedad propia y no muta obj." },
      { text: "Sí, elimina la propiedad después de leerla", correct: false, feedback: "❌ No elimina ni modifica propiedades." },
      { text: "Sí, congela obj", correct: false, feedback: "❌ No congela el objeto." },
      { text: "Solo si la propiedad es no enumerable", correct: false, feedback: "❌ Nunca muta obj." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` no muta el objeto inspeccionado.",
  },
  {
    code: "const sym = Symbol('token');\nconst obj = { [sym]: 'abc' };\nconsole.log(Object.getOwnPropertyDescriptor(obj, sym)?.value);",
    question: "¿Puede `Object.getOwnPropertyDescriptor()` recibir una clave `Symbol`?",
    hint: "Sí, prop puede ser un string o un Symbol.",
    options: [
      { text: "Sí, imprime 'abc'", correct: true, feedback: "✅ Object.getOwnPropertyDescriptor() acepta tanto strings como Symbols como nombre de propiedad." },
      { text: "No, siempre devuelve undefined para Symbols", correct: false, feedback: "❌ Sí funciona con propiedades propias de clave Symbol." },
      { text: "Lanza TypeError con Symbols", correct: false, feedback: "❌ Los Symbols son claves válidas de propiedad." },
      { text: "Devuelve el Symbol en lugar del valor", correct: false, feedback: "❌ desc.value es 'abc'." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` admite claves `string` y `Symbol`.",
  },
  {
    code: "// ¿Qué método devuelve los descriptores de TODAS las propiedades propias de un objeto?",
    question: "¿Qué método estático devuelve un mapa con los descriptores de todas las propiedades propias?",
    hint: "Object.getOwnPropertyDescriptors().",
    options: [
      { text: "Object.getOwnPropertyDescriptors()", correct: true, feedback: "✅ Object.getOwnPropertyDescriptors(obj) devuelve un objeto con los descriptores de todas las propiedades propias." },
      { text: "Object.entries()", correct: false, feedback: "❌ Object.entries() devuelve pares [clave, valor] de propiedades string propias enumerables." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve claves string propias enumerables." },
      { text: "Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades enumerables propias." },
    ],
    explanation: "`Object.getOwnPropertyDescriptors()` obtiene todos los descriptores propios del objeto.",
  },
  {
    code: "const obj = { a: 1 };\nconsole.log(Object.getOwnPropertyDescriptor(obj, 'inexistente'));",
    question: "¿Qué devuelve `Object.getOwnPropertyDescriptor(obj, 'inexistente')`?",
    hint: "Si la propiedad no existe como propia en obj, devuelve undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Si la propiedad no existe como propia en obj, devuelve undefined." },
      { text: "{ value: undefined }", correct: false, feedback: "❌ Devuelve undefined, no un objeto descriptor." },
      { text: "Lanza ReferenceError", correct: false, feedback: "❌ Acceder a una clave inexistente como propiedad no lanza ReferenceError." },
      { text: "false", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "Cuando la propiedad no es propia de `obj`, el retorno es `undefined`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.getOwnPropertyDescriptor(): propiedades propias vs heredadas, descriptores de datos vs acceso y sin mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de propiedades heredadas o descriptores de acceso que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.getOwnPropertyDescriptor(obj, prop) devuelve el descriptor de una propiedad propia o undefined si no es propia." };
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

function ObjectGetOwnPropertyDescriptorChallenge() {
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
  getOwnDesc: {
    emoji: "🔎",
    title: "Object.getOwnPropertyDescriptor()",
    desc: "devuelve el descriptor de una propiedad propia de un objeto o undefined si no es propia, sin mutar el objeto",
    color: "#38bdf8",
    code: "Object.getOwnPropertyDescriptor(obj, 'prop');",
    role: "Centro de esta página: inspección de los atributos de una propiedad propia específica.",
    extremo: "PROPIEDAD PROPIA",
    accion: "LEE DESCRIPTOR",
    retorno: "Descriptor | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  definePropComp: {
    emoji: "🎛️",
    title: "Object.defineProperty()",
    desc: "define o modifica una propiedad propia sobre un objeto usando un descriptor",
    color: "#4ade80",
    code: "Object.defineProperty(obj, 'prop', { value: 1, writable: false });",
    role: "Complemento directo: aplica o modifica el descriptor que getOwnPropertyDescriptor() permite leer.",
    extremo: "DEFINICIÓN",
    accion: "DEFINE / MODIFICA",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(1)",
  },
  getOwnDescsComp: {
    emoji: "🗂️",
    title: "Object.getOwnPropertyDescriptors()",
    desc: "devuelve un objeto con los descriptores de todas las propiedades propias de un objeto",
    color: "#fbbf24",
    code: "Object.getOwnPropertyDescriptors(obj);",
    role: "Versión que agrupa los descriptores de todas las propiedades propias en un solo objeto.",
    extremo: "TODAS LAS PROPIAS",
    accion: "LEE DESCRIPTORES",
    retorno: "Objeto de descriptores",
    muta: "NO",
    costo: "O(propiedades)",
  },
  hasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "devuelve true si la propiedad indicada es propia del objeto (sin mirar prototipos)",
    color: "#c084fc",
    code: "Object.hasOwn(obj, 'prop');",
    role: "Comprueba existencia propia; getOwnPropertyDescriptor() además entrega los atributos del descriptor.",
    extremo: "EXISTENCIA PROPIA",
    accion: "VERIFICA PROPIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectGetOwnPropertyDescriptorConceptMap() {
  const [selected, setSelected] = useState("getOwnDesc");

  const positions = {
    getOwnDesc: { x: 330, y: 170 },
    definePropComp: { x: 40, y: 20 },
    getOwnDescsComp: { x: 620, y: 20 },
    hasOwnComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ogopdConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-dp", target: "definePropComp", sh: "l", th: "b", label: "aplica descriptor", color: "#4ade80", animated: true },
    { id: "e-gods", target: "getOwnDescsComp", sh: "r", th: "b", label: "todas las propias", color: "#fbbf24" },
    { id: "e-ho", target: "hasOwnComp", sh: "b", th: "t", label: "misma regla propia", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "getOwnDesc",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "getOwnDesc" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-get-own-property-descriptor") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-get-own-property-descriptor", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.getOwnPropertyDescriptor() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectGetOwnPropertyDescriptorPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔎</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.getOwnPropertyDescriptor()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.getOwnPropertyDescriptor()</code> devuelve un objeto que describe la configuración de una propiedad propia de un objeto dado (es decir, una que esté presente directamente en un objeto y no en la cadena de prototipos del objeto). El objeto devuelto es mutable, pero mutarlo no tiene ningún efecto en la configuración de la propiedad original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que inspecciona una propiedad propia de un objeto y devuelve su descriptor (de datos con <code>value</code> y <code>writable</code>, o de acceso con <code>get</code> y <code>set</code>, además de <code>enumerable</code> y <code>configurable</code>), o <code>undefined</code> si no existe como propiedad propia.
        </p>
        <CodeBlock code={"const libro = { titulo: 'Clean Code' };\nconst desc = Object.getOwnPropertyDescriptor(libro, 'titulo');\nconsole.log(desc.value, desc.writable); // 'Clean Code' true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Verificar si una propiedad propia es escribible (<code>writable</code>), enumerable (<code>enumerable</code>) o configurable (<code>configurable</code>)</li>
          <li>Distinguir entre una propiedad de datos (<code>value</code>, <code>writable</code>) y una de acceso (<code>get</code>, <code>set</code>)</li>
          <li>Inspeccionar propiedades propias no enumerables sin mutar el objeto</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>(obj, prop)</code>. Busca <code>prop</code> únicamente entre las propiedades propias de <code>obj</code> (sin recorrer prototipos). Si no existe como propiedad propia, devuelve <code>undefined</code>. Si existe, devuelve un nuevo objeto descriptor con los atributos correspondientes al tipo de propiedad. No muta <code>obj</code>, y modificar el objeto descriptor devuelto no cambia la propiedad real en <code>obj</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj, prop</code></p>
            <p className="param-note">
              <code>obj</code>: objeto a inspeccionar. <code>prop</code>: nombre (<code>string</code> o <code>Symbol</code>) de la propiedad cuyo descriptor se quiere obtener.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object | undefined</code></p>
            <p className="param-note">
              Un objeto descriptor si la propiedad es propia de <code>obj</code>, o <code>undefined</code> en caso contrario.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá la inspección de una propiedad propia de datos, la trampa de propiedades heredadas devolviendo <code>undefined</code>, un descriptor de acceso con <code>get</code> y una propiedad no enumerable.
        </p>
        <ObjectGetOwnPropertyDescriptorSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectGetOwnPropertyDescriptorExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inspección sin mutación</h3>
        <ObjectGetOwnPropertyDescriptorDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Inspeccionar una propiedad propia de datos</h4>
            <CodeBlock code={"const config = { debug: false };\nconsole.log(Object.getOwnPropertyDescriptor(config, 'debug'));\n// { value: false, writable: true, enumerable: true, configurable: true }"} />
          </div>
          <div className="example-item">
            <h4>2. Inspeccionar un descriptor de acceso</h4>
            <CodeBlock code={"const cuenta = {\n  get saldo() { return 100; },\n};\nconst d = Object.getOwnPropertyDescriptor(cuenta, 'saldo');\nconsole.log(typeof d.get, d.enumerable); // 'function' true"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: propiedad heredada devuelve undefined</h4>
            <CodeBlock code={"const obj = {};\nconsole.log(Object.getOwnPropertyDescriptor(obj, 'hasOwnProperty')); // undefined"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que encuentre propiedades heredadas del prototipo</strong>
              Si la propiedad solo existe en un prototipo (como <code>toString</code>), devuelve <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que mutar el objeto descriptor devuelto modifica el objeto original</strong>
              El objeto retornado es una copia de lectura de los atributos; para cambiar la propiedad se usa <code>Object.defineProperty()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que todos los descriptores tienen value y writable</strong>
              Los descriptores de acceso tienen <code>get</code> y <code>set</code> en lugar de <code>value</code> y <code>writable</code>.
            </div>
          </div>
        </div>

        <ObjectGetOwnPropertyDescriptorChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Auditoría de propiedades:</strong> comprobar si una propiedad propia es modificable o eliminable antes de reconfigurarla.</li>
          <li><Briefcase size={14} /> <strong>Inspección de propiedades ocultas:</strong> leer atributos de propiedades no enumerables definidas con <code>Object.defineProperty()</code>.</li>
          <li><Briefcase size={14} /> <strong>Detección de getters/setters:</strong> verificar si una propiedad propia está respaldada por funciones <code>get</code> o <code>set</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectGetOwnPropertyDescriptorConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.getOwnPropertyDescriptor(obj, prop)</code> es como <strong>leer la ficha técnica de una etiqueta colocada en un cajón propio de ese mueble</strong>: te muestra si el cajón tiene traba de escritura (<code>writable</code>), si figura en el índice visible (<code>enumerable</code>) o si se puede quitar (<code>configurable</code>), pero si el cajón no pertenece a ese mueble (está en el plano base heredado), te dice que no está ahí (<code>undefined</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/getOwnPropertyDescriptor" target="_blank" rel="noreferrer">
              Object.getOwnPropertyDescriptor()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.getownpropertydescriptor)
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
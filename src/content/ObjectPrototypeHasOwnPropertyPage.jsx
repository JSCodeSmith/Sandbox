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
import "./ObjectPrototypeHasOwnPropertyPage.css";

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
function HasOwnPropFlowNode({ data }) {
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

function HasOwnPropConceptNode({ data }) {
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

const nodeTypes = { hopFlow: HasOwnPropFlowNode, hopConcept: HasOwnPropConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const HAS_OWN_PROP_CASES = [
  {
    id: "OWN_KEY",
    tag: "PROPIEDAD PROPIA",
    title: 'user.hasOwnProperty("rol")',
    code: 'const user = { rol: "admin" };\nconst res = user.hasOwnProperty("rol"); // true',
    run: () => {
      const user = { rol: "admin" };
      const res = Object.prototype.hasOwnProperty.call(user, "rol");
      return { trap: false, value: String(res), detail: "Clave propia en user" };
    },
    note: 'Devuelve true porque "rol" es una propiedad propia del objeto user.',
  },
  {
    id: "INHERITED_KEY",
    tag: "PROPIEDAD HEREDADA",
    title: 'user.hasOwnProperty("toString")',
    code: 'const user = { rol: "admin" };\nconst res = user.hasOwnProperty("toString"); // false',
    run: () => {
      const user = { rol: "admin" };
      const res = Object.prototype.hasOwnProperty.call(user, "toString");
      return { trap: false, value: String(res), detail: '"toString" viene del prototipo' };
    },
    note: 'Devuelve false porque "toString" es heredada del prototipo y no una propiedad propia de user.',
  },
  {
    id: "NULL_PROTO_TRAP",
    tag: "OBJECT.CREATE(NULL)",
    title: 'nullObj.hasOwnProperty("id")',
    code: 'const nullObj = Object.create(null);\nnullObj.id = 1;\n// nullObj.hasOwnProperty -> undefined -> TypeError al invocar',
    run: () => ({
      trap: true,
      value: "TypeError (sin Object.prototype)",
      detail: "No hereda de Object.prototype",
    }),
    note: "Caso trampa: un objeto creado con Object.create(null) no hereda hasOwnProperty de Object.prototype; llamarlo directamente lanza TypeError.",
  },
  {
    id: "CALL_SAFE",
    tag: "INVOCACIÓN CON .CALL()",
    title: 'Object.prototype.hasOwnProperty.call(nullObj, "id")',
    code: 'const nullObj = Object.create(null);\nnullObj.id = 1;\nconst ok = Object.prototype.hasOwnProperty.call(nullObj, "id"); // true',
    run: () => {
      const nullObj = Object.create(null);
      nullObj.id = 1;
      const ok = Object.prototype.hasOwnProperty.call(nullObj, "id");
      return { trap: false, value: String(ok), detail: "Invocado vía .call()" };
    },
    note: "Usar Object.prototype.hasOwnProperty.call(obj, prop) o Object.hasOwn(obj, prop) evita depender de que obj tenga el método en su cadena.",
  },
];

function ObjectPrototypeHasOwnPropertySimulator() {
  const [selectedId, setSelectedId] = useState("OWN_KEY");
  const [simResult, setSimResult] = useState(() => HAS_OWN_PROP_CASES[0].run());

  const current = HAS_OWN_PROP_CASES.find((c) => c.id === selectedId) || HAS_OWN_PROP_CASES[0];

  const pickCase = (id) => {
    const found = HAS_OWN_PROP_CASES.find((c) => c.id === id) || HAS_OWN_PROP_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("OWN_KEY");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {HAS_OWN_PROP_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>hasOwnProperty</code>:
          </div>

          <div className="ohop-cases-grid">
            {HAS_OWN_PROP_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ohop-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "own"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ohop-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "PROTOTIPO"}</span>
                  </div>
                  <div className="ohop-case-key">{c.title}</div>
                  <div className="ohop-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ohop-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de hasOwnProperty</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 22 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> (<code>true</code> si es propiedad propia; <code>false</code> si es heredada o inexistente) sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar caso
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
          <span className="state-value accent" style={{ fontSize: 11 }}>boolean</span>
          <span className="state-desc">true o false.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 11 }}>(prop)</span>
          <span className="state-desc">Nombre o Symbol.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ohop-trap" : "ohop-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "TypeError" : "Evaluado"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo consulta.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · partir de un objeto y una clave prop", line: 'const obj = { titulo: "Nota" }; const prop = "titulo";' },
  { tag: "paso 2 · localizar hasOwnProperty en el objeto o prototipo", line: "// Busca hasOwnProperty vía cadena de prototipos (falla si no existe)" },
  { tag: "paso 3 · comprobar si prop es propiedad propia de obj", line: "// No considera propiedades heredadas como propias" },
  { tag: "paso 4 · retornar booleano", line: "const esPropia = obj.hasOwnProperty(prop); // true" },
];

function ObjectPrototypeHasOwnPropertyExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["hop1", "hop2", "hop3", "hop4"];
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
      id: "hop1", type: "hopFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INSTANCIA Y CLAVE", title: "obj y prop", desc: "Propiedad a verificar en obj", color: "#38bdf8", state: stateOf("hop1") },
    },
    {
      id: "hop2", type: "hopFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · RESOLUCIÓN DEL MÉTODO", title: "hasOwnProperty()", desc: "Resuelto desde Object.prototype", color: "#fbbf24", state: stateOf("hop2") },
    },
    {
      id: "hop3", type: "hopFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PROPIEDAD PROPIA", title: "Verifica propiedad propia", desc: "Excluye propiedades heredadas", color: "#4ade80", state: stateOf("hop3") },
    },
    {
      id: "hop4", type: "hopFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO BOOLEANO", title: "true o false", desc: "No muta el objeto", color: "#c084fc", state: stateOf("hop4") },
    },
  ];

  const edges = [
    ["hop1", "hop2", "invoca método"],
    ["hop2", "hop3", "comprueba clave propia"],
    ["hop3", "hop4", "devuelve boolean"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.prototype.hasOwnProperty()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera obj.hasOwnProperty(prop)."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve true solo para propiedades propias sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectPrototypeHasOwnPropertyDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : 'Simular obj.hasOwnProperty("prop")'}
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
                Objeto sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">.hasOwnProperty()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEAN" : "⏳ COMPROBANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "true / false" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular obj.hasOwnProperty(\"prop\") para ver su consulta sin mutar el objeto."}
        {phase === "running" && "⚙️ Buscando si la propiedad es propia del objeto…"}
        {phase === "done" && "✅ Listo: devuelve true o false sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const dict = Object.create(null);\ndict.key = "valor";\ndict.hasOwnProperty("key");',
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `dict.hasOwnProperty(\"key\")` sobre un objeto creado con `Object.create(null)`?",
    hint: "dict no hereda de Object.prototype, por lo que dict.hasOwnProperty no es una función.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ dict no tiene Object.prototype en su cadena de prototipos, por lo que dict.hasOwnProperty no existe y llamarlo lanza TypeError." },
      { text: "Devuelve true", correct: false, feedback: "❌ No devuelve true porque dict.hasOwnProperty no está definido en el objeto." },
      { text: "Devuelve false", correct: false, feedback: "❌ No devuelve false; lanza TypeError al intentar invocar algo que no es función." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ Acceder a dict.hasOwnProperty es undefined, pero invocarlo con (...) lanza TypeError." },
    ],
    explanation: "En objetos creados con `Object.create(null)`, `hasOwnProperty` no está heredado; llamarlo directamente lanza `TypeError`.",
  },
  {
    code: 'const persona = { nombre: "Lucía" };\nconsole.log(persona.hasOwnProperty("nombre"));',
    question: "¿Qué devuelve `persona.hasOwnProperty(\"nombre\")`?",
    hint: '"nombre" es una propiedad propia de persona.',
    options: [
      { text: "true", correct: true, feedback: "✅ 'nombre' es una propiedad propia de persona, por lo que devuelve true." },
      { text: "false", correct: false, feedback: "❌ 'nombre' pertenece directamente a persona." },
      { text: '"Lucía"', correct: false, feedback: "❌ Devuelve un boolean (true), no el valor de la propiedad." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`hasOwnProperty()` devuelve `true` cuando la propiedad es propia del objeto.",
  },
  {
    code: 'const persona = { nombre: "Lucía" };\nconsole.log(persona.hasOwnProperty("toString"));',
    question: "¿Qué devuelve `persona.hasOwnProperty(\"toString\")`?",
    hint: '"toString" está en el prototipo, no como propiedad propia de persona.',
    options: [
      { text: "false", correct: true, feedback: "✅ 'toString' es heredada del prototipo, no una propiedad propia de persona." },
      { text: "true", correct: false, feedback: "❌ Devuelve false porque no es propiedad propia de persona." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el boolean false." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ persona sí hereda hasOwnProperty de Object.prototype y devuelve false." },
    ],
    explanation: "`hasOwnProperty()` devuelve `false` para propiedades heredadas del prototipo.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿qué ocurre si un objeto define una propiedad propia llamada hasOwnProperty?",
    question: "Si `const x = { hasOwnProperty: 123 }`, ¿qué pasa al llamar `x.hasOwnProperty(\"a\")`?",
    hint: "La propiedad propia hasOwnProperty (123) sombrea al método del prototipo.",
    options: [
      { text: "Lanza TypeError porque x.hasOwnProperty es un número y no una función", correct: true, feedback: "✅ La propiedad propia sombrea el método heredado; al no ser función, invocarla lanza TypeError." },
      { text: "Devuelve false sin error", correct: false, feedback: "❌ Al intentar llamar 123(\"a\") se lanza TypeError." },
      { text: "Ignora la propiedad propia y usa el método del prototipo", correct: false, feedback: "❌ El acceso a propiedades busca primero propiedades propias y encuentra 123." },
      { text: "Devuelve 123", correct: false, feedback: "❌ Invocar 123(\"a\") lanza TypeError." },
    ],
    explanation: "Tener una propiedad propia llamada `hasOwnProperty` sombrea el método del prototipo y puede provocar `TypeError` al llamarlo directamente.",
  },
  {
    code: "// ¿Qué devuelve Object.prototype.hasOwnProperty(prop) en condiciones normales?",
    question: "¿Qué tipo de valor devuelve `hasOwnProperty`?",
    hint: "Un booleano (boolean).",
    options: [
      { text: "Un boolean (true si es propiedad propia, false si no)", correct: true, feedback: "✅ Devuelve true si la propiedad es propia del objeto, y false si es heredada o no existe." },
      { text: "El valor almacenado en la propiedad", correct: false, feedback: "❌ Devuelve true o false, no el valor de la propiedad." },
      { text: "El nombre de la clave", correct: false, feedback: "❌ Devuelve un boolean." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true o false." },
    ],
    explanation: "`Object.prototype.hasOwnProperty()` devuelve un `boolean`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta hasOwnProperty() el objeto?",
    question: "¿`Object.prototype.hasOwnProperty()` modifica el objeto sobre el que se consulta?",
    hint: "No, no muta el objeto.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ Solo comprueba si existe la propiedad propia y no muta el objeto." },
      { text: "Sí, crea la propiedad si no existe", correct: false, feedback: "❌ No crea propiedades ni muta el objeto." },
      { text: "Sí, borra propiedades heredadas", correct: false, feedback: "❌ No modifica el objeto." },
      { text: "Solo muta objetos literales", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`hasOwnProperty()` no muta el objeto.",
  },
  {
    code: 'const obj = { campo: undefined };\nconsole.log(obj.hasOwnProperty("campo"));',
    question: "¿Qué devuelve `obj.hasOwnProperty(\"campo\")` cuando `campo` tiene el valor `undefined`?",
    hint: "La propiedad propia existe en obj aunque su valor sea undefined.",
    options: [
      { text: "true", correct: true, feedback: "✅ 'campo' existe como propiedad propia de obj aunque su valor sea undefined." },
      { text: "false", correct: false, feedback: "❌ Devuelve true porque la propiedad existe en el objeto." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el boolean true." },
      { text: "null", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "Una propiedad propia con valor `undefined` sigue siendo una propiedad propia (`true`).",
  },
  {
    code: 'const dict = Object.create(null);\ndict.activo = true;\nconsole.log(Object.prototype.hasOwnProperty.call(dict, "activo"));',
    question: "¿Por qué funciona `Object.prototype.hasOwnProperty.call(dict, \"activo\")` en `dict` (`Object.create(null)`)?",
    hint: "Se toma la función desde Object.prototype y se pasa dict como receptor (this).",
    options: [
      { text: "Porque invoca la función desde Object.prototype pasando dict como receptor sin depender de dict.hasOwnProperty", correct: true, feedback: "✅ .call() invoca la función de Object.prototype usando dict como this." },
      { text: "Porque Object.create(null) agrega hasOwnProperty automáticamente al llamar .call()", correct: false, feedback: "❌ dict sigue sin tener hasOwnProperty propio; .call() pasa el receptor explícitamente." },
      { text: "Porque .call() busca propiedades heredadas", correct: false, feedback: "❌ Sigue verificando solo propiedades propias de dict." },
      { text: "Porque convierte dict en un Array", correct: false, feedback: "❌ No convierte dict en un Array." },
    ],
    explanation: "`Object.prototype.hasOwnProperty.call(obj, prop)` invoca el método pasando `obj` como `this`.",
  },
  {
    code: "// ¿Qué método moderno y directo suele preferirse hoy sobre obj.hasOwnProperty(prop)?",
    question: "¿Qué método estático de `Object` ofrece una alternativa directa y segura para comprobar propiedades propias?",
    hint: "Object.hasOwn(obj, prop).",
    options: [
      { text: "Object.hasOwn(obj, prop)", correct: true, feedback: "✅ Object.hasOwn(obj, prop) comprueba propiedades propias de forma directa y segura incluso con Object.create(null)." },
      { text: "Object.is(obj, prop)", correct: false, feedback: "❌ Object.is() compara si dos valores son el mismo valor." },
      { text: "Date.now()", correct: false, feedback: "❌ Date.now() devuelve el timestamp actual en milisegundos." },
      { text: "window.print()", correct: false, feedback: "❌ window.print() abre el diálogo de impresión." },
    ],
    explanation: "`Object.hasOwn(obj, prop)` es la forma directa y segura recomendada para verificar propiedades propias.",
  },
  {
    code: 'const item = { codigo: 99 };\nconsole.log(item.hasOwnProperty("codigo"), item.hasOwnProperty("faltante"));',
    question: "¿Qué imprime `console.log` en este caso?",
    hint: '"codigo" es propia (true) y "faltante" no existe (false).',
    options: [
      { text: "true false", correct: true, feedback: "✅ 'codigo' es propiedad propia (true) y 'faltante' no existe (false)." },
      { text: "false false", correct: false, feedback: "❌ 'codigo' sí es propiedad propia de item." },
      { text: "true true", correct: false, feedback: "❌ 'faltante' no existe en item." },
      { text: "99 false", correct: false, feedback: "❌ Devuelve booleanos (true y false), no el valor 99." },
    ],
    explanation: "`hasOwnProperty(\"codigo\")` devuelve `true` y `hasOwnProperty(\"faltante\")` devuelve `false`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.prototype.hasOwnProperty(): propiedades propias vs heredadas, riesgos con Object.create(null) o sombreado y alternativa con Object.hasOwn()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de Object.create(null), sombreado o propiedades heredadas que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: hasOwnProperty() devuelve true solo para propiedades propias, y en Object.create(null) conviene usar Object.hasOwn() o .call()." };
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

function ObjectPrototypeHasOwnPropertyChallenge() {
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
  hasOwnProperty: {
    emoji: "🛡️",
    title: "Object.prototype.hasOwnProperty()",
    desc: "devuelve true si el objeto tiene la propiedad como propiedad propia; puede fallar si no hereda de Object.prototype",
    color: "#38bdf8",
    code: 'const obj = { a: 1 };\nobj.hasOwnProperty("a"); // true\nobj.hasOwnProperty("toString"); // false',
    role: "Centro de esta página: método de prototipo para verificar propiedades propias de una instancia de objeto.",
    extremo: "PROTOTIPO OBJECT",
    accion: "COMPRUEBA CLAVE PROPIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  objectHasOwnComp: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "método estático seguro para comprobar propiedades propias, incluso en Object.create(null)",
    color: "#4ade80",
    code: 'Object.hasOwn(obj, "a"); // true',
    role: "Alternativa estática moderna que no depende de que el objeto tenga hasOwnProperty en su prototipo.",
    extremo: "MÉTODO ESTÁTICO",
    accion: "COMPRUEBA PROPIA SEGURO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  callPatternComp: {
    emoji: "📞",
    title: "Object.prototype.hasOwnProperty.call()",
    desc: "invoca el método pasando el objeto como receptor explícito",
    color: "#fbbf24",
    code: 'Object.prototype.hasOwnProperty.call(nullObj, "k");',
    role: "Patrón clásico para invocar hasOwnProperty de forma segura sobre objetos sin prototipo o con clave sombreada.",
    extremo: "RECEPTOR EXPLÍCITO",
    accion: "INVOCA CON .CALL()",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  inOperatorComp: {
    emoji: "🧭",
    title: "Operador in",
    desc: "comprueba propiedades propias y heredadas en la cadena de prototipos",
    color: "#c084fc",
    code: '"toString" in {}; // true',
    role: "A diferencia de hasOwnProperty(), el operador in también devuelve true para propiedades heredadas.",
    extremo: "CADENA DE PROTOTIPOS",
    accion: "PROPIAS + HEREDADAS",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
};

function ObjectPrototypeHasOwnPropertyConceptMap() {
  const [selected, setSelected] = useState("hasOwnProperty");

  const positions = {
    hasOwnProperty: { x: 330, y: 170 },
    objectHasOwnComp: { x: 40, y: 20 },
    callPatternComp: { x: 620, y: 20 },
    inOperatorComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "hopConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ho", target: "objectHasOwnComp", sh: "l", th: "b", label: "alternativa estática", color: "#4ade80", animated: true },
    { id: "e-cp", target: "callPatternComp", sh: "r", th: "b", label: "uso con .call()", color: "#fbbf24" },
    { id: "e-in", target: "inOperatorComp", sh: "b", th: "t", label: "solo propias vs prototipo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "hasOwnProperty",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "hasOwnProperty" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-prototype-hasownproperty") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-prototype-hasownproperty", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.prototype.hasOwnProperty() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectPrototypeHasOwnPropertyPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🛡️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.prototype.hasOwnProperty()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>hasOwnProperty()</code> de las instancias de <code>Object</code> devuelve un booleano que indica si este objeto tiene la propiedad especificada como propiedad propia (en lugar de heredada).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método definido en <code>Object.prototype</code> que comprueba si una clave pertenece directamente al objeto en cuestión y no proviene de su cadena de prototipos.
        </p>
        <CodeBlock code={'const coche = { marca: "Toyota" };\nconsole.log(coche.hasOwnProperty("marca"));    // true\nconsole.log(coche.hasOwnProperty("toString")); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar si una clave es propiedad propia de un objeto que hereda de <code>Object.prototype</code></li>
          <li>Evitar confundir propiedades propias con métodos o propiedades heredados del prototipo</li>
          <li>Servir como referencia en patrones como <code>Object.prototype.hasOwnProperty.call(obj, prop)</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe el nombre o <code>Symbol</code> de la propiedad (<code>prop</code>) y devuelve <code>true</code> si el objeto posee esa propiedad como propia, o <code>false</code> si es heredada o no existe, sin mutar el objeto. Como el método reside en <code>Object.prototype</code>, llamarlo directamente sobre un objeto sin prototipo (<code>Object.create(null)</code>) o sobre un objeto con una propiedad propia llamada <code>hasOwnProperty</code> puede fallar.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>prop</code></p>
            <p className="param-note">
              Nombre de cadena o <code>Symbol</code> de la propiedad a comprobar en el objeto.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si la propiedad es propia del objeto; <code>false</code> en caso contrario.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>hasOwnProperty</code> con propiedades propias, heredadas, el caso trampa de <code>Object.create(null)</code> y la invocación con <code>.call()</code>.
        </p>
        <ObjectPrototypeHasOwnPropertySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectPrototypeHasOwnPropertyExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectPrototypeHasOwnPropertyDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Propiedad propia vs heredada</h4>
            <CodeBlock code={'const cuenta = { activa: true };\nconsole.log(cuenta.hasOwnProperty("activa"));   // true\nconsole.log(cuenta.hasOwnProperty("toString")); // false'} />
          </div>
          <div className="example-item">
            <h4>2. Uso con .call() en un objeto sin prototipo</h4>
            <CodeBlock code={'const raw = Object.create(null);\nraw.clave = 123;\nconsole.log(Object.prototype.hasOwnProperty.call(raw, "clave")); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamar raw.hasOwnProperty() en Object.create(null)</h4>
            <CodeBlock code={'const raw = Object.create(null);\n// raw.hasOwnProperty("clave"); // TypeError: raw.hasOwnProperty is not a function'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar obj.hasOwnProperty() en objetos con Object.create(null)</strong>
              Esos objetos no heredan de <code>Object.prototype</code>; preferí <code>Object.hasOwn(obj, prop)</code> o <code>Object.prototype.hasOwnProperty.call(obj, prop)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Sombreado por una propiedad propia llamada hasOwnProperty</strong>
              Si el objeto tiene una propiedad propia con ese nombre que no es función, llamarla directamente lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar true para propiedades heredadas</strong>
              Propiedades heredadas en la cadena de prototipos devuelven <code>false</code>.
            </div>
          </div>
        </div>

        <ObjectPrototypeHasOwnPropertyChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Verificación de propiedades en objetos estándar:</strong> comprobar si una clave existe directamente en un objeto literal o instancia.</li>
          <li><Briefcase size={14} /> <strong>Inspección segura con .call() o Object.hasOwn():</strong> evitar fallos cuando el objeto no hereda de <code>Object.prototype</code>.</li>
          <li><Briefcase size={14} /> <strong>Filtrado de claves en estructuras dinámicas:</strong> separar claves propias de propiedades heredadas del prototipo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectPrototypeHasOwnPropertyConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>obj.hasOwnProperty(prop)</code> es como <strong>preguntarle a un estuche por una llave usando una herramienta guardada en la tapa del estuche</strong>: funciona si el estuche tiene esa tapa estándar, pero si el estuche se fabricó sin tapa (<code>Object.create(null)</code>) o se puso un objeto encima de la tapa, conviene usar <code>Object.hasOwn()</code> o <code>.call()</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwnProperty" target="_blank" rel="noreferrer">
              Object.prototype.hasOwnProperty()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" target="_blank" rel="noreferrer">
              Object.hasOwn()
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
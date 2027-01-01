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
import "./ObjectHasOwnPage.css";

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
function HasOwnFlowNode({ data }) {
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

function HasOwnConceptNode({ data }) {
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

const nodeTypes = { hoFlow: HasOwnFlowNode, hoConcept: HasOwnConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_HAS_OWN_CASES = [
  {
    id: "OWN_PROP",
    tag: "PROPIEDAD PROPIA",
    title: 'Object.hasOwn(user, "rol")',
    code: 'const user = { rol: "admin" };\nconst res = Object.hasOwn(user, "rol"); // true',
    run: () => {
      const user = { rol: "admin" };
      const res = Object.hasOwn(user, "rol");
      return { has: res, label: "true (propiedad propia)", detail: 'Clave "rol" en user' };
    },
    note: 'Devuelve true porque "rol" pertenece directamente al objeto user y no viene del prototipo.',
  },
  {
    id: "INHERITED_PROP",
    tag: "PROPIEDAD HEREDADA",
    title: 'Object.hasOwn(user, "toString")',
    code: 'const user = { rol: "admin" };\nconst res = Object.hasOwn(user, "toString"); // false',
    run: () => {
      const user = { rol: "admin" };
      const res = Object.hasOwn(user, "toString");
      return { has: res, label: "false (heredada)", detail: '"toString" está en el prototipo' };
    },
    note: 'Caso clave: aunque "toString" es accesible en user, no es una propiedad propia, por lo que devuelve false.',
  },
  {
    id: "NULL_PROTO",
    tag: "OBJECT.CREATE(NULL)",
    title: 'Object.hasOwn(dic, "clave")',
    code: 'const dic = Object.create(null);\ndic.clave = 100;\nObject.hasOwn(dic, "clave"); // true',
    run: () => {
      const dic = Object.create(null);
      dic.clave = 100;
      const res = Object.hasOwn(dic, "clave");
      return { has: res, label: "true (sin Object.prototype)", detail: "Seguro en Object.create(null)" };
    },
    note: 'Caso clave: funciona en objetos creados con Object.create(null) que no heredan de Object.prototype.',
  },
  {
    id: "UNDEFINED_VAL",
    tag: "VALOR UNDEFINED",
    title: 'Object.hasOwn(obj, "vacio")',
    code: 'const obj = { vacio: undefined };\nObject.hasOwn(obj, "vacio"); // true',
    run: () => {
      const obj = { vacio: undefined };
      const res = Object.hasOwn(obj, "vacio");
      return { has: res, label: "true (valor undefined)", detail: "Existe como clave propia" };
    },
    note: "Una propiedad propia cuyo valor es undefined sigue existiendo como propiedad propia y devuelve true.",
  },
];

function ObjectHasOwnSimulator() {
  const [selectedId, setSelectedId] = useState("OWN_PROP");
  const [simResult, setSimResult] = useState(() => OBJECT_HAS_OWN_CASES[0].run());

  const current = OBJECT_HAS_OWN_CASES.find((c) => c.id === selectedId) || OBJECT_HAS_OWN_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_HAS_OWN_CASES.find((c) => c.id === id) || OBJECT_HAS_OWN_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("OWN_PROP");
  };

  const isOwn = !!simResult.has;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_HAS_OWN_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.hasOwn(obj, prop)</code>:
          </div>

          <div className="oho-cases-grid">
            {OBJECT_HAS_OWN_CASES.map((c) => {
              const preview = c.run();
              const own = !!preview.has;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oho-case-card ${selectedId === c.id ? "active" : ""} ${own ? "own" : "not-own"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oho-case-top">
                    <span>{c.tag}</span>
                    <span>{own ? "TRUE" : "FALSE"}</span>
                  </div>
                  <div className="oho-case-key">{c.title}</div>
                  <div className="oho-case-val">{preview.label}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Resultado: ${String(simResult.has)}`}
            />
          </div>

          <div className="oho-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${isOwn ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.hasOwn(object, property)</div>
          <div className="pop-return-value">{String(simResult.has)}</div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code>: <code>true</code> si es propiedad propia del objeto, o <code>false</code> si es heredada o inexistente, sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.hasOwn()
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
          <span className="state-value" style={{ fontSize: 10 }}>(obj, prop)</span>
          <span className="state-desc">Objeto y clave.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isOwn)}
            className={`state-value state-badge ${isOwn ? "oho-true" : "oho-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {String(isOwn)}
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
  { tag: "paso 1 · tomar objeto y nombre/símbolo de propiedad", line: 'const item = { id: 10 }; const clave = "id";' },
  { tag: "paso 2 · buscar solo en propiedades propias del objeto", line: "// No recorre la cadena de prototipos para dar true" },
  { tag: "paso 3 · evitar dependencia de Object.prototype", line: "// Funciona incluso si el objeto fue creado con Object.create(null)" },
  { tag: "paso 4 · retornar booleano", line: "const esPropia = Object.hasOwn(item, clave); // true" },
];

function ObjectHasOwnExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ho1", "ho2", "ho3", "ho4"];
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
      id: "ho1", type: "hoFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · OBJETO Y PROPIEDAD", title: "obj y prop", desc: "Recibe el objeto objetivo y la propiedad", color: "#38bdf8", state: stateOf("ho1") },
    },
    {
      id: "ho2", type: "hoFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SOLO PROPIAS", title: "Propiedad propia", desc: "Ignora propiedades heredadas del prototipo", color: "#fbbf24", state: stateOf("ho2") },
    },
    {
      id: "ho3", type: "hoFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · INVOCACIÓN ESTÁTICA", title: "Object.hasOwn()", desc: "Seguro con Object.create(null)", color: "#4ade80", state: stateOf("ho3") },
    },
    {
      id: "ho4", type: "hoFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO BOOLEANO", title: "true o false", desc: "No muta el objeto consultado", color: "#c084fc", state: stateOf("ho4") },
    },
  ];

  const edges = [
    ["ho1", "ho2", "verifica propiedad propia"],
    ["ho2", "ho3", "sin depender del prototipo"],
    ["ho3", "ho4", "devuelve boolean"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.hasOwn()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo comprueba Object.hasOwn()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.hasOwn() devuelve un boolean sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectHasOwnDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : 'Simular Object.hasOwn(obj, "prop")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">objeto consultado (intacto)</span>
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
          <span className="mut-arrow-label">Object.hasOwn()</span>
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.hasOwn() para ver su consulta sin mutar el objeto."}
        {phase === "running" && "⚙️ Verificando si la propiedad existe como propiedad propia…"}
        {phase === "done" && "✅ Listo: Object.hasOwn() devuelve true o false sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const obj = { a: 1 };\nconsole.log(Object.hasOwn(obj, "toString"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.hasOwn(obj, \"toString\")`?",
    hint: '"toString" es heredada del prototipo, no una propiedad propia de obj.',
    options: [
      { text: "false", correct: true, feedback: "✅ Object.hasOwn(obj, 'toString') devuelve false porque es una propiedad heredada, no propia." },
      { text: "true", correct: false, feedback: "❌ Devuelve false porque no es una propiedad propia de obj." },
      { text: '"function"', correct: false, feedback: "❌ Devuelve un boolean (false)." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`Object.hasOwn()` devuelve `false` para propiedades heredadas de la cadena de prototipos.",
  },
  {
    code: 'const mapLike = Object.create(null);\nmapLike.token = "abc";\nconsole.log(Object.hasOwn(mapLike, "token"));',
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.hasOwn(mapLike, \"token\")` en un objeto creado con `Object.create(null)`?",
    hint: "Object.hasOwn() es un método estático y funciona con objetos sin Object.prototype.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.hasOwn() funciona de forma segura con objetos creados con Object.create(null)." },
      { text: "Lanza TypeError: mapLike.hasOwnProperty is not a function", correct: false, feedback: "❌ Ese error ocurre al llamar mapLike.hasOwnProperty, no con Object.hasOwn(mapLike, ...)." },
      { text: "false", correct: false, feedback: "❌ 'token' sí es una propiedad propia de mapLike." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un boolean (true)." },
    ],
    explanation: "`Object.hasOwn()` funciona con objetos creados con `Object.create(null)` sin depender de `Object.prototype`.",
  },
  {
    code: 'const data = { valor: undefined };\nconsole.log(Object.hasOwn(data, "valor"));',
    question: "⚠️ Caso trampa: si una propiedad propia tiene el valor `undefined`, ¿qué devuelve `Object.hasOwn()`?",
    hint: "La propiedad existe en el objeto aunque su valor sea undefined.",
    options: [
      { text: "true", correct: true, feedback: "✅ Que el valor sea undefined no impide que sea una propiedad propia; devuelve true." },
      { text: "false", correct: false, feedback: "❌ Devuelve true porque la propiedad propia existe." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el boolean true." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`Object.hasOwn()` comprueba existencia como propiedad propia, incluso cuando el valor asignado es `undefined`.",
  },
  {
    code: "// ¿Qué devuelve Object.hasOwn(object, property)?",
    question: "¿Qué tipo de valor devuelve `Object.hasOwn()`?",
    hint: "Un booleano (true o false).",
    options: [
      { text: "Un boolean (true si es propiedad propia, false si no)", correct: true, feedback: "✅ Object.hasOwn() devuelve un boolean." },
      { text: "El valor de la propiedad si existe", correct: false, feedback: "❌ Devuelve true o false, no el valor de la propiedad." },
      { text: "El nombre de la propiedad", correct: false, feedback: "❌ Devuelve un boolean." },
      { text: "El objeto modificado", correct: false, feedback: "❌ No modifica ni devuelve el objeto." },
    ],
    explanation: "`Object.hasOwn()` devuelve `true` si la propiedad es propia del objeto y `false` en caso contrario.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.hasOwn() el objeto recibido?",
    question: "¿`Object.hasOwn()` modifica el objeto pasado como primer argumento?",
    hint: "No, no muta el objeto.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ Object.hasOwn() solo consulta si existe la propiedad propia y no muta el objeto." },
      { text: "Sí, agrega la propiedad si no existía", correct: false, feedback: "❌ No agrega propiedades ni muta el objeto." },
      { text: "Sí, elimina propiedades heredadas", correct: false, feedback: "❌ No altera el objeto ni su prototipo." },
      { text: "Solo muta objetos creados con Object.create(null)", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`Object.hasOwn()` no muta el objeto.",
  },
  {
    code: 'const persona = { nombre: "Ana" };\nconsole.log(Object.hasOwn(persona, "nombre"));',
    question: "¿Qué devuelve `Object.hasOwn(persona, \"nombre\")`?",
    hint: '"nombre" es una propiedad propia de persona.',
    options: [
      { text: "true", correct: true, feedback: "✅ 'nombre' es una propiedad propia de persona, por lo que devuelve true." },
      { text: "false", correct: false, feedback: "❌ 'nombre' sí está definida directamente en persona." },
      { text: '"Ana"', correct: false, feedback: "❌ Devuelve el boolean true, no el valor 'Ana'." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`Object.hasOwn(persona, \"nombre\")` devuelve `true`.",
  },
  {
    code: 'const persona = { nombre: "Ana" };\nconsole.log(Object.hasOwn(persona, "edad"));',
    question: "¿Qué devuelve `Object.hasOwn(persona, \"edad\")` cuando `edad` no existe en `persona` ni en su prototipo?",
    hint: "No existe como propiedad propia -> false.",
    options: [
      { text: "false", correct: true, feedback: "✅ Como 'edad' no es una propiedad propia de persona, devuelve false." },
      { text: "true", correct: false, feedback: "❌ Devuelve false cuando la propiedad no existe." },
      { text: "null", correct: false, feedback: "❌ Devuelve el boolean false." },
      { text: "Lanza ReferenceError", correct: false, feedback: "❌ Consultar una clave inexistente en un objeto devuelve false, no lanza ReferenceError." },
    ],
    explanation: "Si la propiedad no es propia del objeto, `Object.hasOwn()` devuelve `false`.",
  },
  {
    code: "// ¿Qué ventaja tiene Object.hasOwn() frente a obj.hasOwnProperty(prop)?",
    question: "¿Por qué suele preferirse `Object.hasOwn()` frente a `obj.hasOwnProperty(prop)`?",
    hint: "Funciona con Object.create(null) y evita problemas si el objeto sobrescribe hasOwnProperty.",
    options: [
      { text: "Funciona en Object.create(null) y no depende de que hasOwnProperty exista o no esté sobrescrito en el objeto", correct: true, feedback: "✅ Object.hasOwn() evita fallos con Object.create(null) o propiedades llamadas hasOwnProperty." },
      { text: "Porque Object.hasOwn() detecta propiedades heredadas y hasOwnProperty no", correct: false, feedback: "❌ Ninguno considera propiedades heredadas como propias; ambos buscan propiedades propias." },
      { text: "Porque Object.hasOwn() convierte valores a números", correct: false, feedback: "❌ No convierte valores a números." },
      { text: "Porque hasOwnProperty está prohibido en todos los objetos", correct: false, feedback: "❌ Sigue existiendo en Object.prototype, pero Object.hasOwn() es más seguro y directo." },
    ],
    explanation: "`Object.hasOwn()` es más seguro que `obj.hasOwnProperty()` ante `Object.create(null)` o si el objeto redefine `hasOwnProperty`.",
  },
  {
    code: 'const sym = Symbol("id");\nconst obj = { [sym]: 42 };\nconsole.log(Object.hasOwn(obj, sym));',
    question: "¿Puede `Object.hasOwn()` comprobar propiedades cuya clave es un `Symbol`?",
    hint: "Sí, admite claves de propiedad (incluidos Symbols).",
    options: [
      { text: "Sí, devuelve true si el objeto tiene esa clave Symbol como propiedad propia", correct: true, feedback: "✅ Object.hasOwn() soporta claves de tipo Symbol y devuelve true cuando es propiedad propia." },
      { text: "No, siempre devuelve false para Symbols", correct: false, feedback: "❌ Sí funciona con propiedades de clave Symbol." },
      { text: "Lanza TypeError con Symbols", correct: false, feedback: "❌ No lanza TypeError por usar un Symbol como clave." },
      { text: "Convierte el Symbol a 'undefined'", correct: false, feedback: "❌ Evalúa la clave Symbol directamente." },
    ],
    explanation: "`Object.hasOwn()` admite claves de propiedad, incluidos `Symbol`.",
  },
  {
    code: "// ¿Cuál es la diferencia principal entre 'prop' in obj y Object.hasOwn(obj, 'prop')?",
    question: "¿En qué se diferencian el operador `in` y `Object.hasOwn()`?",
    hint: "'in' revisa propiedades propias y heredadas; Object.hasOwn() revisa solo propiedades propias.",
    options: [
      { text: "'in' busca en propiedades propias y heredadas; Object.hasOwn() solo en propiedades propias", correct: true, feedback: "✅ 'in' devuelve true incluso si la propiedad está en el prototipo, mientras que Object.hasOwn() solo devuelve true para propiedades propias." },
      { text: "Object.hasOwn() busca en el prototipo y 'in' no", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "'in' muta el objeto y Object.hasOwn() no", correct: false, feedback: "❌ Ninguno muta el objeto." },
      { text: "No tienen ninguna diferencia", correct: false, feedback: "❌ Difieren en si consideran o no la cadena de prototipos." },
    ],
    explanation: "`in` consulta propiedades propias y heredadas; `Object.hasOwn()` verifica únicamente propiedades propias.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.hasOwn(): propiedades propias vs heredadas, Object.create(null), valores undefined y diferencias con 'in' y hasOwnProperty." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de prototipos, Object.create(null) o valores undefined que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.hasOwn() devuelve true solo si la propiedad es propia del objeto, sin mutarlo y de forma segura con Object.create(null)." };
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

function ObjectHasOwnChallenge() {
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
  objectHasOwn: {
    emoji: "🔑",
    title: "Object.hasOwn()",
    desc: "devuelve true si la propiedad es propia del objeto (no heredada); seguro con Object.create(null)",
    color: "#38bdf8",
    code: 'Object.hasOwn({ a: 1 }, "a"); // true\nObject.hasOwn({ a: 1 }, "toString"); // false',
    role: "Centro de esta página: método estático para comprobar propiedades propias de forma segura.",
    extremo: "PROPIEDAD PROPIA",
    accion: "COMPRUEBA CLAVE PROPIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  hasOwnPropComp: {
    emoji: "🛡️",
    title: "Object.prototype.hasOwnProperty()",
    desc: "método heredado de prototipo; falla en Object.create(null) o si se sobrescribe",
    color: "#4ade80",
    code: 'Object.prototype.hasOwnProperty.call(obj, "a");',
    role: "Alternativa histórica en Object.prototype que Object.hasOwn() reemplaza de forma más segura y directa.",
    extremo: "PROTOTIPO OBJECT",
    accion: "COMPRUEBA PROPIA (PROT.)",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  inOperatorComp: {
    emoji: "🧭",
    title: "Operador in",
    desc: "devuelve true si la propiedad existe en el objeto o en su cadena de prototipos",
    color: "#fbbf24",
    code: '"toString" in {}; // true',
    role: "Incluye propiedades heredadas del prototipo a diferencia de Object.hasOwn().",
    extremo: "CADENA DE PROTOTIPOS",
    accion: "PROPIAS + HEREDADAS",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  nullProtoComp: {
    emoji: "🕳️",
    title: "Object.create(null)",
    desc: "objeto sin prototipo heredado de Object.prototype",
    color: "#c084fc",
    code: "const dict = Object.create(null);",
    role: "Caso en el que Object.hasOwn() brilla porque no necesita hasOwnProperty en el prototipo del objeto.",
    extremo: "SIN PROTOTIPO",
    accion: "DICCIONARIO PURO",
    retorno: "Objeto sin proto",
    muta: "NO",
    costo: "—",
  },
};

function ObjectHasOwnConceptMap() {
  const [selected, setSelected] = useState("objectHasOwn");

  const positions = {
    objectHasOwn: { x: 330, y: 170 },
    hasOwnPropComp: { x: 40, y: 20 },
    inOperatorComp: { x: 620, y: 20 },
    nullProtoComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "hoConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-hp", target: "hasOwnPropComp", sh: "l", th: "b", label: "alternativa segura", color: "#4ade80", animated: true },
    { id: "e-in", target: "inOperatorComp", sh: "r", th: "b", label: "propias vs prototipo", color: "#fbbf24" },
    { id: "e-np", target: "nullProtoComp", sh: "b", th: "t", label: "soporta sin prototipo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectHasOwn",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectHasOwn" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-hasown") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-hasown", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.hasOwn() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectHasOwnPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔑</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.hasOwn()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.hasOwn()</code> devuelve <code>true</code> si el objeto especificado tiene la propiedad indicada como propiedad propia. Si la propiedad es heredada o no existe, el método devuelve <code>false</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> diseñado para comprobar de forma segura si una clave pertenece directamente al objeto (y no a su cadena de prototipos), incluso en objetos creados con <code>Object.create(null)</code>.
        </p>
        <CodeBlock code={'const user = { id: 1 };\nconsole.log(Object.hasOwn(user, "id"));       // true\nconsole.log(Object.hasOwn(user, "toString")); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Distinguir propiedades propias de propiedades heredadas del prototipo</li>
          <li>Inspeccionar objetos creados con <code>Object.create(null)</code> sin depender de <code>Object.prototype.hasOwnProperty</code></li>
          <li>Evitar errores cuando un objeto define o sobrescribe una propiedad llamada <code>hasOwnProperty</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe dos argumentos: el objeto a consultar (<code>object</code>) y la propiedad a verificar (<code>property</code>). Evalúa si la propiedad existe directamente en el objeto (sin subir a la cadena de prototipos para considerarla propia) y devuelve <code>true</code> o <code>false</code> sin mutar el objeto.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>object</code>, <code>property</code></p>
            <p className="param-note">
              El objeto en el que se busca y el nombre o <code>Symbol</code> de la propiedad a comprobar.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si el objeto tiene la propiedad como propiedad propia; de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.hasOwn()</code> con propiedades propias, heredadas (<code>toString</code>), <code>Object.create(null)</code> y claves con valor <code>undefined</code>.
        </p>
        <ObjectHasOwnSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectHasOwnExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectHasOwnDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Propiedad propia vs propiedad heredada</h4>
            <CodeBlock code={'const producto = { nombre: "Teclado" };\nconsole.log(Object.hasOwn(producto, "nombre"));   // true\nconsole.log(Object.hasOwn(producto, "toString")); // false'} />
          </div>
          <div className="example-item">
            <h4>2. Objeto sin prototipo (Object.create(null))</h4>
            <CodeBlock code={'const mapa = Object.create(null);\nmapa.activo = true;\nconsole.log(Object.hasOwn(mapa, "activo")); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir propiedad heredada o valor undefined</h4>
            <CodeBlock code={'const estado = { error: undefined };\nconsole.log(Object.hasOwn(estado, "error"));    // true (existe como propia)\nconsole.log(Object.hasOwn(estado, "toString")); // false (heredada)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar propiedades heredadas como propias</strong>
              Propiedades como <code>toString</code> o <code>valueOf</code> en un objeto normal no son propias; <code>Object.hasOwn()</code> devuelve <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar obj.hasOwnProperty() en objetos con Object.create(null)</strong>
              En objetos sin prototipo, <code>obj.hasOwnProperty</code> no existe; <code>Object.hasOwn(obj, prop)</code> sí funciona de forma segura.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que valor undefined equivale a propiedad inexistente</strong>
              Si la clave fue definida en el objeto con valor <code>undefined</code>, <code>Object.hasOwn()</code> devuelve <code>true</code>.
            </div>
          </div>
        </div>

        <ObjectHasOwnChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Diccionarios y mapas en objetos:</strong> verificar claves propias con seguridad incluso sobre <code>Object.create(null)</code>.</li>
          <li><Briefcase size={14} /> <strong>Validación de payloads o configuraciones:</strong> comprobar si un objeto incluye campos propios antes de leerlos.</li>
          <li><Briefcase size={14} /> <strong>Recorridos o filtros de claves:</strong> separar propiedades propias de propiedades heredadas del prototipo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectHasOwnConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.hasOwn()</code> es como <strong>revisar si una llave está guardada dentro de tu propia caja</strong> y no en el estante compartido de la familia, pudiendo revisar tu caja incluso si no tiene estante heredado (<code>Object.create(null)</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/hasOwn" target="_blank" rel="noreferrer">
              Object.hasOwn()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.hasown)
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
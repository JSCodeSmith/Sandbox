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
import "./ObjectDefinePropertyPage.css";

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
function DefinePropFlowNode({ data }) {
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

function DefinePropConceptNode({ data }) {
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

const nodeTypes = { odpFlow: DefinePropFlowNode, odpConcept: DefinePropConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_DEFINE_PROP_CASES = [
  {
    id: "DEFAULT_FALSE_TRAP",
    tag: "TRAMPA POR DEFECTO",
    title: "Atributos omitidos quedan en false",
    code: "const cfg = {};\nObject.defineProperty(cfg, 'codigo', { value: 'A1' });\nconst desc = Object.getOwnPropertyDescriptor(cfg, 'codigo');\n// writable: false, enumerable: false, configurable: false",
    run: () => {
      const cfg = {};
      Object.defineProperty(cfg, "codigo", { value: "A1" });
      const desc = Object.getOwnPropertyDescriptor(cfg, "codigo");
      return {
        trap: true,
        value: `w:${String(desc.writable)} e:${String(desc.enumerable)} c:${String(desc.configurable)}`,
        detail: "Por defecto: false",
      };
    },
    note: "Caso trampa: al definir una propiedad nueva con Object.defineProperty(), los atributos booleanos omitidos (writable, enumerable, configurable) valen false por defecto.",
  },
  {
    id: "ACCESSOR_GETTER",
    tag: "DESCRIPTOR DE ACCESO",
    title: "Propiedad calculada con get",
    code: "const prod = { precio: 100, cant: 3 };\nObject.defineProperty(prod, 'total', {\n  get() { return this.precio * this.cant; },\n  enumerable: true,\n});\nprod.total; // 300",
    run: () => {
      const prod = { precio: 100, cant: 3 };
      Object.defineProperty(prod, "total", {
        get() {
          return this.precio * this.cant;
        },
        enumerable: true,
      });
      return {
        trap: false,
        value: `total: ${String(prod.total)}`,
        detail: "Getter evaluado al leer",
      };
    },
    note: "Un descriptor de acceso define get y/o set en lugar de value/writable, ejecutando la función al leer o asignar la propiedad.",
  },
  {
    id: "STRICT_WRITABLE_FALSE_TRAP",
    tag: "STRICT MODE -> TYPEERROR",
    title: "Reasignar propiedad con writable: false",
    code: "'use strict';\nconst o = {};\nObject.defineProperty(o, 'fijo', { value: 10, writable: false });\no.fijo = 20; // TypeError en strict mode",
    run: () => {
      const o = {};
      Object.defineProperty(o, "fijo", { value: 10, writable: false });
      let errName = "Sin error";
      try {
        o.fijo = 20;
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} | fijo: ${String(o.fijo)}`,
        detail: "No escribible bloquea cambio",
      };
    },
    note: "Caso trampa: en modo estricto, intentar reasignar una propiedad con writable: false lanza TypeError.",
  },
  {
    id: "MIXED_DESCRIPTOR_TRAP",
    tag: "DESCRIPTOR MIXTO -> TYPEERROR",
    title: "Mezclar value y get en el mismo descriptor",
    code: "const o = {};\nObject.defineProperty(o, 'x', {\n  value: 1,\n  get() { return 2; }, // TypeError: no puede ser de datos y acceso a la vez\n});",
    run: () => {
      const o = {};
      let errName = "Sin error";
      try {
        Object.defineProperty(o, "x", {
          value: 1,
          get() {
            return 2;
          },
        });
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} (datos y acceso excluyentes)`,
        detail: "Descriptor inválido",
      };
    },
    note: "Caso trampa: un descriptor es de datos (value/writable) o de acceso (get/set); incluir ambos en el mismo descriptor lanza TypeError.",
  },
];

function ObjectDefinePropertySimulator() {
  const [selectedId, setSelectedId] = useState("DEFAULT_FALSE_TRAP");
  const [simResult, setSimResult] = useState(() => OBJECT_DEFINE_PROP_CASES[0].run());

  const current = OBJECT_DEFINE_PROP_CASES.find((c) => c.id === selectedId) || OBJECT_DEFINE_PROP_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_DEFINE_PROP_CASES.find((c) => c.id === id) || OBJECT_DEFINE_PROP_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("DEFAULT_FALSE_TRAP");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_DEFINE_PROP_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.defineProperty(obj, prop, descriptor)</code>:
          </div>

          <div className="odp-cases-grid">
            {OBJECT_DEFINE_PROP_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`odp-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "def"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="odp-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "DEFINE"}</span>
                  </div>
                  <div className="odp-case-key">{c.title}</div>
                  <div className="odp-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="odp-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.defineProperty()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 15 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Define o modifica la propiedad en <code>obj</code> y devuelve el mismo objeto (<code>=== obj</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.defineProperty()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>=== obj</span>
          <span className="state-desc">Misma referencia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(obj, prop, desc)</span>
          <span className="state-desc">3 parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "odp-trap" : "odp-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Definida"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Define en obj.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto, clave y descriptor", line: "const usuario = {};\nconst desc = { value: 'Josue', enumerable: true };" },
  { tag: "paso 2 · validar descriptor y extensibilidad", line: "// Verifica que no mezcle datos (value/writable) y acceso (get/set)" },
  { tag: "paso 3 · aplicar atributos (false por defecto)", line: "// Si es propiedad nueva, writable, enumerable y configurable quedan en false si se omiten" },
  { tag: "paso 4 · mutar obj y devolver su referencia", line: "const res = Object.defineProperty(usuario, 'nombre', desc); // res === usuario" },
];

function ObjectDefinePropertyExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["dp1", "dp2", "dp3", "dp4"];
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
      id: "dp1", type: "odpFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTOS", title: "(obj, prop, desc)", desc: "Recibe objeto destino, nombre/Symbol de propiedad y descriptor", color: "#38bdf8", state: stateOf("dp1") },
    },
    {
      id: "dp2", type: "odpFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDACIÓN", title: "Descriptor válido", desc: "Comprueba reglas de datos vs acceso y extensibilidad", color: "#fbbf24", state: stateOf("dp2") },
    },
    {
      id: "dp3", type: "odpFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ATRIBUTOS", title: "Aplica descriptor", desc: "Omisiones en propiedad nueva quedan en false por defecto", color: "#4ade80", state: stateOf("dp3") },
    },
    {
      id: "dp4", type: "odpFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Muta obj en el lugar y devuelve === obj", color: "#c084fc", state: stateOf("dp4") },
    },
  ];

  const edges = [
    ["dp1", "dp2", "valida reglas"],
    ["dp2", "dp3", "fija atributos"],
    ["dp3", "dp4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.defineProperty()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.defineProperty()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.defineProperty() muta obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE DEFINICIÓN EN EL OBJETO
   ══════════════════════════════════════════════ */
function ObjectDefinePropertyDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Definiendo…" : "Simular Object.defineProperty()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 OBJETO</span>
            <span className="mut-side-title">obj (mutado en el lugar)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                {done ? "Propiedad definida con descriptor" : "Propiedad pendiente"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">defineProperty()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🎛️ MISMA REF" : "⏳ APLICANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "=== obj" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.defineProperty() para ver que define/modifica la propiedad en obj y devuelve la misma referencia."}
        {phase === "running" && "⚙️ Aplicando descriptor sobre la propiedad…"}
        {phase === "done" && "✅ Listo: la propiedad quedó definida/modificada en obj y se devolvió la misma referencia."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = {};\nObject.defineProperty(obj, 'secreto', { value: 42 });\nconsole.log(Object.keys(obj));",
    question: "⚠️ Caso trampa: al crear `'secreto'` con `{ value: 42 }` sin indicar `enumerable`, ¿qué imprime `Object.keys(obj)`?",
    hint: "En Object.defineProperty(), enumerable es false por defecto en propiedades nuevas, por lo que Object.keys() no la incluye.",
    options: [
      { text: "[] (enumerable es false por defecto)", correct: true, feedback: "✅ Por defecto, enumerable es false al definir una propiedad nueva con Object.defineProperty(), así que Object.keys(obj) devuelve []." },
      { text: "['secreto']", correct: false, feedback: "❌ Caso trampa: a diferencia de obj.secreto = 42, Object.defineProperty() deja enumerable en false por defecto." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Definir 'secreto' con { value: 42 } es válido." },
      { text: "[42]", correct: false, feedback: "❌ Object.keys() devuelve claves enumerables, no valores." },
    ],
    explanation: "`Object.defineProperty()` fija `writable`, `enumerable` y `configurable` en `false` por defecto cuando se crea una propiedad nueva.",
  },
  {
    code: "'use strict';\nconst obj = {};\nObject.defineProperty(obj, 'pi', { value: 3.14 });\nobj.pi = 3;",
    question: "⚠️ Caso trampa: como `writable` queda en `false` por defecto, ¿qué ocurre al asignar `obj.pi = 3` en modo estricto?",
    hint: "Una propiedad con writable: false no puede reasignarse; en strict mode lanza TypeError.",
    options: [
      { text: "Lanza TypeError y obj.pi sigue valiendo 3.14", correct: true, feedback: "✅ Al omitir writable, vale false por defecto; intentar reasignarla en modo estricto lanza TypeError." },
      { text: "Cambia obj.pi a 3", correct: false, feedback: "❌ writable es false por defecto, por lo que no se puede reasignar." },
      { text: "Elimina la propiedad 'pi'", correct: false, feedback: "❌ No elimina la propiedad; lanza TypeError en strict mode." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
    ],
    explanation: "Sin `writable: true`, la propiedad de datos es de solo lectura y reasignarla en modo estricto lanza `TypeError`.",
  },
  {
    code: "const original = {};\nconst res = Object.defineProperty(original, 'x', { value: 1 });\nconsole.log(res === original);",
    question: "¿Qué imprime `console.log(res === original)`?",
    hint: "Object.defineProperty() muta el objeto recibido y devuelve la misma referencia.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.defineProperty() devuelve el mismo objeto recibido (res === original es true)." },
      { text: "false", correct: false, feedback: "❌ No crea un objeto nuevo; devuelve el mismo objeto original." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto recibido." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve la misma referencia." },
    ],
    explanation: "`Object.defineProperty()` modifica `obj` en el lugar y retorna exactamente esa misma referencia.",
  },
  {
    code: "const obj = {};\nObject.defineProperty(obj, 'combo', {\n  value: 1,\n  get() { return 2; },\n});",
    question: "⚠️ Caso trampa: ¿qué sucede al pasar `value` y `get` juntos en el mismo descriptor?",
    hint: "Un descriptor es de datos (value/writable) o de acceso (get/set); mezclarlos lanza TypeError.",
    options: [
      { text: "Lanza TypeError (no puede ser descriptor de datos y de acceso a la vez)", correct: true, feedback: "✅ Un descriptor no puede combinar atributos de datos (value/writable) con atributos de acceso (get/set); lanza TypeError." },
      { text: "Usa get() y descarta value", correct: false, feedback: "❌ No descarta value; lanza TypeError." },
      { text: "Usa value y descarta get()", correct: false, feedback: "❌ Lanza TypeError al detectar un descriptor mixto." },
      { text: "Crea dos propiedades", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Un descriptor de propiedad debe ser de datos (`value`/`writable`) o de acceso (`get`/`set`), nunca ambos a la vez.",
  },
  {
    code: "const persona = { nombre: 'Ana', apellido: 'Ruiz' };\nObject.defineProperty(persona, 'nombreCompleto', {\n  get() { return `${this.nombre} ${this.apellido}`; },\n});\nconsole.log(persona.nombreCompleto);",
    question: "¿Qué imprime `console.log(persona.nombreCompleto)`?",
    hint: "El getter se ejecuta al acceder a persona.nombreCompleto.",
    options: [
      { text: "'Ana Ruiz'", correct: true, feedback: "✅ Al leer persona.nombreCompleto se invoca el getter y devuelve 'Ana Ruiz'." },
      { text: "undefined", correct: false, feedback: "❌ El getter devuelve el nombre y apellido concatenados." },
      { text: "[Function: get]", correct: false, feedback: "❌ Acceder a la propiedad invoca al getter y devuelve su resultado, no la función." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un descriptor de acceso válido." },
    ],
    explanation: "Los descriptores de acceso con `get` evalúan la función cuando se lee la propiedad.",
  },
  {
    code: "// ¿Cuántos argumentos recibe Object.defineProperty()?",
    question: "¿Cuáles son los 3 argumentos de `Object.defineProperty()`?",
    hint: "(obj, prop, descriptor).",
    options: [
      { text: "obj (objeto), prop (nombre o Symbol de propiedad) y descriptor", correct: true, feedback: "✅ La firma es Object.defineProperty(obj, prop, descriptor)." },
      { text: "prop, obj y un valor por defecto", correct: false, feedback: "❌ El orden es (obj, prop, descriptor)." },
      { text: "obj y un arreglo de claves", correct: false, feedback: "❌ Recibe el objeto, la propiedad y el objeto descriptor." },
      { text: "Solo obj y descriptor", correct: false, feedback: "❌ Requiere indicar la propiedad prop como segundo argumento." },
    ],
    explanation: "`Object.defineProperty()` recibe `(obj, prop, descriptor)`.",
  },
  {
    code: "'use strict';\nconst obj = {};\nObject.defineProperty(obj, 'id', { value: 1, configurable: false });\ndelete obj.id;",
    question: "⚠️ Caso trampa: si una propiedad tiene `configurable: false`, ¿qué pasa al intentar `delete obj.id` en modo estricto?",
    hint: "configurable: false impide eliminar o reconfigurar la propiedad; en strict mode lanza TypeError.",
    options: [
      { text: "Lanza TypeError y no elimina 'id'", correct: true, feedback: "✅ Una propiedad con configurable: false no puede borrarse; en modo estricto lanza TypeError." },
      { text: "Elimina 'id' y devuelve true", correct: false, feedback: "❌ configurable: false impide eliminar la propiedad." },
      { text: "Convierte 'id' en undefined", correct: false, feedback: "❌ No asigna undefined; lanza TypeError en strict mode." },
      { text: "Devuelve false sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
    ],
    explanation: "`configurable: false` impide eliminar la propiedad o cambiar su configurabilidad/enumerabilidad.",
  },
  {
    code: "// ¿Qué método devuelve el descriptor de una propiedad propia de un objeto?",
    question: "¿Qué método estático de `Object` permite inspeccionar el descriptor de una propiedad propia?",
    hint: "Object.getOwnPropertyDescriptor().",
    options: [
      { text: "Object.getOwnPropertyDescriptor()", correct: true, feedback: "✅ Object.getOwnPropertyDescriptor(obj, prop) devuelve el descriptor de la propiedad propia indicada." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() solo devuelve nombres de propiedades enumerables." },
      { text: "Object.entries()", correct: false, feedback: "❌ Object.entries() devuelve pares [clave, valor]." },
      { text: "Object.isFrozen()", correct: false, feedback: "❌ Object.isFrozen() comprueba si el objeto está congelado." },
    ],
    explanation: "`Object.getOwnPropertyDescriptor()` obtiene el descriptor de una propiedad propia.",
  },
  {
    code: "// ¿Qué método permite definir o modificar múltiples propiedades a la vez con descriptores?",
    question: "¿Qué método estático define varias propiedades con descriptores en un objeto?",
    hint: "Object.defineProperties().",
    options: [
      { text: "Object.defineProperties()", correct: true, feedback: "✅ Object.defineProperties(obj, props) define o modifica múltiples propiedades a la vez usando descriptores." },
      { text: "Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades normales mediante asignación, no con descriptores arbitrarios." },
      { text: "Object.seal()", correct: false, feedback: "❌ Object.seal() sella el objeto." },
      { text: "Object.values()", correct: false, feedback: "❌ Object.values() devuelve los valores propios enumerables." },
    ],
    explanation: "`Object.defineProperties()` define o modifica múltiples propiedades con descriptores.",
  },
  {
    code: "// ¿Qué ocurre si obj no es extensible y se intenta definir una propiedad NUEVA con Object.defineProperty()?",
    question: "Si `obj` no es extensible (`Object.isExtensible(obj) === false`) y no tiene la propiedad `'nueva'`, ¿qué hace `Object.defineProperty(obj, 'nueva', { value: 1 })`?",
    hint: "No se pueden agregar propiedades nuevas a un objeto no extensible; lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Agregar una propiedad nueva a un objeto no extensible lanza TypeError." },
      { text: "Agrega 'nueva' ignorando la extensibilidad", correct: false, feedback: "❌ Un objeto no extensible no acepta propiedades nuevas." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Vuelve extensible al objeto", correct: false, feedback: "❌ La no extensibilidad no se revierte." },
    ],
    explanation: "Definir una propiedad nueva en un objeto no extensible lanza `TypeError`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.defineProperty(): valores por defecto en false, descriptores de datos vs acceso, strict mode y mutación en el lugar." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de valores por defecto en false, descriptores mixtos o strict mode que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.defineProperty() define/modifica propiedades en obj y deja writable, enumerable y configurable en false por defecto." };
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

function ObjectDefinePropertyChallenge() {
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
  defineProperty: {
    emoji: "🎛️",
    title: "Object.defineProperty()",
    desc: "define o modifica una propiedad directamente sobre un objeto mediante un descriptor y devuelve la misma referencia",
    color: "#38bdf8",
    code: "Object.defineProperty(obj, 'id', { value: 1, enumerable: true });",
    role: "Centro de esta página: método estático para controlar atributos de una propiedad específica en un objeto.",
    extremo: "PROPIEDAD INDIVIDUAL",
    accion: "DEFINE / MODIFICA",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(1)",
  },
  definePropsComp: {
    emoji: "📚",
    title: "Object.defineProperties()",
    desc: "define o modifica múltiples propiedades a la vez en un objeto usando un mapa de descriptores",
    color: "#4ade80",
    code: "Object.defineProperties(obj, { a: { value: 1 }, b: { value: 2 } });",
    role: "Extiende la misma lógica de descriptores a varias propiedades en una sola llamada.",
    extremo: "MÚLTIPLES PROPIEDADES",
    accion: "DEFINE VARIAS",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(propiedades)",
  },
  getOwnDescComp: {
    emoji: "🔎",
    title: "Object.getOwnPropertyDescriptor()",
    desc: "obtiene el descriptor de una propiedad propia de un objeto",
    color: "#fbbf24",
    code: "Object.getOwnPropertyDescriptor(obj, 'id');",
    role: "Permite inspeccionar value, writable, enumerable, configurable, get o set de una propiedad propia.",
    extremo: "INSPECCIÓN",
    accion: "LEE DESCRIPTOR",
    retorno: "Descriptor | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  objectCreateComp: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto con el prototipo indicado y descriptores de propiedades opcionales",
    color: "#c084fc",
    code: "Object.create(Object.prototype, { x: { value: 10, enumerable: true } });",
    role: "Permite definir propiedades con descriptores al instanciar un objeto nuevo.",
    extremo: "CREACIÓN DE OBJETO",
    accion: "CREA CON DESCRIPTORES",
    retorno: "Nuevo Object",
    muta: "NO (crea uno nuevo)",
    costo: "O(propiedades)",
  },
};

function ObjectDefinePropertyConceptMap() {
  const [selected, setSelected] = useState("defineProperty");

  const positions = {
    defineProperty: { x: 330, y: 170 },
    definePropsComp: { x: 40, y: 20 },
    getOwnDescComp: { x: 620, y: 20 },
    objectCreateComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "odpConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-dps", target: "definePropsComp", sh: "l", th: "b", label: "versión múltiple", color: "#4ade80", animated: true },
    { id: "e-god", target: "getOwnDescComp", sh: "r", th: "b", label: "inspecciona descriptor", color: "#fbbf24" },
    { id: "e-oc", target: "objectCreateComp", sh: "b", th: "t", label: "crea con descriptores", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "defineProperty",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "defineProperty" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-define-property") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-define-property", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.defineProperty() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectDefinePropertyPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🎛️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.defineProperty()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.defineProperty()</code> define una propiedad nueva directamente sobre un objeto, o modifica una propiedad existente sobre el objeto, y devuelve el objeto.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que crea o modifica una propiedad en un objeto mediante un descriptor de datos (<code>value</code>, <code>writable</code>) o de acceso (<code>get</code>, <code>set</code>), junto con <code>enumerable</code> y <code>configurable</code>, mutando el objeto y devolviendo la misma referencia.
        </p>
        <CodeBlock code={"const config = {};\nObject.defineProperty(config, 'modo', {\n  value: 'estricto',\n  enumerable: true,\n});\nconsole.log(config.modo); // 'estricto'"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Crear propiedades no enumerables (para que no aparezcan en <code>Object.keys()</code> ni <code>for...in</code>)</li>
          <li>Definir propiedades de solo lectura (<code>writable: false</code>) o no eliminables (<code>configurable: false</code>)</li>
          <li>Agregar propiedades calculadas o interceptadas mediante <code>get</code> y <code>set</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>(obj, prop, descriptor)</code>. Si la propiedad no existe y los atributos del descriptor se omiten, <code>writable</code>, <code>enumerable</code> y <code>configurable</code> toman <code>false</code> por defecto. Si la propiedad ya existe, actualiza los atributos indicados en el descriptor (siempre que las restricciones de configuración/escritura previas lo permitan). No puede combinarse un descriptor de datos con uno de acceso en el mismo objeto descriptor, y muta <code>obj</code> devolviendo la misma referencia.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj, prop, descriptor</code></p>
            <p className="param-note">
              <code>obj</code>: objeto objetivo. <code>prop</code>: string o <code>Symbol</code>. <code>descriptor</code>: objeto con atributos de datos o acceso.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              El mismo objeto pasado a la función (<code>=== obj</code>).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá los valores por defecto en <code>false</code>, un descriptor de acceso con <code>get</code>, el error en <code>strict mode</code> al reasignar <code>writable: false</code> y el error al mezclar <code>value</code> y <code>get</code>.
        </p>
        <ObjectDefinePropertySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectDefinePropertyExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de definición en el objeto</h3>
        <ObjectDefinePropertyDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Definir una propiedad enumerable y escribible</h4>
            <CodeBlock code={"const item = {};\nObject.defineProperty(item, 'cantidad', {\n  value: 5,\n  writable: true,\n  enumerable: true,\n  configurable: true,\n});\nconsole.log(item.cantidad); // 5"} />
          </div>
          <div className="example-item">
            <h4>2. Definir un getter con descriptor de acceso</h4>
            <CodeBlock code={"const rect = { ancho: 4, alto: 5 };\nObject.defineProperty(rect, 'area', {\n  get() { return this.ancho * this.alto; },\n});\nconsole.log(rect.area); // 20"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: atributos omitidos quedan en false</h4>
            <CodeBlock code={"const o = {};\nObject.defineProperty(o, 'oculta', { value: 123 });\nconsole.log(Object.keys(o)); // []"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que writable, enumerable o configurable sean true por defecto</strong>
              Al crear una propiedad nueva con <code>Object.defineProperty()</code>, los atributos omitidos valen <code>false</code> por defecto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Mezclar value/writable con get/set en el mismo descriptor</strong>
              Un descriptor es de datos o de acceso; incluir ambos en el mismo descriptor lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Reasignar o borrar en strict mode una propiedad no escribible o no configurable</strong>
              Intentar modificar una propiedad con <code>writable: false</code> o eliminar/reconfigurar una con <code>configurable: false</code> lanza <code>TypeError</code> en modo estricto.
            </div>
          </div>
        </div>

        <ObjectDefinePropertyChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Metadatos o propiedades ocultas:</strong> agregar propiedades no enumerables que no contaminen <code>Object.keys()</code>.</li>
          <li><Briefcase size={14} /> <strong>Propiedades derivadas o de solo lectura:</strong> exponer valores calculados mediante <code>get</code> o fijar valores no escribibles.</li>
          <li><Briefcase size={14} /> <strong>Configuración fina de descriptores:</strong> controlar con precisión <code>writable</code>, <code>enumerable</code> y <code>configurable</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectDefinePropertyConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.defineProperty()</code> es como <strong>instalar una cerradura y etiqueta personalizada en un cajón concreto</strong>: decidís si se puede abrir para cambiar el contenido (<code>writable</code>), si se ve en el inventario general (<code>enumerable</code>), si se puede sacar o rearmar el cajón (<code>configurable</code>), o si al abrirlo calcula algo en el momento (<code>get</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperty" target="_blank" rel="noreferrer">
              Object.defineProperty()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.defineproperty)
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
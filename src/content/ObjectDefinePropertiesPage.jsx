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
import "./ObjectDefinePropertiesPage.css";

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
function DefinePropsFlowNode({ data }) {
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

function DefinePropsConceptNode({ data }) {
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

const nodeTypes = { odpsFlow: DefinePropsFlowNode, odpsConcept: DefinePropsConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_DEFINE_PROPS_CASES = [
  {
    id: "MULTI_DEFINE_OK",
    tag: "MÚLTIPLES PROPIEDADES",
    title: "Definir varias propiedades a la vez",
    code: "const item = {};\nObject.defineProperties(item, {\n  nombre: { value: 'Teclado', enumerable: true, writable: true },\n  precio: { value: 120, enumerable: true },\n  etiqueta: { get() { return `${this.nombre} ($${this.precio})`; }, enumerable: true },\n});\nitem.etiqueta; // 'Teclado ($120)'",
    run: () => {
      const item = {};
      Object.defineProperties(item, {
        nombre: { value: "Teclado", enumerable: true, writable: true },
        precio: { value: 120, enumerable: true },
        etiqueta: {
          get() {
            return `${this.nombre} ($${this.precio})`;
          },
          enumerable: true,
        },
      });
      return {
        trap: false,
        value: `etiqueta: "${String(item.etiqueta)}" | keys: ${JSON.stringify(Object.keys(item))}`,
        detail: "3 propiedades definidas",
      };
    },
    note: "Object.defineProperties() aplica cada descriptor de props sobre obj en el lugar y devuelve la misma referencia.",
  },
  {
    id: "DEFAULT_FALSE_MULTI_TRAP",
    tag: "TRAMPA POR DEFECTO",
    title: "Atributos omitidos quedan en false",
    code: "const obj = {};\nObject.defineProperties(obj, {\n  a: { value: 1 },\n  b: { value: 2, enumerable: true },\n});\n// 'a' no es enumerable; 'b' sí lo es",
    run: () => {
      const obj = {};
      Object.defineProperties(obj, {
        a: { value: 1 },
        b: { value: 2, enumerable: true },
      });
      return {
        trap: true,
        value: `keys: ${JSON.stringify(Object.keys(obj))} | a: ${String(obj.a)}`,
        detail: "Omisiones quedan en false",
      };
    },
    note: "Caso trampa: en cada propiedad nueva definida con Object.defineProperties(), writable, enumerable y configurable valen false por defecto si se omiten.",
  },
  {
    id: "PARTIAL_MUTATION_ERROR_TRAP",
    tag: "ERROR EN LOTE -> TYPEERROR",
    title: "Si un descriptor falla, lanza TypeError",
    code: "const target = {};\ntry {\n  Object.defineProperties(target, {\n    ok: { value: 1, enumerable: true },\n    malo: { value: 2, get() { return 3; } }, // TypeError\n  });\n} catch (e) { /* e.name === 'TypeError' */ }",
    run: () => {
      const target = {};
      let errName = "Sin error";
      try {
        Object.defineProperties(target, {
          ok: { value: 1, enumerable: true },
          malo: {
            value: 2,
            get() {
              return 3;
            },
          },
        });
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} | target.ok antes del fallo: ${String(target.ok)}`,
        detail: "Lanza TypeError en lote",
      };
    },
    note: "Caso trampa: si algún descriptor es inválido, se lanza TypeError y las propiedades anteriores ya aplicadas pueden quedar en obj.",
  },
  {
    id: "SYMBOL_KEY_IN_PROPS_TRAP",
    tag: "CLAVE SYMBOL EN PROPS",
    title: "Object.defineProperties() lee claves string de props",
    code: "const sym = Symbol('id');\nconst obj = {};\nObject.defineProperties(obj, { [sym]: { value: 99, enumerable: true } });\n// Las claves Symbol en 'props' no son enumerables como string y no se definen",
    run: () => {
      const sym = Symbol("id");
      const obj = {};
      Object.defineProperties(obj, { [sym]: { value: 99, enumerable: true } });
      return {
        trap: true,
        value: `hasOwn sym: ${String(Object.prototype.hasOwnProperty.call(obj, sym))}`,
        detail: "Claves Symbol ignoradas en props",
      };
    },
    note: "Caso trampa: Object.defineProperties() recorre las claves string enumerables propias de props; una clave Symbol en props no se define.",
  },
];

function ObjectDefinePropertiesSimulator() {
  const [selectedId, setSelectedId] = useState("MULTI_DEFINE_OK");
  const [simResult, setSimResult] = useState(() => OBJECT_DEFINE_PROPS_CASES[0].run());

  const current = OBJECT_DEFINE_PROPS_CASES.find((c) => c.id === selectedId) || OBJECT_DEFINE_PROPS_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_DEFINE_PROPS_CASES.find((c) => c.id === id) || OBJECT_DEFINE_PROPS_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("MULTI_DEFINE_OK");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_DEFINE_PROPS_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.defineProperties(obj, props)</code>:
          </div>

          <div className="odps-cases-grid">
            {OBJECT_DEFINE_PROPS_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`odps-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "def"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="odps-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "DEFINE"}</span>
                  </div>
                  <div className="odps-case-key">{c.title}</div>
                  <div className="odps-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="odps-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.defineProperties()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Define o modifica las propiedades en <code>obj</code> y devuelve el mismo objeto (<code>=== obj</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.defineProperties()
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
          <span className="state-value" style={{ fontSize: 10 }}>(obj, props)</span>
          <span className="state-desc">2 parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "odps-trap" : "odps-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Definidas"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>SÍ</span>
          <span className="state-desc">Muta obj en el lugar.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir objeto y mapa de descriptores", line: "const ficha = {};\nconst props = { rol: { value: 'admin', enumerable: true }, activo: { value: true, writable: true, enumerable: true } };" },
  { tag: "paso 2 · recorrer claves string enumerables de props", line: "// Itera sobre las propiedades string enumerables propias de props" },
  { tag: "paso 3 · aplicar cada descriptor sobre obj", line: "// Define o modifica cada propiedad (omisiones en nuevas quedan en false)" },
  { tag: "paso 4 · mutar obj y devolver su referencia", line: "const res = Object.defineProperties(ficha, props); // res === ficha" },
];

function ObjectDefinePropertiesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["dps1", "dps2", "dps3", "dps4"];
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
      id: "dps1", type: "odpsFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTOS", title: "(obj, props)", desc: "Recibe objeto destino y objeto con descriptores por propiedad", color: "#38bdf8", state: stateOf("dps1") },
    },
    {
      id: "dps2", type: "odpsFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CLAVES DE PROPS", title: "Propiedades propias", desc: "Recorre claves string enumerables propias de props", color: "#fbbf24", state: stateOf("dps2") },
    },
    {
      id: "dps3", type: "odpsFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DESCRIPTORES", title: "Aplica cada propiedad", desc: "Define/modifica cada propiedad; omisiones en nuevas quedan en false", color: "#4ade80", state: stateOf("dps3") },
    },
    {
      id: "dps4", type: "odpsFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Muta obj en el lugar y devuelve === obj", color: "#c084fc", state: stateOf("dps4") },
    },
  ];

  const edges = [
    ["dps1", "dps2", "lee props"],
    ["dps2", "dps3", "define/modifica"],
    ["dps3", "dps4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.defineProperties()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.defineProperties()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.defineProperties() muta obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE DEFINICIÓN MÚLTIPLE EN EL OBJETO
   ══════════════════════════════════════════════ */
function ObjectDefinePropertiesDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Definiendo lote…" : "Simular Object.defineProperties()"}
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
                {done ? "Propiedades aplicadas en obj" : "Lote de descriptores listo"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">defineProperties()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📚 MISMA REF" : "⏳ APLICANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.defineProperties() para ver que define/modifica múltiples propiedades en obj y devuelve la misma referencia."}
        {phase === "running" && "⚙️ Aplicando descriptores sobre obj…"}
        {phase === "done" && "✅ Listo: las propiedades quedaron definidas/modificadas en obj y se devolvió la misma referencia."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = {};\nObject.defineProperties(obj, {\n  uno: { value: 1, enumerable: true },\n  dos: { value: 2 },\n});\nconsole.log(Object.keys(obj));",
    question: "⚠️ Caso trampa: `'uno'` tiene `enumerable: true` y `'dos'` omite `enumerable`. ¿Qué imprime `Object.keys(obj)`?",
    hint: "En Object.defineProperties(), los atributos omitidos en una propiedad nueva quedan en false por defecto.",
    options: [
      { text: "['uno'] ('dos' tiene enumerable: false por defecto)", correct: true, feedback: "✅ 'uno' es enumerable, mientras que 'dos' omite enumerable y queda en false por defecto." },
      { text: "['uno', 'dos']", correct: false, feedback: "❌ Caso trampa: 'dos' no especificó enumerable: true, por lo que queda en false." },
      { text: "[]", correct: false, feedback: "❌ 'uno' sí tiene enumerable: true y aparece en Object.keys(obj)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Ambos descriptores son válidos." },
    ],
    explanation: "`Object.defineProperties()` fija los atributos omitidos en `false` por defecto para cada propiedad nueva.",
  },
  {
    code: "const original = {};\nconst res = Object.defineProperties(original, {\n  x: { value: 10, enumerable: true },\n});\nconsole.log(res === original);",
    question: "¿Qué imprime `console.log(res === original)`?",
    hint: "Object.defineProperties() muta el objeto recibido y devuelve la misma referencia.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.defineProperties() devuelve el mismo objeto recibido (res === original es true)." },
      { text: "false", correct: false, feedback: "❌ No crea un objeto nuevo; devuelve el mismo objeto original." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto recibido." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve la misma referencia." },
    ],
    explanation: "`Object.defineProperties()` modifica `obj` en el lugar y retorna exactamente esa misma referencia.",
  },
  {
    code: "// ¿Cuántos argumentos recibe Object.defineProperties()?",
    question: "¿Cuáles son los parámetros de `Object.defineProperties()`?",
    hint: "(obj, props).",
    options: [
      { text: "obj (objeto destino) y props (objeto con nombres de propiedades y sus descriptores)", correct: true, feedback: "✅ La firma es Object.defineProperties(obj, props)." },
      { text: "obj, prop y descriptor", correct: false, feedback: "❌ Esa firma corresponde a Object.defineProperty()." },
      { text: "props y un arreglo de claves", correct: false, feedback: "❌ Recibe el objeto destino y el mapa de descriptores props." },
      { text: "Solo props", correct: false, feedback: "❌ Requiere el objeto destino obj como primer argumento." },
    ],
    explanation: "`Object.defineProperties()` recibe `(obj, props)`.",
  },
  {
    code: "const obj = {};\nObject.defineProperties(obj, {\n  a: { value: 1, enumerable: true },\n  b: { value: 2, get() { return 3; } },\n});",
    question: "⚠️ Caso trampa: si el descriptor de `'b'` mezcla `value` y `get`, ¿qué ocurre?",
    hint: "Un descriptor no puede ser de datos y de acceso a la vez; lanza TypeError.",
    options: [
      { text: "Lanza TypeError por descriptor inválido en 'b'", correct: true, feedback: "✅ Mezclar value y get en un descriptor es inválido y lanza TypeError." },
      { text: "Ignora 'b' y define solo 'a'", correct: false, feedback: "❌ No ignora el error; lanza TypeError." },
      { text: "Define 'b' con valor 3", correct: false, feedback: "❌ Un descriptor mixto lanza TypeError." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Un descriptor inválido lanza `TypeError`.",
  },
  {
    code: "const cuenta = { saldo: 500 };\nObject.defineProperties(cuenta, {\n  saldoFormateado: {\n    get() { return `S/ ${this.saldo}`; },\n    enumerable: true,\n  },\n});\nconsole.log(cuenta.saldoFormateado);",
    question: "¿Qué imprime `console.log(cuenta.saldoFormateado)`?",
    hint: "El getter de saldoFormateado se ejecuta al leer la propiedad.",
    options: [
      { text: "'S/ 500'", correct: true, feedback: "✅ Al acceder a cuenta.saldoFormateado se ejecuta el getter y devuelve 'S/ 500'." },
      { text: "undefined", correct: false, feedback: "❌ El getter devuelve 'S/ 500'." },
      { text: "500", correct: false, feedback: "❌ El getter antepone 'S/ '." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un descriptor de acceso válido." },
    ],
    explanation: "`Object.defineProperties()` admite tanto descriptores de datos como descriptores de acceso (`get`/`set`).",
  },
  {
    code: "// ¿Qué relación tiene Object.defineProperties() con Object.defineProperty()?",
    question: "¿Cuál es la diferencia principal entre `Object.defineProperty()` y `Object.defineProperties()`?",
    hint: "Uno define/modifica una propiedad y el otro múltiples propiedades a partir de un objeto props.",
    options: [
      { text: "Object.defineProperty() actúa sobre una propiedad y Object.defineProperties() sobre múltiples propiedades en props", correct: true, feedback: "✅ Object.defineProperty(obj, prop, desc) define/modifica una propiedad; Object.defineProperties(obj, props) define/modifica varias." },
      { text: "Object.defineProperties() no muta el objeto y crea uno nuevo", correct: false, feedback: "❌ Ambos mutan el objeto recibido y devuelven la misma referencia." },
      { text: "Object.defineProperty() solo acepta getters", correct: false, feedback: "❌ Acepta descriptores de datos y de acceso." },
      { text: "No existe diferencia", correct: false, feedback: "❌ Difieren en sus parámetros y en definir una o varias propiedades." },
    ],
    explanation: "`Object.defineProperties()` aplica descriptores a múltiples propiedades agrupadas en `props`.",
  },
  {
    code: "'use strict';\nconst obj = {};\nObject.defineProperties(obj, {\n  fijo: { value: 'ok' },\n});\nobj.fijo = 'cambio';",
    question: "⚠️ Caso trampa: como `writable` no se indicó en `'fijo'`, vale `false` por defecto. ¿Qué pasa al asignar `'cambio'` en strict mode?",
    hint: "Una propiedad de datos con writable: false no puede reasignarse; en strict mode lanza TypeError.",
    options: [
      { text: "Lanza TypeError y obj.fijo sigue siendo 'ok'", correct: true, feedback: "✅ Al omitir writable, vale false por defecto; reasignarla en modo estricto lanza TypeError." },
      { text: "Cambia obj.fijo a 'cambio'", correct: false, feedback: "❌ writable es false por defecto, por lo que no permite reasignar el valor." },
      { text: "Borra obj.fijo", correct: false, feedback: "❌ No borra la propiedad; lanza TypeError en strict mode." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ En modo estricto lanza TypeError." },
    ],
    explanation: "Sin `writable: true`, una propiedad de datos definida es de solo lectura.",
  },
  {
    code: "// ¿Qué claves de props toma en cuenta Object.defineProperties()?",
    question: "¿Qué propiedades de `props` utiliza `Object.defineProperties(obj, props)`?",
    hint: "Las propiedades enumerables propias de props (con nombre string).",
    options: [
      { text: "Las propiedades enumerables propias de props", correct: true, feedback: "✅ Object.defineProperties() utiliza las propiedades enumerables propias de props." },
      { text: "Todas las propiedades heredadas de Object.prototype", correct: false, feedback: "❌ No define propiedades heredadas del prototipo de props." },
      { text: "Solo propiedades no enumerables de props", correct: false, feedback: "❌ Usa las propiedades enumerables propias de props." },
      { text: "Solo la primera propiedad de props", correct: false, feedback: "❌ Recorre todas las propiedades enumerables propias de props." },
    ],
    explanation: "`Object.defineProperties()` recorre las propiedades enumerables propias de `props`.",
  },
  {
    code: "// ¿Qué método permite obtener los descriptores de todas las propiedades propias de un objeto?",
    question: "¿Qué método estático devuelve un objeto con los descriptores de todas las propiedades propias de un objeto?",
    hint: "Object.getOwnPropertyDescriptors().",
    options: [
      { text: "Object.getOwnPropertyDescriptors()", correct: true, feedback: "✅ Object.getOwnPropertyDescriptors(obj) devuelve un objeto con los descriptores de cada propiedad propia de obj." },
      { text: "Object.values()", correct: false, feedback: "❌ Object.values() devuelve los valores propios enumerables." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve las claves string propias enumerables." },
      { text: "Object.isSealed()", correct: false, feedback: "❌ Object.isSealed() comprueba si el objeto está sellado." },
    ],
    explanation: "`Object.getOwnPropertyDescriptors()` obtiene todos los descriptores propios de un objeto.",
  },
  {
    code: "// ¿Muta Object.defineProperties(obj, props) el objeto obj?",
    question: "¿`Object.defineProperties(obj, props)` modifica `obj` en el lugar?",
    hint: "Sí, define o modifica las propiedades directamente sobre obj.",
    options: [
      { text: "Sí, muta obj en el lugar y devuelve la misma referencia", correct: true, feedback: "✅ Object.defineProperties() define o modifica las propiedades directamente sobre obj y devuelve === obj." },
      { text: "No, crea un objeto nuevo sin modificar obj", correct: false, feedback: "❌ No crea un clon; muta obj directamente." },
      { text: "Solo si obj está vacío", correct: false, feedback: "❌ Funciona sobre objetos vacíos o con propiedades existentes." },
      { text: "Solo en modo no estricto", correct: false, feedback: "❌ Funciona en cualquier modo." },
    ],
    explanation: "`Object.defineProperties()` muta `obj` en el lugar y devuelve su misma referencia.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.defineProperties(): definición múltiple, atributos por defecto en false, manejo de errores y mutación en el lugar." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de valores por defecto en false o descriptores inválidos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.defineProperties(obj, props) define o modifica múltiples propiedades en obj y devuelve la misma referencia." };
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

function ObjectDefinePropertiesChallenge() {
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
  defineProperties: {
    emoji: "📚",
    title: "Object.defineProperties()",
    desc: "define o modifica múltiples propiedades directamente sobre un objeto según un mapa de descriptores y devuelve la misma referencia",
    color: "#38bdf8",
    code: "Object.defineProperties(obj, { a: { value: 1, enumerable: true }, b: { value: 2, enumerable: true } });",
    role: "Centro de esta página: método estático para aplicar descriptores a varias propiedades en una llamada.",
    extremo: "MÚLTIPLES PROPIEDADES",
    accion: "DEFINE / MODIFICA VARIAS",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(propiedades)",
  },
  definePropComp: {
    emoji: "🎛️",
    title: "Object.defineProperty()",
    desc: "define o modifica una única propiedad sobre un objeto mediante un descriptor",
    color: "#4ade80",
    code: "Object.defineProperty(obj, 'a', { value: 1, enumerable: true });",
    role: "Versión de una sola propiedad con las mismas reglas de descriptores y valores por defecto.",
    extremo: "PROPIEDAD INDIVIDUAL",
    accion: "DEFINE / MODIFICA UNA",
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
    role: "Útil para inspeccionar o copiar descriptores de propiedades (incluyendo getters/setters) al combinar con defineProperties.",
    extremo: "INSPECCIÓN EN LOTE",
    accion: "LEE DESCRIPTORES",
    retorno: "Objeto de descriptores",
    muta: "NO",
    costo: "O(propiedades)",
  },
  objectCreateComp: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto con el prototipo indicado y un mapa de descriptores opcional",
    color: "#c084fc",
    code: "Object.create(null, { id: { value: 1, enumerable: true } });",
    role: "Permite definir múltiples propiedades con descriptores al crear un objeto nuevo.",
    extremo: "CREACIÓN DE OBJETO",
    accion: "CREA CON DESCRIPTORES",
    retorno: "Nuevo Object",
    muta: "NO (crea uno nuevo)",
    costo: "O(propiedades)",
  },
};

function ObjectDefinePropertiesConceptMap() {
  const [selected, setSelected] = useState("defineProperties");

  const positions = {
    defineProperties: { x: 330, y: 170 },
    definePropComp: { x: 40, y: 20 },
    getOwnDescsComp: { x: 620, y: 20 },
    objectCreateComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "odpsConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-dp", target: "definePropComp", sh: "l", th: "b", label: "versión individual", color: "#4ade80", animated: true },
    { id: "e-gods", target: "getOwnDescsComp", sh: "r", th: "b", label: "lee descriptores", color: "#fbbf24" },
    { id: "e-oc", target: "objectCreateComp", sh: "b", th: "t", label: "crea con descriptores", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "defineProperties",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "defineProperties" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-define-properties") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-define-properties", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.defineProperties() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectDefinePropertiesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📚</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.defineProperties()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.defineProperties()</code> define propiedades nuevas o modifica propiedades existentes directamente sobre un objeto, y devuelve el objeto.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que define o modifica varias propiedades en un objeto a partir de un objeto <code>props</code> donde cada clave asocia un descriptor de datos o de acceso, mutando el objeto y devolviendo la misma referencia.
        </p>
        <CodeBlock code={"const modelo = {};\nObject.defineProperties(modelo, {\n  codigo: { value: 'PRD-01', enumerable: true },\n  stock: { value: 10, writable: true, enumerable: true },\n});\nconsole.log(modelo.codigo, modelo.stock); // 'PRD-01' 10"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Definir o modificar varias propiedades con descriptores específicos en una sola llamada</li>
          <li>Configurar en lote propiedades no enumerables, de solo lectura o con <code>get</code>/<code>set</code></li>
          <li>Aplicar descriptores de forma declarativa sobre un objeto existente</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>(obj, props)</code>. Recorre las propiedades enumerables propias de <code>props</code> y aplica cada descriptor sobre <code>obj</code>. Al igual que en <code>Object.defineProperty()</code>, para propiedades nuevas los atributos omitidos (<code>writable</code>, <code>enumerable</code>, <code>configurable</code>) quedan en <code>false</code> por defecto; si algún descriptor es inválido o viola restricciones, lanza <code>TypeError</code>. Muta <code>obj</code> en el lugar y devuelve la misma referencia (<code>=== obj</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj, props</code></p>
            <p className="param-note">
              <code>obj</code>: objeto sobre el que se definen/modifican propiedades. <code>props</code>: objeto cuyas claves tienen descriptores como valor.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              El mismo objeto pasado como <code>obj</code> (<code>=== obj</code>).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá la definición conjunta de propiedades, los atributos omitidos en <code>false</code> por defecto, el error <code>TypeError</code> ante un descriptor inválido y el comportamiento con claves <code>Symbol</code> en <code>props</code>.
        </p>
        <ObjectDefinePropertiesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectDefinePropertiesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de definición múltiple en el objeto</h3>
        <ObjectDefinePropertiesDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Definir varias propiedades de datos con descriptores</h4>
            <CodeBlock code={"const user = {};\nObject.defineProperties(user, {\n  nombre: { value: 'Lucía', enumerable: true },\n  activo: { value: true, writable: true, enumerable: true },\n});\nconsole.log(Object.keys(user)); // ['nombre', 'activo']"} />
          </div>
          <div className="example-item">
            <h4>2. Combinar propiedades de datos y getters</h4>
            <CodeBlock code={"const pedido = { subtotal: 200, envio: 20 };\nObject.defineProperties(pedido, {\n  total: {\n    get() { return this.subtotal + this.envio; },\n    enumerable: true,\n  },\n});\nconsole.log(pedido.total); // 220"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: atributos omitidos quedan en false</h4>
            <CodeBlock code={"const o = {};\nObject.defineProperties(o, {\n  privado: { value: 'x' },\n});\nconsole.log(Object.keys(o)); // []"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que writable, enumerable o configurable son true por defecto</strong>
              Para propiedades nuevas, los atributos omitidos en cada descriptor quedan en <code>false</code> por defecto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que si falla un descriptor no se modifica nada antes del error</strong>
              Si un descriptor lanza <code>TypeError</code>, las propiedades anteriores del lote ya pudieron haberse aplicado en <code>obj</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Incluir descriptores mixtos (datos + acceso) en props</strong>
              Combinar <code>value</code>/<code>writable</code> con <code>get</code>/<code>set</code> en un descriptor lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectDefinePropertiesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Inicialización por lote con descriptores:</strong> configurar varias propiedades en un objeto con reglas distintas de escritura o enumerabilidad.</li>
          <li><Briefcase size={14} /> <strong>Agregar múltiples propiedades calculadas:</strong> definir varios <code>get</code> o <code>set</code> en una sola llamada.</li>
          <li><Briefcase size={14} /> <strong>Control de metadatos en objetos existentes:</strong> ajustar descriptores de varias propiedades en el lugar.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectDefinePropertiesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.defineProperties(obj, props)</code> es como <strong>configurar varios cajones de un mueble en una sola tanda</strong> entregando una hoja con la regla de cada cajón—recordando que si no aclarás lo contrario en un cajón nuevo, queda cerrado a cambios (<code>writable: false</code>), fuera del inventario visible (<code>enumerable: false</code>) y sin poder rearmarse (<code>configurable: false</code>).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/defineProperties" target="_blank" rel="noreferrer">
              Object.defineProperties()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.defineproperties)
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
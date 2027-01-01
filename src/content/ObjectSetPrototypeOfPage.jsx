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
import "./ObjectSetPrototypeOfPage.css";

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
function SetProtoFlowNode({ data }) {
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

function SetProtoConceptNode({ data }) {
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

const nodeTypes = { ospoFlow: SetProtoFlowNode, ospoConcept: SetProtoConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_SET_PROTO_CASES = [
  {
    id: "CHANGE_PROTO_OK",
    tag: "CAMBIA PROTOTIPO",
    title: "Muta obj y devuelve misma referencia",
    code: "const proto = { saludar() { return 'hola'; } };\nconst obj = {};\nconst res = Object.setPrototypeOf(obj, proto);\n// res === obj y obj.saludar() === 'hola'",
    run: () => {
      const proto = { saludar() { return "hola"; } };
      const obj = {};
      const res = Object.setPrototypeOf(obj, proto);
      return {
        trap: false,
        value: `res === obj: ${String(res === obj)} | saludar(): '${obj.saludar()}'`,
        detail: "Prototipo actualizado en obj",
      };
    },
    note: "Object.setPrototypeOf(obj, prototype) cambia el prototipo de obj en el lugar y devuelve la misma referencia.",
  },
  {
    id: "SET_NULL_PROTO",
    tag: "PROTOTIPO NULL",
    title: "Quita el prototipo pasando null",
    code: "const obj = { a: 1 };\nObject.setPrototypeOf(obj, null);\nObject.getPrototypeOf(obj); // null",
    run: () => {
      const obj = { a: 1 };
      Object.setPrototypeOf(obj, null);
      return {
        trap: false,
        value: `proto: ${String(Object.getPrototypeOf(obj))} | a: ${String(obj.a)}`,
        detail: "Prototipo fijado en null",
      };
    },
    note: "Pasar null como prototype es válido y deja a obj sin prototipo (Object.getPrototypeOf(obj) === null).",
  },
  {
    id: "NON_EXTENSIBLE_TRAP",
    tag: "TRAMPA NO EXTENSIBLE",
    title: "Objeto no extensible lanza TypeError",
    code: "const frozen = Object.freeze({});\nObject.setPrototypeOf(frozen, { x: 1 });\n// TypeError: #<Object> is not extensible",
    run: () => {
      const frozen = Object.freeze({});
      let errName = "Sin error";
      try {
        Object.setPrototypeOf(frozen, { x: 1 });
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} en objeto congelado`,
        detail: "No extensible bloquea cambio",
      };
    },
    note: "Caso trampa: si obj no es extensible (por ejemplo, congelado o sellado) y su prototipo actual difiere del nuevo, lanza TypeError.",
  },
  {
    id: "PRIMITIVE_PROTO_TRAP",
    tag: "PROTOTIPO INVÁLIDO -> TYPEERROR",
    title: "prototype debe ser objeto o null",
    code: "const obj = {};\nObject.setPrototypeOf(obj, 123);\n// TypeError: Object prototype may only be an Object or null: 123",
    run: () => {
      const obj = {};
      let errName = "Sin error";
      try {
        Object.setPrototypeOf(obj, 123);
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} al pasar 123 como proto`,
        detail: "Solo acepta Object o null",
      };
    },
    note: "Caso trampa: el segundo argumento prototype debe ser un objeto o null; pasar un primitivo como número, string o booleano lanza TypeError.",
  },
];

function ObjectSetPrototypeOfSimulator() {
  const [selectedId, setSelectedId] = useState("CHANGE_PROTO_OK");
  const [simResult, setSimResult] = useState(() => OBJECT_SET_PROTO_CASES[0].run());

  const current = OBJECT_SET_PROTO_CASES.find((c) => c.id === selectedId) || OBJECT_SET_PROTO_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_SET_PROTO_CASES.find((c) => c.id === id) || OBJECT_SET_PROTO_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("CHANGE_PROTO_OK");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_SET_PROTO_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.setPrototypeOf(obj, prototype)</code>:
          </div>

          <div className="ospo-cases-grid">
            {OBJECT_SET_PROTO_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`ospo-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "set"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ospo-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "MUTA"}</span>
                  </div>
                  <div className="ospo-case-key">{c.title}</div>
                  <div className="ospo-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="ospo-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Object.setPrototypeOf()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 13 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Muta <code>obj</code> en el lugar y devuelve la misma referencia (<code>=== obj</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.setPrototypeOf()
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
          <span className="state-value" style={{ fontSize: 10 }}>(obj, proto)</span>
          <span className="state-desc">2 parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "ospo-trap" : "ospo-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Actualizado"}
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
  { tag: "paso 1 · recibir objeto y nuevo prototipo", line: "const base = { tag: 'v1' };\nconst target = {};" },
  { tag: "paso 2 · validar prototype y extensibilidad", line: "// prototype debe ser Object o null; si obj no es extensible y cambia el proto -> TypeError" },
  { tag: "paso 3 · actualizar [[Prototype]] en obj", line: "// Modifica el prototipo directo de obj en el lugar" },
  { tag: "paso 4 · devolver misma referencia", line: "const res = Object.setPrototypeOf(target, base); // res === target" },
];

function ObjectSetPrototypeOfExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sp1", "sp2", "sp3", "sp4"];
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
      id: "sp1", type: "ospoFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTOS", title: "(obj, prototype)", desc: "Recibe objeto destino y nuevo prototipo (Object o null)", color: "#38bdf8", state: stateOf("sp1") },
    },
    {
      id: "sp2", type: "ospoFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDACIÓN", title: "Verifica reglas", desc: "Comprueba que prototype sea Object/null y que obj permita el cambio", color: "#fbbf24", state: stateOf("sp2") },
    },
    {
      id: "sp3", type: "ospoFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · MUTACIÓN", title: "Cambia [[Prototype]]", desc: "Actualiza el prototipo de obj en el lugar", color: "#4ade80", state: stateOf("sp3") },
    },
    {
      id: "sp4", type: "ospoFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Misma referencia", desc: "Devuelve === obj", color: "#c084fc", state: stateOf("sp4") },
    },
  ];

  const edges = [
    ["sp1", "sp2", "valida"],
    ["sp2", "sp3", "asigna proto"],
    ["sp3", "sp4", "retorna obj"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.setPrototypeOf()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.setPrototypeOf()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.setPrototypeOf() muta obj y devuelve la misma referencia"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN DEL PROTOTIPO
   ══════════════════════════════════════════════ */
function ObjectSetPrototypeOfDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Cambiando proto…" : "Simular Object.setPrototypeOf()"}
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
                {done ? "[[Prototype]] actualizado en obj" : "Prototipo previo en obj"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">setPrototypeOf()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔀 MISMA REF" : "⏳ CAMBIANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.setPrototypeOf() para ver que muta el prototipo de obj y devuelve la misma referencia."}
        {phase === "running" && "⚙️ Modificando el prototipo de obj…"}
        {phase === "done" && "✅ Listo: el prototipo de obj fue actualizado y se devolvió la misma referencia."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const proto = { x: 99 };\nconst obj = {};\nconst res = Object.setPrototypeOf(obj, proto);\nconsole.log(res === obj, obj.x);",
    question: "¿Qué imprime `console.log(res === obj, obj.x)`?",
    hint: "Object.setPrototypeOf() muta obj, devuelve la misma referencia y obj hereda propiedades de proto.",
    options: [
      { text: "true 99", correct: true, feedback: "✅ res === obj es true y obj accede a x = 99 a través de su nuevo prototipo." },
      { text: "false undefined", correct: false, feedback: "❌ Devuelve la misma referencia (true) y hereda x desde proto (99)." },
      { text: "true undefined", correct: false, feedback: "❌ x se hereda desde proto y vale 99." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "`Object.setPrototypeOf()` muta `obj` en el lugar y devuelve exactamente esa misma referencia.",
  },
  {
    code: "// ¿Qué ocurre si se pasa un valor primitivo (como 'abc' o 10) como segundo argumento prototype?",
    question: "⚠️ Caso trampa: ¿qué sucede al llamar a `Object.setPrototypeOf(obj, 'abc')`?",
    hint: "El parámetro prototype debe ser un objeto o null; cualquier otro valor lanza TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ prototype debe ser un objeto o null; pasar un primitivo como 'abc' lanza TypeError." },
      { text: "Convierte 'abc' en String.prototype y lo asigna", correct: false, feedback: "❌ Caso trampa: no envuelve primitivos para prototype; lanza TypeError." },
      { text: "Asigna null como prototipo", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Devuelve undefined sin error", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "`Object.setPrototypeOf()` exige que `prototype` sea un `Object` o `null`; de lo contrario lanza `TypeError`.",
  },
  {
    code: "const obj = Object.freeze({ a: 1 });\nObject.setPrototypeOf(obj, { b: 2 });",
    question: "⚠️ Caso trampa: `obj` está congelado (`Object.isExtensible(obj) === false`). ¿Qué ocurre al intentar cambiar su prototipo?",
    hint: "Cambiar el prototipo de un objeto no extensible hacia otro distinto lanza TypeError.",
    options: [
      { text: "Lanza TypeError porque obj no es extensible", correct: true, feedback: "✅ Un objeto no extensible no permite cambiar su prototipo hacia otro diferente; lanza TypeError." },
      { text: "Cambia el prototipo y devuelve obj", correct: false, feedback: "❌ Object.freeze() impide agregar propiedades y volver no extensible al objeto, bloqueando el cambio de prototipo." },
      { text: "Descongela obj automáticamente", correct: false, feedback: "❌ No descongela el objeto; lanza TypeError." },
      { text: "Devuelve false", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Si `obj` no es extensible y su prototipo actual no es `prototype`, `Object.setPrototypeOf()` lanza `TypeError`.",
  },
  {
    code: "// ¿Cuántos argumentos recibe Object.setPrototypeOf()?",
    question: "¿Cuáles son los argumentos de `Object.setPrototypeOf()`?",
    hint: "(obj, prototype).",
    options: [
      { text: "obj (objeto a modificar) y prototype (nuevo prototipo: Object o null)", correct: true, feedback: "✅ La firma es Object.setPrototypeOf(obj, prototype)." },
      { text: "Solo obj", correct: false, feedback: "❌ Requiere indicar el nuevo prototype como segundo argumento." },
      { text: "obj, prop y descriptor", correct: false, feedback: "❌ Esa firma corresponde a Object.defineProperty()." },
      { text: "prototype y un arreglo de claves", correct: false, feedback: "❌ Recibe primero obj y luego prototype." },
    ],
    explanation: "`Object.setPrototypeOf()` recibe `(obj, prototype)`.",
  },
  {
    code: "const obj = { nombre: 'Ana' };\nObject.setPrototypeOf(obj, null);\nconsole.log(Object.getPrototypeOf(obj));",
    question: "¿Qué imprime `console.log(Object.getPrototypeOf(obj))` después de `Object.setPrototypeOf(obj, null)`?",
    hint: "Fijar prototype en null deja al objeto sin prototipo.",
    options: [
      { text: "null", correct: true, feedback: "✅ El prototipo de obj pasa a ser null." },
      { text: "Object.prototype", correct: false, feedback: "❌ Se estableció null como prototipo, no Object.prototype." },
      { text: "undefined", correct: false, feedback: "❌ El prototipo es null." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ null es un valor válido para prototype." },
    ],
    explanation: "Pasar `null` como `prototype` elimina el prototipo del objeto (`null`).",
  },
  {
    code: "// ¿Es recomendable cambiar el prototipo de objetos ya creados en código sensible al rendimiento?",
    question: "⚠️ Caso trampa: ¿por qué se advierte evitar mutar prototipos en caliente con `Object.setPrototypeOf()`?",
    hint: "Alterar el prototipo de un objeto existente perjudica las optimizaciones de los motores JS.",
    options: [
      { text: "Porque degrada el rendimiento en los motores JavaScript al invalidar optimizaciones de forma/prototipo", correct: true, feedback: "✅ Mutar el prototipo de un objeto existente afecta las optimizaciones de los motores JS; preferí Object.create(proto) al crearlo." },
      { text: "Porque borra todas las propiedades propias del objeto", correct: false, feedback: "❌ No borra las propiedades propias de obj." },
      { text: "Porque está prohibido por la sintaxis del lenguaje", correct: false, feedback: "❌ Es válido en JavaScript, pero desaconsejado para rendimiento." },
      { text: "Porque devuelve un objeto nuevo congelado", correct: false, feedback: "❌ Devuelve la misma referencia mutada." },
    ],
    explanation: "Cuando sea posible, es preferible crear el objeto ya con su prototipo mediante `Object.create(proto)` o clases.",
  },
  {
    code: "const original = {};\nconst res = Object.setPrototypeOf(original, {});\nconsole.log(res === original);",
    question: "¿`Object.setPrototypeOf()` devuelve un objeto nuevo o la misma referencia `original`?",
    hint: "Muta el objeto en el lugar y devuelve su misma referencia.",
    options: [
      { text: "true (devuelve la misma referencia original)", correct: true, feedback: "✅ Object.setPrototypeOf() muta original y devuelve === original." },
      { text: "false (crea un objeto nuevo)", correct: false, feedback: "❌ No crea un objeto nuevo; muta el objeto recibido." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto recibido." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es válido y devuelve true." },
    ],
    explanation: "`Object.setPrototypeOf()` muta `obj` en el lugar y retorna la misma referencia.",
  },
  {
    code: "// ¿Qué ocurre si el primer argumento obj es null o undefined?",
    question: "¿Qué pasa al llamar a `Object.setPrototypeOf(null, {})`?",
    hint: "null y undefined no se pueden convertir a objeto y lanzan TypeError.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Si obj es null o undefined, Object.setPrototypeOf() lanza TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "Crea un objeto nuevo", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "No hace nada", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Pasar `null` o `undefined` como `obj` lanza `TypeError`.",
  },
  {
    code: "// ¿Qué método lee el prototipo actual de un objeto?",
    question: "¿Qué método estático obtiene el prototipo de un objeto?",
    hint: "Object.getPrototypeOf().",
    options: [
      { text: "Object.getPrototypeOf()", correct: true, feedback: "✅ Object.getPrototypeOf(obj) lee el prototipo actual de obj." },
      { text: "Object.hasOwn()", correct: false, feedback: "❌ Comprueba si una propiedad es propia." },
      { text: "Object.entries()", correct: false, feedback: "❌ Devuelve pares [clave, valor] propios enumerables." },
      { text: "Object.seal()", correct: false, feedback: "❌ Sella superficialmente un objeto." },
    ],
    explanation: "`Object.getPrototypeOf()` consulta el prototipo actual.",
  },
  {
    code: "const a = { metodo() { return 'A'; } };\nconst b = { metodo() { return 'B'; } };\nconst inst = {};\nObject.setPrototypeOf(inst, a);\nObject.setPrototypeOf(inst, b);\nconsole.log(inst.metodo());",
    question: "Si primero se asigna `a` como prototipo de `inst` y luego `b`, ¿qué imprime `console.log(inst.metodo())`?",
    hint: "El segundo Object.setPrototypeOf() reemplaza el prototipo directo de inst por b.",
    options: [
      { text: "'B'", correct: true, feedback: "✅ El prototipo actual de inst es b, por lo que inst.metodo() devuelve 'B'." },
      { text: "'A'", correct: false, feedback: "❌ El segundo Object.setPrototypeOf() reemplazó el prototipo por b." },
      { text: "undefined", correct: false, feedback: "❌ b define el método metodo()." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Ambas llamadas son válidas si inst es extensible." },
    ],
    explanation: "Cada llamada válida a `Object.setPrototypeOf()` actualiza el prototipo directo de `obj`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.setPrototypeOf(): mutación en el lugar, validación de prototype/extensibilidad y rendimiento." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de objetos no extensibles o primitivos como prototype que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.setPrototypeOf(obj, prototype) muta obj, exige Object o null en prototype y devuelve la misma referencia." };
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

function ObjectSetPrototypeOfChallenge() {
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
  setPrototypeOf: {
    emoji: "🔀",
    title: "Object.setPrototypeOf()",
    desc: "establece el prototipo de un objeto hacia otro objeto o null, mutándolo en el lugar y devolviendo la misma referencia",
    color: "#38bdf8",
    code: "Object.setPrototypeOf(obj, proto);",
    role: "Centro de esta página: modifica el prototipo de un objeto existente.",
    extremo: "MUTA PROTOTIPO",
    accion: "ASIGNA PROTOTIPO",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(1) / desoptimiza JIT",
  },
  getPrototypeOfComp: {
    emoji: "🧬",
    title: "Object.getPrototypeOf()",
    desc: "devuelve el prototipo actual de un objeto (o null) sin mutarlo",
    color: "#4ade80",
    code: "Object.getPrototypeOf(obj);",
    role: "Permite inspeccionar el prototipo antes o después de cambiarlo con Object.setPrototypeOf().",
    extremo: "CONSULTA PROTOTIPO",
    accion: "LEE PROTOTIPO",
    retorno: "Object | null",
    muta: "NO",
    costo: "O(1)",
  },
  objectCreateComp: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto ya con el prototipo indicado (o null), sin mutar objetos existentes",
    color: "#fbbf24",
    code: "const nuevo = Object.create(proto);",
    role: "Alternativa preferida cuando se conoce el prototipo al crear el objeto, evitando mutar prototipos en caliente.",
    extremo: "CREACIÓN LIMPIA",
    accion: "CREA CON PROTOTIPO",
    retorno: "Nuevo Object",
    muta: "NO (crea uno nuevo)",
    costo: "O(1)",
  },
  preventExtComp: {
    emoji: "🚧",
    title: "Object.preventExtensions()",
    desc: "impide agregar propiedades nuevas y bloquea cambios de prototipo hacia otro distinto",
    color: "#c084fc",
    code: "Object.preventExtensions(obj);",
    role: "Si un objeto no es extensible y su prototipo actual difiere del nuevo, Object.setPrototypeOf() lanza TypeError.",
    extremo: "EXTENSIBILIDAD",
    accion: "BLOQUEA EXTENSIÓN",
    retorno: "Object (misma ref)",
    muta: "SÍ (en el lugar)",
    costo: "O(1)",
  },
};

function ObjectSetPrototypeOfConceptMap() {
  const [selected, setSelected] = useState("setPrototypeOf");

  const positions = {
    setPrototypeOf: { x: 330, y: 170 },
    getPrototypeOfComp: { x: 40, y: 20 },
    objectCreateComp: { x: 620, y: 20 },
    preventExtComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ospoConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-gp", target: "getPrototypeOfComp", sh: "l", th: "b", label: "inspecciona resultado", color: "#4ade80", animated: true },
    { id: "e-oc", target: "objectCreateComp", sh: "r", th: "b", label: "creación sin mutar", color: "#fbbf24" },
    { id: "e-pe", target: "preventExtComp", sh: "b", th: "t", label: "condición TypeError", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "setPrototypeOf",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "setPrototypeOf" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-set-prototype-of") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-set-prototype-of", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.setPrototypeOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectSetPrototypeOfPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔀</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.setPrototypeOf()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.setPrototypeOf()</code> establece el prototipo (es decir, la propiedad interna <code>[[Prototype]]</code>) de un objeto especificado hacia otro objeto o <code>null</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que cambia el prototipo directo de un objeto existente hacia otro objeto o hacia <code>null</code>, mutando el objeto en el lugar y devolviendo la misma referencia.
        </p>
        <CodeBlock code={"const animal = { respira: true };\nconst perro = { ladra: true };\nObject.setPrototypeOf(perro, animal);\nconsole.log(perro.respira, perro.ladra); // true true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Cambiar o asignar el prototipo de un objeto ya instanciado</li>
          <li>Convertir un objeto en un objeto sin prototipo pasando <code>null</code> como segundo argumento</li>
          <li>Reconfigurar relaciones prototípicas de forma explícita en casos puntuales</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe <code>(obj, prototype)</code>. Si <code>obj</code> es <code>null</code> o <code>undefined</code>, lanza <code>TypeError</code>. Si <code>prototype</code> no es un objeto ni <code>null</code>, lanza <code>TypeError</code>. Si <code>obj</code> no es extensible y su prototipo actual es distinto de <code>prototype</code>, lanza <code>TypeError</code>. En caso válido, actualiza el prototipo de <code>obj</code> en el lugar y devuelve la misma referencia (<code>=== obj</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj, prototype</code></p>
            <p className="param-note">
              <code>obj</code>: objeto cuyo prototipo se modifica. <code>prototype</code>: nuevo prototipo (un <code>Object</code> o <code>null</code>).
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
          Probá el cambio de prototipo mutando <code>obj</code>, fijar <code>null</code> como prototipo, el error <code>TypeError</code> en objetos no extensibles y el error al pasar un primitivo como <code>prototype</code>.
        </p>
        <ObjectSetPrototypeOfSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectSetPrototypeOfExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación del prototipo</h3>
        <ObjectSetPrototypeOfDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Asignar un prototipo a un objeto existente</h4>
            <CodeBlock code={"const base = { rol: 'invitado' };\nconst sesion = {};\nconst res = Object.setPrototypeOf(sesion, base);\nconsole.log(res === sesion, sesion.rol); // true 'invitado'"} />
          </div>
          <div className="example-item">
            <h4>2. Establecer null como prototipo</h4>
            <CodeBlock code={"const tabla = { clave: 'valor' };\nObject.setPrototypeOf(tabla, null);\nconsole.log(Object.getPrototypeOf(tabla)); // null"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: prototype primitivo lanza TypeError</h4>
            <CodeBlock code={"const obj = {};\ntry {\n  Object.setPrototypeOf(obj, 'no-valido');\n} catch (err) {\n  console.log(err.name); // 'TypeError'\n}"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un primitivo como prototype</strong>
              Si el segundo argumento no es un objeto ni <code>null</code>, lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar cambiar el prototipo de un objeto no extensible</strong>
              Si <code>obj</code> está congelado o sellado y su prototipo actual difiere del nuevo, lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Mutar prototipos en caliente sin evaluar el impacto en rendimiento</strong>
              Cambiar <code>[[Prototype]]</code> después de crear un objeto puede perjudicar optimizaciones del motor JS; cuando sea posible, preferí <code>Object.create(proto)</code>.
            </div>
          </div>
        </div>

        <ObjectSetPrototypeOfChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Reasignación puntual de prototipos:</strong> ajustar la herencia de un objeto ya construido cuando el diseño lo requiera.</li>
          <li><Briefcase size={14} /> <strong>Remoción de prototipo:</strong> dejar un objeto sin prototipo asignando <code>null</code>.</li>
          <li><Briefcase size={14} /> <strong>Pruebas de herencia prototípica:</strong> verificar comportamiento heredado al cambiar el prototipo en tests.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectSetPrototypeOfConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.setPrototypeOf(obj, prototype)</code> es como <strong>enganchar un carrito ya fabricado a un motor o chasis distinto</strong>: el carrito sigue siendo el mismo (misma referencia), pero a partir de ahora hereda las capacidades de su nuevo chasis (o queda suelto sin chasis si pasás <code>null</code>), siempre que el enganche esté habilitado y el chasis sea válido.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/setPrototypeOf" target="_blank" rel="noreferrer">
              Object.setPrototypeOf()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.setprototypeof)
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
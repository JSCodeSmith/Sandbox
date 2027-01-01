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
import "./ObjectIsFrozenPage.css";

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
function IsFrozenFlowNode({ data }) {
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

function IsFrozenConceptNode({ data }) {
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

const nodeTypes = { oifFlow: IsFrozenFlowNode, oifConcept: IsFrozenConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_IS_FROZEN_CASES = [
  {
    id: "FROZEN_OBJ",
    tag: "OBJETO CONGELADO",
    title: "Object.isFrozen(Object.freeze({ a: 1 }))",
    code: "const obj = Object.freeze({ a: 1 });\nObject.isFrozen(obj); // true",
    run: () => {
      const obj = Object.freeze({ a: 1 });
      const res = Object.isFrozen(obj);
      return {
        trap: false,
        value: String(res),
        detail: "No extensible + sin escritura/config",
      };
    },
    note: "Un objeto es congelado cuando no es extensible y todas sus propiedades propias no son configurables ni escribibles.",
  },
  {
    id: "MUTABLE_OBJ",
    tag: "OBJETO MUTABLE",
    title: "Object.isFrozen({ a: 1 })",
    code: "const obj = { a: 1 };\nObject.isFrozen(obj); // false",
    run: () => {
      const obj = { a: 1 };
      const res = Object.isFrozen(obj);
      return {
        trap: false,
        value: String(res),
        detail: "Extensible y escribible",
      };
    },
    note: "Un objeto normal tiene propiedades configurables y escribibles y es extensible, por lo que Object.isFrozen() devuelve false.",
  },
  {
    id: "SHALLOW_NESTED_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Object.isFrozen(outer) vs Object.isFrozen(outer.sub)",
    code: "const outer = Object.freeze({ sub: { x: 1 } });\n// Object.isFrozen(outer) -> true\n// Object.isFrozen(outer.sub) -> false",
    run: () => {
      const outer = Object.freeze({ sub: { x: 1 } });
      return {
        trap: true,
        value: `outer: ${String(Object.isFrozen(outer))} | outer.sub: ${String(Object.isFrozen(outer.sub))}`,
        detail: "Consulta superficial: sub es false",
      };
    },
    note: "Caso trampa: Object.isFrozen(outer) puede ser true mientras un objeto anidado outer.sub no esté congelado (false).",
  },
  {
    id: "NON_OBJECT_ES6_TRAP",
    tag: "TRAMPA NO OBJETO (ES6+)",
    title: "Object.isFrozen(42) en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, devuelve true\nObject.isFrozen(42); // true",
    run: () => {
      const res = Object.isFrozen(42);
      return {
        trap: true,
        value: String(res),
        detail: "No objeto en ES2015+ -> true",
      };
    },
    note: "Caso trampa: en ES2015+ (ES6+), si el argumento no es un objeto (como 42, 'a' o true), Object.isFrozen() devuelve true.",
  },
];

function ObjectIsFrozenSimulator() {
  const [selectedId, setSelectedId] = useState("FROZEN_OBJ");
  const [simResult, setSimResult] = useState(() => OBJECT_IS_FROZEN_CASES[0].run());

  const current = OBJECT_IS_FROZEN_CASES.find((c) => c.id === selectedId) || OBJECT_IS_FROZEN_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_IS_FROZEN_CASES.find((c) => c.id === id) || OBJECT_IS_FROZEN_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("FROZEN_OBJ");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_IS_FROZEN_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.isFrozen(obj)</code>:
          </div>

          <div className="oifrz-cases-grid">
            {OBJECT_IS_FROZEN_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oifrz-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "frozen"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oifrz-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "BOOLEAN"}</span>
                  </div>
                  <div className="oifrz-case-key">{c.title}</div>
                  <div className="oifrz-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oifrz-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.isFrozen(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 18 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> (<code>true</code> o <code>false</code>) sin mutar el argumento.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.isFrozen()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>boolean</span>
          <span className="state-desc">true o false.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(obj)</span>
          <span className="state-desc">Valor a evaluar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "oifrz-trap" : "oifrz-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención" : "Evaluado"}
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
  { tag: "paso 1 · verificar si es objeto (ES2015+)", line: "// Si el argumento no es un objeto, Object.isFrozen() devuelve true" },
  { tag: "paso 2 · comprobar no extensibilidad", line: "// Verifica que no se puedan agregar nuevas propiedades (isExtensible === false)" },
  { tag: "paso 3 · comprobar descriptores de propiedades propias", line: "// Verifica configurable: false y (si es propiedad de datos) writable: false" },
  { tag: "paso 4 · retornar booleano sin mutar", line: "const congelado = Object.isFrozen(obj); // true o false" },
];

function ObjectIsFrozenExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["if1", "if2", "if3", "if4"];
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
      id: "if1", type: "oifFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO DE ARGUMENTO", title: "obj", desc: "En ES2015+, si no es un objeto devuelve true", color: "#38bdf8", state: stateOf("if1") },
    },
    {
      id: "if2", type: "oifFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTENSIBILIDAD", title: "No extensible", desc: "Comprueba que no acepte propiedades nuevas", color: "#fbbf24", state: stateOf("if2") },
    },
    {
      id: "if3", type: "oifFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PROPIEDADES PROPIAS", title: "configurable & writable", desc: "Verifica propiedades propias no configurables y no escribibles (datos)", color: "#4ade80", state: stateOf("if3") },
    },
    {
      id: "if4", type: "oifFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "boolean", desc: "Devuelve true o false sin mutar obj", color: "#c084fc", state: stateOf("if4") },
    },
  ];

  const edges = [
    ["if1", "if2", "si es objeto"],
    ["if2", "if3", "revisa descriptores"],
    ["if3", "if4", "retorna boolean"],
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
          <Play size={14} /> {running ? "Evaluando…" : "Ejecutar secuencia"}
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
          <div className="exec-code-header">🖥️ Lógica de Object.isFrozen()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo evalúa Object.isFrozen()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.isFrozen() devuelve un booleano sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectIsFrozenDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular Object.isFrozen(obj)"}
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
                Estado intacto
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.isFrozen()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "❄️ BOOLEANO" : "⏳ EVALUANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "true / false" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.isFrozen(obj) para ver que consulta el estado sin mutar obj."}
        {phase === "running" && "⚙️ Inspeccionando extensibilidad y descriptores propios…"}
        {phase === "done" && "✅ Listo: Object.isFrozen() devolvió true o false sin mutar obj."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { a: 1 };\nObject.freeze(obj);\nconsole.log(Object.isFrozen(obj));",
    question: "¿Qué imprime `console.log(Object.isFrozen(obj))` tras congelar `obj` con `Object.freeze(obj)`?",
    hint: "Tras Object.freeze(obj), Object.isFrozen(obj) devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.freeze(obj) deja el objeto congelado, por lo que Object.isFrozen(obj) devuelve true." },
      { text: "false", correct: false, feedback: "❌ Tras Object.freeze(obj), el objeto está congelado y devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Object.isFrozen() devuelve un booleano (true)." },
      { text: "obj", correct: false, feedback: "❌ Devuelve true, no el objeto." },
    ],
    explanation: "`Object.isFrozen(obj)` devuelve `true` cuando el objeto está congelado.",
  },
  {
    code: "const obj = { a: 1 };\nconsole.log(Object.isFrozen(obj));",
    question: "¿Qué devuelve `Object.isFrozen({ a: 1 })` para un objeto literal común recién creado?",
    hint: "Un objeto literal común permite agregar, borrar y modificar propiedades, por lo que no está congelado (false).",
    options: [
      { text: "false", correct: true, feedback: "✅ Un objeto literal común es extensible y sus propiedades son configurables y escribibles, por lo que devuelve false." },
      { text: "true", correct: false, feedback: "❌ Un objeto recién creado con {} o { a: 1 } no está congelado." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un objeto válido y devuelve false." },
      { text: "null", correct: false, feedback: "❌ Devuelve el booleano false." },
    ],
    explanation: "Un objeto común sin congelar no está congelado y `Object.isFrozen()` devuelve `false`.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.isFrozen(123));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.isFrozen(123)` cuando el argumento no es un objeto?",
    hint: "En ES2015+, si el argumento no es un objeto, Object.isFrozen() devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto (como un número, string o booleano), Object.isFrozen() devuelve true." },
      { text: "false", correct: false, feedback: "❌ En ES2015+ devuelve true cuando el argumento no es un objeto." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un primitivo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano true." },
    ],
    explanation: "En ES2015+, `Object.isFrozen()` devuelve `true` si el argumento no es un objeto.",
  },
  {
    code: "const data = Object.freeze({ nested: { count: 1 } });\nconsole.log(Object.isFrozen(data), Object.isFrozen(data.nested));",
    question: "⚠️ Caso trampa: `data` se congeló con `Object.freeze()`, pero `data.nested` no. ¿Qué imprime el `console.log`?",
    hint: "Object.isFrozen() evalúa cada objeto por separado; data es true y data.nested es false.",
    options: [
      { text: "true false", correct: true, feedback: "✅ data está congelado (true), pero data.nested no fue congelado (false)." },
      { text: "true true", correct: false, feedback: "❌ Object.freeze() es superficial; data.nested no está congelado (false)." },
      { text: "false false", correct: false, feedback: "❌ data sí está congelado (true)." },
      { text: "false true", correct: false, feedback: "❌ data es true y data.nested es false." },
    ],
    explanation: "`Object.isFrozen(data)` es `true` mientras `Object.isFrozen(data.nested)` es `false` porque `Object.freeze()` es superficial.",
  },
  {
    code: "const obj = { a: 1 };\nObject.seal(obj);\nconsole.log(Object.isFrozen(obj));",
    question: "⚠️ Caso trampa: si solo llamás a `Object.seal(obj)` (sin congelar `a`), ¿qué devuelve `Object.isFrozen(obj)`?",
    hint: "En un objeto sellado, la propiedad 'a' sigue siendo escribible (writable: true), por lo que no está congelado (false).",
    options: [
      { text: "false (porque 'a' sigue escribible)", correct: true, feedback: "✅ Un objeto sellado con Object.seal() no está congelado si tiene propiedades de datos escribibles (Object.isFrozen(obj) es false)." },
      { text: "true", correct: false, feedback: "❌ Object.seal() sella el objeto, pero no lo congela si sus propiedades de datos siguen escribibles." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "Un objeto sellado solo está congelado si además ninguna de sus propiedades de datos es escribible (por ejemplo, un objeto vacío sellado `Object.seal({})` sí es congelado).",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.isFrozen(obj) el objeto recibido?",
    question: "¿`Object.isFrozen(obj)` modifica el objeto `obj`?",
    hint: "No, solo consulta su estado y devuelve un booleano.",
    options: [
      { text: "No, solo consulta si está congelado y devuelve un booleano", correct: true, feedback: "✅ Object.isFrozen() no muta el objeto; devuelve true o false." },
      { text: "Sí, congela obj si aún no lo estaba", correct: false, feedback: "❌ No congela el objeto; para congelar se usa Object.freeze()." },
      { text: "Sí, elimina propiedades configurables", correct: false, feedback: "❌ No modifica propiedades ni descriptores." },
      { text: "Solo muta si obj es un arreglo", correct: false, feedback: "❌ Nunca muta su argumento." },
    ],
    explanation: "`Object.isFrozen()` es una consulta de solo lectura que no muta su argumento.",
  },
  {
    code: "// ¿Qué devuelve Object.isFrozen(Object.seal({})) (un objeto vacío sellado)?",
    question: "¿Qué devuelve `Object.isFrozen(Object.seal({}))` para un objeto vacío recién sellado?",
    hint: "No es extensible y no tiene propiedades escribibles ni configurables, por lo que también cumple las condiciones de congelado (true).",
    options: [
      { text: "true", correct: true, feedback: "✅ Un objeto vacío sellado no es extensible y no tiene propiedades propias que sean configurables o escribibles, por lo que Object.isFrozen() devuelve true." },
      { text: "false", correct: false, feedback: "❌ Al no tener propiedades escribibles ni configurables y no ser extensible, devuelve true." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "En un objeto vacío sellado (`Object.seal({})`), se cumplen todas las condiciones de `Object.isFrozen()`, devolviendo `true`.",
  },
  {
    code: "// ¿Qué tipo de valor devuelve siempre Object.isFrozen()?",
    question: "¿Cuál es el tipo de retorno de `Object.isFrozen()`?",
    hint: "Un booleano (true o false).",
    options: [
      { text: "boolean (true o false)", correct: true, feedback: "✅ Object.isFrozen() siempre devuelve un valor booleano (true o false)." },
      { text: "El mismo objeto recibido", correct: false, feedback: "❌ Devuelve un booleano, no el objeto." },
      { text: "Un string con el estado", correct: false, feedback: "❌ Devuelve un boolean, no un string." },
      { text: "Un número", correct: false, feedback: "❌ Devuelve un boolean." },
    ],
    explanation: "`Object.isFrozen()` devuelve un `boolean`.",
  },
  {
    code: "// ¿Qué condiciones debe cumplir un objeto para que Object.isFrozen(obj) sea true?",
    question: "¿Cuál de las siguientes condiciones es necesaria para que `Object.isFrozen(obj)` devuelva `true`?",
    hint: "Que no sea extensible y que sus propiedades propias no sean configurables ni escribibles (en propiedades de datos).",
    options: [
      { text: "Que no sea extensible y que sus propiedades propias no sean configurables ni escribibles (propiedades de datos)", correct: true, feedback: "✅ Para estar congelado, el objeto debe ser no extensible y sus propiedades propias deben tener configurable: false (y writable: false si son de datos)." },
      { text: "Que tenga al menos una propiedad enumerable", correct: false, feedback: "❌ Incluso un objeto vacío congelado Object.freeze({}) devuelve true." },
      { text: "Que tenga prototipo null", correct: false, feedback: "❌ El prototipo no determina por sí solo si está congelado." },
      { text: "Que no tenga propiedades propias", correct: false, feedback: "❌ Un objeto con propiedades congeladas también devuelve true." },
    ],
    explanation: "`Object.isFrozen()` exige que el objeto no sea extensible y que sus propiedades propias no sean configurables ni (si son de datos) escribibles.",
  },
  {
    code: "// ¿Qué método se usa para congelar un objeto que hace que Object.isFrozen() devuelva true?",
    question: "¿Qué método estático congela un objeto?",
    hint: "Object.freeze().",
    options: [
      { text: "Object.freeze()", correct: true, feedback: "✅ Object.freeze(obj) congela el objeto para que Object.isFrozen(obj) devuelva true." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve las claves propias enumerables." },
      { text: "Object.entries()", correct: false, feedback: "❌ Object.entries() devuelve pares [clave, valor]." },
      { text: "Object.fromEntries()", correct: false, feedback: "❌ Object.fromEntries() crea un objeto a partir de pares [clave, valor]." },
    ],
    explanation: "`Object.freeze()` congela el objeto y `Object.isFrozen()` verifica si está congelado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.isFrozen(): evaluación booleana, sin mutación, alcance superficial y caso no-objeto en ES2015+." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de primitivos en ES2015+, objetos anidados o sellados que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.isFrozen(obj) devuelve un booleano indicando si está congelado, sin mutar obj." };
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

function ObjectIsFrozenChallenge() {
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
  objectIsFrozen: {
    emoji: "❄️",
    title: "Object.isFrozen()",
    desc: "devuelve un booleano indicando si un objeto está congelado, sin mutarlo",
    color: "#38bdf8",
    code: "Object.isFrozen(Object.freeze({ a: 1 })); // true",
    role: "Centro de esta página: método estático de Object para comprobar si un objeto está congelado.",
    extremo: "CONSULTA DE ESTADO",
    accion: "VERIFICA CONGELADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  objectFreezeComp: {
    emoji: "🧊",
    title: "Object.freeze()",
    desc: "aplica el congelamiento superficial sobre un objeto en el lugar",
    color: "#4ade80",
    code: "const o = { a: 1 }; Object.freeze(o); Object.isFrozen(o); // true",
    role: "Método que congela el objeto para que Object.isFrozen() pase a devolver true.",
    extremo: "APLICAR CONGELADO",
    accion: "CONGELA OBJETO",
    retorno: "Object (misma ref)",
    muta: "SÍ",
    costo: "O(propiedades)",
  },
  isSealedComp: {
    emoji: "🔒",
    title: "Object.isSealed()",
    desc: "comprueba si el objeto está sellado (estructura fija, pero puede permitir valores escribibles)",
    color: "#fbbf24",
    code: "Object.isSealed(Object.seal({ a: 1 })); // true",
    role: "Comprueba el nivel de sellado; un objeto sellado solo es frozen si no tiene propiedades de datos escribibles.",
    extremo: "CONSULTA SELLADO",
    accion: "VERIFICA SELLADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  isExtensibleComp: {
    emoji: "🚧",
    title: "Object.isExtensible()",
    desc: "comprueba si es posible agregar nuevas propiedades a un objeto",
    color: "#c084fc",
    code: "Object.isExtensible(Object.freeze({})); // false",
    role: "Requisito necesario para estar congelado: el objeto no debe ser extensible.",
    extremo: "CONSULTA EXTENSIBLE",
    accion: "VERIFICA EXTENSIÓN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectIsFrozenConceptMap() {
  const [selected, setSelected] = useState("objectIsFrozen");

  const positions = {
    objectIsFrozen: { x: 330, y: 170 },
    objectFreezeComp: { x: 40, y: 20 },
    isSealedComp: { x: 620, y: 20 },
    isExtensibleComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oifConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-of", target: "objectFreezeComp", sh: "l", th: "b", label: "crea estado congelado", color: "#4ade80", animated: true },
    { id: "e-is", target: "isSealedComp", sh: "r", th: "b", label: "consulta relacionada", color: "#fbbf24" },
    { id: "e-ie", target: "isExtensibleComp", sh: "b", th: "t", label: "requisito base", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectIsFrozen",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectIsFrozen" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-is-frozen") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-is-frozen", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.isFrozen() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectIsFrozenPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">❄️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.isFrozen()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.isFrozen()</code> determina si un objeto está congelado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que devuelve un booleano (<code>true</code> o <code>false</code>) indicando si el objeto dado está congelado (no extensible y con propiedades propias no configurables ni escribibles), sin mutarlo. En ES2015+, si el argumento no es un objeto, devuelve <code>true</code>.
        </p>
        <CodeBlock code={"const libre = { x: 1 };\nconst hielo = Object.freeze({ x: 1 });\nconsole.log(Object.isFrozen(libre)); // false\nconsole.log(Object.isFrozen(hielo)); // true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar en tiempo de ejecución si un objeto ya fue congelado con <code>Object.freeze()</code></li>
          <li>Validar precondiciones en aserciones, pruebas unitarias o funciones defensivas</li>
          <li>Evitar intentar mutar objetos congelados que lanzarían <code>TypeError</code> en modo estricto</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, devuelve <code>true</code>). Evalúa sin mutar si el objeto no es extensible y si todas sus propiedades propias tienen <code>configurable: false</code> y (cuando son propiedades de datos) <code>writable: false</code>. Como el congelamiento es superficial, comprobar el objeto contenedor no verifica automáticamente el estado de objetos anidados.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              El objeto a comprobar (si en ES2015+ no es un objeto, devuelve <code>true</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si el objeto está congelado (o si en ES2015+ no es un objeto); de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.isFrozen()</code> con objetos congelados, objetos mutables, la trampa de propiedades anidadas y el caso no-objeto en ES2015+.
        </p>
        <ObjectIsFrozenSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectIsFrozenExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectIsFrozenDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comprobar un objeto congelado vs uno mutable</h4>
            <CodeBlock code={"const a = Object.freeze({ ok: true });\nconst b = { ok: true };\nconsole.log(Object.isFrozen(a)); // true\nconsole.log(Object.isFrozen(b)); // false"} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar sub-objetos por separado</h4>
            <CodeBlock code={"const cfg = Object.freeze({ meta: { version: 1 } });\nconsole.log(Object.isFrozen(cfg)); // true\nconsole.log(Object.isFrozen(cfg.meta)); // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Caso trampa en ES2015+: argumento que no es un objeto</h4>
            <CodeBlock code={"// En ES2015+, cualquier valor que no sea un objeto devuelve true\nconsole.log(Object.isFrozen('abc')); // true\nconsole.log(Object.isFrozen(0)); // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que Object.isFrozen(obj) === true implica que los objetos anidados también están congelados</strong>
              La comprobación es superficial: un objeto anidado dentro de <code>obj</code> puede tener <code>Object.isFrozen(obj.sub) === false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que en ES2015+ valores no-objeto devuelven true</strong>
              Pasar un primitivo (como un número, string o booleano) en ES2015+ devuelve <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir Object.isFrozen() con Object.isSealed()</strong>
              Un objeto sellado con propiedades de datos escribibles no está congelado (<code>Object.isFrozen()</code> devuelve <code>false</code>).
            </div>
          </div>
        </div>

        <ObjectIsFrozenChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Guardas antes de mutar:</strong> verificar si un objeto está congelado antes de intentar modificarlo.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y validaciones:</strong> confirmar que una función devolvió o dejó un objeto congelado.</li>
          <li><Briefcase size={14} /> <strong>Auditoría de objetos anidados:</strong> revisar cada nivel de referencia si se requiere verificar congelamiento más allá del primer nivel.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectIsFrozenConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.isFrozen(obj)</code> es como <strong>tocar la superficie de un bloque de hielo con un detector</strong> para saber si ese bloque está congelado sin romperlo ni derretirlo—sabiendo que si adentro hay una cajita aparte, tenés que tocar esa cajita por separado.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/isFrozen" target="_blank" rel="noreferrer">
              Object.isFrozen()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.isfrozen)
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
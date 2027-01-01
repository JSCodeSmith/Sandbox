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
import "./ObjectIsSealedPage.css";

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
function IsSealedFlowNode({ data }) {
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

function IsSealedConceptNode({ data }) {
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

const nodeTypes = { oisFlow: IsSealedFlowNode, oisConcept: IsSealedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_IS_SEALED_CASES = [
  {
    id: "SEALED_OBJ",
    tag: "OBJETO SELLADO",
    title: "Object.isSealed(Object.seal({ a: 1 }))",
    code: "const obj = Object.seal({ a: 1 });\nObject.isSealed(obj); // true",
    run: () => {
      const obj = Object.seal({ a: 1 });
      const res = Object.isSealed(obj);
      return {
        trap: false,
        value: String(res),
        detail: "No extensible + sin configurar",
      };
    },
    note: "Un objeto está sellado cuando no es extensible y todas sus propiedades propias tienen configurable: false (aunque valores escribibles sigan siendo editables).",
  },
  {
    id: "MUTABLE_OBJ",
    tag: "OBJETO MUTABLE",
    title: "Object.isSealed({ a: 1 })",
    code: "const obj = { a: 1 };\nObject.isSealed(obj); // false",
    run: () => {
      const obj = { a: 1 };
      const res = Object.isSealed(obj);
      return {
        trap: false,
        value: String(res),
        detail: "Extensible y configurable",
      };
    },
    note: "Un objeto literal común es extensible y sus propiedades son configurables, por lo que Object.isSealed() devuelve false.",
  },
  {
    id: "SHALLOW_NESTED_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Object.isSealed(outer) vs Object.isSealed(outer.sub)",
    code: "const outer = Object.seal({ sub: { x: 1 } });\n// Object.isSealed(outer) -> true\n// Object.isSealed(outer.sub) -> false",
    run: () => {
      const outer = Object.seal({ sub: { x: 1 } });
      return {
        trap: true,
        value: `outer: ${String(Object.isSealed(outer))} | outer.sub: ${String(Object.isSealed(outer.sub))}`,
        detail: "Consulta superficial: sub es false",
      };
    },
    note: "Caso trampa: Object.isSealed(outer) puede ser true mientras un objeto anidado outer.sub no esté sellado (false).",
  },
  {
    id: "NON_OBJECT_ES6_TRAP",
    tag: "TRAMPA NO OBJETO (ES6+)",
    title: "Object.isSealed('abc') en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, devuelve true\nObject.isSealed('abc'); // true",
    run: () => {
      const res = Object.isSealed("abc");
      return {
        trap: true,
        value: String(res),
        detail: "No objeto en ES2015+ -> true",
      };
    },
    note: "Caso trampa: en ES2015+ (ES6+), si el argumento no es un objeto (como un string, número o booleano), Object.isSealed() devuelve true.",
  },
];

function ObjectIsSealedSimulator() {
  const [selectedId, setSelectedId] = useState("SEALED_OBJ");
  const [simResult, setSimResult] = useState(() => OBJECT_IS_SEALED_CASES[0].run());

  const current = OBJECT_IS_SEALED_CASES.find((c) => c.id === selectedId) || OBJECT_IS_SEALED_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_IS_SEALED_CASES.find((c) => c.id === id) || OBJECT_IS_SEALED_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("SEALED_OBJ");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_IS_SEALED_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.isSealed(obj)</code>:
          </div>

          <div className="oisl-cases-grid">
            {OBJECT_IS_SEALED_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oisl-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "sealed"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oisl-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "BOOLEAN"}</span>
                  </div>
                  <div className="oisl-case-key">{c.title}</div>
                  <div className="oisl-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oisl-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.isSealed(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 18 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> (<code>true</code> o <code>false</code>) sin mutar el argumento.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.isSealed()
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
            className={`state-value state-badge ${isTrap ? "oisl-trap" : "oisl-ok"}`}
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
  { tag: "paso 1 · verificar si es objeto (ES2015+)", line: "// Si el argumento no es un objeto, Object.isSealed() devuelve true" },
  { tag: "paso 2 · comprobar no extensibilidad", line: "// Verifica que no se puedan agregar nuevas propiedades (isExtensible === false)" },
  { tag: "paso 3 · comprobar no configurabilidad propia", line: "// Verifica que todas las propiedades propias tengan configurable: false" },
  { tag: "paso 4 · retornar booleano sin mutar", line: "const sellado = Object.isSealed(obj); // true o false" },
];

function ObjectIsSealedExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["is1", "is2", "is3", "is4"];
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
      id: "is1", type: "oisFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO DE ARGUMENTO", title: "obj", desc: "En ES2015+, si no es un objeto devuelve true", color: "#38bdf8", state: stateOf("is1") },
    },
    {
      id: "is2", type: "oisFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTENSIBILIDAD", title: "No extensible", desc: "Comprueba que no acepte propiedades nuevas", color: "#fbbf24", state: stateOf("is2") },
    },
    {
      id: "is3", type: "oisFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PROPIEDADES PROPIAS", title: "configurable: false", desc: "Verifica que todas las propiedades propias no sean configurables", color: "#4ade80", state: stateOf("is3") },
    },
    {
      id: "is4", type: "oisFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "boolean", desc: "Devuelve true o false sin mutar obj", color: "#c084fc", state: stateOf("is4") },
    },
  ];

  const edges = [
    ["is1", "is2", "si es objeto"],
    ["is2", "is3", "revisa descriptores"],
    ["is3", "is4", "retorna boolean"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.isSealed()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo evalúa Object.isSealed()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.isSealed() devuelve un booleano sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectIsSealedDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular Object.isSealed(obj)"}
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
          <span className="mut-arrow-label">Object.isSealed()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔏 BOOLEANO" : "⏳ EVALUANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.isSealed(obj) para ver que consulta el estado sin mutar obj."}
        {phase === "running" && "⚙️ Inspeccionando extensibilidad y configurabilidad propia…"}
        {phase === "done" && "✅ Listo: Object.isSealed() devolvió true o false sin mutar obj."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { a: 1 };\nObject.seal(obj);\nconsole.log(Object.isSealed(obj));",
    question: "¿Qué imprime `console.log(Object.isSealed(obj))` tras sellar `obj` con `Object.seal(obj)`?",
    hint: "Tras Object.seal(obj), Object.isSealed(obj) devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.seal(obj) deja el objeto sellado, por lo que Object.isSealed(obj) devuelve true." },
      { text: "false", correct: false, feedback: "❌ Tras Object.seal(obj), el objeto está sellado y devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Object.isSealed() devuelve un booleano (true)." },
      { text: "obj", correct: false, feedback: "❌ Devuelve true, no el objeto." },
    ],
    explanation: "`Object.isSealed(obj)` devuelve `true` cuando el objeto está sellado.",
  },
  {
    code: "const obj = { a: 1 };\nconsole.log(Object.isSealed(obj));",
    question: "¿Qué devuelve `Object.isSealed({ a: 1 })` para un objeto literal común recién creado?",
    hint: "Un objeto literal común es extensible y sus propiedades son configurables, por lo que no está sellado (false).",
    options: [
      { text: "false", correct: true, feedback: "✅ Un objeto literal común no está sellado y Object.isSealed() devuelve false." },
      { text: "true", correct: false, feedback: "❌ Un objeto recién creado con { a: 1 } no está sellado." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un objeto válido y devuelve false." },
      { text: "null", correct: false, feedback: "❌ Devuelve el booleano false." },
    ],
    explanation: "Un objeto común sin sellar no está sellado y `Object.isSealed()` devuelve `false`.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.isSealed(false));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.isSealed(false)` cuando el argumento no es un objeto?",
    hint: "En ES2015+, si el argumento no es un objeto, Object.isSealed() devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto (como un booleano, número o string), Object.isSealed() devuelve true." },
      { text: "false", correct: false, feedback: "❌ En ES2015+ devuelve true cuando el argumento no es un objeto." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un primitivo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano true." },
    ],
    explanation: "En ES2015+, `Object.isSealed()` devuelve `true` si el argumento no es un objeto.",
  },
  {
    code: "const box = Object.seal({ nested: { val: 1 } });\nconsole.log(Object.isSealed(box), Object.isSealed(box.nested));",
    question: "⚠️ Caso trampa: `box` se selló con `Object.seal()`, pero `box.nested` no. ¿Qué imprime el `console.log`?",
    hint: "Object.isSealed() evalúa cada objeto por separado; box es true y box.nested es false.",
    options: [
      { text: "true false", correct: true, feedback: "✅ box está sellado (true), pero box.nested no fue sellado (false)." },
      { text: "true true", correct: false, feedback: "❌ Object.seal() es superficial; box.nested no está sellado (false)." },
      { text: "false false", correct: false, feedback: "❌ box sí está sellado (true)." },
      { text: "false true", correct: false, feedback: "❌ box es true y box.nested es false." },
    ],
    explanation: "`Object.isSealed(box)` es `true` mientras `Object.isSealed(box.nested)` es `false` porque `Object.seal()` es superficial.",
  },
  {
    code: "const obj = Object.freeze({ a: 1 });\nconsole.log(Object.isSealed(obj));",
    question: "⚠️ Caso trampa: si un objeto fue congelado con `Object.freeze({ a: 1 })`, ¿qué devuelve `Object.isSealed(obj)`?",
    hint: "Un objeto congelado también cumple las condiciones de sellado (no extensible y propiedades propias no configurables): true.",
    options: [
      { text: "true", correct: true, feedback: "✅ Todo objeto congelado también está sellado (no es extensible y sus propiedades propias tienen configurable: false), por lo que Object.isSealed() devuelve true." },
      { text: "false", correct: false, feedback: "❌ Congelar impide aún más cosas que sellar, por lo que un objeto congelado también es considerado sellado (true)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "Todo objeto congelado también cumple las condiciones de sellado, por lo que `Object.isSealed()` devuelve `true`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.isSealed(obj) el objeto recibido?",
    question: "¿`Object.isSealed(obj)` modifica el objeto `obj`?",
    hint: "No, solo consulta su estado y devuelve un booleano.",
    options: [
      { text: "No, solo consulta si está sellado y devuelve un booleano", correct: true, feedback: "✅ Object.isSealed() no muta el objeto; devuelve true o false." },
      { text: "Sí, sella obj si aún no lo estaba", correct: false, feedback: "❌ No sella el objeto; para sellar se usa Object.seal()." },
      { text: "Sí, elimina propiedades no configurables", correct: false, feedback: "❌ No modifica propiedades ni descriptores." },
      { text: "Solo muta si obj tiene getters", correct: false, feedback: "❌ Nunca muta su argumento." },
    ],
    explanation: "`Object.isSealed()` es una consulta de solo lectura que no muta su argumento.",
  },
  {
    code: "const obj = Object.preventExtensions({ a: 1 });\nconsole.log(Object.isSealed(obj));",
    question: "⚠️ Caso trampa: si solo llamaste a `Object.preventExtensions({ a: 1 })` (sin sellar), ¿qué devuelve `Object.isSealed(obj)`?",
    hint: "La propiedad 'a' sigue siendo configurable (configurable: true), por lo que no está sellado (false).",
    options: [
      { text: "false (porque 'a' sigue siendo configurable)", correct: true, feedback: "✅ Object.preventExtensions() impide agregar propiedades, pero 'a' sigue siendo configurable, así que Object.isSealed(obj) es false." },
      { text: "true", correct: false, feedback: "❌ preventExtensions() por sí solo no marca las propiedades existentes como configurable: false." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "Para que `Object.isSealed(obj)` sea `true`, el objeto no debe ser extensible y todas sus propiedades propias deben tener `configurable: false`.",
  },
  {
    code: "// ¿Qué tipo de valor devuelve siempre Object.isSealed()?",
    question: "¿Cuál es el tipo de retorno de `Object.isSealed()`?",
    hint: "Un booleano (true o false).",
    options: [
      { text: "boolean (true o false)", correct: true, feedback: "✅ Object.isSealed() siempre devuelve un valor booleano (true o false)." },
      { text: "El mismo objeto recibido", correct: false, feedback: "❌ Devuelve un booleano, no el objeto." },
      { text: "Un arreglo de claves", correct: false, feedback: "❌ Devuelve un boolean, no un arreglo." },
      { text: "Un número", correct: false, feedback: "❌ Devuelve un boolean." },
    ],
    explanation: "`Object.isSealed()` devuelve un `boolean`.",
  },
  {
    code: "// ¿Qué condiciones debe cumplir un objeto para que Object.isSealed(obj) sea true?",
    question: "¿Cuál de las siguientes condiciones es necesaria para que `Object.isSealed(obj)` devuelva `true`?",
    hint: "Que no sea extensible y que todas sus propiedades propias tengan configurable: false.",
    options: [
      { text: "Que no sea extensible y que todas sus propiedades propias tengan configurable: false", correct: true, feedback: "✅ Un objeto está sellado cuando no es extensible y todas sus propiedades propias no son configurables." },
      { text: "Que ninguna propiedad tenga writable: true", correct: false, feedback: "❌ Las propiedades de datos selladas pueden seguir teniendo writable: true." },
      { text: "Que el objeto no tenga propiedades", correct: false, feedback: "❌ Un objeto con propiedades selladas también devuelve true." },
      { text: "Que tenga prototipo null", correct: false, feedback: "❌ El prototipo no define por sí solo si está sellado." },
    ],
    explanation: "`Object.isSealed()` requiere que el objeto no sea extensible y que sus propiedades propias tengan `configurable: false`.",
  },
  {
    code: "// ¿Qué método se usa para sellar un objeto que hace que Object.isSealed() devuelva true?",
    question: "¿Qué método estático sella un objeto?",
    hint: "Object.seal().",
    options: [
      { text: "Object.seal()", correct: true, feedback: "✅ Object.seal(obj) sella el objeto para que Object.isSealed(obj) devuelva true." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve las claves propias enumerables." },
      { text: "Object.entries()", correct: false, feedback: "❌ Object.entries() devuelve pares [clave, valor]." },
      { text: "Object.fromEntries()", correct: false, feedback: "❌ Object.fromEntries() crea un objeto a partir de pares [clave, valor]." },
    ],
    explanation: "`Object.seal()` sella el objeto y `Object.isSealed()` verifica si está sellado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.isSealed(): evaluación booleana, sin mutación, alcance superficial y caso no-objeto en ES2015+." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de primitivos en ES2015+, objetos anidados o congelados/no-extensibles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.isSealed(obj) devuelve un booleano indicando si está sellado, sin mutar obj." };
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

function ObjectIsSealedChallenge() {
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
  objectIsSealed: {
    emoji: "🔏",
    title: "Object.isSealed()",
    desc: "devuelve un booleano indicando si un objeto está sellado, sin mutarlo",
    color: "#38bdf8",
    code: "Object.isSealed(Object.seal({ a: 1 })); // true",
    role: "Centro de esta página: método estático de Object para comprobar si un objeto está sellado.",
    extremo: "CONSULTA DE ESTADO",
    accion: "VERIFICA SELLADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  objectSealComp: {
    emoji: "🔒",
    title: "Object.seal()",
    desc: "aplica el sellado superficial sobre un objeto en el lugar",
    color: "#4ade80",
    code: "const o = { a: 1 }; Object.seal(o); Object.isSealed(o); // true",
    role: "Método que sella el objeto para que Object.isSealed() pase a devolver true.",
    extremo: "APLICAR SELLADO",
    accion: "SELLA OBJETO",
    retorno: "Object (misma ref)",
    muta: "SÍ",
    costo: "O(propiedades)",
  },
  isFrozenComp: {
    emoji: "❄️",
    title: "Object.isFrozen()",
    desc: "comprueba si el objeto está congelado (no extensible y sin escritura/configuración)",
    color: "#fbbf24",
    code: "Object.isFrozen(Object.freeze({ a: 1 })); // true",
    role: "Verifica un estado más restrictivo; todo objeto congelado también está sellado.",
    extremo: "CONSULTA CONGELADO",
    accion: "VERIFICA CONGELADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  isExtensibleComp: {
    emoji: "🚧",
    title: "Object.isExtensible()",
    desc: "comprueba si es posible agregar nuevas propiedades a un objeto",
    color: "#c084fc",
    code: "Object.isExtensible(Object.seal({})); // false",
    role: "Requisito necesario para estar sellado: el objeto no debe ser extensible.",
    extremo: "CONSULTA EXTENSIBLE",
    accion: "VERIFICA EXTENSIÓN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectIsSealedConceptMap() {
  const [selected, setSelected] = useState("objectIsSealed");

  const positions = {
    objectIsSealed: { x: 330, y: 170 },
    objectSealComp: { x: 40, y: 20 },
    isFrozenComp: { x: 620, y: 20 },
    isExtensibleComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oisConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-os", target: "objectSealComp", sh: "l", th: "b", label: "crea estado sellado", color: "#4ade80", animated: true },
    { id: "e-if", target: "isFrozenComp", sh: "r", th: "b", label: "estado más estricto", color: "#fbbf24" },
    { id: "e-ie", target: "isExtensibleComp", sh: "b", th: "t", label: "requisito base", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectIsSealed",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectIsSealed" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-is-sealed") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-is-sealed", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.isSealed() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectIsSealedPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔏</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.isSealed()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.isSealed()</code> determina si un objeto está sellado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que devuelve un booleano (<code>true</code> o <code>false</code>) indicando si el objeto dado está sellado (no extensible y con propiedades propias no configurables), sin mutarlo. En ES2015+, si el argumento no es un objeto, devuelve <code>true</code>.
        </p>
        <CodeBlock code={"const abierto = { x: 1 };\nconst sellado = Object.seal({ x: 1 });\nconsole.log(Object.isSealed(abierto)); // false\nconsole.log(Object.isSealed(sellado)); // true"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar en tiempo de ejecución si un objeto ya fue sellado con <code>Object.seal()</code></li>
          <li>Validar precondiciones en pruebas unitarias, aserciones o funciones defensivas</li>
          <li>Evitar intentar agregar o borrar propiedades en objetos sellados dentro de modo estricto</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, devuelve <code>true</code>). Evalúa sin mutar si el objeto no es extensible y si todas sus propiedades propias tienen <code>configurable: false</code>. A diferencia de <code>Object.isFrozen()</code>, no exige que las propiedades de datos sean no escribibles, y como el sellado es superficial, no verifica automáticamente objetos anidados.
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
              <code>true</code> si el objeto está sellado (o si en ES2015+ no es un objeto); de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.isSealed()</code> con objetos sellados, objetos mutables, la trampa de propiedades anidadas y el caso no-objeto en ES2015+.
        </p>
        <ObjectIsSealedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectIsSealedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectIsSealedDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comprobar un objeto sellado vs uno mutable</h4>
            <CodeBlock code={"const a = Object.seal({ puntos: 0 });\nconst b = { puntos: 0 };\nconsole.log(Object.isSealed(a)); // true\nconsole.log(Object.isSealed(b)); // false"} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar sub-objetos por separado</h4>
            <CodeBlock code={"const cfg = Object.seal({ meta: { etapa: 1 } });\nconsole.log(Object.isSealed(cfg)); // true\nconsole.log(Object.isSealed(cfg.meta)); // false"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Caso trampa en ES2015+: argumento que no es un objeto</h4>
            <CodeBlock code={"// En ES2015+, cualquier valor que no sea un objeto devuelve true\nconsole.log(Object.isSealed('hola')); // true\nconsole.log(Object.isSealed(99)); // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que Object.isSealed(obj) === true implica que los objetos anidados también están sellados</strong>
              La comprobación es superficial: un objeto anidado dentro de <code>obj</code> puede tener <code>Object.isSealed(obj.sub) === false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que en ES2015+ valores no-objeto devuelven true</strong>
              Pasar un primitivo (como un string, número o booleano) en ES2015+ devuelve <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.isSealed() exige que las propiedades no sean escribibles</strong>
              Un objeto sellado puede tener propiedades de datos escribibles (<code>writable: true</code>) y aun así <code>Object.isSealed()</code> devuelve <code>true</code>.
            </div>
          </div>
        </div>

        <ObjectIsSealedChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Guardas de estructura:</strong> verificar si un objeto tiene su esquema sellado antes de intentar agregar o borrar propiedades.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y validaciones:</strong> confirmar que un objeto fue sellado sin impedir la actualización de valores escribibles.</li>
          <li><Briefcase size={14} /> <strong>Auditoría de objetos anidados:</strong> inspeccionar cada sub-objeto por separado cuando se requiere verificar más allá del primer nivel.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectIsSealedConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.isSealed(obj)</code> es como <strong>revisar si una caja tiene el pestillo puesto</strong> para saber si su estructura está cerrada sin forzarla ni abrirla—recordando que si adentro hay otra cajita, tenés que revisar esa otra cajita por separado.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/isSealed" target="_blank" rel="noreferrer">
              Object.isSealed()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.issealed)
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
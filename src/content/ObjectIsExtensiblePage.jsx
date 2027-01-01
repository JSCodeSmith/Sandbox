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
import "./ObjectIsExtensiblePage.css";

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
function IsExtensibleFlowNode({ data }) {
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

function IsExtensibleConceptNode({ data }) {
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

const nodeTypes = { oieFlow: IsExtensibleFlowNode, oieConcept: IsExtensibleConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_IS_EXTENSIBLE_CASES = [
  {
    id: "EXTENSIBLE_OBJ",
    tag: "OBJETO EXTENSIBLE",
    title: "Object.isExtensible({ a: 1 })",
    code: "const obj = { a: 1 };\nObject.isExtensible(obj); // true",
    run: () => {
      const obj = { a: 1 };
      const res = Object.isExtensible(obj);
      return {
        trap: false,
        value: String(res),
        detail: "Acepta nuevas propiedades",
      };
    },
    note: "Un objeto recién creado permite agregar nuevas propiedades por defecto, por lo que Object.isExtensible() devuelve true.",
  },
  {
    id: "NON_EXTENSIBLE_OBJ",
    tag: "NO EXTENSIBLE",
    title: "Object.isExtensible(Object.preventExtensions({}))",
    code: "const obj = Object.preventExtensions({});\nObject.isExtensible(obj); // false",
    run: () => {
      const obj = Object.preventExtensions({});
      const res = Object.isExtensible(obj);
      return {
        trap: false,
        value: String(res),
        detail: "No acepta nuevas propiedades",
      };
    },
    note: "Tras Object.preventExtensions(), Object.seal() o Object.freeze(), el objeto deja de ser extensible y Object.isExtensible() devuelve false.",
  },
  {
    id: "SHALLOW_NESTED_TRAP",
    tag: "TRAMPA SUPERFICIAL",
    title: "Object.isExtensible(outer) vs outer.sub",
    code: "const outer = Object.preventExtensions({ sub: {} });\n// Object.isExtensible(outer) -> false\n// Object.isExtensible(outer.sub) -> true",
    run: () => {
      const outer = Object.preventExtensions({ sub: {} });
      return {
        trap: true,
        value: `outer: ${String(Object.isExtensible(outer))} | outer.sub: ${String(Object.isExtensible(outer.sub))}`,
        detail: "Consulta superficial: sub es true",
      };
    },
    note: "Caso trampa: Object.isExtensible(outer) puede ser false mientras un objeto anidado outer.sub siga siendo extensible (true).",
  },
  {
    id: "NON_OBJECT_ES6_TRAP",
    tag: "TRAMPA NO OBJETO (ES6+)",
    title: "Object.isExtensible(1) en ES2015+",
    code: "// En ES2015+, si el argumento no es un objeto, devuelve false\nObject.isExtensible(1); // false",
    run: () => {
      const res = Object.isExtensible(1);
      return {
        trap: true,
        value: String(res),
        detail: "No objeto en ES2015+ -> false",
      };
    },
    note: "Caso trampa: en ES2015+ (ES6+), si el argumento no es un objeto (como un número, string o booleano), Object.isExtensible() devuelve false.",
  },
];

function ObjectIsExtensibleSimulator() {
  const [selectedId, setSelectedId] = useState("EXTENSIBLE_OBJ");
  const [simResult, setSimResult] = useState(() => OBJECT_IS_EXTENSIBLE_CASES[0].run());

  const current = OBJECT_IS_EXTENSIBLE_CASES.find((c) => c.id === selectedId) || OBJECT_IS_EXTENSIBLE_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_IS_EXTENSIBLE_CASES.find((c) => c.id === id) || OBJECT_IS_EXTENSIBLE_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("EXTENSIBLE_OBJ");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_IS_EXTENSIBLE_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.isExtensible(obj)</code>:
          </div>

          <div className="oiext-cases-grid">
            {OBJECT_IS_EXTENSIBLE_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oiext-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "ext"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oiext-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "BOOLEAN"}</span>
                  </div>
                  <div className="oiext-case-key">{c.title}</div>
                  <div className="oiext-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="oiext-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.isExtensible(obj)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 18 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> (<code>true</code> o <code>false</code>) sin mutar el argumento.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.isExtensible()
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
            className={`state-value state-badge ${isTrap ? "oiext-trap" : "oiext-ok"}`}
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
  { tag: "paso 1 · verificar si es objeto (ES2015+)", line: "// Si el argumento no es un objeto, Object.isExtensible() devuelve false" },
  { tag: "paso 2 · consultar estado de extensibilidad", line: "// Revisa si el objeto permite agregar nuevas propiedades" },
  { tag: "paso 3 · evaluar nivel directo (sin mutar)", line: "// No altera propiedades ni descriptores del objeto" },
  { tag: "paso 4 · retornar booleano", line: "const extensible = Object.isExtensible(obj); // true o false" },
];

function ObjectIsExtensibleExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ie1", "ie2", "ie3", "ie4"];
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
      id: "ie1", type: "oieFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TIPO DE ARGUMENTO", title: "obj", desc: "En ES2015+, si no es un objeto devuelve false", color: "#38bdf8", state: stateOf("ie1") },
    },
    {
      id: "ie2", type: "oieFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTENSIBILIDAD", title: "¿Acepta nuevas claves?", desc: "Comprueba si se pueden agregar propiedades nuevas", color: "#fbbf24", state: stateOf("ie2") },
    },
    {
      id: "ie3", type: "oieFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SIN MUTACIÓN", title: "Solo lectura", desc: "Evalúa el objeto sin modificarlo", color: "#4ade80", state: stateOf("ie3") },
    },
    {
      id: "ie4", type: "oieFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "boolean", desc: "Devuelve true o false", color: "#c084fc", state: stateOf("ie4") },
    },
  ];

  const edges = [
    ["ie1", "ie2", "si es objeto"],
    ["ie2", "ie3", "consulta directa"],
    ["ie3", "ie4", "retorna boolean"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.isExtensible()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo evalúa Object.isExtensible()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.isExtensible() devuelve un booleano sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CONSULTA SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectIsExtensibleDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Consultando…" : "Simular Object.isExtensible(obj)"}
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
          <span className="mut-arrow-label">Object.isExtensible()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔓 BOOLEANO" : "⏳ EVALUANDO"}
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
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.isExtensible(obj) para ver que consulta la extensibilidad sin mutar obj."}
        {phase === "running" && "⚙️ Consultando si el objeto acepta nuevas propiedades…"}
        {phase === "done" && "✅ Listo: Object.isExtensible() devolvió true o false sin mutar obj."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { a: 1 };\nconsole.log(Object.isExtensible(obj));",
    question: "¿Qué devuelve `Object.isExtensible({ a: 1 })` para un objeto normal recién creado?",
    hint: "Por defecto, un objeto nuevo es extensible (true).",
    options: [
      { text: "true", correct: true, feedback: "✅ Un objeto común recién creado permite agregar nuevas propiedades, por lo que Object.isExtensible() devuelve true." },
      { text: "false", correct: false, feedback: "❌ Un objeto común recién creado es extensible por defecto (true)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un objeto válido y devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano true." },
    ],
    explanation: "Los objetos en JavaScript son extensibles por defecto hasta que se les impide agregar propiedades.",
  },
  {
    code: "const obj = { a: 1 };\nObject.preventExtensions(obj);\nconsole.log(Object.isExtensible(obj));",
    question: "¿Qué imprime `console.log(Object.isExtensible(obj))` tras llamar a `Object.preventExtensions(obj)`?",
    hint: "Tras Object.preventExtensions(obj), ya no se pueden agregar propiedades nuevas (false).",
    options: [
      { text: "false", correct: true, feedback: "✅ Object.preventExtensions(obj) impide agregar nuevas propiedades, por lo que Object.isExtensible(obj) devuelve false." },
      { text: "true", correct: false, feedback: "❌ Tras Object.preventExtensions(obj), el objeto ya no es extensible (false)." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano false." },
      { text: "obj", correct: false, feedback: "❌ Devuelve un booleano, no el objeto." },
    ],
    explanation: "`Object.preventExtensions(obj)` hace que `Object.isExtensible(obj)` devuelva `false`.",
  },
  {
    code: "// ES2015+ (ES6+)\nconsole.log(Object.isExtensible('hola'));",
    question: "⚠️ Caso trampa: en ES2015+ (ES6+), ¿qué devuelve `Object.isExtensible('hola')` cuando el argumento no es un objeto?",
    hint: "A diferencia de isFrozen/isSealed (que devuelven true en ES2015+ para no objetos), Object.isExtensible() devuelve false.",
    options: [
      { text: "false", correct: true, feedback: "✅ En ES2015+, si el argumento no es un objeto, Object.isExtensible() devuelve false." },
      { text: "true", correct: false, feedback: "❌ Trampa clásica: Object.isExtensible() devuelve false para valores que no son objetos en ES2015+." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ En ES2015+ no lanza TypeError al recibir un primitivo." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano false." },
    ],
    explanation: "En ES2015+, `Object.isExtensible()` devuelve `false` cuando el argumento no es un objeto.",
  },
  {
    code: "const wrap = Object.preventExtensions({ inner: {} });\nconsole.log(Object.isExtensible(wrap), Object.isExtensible(wrap.inner));",
    question: "⚠️ Caso trampa: `wrap` pasó por `Object.preventExtensions()`, pero `wrap.inner` no. ¿Qué imprime el `console.log`?",
    hint: "La consulta es superficial: wrap es false y wrap.inner es true.",
    options: [
      { text: "false true", correct: true, feedback: "✅ wrap no es extensible (false), pero wrap.inner sigue siendo extensible (true)." },
      { text: "false false", correct: false, feedback: "❌ Object.preventExtensions() es superficial; wrap.inner sigue siendo extensible (true)." },
      { text: "true true", correct: false, feedback: "❌ wrap ya no es extensible (false)." },
      { text: "true false", correct: false, feedback: "❌ wrap es false y wrap.inner es true." },
    ],
    explanation: "`Object.isExtensible(wrap)` es `false`, pero `Object.isExtensible(wrap.inner)` es `true` porque el bloqueo es superficial.",
  },
  {
    code: "const frozen = Object.freeze({ x: 1 });\nconsole.log(Object.isExtensible(frozen));",
    question: "⚠️ Caso trampa: si un objeto está congelado con `Object.freeze()`, ¿qué devuelve `Object.isExtensible(frozen)`?",
    hint: "Un objeto congelado tampoco permite agregar nuevas propiedades: false.",
    options: [
      { text: "false", correct: true, feedback: "✅ Un objeto congelado no es extensible, por lo que Object.isExtensible(frozen) devuelve false." },
      { text: "true", correct: false, feedback: "❌ Congelar un objeto también impide agregar propiedades nuevas (false)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "Congelar o sellar un objeto implica que tampoco es extensible (`Object.isExtensible()` devuelve `false`).",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta Object.isExtensible(obj) el objeto recibido?",
    question: "¿`Object.isExtensible(obj)` modifica el objeto `obj`?",
    hint: "No, solo consulta si es extensible y devuelve un booleano.",
    options: [
      { text: "No, solo consulta la extensibilidad y devuelve un booleano", correct: true, feedback: "✅ Object.isExtensible() no muta el objeto; devuelve true o false." },
      { text: "Sí, impide extensiones en obj", correct: false, feedback: "❌ Para impedir extensiones se usa Object.preventExtensions()." },
      { text: "Sí, agrega una propiedad extensible", correct: false, feedback: "❌ Nunca modifica propiedades ni descriptores." },
      { text: "Solo muta si obj es un arreglo", correct: false, feedback: "❌ Nunca muta su argumento." },
    ],
    explanation: "`Object.isExtensible()` es una consulta de solo lectura que no muta su argumento.",
  },
  {
    code: "const sealed = Object.seal({ x: 1 });\nconsole.log(Object.isExtensible(sealed));",
    question: "¿Qué devuelve `Object.isExtensible(Object.seal({ x: 1 }))` para un objeto sellado?",
    hint: "Un objeto sellado no permite agregar propiedades nuevas: false.",
    options: [
      { text: "false", correct: true, feedback: "✅ Un objeto sellado no es extensible, por lo que Object.isExtensible() devuelve false." },
      { text: "true", correct: false, feedback: "❌ Un objeto sellado no acepta nuevas propiedades (false)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "Sellar un objeto incluye hacerlo no extensible (`Object.isExtensible()` devuelve `false`).",
  },
  {
    code: "// ¿Qué tipo de valor devuelve siempre Object.isExtensible()?",
    question: "¿Cuál es el tipo de retorno de `Object.isExtensible()`?",
    hint: "Un booleano (true o false).",
    options: [
      { text: "boolean (true o false)", correct: true, feedback: "✅ Object.isExtensible() siempre devuelve un valor booleano (true o false)." },
      { text: "El mismo objeto recibido", correct: false, feedback: "❌ Devuelve un booleano, no el objeto." },
      { text: "Un arreglo de claves", correct: false, feedback: "❌ Devuelve un boolean, no un arreglo." },
      { text: "Un número", correct: false, feedback: "❌ Devuelve un boolean." },
    ],
    explanation: "`Object.isExtensible()` devuelve un `boolean`.",
  },
  {
    code: "// ¿Qué significa que un objeto sea extensible en JavaScript?",
    question: "¿Qué indica que `Object.isExtensible(obj)` sea `true`?",
    hint: "Que se pueden agregar nuevas propiedades al objeto.",
    options: [
      { text: "Que se pueden agregar nuevas propiedades al objeto", correct: true, feedback: "✅ Ser extensible significa que el objeto puede recibir nuevas propiedades." },
      { text: "Que no se pueden borrar propiedades existentes", correct: false, feedback: "❌ La extensibilidad se refiere a agregar nuevas propiedades." },
      { text: "Que sus propiedades son de solo lectura", correct: false, feedback: "❌ Eso corresponde a no ser escribible/congelado, no a extensibilidad." },
      { text: "Que tiene prototipo null", correct: false, feedback: "❌ El prototipo no define por sí solo si es extensible." },
    ],
    explanation: "La extensibilidad determina si se pueden agregar nuevas propiedades a un objeto.",
  },
  {
    code: "// ¿Qué método marca un objeto como no extensible para que Object.isExtensible() devuelva false?",
    question: "¿Qué método estático de `Object` impide agregar nuevas propiedades a un objeto?",
    hint: "Object.preventExtensions().",
    options: [
      { text: "Object.preventExtensions()", correct: true, feedback: "✅ Object.preventExtensions(obj) impide agregar nuevas propiedades y hace que Object.isExtensible(obj) devuelva false." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve las claves propias enumerables." },
      { text: "Object.values()", correct: false, feedback: "❌ Object.values() devuelve los valores propios enumerables." },
      { text: "Object.fromEntries()", correct: false, feedback: "❌ Object.fromEntries() crea un objeto a partir de pares [clave, valor]." },
    ],
    explanation: "`Object.preventExtensions()` marca el objeto como no extensible.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.isExtensible(): consulta booleana, sin mutación, alcance superficial y caso no-objeto en ES2015+." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de primitivos en ES2015+ (false) o sub-objetos anidados que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.isExtensible(obj) devuelve un booleano indicando si se pueden agregar nuevas propiedades, sin mutar obj." };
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

function ObjectIsExtensibleChallenge() {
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
  objectIsExtensible: {
    emoji: "🔓",
    title: "Object.isExtensible()",
    desc: "devuelve un booleano indicando si se pueden agregar nuevas propiedades a un objeto, sin mutarlo",
    color: "#38bdf8",
    code: "Object.isExtensible({ a: 1 }); // true",
    role: "Centro de esta página: método estático de Object para comprobar si un objeto acepta nuevas propiedades.",
    extremo: "CONSULTA DE EXTENSIÓN",
    accion: "VERIFICA EXTENSIBLE",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  preventExtComp: {
    emoji: "🚧",
    title: "Object.preventExtensions()",
    desc: "marca un objeto como no extensible en el lugar para impedir nuevas propiedades",
    color: "#4ade80",
    code: "const o = {}; Object.preventExtensions(o); Object.isExtensible(o); // false",
    role: "Método que desactiva la extensibilidad de un objeto para que Object.isExtensible() pase a devolver false.",
    extremo: "BLOQUEAR ALTAS",
    accion: "IMPIDE EXTENSIONES",
    retorno: "Object (misma ref)",
    muta: "SÍ",
    costo: "O(1)",
  },
  isSealedComp: {
    emoji: "🔏",
    title: "Object.isSealed()",
    desc: "comprueba si el objeto no es extensible y además tiene propiedades propias no configurables",
    color: "#fbbf24",
    code: "Object.isSealed(Object.seal({})); // true",
    role: "Exige no extensibilidad como base y agrega la condición de que las propiedades propias no sean configurables.",
    extremo: "CONSULTA SELLADO",
    accion: "VERIFICA SELLADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
  isFrozenComp: {
    emoji: "❄️",
    title: "Object.isFrozen()",
    desc: "comprueba si el objeto no es extensible y sus propiedades propias no son configurables ni escribibles",
    color: "#c084fc",
    code: "Object.isFrozen(Object.freeze({})); // true",
    role: "También requiere que el objeto no sea extensible, sumando restricciones sobre configuración y escritura.",
    extremo: "CONSULTA CONGELADO",
    accion: "VERIFICA CONGELADO",
    retorno: "boolean",
    muta: "NO",
    costo: "O(propiedades)",
  },
};

function ObjectIsExtensibleConceptMap() {
  const [selected, setSelected] = useState("objectIsExtensible");

  const positions = {
    objectIsExtensible: { x: 330, y: 170 },
    preventExtComp: { x: 40, y: 20 },
    isSealedComp: { x: 620, y: 20 },
    isFrozenComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oieConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pe", target: "preventExtComp", sh: "l", th: "b", label: "cambia extensibilidad", color: "#4ade80", animated: true },
    { id: "e-is", target: "isSealedComp", sh: "r", th: "b", label: "base de sellado", color: "#fbbf24" },
    { id: "e-if", target: "isFrozenComp", sh: "b", th: "t", label: "base de congelado", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectIsExtensible",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectIsExtensible" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-is-extensible") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-is-extensible", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.isExtensible() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectIsExtensiblePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔓</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.isExtensible()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.isExtensible()</code> determina si un objeto es extensible (es decir, si se le pueden agregar nuevas propiedades).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que devuelve un booleano (<code>true</code> o <code>false</code>) indicando si se pueden agregar nuevas propiedades al objeto dado, sin mutarlo. En ES2015+, si el argumento no es un objeto, devuelve <code>false</code>.
        </p>
        <CodeBlock code={"const libre = { a: 1 };\nconst cerrado = Object.preventExtensions({ a: 1 });\nconsole.log(Object.isExtensible(libre)); // true\nconsole.log(Object.isExtensible(cerrado)); // false"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar en tiempo de ejecución si un objeto acepta agregar nuevas propiedades</li>
          <li>Validar precondiciones antes de asignar propiedades nuevas en modo estricto (donde un objeto no extensible lanza <code>TypeError</code>)</li>
          <li>Distinguir objetos extensibles de aquellos bloqueados con <code>Object.preventExtensions()</code>, <code>Object.seal()</code> o <code>Object.freeze()</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>obj</code> (en ES2015+, si no es un objeto, devuelve <code>false</code>). Consulta sin mutar si el objeto permite agregar nuevas propiedades. Como la extensibilidad se evalúa a nivel del objeto consultado, comprobar un objeto no extensible no impide que un objeto anidado dentro de él siga siendo extensible.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>obj</code></p>
            <p className="param-note">
              El objeto a comprobar (si en ES2015+ no es un objeto, devuelve <code>false</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si el objeto es extensible; de lo contrario, <code>false</code> (incluido si en ES2015+ no es un objeto).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.isExtensible()</code> con objetos extensibles, objetos no extensibles, la trampa de propiedades anidadas y el caso no-objeto en ES2015+.
        </p>
        <ObjectIsExtensibleSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectIsExtensibleExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de consulta sin mutación</h3>
        <ObjectIsExtensibleDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comprobar un objeto extensible vs uno no extensible</h4>
            <CodeBlock code={"const a = { ok: true };\nconst b = Object.preventExtensions({ ok: true });\nconsole.log(Object.isExtensible(a)); // true\nconsole.log(Object.isExtensible(b)); // false"} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar sub-objetos por separado</h4>
            <CodeBlock code={"const cfg = Object.preventExtensions({ sub: {} });\nconsole.log(Object.isExtensible(cfg)); // false\nconsole.log(Object.isExtensible(cfg.sub)); // true"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Caso trampa en ES2015+: argumento que no es un objeto</h4>
            <CodeBlock code={"// En ES2015+, cualquier valor que no sea un objeto devuelve false\nconsole.log(Object.isExtensible(42)); // false\nconsole.log(Object.isExtensible('abc')); // false"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno de Object.isExtensible() con Object.isFrozen()/Object.isSealed() para primitivos en ES2015+</strong>
              Para valores no-objeto en ES2015+, <code>Object.isExtensible()</code> devuelve <code>false</code>, mientras que <code>Object.isFrozen()</code> y <code>Object.isSealed()</code> devuelven <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que Object.isExtensible(obj) === false aplica a objetos anidados</strong>
              La consulta es superficial: un objeto anidado dentro de <code>obj</code> puede seguir teniendo <code>Object.isExtensible(obj.sub) === true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.isExtensible() modifica el objeto</strong>
              Solo consulta su extensibilidad y devuelve un booleano sin mutar <code>obj</code>.
            </div>
          </div>
        </div>

        <ObjectIsExtensibleChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Guardas antes de agregar propiedades:</strong> verificar si un objeto acepta nuevas claves antes de asignarlas.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y validaciones:</strong> confirmar que <code>Object.preventExtensions()</code>, <code>Object.seal()</code> o <code>Object.freeze()</code> desactivaron la extensibilidad.</li>
          <li><Briefcase size={14} /> <strong>Inspección de objetos anidados:</strong> comprobar cada sub-objeto individualmente cuando se necesita verificar más allá del primer nivel.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectIsExtensibleConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.isExtensible(obj)</code> es como <strong>mirar si entra algo más en un estante</strong> para saber si se le pueden sumar piezas nuevas—recordando que si adentro hay un cajón aparte, tenés que mirar ese cajón por separado.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/isExtensible" target="_blank" rel="noreferrer">
              Object.isExtensible()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.isextensible)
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
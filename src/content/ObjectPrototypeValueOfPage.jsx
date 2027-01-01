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
import "./ObjectPrototypeValueOfPage.css";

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
function ValueOfFlowNode({ data }) {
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

function ValueOfConceptNode({ data }) {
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

const nodeTypes = { opvoFlow: ValueOfFlowNode, opvoConcept: ValueOfConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_VALUEOF_CASES = [
  {
    id: "PLAIN_OBJECT_THIS",
    tag: "OBJETO PLANO",
    title: "Devuelve el mismo objeto (this)",
    code: "const obj = { valor: 10 };\nobj.valueOf() === obj; // true",
    run: () => {
      const obj = { valor: 10 };
      const res = obj.valueOf();
      return {
        trap: false,
        value: `res === obj: ${String(res === obj)}`,
        detail: "Retorna this por defecto",
      };
    },
    note: "Object.prototype.valueOf() devuelve el mismo objeto receptor (this) cuando no se sobrescribe.",
  },
  {
    id: "CUSTOM_VALUEOF_MATH",
    tag: "VALUEOF PERSONALIZADO",
    title: "Coerción numérica en operaciones",
    code: "const saldo = {\n  monto: 250,\n  valueOf() { return this.monto; },\n};\nsaldo + 50; // 300",
    run: () => {
      const saldo = {
        monto: 250,
        valueOf() {
          return this.monto;
        },
      };
      return {
        trap: false,
        value: `saldo + 50 = ${String(saldo + 50)}`,
        detail: "Valor primitivo en suma",
      };
    },
    note: "Al sobrescribir valueOf() para devolver un primitivo numérico, expresiones aritméticas como saldo + 50 usan ese valor.",
  },
  {
    id: "BOXED_PRIMITIVE_TRAP",
    tag: "TRAMPA ENVOLVENTE",
    title: "new Number(42).valueOf() es primitivo",
    code: "const numObj = new Number(42);\nconst prim = numObj.valueOf();\n// prim === 42 y typeof prim === 'number'",
    run: () => {
      const numObj = new Number(42);
      const prim = numObj.valueOf();
      return {
        trap: true,
        value: `prim: ${String(prim)} | typeof: ${typeof prim}`,
        detail: "Extrae el primitivo envuelto",
      };
    },
    note: "Caso trampa: Number.prototype.valueOf() sobrescribe el comportamiento base y extrae el número primitivo 42 (typeof 'number'), no el objeto Number.",
  },
  {
    id: "NON_PRIMITIVE_RETURN_TRAP",
    tag: "TRAMPA COERCIÓN -> TYPEERROR",
    title: "valueOf() devolviendo otro objeto",
    code: "const raro = {\n  valueOf() { return { otro: 1 }; },\n  toString() { return { otro: 2 }; },\n};\n+raro; // TypeError: Cannot convert object to primitive value",
    run: () => {
      const raro = {
        valueOf() {
          return { otro: 1 };
        },
        toString() {
          return { otro: 2 };
        },
      };
      let errName = "Sin error";
      try {
        void +raro;
      } catch (err) {
        errName = err.name;
      }
      return {
        trap: true,
        value: `${errName} en coerción a primitivo`,
        detail: "Sin primitivo válido -> TypeError",
      };
    },
    note: "Caso trampa: si durante una coerción a primitivo ni valueOf() ni toString() devuelven un valor primitivo, JavaScript lanza TypeError.",
  },
];

function ObjectPrototypeValueOfSimulator() {
  const [selectedId, setSelectedId] = useState("PLAIN_OBJECT_THIS");
  const [simResult, setSimResult] = useState(() => OBJECT_VALUEOF_CASES[0].run());

  const current = OBJECT_VALUEOF_CASES.find((c) => c.id === selectedId) || OBJECT_VALUEOF_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_VALUEOF_CASES.find((c) => c.id === id) || OBJECT_VALUEOF_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("PLAIN_OBJECT_THIS");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_VALUEOF_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>valueOf()</code>:
          </div>

          <div className="opvo-cases-grid">
            {OBJECT_VALUEOF_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`opvo-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "val"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="opvo-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "EVALÚA"}</span>
                  </div>
                  <div className="opvo-case-key">{c.title}</div>
                  <div className="opvo-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="opvo-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de valueOf()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 14 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve el valor primitivo asociado o el mismo objeto sin mutarlo.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar valueOf()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Primitivo|this</span>
          <span className="state-desc">Según implementación.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>()</span>
          <span className="state-desc">0 parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "opvo-trap" : "opvo-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Evaluado"}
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
  { tag: "paso 1 · invocar valueOf() o coerción primitiva", line: "const item = { total: 150, valueOf() { return this.total; } };" },
  { tag: "paso 2 · resolver método valueOf en cadena", line: "// Busca valueOf propio o heredado (Object.prototype.valueOf por defecto)" },
  { tag: "paso 3 · evaluar con receptor this", line: "// Object.prototype.valueOf devuelve this (o envuelve primitivos en ES2015+)" },
  { tag: "paso 4 · devolver valor resultante sin mutar", line: "const n = Number(item); // 150" },
];

function ObjectPrototypeValueOfExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["vo1", "vo2", "vo3", "vo4"];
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
      id: "vo1", type: "opvoFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LLAMADA / COERCIÓN", title: "obj.valueOf()", desc: "Invocado directamente o durante conversión a primitivo", color: "#38bdf8", state: stateOf("vo1") },
    },
    {
      id: "vo2", type: "opvoFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BÚSQUEDA", title: "Resuelve método", desc: "Usa valueOf propio o heredado de Object.prototype", color: "#fbbf24", state: stateOf("vo2") },
    },
    {
      id: "vo3", type: "opvoFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EVALUACIÓN", title: "Aplica sobre this", desc: "Object.prototype.valueOf retorna this sin mutar", color: "#4ade80", state: stateOf("vo3") },
    },
    {
      id: "vo4", type: "opvoFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Valor o this", desc: "Devuelve primitivo o el mismo objeto", color: "#c084fc", state: stateOf("vo4") },
    },
  ];

  const edges = [
    ["vo1", "vo2", "ubica método"],
    ["vo2", "vo3", "ejecuta con this"],
    ["vo3", "vo4", "retorna valor"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.prototype.valueOf()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.prototype.valueOf()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · valueOf() evalúa el valor sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectPrototypeValueOfDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : "Simular valueOf()"}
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
                {done ? "Objeto intacto tras valueOf()" : "Receptor obj"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">valueOf()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 VALOR" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "Primitivo | this" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular valueOf() para ver que evalúa el valor sin mutar el objeto."}
        {phase === "running" && "⚙️ Evaluando valueOf()…"}
        {phase === "done" && "✅ Listo: valueOf() devolvió el resultado sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { a: 1 };\nconsole.log(obj.valueOf() === obj);",
    question: "¿Qué imprime `console.log(obj.valueOf() === obj)` para un objeto plano?",
    hint: "Object.prototype.valueOf() devuelve el mismo objeto receptor (this).",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.prototype.valueOf() devuelve el mismo objeto (this), por lo que === obj es true." },
      { text: "false", correct: false, feedback: "❌ Un objeto plano hereda Object.prototype.valueOf(), que retorna la misma referencia." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto obj, no undefined." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "Por defecto, `Object.prototype.valueOf()` retorna `this`.",
  },
  {
    code: "const n = new Number(25);\nconsole.log(n.valueOf(), typeof n.valueOf());",
    question: "⚠️ Caso trampa: `n` es un objeto envolvente `new Number(25)`. ¿Qué imprime `n.valueOf()` y su `typeof`?",
    hint: "Number.prototype.valueOf() sobrescribe Object.prototype.valueOf() y devuelve el número primitivo.",
    options: [
      { text: "25 'number'", correct: true, feedback: "✅ Number.prototype.valueOf() devuelve el valor primitivo 25 de tipo 'number'." },
      { text: "n 'object'", correct: false, feedback: "❌ Caso trampa: Number.prototype.valueOf() extrae el primitivo 25, no el objeto envolvente." },
      { text: "'25' 'string'", correct: false, feedback: "❌ Es un número primitivo, no un string." },
      { text: "undefined 'undefined'", correct: false, feedback: "❌ Devuelve 25." },
    ],
    explanation: "Tipos integrados como `Number`, `String`, `Boolean` y `Date` sobrescriben `valueOf()` con su propio comportamiento.",
  },
  {
    code: "const medida = {\n  cm: 120,\n  valueOf() { return this.cm; },\n};\nconsole.log(medida + 30);",
    question: "¿Qué imprime `console.log(medida + 30)`?",
    hint: "El operador + con un número convierte medida a primitivo invocando valueOf().",
    options: [
      { text: "150", correct: true, feedback: "✅ medida.valueOf() devuelve 120 y 120 + 30 resulta en 150." },
      { text: "'12030'", correct: false, feedback: "❌ valueOf() devuelve el número 120, por lo que se suma numéricamente con 30." },
      { text: "NaN", correct: false, feedback: "❌ valueOf() devuelve el número válido 120." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Devuelve un primitivo numérico válido." },
    ],
    explanation: "Definir `valueOf()` permite controlar cómo se convierte el objeto en operaciones numéricas/primitivas.",
  },
  {
    code: "const d = new Date(0);\nconsole.log(d.valueOf());",
    question: "⚠️ Caso trampa: ¿qué devuelve `new Date(0).valueOf()`?",
    hint: "Date.prototype.valueOf() devuelve el timestamp numérico en milisegundos desde el 1 de enero de 1970 UTC.",
    options: [
      { text: "0 (número en milisegundos desde la época Unix)", correct: true, feedback: "✅ Date.prototype.valueOf() devuelve el timestamp numérico (0 ms para 1970-01-01T00:00:00.000Z)." },
      { text: "La instancia Date original", correct: false, feedback: "❌ Caso trampa: Date.prototype.valueOf() devuelve un número (timestamp), no la instancia Date." },
      { text: "'1970-01-01T00:00:00.000Z'", correct: false, feedback: "❌ Ese formato corresponde a toISOString(), no a valueOf()." },
      { text: "NaN", correct: false, feedback: "❌ Date(0) es una fecha válida con timestamp 0." },
    ],
    explanation: "`Date.prototype.valueOf()` retorna el valor numérico de tiempo en milisegundos.",
  },
  {
    code: "const sinProto = Object.create(null);\nconsole.log(typeof sinProto.valueOf);",
    question: "⚠️ Caso trampa: si `sinProto = Object.create(null)`, ¿qué imprime `typeof sinProto.valueOf`?",
    hint: "sinProto no hereda de Object.prototype, por lo que no tiene valueOf heredado.",
    options: [
      { text: "'undefined'", correct: true, feedback: "✅ Object.create(null) no tiene Object.prototype en su cadena, por lo que sinProto.valueOf es undefined." },
      { text: "'function'", correct: false, feedback: "❌ Caso trampa: al no heredar de Object.prototype, no posee valueOf." },
      { text: "'object'", correct: false, feedback: "❌ Es undefined." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Acceder a sinProto.valueOf devuelve undefined." },
    ],
    explanation: "Objetos sin prototipo (`Object.create(null)`) no heredan métodos de `Object.prototype` como `valueOf`.",
  },
  {
    code: "// ¿Qué método suele acompañar o contrastar con valueOf() al convertir objetos a primitivos?",
    question: "¿Qué otro método de conversión de objetos se asocia habitualmente con `valueOf()`?",
    hint: "toString() (y Symbol.toPrimitive).",
    options: [
      { text: "toString() (y Symbol.toPrimitive)", correct: true, feedback: "✅ valueOf() y toString() (junto con Symbol.toPrimitive) participan en la conversión de objetos a valores primitivos." },
      { text: "Object.freeze()", correct: false, feedback: "❌ Object.freeze() congela superficialmente un objeto." },
      { text: "Object.keys()", correct: false, feedback: "❌ Object.keys() devuelve claves string propias enumerables." },
      { text: "Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades enumerables propias." },
    ],
    explanation: "`valueOf()` y `toString()` son los métodos clásicos de conversión a primitivo junto con `[Symbol.toPrimitive]`.",
  },
  {
    code: "const obj = { x: 1 };\nobj.valueOf();\nconsole.log(obj);",
    question: "¿`valueOf()` muta el objeto sobre el que se invoca?",
    hint: "No modifica propiedades ni estructura del objeto.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ valueOf() no muta el objeto receptor." },
      { text: "Sí, elimina las propiedades del objeto", correct: false, feedback: "❌ No elimina propiedades." },
      { text: "Sí, convierte el objeto en un número en el lugar", correct: false, feedback: "❌ No altera el objeto en el lugar." },
      { text: "Solo en objetos congelados", correct: false, feedback: "❌ Nunca muta el objeto por sí mismo." },
    ],
    explanation: "`Object.prototype.valueOf()` no muta el objeto.",
  },
  {
    code: "const b = new Boolean(false);\nconsole.log(b.valueOf());",
    question: "¿Qué devuelve `new Boolean(false).valueOf()`?",
    hint: "Boolean.prototype.valueOf() devuelve el valor booleano primitivo envuelto.",
    options: [
      { text: "false (booleano primitivo)", correct: true, feedback: "✅ Boolean.prototype.valueOf() devuelve el booleano primitivo false." },
      { text: "true", correct: false, feedback: "❌ El valor envuelto es false." },
      { text: "El objeto Boolean", correct: false, feedback: "❌ Devuelve el primitivo booleano false." },
      { text: "0", correct: false, feedback: "❌ Devuelve el booleano false, no el número 0." },
    ],
    explanation: "`Boolean.prototype.valueOf()` retorna el valor booleano primitivo subyacente.",
  },
  {
    code: "const s = new String('abc');\nconsole.log(s.valueOf() === 'abc');",
    question: "¿Qué imprime `console.log(new String('abc').valueOf() === 'abc')`?",
    hint: "String.prototype.valueOf() devuelve el string primitivo envuelto.",
    options: [
      { text: "true", correct: true, feedback: "✅ String.prototype.valueOf() devuelve el string primitivo 'abc', por lo que === 'abc' es true." },
      { text: "false", correct: false, feedback: "❌ Devuelve el primitivo 'abc'." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 'abc'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "`String.prototype.valueOf()` devuelve el string primitivo subyacente.",
  },
  {
    code: "// ¿Cuántos argumentos requiere Object.prototype.valueOf()?",
    question: "¿Cuántos argumentos recibe `Object.prototype.valueOf()`?",
    hint: "Opera sobre el receptor (this) sin requerir argumentos.",
    options: [
      { text: "Ninguno (0 argumentos)", correct: true, feedback: "✅ Object.prototype.valueOf() no recibe argumentos y opera sobre this." },
      { text: "1 argumento obligatorio (obj)", correct: false, feedback: "❌ Se invoca como método sobre el objeto (obj.valueOf()), no requiere argumentos." },
      { text: "2 argumentos (obj, tipo)", correct: false, feedback: "❌ No recibe argumentos." },
      { text: "3 argumentos", correct: false, feedback: "❌ No recibe argumentos." },
    ],
    explanation: "`valueOf()` se llama sin argumentos sobre el objeto receptor.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.prototype.valueOf(): retorno de this por defecto, sobrescrituras en tipos integrados y coerción a primitivo." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de envolventes primitivos, Date o Object.create(null) que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.prototype.valueOf() devuelve this por defecto y puede sobrescribirse para definir un valor primitivo." };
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

function ObjectPrototypeValueOfChallenge() {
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
  valueOf: {
    emoji: "🔢",
    title: "Object.prototype.valueOf()",
    desc: "devuelve el valor primitivo del objeto receptor (o el mismo objeto si no lo sobrescribe), sin mutarlo",
    color: "#38bdf8",
    code: "obj.valueOf();",
    role: "Centro de esta página: método heredado en Object.prototype para obtener o representar el valor primitivo del objeto.",
    extremo: "VALOR PRIMITIVO",
    accion: "EVALÚA VALOR",
    retorno: "Primitivo | this",
    muta: "NO",
    costo: "O(1)",
  },
  toStringComp: {
    emoji: "🔤",
    title: "Object.prototype.toString()",
    desc: "devuelve una representación textual (string) del objeto",
    color: "#4ade80",
    code: "obj.toString();",
    role: "Complementa a valueOf() durante conversiones a primitivo o cadena.",
    extremo: "REPRESENTACIÓN TEXTO",
    accion: "CONVIERTE A STRING",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  toPrimitiveComp: {
    emoji: "⚡",
    title: "Symbol.toPrimitive",
    desc: "propiedad simbólica que personaliza la conversión de un objeto a primitivo según la pista ('number', 'string', 'default')",
    color: "#fbbf24",
    code: "obj[Symbol.toPrimitive] = (hint) => ...;",
    role: "Mecanismo moderno que tiene prioridad sobre valueOf() y toString() en coerciones de tipo.",
    extremo: "CONVERSIÓN MODERNA",
    accion: "DEFINE CONVERSIÓN",
    retorno: "Primitivo",
    muta: "NO",
    costo: "O(1)",
  },
  objectIsComp: {
    emoji: "⚖️",
    title: "Object.is()",
    desc: "compara si dos valores son el mismo valor sin coerción de tipos",
    color: "#c084fc",
    code: "Object.is(a, b);",
    role: "No realiza coerción a primitivo; compara valores directamente según el algoritmo SameValue.",
    extremo: "COMPARACIÓN SIN COERCIÓN",
    accion: "COMPARA VALOR",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectPrototypeValueOfConceptMap() {
  const [selected, setSelected] = useState("valueOf");

  const positions = {
    valueOf: { x: 330, y: 170 },
    toStringComp: { x: 40, y: 20 },
    toPrimitiveComp: { x: 620, y: 20 },
    objectIsComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "opvoConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ts", target: "toStringComp", sh: "l", th: "b", label: "par en coerción", color: "#4ade80", animated: true },
    { id: "e-tp", target: "toPrimitiveComp", sh: "r", th: "b", label: "prioridad en conversión", color: "#fbbf24" },
    { id: "e-oi", target: "objectIsComp", sh: "b", th: "t", label: "sin coerción", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "valueOf",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "valueOf" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-prototype-valueof") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-prototype-valueof", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.prototype.valueOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectPrototypeValueOfPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔢</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.prototype.valueOf()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>valueOf()</code> de las instancias de <code>Object</code> convierte este objeto en un valor.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método heredado desde <code>Object.prototype</code> que devuelve el valor primitivo del objeto receptor (o el propio objeto <code>this</code> si no se sobrescribe), sin mutarlo.
        </p>
        <CodeBlock code={"const caja = { puntos: 80, valueOf() { return this.puntos; } };\nconsole.log(caja.valueOf()); // 80\nconsole.log(caja + 20);      // 100"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener o definir el valor primitivo de un objeto cuando se evalúa en contextos primitivos</li>
          <li>Extraer el valor primitivo envuelto en objetos como <code>new Number()</code>, <code>new String()</code> o <code>new Boolean()</code></li>
          <li>Permitir que objetos con un valor numérico o escalar natural participen en operaciones aritméticas</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Cuando se invoca <code>obj.valueOf()</code>, la implementación base en <code>Object.prototype</code> devuelve <code>this</code> (o envuelve valores primitivos en su objeto correspondiente si se llama con un primitivo). Varios prototipos integrados (<code>Number</code>, <code>String</code>, <code>Boolean</code>, <code>Date</code>) sobrescriben <code>valueOf()</code> para retornar su valor primitivo o timestamp. Durante coerciones a primitivo, JavaScript consulta <code>valueOf()</code> y/o <code>toString()</code> (o <code>[Symbol.toPrimitive]</code> si está definido) sin mutar el objeto.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>Ninguno</code></p>
            <p className="param-note">
              No recibe parámetros; opera sobre el objeto receptor (<code>this</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Valor primitivo | Object</code></p>
            <p className="param-note">
              El valor primitivo asociado (si se sobrescribe o en tipos envolventes) o el mismo objeto <code>this</code> por defecto.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá el retorno de <code>this</code> en un objeto plano, un <code>valueOf()</code> personalizado en operaciones aritméticas, <code>new Number(42).valueOf()</code> y la trampa cuando la coerción a primitivo no obtiene un primitivo.
        </p>
        <ObjectPrototypeValueOfSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectPrototypeValueOfExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación sin mutación</h3>
        <ObjectPrototypeValueOfDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Comportamiento por defecto en un objeto plano</h4>
            <CodeBlock code={"const o = { ok: true };\nconsole.log(o.valueOf() === o); // true"} />
          </div>
          <div className="example-item">
            <h4>2. Sobrescribir valueOf() para devolver un número</h4>
            <CodeBlock code={"const precio = {\n  soles: 45,\n  valueOf() { return this.soles; },\n};\nconsole.log(precio * 2); // 90"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: new Number().valueOf() retorna el primitivo</h4>
            <CodeBlock code={"const wrapped = new Number(15);\nconsole.log(wrapped.valueOf(), typeof wrapped.valueOf()); // 15 'number'"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Object.prototype.valueOf() siempre devuelve un primitivo en objetos planos</strong>
              En un objeto plano sin sobrescritura, <code>Object.prototype.valueOf()</code> devuelve el mismo objeto (<code>this</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que tipos integrados sobrescriben valueOf()</strong>
              <code>Date.prototype.valueOf()</code> devuelve el timestamp numérico y los constructores envolventes devuelven su primitivo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Devolver un objeto no primitivo durante coerciones a primitivo</strong>
              Si en una coerción a primitivo ninguno de los métodos invocados retorna un primitivo, se lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <ObjectPrototypeValueOfChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Objetos con valor escalar o numérico:</strong> permitir que entidades como montos, pesos o puntajes se sumen o comparen numéricamente.</li>
          <li><Briefcase size={14} /> <strong>Desempaquetado de objetos envolventes:</strong> extraer el valor primitivo subyacente de instancias envolventes.</li>
          <li><Briefcase size={14} /> <strong>Fechas y marcas de tiempo:</strong> obtener el valor numérico en milisegundos de una instancia <code>Date</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectPrototypeValueOfConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>valueOf()</code> es como <strong>preguntarle a una caja qué valor concreto representa cuando toca hacer cuentas</strong>: si es una caja común sin instrucción especial, te devuelve la caja misma (<code>this</code>); si es una caja etiquetada con un monto o una fecha, te entrega el número o dato base listo para operar.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/valueOf" target="_blank" rel="noreferrer">
              Object.prototype.valueOf()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.prototype.valueof)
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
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
import "./ObjectPrototypeToStringPage.css";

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
function ToStringFlowNode({ data }) {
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

function ToStringConceptNode({ data }) {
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

const nodeTypes = { optsFlow: ToStringFlowNode, optsConcept: ToStringConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_TOSTRING_CASES = [
  {
    id: "PLAIN_OBJECT_TAG",
    tag: "OBJETO PLANO",
    title: "Devuelve '[object Object]'",
    code: "const obj = { a: 1 };\nobj.toString(); // '[object Object]'",
    run: () => {
      const obj = { a: 1 };
      return {
        trap: false,
        value: `'${obj.toString()}'`,
        detail: "Formato [object Object]",
      };
    },
    note: "Por defecto, Object.prototype.toString() devuelve una cadena con el formato '[object Tipo]'.",
  },
  {
    id: "CALL_ON_ARRAY",
    tag: "CON .CALL() EN ARRAY",
    title: "Inspecciona etiqueta '[object Array]'",
    code: "Object.prototype.toString.call([1, 2]);\n// '[object Array]'",
    run: () => {
      return {
        trap: false,
        value: `'${Object.prototype.toString.call([1, 2])}'`,
        detail: "Etiqueta interna Array",
      };
    },
    note: "Invocar Object.prototype.toString.call(valor) permite leer la etiqueta de tipo interno sin usar el .toString() sobrescrito del valor.",
  },
  {
    id: "ARRAY_OVERRIDE_TRAP",
    tag: "TRAMPA SOBRESCRITURA",
    title: "[1, 2].toString() no usa Object.prototype",
    code: "[1, 2].toString(); // '1,2'\nObject.prototype.toString.call([1, 2]); // '[object Array]'",
    run: () => {
      return {
        trap: true,
        value: `[1, 2].toString() -> '${[1, 2].toString()}'`,
        detail: "Array.prototype sobrescribe toString",
      };
    },
    note: "Caso trampa: Array.prototype.toString() sobrescribe el método de Object.prototype y une los elementos con comas ('1,2').",
  },
  {
    id: "NULL_PROTO_TRAP",
    tag: "TRAMPA SIN PROTOTIPO",
    title: "Object.create(null).toString() es undefined",
    code: "const sinProto = Object.create(null);\nsinProto.toString; // undefined\nObject.prototype.toString.call(sinProto); // '[object Object]'",
    run: () => {
      const sinProto = Object.create(null);
      return {
        trap: true,
        value: `sinProto.toString: ${String(sinProto.toString)} | call: '${Object.prototype.toString.call(sinProto)}'`,
        detail: "No hereda toString de Object.prototype",
      };
    },
    note: "Caso trampa: un objeto creado con Object.create(null) no hereda de Object.prototype, por lo que no tiene .toString() propio ni heredado.",
  },
];

function ObjectPrototypeToStringSimulator() {
  const [selectedId, setSelectedId] = useState("PLAIN_OBJECT_TAG");
  const [simResult, setSimResult] = useState(() => OBJECT_TOSTRING_CASES[0].run());

  const current = OBJECT_TOSTRING_CASES.find((c) => c.id === selectedId) || OBJECT_TOSTRING_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_TOSTRING_CASES.find((c) => c.id === id) || OBJECT_TOSTRING_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("PLAIN_OBJECT_TAG");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_TOSTRING_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>toString()</code>:
          </div>

          <div className="opts-cases-grid">
            {OBJECT_TOSTRING_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`opts-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "str"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="opts-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "CADENA"}</span>
                  </div>
                  <div className="opts-case-key">{c.title}</div>
                  <div className="opts-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="opts-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de toString()</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 13 : 15 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve una representación en cadena sin mutar el objeto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar toString()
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
          <span className="state-value accent" style={{ fontSize: 12 }}>string</span>
          <span className="state-desc">Cadena descriptiva.</span>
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
            className={`state-value state-badge ${isTrap ? "opts-trap" : "opts-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención/Error" : "Formateado"}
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
  { tag: "paso 1 · invocar toString() o Object.prototype.toString.call(x)", line: "const etiqueta = Object.prototype.toString.call(new Date());" },
  { tag: "paso 2 · determinar receptor y etiqueta de tipo", line: "// Identifica el tipo interno o @@toStringTag del valor receptor" },
  { tag: "paso 3 · construir cadena '[object Tipo]'", line: "// Formatea la etiqueta dentro de '[object ...]' sin mutar el objeto" },
  { tag: "paso 4 · devolver string resultante", line: "// Retorna '[object Date]'" },
];

function ObjectPrototypeToStringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ts1", "ts2", "ts3", "ts4"];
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
      id: "ts1", type: "optsFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INVOCACIÓN", title: "toString() / .call()", desc: "Evalúa sobre el objeto receptor o valor pasado con call/apply", color: "#38bdf8", state: stateOf("ts1") },
    },
    {
      id: "ts2", type: "optsFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INSPECCIÓN", title: "Lee etiqueta de tipo", desc: "Consulta tipo interno o @@toStringTag", color: "#fbbf24", state: stateOf("ts2") },
    },
    {
      id: "ts3", type: "optsFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · FORMATO", title: "Arma '[object ...]' ", desc: "Construye la cadena sin mutar el objeto", color: "#4ade80", state: stateOf("ts3") },
    },
    {
      id: "ts4", type: "optsFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Devuelve string", desc: "Retorna la cadena textual", color: "#c084fc", state: stateOf("ts4") },
    },
  ];

  const edges = [
    ["ts1", "ts2", "inspecciona"],
    ["ts2", "ts3", "formatea"],
    ["ts3", "ts4", "retorna string"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.prototype.toString()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Object.prototype.toString()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toString() devuelve una cadena sin mutar el objeto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectPrototypeToStringDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Formateando…" : "Simular toString()"}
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
                {done ? "Objeto intacto tras toString()" : "Receptor obj"}
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">toString()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔤 STRING" : "⏳ LEYENDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "'[object Object]'" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular toString() para ver que devuelve una cadena sin mutar el objeto."}
        {phase === "running" && "⚙️ Generando representación en cadena…"}
        {phase === "done" && "✅ Listo: toString() devolvió la cadena sin mutar el objeto."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const obj = { nombre: 'Módulo' };\nconsole.log(obj.toString());",
    question: "¿Qué imprime `console.log(obj.toString())` para un objeto plano?",
    hint: "Object.prototype.toString() devuelve una cadena con el formato '[object Tipo]'.",
    options: [
      { text: "'[object Object]'", correct: true, feedback: "✅ Object.prototype.toString() devuelve '[object Object]' para un objeto plano." },
      { text: "'{\"nombre\":\"Módulo\"}'", correct: false, feedback: "❌ Ese formato JSON se obtiene con JSON.stringify(), no con Object.prototype.toString()." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve la cadena '[object Object]'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "Por defecto, `Object.prototype.toString()` retorna `'[object Object]'` en objetos planos.",
  },
  {
    code: "console.log(Object.prototype.toString.call(['a', 'b']));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.prototype.toString.call(['a', 'b'])`?",
    hint: "Al invocar Object.prototype.toString con .call(arreglo), se inspecciona la etiqueta del arreglo, no Array.prototype.toString().",
    options: [
      { text: "'[object Array]'", correct: true, feedback: "✅ Object.prototype.toString.call(['a', 'b']) devuelve '[object Array]'." },
      { text: "'a,b'", correct: false, feedback: "❌ Caso trampa: 'a,b' es lo que devuelve Array.prototype.toString(), no Object.prototype.toString.call()." },
      { text: "'[object Object]'", correct: false, feedback: "❌ Al invocarlo sobre un arreglo, devuelve '[object Array]'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "`Object.prototype.toString.call(arr)` devuelve `'[object Array]'`.",
  },
  {
    code: "const d = { toString() { return 'etiqueta-custom'; } };\nconsole.log(d.toString());",
    question: "¿Qué imprime `console.log(d.toString())` cuando el objeto define su propio método `toString()`?",
    hint: "Una propiedad/método propio toString() tiene prioridad sobre el heredado de Object.prototype.",
    options: [
      { text: "'etiqueta-custom'", correct: true, feedback: "✅ El método propio toString() se ejecuta y devuelve 'etiqueta-custom'." },
      { text: "'[object Object]'", correct: false, feedback: "❌ El método propio sobrescribe el comportamiento heredado." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 'etiqueta-custom'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "Definir `toString()` en el objeto o en un prototipo intermedio reemplaza el resultado de `Object.prototype.toString()`.",
  },
  {
    code: "const vacio = Object.create(null);\nconsole.log(typeof vacio.toString);",
    question: "⚠️ Caso trampa: si `vacio = Object.create(null)`, ¿qué imprime `typeof vacio.toString`?",
    hint: "Object.create(null) no tiene Object.prototype en su cadena de prototipos.",
    options: [
      { text: "'undefined'", correct: true, feedback: "✅ vacio no hereda de Object.prototype, por lo que vacio.toString es undefined." },
      { text: "'function'", correct: false, feedback: "❌ Caso trampa: al no tener prototipo de Object, no posee toString." },
      { text: "'string'", correct: false, feedback: "❌ Es undefined." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Leer vacio.toString devuelve undefined." },
    ],
    explanation: "Los objetos sin prototipo (`Object.create(null)`) no heredan `toString` de `Object.prototype`.",
  },
  {
    code: "const obj = { k: 1 };\nobj.toString();\nconsole.log(obj.k);",
    question: "¿`Object.prototype.toString()` muta el objeto sobre el que se aplica?",
    hint: "Solo lee y formatea una cadena; no altera propiedades.",
    options: [
      { text: "No, no muta el objeto", correct: true, feedback: "✅ toString() no muta el objeto." },
      { text: "Sí, elimina las propiedades enumerables", correct: false, feedback: "❌ No elimina propiedades." },
      { text: "Sí, reemplaza el objeto por un string", correct: false, feedback: "❌ Devuelve un string, pero el objeto obj no se modifica." },
      { text: "Solo si el objeto no está congelado", correct: false, feedback: "❌ Nunca muta el objeto." },
    ],
    explanation: "`Object.prototype.toString()` no muta el objeto receptor.",
  },
  {
    code: "console.log(Object.prototype.toString.call(null));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.prototype.toString.call(null)`?",
    hint: "En Object.prototype.toString.call(null), el resultado es '[object Null]'.",
    options: [
      { text: "'[object Null]'", correct: true, feedback: "✅ Object.prototype.toString.call(null) devuelve '[object Null]'." },
      { text: "'[object Object]'", correct: false, feedback: "❌ Caso trampa: devuelve '[object Null]'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Object.prototype.toString.call(null) no lanza TypeError." },
      { text: "'null'", correct: false, feedback: "❌ Devuelve la cadena '[object Null]'." },
    ],
    explanation: "`Object.prototype.toString.call(null)` retorna `'[object Null]'`.",
  },
  {
    code: "console.log(Object.prototype.toString.call(undefined));",
    question: "¿Qué devuelve `Object.prototype.toString.call(undefined)`?",
    hint: "Devuelve '[object Undefined]'.",
    options: [
      { text: "'[object Undefined]'", correct: true, feedback: "✅ Object.prototype.toString.call(undefined) devuelve '[object Undefined]'." },
      { text: "'undefined'", correct: false, feedback: "❌ Devuelve '[object Undefined]'." },
      { text: "'[object Object]'", correct: false, feedback: "❌ Devuelve '[object Undefined]'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ No lanza TypeError." },
    ],
    explanation: "`Object.prototype.toString.call(undefined)` retorna `'[object Undefined]'`.",
  },
  {
    code: "// ¿Cuál es el tipo del valor devuelto por Object.prototype.toString()?",
    question: "¿Qué tipo de dato devuelve `Object.prototype.toString()`?",
    hint: "Siempre devuelve una cadena de texto (string).",
    options: [
      { text: "string", correct: true, feedback: "✅ Devuelve una cadena de texto (string)." },
      { text: "object", correct: false, feedback: "❌ Devuelve un string, no un objeto." },
      { text: "boolean", correct: false, feedback: "❌ Devuelve un string." },
      { text: "symbol", correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`toString()` devuelve siempre un valor de tipo `string`.",
  },
  {
    code: "// ¿Qué símbolo permite personalizar la etiqueta devuelta en Object.prototype.toString()?",
    question: "¿Qué símbolo estándar influye en la etiqueta de `Object.prototype.toString()` en objetos modernos?",
    hint: "Symbol.toStringTag.",
    options: [
      { text: "Symbol.toStringTag", correct: true, feedback: "✅ Symbol.toStringTag permite definir la etiqueta personalizada en '[object <Etiqueta>]'." },
      { text: "Symbol.iterator", correct: false, feedback: "❌ Symbol.iterator define el iterador por defecto de un objeto." },
      { text: "Symbol.hasInstance", correct: false, feedback: "❌ Symbol.hasInstance personaliza el comportamiento de instanceof." },
      { text: "Symbol.match", correct: false, feedback: "❌ Symbol.match se asocia con coincidencia de cadenas/expresiones regulares." },
    ],
    explanation: "Definir `[Symbol.toStringTag]` personaliza la etiqueta mostrada por `Object.prototype.toString()`.",
  },
  {
    code: "const custom = { [Symbol.toStringTag]: 'Reporte' };\nconsole.log(Object.prototype.toString.call(custom));",
    question: "¿Qué imprime `console.log(Object.prototype.toString.call(custom))`?",
    hint: "Combina '[object ' + 'Reporte' + ']'.",
    options: [
      { text: "'[object Reporte]'", correct: true, feedback: "✅ Con [Symbol.toStringTag]: 'Reporte', devuelve '[object Reporte]'." },
      { text: "'[object Object]'", correct: false, feedback: "❌ [Symbol.toStringTag] reemplaza 'Object' por 'Reporte'." },
      { text: "'Reporte'", correct: false, feedback: "❌ Mantiene el envoltorio '[object Reporte]'." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una definición y llamada válida." },
    ],
    explanation: "`Object.prototype.toString.call(custom)` produce `'[object Reporte]'`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.prototype.toString(): formato '[object Tipo]', uso con .call(), sobrescrituras y Symbol.toStringTag." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de sobrescritura en Array, Object.create(null) o null/undefined que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.prototype.toString() devuelve una cadena '[object Tipo]' sin mutar el objeto." };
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

function ObjectPrototypeToStringChallenge() {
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
  toString: {
    emoji: "🔤",
    title: "Object.prototype.toString()",
    desc: "devuelve una cadena que representa al objeto ('[object Tipo]'), sin mutarlo",
    color: "#38bdf8",
    code: "Object.prototype.toString.call(valor);",
    role: "Centro de esta página: método heredado en Object.prototype para obtener una representación en cadena o etiqueta de tipo.",
    extremo: "FORMATO [object Tipo]",
    accion: "FORMATEA STRING",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  valueOfComp: {
    emoji: "🔢",
    title: "Object.prototype.valueOf()",
    desc: "devuelve el valor primitivo del objeto receptor (o el mismo objeto si no lo sobrescribe)",
    color: "#4ade80",
    code: "obj.valueOf();",
    role: "Se complementa con toString() durante conversiones de objetos a valores primitivos.",
    extremo: "VALOR PRIMITIVO",
    accion: "EVALÚA VALOR",
    retorno: "Primitivo | this",
    muta: "NO",
    costo: "O(1)",
  },
  toStringTagComp: {
    emoji: "🏷️",
    title: "Symbol.toStringTag",
    desc: "símbolo que define o personaliza la etiqueta de tipo devuelta por Object.prototype.toString()",
    color: "#fbbf24",
    code: "obj[Symbol.toStringTag] = 'MiTipo';",
    role: "Permite que objetos personalizados muestren '[object MiTipo]' al evaluarse con Object.prototype.toString.call(obj).",
    extremo: "ETIQUETA DE TIPO",
    accion: "PERSONALIZA TAG",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  objectCreateNullComp: {
    emoji: "🏗️",
    title: "Object.create(null)",
    desc: "crea un objeto sin prototipo que no hereda de Object.prototype (ni .toString())",
    color: "#c084fc",
    code: "const dict = Object.create(null);",
    role: "Ilustra por qué invocar dict.toString() falla si no existe en la cadena, mientras Object.prototype.toString.call(dict) sigue funcionando.",
    extremo: "SIN PROTOTIPO",
    accion: "OMITE OBJECT.PROTO",
    retorno: "Objeto sin proto",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectPrototypeToStringConceptMap() {
  const [selected, setSelected] = useState("toString");

  const positions = {
    toString: { x: 330, y: 170 },
    valueOfComp: { x: 40, y: 20 },
    toStringTagComp: { x: 620, y: 20 },
    objectCreateNullComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "optsConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-vo", target: "valueOfComp", sh: "l", th: "b", label: "par en coerción", color: "#4ade80", animated: true },
    { id: "e-tt", target: "toStringTagComp", sh: "r", th: "b", label: "define etiqueta", color: "#fbbf24" },
    { id: "e-ocn", target: "objectCreateNullComp", sh: "b", th: "t", label: "sin herencia directa", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toString",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toString" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-prototype-tostring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-prototype-tostring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.prototype.toString() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectPrototypeToStringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔤</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.prototype.toString()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>toString()</code> de las instancias de <code>Object</code> devuelve una cadena que representa a este objeto.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método heredado desde <code>Object.prototype</code> que devuelve una cadena descriptiva del objeto con el formato <code>"[object Tipo]"</code> sin mutarlo.
        </p>
        <CodeBlock code={"const dato = { activo: true };\nconsole.log(dato.toString()); // '[object Object]'"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener una representación en cadena de un objeto cuando no se define un <code>toString()</code> propio</li>
          <li>Inspeccionar etiquetas de tipo de distintos valores usando <code>Object.prototype.toString.call(valor)</code></li>
          <li>Participar en conversiones de objetos a cadena o primitivo sin mutar la estructura del objeto</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Cuando se llama <code>Object.prototype.toString()</code> sobre un receptor, devuelve una cadena que comienza con <code>"[object "</code>, sigue con la etiqueta de tipo del valor (por ejemplo, <code>Object</code>, <code>Array</code>, <code>Date</code> o el valor de <code>@@toStringTag</code>) y termina con <code>"]"</code>. Muchos prototipos integrados sobrescriben <code>toString()</code> con un formato propio, por lo que usar <code>Object.prototype.toString.call(x)</code> permite consultar la etiqueta estándar sin pasar por esa sobrescritura. No muta el objeto.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>Ninguno</code></p>
            <p className="param-note">
              No requiere parámetros; se evalúa sobre el objeto receptor (o el valor pasado mediante <code>.call()</code> / <code>.apply()</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>string</code></p>
            <p className="param-note">
              Una cadena con la representación del objeto (por defecto <code>"[object Tipo]"</code>).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá el resultado por defecto en un objeto plano, el uso de <code>Object.prototype.toString.call([1, 2])</code>, la sobrescritura de <code>Array.prototype.toString()</code> y el caso de <code>Object.create(null)</code>.
        </p>
        <ObjectPrototypeToStringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectPrototypeToStringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación sin mutación</h3>
        <ObjectPrototypeToStringDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Cadena por defecto en un objeto plano</h4>
            <CodeBlock code={"const config = { modo: 'estricto' };\nconsole.log(config.toString()); // '[object Object]'"} />
          </div>
          <div className="example-item">
            <h4>2. Inspeccionar etiqueta con Object.prototype.toString.call()</h4>
            <CodeBlock code={"console.log(Object.prototype.toString.call([1, 2, 3])); // '[object Array]'\nconsole.log(Object.prototype.toString.call(new Date()));  // '[object Date]'"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Trampa clásica: método sobrescrito vs. Object.prototype.toString</h4>
            <CodeBlock code={"const nums = [10, 20];\nconsole.log(nums.toString());                              // '10,20'\nconsole.log(Object.prototype.toString.call(nums));         // '[object Array]'"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el .toString() sobrescrito de un tipo con Object.prototype.toString()</strong>
              Tipos como <code>Array</code>, <code>Number</code> o <code>Function</code> sobrescriben <code>toString()</code>; usá <code>Object.prototype.toString.call(val)</code> si buscás la etiqueta <code>"[object ...]"</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar .toString() en objetos creados con Object.create(null)</strong>
              Al no tener prototipo de <code>Object</code>, <code>obj.toString</code> es <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar serialización JSON desde toString()</strong>
              Un objeto plano devuelve <code>"[object Object]"</code>, no su contenido en formato JSON.
            </div>
          </div>
        </div>

        <ObjectPrototypeToStringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Inspección de etiquetas de tipo:</strong> obtener la etiqueta <code>"[object ...]"</code> de instancias integradas o valores especiales.</li>
          <li><Briefcase size={14} /> <strong>Depuración y registros:</strong> obtener una representación textual legible cuando un objeto no define un formato propio.</li>
          <li><Briefcase size={14} /> <strong>Etiquetado personalizado de objetos:</strong> combinar con <code>Symbol.toStringTag</code> para identificar tipos propios en depuración.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectPrototypeToStringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.prototype.toString()</code> es como <strong>la credencial estándar de fábrica de un objeto</strong>: si el objeto no tiene una tarjeta personalizada (o si usás <code>.call()</code> para pedir la credencial original), te entrega una etiqueta en texto con su categoría (<code>[object Object]</code>, <code>[object Array]</code>) sin tocar su contenido.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/toString" target="_blank" rel="noreferrer">
              Object.prototype.toString()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.prototype.tostring)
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
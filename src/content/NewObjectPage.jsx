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
import "./NewObjectPage.css";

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
function NewObjFlowNode({ data }) {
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

function NewObjConceptNode({ data }) {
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

const nodeTypes = { noFlow: NewObjFlowNode, noConcept: NewObjConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const NEW_OBJECT_CASES = [
  {
    id: "EMPTY_NULL",
    tag: "NULL / UNDEFINED",
    title: "new Object() / new Object(null)",
    code: "const a = new Object();\nconst b = new Object(null);\n// Ambos devuelven un objeto vacío {} con prototipo Object.prototype",
    run: () => {
      const a = new Object();
      const b = new Object(null);
      return {
        trap: false,
        value: "{ } (Object.prototype)",
        detail: "mismo proto: " + String(Object.getPrototypeOf(a) === Object.getPrototypeOf(b)),
      };
    },
    note: "Cuando el argumento es null, undefined o se omite, new Object() devuelve un objeto vacío.",
  },
  {
    id: "PRIMITIVE_WRAP",
    tag: "PRIMITIVO ENVUELTO",
    title: 'new Object("hola") / new Object(42)',
    code: 'const w = new Object("hola");\nconsole.log(typeof w);         // "object"\nconsole.log(w === "hola");     // false',
    run: () => {
      const w = new Object("hola");
      return {
        trap: false,
        value: `String { "hola" } (typeof: ${typeof w})`,
        detail: "w === 'hola': " + String(w === "hola"),
      };
    },
    note: "Si se pasa un primitivo, devuelve su objeto envolvente correspondiente (typeof === 'object').",
  },
  {
    id: "SAME_REF",
    tag: "MISMA REFERENCIA",
    title: "new Object(objExistente)",
    code: "const orig = { activo: true };\nconst res = new Object(orig);\nconsole.log(res === orig); // true (no clona)",
    run: () => {
      const orig = { activo: true };
      const res = new Object(orig);
      return {
        trap: false,
        value: "{ activo: true } (misma ref)",
        detail: "res === orig: " + String(res === orig),
      };
    },
    note: "Si el argumento ya es un objeto, new Object() devuelve exactamente ese mismo objeto sin clonarlo.",
  },
  {
    id: "TRUTHY_TRAP",
    tag: "TRAMPA TRUTHY / ===",
    title: "Boolean(new Object(false))",
    code: "const f = new Object(false);\nconsole.log(Boolean(f));  // true (es un objeto)\nconsole.log(f === false); // false",
    run: () => {
      const f = new Object(false);
      return {
        trap: true,
        value: "Boolean(new Object(false)) -> true",
        detail: "Todo objeto es truthy",
      };
    },
    note: "Caso trampa: envolver false o 0 en new Object() produce un objeto, y en JavaScript cualquier objeto es truthy y distinto (===) del primitivo.",
  },
];

function NewObjectSimulator() {
  const [selectedId, setSelectedId] = useState("EMPTY_NULL");
  const [simResult, setSimResult] = useState(() => NEW_OBJECT_CASES[0].run());

  const current = NEW_OBJECT_CASES.find((c) => c.id === selectedId) || NEW_OBJECT_CASES[0];

  const pickCase = (id) => {
    const found = NEW_OBJECT_CASES.find((c) => c.id === id) || NEW_OBJECT_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("EMPTY_NULL");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {NEW_OBJECT_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>new Object(value?)</code>:
          </div>

          <div className="no-cases-grid">
            {NEW_OBJECT_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`no-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "wrapped"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="no-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "OBJETO"}</span>
                  </div>
                  <div className="no-case-key">{c.title}</div>
                  <div className="no-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="no-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Salida de new Object(value?)</div>
          <div className="pop-return-value" style={{ fontSize: isTrap ? 15 : 14 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>objeto</code>: vacío si es <code>null</code>/<code>undefined</code>, el mismo objeto si ya es objeto, o un envolvente para primitivos.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar new Object()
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
          <span className="state-value accent" style={{ fontSize: 10 }}>Object</span>
          <span className="state-desc">Contenedor / objeto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 10 }}>(value?)</span>
          <span className="state-desc">Opcional.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "no-trap" : "no-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Atención" : "Resuelto"}
          </motion.span>
          <span className="state-desc">{simResult.detail}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">No altera value.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · evaluar el argumento value", line: "const input = null; // puede omitirse o ser null, undefined, primitivo u objeto" },
  { tag: "paso 2 · caso null o undefined", line: "// Si value es null o undefined -> devuelve un objeto vacío {}" },
  { tag: "paso 3 · caso objeto o primitivo", line: "// Si value ya es objeto -> lo devuelve; si es primitivo -> devuelve su objeto envolvente" },
  { tag: "paso 4 · retornar instancia de objeto", line: "const inst = new Object(input);" },
];

function NewObjectExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["no1", "no2", "no3", "no4"];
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
      id: "no1", type: "noFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTO OPCIONAL", title: "value?", desc: "Omitido, null, undefined, primitivo u objeto", color: "#38bdf8", state: stateOf("no1") },
    },
    {
      id: "no2", type: "noFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · NULL / UNDEFINED", title: "Objeto vacío {}", desc: "Si no hay valor o es null/undefined", color: "#fbbf24", state: stateOf("no2") },
    },
    {
      id: "no3", type: "noFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · OBJETO O PRIMITIVO", title: "Retorna o envuelve", desc: "Devuelve el mismo objeto o envuelve primitivos", color: "#4ade80", state: stateOf("no3") },
    },
    {
      id: "no4", type: "noFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "Instancia de Object", desc: "No muta el valor de entrada", color: "#c084fc", state: stateOf("no4") },
    },
  ];

  const edges = [
    ["no1", "no2", "si es null/undefined"],
    ["no2", "no3", "si es objeto/primitivo"],
    ["no3", "no4", "devuelve objeto"],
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
          <div className="exec-code-header">🖥️ Lógica de new Object()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo resuelve new Object(value?)."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · new Object() devuelve un objeto sin mutar la entrada"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function NewObjectDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : "Simular new Object(value)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ENTRADA</span>
            <span className="mut-side-title">value (sin mutar)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Entrada intacta
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">new Object()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🧰 OBJETO" : "⏳ EVALUANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 11, color: done ? "#4ade80" : undefined }}>
              {done ? "objeto / wrapper" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular new Object(value) para ver su resultado sin mutar la entrada."}
        {phase === "running" && "⚙️ Resolviendo el valor de entrada en un objeto…"}
        {phase === "done" && "✅ Listo: devuelve un objeto sin mutar el valor recibido."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const n = new Object(5);\nconsole.log(typeof n, n === 5);",
    question: "⚠️ Caso trampa: ¿qué imprime `console.log(typeof n, n === 5)` cuando `n` es `new Object(5)`?",
    hint: "new Object(5) devuelve un objeto envolvente (typeof 'object'), y un objeto nunca es estrictamente igual (===) a un primitivo 5.",
    options: [
      { text: "object false", correct: true, feedback: "✅ new Object(5) es un objeto envolvente (typeof === 'object') y n === 5 es false." },
      { text: "number true", correct: false, feedback: "❌ typeof n es 'object', no 'number', y n === 5 es false." },
      { text: "object true", correct: false, feedback: "❌ n es un objeto envolvente, por lo que n === 5 es false." },
      { text: "number false", correct: false, feedback: "❌ typeof n es 'object'." },
    ],
    explanation: "`new Object(5)` crea un objeto envolvente (`typeof` es `'object'`), por lo que `n === 5` es `false`.",
  },
  {
    code: "const v = new Object();\nconsole.log(typeof v, Object.getPrototypeOf(v) === Object.prototype);",
    question: "¿Qué devuelve `new Object()` sin argumentos?",
    hint: "Un objeto vacío cuyo prototipo es Object.prototype.",
    options: [
      { text: "object true", correct: true, feedback: "✅ Sin argumentos, new Object() devuelve un objeto vacío con Object.prototype como prototipo." },
      { text: "undefined false", correct: false, feedback: "❌ Devuelve un objeto vacío, no undefined." },
      { text: "object false", correct: false, feedback: "❌ Su prototipo sí es Object.prototype (true)." },
      { text: "null false", correct: false, feedback: "❌ Devuelve un objeto vacío, no null." },
    ],
    explanation: "`new Object()` sin argumentos devuelve un objeto vacío que hereda de `Object.prototype`.",
  },
  {
    code: "const obj = { k: 1 };\nconst mismo = new Object(obj);\nconsole.log(mismo === obj);",
    question: "¿Qué ocurre cuando se pasa un objeto ya existente a `new Object(obj)`?",
    hint: "Devuelve el mismo objeto sin clonarlo.",
    options: [
      { text: "true (devuelve el mismo objeto sin clonarlo)", correct: true, feedback: "✅ Cuando el argumento ya es un objeto, new Object() devuelve esa misma referencia." },
      { text: "false (crea un clon independiente)", correct: false, feedback: "❌ No clona el objeto; devuelve la misma referencia." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Pasar un objeto es válido y devuelve ese mismo objeto." },
      { text: "Devuelve un objeto vacío {}", correct: false, feedback: "❌ Conserva el objeto recibido." },
    ],
    explanation: "Si el argumento ya es un objeto, `new Object()` devuelve el mismo objeto.",
  },
  {
    code: "const b = new Object(false);\nif (b) {\n  console.log('entra');\n}",
    question: "⚠️ Caso trampa: ¿entra al bloque `if (b)` cuando `b = new Object(false)`?",
    hint: "b es un objeto, y en JavaScript todos los objetos son truthy.",
    options: [
      { text: "Sí, entra porque b es un objeto y todo objeto es truthy", correct: true, feedback: "✅ Aunque envuelve false, b es un objeto y todo objeto se evalúa como truthy en un condicional." },
      { text: "No entra porque envuelve false", correct: false, feedback: "❌ El objeto envolvente en sí es truthy; sí entra al bloque if." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ No lanza error; b es un objeto truthy." },
      { text: "Depende del modo estricto", correct: false, feedback: "❌ En cualquier modo, todo objeto es truthy." },
    ],
    explanation: "Cualquier objeto (incluidos los objetos envolventes de `false`, `0` o `''`) es *truthy* en contextos booleanos.",
  },
  {
    code: "// ¿Qué devuelve new Object(null) y new Object(undefined)?",
    question: "¿Qué devuelven `new Object(null)` y `new Object(undefined)`?",
    hint: "Un objeto vacío {}.",
    options: [
      { text: "Un objeto vacío ({})", correct: true, feedback: "✅ Cuando el valor es null o undefined, new Object() devuelve un objeto vacío." },
      { text: "null y undefined respectivamente", correct: false, feedback: "❌ new Object() devuelve un objeto vacío en ambos casos." },
      { text: "Lanzan TypeError", correct: false, feedback: "❌ A diferencia de Object.create(null) o Object.assign(null, ...), new Object(null) devuelve {}." },
      { text: "Un arreglo vacío []", correct: false, feedback: "❌ Devuelve un objeto plano vacío ({})." },
    ],
    explanation: "Si `value` es `null` o `undefined`, `new Object()` devuelve un objeto vacío (`{}`).",
  },
  {
    code: "// ⚠️ Caso trampa: ¿muta new Object(value) el valor pasado como argumento?",
    question: "¿`new Object(value)` modifica el valor recibido?",
    hint: "No, no muta value.",
    options: [
      { text: "No, no muta el valor de entrada", correct: true, feedback: "✅ new Object() no muta el valor recibido." },
      { text: "Sí, muta los objetos agregándoles propiedades", correct: false, feedback: "❌ No muta el objeto de entrada; devuelve esa misma referencia." },
      { text: "Sí, convierte primitivos en su lugar", correct: false, feedback: "❌ Los primitivos son inmutables; devuelve un objeto envolvente." },
      { text: "Solo muta si se pasa null", correct: false, feedback: "❌ Nunca muta la entrada." },
    ],
    explanation: "`new Object()` no muta el argumento recibido.",
  },
  {
    code: 'const s = new Object("abc");\nconsole.log(typeof s, s.length);',
    question: "¿Qué imprime `console.log(typeof s, s.length)` para `s = new Object(\"abc\")`?",
    hint: "Es un objeto envolvente de cadena con length 3.",
    options: [
      { text: "object 3", correct: true, feedback: "✅ typeof s es 'object' y s.length es 3." },
      { text: "string 3", correct: false, feedback: "❌ Es un objeto envolvente, por lo que typeof es 'object'." },
      { text: "object undefined", correct: false, feedback: "❌ Tiene longitud 3." },
      { text: "string undefined", correct: false, feedback: "❌ typeof es 'object' y length es 3." },
    ],
    explanation: "`new Object('abc')` devuelve un objeto envolvente con `typeof` `'object'` y `length` `3`.",
  },
  {
    code: "// En JavaScript moderno, ¿qué suele preferirse para crear un objeto literal simple en lugar de new Object()?",
    question: "¿Cuál es la forma habitual y más directa de crear un objeto literal en JavaScript?",
    hint: "La sintaxis literal con llaves {}.",
    options: [
      { text: "La sintaxis literal con llaves ({})", correct: true, feedback: "✅ En la práctica cotidiana se prefiere la sintaxis literal {} para crear objetos simples." },
      { text: "Llamar siempre a new Object(null)", correct: false, feedback: "❌ {} es la forma estándar de crear un objeto literal con Object.prototype." },
      { text: "Usar únicamente Object.assign()", correct: false, feedback: "❌ Object.assign() copia propiedades a un destino; no es un literal de objeto." },
      { text: "No existe alternativa literal", correct: false, feedback: "❌ {} es el literal de objeto estándar." },
    ],
    explanation: "La sintaxis literal `{}` es la forma más directa y legible para crear objetos en JavaScript.",
  },
  {
    code: "// ¿Qué ocurre si se llama Object(value) sin new vs con new Object(value)?",
    question: "Al pasar un mismo `value` (por ejemplo `10` o `{ a: 1 }`), ¿qué relación tienen `Object(value)` y `new Object(value)`?",
    hint: "El constructor Object() invocado con o sin new realiza la misma conversión a objeto.",
    options: [
      { text: "Ambos devuelven un objeto según la misma regla de conversión a objeto", correct: true, feedback: "✅ Invocar Object(value) con o sin new produce el mismo resultado de conversión a objeto." },
      { text: "Sin new siempre devuelve un primitivo sin envolver", correct: false, feedback: "❌ Object(10) también devuelve un objeto envolvente." },
      { text: "Sin new siempre lanza TypeError", correct: false, feedback: "❌ Object(value) es válido sin new." },
      { text: "Con new siempre devuelve undefined", correct: false, feedback: "❌ Devuelve el objeto correspondiente." },
    ],
    explanation: "`Object(value)` y `new Object(value)` siguen la misma conversión a objeto para el argumento dado.",
  },
  {
    code: "const a = new Object(1);\nconst b = new Object(1);\nconsole.log(a === b);",
    question: "⚠️ Caso trampa: ¿qué devuelve `a === b` al crear dos objetos envolventes separados con `new Object(1)`?",
    hint: "Son dos instancias de objeto distintas en memoria.",
    options: [
      { text: "false (son dos instancias de objeto distintas)", correct: true, feedback: "✅ a y b son dos objetos distintos, por lo que la comparación estricta de referencias a === b es false." },
      { text: "true (porque ambos envuelven al número 1)", correct: false, feedback: "❌ Con ===, dos objetos distintos devuelven false aunque envuelvan el mismo valor." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ La comparación === es válida y devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el boolean false." },
    ],
    explanation: "Cada llamada con un primitivo crea un objeto envolvente nuevo, por lo que dos instancias distintas no son `===` entre sí.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás new Object(): null/undefined, envolventes de primitivos, misma referencia en objetos y trampas de === / truthy." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de envolventes, truthy o referencias que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: new Object(value?) devuelve {} si es null/undefined, el mismo objeto si ya es objeto, o un envolvente para primitivos." };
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

function NewObjectChallenge() {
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
  newObject: {
    emoji: "🧰",
    title: "new Object()",
    desc: "devuelve {} para null/undefined, retorna el mismo objeto si ya es objeto, o envuelve primitivos en su objeto",
    color: "#38bdf8",
    code: "const o = new Object();\nconst w = new Object(10);",
    role: "Centro de esta página: constructor Object invocado con new para obtener o envolver un valor como objeto.",
    extremo: "CONSTRUCTOR OBJECT",
    accion: "CONVIERTE / ENVUELVE",
    retorno: "Object",
    muta: "NO",
    costo: "O(1)",
  },
  objectLiteralComp: {
    emoji: "📦",
    title: "Literal de objeto ({})",
    desc: "forma directa y habitual de crear un objeto con Object.prototype",
    color: "#4ade80",
    code: "const obj = { nombre: 'Item' };",
    role: "Alternativa directa y legible para crear objetos literales en JavaScript.",
    extremo: "SINTAXIS LITERAL",
    accion: "CREA OBJETO LITERAL",
    retorno: "Object",
    muta: "NO",
    costo: "O(propiedades)",
  },
  objectCreateComp: {
    emoji: "🏗️",
    title: "Object.create()",
    desc: "crea un nuevo objeto eligiendo su prototipo (incluido null) o descriptores",
    color: "#fbbf24",
    code: "const p = Object.create(null);",
    role: "Se usa cuando se necesita controlar el prototipo del nuevo objeto (por ejemplo, prototipo null).",
    extremo: "CONTROL DE PROTOTIPO",
    accion: "CREA CON PROTO",
    retorno: "nuevo objeto",
    muta: "NO",
    costo: "O(propiedades)",
  },
  wrapperTrapComp: {
    emoji: "🎁",
    title: "Objetos envolventes",
    desc: "objetos creados a partir de primitivos; typeof es 'object' y siempre son truthy",
    color: "#c084fc",
    code: "typeof new Object(false); // 'object'",
    role: "Aclara por qué envolver primitivos con new Object() cambia typeof a 'object' y hace que el valor sea truthy.",
    extremo: "PRIMITIVOS VS OBJETOS",
    accion: "ENVUELVE PRIMITIVO",
    retorno: "objeto envolvente",
    muta: "NO",
    costo: "O(1)",
  },
};

function NewObjectConceptMap() {
  const [selected, setSelected] = useState("newObject");

  const positions = {
    newObject: { x: 330, y: 170 },
    objectLiteralComp: { x: 40, y: 20 },
    objectCreateComp: { x: 620, y: 20 },
    wrapperTrapComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "noConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ol", target: "objectLiteralComp", sh: "l", th: "b", label: "forma literal habitual", color: "#4ade80", animated: true },
    { id: "e-oc", target: "objectCreateComp", sh: "r", th: "b", label: "control de prototipo", color: "#fbbf24" },
    { id: "e-wt", target: "wrapperTrapComp", sh: "b", th: "t", label: "primitivos envueltos", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "newObject",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "newObject" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:new-object") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:new-object", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre new Object() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NewObjectPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧰</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">new Object()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El constructor <code>Object()</code> crea un contenedor de objeto para un valor dado. Si el valor es <code>null</code> o <code>undefined</code>, creará y devolverá un objeto vacío; si ya es un objeto, devolverá el objeto; de lo contrario, devolverá un objeto de un tipo que corresponde con el valor dado.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la invocación del constructor <code>Object</code> con el operador <code>new</code> para obtener un objeto a partir de un valor opcional (o vacío si no se indica o es <code>null</code>/<code>undefined</code>).
        </p>
        <CodeBlock code={"const vacio = new Object();\nconst envuelto = new Object(123);\nconsole.log(typeof vacio, typeof envuelto); // 'object' 'object'"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Crear un objeto vacío cuando no se pasa argumento o el valor es <code>null</code> o <code>undefined</code></li>
          <li>Asegurar un valor de tipo objeto a partir de una entrada que puede ser un primitivo u objeto</li>
          <li>Comprender cómo los primitivos se representan como objetos envolventes cuando se construyen con <code>new Object()</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro opcional <code>value</code>. Si <code>value</code> es <code>null</code>, <code>undefined</code> o se omite, crea y devuelve un objeto vacío (<code>&#123;&#125;</code>) con <code>Object.prototype</code>. Si <code>value</code> ya es un objeto, devuelve esa misma referencia sin mutarla. Si <code>value</code> es un valor primitivo, devuelve su objeto envolvente correspondiente (por ejemplo, <code>Number</code>, <code>String</code> o <code>Boolean</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value?</code></p>
            <p className="param-note">
              Valor opcional: si es <code>null</code> o <code>undefined</code> crea un objeto vacío; si es objeto lo devuelve; si es primitivo lo envuelve.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Object</code></p>
            <p className="param-note">
              Un objeto vacío, el mismo objeto recibido o el objeto envolvente correspondiente al primitivo.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>new Object()</code> con <code>null</code>/sin argumento, primitivos envueltos, un objeto existente y la trampa de valores <em>truthy</em> / <code>===</code>.
        </p>
        <NewObjectSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NewObjectExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación sin mutación</h3>
        <NewObjectDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Objeto vacío con new Object() o new Object(null)</h4>
            <CodeBlock code={"const obj1 = new Object();\nconst obj2 = new Object(null);\nconsole.log(typeof obj1, typeof obj2); // 'object' 'object'"} />
          </div>
          <div className="example-item">
            <h4>2. Envolver primitivos o devolver un objeto existente</h4>
            <CodeBlock code={'const s = new Object("texto");\nconst base = { id: 1 };\nconsole.log(typeof s, new Object(base) === base); // "object" true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: comparar envolvente con === o esperar falsy en new Object(false)</h4>
            <CodeBlock code={"const wrappedFalse = new Object(false);\nconsole.log(wrappedFalse === false); // false\nconsole.log(Boolean(wrappedFalse)); // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir un objeto envolvente con su valor primitivo</strong>
              <code>new Object(0)</code> o <code>new Object(&quot;&quot;)</code> tiene <code>typeof === &quot;object&quot;</code> y no es <code>===</code> al primitivo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que new Object(false) es falsy</strong>
              Todo objeto es <em>truthy</em> en JavaScript, incluso si envuelve <code>false</code>, <code>0</code> o <code>&quot;&quot;</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que new Object(obj) clona obj</strong>
              Si <code>obj</code> ya es un objeto, <code>new Object(obj)</code> devuelve la misma referencia, no una copia.
            </div>
          </div>
        </div>

        <NewObjectChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Normalización a objeto:</strong> obtener un objeto a partir de un valor que puede ser <code>null</code>, <code>undefined</code>, primitivo u objeto.</li>
          <li><Briefcase size={14} /> <strong>Inicialización de objetos:</strong> crear un objeto vacío cuando no se dispone de un valor inicial.</li>
          <li><Briefcase size={14} /> <strong>Depuración de tipos y envolventes:</strong> distinguir entre valores primitivos y objetos envolventes en evaluaciones de tipo e identidad.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NewObjectConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>new Object(value)</code> es como <strong>meter algo en una caja estándar</strong>: si no pasás nada o pasás <code>null</code>/<code>undefined</code> te da una caja vacía, si ya es un objeto te devuelve la misma caja, y si es un dato suelto lo pone dentro de una caja (que ahora es una caja, no el dato suelto).
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/Object" target="_blank" rel="noreferrer">
              Object() constructor
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object-constructor)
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
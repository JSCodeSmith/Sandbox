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
import "./ObjectIsPage.css";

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
function ObjectIsFlowNode({ data }) {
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

function ObjectIsConceptNode({ data }) {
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

const nodeTypes = { oiFlow: ObjectIsFlowNode, oiConcept: ObjectIsConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const OBJECT_IS_CASES = [
  {
    id: "NAN_SAME",
    tag: "NAN VS NAN",
    title: "Object.is(NaN, NaN)",
    code: "const res = Object.is(NaN, NaN);\n// true (mientras que NaN === NaN es false)",
    run: () => ({
      same: Object.is(NaN, NaN),
      strict: NaN === NaN,
      label: "true (vs === false)",
    }),
    note: "Caso clave: Object.is() considera que ambos valores NaN son el mismo valor (devuelve true).",
  },
  {
    id: "ZERO_SIGNS",
    tag: "+0 VS -0",
    title: "Object.is(+0, -0)",
    code: "const res = Object.is(+0, -0);\n// false (mientras que +0 === -0 es true)",
    run: () => ({
      same: Object.is(+0, -0),
      strict: +0 === -0,
      label: "false (vs === true)",
    }),
    note: "Caso clave: Object.is() distingue entre +0 y -0 (devuelve false).",
  },
  {
    id: "NO_COERCION",
    tag: "SIN COERCIÓN",
    title: 'Object.is(5, "5")',
    code: 'const res = Object.is(5, "5");\n// false (distinto tipo, sin coerción)',
    run: () => ({
      same: Object.is(5, "5"),
      strict: 5 === "5",
      label: "false (tipos distintos)",
    }),
    note: "Si los valores tienen tipos distintos, Object.is() devuelve false sin convertir tipos.",
  },
  {
    id: "OBJ_REF",
    tag: "REFERENCIA DE OBJETO",
    title: "Object.is(a, b) con objetos",
    code: "const a = { k: 1 };\nconst b = { k: 1 };\nObject.is(a, a); // true\nObject.is(a, b); // false",
    run: () => {
      const a = { k: 1 };
      const b = { k: 1 };
      return {
        same: Object.is(a, b),
        strict: a === b,
        label: "false (distinta referencia)",
      };
    },
    note: "Para objetos, compara si apuntan a la misma referencia de objeto, no igualdad profunda de propiedades.",
  },
];

function ObjectIsSimulator() {
  const [selectedId, setSelectedId] = useState("NAN_SAME");
  const [simResult, setSimResult] = useState(() => OBJECT_IS_CASES[0].run());

  const current = OBJECT_IS_CASES.find((c) => c.id === selectedId) || OBJECT_IS_CASES[0];

  const pickCase = (id) => {
    const found = OBJECT_IS_CASES.find((c) => c.id === id) || OBJECT_IS_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("NAN_SAME");
  };

  const isSame = !!simResult.same;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {OBJECT_IS_CASES.map((c) => (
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
            Elegí un escenario y evaluá <code>Object.is(value1, value2)</code>:
          </div>

          <div className="oi-cases-grid">
            {OBJECT_IS_CASES.map((c) => {
              const preview = c.run();
              const same = !!preview.same;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`oi-case-card ${selectedId === c.id ? "active" : ""} ${same ? "same" : "diff"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="oi-case-top">
                    <span>{c.tag}</span>
                    <span>{same ? "TRUE" : "FALSE"}</span>
                  </div>
                  <div className="oi-case-key">{c.title}</div>
                  <div className="oi-case-val">{preview.label}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock
              code={`${current.code}\n// Object.is -> ${String(simResult.same)} | === -> ${String(simResult.strict)}`}
            />
          </div>

          <div className="oi-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${isSame ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Object.is(value1, value2)</div>
          <div className="pop-return-value">{String(simResult.same)}</div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> indicando si ambos valores son el mismo valor (sin coerción de tipos y sin mutar los argumentos).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Evaluar Object.is()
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
          <span className="state-value" style={{ fontSize: 10 }}>(val1, val2)</span>
          <span className="state-desc">Sin coerción.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isSame)}
            className={`state-value state-badge ${isSame ? "oi-true" : "oi-false"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {String(isSame)}
          </motion.span>
          <span className="state-desc">{isSame ? "Mismo valor." : "Distinto valor."}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Pura lectura.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · tomar value1 y value2", line: "const a = NaN, b = NaN;" },
  { tag: "paso 2 · comprobar tipo y misma identidad/valor", line: "// Si tienen distinto tipo -> false (sin coerción)" },
  { tag: "paso 3 · aplicar reglas especiales de SameValue", line: "// NaN con NaN -> true; +0 con -0 -> false" },
  { tag: "paso 4 · retornar booleano", line: "const igual = Object.is(a, b); // true" },
];

function ObjectIsExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["oi1", "oi2", "oi3", "oi4"];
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
      id: "oi1", type: "oiFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · DOS VALORES", title: "value1 y value2", desc: "Se evalúan sin coerción de tipos", color: "#38bdf8", state: stateOf("oi1") },
    },
    {
      id: "oi2", type: "oiFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · TIPO Y REFERENCIA", title: "Mismo tipo / objeto", desc: "Objetos: misma referencia; distintos tipos: false", color: "#fbbf24", state: stateOf("oi2") },
    },
    {
      id: "oi3", type: "oiFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CASOS ESPECIALES", title: "NaN y +0 / -0", desc: "Object.is(NaN, NaN) true · Object.is(+0, -0) false", color: "#4ade80", state: stateOf("oi3") },
    },
    {
      id: "oi4", type: "oiFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO BOOLEANO", title: "true o false", desc: "No muta ninguno de los valores", color: "#c084fc", state: stateOf("oi4") },
    },
  ];

  const edges = [
    ["oi1", "oi2", "compara sin coerción"],
    ["oi2", "oi3", "evalúa numéricos especiales"],
    ["oi3", "oi4", "devuelve boolean"],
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
          <div className="exec-code-header">🖥️ Lógica de Object.is()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo evalúa Object.is()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · Object.is() devuelve un boolean sin coerción ni mutación"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE EVALUACIÓN SIN MUTACIÓN
   ══════════════════════════════════════════════ */
function ObjectIsDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Comparando…" : "Simular Object.is(NaN, NaN)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">⚖️ ENTRADAS</span>
            <span className="mut-side-title">value1, value2 (intactos)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Argumentos sin mutar ni convertir
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Object.is()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEAN" : "⏳ EVALUANDO"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "true" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Object.is(NaN, NaN) para ver su evaluación sin coerción ni mutación."}
        {phase === "running" && "⚙️ Verificando igualdad de valores según Object.is()…"}
        {phase === "done" && "✅ Listo: Object.is(NaN, NaN) devuelve true sin mutar los argumentos."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "console.log(Object.is(NaN, NaN));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.is(NaN, NaN)`?",
    hint: "A diferencia de ===, Object.is() trata ambos NaN como el mismo valor.",
    options: [
      { text: "true", correct: true, feedback: "✅ Object.is(NaN, NaN) devuelve true." },
      { text: "false", correct: false, feedback: "❌ false ocurre con NaN === NaN, pero Object.is(NaN, NaN) devuelve true." },
      { text: "NaN", correct: false, feedback: "❌ Object.is() siempre devuelve un boolean (true o false)." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`Object.is(NaN, NaN)` devuelve `true`.",
  },
  {
    code: "console.log(Object.is(+0, -0));",
    question: "⚠️ Caso trampa: ¿qué devuelve `Object.is(+0, -0)`?",
    hint: "Object.is() distingue entre +0 y -0 (devuelve false).",
    options: [
      { text: "false", correct: true, feedback: "✅ Object.is(+0, -0) devuelve false porque distingue +0 de -0." },
      { text: "true", correct: false, feedback: "❌ true ocurre con +0 === -0, pero Object.is(+0, -0) devuelve false." },
      { text: "0", correct: false, feedback: "❌ Devuelve un boolean (false)." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una llamada válida que devuelve false." },
    ],
    explanation: "`Object.is(+0, -0)` devuelve `false`.",
  },
  {
    code: 'console.log(Object.is(5, "5"));',
    question: "¿Qué devuelve `Object.is(5, \"5\")`?",
    hint: "Object.is() no realiza coerción de tipos: número 5 y string '5' tienen distinto tipo.",
    options: [
      { text: "false", correct: true, feedback: "✅ No hay coerción de tipos; 5 (number) y '5' (string) no son el mismo valor." },
      { text: "true", correct: false, feedback: "❌ Object.is() no convierte tipos como ==" },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un boolean (false)." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`Object.is()` no realiza coerción de tipos.",
  },
  {
    code: "const x = { a: 1 };\nconst y = { a: 1 };\nconsole.log(Object.is(x, y), Object.is(x, x));",
    question: "¿Qué imprimen ambas llamadas de `Object.is()` con los objetos `x` e `y`?",
    hint: "Dos literales de objeto distintos tienen distinta referencia; x consigo mismo tiene la misma referencia.",
    options: [
      { text: "false true", correct: true, feedback: "✅ x e y son dos instancias/referencias distintas (false), mientras que Object.is(x, x) es true." },
      { text: "true true", correct: false, feedback: "❌ x e y no son la misma referencia de objeto." },
      { text: "false false", correct: false, feedback: "❌ Object.is(x, x) compara la misma referencia y devuelve true." },
      { text: "true false", correct: false, feedback: "❌ x e y son distintos objetos (false) y x consigo mismo es true." },
    ],
    explanation: "Para objetos, `Object.is()` evalúa si ambos argumentos apuntan al mismo objeto.",
  },
  {
    code: "// ¿Realiza coerción de tipos Object.is()?",
    question: "¿`Object.is()` realiza coerción de tipos entre `value1` y `value2`?",
    hint: "No, no realiza coerción de tipos.",
    options: [
      { text: "No, no realiza coerción de tipos", correct: true, feedback: "✅ Object.is() no realiza coerción de tipos." },
      { text: "Sí, igual que el operador ==", correct: false, feedback: "❌ No realiza coerción de tipos como ==" },
      { text: "Solo si el primer argumento es un string", correct: false, feedback: "❌ Nunca realiza coerción de tipos." },
      { text: "Solo si ambos son objetos", correct: false, feedback: "❌ Nunca realiza coerción de tipos." },
    ],
    explanation: "`Object.is()` determina si dos valores son el mismo valor sin coerción de tipos.",
  },
  {
    code: "// ¿Qué tipo de valor devuelve Object.is()?",
    question: "¿Cuál es el tipo de retorno de `Object.is(value1, value2)`?",
    hint: "Un booleano (boolean).",
    options: [
      { text: "boolean (true o false)", correct: true, feedback: "✅ Object.is() siempre devuelve un boolean." },
      { text: "number", correct: false, feedback: "❌ Devuelve un boolean, no un número." },
      { text: "El valor coincidente o undefined", correct: false, feedback: "❌ Devuelve true o false." },
      { text: "object", correct: false, feedback: "❌ Devuelve un boolean." },
    ],
    explanation: "`Object.is()` devuelve `true` si los valores son el mismo valor, y `false` en caso contrario.",
  },
  {
    code: "console.log(Object.is(0, -0), Object.is(-0, -0));",
    question: "¿Qué imprime `console.log` en este caso?",
    hint: "0 es +0 (distinto de -0 -> false), y -0 es igual a -0 (true).",
    options: [
      { text: "false true", correct: true, feedback: "✅ Object.is(0, -0) es false y Object.is(-0, -0) es true." },
      { text: "true true", correct: false, feedback: "❌ 0 (+0) y -0 son distintos para Object.is()." },
      { text: "false false", correct: false, feedback: "❌ Object.is(-0, -0) es true." },
      { text: "true false", correct: false, feedback: "❌ Object.is(0, -0) es false y Object.is(-0, -0) es true." },
    ],
    explanation: "`Object.is()` distingue `+0` de `-0`, pero `-0` es idéntico a `-0`.",
  },
  {
    code: "console.log(Object.is(null, undefined), Object.is(null, null));",
    question: "¿Qué imprime `console.log` para `null` y `undefined`?",
    hint: "null y undefined son valores distintos (false); null consigo mismo es true.",
    options: [
      { text: "false true", correct: true, feedback: "✅ null y undefined no son el mismo valor (false), mientras que Object.is(null, null) es true." },
      { text: "true true", correct: false, feedback: "❌ null y undefined no son el mismo valor." },
      { text: "false false", correct: false, feedback: "❌ Object.is(null, null) es true." },
      { text: "true false", correct: false, feedback: "❌ Object.is(null, undefined) es false." },
    ],
    explanation: "`null` y `undefined` son distintos (`false`), y `Object.is(null, null)` es `true`.",
  },
  {
    code: "// ¿En qué se diferencia Object.is() de ===?",
    question: "¿Cuál es una diferencia importante entre `Object.is()` y `===`?",
    hint: "En cómo tratan a NaN y a +0 / -0.",
    options: [
      { text: "Object.is() trata NaN como igual a NaN y distingue +0 de -0", correct: true, feedback: "✅ A diferencia de ===, Object.is(NaN, NaN) es true y Object.is(+0, -0) es false." },
      { text: "Object.is() convierte strings a números antes de comparar", correct: false, feedback: "❌ Object.is() no realiza coerción de tipos." },
      { text: "=== trata NaN como igual a NaN y Object.is() no", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "Object.is() muta los valores comparados", correct: false, feedback: "❌ Object.is() no muta los valores." },
    ],
    explanation: "`Object.is()` coincide con `===` en la mayoría de casos, salvo por el tratamiento de `NaN` y de `+0` / `-0`.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿es Object.is() un método de instancia de Object o un método estático de Object?",
    question: "¿Cómo se invoca `Object.is()`?",
    hint: "Como método estático sobre el constructor Object: Object.is(a, b).",
    options: [
      { text: "Como método estático sobre Object: Object.is(value1, value2)", correct: true, feedback: "✅ Object.is() es un método estático de Object." },
      { text: "Como método de instancia sobre un objeto literal: ({}).is(a, b)", correct: false, feedback: "❌ Se llama sobre Object.is(...), no sobre instancias de objeto." },
      { text: "Como función global sin Object: is(a, b)", correct: false, feedback: "❌ Se invoca como Object.is(value1, value2)." },
      { text: "Como método de Array.prototype", correct: false, feedback: "❌ Pertenece a Object." },
    ],
    explanation: "`Object.is()` es un método estático de `Object`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Object.is(): retorno booleano, sin coerción, NaN con NaN (true), +0 con -0 (false) y diferencias con ===." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de NaN, +0/-0, coerción o referencias que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Object.is() devuelve true o false sin coerción, con Object.is(NaN, NaN) === true y Object.is(+0, -0) === false." };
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

function ObjectIsChallenge() {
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
  objectIs: {
    emoji: "⚖️",
    title: "Object.is()",
    desc: "determina si dos valores son el mismo valor sin coerción; NaN con NaN es true y +0 con -0 es false",
    color: "#38bdf8",
    code: "Object.is(NaN, NaN); // true\nObject.is(+0, -0); // false",
    role: "Centro de esta página: método estático de Object para comparar si dos valores son idénticos según su valor/referencia sin coerción.",
    extremo: "IGUALDAD DE VALOR",
    accion: "COMPARA SIN COERCIÓN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  strictEqComp: {
    emoji: "🟰",
    title: "Igualdad estricta (===)",
    desc: "compara sin coerción, pero NaN === NaN es false y +0 === -0 es true",
    color: "#4ade80",
    code: "NaN === NaN; // false\n+0 === -0; // true",
    role: "Operador de comparación estricto con el que se suele contrastar Object.is() en casos de NaN y signos de cero.",
    extremo: "OPERADOR ESTRICTO",
    accion: "COMPARA SIN COERCIÓN",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  nanComp: {
    emoji: "⚠️",
    title: "NaN",
    desc: "valor numérico no-número; Object.is(NaN, NaN) devuelve true",
    color: "#fbbf24",
    code: "Object.is(0 / 0, NaN); // true",
    role: "Caso emblemático donde Object.is() devuelve true al comparar dos NaN.",
    extremo: "CASO ESPECIAL",
    accion: "NAN CON NAN -> TRUE",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
  signedZeroComp: {
    emoji: "➕➖",
    title: "+0 y -0",
    desc: "cero positivo y cero negativo; Object.is(+0, -0) devuelve false",
    color: "#c084fc",
    code: "Object.is(+0, -0); // false",
    role: "Caso emblemático donde Object.is() distingue entre +0 y -0 devolviendo false.",
    extremo: "CASO ESPECIAL",
    accion: "+0 VS -0 -> FALSE",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1)",
  },
};

function ObjectIsConceptMap() {
  const [selected, setSelected] = useState("objectIs");

  const positions = {
    objectIs: { x: 330, y: 170 },
    strictEqComp: { x: 40, y: 20 },
    nanComp: { x: 620, y: 20 },
    signedZeroComp: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "oiConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-eq", target: "strictEqComp", sh: "l", th: "b", label: "contraste con ===", color: "#4ade80", animated: true },
    { id: "e-nn", target: "nanComp", sh: "r", th: "b", label: "NaN -> true", color: "#fbbf24" },
    { id: "e-sz", target: "signedZeroComp", sh: "b", th: "t", label: "+0 vs -0 -> false", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "objectIs",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "objectIs" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:object-is") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:object-is", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Object.is() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ObjectIsPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⚖️</div>
        <div>
          <span className="push-hero-badge">📄 Objetos</span>
          <h1 className="push-hero-title">Object.is()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Object.is()</code> determina si dos valores son el mismo valor.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estático de <code>Object</code> que compara dos valores sin coerción de tipos, devolviendo <code>true</code> cuando representan el mismo valor y <code>false</code> en caso contrario.
        </p>
        <CodeBlock code={"console.log(Object.is(NaN, NaN)); // true\nconsole.log(Object.is(+0, -0));  // false"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar si dos valores son <code>NaN</code> de forma directa (<code>Object.is(valor, NaN)</code>)</li>
          <li>Distinguir entre <code>+0</code> y <code>-0</code> cuando el signo del cero importa</li>
          <li>Comparar valores o referencias de objeto sin coerción implícita de tipos</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe dos argumentos (<code>value1</code> y <code>value2</code>) y devuelve un booleano sin realizar coerción de tipos ni mutar ninguno de los valores. Coincide con <code>===</code> en la mayoría de casos (mismo tipo, misma referencia para objetos o mismo valor primitivo), pero trata ambos <code>NaN</code> como iguales (<code>true</code>) y distingue <code>+0</code> de <code>-0</code> (<code>false</code>).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value1</code>, <code>value2</code></p>
            <p className="param-note">
              Dos valores a comparar sin coerción de tipos.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si ambos valores son el mismo valor; de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá <code>Object.is()</code> con <code>NaN</code>, <code>+0</code> vs <code>-0</code>, valores de distinto tipo o referencias de objeto.
        </p>
        <ObjectIsSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ObjectIsExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de evaluación sin mutación</h3>
        <ObjectIsDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. NaN y signos de cero</h4>
            <CodeBlock code={"console.log(Object.is(NaN, NaN)); // true\nconsole.log(Object.is(+0, -0));  // false"} />
          </div>
          <div className="example-item">
            <h4>2. Sin coerción de tipos</h4>
            <CodeBlock code={'console.log(Object.is(5, "5")); // false\nconsole.log(Object.is(true, 1)); // false'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir Object.is() con === o con igualdad profunda</h4>
            <CodeBlock code={"const a = { x: 1 };\nconst b = { x: 1 };\nconsole.log(Object.is(a, b)); // false (distinta referencia)\nconsole.log(Object.is(a, a)); // true"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que Object.is(NaN, NaN) sea false como en ===</strong>
              <code>Object.is(NaN, NaN)</code> devuelve <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que Object.is(+0, -0) sea true como en ===</strong>
              <code>Object.is(+0, -0)</code> devuelve <code>false</code> porque distingue <code>+0</code> de <code>-0</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer coerción de tipos o igualdad profunda de propiedades</strong>
              No convierte tipos y, en objetos, evalúa identidad de referencia, no contenido interno.
            </div>
          </div>
        </div>

        <ObjectIsChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Detección precisa de NaN:</strong> verificar si un cálculo produjo <code>NaN</code> sin depender de <code>===</code>.</li>
          <li><Briefcase size={14} /> <strong>Comparaciones numéricas sensibles al signo de cero:</strong> distinguir <code>+0</code> de <code>-0</code> en operaciones o pruebas.</li>
          <li><Briefcase size={14} /> <strong>Comparación estricta sin coerción:</strong> asegurar que dos valores coinciden en tipo y valor o referencia.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ObjectIsConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Object.is()</code> es como <strong>un inspector estricto que no traduce etiquetas ni junta cosas distintas</strong>: dice que dos marcas <code>NaN</code> son el mismo caso, pero nota la diferencia entre un cero con signo <code>+0</code> y uno con signo <code>-0</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Object/is" target="_blank" rel="noreferrer">
              Object.is()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> Especificación ECMAScript —{" "}
            <a href="https://ecma-international.org/publications-and-standards/standards/ecma-262/" target="_blank" rel="noreferrer">
              ECMA-262 (#sec-object.is)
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
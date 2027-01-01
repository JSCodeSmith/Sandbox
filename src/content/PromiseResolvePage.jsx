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
import "./PromiseResolvePage.css";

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
function PromiseResolveFlowNode({ data }) {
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

function PromiseResolveConceptNode({ data }) {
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

const nodeTypes = { prFlow: PromiseResolveFlowNode, prConcept: PromiseResolveConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INPUT_CASES = [
  {
    id: "literal",
    label: 'Valor literal ("Hola")',
    snippet: 'Promise.resolve("Hola")',
    inputKind: "Valor directo",
    sameRef: "Nueva Promise",
    finalState: "fulfilled",
    finalValue: '"Hola"',
    explanation: 'Envuelve el valor "Hola" en una Promise resuelta con ese valor.',
  },
  {
    id: "promise",
    label: "Instancia Promise existente",
    snippet: "Promise.resolve(existingPromise)",
    inputKind: "Promise nativa",
    sameRef: "Misma instancia (===)",
    finalState: "adopta estado",
    finalValue: "valor o rechazo de existingPromise",
    explanation: "Si el argumento ya es una Promise, Promise.resolve() devuelve esa misma instancia sin envolverla de nuevo.",
  },
  {
    id: "thenable",
    label: "Objeto thenable (.then)",
    snippet: "Promise.resolve({ then(res) { res(42); } })",
    inputKind: "Thenable",
    sameRef: "Nueva Promise",
    finalState: "fulfilled",
    finalValue: "42",
    explanation: "Si el argumento tiene un método .then(), lo invoca y adopta su resultado o rechazo.",
  },
  {
    id: "rejected",
    label: "Promise ya rechazada",
    snippet: "Promise.resolve(Promise.reject('error'))",
    inputKind: "Promise rechazada",
    sameRef: "Misma instancia (===)",
    finalState: "rejected",
    finalValue: "reason: 'error'",
    explanation: "Adopta el estado rechazado de la promesa pasada como argumento.",
  },
];

function PromiseResolveSimulator() {
  const [selectedCaseId, setSelectedCaseId] = useState("literal");
  const [status, setStatus] = useState("IDLE"); // IDLE | EVALUATING | DONE
  const [logText, setLogText] = useState(
    'Elegí un tipo de argumento y presioná "Evaluar Promise.resolve(valor)".'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const currentCase = INPUT_CASES.find((c) => c.id === selectedCaseId) || INPUT_CASES[0];

  const runEvaluate = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("EVALUATING");
    setLogText(`Evaluando ${currentCase.snippet}...`);

    timerRef.current = setTimeout(() => {
      setStatus("DONE");
      setLogText(`${currentCase.snippet} → ${currentCase.explanation}`);
    }, 500);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setSelectedCaseId("literal");
    setStatus("IDLE");
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {INPUT_CASES.map((c) => (
            <button
              key={c.id}
              className={`fe-pill-btn ${selectedCaseId === c.id ? "active" : ""}`}
              onClick={() => {
                setSelectedCaseId(c.id);
                setStatus("IDLE");
              }}
            >
              {c.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Expresión: <code>{currentCase.snippet}</code>
          </div>

          <div className="pr-eval-card">
            <div className="pr-value-display">
              <span className="pr-value-raw">{currentCase.finalValue}</span>
              <span className="pr-value-type">
                entrada: {currentCase.inputKind} · identidad: {currentCase.sameRef}
              </span>
            </div>
            <div className={`state-value state-badge ${status === "DONE" ? "pr-ok" : "pr-wait"}`}>
              {status === "DONE" ? currentCase.finalState.toUpperCase() : status}
            </div>
          </div>

          <div className="pr-checks-row">
            <div className="pr-check-pill info">
              <span className="pr-check-label">1. Entrada</span>
              <span className="pr-check-val">{currentCase.inputKind}</span>
            </div>
            <div className="pr-check-pill pass">
              <span className="pr-check-label">2. Identidad</span>
              <span className="pr-check-val">{currentCase.sameRef}</span>
            </div>
            <div className="pr-check-pill warn">
              <span className="pr-check-label">3. Resultado</span>
              <span className="pr-check-val">{currentCase.finalValue}</span>
            </div>
          </div>

          <div className="pr-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "DONE" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Promise.resolve(value)</div>
          <div className="pop-return-value">
            {status === "DONE" ? `Promise → ${currentCase.finalValue}` : "Promise"}
          </div>
          <div className="pop-return-type">
            Devuelve un objeto <code>Promise</code> resuelto con un valor dado (o que adopta el estado de una promesa o <em>thenable</em>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runEvaluate} disabled={status === "EVALUATING"}>
            <Play size={14} /> {status === "EVALUATING" ? "Evaluando…" : "Evaluar Promise.resolve(valor)"}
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
          <span className="state-value accent" style={{ fontSize: 12 }}>Promise</span>
          <span className="state-desc">Siempre devuelve una Promise.</span>
        </div>
        <div className="state-card">
          <span className="state-label">identidad</span>
          <span className="state-value" style={{ fontSize: 10 }}>{currentCase.sameRef}</span>
          <span className="state-desc">Si ya es Promise, retorna ella misma.</span>
        </div>
        <div className="state-card">
          <span className="state-label">thenable</span>
          <span className="state-value" style={{ fontSize: 11 }}>Soportado</span>
          <span className="state-desc">Adopta su resolución o rechazo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={status}
            className={`state-value state-badge ${status === "DONE" ? "pr-ok" : "pr-wait"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Estado de simulación.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir valor, Promise o thenable", line: "const entrada = valorOpromesa; // primitivo, objeto, Promise o thenable" },
  { tag: "paso 2 · verificar si ya es una Promise", line: "// si ya es una Promise, Promise.resolve(p) devuelve esa misma instancia" },
  { tag: "paso 3 · asimilar thenables o envolver valor", line: "// si tiene .then(), se asimila; si es un valor común, se resuelve con él" },
  { tag: "paso 4 · consumir con .then() o await", line: "const res = await Promise.resolve(entrada); // obtiene el valor resuelto" },
];

function PromiseResolveExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["r1", "r2", "r3", "r4"];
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
      id: "r1", type: "prFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ARGUMENTO", title: "Valor, Promise o thenable", desc: "Recibe cualquier valor de entrada", color: "#38bdf8", state: stateOf("r1") },
    },
    {
      id: "r2", type: "prFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INSTANCIA PROMISE", title: "Si ya es Promise → misma ref", desc: "Devuelve el mismo objeto Promise", color: "#4ade80", state: stateOf("r2") },
    },
    {
      id: "r3", type: "prFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · THENABLE / VALOR", title: "Asimila .then() o resuelve valor", desc: "Adopta estado o envuelve el valor dado", color: "#fbbf24", state: stateOf("r3") },
    },
    {
      id: "r4", type: "prFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · SALIDA", title: "Objeto Promise resultante", desc: "Listo para .then() o await", color: "#c084fc", state: stateOf("r4") },
    },
  ];

  const edges = [
    ["r1", "r2", "inspecciona argumento"],
    ["r2", "r3", "o procesa thenable/valor"],
    ["r3", "r4", "retorna Promise"],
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
          <div className="exec-code-header">🖥️ Lógica de Promise.resolve()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Promise.resolve()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve un objeto Promise resuelto o que adopta el argumento"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE ENVOLTURA / ADOPCIÓN
   ══════════════════════════════════════════════ */
function PromiseResolveDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Resolviendo…" : 'Simular Promise.resolve("Éxito")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ARGUMENTO</span>
            <span className="mut-side-title">&quot;Éxito&quot;</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>&quot;Éxito&quot;</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">resolve()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✅ PROMISE" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? 'Promise("Éxito")' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Simular Promise.resolve("Éxito") para ver cómo envuelve el valor en una Promise.'}
        {phase === "running" && "⚙️ Construyendo objeto Promise resuelto…"}
        {phase === "done" && '✅ Resuelto: devuelve un objeto Promise resuelto con el valor "Éxito".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const p = Promise.resolve("Hola");\nconsole.log(p instanceof Promise);\nconsole.log(await p);',
    question: "¿Qué devuelve `Promise.resolve('Hola')` y a qué resuelve?",
    hint: "Devuelve un objeto Promise resuelto con el valor 'Hola'.",
    options: [
      { text: 'Un objeto Promise que resuelve en "Hola"', correct: true, feedback: "✅ Promise.resolve('Hola') devuelve una Promise resuelta con 'Hola'." },
      { text: 'Directamente el string "Hola" sin ser Promise', correct: false, feedback: "❌ Devuelve un objeto Promise (que resuelve en 'Hola')." },
      { text: "Una Promise rechazada", correct: false, feedback: "❌ Resuelve con el valor dado." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve una Promise." },
    ],
    explanation: "`Promise.resolve(value)` devuelve un objeto `Promise` que se resuelve con `value`.",
  },
  {
    code: "const original = new Promise((resolve) => resolve(7));\nconst wrapped = Promise.resolve(original);\nconsole.log(wrapped === original);",
    question: "⚠️ Caso trampa: si pasás una instancia `Promise` ya existente a `Promise.resolve(original)`, ¿qué devuelve `wrapped === original`?",
    hint: "Si el valor es una Promise, se devuelve el mismo objeto Promise.",
    options: [
      { text: "true (devuelve la misma instancia original de Promise)", correct: true, feedback: "✅ Si el argumento ya es una Promise, Promise.resolve() devuelve ese mismo objeto Promise." },
      { text: "false (siempre crea una nueva Promise distinta)", correct: false, feedback: "❌ Cuando el argumento ya es una Promise, devuelve esa misma instancia." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es un caso válido y devuelve el mismo objeto Promise." },
      { text: "Devuelve 7", correct: false, feedback: "❌ Devuelve la instancia Promise." },
    ],
    explanation: "Si el argumento ya es una `Promise`, `Promise.resolve()` devuelve esa misma instancia.",
  },
  {
    code: "const thenable = {\n  then(onFulfilled) {\n    onFulfilled(123);\n  }\n};\nconst res = await Promise.resolve(thenable);",
    question: "¿Qué hace `Promise.resolve(thenable)` cuando recibe un objeto *thenable* (con un método `.then()`)?",
    hint: "Sigue el objeto *thenable* y adopta su estado (cumplido o rechazado).",
    options: [
      { text: "Invoca su método .then() y adopta su resultado (resuelve en 123)", correct: true, feedback: "✅ Promise.resolve() sigue a los objetos thenables y adopta su resolución o rechazo." },
      { text: "Lo trata como un objeto plano literal sin ejecutar .then()", correct: false, feedback: "❌ Si tiene un método .then(), Promise.resolve() lo sigue y adopta su estado." },
      { text: "Rechaza automáticamente con TypeError", correct: false, feedback: "❌ Los thenables son adoptados." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Resuelve en 123." },
    ],
    explanation: "`Promise.resolve()` sigue a los *thenables* y adopta su estado final.",
  },
  {
    code: "const rejected = Promise.reject(new Error('fallo'));\nconst result = Promise.resolve(rejected);\nconsole.log(result === rejected);",
    question: "⚠️ Caso trampa: si pasás una `Promise` ya rechazada a `Promise.resolve(rejected)`, ¿qué ocurre?",
    hint: "Devuelve la misma promesa rechazada (adopta su estado rechazado).",
    options: [
      { text: "result es la misma promesa rechazada (result === rejected es true) y sigue rechazada con el mismo motivo", correct: true, feedback: "✅ Como ya es una Promise, devuelve el mismo objeto Promise en estado rechazado." },
      { text: "Convierte el rechazo en una promesa cumplida con undefined", correct: false, feedback: "❌ No transforma un rechazo en éxito." },
      { text: "Lanza una excepción síncrona fuera de la Promise", correct: false, feedback: "❌ Devuelve la instancia Promise rechazada." },
      { text: "Devuelve null", correct: false, feedback: "❌ Devuelve la instancia Promise." },
    ],
    explanation: "Si el argumento ya es una `Promise` rechazada, devuelve esa misma instancia rechazada.",
  },
  {
    code: "const p = Promise.resolve();\nconsole.log(await p);",
    question: "¿Qué devuelve `await Promise.resolve()` sin argumentos?",
    hint: "Si no se pasa valor (o se pasa undefined), resuelve con undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Sin argumento, resuelve con undefined." },
      { text: "null", correct: false, feedback: "❌ Resuelve con undefined." },
      { text: "true", correct: false, feedback: "❌ Resuelve con undefined." },
      { text: "0", correct: false, feedback: "❌ Resuelve con undefined." },
    ],
    explanation: "Llamar a `Promise.resolve()` sin argumento devuelve una `Promise` resuelta con `undefined`.",
  },
  {
    code: 'console.log("1");\nPromise.resolve().then(() => console.log("2"));\nconsole.log("3");',
    question: "¿En qué orden se imprimen los números al ejecutar este código?",
    hint: "Los callbacks de .then() en promesas resueltas se ejecutan de forma asíncrona en la cola de microtareas, después del código síncrono actual.",
    options: [
      { text: '"1", "3", "2"', correct: true, feedback: "✅ Primero corren las sentencias síncronas ('1' y '3') y luego la microtarea de .then() ('2')." },
      { text: '"1", "2", "3"', correct: false, feedback: "❌ .then() se agenda de forma asíncrona, no bloquea '3'." },
      { text: '"2", "1", "3"', correct: false, feedback: "❌ '1' es la primera instrucción síncrona." },
      { text: '"3", "1", "2"', correct: false, feedback: "❌ '1' se ejecuta antes que '3'." },
    ],
    explanation: "El callback de `.then()` se ejecuta de forma asíncrona tras el código síncrono en curso.",
  },
  {
    code: "function obtenerDato(cache) {\n  if (cache) return Promise.resolve(cache);\n  return fetch('/api/dato').then((r) => r.json());\n}",
    question: "¿Por qué es útil `Promise.resolve(cache)` en funciones que a veces devuelven un valor ya disponible y otras una `Promise`?",
    hint: "Unifica el retorno para que el llamador siempre reciba una Promise.",
    options: [
      { text: "Porque normaliza el retorno para que la función siempre devuelva una Promise, haya o no caché", correct: true, feedback: "✅ Garantizar que siempre se retorne una Promise simplifica el consumo con .then() o await." },
      { text: "Porque hace que fetch() sea síncrono", correct: false, feedback: "❌ fetch() sigue siendo asíncrono." },
      { text: "Porque borra la caché automáticamente", correct: false, feedback: "❌ No modifica la caché." },
      { text: "Porque evita usar async/await en todo el programa", correct: false, feedback: "❌ Solo normaliza el valor de retorno de la función." },
    ],
    explanation: "`Promise.resolve()` permite devolver una `Promise` consistente incluso cuando ya tenés el valor en memoria.",
  },
  {
    code: "console.log(typeof Promise.resolve);",
    question: "¿Qué devuelve `typeof Promise.resolve`?",
    hint: "Es un método estático del constructor Promise.",
    options: [
      { text: '"function"', correct: true, feedback: '✅ Promise.resolve es un método estático (una función).' },
      { text: '"object"', correct: false, feedback: "❌ Promise.resolve es una función." },
      { text: '"promise"', correct: false, feedback: "❌ typeof en JS no tiene un tipo llamado 'promise'." },
      { text: '"undefined"', correct: false, feedback: "❌ Es un método estándar de Promise." },
    ],
    explanation: "`Promise.resolve` es un método estático de `Promise`, por lo que `typeof Promise.resolve` es `\"function\"`.",
  },
  {
    code: "const obj = { id: 10 };\nconst p = Promise.resolve(obj);\nconsole.log((await p) === obj);",
    question: "Cuando se pasa un objeto como `{ id: 10 }` a `Promise.resolve(obj)`, ¿a qué resuelve?",
    hint: "Resuelve con ese mismo objeto.",
    options: [
      { text: "true (resuelve con la misma referencia de obj)", correct: true, feedback: "✅ Resuelve con el valor/objeto dado (misma referencia)." },
      { text: "false (clona profundamente el objeto)", correct: false, feedback: "❌ No realiza un clonado profundo; resuelve con el objeto dado." },
      { text: "Resuelve en un string JSON", correct: false, feedback: "❌ Resuelve con el objeto tal cual." },
      { text: "Rechaza con TypeError", correct: false, feedback: "❌ Un objeto es un valor válido." },
    ],
    explanation: "`Promise.resolve(obj)` resuelve con la misma referencia del objeto pasado.",
  },
  {
    code: "// ¿Qué método estático se usa para devolver directamente una Promise rechazada con un motivo?",
    question: "¿Qué método estático crea una `Promise` rechazada con un motivo dado?",
    hint: "Promise.reject(reason).",
    options: [
      { text: "Promise.reject(reason)", correct: true, feedback: "✅ Promise.reject(reason) devuelve una Promise rechazada con el motivo indicado." },
      { text: "Promise.resolve(reason)", correct: false, feedback: "❌ Promise.resolve() devuelve una promesa resuelta (a menos que reason ya sea una Promise rechazada)." },
      { text: "Promise.all([])", correct: false, feedback: "❌ Promise.all([]) resuelve en []." },
      { text: "Promise.any([])", correct: false, feedback: "❌ Promise.any([]) rechaza con AggregateError." },
    ],
    explanation: "`Promise.reject()` crea una `Promise` rechazada con el motivo dado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Promise.resolve(): valores, instancias Promise, thenables, asincronía y normalización." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de identidad de Promise o thenables que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los distintos casos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Promise.resolve() devuelve un objeto Promise resuelto o adopta el argumento si es Promise/thenable." };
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

function PromiseResolveChallenge() {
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
  resolve: {
    emoji: "✅",
    title: "Promise.resolve()",
    desc: "devuelve una Promise resuelta con un valor o adopta el argumento si es Promise/thenable",
    color: "#38bdf8",
    code: 'const p = Promise.resolve("ok");\np.then((v) => console.log(v)); // "ok"',
    role: "Centro de esta página: método estático de Promise que devuelve un objeto Promise resuelto o asimila una Promise/thenable.",
    extremo: "CREACIÓN / NORMALIZACIÓN",
    accion: "RESUELVE O ADOPTA",
    retorno: "Objeto Promise",
    muta: "NO",
    costo: "O(1)",
  },
  thenable: {
    emoji: "🔗",
    title: "Thenable (.then)",
    desc: "objeto con método then; Promise.resolve() lo sigue y adopta su estado",
    color: "#4ade80",
    code: "Promise.resolve({ then(resolve) { resolve('listo'); } });",
    role: "Si el argumento tiene un método .then(), Promise.resolve() lo invoca y adopta su cumplimiento o rechazo.",
    extremo: "ASIMILACIÓN",
    accion: "SIGUE .then()",
    retorno: "Promise adoptada",
    muta: "NO",
    costo: "O(1)",
  },
  promiseReject: {
    emoji: "🛑",
    title: "Promise.reject()",
    desc: "crea directamente una Promise rechazada con el motivo indicado",
    color: "#f87171",
    code: 'const errP = Promise.reject(new Error("falló"));',
    role: "Contraste: crea una promesa rechazada en lugar de resuelta.",
    extremo: "RECHAZO DIRECTO",
    accion: "RECHAZA CON REASON",
    retorno: "Promise rechazada",
    muta: "NO",
    costo: "O(1)",
  },
  promiseAll: {
    emoji: "📦",
    title: "Promise.all()",
    desc: "compone múltiples promesas o valores (normalizados vía resolución) en un arreglo",
    color: "#fbbf24",
    code: "const todos = await Promise.all([Promise.resolve(1), 2]);",
    role: "Se combina frecuentemente con colecciones de promesas y valores para obtener un arreglo ordenado de resultados.",
    extremo: "COMPOSICIÓN",
    accion: "ESPERA CONJUNTO",
    retorno: "Promise<Array>",
    muta: "NO",
    costo: "O(n) entradas",
  },
};

function PromiseResolveConceptMap() {
  const [selected, setSelected] = useState("resolve");

  const positions = {
    resolve: { x: 330, y: 170 },
    thenable: { x: 40, y: 20 },
    promiseReject: { x: 620, y: 20 },
    promiseAll: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "prConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-th", target: "thenable", sh: "l", th: "b", label: "adopta thenables", color: "#4ade80", animated: true },
    { id: "e-rj", target: "promiseReject", sh: "r", th: "b", label: "contrasta con reject()", color: "#f87171" },
    { id: "e-al", target: "promiseAll", sh: "b", th: "t", label: "compone con all()", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "resolve",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "resolve" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:promise-resolve") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:promise-resolve", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Promise.resolve() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function PromiseResolvePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✅</div>
        <div>
          <span className="push-hero-badge">📄 Promise</span>
          <h1 className="push-hero-title">Promise.resolve()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Promise.resolve(value)</code> devuelve un objeto <code>Promise</code> que se resuelve con un valor dado; si el valor es una promesa, devuelve ese objeto <code>Promise</code>, y si es un objeto <em>thenable</em> (con un método <code>.then()</code>), lo sigue y adopta su estado final.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de fábrica y normalización de promesas que convierte un valor en una <code>Promise</code> resuelta o adopta el estado de una <code>Promise</code> o <em>thenable</em> ya existente.
        </p>
        <CodeBlock code={'Promise.resolve("Éxito").then((value) => {\n  console.log(value); // "Éxito"\n});'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Envolver valores síncronos o en caché en una <code>Promise</code> para unificar interfaces asíncronas</li>
          <li>Adoptar el resultado o rechazo de una <code>Promise</code> o de un objeto <em>thenable</em></li>
          <li>Facilitar pruebas, flujos con <code>.then()</code> / <code>await</code> y composición de promesas</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro <code>value</code> (que puede ser cualquier valor, una <code>Promise</code> o un <em>thenable</em>). Si <code>value</code> ya es una <code>Promise</code>, devuelve ese mismo objeto <code>Promise</code>; si es un <em>thenable</em>, sigue su método <code>.then()</code> y adopta su cumplimiento o rechazo; en cualquier otro caso, devuelve un objeto <code>Promise</code> resuelto con <code>value</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>value</code></p>
            <p className="param-note">
              El argumento con el que se resolverá el objeto <code>Promise</code>, o una <code>Promise</code> / <em>thenable</em> cuyo estado será adoptado.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise</code></p>
            <p className="param-note">
              Un objeto <code>Promise</code> resuelto con el valor dado, o la <code>Promise</code> / estado adoptado del <em>thenable</em>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá distintos tipos de argumento (valor literal, instancia <code>Promise</code>, <em>thenable</em> o promesa rechazada) para observar cómo responde <code>Promise.resolve()</code>.
        </p>
        <PromiseResolveSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <PromiseResolveExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de resolución de valor</h3>
        <PromiseResolveDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Resolver con un valor primitivo o un objeto</h4>
            <CodeBlock code={'Promise.resolve(42).then((n) => console.log(n)); // 42\nPromise.resolve({ ok: true }).then((d) => console.log(d.ok)); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Pasar una instancia de Promise existente</h4>
            <CodeBlock code={'const p1 = new Promise((resolve) => setTimeout(() => resolve("listo"), 50));\nconst p2 = Promise.resolve(p1);\nconsole.log(p2 === p1); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: asumir que Promise.resolve(rejectedPromise) la vuelve exitosa</h4>
            <CodeBlock code={'// Si pasás una Promise ya rechazada, adopta su estado rechazado:\n// const rejected = Promise.reject(new Error("falló"));\n// Promise.resolve(rejected).catch((err) => console.error(err.message)); // "falló"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Promise.resolve(p) siempre crea una nueva Promise distinta</strong>
              Si <code>p</code> ya es una <code>Promise</code>, devuelve esa misma instancia <code>Promise</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que los thenables son seguidos y adoptados</strong>
              Un objeto con método <code>.then()</code> es invocado y su estado determina el resultado de la <code>Promise</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que el callback de .then() corre de forma síncrona</strong>
              Aunque la promesa ya esté resuelta, los manejadores adjuntos con <code>.then()</code> se ejecutan de forma asíncrona.
            </div>
          </div>
        </div>

        <PromiseResolveChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Normalización de retornos:</strong> devolver siempre una <code>Promise</code> cuando una función puede responder desde caché o mediante una llamada asíncrona.</li>
          <li><Briefcase size={14} /> <strong>Adaptación de objetos thenables:</strong> convertir objetos con <code>.then()</code> en instancias <code>Promise</code> estándar.</li>
          <li><Briefcase size={14} /> <strong>Cadenas de promesas y pruebas:</strong> iniciar o encadenar pasos con <code>.then()</code> o <code>await</code> a partir de un valor inicial.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PromiseResolveConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Promise.resolve(valor)</code> es como <strong>meter un paquete dentro de un sobre de correo estándar</strong>: si ya tenés un sobre de correo listo (una <code>Promise</code>), te devuelven ese mismo sobre; si tenés un paquete suelto (un valor), lo ponen dentro de una <code>Promise</code> resuelta para que viaje por el mismo canal asíncrono.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/resolve" target="_blank" rel="noreferrer">
              Promise.resolve()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Método estático <code>Promise.resolve</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
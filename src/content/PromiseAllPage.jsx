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
import "./PromiseAllPage.css";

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
function PromiseAllFlowNode({ data }) {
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

function PromiseAllConceptNode({ data }) {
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

const nodeTypes = { paFlow: PromiseAllFlowNode, paConcept: PromiseAllConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INITIAL_PROMISES = [
  { id: "p0", label: "p1 (usuario)", okValue: "{ id: 1 }", errReason: "Error('falló /usuario')", shouldReject: false },
  { id: "p1", label: "p2 (órdenes)", okValue: "[10, 20]", errReason: "Error('falló /órdenes')", shouldReject: false },
  { id: "p2", label: "p3 (config)", okValue: "true", errReason: "Error('falló /config')", shouldReject: false },
];

function PromiseAllSimulator() {
  const [items, setItems] = useState(INITIAL_PROMISES);
  const [status, setStatus] = useState("IDLE"); // IDLE | PENDING | FULFILLED | REJECTED
  const [outputText, setOutputText] = useState("—");
  const [logText, setLogText] = useState(
    'Configurá si cada promesa resuelve o rechaza y presioná "Ejecutar Promise.all([...])".'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const toggleReject = (idx) => {
    if (status === "PENDING") return;
    setItems((prev) =>
      prev.map((it, i) => (i === idx ? { ...it, shouldReject: !it.shouldReject } : it))
    );
  };

  const runPromiseAll = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("PENDING");
    setOutputText("Promise <pending>");
    setLogText("Evaluando cada entrada del iterable con Promise.resolve()...");

    timerRef.current = setTimeout(() => {
      const firstRejected = items.find((it) => it.shouldReject);
      if (firstRejected) {
        setStatus("REJECTED");
        setOutputText(`Rejected: ${firstRejected.errReason}`);
        setLogText(
          `Rechazo inmediato en ${firstRejected.label}: Promise.all() rechaza en cuanto una promesa del iterable es rechazada (${firstRejected.errReason}).`
        );
        return;
      }

      const resolvedArray = `[${items.map((it) => it.okValue).join(", ")}]`;
      setStatus("FULFILLED");
      setOutputText(resolvedArray);
      setLogText(
        `Cumplida (fulfilled): todas las promesas resolvieron. El arreglo mantiene el mismo orden del iterable: ${resolvedArray}.`
      );
    }, 600);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setItems(INITIAL_PROMISES);
    setStatus("IDLE");
    setOutputText("—");
    setLogText("Simulador restablecido.");
  };

  const rejectedCount = items.filter((i) => i.shouldReject).length;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${rejectedCount === 0 ? "active" : ""}`}
            onClick={() => setItems((prev) => prev.map((it) => ({ ...it, shouldReject: false })))}
          >
            Todas resuelven
          </button>
          <button
            className={`fe-pill-btn ${rejectedCount > 0 ? "active" : ""}`}
            onClick={() =>
              setItems((prev) => prev.map((it, idx) => (idx === 1 ? { ...it, shouldReject: true } : it)))
            }
          >
            Simular fallo en p2
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Iterable de entrada: <code>Promise.all([p1, p2, p3])</code> · clic en cada tarjeta para alternar resolver / rechazar
          </div>

          <div className="pa-tasks-grid">
            {items.map((it, idx) => {
              const cardState =
                status === "PENDING"
                  ? "pending"
                  : status === "FULFILLED"
                  ? "fulfilled"
                  : status === "REJECTED" && it.shouldReject
                  ? "rejected"
                  : "";

              return (
                <button
                  key={it.id}
                  type="button"
                  className={`pa-task-card ${cardState}`}
                  onClick={() => toggleReject(idx)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="pa-task-top">
                    <span>idx {idx}</span>
                    <span>{it.shouldReject ? "REJECT" : "RESOLVE"}</span>
                  </div>
                  <div className="pa-task-name">{it.label}</div>
                  <div className="pa-task-val">
                    {it.shouldReject ? `↳ ${it.errReason}` : `↳ ${it.okValue}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pa-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "FULFILLED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de Promise.all(iterable)</div>
          <div className="pop-return-value">{outputText}</div>
          <div className="pop-return-type">
            Si todas se cumplen, devuelve una <code>Promise</code> resuelta con un <code>Array</code> en el mismo orden; si alguna rechaza, rechaza con ese motivo.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runPromiseAll} disabled={status === "PENDING"}>
            <Play size={14} /> {status === "PENDING" ? "Resolviendo…" : "Ejecutar Promise.all([...])"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={status}
            className={`state-value state-badge ${
              status === "FULFILLED" ? "pa-ok" : status === "REJECTED" ? "pa-err" : "pa-wait"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Estado de la promesa compuesta.</span>
        </div>
        <div className="state-card">
          <span className="state-label">entradas</span>
          <span className="state-value">{items.length}</span>
          <span className="state-desc">Elementos del iterable.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rechazos</span>
          <span className="state-value">{rejectedCount}</span>
          <span className="state-desc">1 rechazo basta para fallar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">orden</span>
          <span className="state-value" style={{ fontSize: 11 }}>Preservado</span>
          <span className="state-desc">Igual al iterable de entrada.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · reunir iterable de promesas o valores", line: "const tareas = [fetch('/a'), fetch('/b'), 42]; // iterable (Array, Set, etc.)" },
  { tag: "paso 2 · invocar Promise.all(iterable)", line: "const promesa = Promise.all(tareas); // devuelve una nueva Promise" },
  { tag: "paso 3 · esperar cumplimiento de todas", line: "// cada valor no-promesa se trata como ya resuelto (Promise.resolve)" },
  { tag: "paso 4 · obtener arreglo ordenado o capturar rechazo", line: "const resultados = await promesa; // [resA, resB, 42] o lanza si falla una" },
];

function PromiseAllExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["a1", "a2", "a3", "a4"];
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
      id: "a1", type: "paFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ITERABLE", title: "Recibir iterable", desc: "Array, Set u otro iterable de promesas/valores", color: "#38bdf8", state: stateOf("a1") },
    },
    {
      id: "a2", type: "paFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INVOCACIÓN", title: "Promise.all(iterable)", desc: "Retorna una Promise única", color: "#fbbf24", state: stateOf("a2") },
    },
    {
      id: "a3", type: "paFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · COORDINACIÓN", title: "Esperar todas / vigilar fallos", desc: "Resuelve al cumplirse todas o rechaza si una falla", color: "#c084fc", state: stateOf("a3") },
    },
    {
      id: "a4", type: "paFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · SALIDA", title: "Array ordenado o rechazo", desc: "Mismo orden que el iterable de entrada", color: "#4ade80", state: stateOf("a4") },
    },
  ];

  const edges = [
    ["a1", "a2", "pasa iterable"],
    ["a2", "a3", "monitorea entradas"],
    ["a3", "a4", "resuelve o rechaza"],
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
          <div className="exec-code-header">🖥️ Lógica de Promise.all()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo coordina Promise.all()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve una Promise que resuelve en un Array o rechaza si falla una"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE COMPOSICIÓN DE PROMESAS
   ══════════════════════════════════════════════ */
function PromiseAllDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Combinando…" : "Simular Promise.all([p1, p2])"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ENTRADA</span>
            <span className="mut-side-title">[p1, p2]</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>[Promise(1), Promise(2)]</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">Promise.all()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📦 RESUELTO" : "⏳ PROMISE"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "[1, 2]" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Promise.all([p1, p2]) para ver cómo unifica varias promesas."}
        {phase === "running" && "⚙️ Esperando que todas las promesas del iterable se resuelvan…"}
        {phase === "done" && "✅ Todas resueltas: devuelve un arreglo con los valores en el mismo orden de entrada."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const p1 = Promise.resolve(10);\nconst p2 = Promise.resolve(20);\nconst res = await Promise.all([p1, p2]);",
    question: "¿Qué valor obtiene `res` cuando todas las promesas del iterable se cumplen?",
    hint: "Un arreglo con los valores resueltos de cada promesa en el mismo orden del iterable.",
    options: [
      { text: "[10, 20]", correct: true, feedback: "✅ Promise.all() resuelve en un arreglo con los valores en el mismo orden del iterable." },
      { text: "30", correct: false, feedback: "❌ No suma valores numéricos; devuelve un arreglo con cada resultado." },
      { text: "10", correct: false, feedback: "❌ Incluye todos los resultados cumplidos en orden, no solo el primero." },
      { text: "undefined", correct: false, feedback: "❌ Resuelve con el arreglo [10, 20]." },
    ],
    explanation: "`Promise.all()` resuelve en un `Array` que contiene los valores resueltos en el mismo orden del iterable.",
  },
  {
    code: "const pFast = new Promise((r) => setTimeout(() => r('rápido'), 10));\nconst pSlow = new Promise((r) => setTimeout(() => r('lento'), 500));\nconst [a, b] = await Promise.all([pFast, pSlow]);",
    question: "⚠️ Caso trampa: aunque `pFast` termine antes que `pSlow`, ¿en qué orden aparecen los resultados en `Promise.all([pFast, pSlow])`?",
    hint: "El orden del arreglo resultante sigue el orden del iterable, no el orden en que terminan las promesas.",
    options: [
      { text: 'a es "rápido" y b es "lento" (mismo orden del iterable de entrada)', correct: true, feedback: "✅ El orden de los valores en el arreglo de salida coincide con el orden del iterable, no con el tiempo de resolución." },
      { text: 'a es "lento" y b es "rápido"', correct: false, feedback: "❌ El índice 0 corresponde a pFast y el índice 1 a pSlow." },
      { text: "Solo devuelve el que terminó primero", correct: false, feedback: "❌ Espera a que todas se cumplan para resolver con el arreglo completo." },
      { text: "Ordena los valores alfabéticamente", correct: false, feedback: "❌ Mantiene el orden posicional del iterable." },
    ],
    explanation: "El arreglo devuelto conserva exactamente el orden de los elementos del iterable de entrada.",
  },
  {
    code: "const ok = Promise.resolve('ok');\nconst fail = Promise.reject(new Error('falló'));\nawait Promise.all([ok, fail]);",
    question: "⚠️ Caso trampa: ¿qué pasa si una de las promesas del iterable es rechazada?",
    hint: "Promise.all() rechaza de inmediato con el motivo del rechazo de esa promesa.",
    options: [
      { text: "La promesa devuelta por Promise.all() es rechazada con el motivo de la promesa que falló", correct: true, feedback: "✅ Si cualquier promesa del iterable rechaza, Promise.all() rechaza con ese motivo." },
      { text: "Ignora el error y devuelve ['ok', undefined]", correct: false, feedback: "❌ Promise.all() no ignora rechazos; para ver estado individual de cada una existe Promise.allSettled()." },
      { text: "Reintenta automáticamente la promesa fallida", correct: false, feedback: "❌ No reintenta promesas automáticamente." },
      { text: "Devuelve un objeto de error sin rechazar la promesa", correct: false, feedback: "❌ Rechaza la Promise devuelta." },
    ],
    explanation: "`Promise.all()` rechaza tan pronto como una promesa del iterable rechaza, propagando ese motivo.",
  },
  {
    code: "const vacio = await Promise.all([]);\nconsole.log(vacio);",
    question: "¿Qué devuelve `await Promise.all([])` cuando se le pasa un iterable vacío?",
    hint: "Si el iterable está vacío, ya no hay promesas pendientes por cumplir: resuelve en un arreglo vacío [].",
    options: [
      { text: "[] (una promesa resuelta con un arreglo vacío)", correct: true, feedback: "✅ Con un iterable vacío, Promise.all([]) devuelve una promesa resuelta con []." },
      { text: "Rechaza con TypeError", correct: false, feedback: "❌ Un iterable vacío es válido y resuelve en []." },
      { text: "undefined", correct: false, feedback: "❌ Resuelve en un arreglo vacío []." },
      { text: "0", correct: false, feedback: "❌ Resuelve en []." },
    ],
    explanation: "`Promise.all([])` resuelve de forma asíncrona con un arreglo vacío `[]`.",
  },
  {
    code: "const mixto = await Promise.all([Promise.resolve('A'), 99, true]);",
    question: "¿Qué ocurre si el iterable contiene valores que no son promesas (como `99` o `true`)?",
    hint: "Los valores no-promesa se incluyen en el arreglo resultante con su valor.",
    options: [
      { text: 'Resuelve en ["A", 99, true]', correct: true, feedback: "✅ Los elementos que no son promesas se conservan en su posición dentro del arreglo resuelto." },
      { text: "Lanza TypeError porque todos los elementos deben ser instancias de Promise", correct: false, feedback: "❌ Acepta cualquier iterable cuyos elementos pueden ser promesas o valores comunes." },
      { text: "Filtra y descarta los valores que no son promesas", correct: false, feedback: "❌ No los descarta; aparecen en el arreglo resultante." },
      { text: "Convierte todo a string", correct: false, feedback: "❌ Conserva los valores tal cual." },
    ],
    explanation: "Cada elemento del iterable se resuelve vía `Promise.resolve()`, por lo que los valores no-promesa pasan directamente a su posición en el arreglo final.",
  },
  {
    code: "// ¿Qué ocurre si se pasa un valor NO iterable, como un número (123)?\nPromise.all(123);",
    question: "⚠️ Caso trampa: ¿qué pasa si el argumento no es iterable?",
    hint: "El parámetro iterable debe ser iterable (como Array o Set); si no lo es, devuelve una promesa rechazada.",
    options: [
      { text: "Devuelve una Promise rechazada con TypeError", correct: true, feedback: "✅ Si el argumento no es iterable, Promise.all() devuelve una Promise rechazada con TypeError." },
      { text: "Devuelve [123]", correct: false, feedback: "❌ 123 no es iterable; devuelve una Promise rechazada." },
      { text: "Devuelve []", correct: false, feedback: "❌ Devuelve una Promise rechazada con TypeError." },
      { text: "Funciona como Promise.resolve(123)", correct: false, feedback: "❌ Promise.all() espera un iterable." },
    ],
    explanation: "Si el argumento no es iterable, `Promise.all()` devuelve una `Promise` rechazada con `TypeError`.",
  },
  {
    code: "const set = new Set([Promise.resolve(1), Promise.resolve(2)]);\nconst out = await Promise.all(set);",
    question: "¿Funciona `Promise.all()` con otros iterables además de `Array`, como un `Set`?",
    hint: "Recibe un iterable, no exclusivamente un Array.",
    options: [
      { text: "Sí, porque acepta cualquier iterable y devuelve un Array con los resultados", correct: true, feedback: "✅ Funciona con cualquier iterable (Array, Set, etc.) y siempre resuelve en un Array." },
      { text: "No, solo acepta arreglos literales []", correct: false, feedback: "❌ Acepta cualquier iterable." },
      { text: "Devuelve un Set en lugar de un Array", correct: false, feedback: "❌ El valor resuelto de Promise.all() es un Array." },
      { text: "Solo funciona con generators", correct: false, feedback: "❌ Funciona con cualquier iterable." },
    ],
    explanation: "`Promise.all(iterable)` acepta cualquier iterable y resuelve en un `Array`.",
  },
  {
    code: "try {\n  await Promise.all([Promise.reject('error')]);\n} catch (err) {\n  console.log(err);\n}",
    question: "¿Por qué se envuelve `await Promise.all(...)` en `try / catch` (o se usa `.catch()`)?",
    hint: "Si alguna promesa rechaza, await lanza el motivo del rechazo.",
    options: [
      { text: "Para capturar el rechazo cuando alguna de las promesas falla", correct: true, feedback: "✅ try/catch (o .catch()) captura el rechazo si alguna promesa falla." },
      { text: "Porque async/await no funciona sin try/catch", correct: false, feedback: "❌ async/await funciona sin try/catch, pero sin manejo de error un rechazo no atrapado puede fallar." },
      { text: "Para convertir la salida en un objeto", correct: false, feedback: "❌ No cambia el tipo de salida." },
      { text: "Para ejecutar las promesas de forma secuencial", correct: false, feedback: "❌ Las promesas ya se inician antes o en paralelo al pasarse al iterable." },
    ],
    explanation: "Capturar el error con `try/catch` o `.catch()` es necesario para manejar rechazos de cualquiera de las promesas.",
  },
  {
    code: "const p = Promise.all([Promise.resolve('listo')]);\nconsole.log(p instanceof Promise);",
    question: "¿Qué tipo de valor devuelve directamente la llamada a `Promise.all(...)`?",
    hint: "Es un método estático de Promise que devuelve una instancia de Promise.",
    options: [
      { text: "true (devuelve una Promise)", correct: true, feedback: "✅ Promise.all() siempre devuelve una Promise." },
      { text: "false (devuelve un Array síncrono)", correct: false, feedback: "❌ Devuelve una Promise, que luego resuelve en un Array." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "Depende del primer elemento", correct: false, feedback: "❌ Siempre devuelve una Promise." },
    ],
    explanation: "`Promise.all()` es un método estático que devuelve una `Promise`.",
  },
  {
    code: "// Quiero obtener el estado ('fulfilled' o 'rejected') de cada promesa\n// aunque una falle, sin abortar el resultado general.",
    question: "¿Qué método estático de `Promise` suele considerarse cuando necesitás todos los resultados individuales aunque alguno rechace?",
    hint: "Promise.allSettled() espera a que todas terminen y devuelve el estado y valor/motivo de cada una.",
    options: [
      { text: "Promise.allSettled()", correct: true, feedback: "✅ Promise.allSettled() espera a que todas se resuelvan o rechacen y reporta cada resultado." },
      { text: "Promise.all() siempre", correct: false, feedback: "❌ Promise.all() rechaza en cuanto una falla." },
      { text: "Promise.reject()", correct: false, feedback: "❌ Promise.reject() crea una promesa ya rechazada." },
      { text: "Array.prototype.push()", correct: false, feedback: "❌ Es un método de arreglos, no de coordinación de promesas." },
    ],
    explanation: "Mientras `Promise.all()` exige que todas se cumplan, `Promise.allSettled()` entrega el resultado de cada promesa aunque alguna falle.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Promise.all(): arreglo ordenado, rechazo ante fallos, iterables y manejo de errores." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa de rechazo o iterables que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá simular fallos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Promise.all() resuelve cuando todas cumplen o rechaza si alguna falla." };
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

function PromiseAllChallenge() {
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
  all: {
    emoji: "📦",
    title: "Promise.all()",
    desc: "espera a que todas cumplan y devuelve un Array; rechaza si alguna falla",
    color: "#38bdf8",
    code: "const datos = await Promise.all([p1, p2, p3]);",
    role: "Centro de esta página: método estático de Promise que unifica un iterable de promesas/valores en una única Promise.",
    extremo: "TODO O NADA",
    accion: "COORDINA ITERABLE",
    retorno: "Promise<Array>",
    muta: "NO",
    costo: "O(n) entradas",
  },
  resolve: {
    emoji: "✅",
    title: "Promise.resolve()",
    desc: "resuelve valores o promesas al normalizar cada elemento del iterable",
    color: "#4ade80",
    code: "const p = Promise.resolve(123);",
    role: "Los valores que no son promesas dentro del iterable se tratan como ya resueltos y pasan a su posición en el arreglo.",
    extremo: "NORMALIZACIÓN",
    accion: "RESUELVE VALOR",
    retorno: "Promise",
    muta: "NO",
    costo: "O(1)",
  },
  allSettled: {
    emoji: "📋",
    title: "Promise.allSettled()",
    desc: "espera a que todas finalicen sin abortar por rechazos individuales",
    color: "#fbbf24",
    code: "const estados = await Promise.allSettled([p1, p2]);",
    role: "Alternativa cuando necesitás inspeccionar el estado de cada promesa aunque una o más sean rechazadas.",
    extremo: "RESULTADOS MIXTOS",
    accion: "REPORTA CADA UNA",
    retorno: "Promise<Array>",
    muta: "NO",
    costo: "O(n) entradas",
  },
  asyncAwait: {
    emoji: "⏳",
    title: "async / await",
    desc: "sintaxis limpia para esperar el arreglo resuelto o capturar fallos con try/catch",
    color: "#c084fc",
    code: "try {\n  const res = await Promise.all([p1, p2]);\n} catch (e) {\n  console.error(e);\n}",
    role: "Facilita consumir la Promise devuelta por Promise.all() de forma legible.",
    extremo: "FLUJO ASÍNCRONO",
    accion: "ESPERA Y CAPTURA",
    retorno: "Valor o excepción",
    muta: "NO",
    costo: "Depende de promesas",
  },
};

function PromiseAllConceptMap() {
  const [selected, setSelected] = useState("all");

  const positions = {
    all: { x: 330, y: 170 },
    resolve: { x: 40, y: 20 },
    allSettled: { x: 620, y: 20 },
    asyncAwait: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "paConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-rs", target: "resolve", sh: "l", th: "b", label: "normaliza entradas", color: "#4ade80", animated: true },
    { id: "e-as", target: "allSettled", sh: "r", th: "b", label: "contrasta con allSettled", color: "#fbbf24" },
    { id: "e-aa", target: "asyncAwait", sh: "b", th: "t", label: "se usa junto a try/catch", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "all",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "all" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:promise-all") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:promise-all", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Promise.all() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function PromiseAllPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📦</div>
        <div>
          <span className="push-hero-badge">📄 Promise</span>
          <h1 className="push-hero-title">Promise.all()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Promise.all(iterable)</code> toma un iterable de promesas y devuelve una única <code>Promise</code> que se cumple cuando todas las promesas de entrada se cumplen —devolviendo un arreglo con los valores resueltos en el mismo orden—, o se rechaza si cualquiera de las promesas es rechazada.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una utilidad de composición de promesas en JavaScript para esperar un conjunto de operaciones asíncronas dependientes entre sí como bloque: o se obtienen todos los resultados necesarios o se maneja el rechazo si alguna falla.
        </p>
        <CodeBlock code={'const [usuarios, productos] = await Promise.all([\n  fetch("/api/usuarios").then((r) => r.json()),\n  fetch("/api/productos").then((r) => r.json()),\n]);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Esperar múltiples operaciones asíncronas antes de continuar con una lógica que necesita todos sus resultados</li>
          <li>Recibir los valores resueltos en un arreglo ordenado que respeta el orden del iterable de entrada</li>
          <li>Detectar rápidamente cuando al menos una operación asíncrona falla y manejar el rechazo</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un <code>iterable</code> (como un <code>Array</code> o un <code>Set</code>) cuyos elementos pueden ser promesas o valores comunes. Devuelve una nueva <code>Promise</code>: si el iterable está vacío, resuelve de inmediato en <code>[]</code>; si todas las promesas cumplen, resuelve con un arreglo de resultados en el orden original; si alguna rechaza, la promesa devuelta es rechazada con ese motivo.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>iterable</code></p>
            <p className="param-note">
              Un objeto iterable (por ejemplo, un <code>Array</code>) que contiene promesas o valores. Si no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;Array&gt;</code></p>
            <p className="param-note">
              Una <code>Promise</code> resuelta con el arreglo de resultados en el mismo orden, o rechazada si alguna promesa falla.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Alterná qué promesas resuelven o rechazan y ejecutá <code>Promise.all()</code> para ver el arreglo resultante o el rechazo.
        </p>
        <PromiseAllSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <PromiseAllExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de composición de promesas</h3>
        <PromiseAllDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Esperar varias promesas y desestructurar sus resultados</h4>
            <CodeBlock code={'const p1 = Promise.resolve(3);\nconst p2 = 42;\nconst p3 = new Promise((resolve) => setTimeout(resolve, 100, "listo"));\n\nPromise.all([p1, p2, p3]).then((values) => {\n  console.log(values); // [3, 42, "listo"]\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Usar async / await con try / catch para manejar rechazos</h4>
            <CodeBlock code={'async function cargarPanel() {\n  try {\n    const [perfil, ajustes] = await Promise.all([obtenerPerfil(), obtenerAjustes()]);\n    return { perfil, ajustes };\n  } catch (error) {\n    console.error("Falló una carga requerida:", error);\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: asumir que Promise.all() devuelve resultados parciales si una falla</h4>
            <CodeBlock code={'// Si una promesa rechaza, Promise.all() rechaza con ese motivo:\nPromise.all([\n  Promise.resolve("ok"),\n  Promise.reject(new Error("error de red")),\n]).catch((err) => {\n  console.error(err.message); // "error de red"\n});'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No capturar el rechazo cuando una promesa falla</strong>
              Si una promesa del iterable rechaza, <code>Promise.all()</code> rechaza; usá <code>try / catch</code> con <code>await</code> o <code>.catch()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el orden del iterable con el orden de finalización</strong>
              El arreglo resuelto respeta el orden del iterable de entrada, aunque las promesas terminen en distinto orden.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un valor no iterable</strong>
              Si el argumento no es iterable, <code>Promise.all()</code> devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
            </div>
          </div>
        </div>

        <PromiseAllChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Carga inicial de vistas o paneles:</strong> pedir varios recursos o endpoints necesarios para renderizar una pantalla completa.</li>
          <li><Briefcase size={14} /> <strong>Procesamiento por lotes:</strong> esperar a que un conjunto de tareas asíncronas termine antes de consolidar un reporte.</li>
          <li><Briefcase size={14} /> <strong>Operaciones atómicas de inicialización:</strong> exigir que todos los pasos previos se completen o abortar con error si alguno falla.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PromiseAllConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Promise.all()</code> es como <strong>esperar a que tres compañeros terminen su parte de un trabajo grupal antes de entregarlo en orden</strong>: si los tres terminan, recibís las tres partes ordenadas; pero si uno entrega mal o falla, el bloque completo se rechaza.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/all" target="_blank" rel="noreferrer">
              Promise.all()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Método estático <code>Promise.all</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
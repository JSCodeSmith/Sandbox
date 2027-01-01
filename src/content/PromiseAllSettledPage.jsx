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
import "./PromiseAllSettledPage.css";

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
function PromiseAllSettledFlowNode({ data }) {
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

function PromiseAllSettledConceptNode({ data }) {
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

const nodeTypes = { pasFlow: PromiseAllSettledFlowNode, pasConcept: PromiseAllSettledConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INITIAL_TASKS = [
  { id: "t0", label: "p1 (reporte A)", okValue: '"ok-A"', errReason: "'error-A'", shouldReject: false },
  { id: "t1", label: "p2 (reporte B)", okValue: '"ok-B"', errReason: "'error-B'", shouldReject: true },
  { id: "t2", label: "p3 (reporte C)", okValue: '"ok-C"', errReason: "'error-C'", shouldReject: false },
];

function PromiseAllSettledSimulator() {
  const [items, setItems] = useState(INITIAL_TASKS);
  const [status, setStatus] = useState("IDLE"); // IDLE | PENDING | SETTLED
  const [settledList, setSettledList] = useState([]);
  const [logText, setLogText] = useState(
    'Alterná entre RESOLVE y REJECT en cada promesa y presioná "Ejecutar Promise.allSettled([...])". Nunca rechaza aunque haya fallos.'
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

  const runSettled = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("PENDING");
    setSettledList([]);
    setLogText("Esperando a que todas las promesas del iterable se cumplan o rechacen...");

    timerRef.current = setTimeout(() => {
      const descriptors = items.map((it) =>
        it.shouldReject
          ? { status: "rejected", reason: it.errReason }
          : { status: "fulfilled", value: it.okValue }
      );
      setSettledList(descriptors);
      setStatus("SETTLED");
      setLogText(
        `Liquidada (fulfilled): todas finalizaron. Se devuelve un arreglo con ${descriptors.length} objetos de estado en el mismo orden.`
      );
    }, 600);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setItems(INITIAL_TASKS);
    setStatus("IDLE");
    setSettledList([]);
    setLogText("Simulador restablecido.");
  };

  const fulfilledCount = items.filter((i) => !i.shouldReject).length;
  const rejectedCount = items.filter((i) => i.shouldReject).length;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className="fe-pill-btn active"
            onClick={() =>
              setItems([
                { id: "t0", label: "p1 (reporte A)", okValue: '"ok-A"', errReason: "'error-A'", shouldReject: false },
                { id: "t1", label: "p2 (reporte B)", okValue: '"ok-B"', errReason: "'error-B'", shouldReject: true },
                { id: "t2", label: "p3 (reporte C)", okValue: '"ok-C"', errReason: "'error-C'", shouldReject: false },
              ])
            }
          >
            Mixto (2 ok, 1 error)
          </button>
          <button
            className="fe-pill-btn"
            onClick={() => setItems((prev) => prev.map((it) => ({ ...it, shouldReject: false })))}
          >
            Todas resuelven
          </button>
          <button
            className="fe-pill-btn"
            onClick={() => setItems((prev) => prev.map((it) => ({ ...it, shouldReject: true })))}
          >
            Todas rechazan
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Iterable: <code>Promise.allSettled([p1, p2, p3])</code> · clic en cada tarjeta para alternar RESOLVE / REJECT
          </div>

          <div className="pas-tasks-grid">
            {items.map((it, idx) => {
              const cardState =
                status === "PENDING"
                  ? "pending"
                  : status === "SETTLED"
                  ? it.shouldReject
                    ? "rejected"
                    : "fulfilled"
                  : "";

              return (
                <button
                  key={it.id}
                  type="button"
                  className={`pas-task-card ${cardState}`}
                  onClick={() => toggleReject(idx)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="pas-task-top">
                    <span>idx {idx}</span>
                    <span>{it.shouldReject ? "REJECT" : "RESOLVE"}</span>
                  </div>
                  <div className="pas-task-name">{it.label}</div>
                  <div className="pas-task-val">
                    {it.shouldReject ? `↳ reason: ${it.errReason}` : `↳ value: ${it.okValue}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pas-log-box">{logText}</div>

          {settledList.length > 0 && (
            <div style={{ marginTop: 12 }}>
              <CodeBlock
                code={`[\n${settledList
                  .map((d) =>
                    d.status === "fulfilled"
                      ? `  { status: "fulfilled", value: ${d.value} }`
                      : `  { status: "rejected", reason: ${d.reason} }`
                  )
                  .join(",\n")}\n]`}
              />
            </div>
          )}
        </div>

        <div className={`pop-return ${status === "SETTLED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Promise.allSettled(iterable)</div>
          <div className="pop-return-value">
            {status === "SETTLED"
              ? `Promise resuelta (${fulfilledCount} fulfilled · ${rejectedCount} rejected)`
              : "Promise<Array<PromiseSettledResult>>"}
          </div>
          <div className="pop-return-type">
            Siempre resuelve (una vez que todas se cumplen o rechazan) en un <code>Array</code> de objetos con <code>status: &quot;fulfilled&quot;</code> (<code>value</code>) o <code>status: &quot;rejected&quot;</code> (<code>reason</code>).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runSettled} disabled={status === "PENDING"}>
            <Play size={14} /> {status === "PENDING" ? "Liquidando…" : "Ejecutar Promise.allSettled([...])"}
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
            className={`state-value state-badge ${status === "SETTLED" ? "pas-ok" : "pas-wait"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 11 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Resuelve tras liquidar todas.</span>
        </div>
        <div className="state-card">
          <span className="state-label">fulfilled</span>
          <span className="state-value">{fulfilledCount}</span>
          <span className="state-desc">Con propiedad value.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rejected</span>
          <span className="state-value">{rejectedCount}</span>
          <span className="state-desc">Con propiedad reason.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rechaza</span>
          <span className="state-value" style={{ fontSize: 11 }}>Nunca por fallos</span>
          <span className="state-desc">Reporta cada estado.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · reunir iterable de promesas o valores", line: "const tareas = [fetch('/1'), fetch('/2'), 'dato']; // iterable" },
  { tag: "paso 2 · invocar Promise.allSettled(iterable)", line: "const promesa = Promise.allSettled(tareas); // devuelve una Promise" },
  { tag: "paso 3 · esperar a que TODAS se liquiden", line: "// espera tanto las que cumplen como las que rechazan" },
  { tag: "paso 4 · inspeccionar status, value y reason", line: "const resultados = await promesa; // [{ status: 'fulfilled', value }, { status: 'rejected', reason }]" },
];

function PromiseAllSettledExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ps1", "ps2", "ps3", "ps4"];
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
      id: "ps1", type: "pasFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ITERABLE", title: "Recibir iterable", desc: "Promesas y/o valores de entrada", color: "#38bdf8", state: stateOf("ps1") },
    },
    {
      id: "ps2", type: "pasFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INVOCACIÓN", title: "Promise.allSettled(iterable)", desc: "Retorna una Promise única", color: "#fbbf24", state: stateOf("ps2") },
    },
    {
      id: "ps3", type: "pasFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LIQUIDACIÓN TOTAL", title: "Esperar cada resultado", desc: "No aborta si alguna promesa rechaza", color: "#c084fc", state: stateOf("ps3") },
    },
    {
      id: "ps4", type: "pasFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · DESCRIPTORES", title: "Array de { status, value/reason }", desc: "En el mismo orden del iterable", color: "#4ade80", state: stateOf("ps4") },
    },
  ];

  const edges = [
    ["ps1", "ps2", "pasa iterable"],
    ["ps2", "ps3", "aguarda todas"],
    ["ps3", "ps4", "resuelve en array"],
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
          <div className="exec-code-header">🖥️ Lógica de Promise.allSettled()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo liquida todas las promesas."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · resuelve en un Array de objetos con status y value/reason"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE LIQUIDACIÓN DE PROMESAS
   ══════════════════════════════════════════════ */
function PromiseAllSettledDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Liquidando…" : "Simular Promise.allSettled([ok, err])"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ENTRADA</span>
            <span className="mut-side-title">[ok, err]</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>[Promise(1), Promise(err)]</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">allSettled()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📋 LIQUIDADO" : "⏳ PROMISE"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? '[{ status: "fulfilled" }, { status: "rejected" }]' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular Promise.allSettled([ok, err]) para ver cómo describe cada promesa."}
        {phase === "running" && "⚙️ Esperando que todas las promesas se cumplan o rechacen…"}
        {phase === "done" && "✅ Resuelto: devuelve un arreglo con el status ('fulfilled' o 'rejected') y value o reason de cada una."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const p1 = Promise.resolve(33);\nconst p2 = Promise.reject(new Error('falló'));\nconst res = await Promise.allSettled([p1, p2]);",
    question: "⚠️ Caso trampa: cuando una promesa es rechazada dentro de `Promise.allSettled([p1, p2])`, ¿qué ocurre?",
    hint: "Promise.allSettled() espera a que todas se cumplan o rechacen y resuelve en un arreglo de objetos descriptivos; no rechaza por fallos de las promesas de entrada.",
    options: [
      { text: 'Resuelve en un arreglo con { status: "fulfilled", value: 33 } y { status: "rejected", reason: Error("falló") }', correct: true, feedback: "✅ Promise.allSettled() espera a que todas finalicen y devuelve un objeto con status ('fulfilled' o 'rejected') y value o reason para cada una." },
      { text: "Rechaza inmediatamente al ver el error de p2, igual que Promise.all()", correct: false, feedback: "❌ Ese es el comportamiento de Promise.all(); Promise.allSettled() espera a todas y reporta cada resultado." },
      { text: "Devuelve solo el arreglo de valores exitosos [33]", correct: false, feedback: "❌ Incluye un objeto por cada promesa del iterable, tanto cumplidas como rechazadas." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Resuelve en un arreglo de objetos de resultado." },
    ],
    explanation: "`Promise.allSettled()` resuelve en un `Array` de objetos que describen el resultado de cada promesa (`fulfilled` con `value` o `rejected` con `reason`).",
  },
  {
    code: "// Promesa cumplida con valor 'listo':\n// ¿qué propiedades tiene su objeto resultado en Promise.allSettled()?",
    question: "¿Qué propiedades tiene un objeto resultado con `status: 'fulfilled'`?",
    hint: "Tiene `status` ('fulfilled') y `value` (el valor cumplido).",
    options: [
      { text: '{ status: "fulfilled", value: <valor cumplido> }', correct: true, feedback: "✅ Las promesas cumplidas producen un objeto con status: 'fulfilled' y su value." },
      { text: '{ status: "fulfilled", reason: <valor cumplido> }', correct: false, feedback: "❌ reason se usa en las promesas rechazadas; en las cumplidas se usa value." },
      { text: '{ ok: true, data: <valor cumplido> }', correct: false, feedback: "❌ Las propiedades estandarizadas son status y value." },
      { text: "Solo el valor sin objeto envolvente", correct: false, feedback: "❌ Cada entrada es un objeto con status y value/reason." },
    ],
    explanation: "Si se cumple, el objeto tiene `status: \"fulfilled\"` y `value`.",
  },
  {
    code: "// Promesa rechazada con motivo 'sin red':\n// ¿qué propiedades tiene su objeto resultado en Promise.allSettled()?",
    question: "¿Qué propiedades tiene un objeto resultado con `status: 'rejected'`?",
    hint: "Tiene `status` ('rejected') y `reason` (el motivo del rechazo).",
    options: [
      { text: '{ status: "rejected", reason: <motivo del rechazo> }', correct: true, feedback: "✅ Las promesas rechazadas producen un objeto con status: 'rejected' y su reason." },
      { text: '{ status: "rejected", value: <motivo> }', correct: false, feedback: "❌ En las rechazadas la propiedad es reason, no value." },
      { text: '{ error: <motivo> }', correct: false, feedback: "❌ Tiene status: 'rejected' y reason." },
      { text: "No aparece en el arreglo resultante", correct: false, feedback: "❌ Sí aparece en el arreglo resultante en la posición correspondiente." },
    ],
    explanation: "Si se rechaza, el objeto tiene `status: \"rejected\"` y `reason`.",
  },
  {
    code: "const res = await Promise.allSettled([]);\nconsole.log(res);",
    question: "¿Qué devuelve `await Promise.allSettled([])` con un iterable vacío?",
    hint: "Si el iterable está vacío, resuelve en un arreglo vacío [].",
    options: [
      { text: "[] (una promesa resuelta con un arreglo vacío)", correct: true, feedback: "✅ Con un iterable vacío, Promise.allSettled([]) devuelve una promesa resuelta con []." },
      { text: "Rechaza con TypeError", correct: false, feedback: "❌ Un iterable vacío es válido y resuelve en []." },
      { text: "null", correct: false, feedback: "❌ Resuelve en []." },
      { text: "undefined", correct: false, feedback: "❌ Resuelve en []." },
    ],
    explanation: "`Promise.allSettled([])` resuelve en un arreglo vacío `[]`.",
  },
  {
    code: "const pSlow = new Promise((r) => setTimeout(() => r('segundo-en-acabar'), 300));\nconst pFast = new Promise((r) => setTimeout(() => r('primero-en-acabar'), 20));\nconst out = await Promise.allSettled([pSlow, pFast]);",
    question: "¿En qué orden aparecen los objetos en `out`?",
    hint: "En el mismo orden de los elementos del iterable de entrada.",
    options: [
      { text: "En el mismo orden de las promesas del iterable ([pSlow, pFast])", correct: true, feedback: "✅ El arreglo resultante respeta el orden del iterable, no el orden de finalización." },
      { text: "En el orden en que terminan ([pFast, pSlow])", correct: false, feedback: "❌ Mantiene el orden del iterable de entrada." },
      { text: "Primero todas las rejected y luego todas las fulfilled", correct: false, feedback: "❌ No reordena por estado; conserva el orden original." },
      { text: "En orden aleatorio", correct: false, feedback: "❌ El orden es determinista y coincide con el iterable." },
    ],
    explanation: "Los objetos en el arreglo devuelto corresponden exactamente al orden de los elementos del iterable.",
  },
  {
    code: "const out = await Promise.allSettled([Promise.resolve('a'), 100]);",
    question: "¿Qué ocurre con los valores del iterable que no son promesas, como `100`?",
    hint: "Se tratan como promesas ya cumplidas con ese valor.",
    options: [
      { text: 'Se incluyen como { status: "fulfilled", value: 100 }', correct: true, feedback: "✅ Los valores no-promesa se tratan como resueltos y aparecen con status: 'fulfilled' y su value." },
      { text: 'Aparecen como { status: "rejected", reason: 100 }', correct: false, feedback: "❌ Un valor normal se considera cumplido con ese valor." },
      { text: "Se omiten del arreglo", correct: false, feedback: "❌ Se incluyen en su posición correspondiente." },
      { text: "Lanzan excepción", correct: false, feedback: "❌ Se admiten valores no-promesa en el iterable." },
    ],
    explanation: "Los valores que no son promesas se tratan como cumplidos (`fulfilled`) con ese valor (`value`).",
  },
  {
    code: "// ¿Cuándo preferir Promise.allSettled() frente a Promise.all()?",
    question: "¿Cuál es el principal motivo para elegir `Promise.allSettled()` en lugar de `Promise.all()`?",
    hint: "Cuando necesitás saber el resultado de cada promesa aunque algunas fallen, sin que un fallo aborte todo.",
    options: [
      { text: "Cuando necesitás que todas las promesas terminen y conocer el estado (fulfilled o rejected) de cada una aunque algunas fallen", correct: true, feedback: "✅ Promise.allSettled() es ideal cuando querés inspeccionar todos los resultados individuales sin perder los demás por un fallo." },
      { text: "Cuando querés abortar en el primer error", correct: false, feedback: "❌ Eso corresponde a Promise.all()." },
      { text: "Porque Promise.allSettled() es síncrono", correct: false, feedback: "❌ Promise.allSettled() devuelve una Promise." },
      { text: "Porque solo acepta un único elemento", correct: false, feedback: "❌ Acepta un iterable de promesas/valores." },
    ],
    explanation: "`Promise.allSettled()` espera a que todas se liquiden y devuelve el detalle de cada una aunque existan rechazos.",
  },
  {
    code: "const p = Promise.allSettled([Promise.resolve(1)]);\nconsole.log(p instanceof Promise);",
    question: "¿Qué devuelve directamente la llamada a `Promise.allSettled(iterable)`?",
    hint: "Una instancia de Promise.",
    options: [
      { text: "true (una Promise que resuelve en un Array)", correct: true, feedback: "✅ Promise.allSettled() devuelve una Promise." },
      { text: "false (devuelve un Array directamente sin Promise)", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "Un objeto Set", correct: false, feedback: "❌ Resuelve en un Array." },
    ],
    explanation: "`Promise.allSettled()` devuelve una `Promise` que resuelve con un `Array`.",
  },
  {
    code: "const results = await Promise.allSettled([Promise.resolve('ok'), Promise.reject('err')]);\nconst exitosos = results.filter((r) => r.status === 'fulfilled');",
    question: "¿Para qué suele filtrarse `r.status === 'fulfilled'` sobre el resultado de `Promise.allSettled()`?",
    hint: "Para separar los resultados exitosos de los fallidos y trabajar con cada grupo según su estado.",
    options: [
      { text: "Para separar las operaciones exitosas (con r.value) de las fallidas (con r.reason)", correct: true, feedback: "✅ Filtrar por r.status permite procesar por separado los éxitos y los errores." },
      { text: "Porque r.status no existe en los objetos devueltos", correct: false, feedback: "❌ Cada objeto devuelto tiene la propiedad status ('fulfilled' o 'rejected')." },
      { text: "Para convertir un rechazo en éxito automático", correct: false, feedback: "❌ Solo filtra elementos según su estado reportado." },
      { text: "Para eliminar el arreglo results", correct: false, feedback: "❌ results es un arreglo de objetos descriptor." },
    ],
    explanation: "Comprobar `r.status` permite manejar de forma diferenciada los elementos `fulfilled` (`r.value`) y `rejected` (`r.reason`).",
  },
  {
    code: "// ¿Qué pasa si el argumento pasado a Promise.allSettled() no es iterable?",
    question: "⚠️ Caso trampa: ¿qué devuelve `Promise.allSettled()` si se le pasa un valor que no es iterable?",
    hint: "Si el argumento no es iterable, devuelve una promesa rechazada con TypeError.",
    options: [
      { text: "Una Promise rechazada con TypeError", correct: true, feedback: "✅ Si el argumento no es iterable, devuelve una Promise rechazada con TypeError." },
      { text: "Una Promise resuelta con []", correct: false, feedback: "❌ Solo un iterable vacío resuelve en []; un no-iterable rechaza con TypeError." },
      { text: "Una Promise resuelta con el valor original", correct: false, feedback: "❌ Rechaza con TypeError." },
      { text: "Nada, falla en tiempo de compilación", correct: false, feedback: "❌ Es una evaluación en tiempo de ejecución que devuelve una Promise rechazada." },
    ],
    explanation: "Si el argumento no es iterable, `Promise.allSettled()` devuelve una `Promise` rechazada con `TypeError`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Promise.allSettled(): estados fulfilled/rejected, value/reason, orden y diferencia con Promise.all()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá las propiedades de los objetos resultado que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá mezclas de éxito y error en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Promise.allSettled() espera a todas y devuelve { status, value/reason } para cada una." };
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

function PromiseAllSettledChallenge() {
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
  allSettled: {
    emoji: "📋",
    title: "Promise.allSettled()",
    desc: "espera a que todas las promesas se cumplan o rechacen y devuelve sus estados",
    color: "#38bdf8",
    code: "const res = await Promise.allSettled([p1, p2]);",
    role: "Centro de esta página: devuelve una Promise que resuelve en un Array de objetos describiendo el resultado de cada promesa.",
    extremo: "TODOS LOS RESULTADOS",
    accion: "LIQUIDA TODAS",
    retorno: "Promise<Array<Result>>",
    muta: "NO",
    costo: "O(n) entradas",
  },
  fulfilledObj: {
    emoji: "✅",
    title: "{ status: 'fulfilled', value }",
    desc: "formato de cada entrada del arreglo cuando la promesa se cumple",
    color: "#4ade80",
    code: '{ status: "fulfilled", value: "dato" }',
    role: "Indica que la promesa correspondiente se cumplió y expone su valor resuelto en value.",
    extremo: "ENTRADA CUMPLIDA",
    accion: "EXPONE VALUE",
    retorno: "Objeto resultado",
    muta: "NO",
    costo: "O(1)",
  },
  rejectedObj: {
    emoji: "❌",
    title: "{ status: 'rejected', reason }",
    desc: "formato de cada entrada del arreglo cuando la promesa es rechazada",
    color: "#f87171",
    code: '{ status: "rejected", reason: error }',
    role: "Indica que la promesa correspondiente fue rechazada y expone el motivo del rechazo en reason.",
    extremo: "ENTRADA RECHAZADA",
    accion: "EXPONE REASON",
    retorno: "Objeto resultado",
    muta: "NO",
    costo: "O(1)",
  },
  promiseAll: {
    emoji: "📦",
    title: "Promise.all()",
    desc: "rechaza si alguna promesa falla; resuelve con valores directos si todas cumplen",
    color: "#fbbf24",
    code: "const vals = await Promise.all([p1, p2]);",
    role: "Contraste principal: mientras Promise.all() rechaza ante el primer fallo, Promise.allSettled() espera y reporta cada promesa.",
    extremo: "TODO O NADA",
    accion: "ABORTA ANTE FALLO",
    retorno: "Promise<Array>",
    muta: "NO",
    costo: "O(n) entradas",
  },
};

function PromiseAllSettledConceptMap() {
  const [selected, setSelected] = useState("allSettled");

  const positions = {
    allSettled: { x: 330, y: 170 },
    fulfilledObj: { x: 40, y: 20 },
    rejectedObj: { x: 620, y: 20 },
    promiseAll: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "pasConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-fo", target: "fulfilledObj", sh: "l", th: "b", label: "si cumple → value", color: "#4ade80", animated: true },
    { id: "e-ro", target: "rejectedObj", sh: "r", th: "b", label: "si rechaza → reason", color: "#f87171" },
    { id: "e-pa", target: "promiseAll", sh: "b", th: "t", label: "contrasta con Promise.all()", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "allSettled",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "allSettled" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:promise-allsettled") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:promise-allsettled", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Promise.allSettled() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function PromiseAllSettledPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📋</div>
        <div>
          <span className="push-hero-badge">📄 Promise</span>
          <h1 className="push-hero-title">Promise.allSettled()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Promise.allSettled(iterable)</code> toma un iterable de promesas y devuelve una única <code>Promise</code> que se cumple después de que todas las promesas de entrada se hayan cumplido o rechazado, devolviendo un arreglo de objetos que describen el resultado de cada promesa.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de composición de promesas pensado para cuando necesitás esperar a que finalice un conjunto completo de operaciones asíncronas e inspeccionar cuáles tuvieron éxito (<code>status: &quot;fulfilled&quot;</code> con <code>value</code>) y cuáles fallaron (<code>status: &quot;rejected&quot;</code> con <code>reason</code>).
        </p>
        <CodeBlock code={'const resultados = await Promise.allSettled([\n  Promise.resolve(33),\n  new Promise((resolve) => setTimeout(() => resolve(66), 0)),\n  99,\n  Promise.reject(new Error("falló")),\n]);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Esperar que todas las promesas de un iterable terminen sin que el fallo de una impida obtener el estado de las demás</li>
          <li>Inspeccionar individualmente cada resultado mediante <code>status</code>, <code>value</code> y <code>reason</code></li>
          <li>Procesar éxitos parciales y registrar o reintentar solo las tareas rechazadas</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un <code>iterable</code> de promesas (o valores que se tratan como ya resueltos). Devuelve una <code>Promise</code> que se resuelve —una vez que cada promesa original se ha cumplido o rechazado— en un <code>Array</code> de objetos con el mismo orden de entrada. Cada objeto contiene <code>status</code> (<code>&quot;fulfilled&quot;</code> o <code>&quot;rejected&quot;</code>), acompañado de <code>value</code> si se cumplió o <code>reason</code> si se rechazó. Si el iterable está vacío, resuelve en <code>[]</code>; si el argumento no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>iterable</code></p>
            <p className="param-note">
              Un objeto iterable (como un <code>Array</code>) de promesas o valores. Si no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;Array&gt;</code></p>
            <p className="param-note">
              Una <code>Promise</code> que resuelve en un arreglo de objetos con <code>status</code> (<code>&quot;fulfilled&quot;</code> / <code>&quot;rejected&quot;</code>) y <code>value</code> o <code>reason</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Alterná promesas entre <code>RESOLVE</code> y <code>REJECT</code> y ejecutá <code>Promise.allSettled()</code> para ver el arreglo de objetos descriptivos.
        </p>
        <PromiseAllSettledSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <PromiseAllSettledExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de liquidación de promesas</h3>
        <PromiseAllSettledDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Leer status, value y reason de cada promesa</h4>
            <CodeBlock code={'Promise.allSettled([\n  Promise.resolve(33),\n  Promise.reject(new Error("error de red")),\n]).then((results) => {\n  for (const r of results) {\n    if (r.status === "fulfilled") {\n      console.log("Éxito:", r.value);\n    } else {\n      console.log("Fallo:", r.reason);\n    }\n  }\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Separar resultados exitosos y fallidos en una función async</h4>
            <CodeBlock code={'async function ejecutarLote(promesas) {\n  const settled = await Promise.allSettled(promesas);\n  const exitos = settled.filter((s) => s.status === "fulfilled").map((s) => s.value);\n  const fallos = settled.filter((s) => s.status === "rejected").map((s) => s.reason);\n  return { exitos, fallos };\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: acceder a r.value cuando r.status es "rejected"</h4>
            <CodeBlock code={'// Un objeto rechazado tiene `reason`, no `value`:\n// { status: "rejected", reason: Error("...") }\n// Verificá siempre `r.status === "fulfilled"` antes de leer `r.value`.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que Promise.allSettled() rechace cuando una promesa falla</strong>
              A diferencia de <code>Promise.all()</code>, <code>Promise.allSettled()</code> espera a que todas finalicen y resuelve con el estado de cada una.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir value con reason en los objetos resultado</strong>
              Las cumplidas tienen <code>value</code>; las rechazadas tienen <code>reason</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un valor no iterable</strong>
              Si el argumento no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
            </div>
          </div>
        </div>

        <PromiseAllSettledChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Widgets o paneles independientes:</strong> cargar varios bloques de información donde si un widget falla el resto igual debe mostrarse.</li>
          <li><Briefcase size={14} /> <strong>Envíos o sincronizaciones múltiples:</strong> ejecutar varias peticiones y reportar cuáles se completaron y cuáles fallaron.</li>
          <li><Briefcase size={14} /> <strong>Auditoría de tareas asíncronas:</strong> recolectar métricas de éxito y motivo de rechazo por cada operación.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PromiseAllSettledConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Promise.allSettled()</code> es como <strong>pasar lista al final de una ronda de tareas</strong>: esperás a que todos respondan y anotás en un informe quién cumplió (y qué entregó) y quién falló (y por qué), sin cancelar el informe entero por una falla.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/allSettled" target="_blank" rel="noreferrer">
              Promise.allSettled()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Método estático <code>Promise.allSettled</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
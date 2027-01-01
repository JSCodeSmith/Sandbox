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
import "./PromiseAnyPage.css";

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
function PromiseAnyFlowNode({ data }) {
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

function PromiseAnyConceptNode({ data }) {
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

const nodeTypes = { panyFlow: PromiseAnyFlowNode, panyConcept: PromiseAnyConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INITIAL_CANDIDATES = [
  { id: "c0", label: "mirror-1", okValue: '"respuesta-mirror-1"', errReason: "Error('timeout-1')", shouldReject: true },
  { id: "c1", label: "mirror-2", okValue: '"respuesta-mirror-2"', errReason: "Error('timeout-2')", shouldReject: false },
  { id: "c2", label: "mirror-3", okValue: '"respuesta-mirror-3"', errReason: "Error('timeout-3')", shouldReject: false },
];

function PromiseAnySimulator() {
  const [items, setItems] = useState(INITIAL_CANDIDATES);
  const [status, setStatus] = useState("IDLE"); // IDLE | PENDING | FULFILLED | AGGREGATE_ERROR
  const [winnerId, setWinnerId] = useState(null);
  const [resultText, setResultText] = useState("—");
  const [logText, setLogText] = useState(
    'Alterná entre RESOLVE y REJECT y presioná "Ejecutar Promise.any([...])". Basta con que una se cumpla.'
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

  const runPromiseAny = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("PENDING");
    setWinnerId(null);
    setResultText("Promise <pending>");
    setLogText("Esperando la primera promesa que se cumpla (fulfilled)...");

    timerRef.current = setTimeout(() => {
      const firstFulfilled = items.find((it) => !it.shouldReject);
      if (firstFulfilled) {
        setStatus("FULFILLED");
        setWinnerId(firstFulfilled.id);
        setResultText(firstFulfilled.okValue);
        setLogText(
          `Cumplida (fulfilled) con ${firstFulfilled.label}: devolvió el primer valor cumplido (${firstFulfilled.okValue}) sin esperar al resto.`
        );
        return;
      }

      setStatus("AGGREGATE_ERROR");
      setWinnerId(null);
      setResultText("AggregateError: All promises were rejected");
      setLogText(
        "Todas las promesas del iterable fueron rechazadas: Promise.any() rechaza con un AggregateError que agrupa los motivos de rechazo."
      );
    }, 600);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setItems(INITIAL_CANDIDATES);
    setStatus("IDLE");
    setWinnerId(null);
    setResultText("—");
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
                { id: "c0", label: "mirror-1", okValue: '"respuesta-mirror-1"', errReason: "Error('timeout-1')", shouldReject: true },
                { id: "c1", label: "mirror-2", okValue: '"respuesta-mirror-2"', errReason: "Error('timeout-2')", shouldReject: false },
                { id: "c2", label: "mirror-3", okValue: '"respuesta-mirror-3"', errReason: "Error('timeout-3')", shouldReject: false },
              ])
            }
          >
            1 falla, 2 cumplen
          </button>
          <button
            className="fe-pill-btn"
            onClick={() => setItems((prev) => prev.map((it) => ({ ...it, shouldReject: true })))}
          >
            Todas rechazan (AggregateError)
          </button>
          <button
            className="fe-pill-btn"
            onClick={() => setItems((prev) => prev.map((it) => ({ ...it, shouldReject: false })))}
          >
            Todas cumplen
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Iterable: <code>Promise.any([p1, p2, p3])</code> · clic en cada tarjeta para alternar RESOLVE / REJECT
          </div>

          <div className="pany-tasks-grid">
            {items.map((it, idx) => {
              const cardState =
                status === "PENDING"
                  ? "pending"
                  : status === "FULFILLED" && winnerId === it.id
                  ? "winner"
                  : status === "AGGREGATE_ERROR" || it.shouldReject
                  ? "rejected"
                  : "";

              return (
                <button
                  key={it.id}
                  type="button"
                  className={`pany-task-card ${cardState}`}
                  onClick={() => toggleReject(idx)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="pany-task-top">
                    <span>idx {idx}</span>
                    <span>{winnerId === it.id ? "PRIMERA OK" : it.shouldReject ? "REJECT" : "RESOLVE"}</span>
                  </div>
                  <div className="pany-task-name">{it.label}</div>
                  <div className="pany-task-val">
                    {it.shouldReject ? `↳ ${it.errReason}` : `↳ ${it.okValue}`}
                  </div>
                </button>
              );
            })}
          </div>

          <div className="pany-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "FULFILLED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de Promise.any(iterable)</div>
          <div className="pop-return-value">{resultText}</div>
          <div className="pop-return-type">
            Resuelve en cuanto una promesa se cumple con su valor; si todas son rechazadas, rechaza con un <code>AggregateError</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runPromiseAny} disabled={status === "PENDING"}>
            <Play size={14} /> {status === "PENDING" ? "Evaluando…" : "Ejecutar Promise.any([...])"}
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
              status === "FULFILLED" ? "pany-ok" : status === "AGGREGATE_ERROR" ? "pany-err" : "pany-wait"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Estado de la promesa.</span>
        </div>
        <div className="state-card">
          <span className="state-label">cumplidas</span>
          <span className="state-value">{fulfilledCount}</span>
          <span className="state-desc">Basta 1 para resolver.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rechazadas</span>
          <span className="state-value">{rejectedCount}</span>
          <span className="state-desc">Si todas fallan → AggregateError.</span>
        </div>
        <div className="state-card">
          <span className="state-label">salida</span>
          <span className="state-value" style={{ fontSize: 10 }}>Primer valor</span>
          <span className="state-desc">No devuelve arreglo.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · pasar iterable de promesas o valores", line: "const fuentes = [fetch('/m1'), fetch('/m2')]; // iterable" },
  { tag: "paso 2 · invocar Promise.any(iterable)", line: "const promesa = Promise.any(fuentes); // devuelve una Promise" },
  { tag: "paso 3 · resolver con la primera cumplida", line: "// si una promesa se cumple, resuelve con ese único valor" },
  { tag: "paso 4 · o rechazar con AggregateError si todas fallan", line: "// solo si TODAS son rechazadas, rechaza con un AggregateError" },
];

function PromiseAnyExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ny1", "ny2", "ny3", "ny4"];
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
      id: "ny1", type: "panyFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ITERABLE", title: "Recibir iterable", desc: "Promesas y/o valores de entrada", color: "#38bdf8", state: stateOf("ny1") },
    },
    {
      id: "ny2", type: "panyFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INVOCACIÓN", title: "Promise.any(iterable)", desc: "Retorna una Promise única", color: "#fbbf24", state: stateOf("ny2") },
    },
    {
      id: "ny3", type: "panyFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · PRIMER ÉXITO", title: "Resuelve con primer valor cumplido", desc: "Tolera rechazos parciales mientras haya un éxito", color: "#4ade80", state: stateOf("ny3") },
    },
    {
      id: "ny4", type: "panyFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · FALLO TOTAL", title: "AggregateError si todas rechazan", desc: "Agrupa los motivos de rechazo si ninguna cumple", color: "#f87171", state: stateOf("ny4") },
    },
  ];

  const edges = [
    ["ny1", "ny2", "pasa iterable"],
    ["ny2", "ny3", "si alguna cumple"],
    ["ny3", "ny4", "si todas fallan"],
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
          <div className="exec-code-header">🖥️ Lógica de Promise.any()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo actúa Promise.any()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · resuelve con el primer valor cumplido o rechaza con AggregateError si todas fallan"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE CARRERA HACIA EL PRIMER ÉXITO
   ══════════════════════════════════════════════ */
function PromiseAnyDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : 'Simular Promise.any([err, "rápido"])'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 ENTRADA</span>
            <span className="mut-side-title">[rechazada, cumplida]</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>[Promise(err), Promise(&quot;ok&quot;)]</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">any()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "⚡ PRIMER ÉXITO" : "⏳ PROMISE"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? '"ok"' : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Simular Promise.any([err, "rápido"]) para ver cómo resuelve con el primer éxito.'}
        {phase === "running" && "⚙️ Buscando la primera promesa que se cumpla…"}
        {phase === "done" && '✅ Resuelto: devuelve el valor de la primera promesa cumplida ("ok"), ignorando rechazos individuales a menos que todas fallen.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const p1 = Promise.reject(new Error('fallo 1'));\nconst p2 = Promise.resolve('éxito 2');\nconst p3 = Promise.resolve('éxito 3');\nconst res = await Promise.any([p1, p2, p3]);",
    question: "⚠️ Caso trampa: aunque `p1` rechace, ¿qué resuelve `Promise.any([p1, p2, p3])`?",
    hint: "Promise.any() resuelve en cuanto la primera promesa del iterable se cumple.",
    options: [
      { text: '"éxito 2" (el valor de la primera promesa que se cumple)', correct: true, feedback: "✅ Promise.any() se cumple con el valor de la primera promesa del iterable que se cumple." },
      { text: "Rechaza inmediatamente con 'fallo 1', como Promise.all()", correct: false, feedback: "❌ Promise.all() rechaza al primer fallo; Promise.any() espera a que al menos una se cumpla." },
      { text: 'Devuelve el arreglo ["éxito 2", "éxito 3"]', correct: false, feedback: "❌ Resuelve con el valor de la primera promesa cumplida, no con un arreglo de éxitos." },
      { text: "Rechaza con AggregateError", correct: false, feedback: "❌ Solo rechaza con AggregateError si todas las promesas son rechazadas." },
    ],
    explanation: "`Promise.any()` resuelve con el valor de la primera promesa que se cumple, aunque otras hayan sido rechazadas.",
  },
  {
    code: "const p1 = Promise.reject(new Error('err 1'));\nconst p2 = Promise.reject(new Error('err 2'));\nawait Promise.any([p1, p2]);",
    question: "⚠️ Caso trampa: ¿qué ocurre si TODAS las promesas del iterable son rechazadas en `Promise.any()`?",
    hint: "Rechaza con un AggregateError.",
    options: [
      { text: "La Promise devuelta es rechazada con un AggregateError que agrupa los motivos de rechazo", correct: true, feedback: "✅ Cuando todas las promesas del iterable son rechazadas, Promise.any() rechaza con un AggregateError." },
      { text: "Resuelve en un arreglo vacío []", correct: false, feedback: "❌ Cuando todas son rechazadas, rechaza con un AggregateError." },
      { text: "Resuelve en undefined", correct: false, feedback: "❌ Rechaza con AggregateError." },
      { text: "Devuelve solo el primer error sin AggregateError", correct: false, feedback: "❌ Rechaza con un objeto AggregateError." },
    ],
    explanation: "Si todas las promesas del iterable son rechazadas, `Promise.any()` rechaza con un `AggregateError`.",
  },
  {
    code: "// ¿Qué ocurre si se pasa un iterable vacío a Promise.any([])?",
    question: "⚠️ Caso trampa: ¿qué devuelve `Promise.any([])` cuando recibe un iterable vacío?",
    hint: "Un iterable vacío no tiene promesas cumplidas; devuelve una Promise rechazada con un AggregateError.",
    options: [
      { text: "Devuelve una Promise rechazada con un AggregateError", correct: true, feedback: "✅ Con un iterable vacío, Promise.any([]) devuelve una Promise rechazada con un AggregateError." },
      { text: "Devuelve una Promise resuelta con []", correct: false, feedback: "❌ A diferencia de Promise.all([]), Promise.any([]) rechaza con AggregateError." },
      { text: "Devuelve una Promise resuelta con undefined", correct: false, feedback: "❌ Rechaza con AggregateError." },
      { text: "No devuelve una Promise", correct: false, feedback: "❌ Siempre devuelve una Promise." },
    ],
    explanation: "`Promise.any([])` devuelve una `Promise` rechazada con un `AggregateError`.",
  },
  {
    code: "const slowOk = new Promise((r) => setTimeout(() => r('lento-ok'), 200));\nconst fastOk = new Promise((r) => setTimeout(() => r('rapido-ok'), 20));\nconst winner = await Promise.any([slowOk, fastOk]);",
    question: "Aunque `slowOk` esté primero en el iterable, si `fastOk` se cumple primero en el tiempo, ¿qué devuelve `Promise.any([slowOk, fastOk])`?",
    hint: "Resuelve tan pronto como una promesa se cumple, con ese valor.",
    options: [
      { text: '"rapido-ok"', correct: true, feedback: "✅ Promise.any() resuelve con el valor de la primera promesa en cumplirse." },
      { text: '"lento-ok"', correct: false, feedback: "❌ Espera o resuelve con la primera que se cumpla, no necesariamente la primera del arreglo si tarda más." },
      { text: '["lento-ok", "rapido-ok"]', correct: false, feedback: "❌ Resuelve con un único valor, no con un arreglo." },
      { text: "AggregateError", correct: false, feedback: "❌ Ambas promesas se cumplen." },
    ],
    explanation: "`Promise.any()` se cumple en cuanto una promesa se cumple, entregando ese valor.",
  },
  {
    code: "const res = await Promise.any([Promise.reject('no'), 42, Promise.resolve(99)]);",
    question: "¿Qué ocurre si el iterable incluye un valor que no es una promesa (como `42`)?",
    hint: "Los valores no-promesa se tratan como ya cumplidos.",
    options: [
      { text: "Resuelve en 42 (si es el primero en considerarse cumplido)", correct: true, feedback: "✅ Los valores no-promesa se tratan como promesas ya cumplidas con ese valor." },
      { text: "Lanza TypeError por incluir un número", correct: false, feedback: "❌ El iterable puede contener promesas o valores comunes." },
      { text: "Ignora los valores que no son promesas", correct: false, feedback: "❌ Se tratan como cumplidos con su valor." },
      { text: "Devuelve [42, 99]", correct: false, feedback: "❌ Resuelve con el primer valor cumplido, no con un arreglo." },
    ],
    explanation: "Los valores no-promesa dentro del iterable se tratan como promesas cumplidas con ese valor.",
  },
  {
    code: "// ¿Qué devuelve Promise.any(noIterable) si el argumento no es iterable?",
    question: "¿Qué ocurre si se pasa un argumento que no es iterable a `Promise.any()`?",
    hint: "Si el argumento no es iterable, devuelve una promesa rechazada con TypeError.",
    options: [
      { text: "Devuelve una Promise rechazada con TypeError", correct: true, feedback: "✅ Si el argumento no es iterable, Promise.any() devuelve una Promise rechazada con TypeError." },
      { text: "Devuelve una Promise resuelta con el valor", correct: false, feedback: "❌ Rechaza con TypeError." },
      { text: "Devuelve null", correct: false, feedback: "❌ Devuelve una Promise rechazada." },
      { text: "Devuelve []", correct: false, feedback: "❌ Rechaza con TypeError." },
    ],
    explanation: "Si el argumento no es iterable, `Promise.any()` devuelve una `Promise` rechazada con `TypeError`.",
  },
  {
    code: "// Diferencia clave entre Promise.any() y Promise.race():",
    question: "⚠️ Caso trampa: ¿en qué se diferencia `Promise.any()` de `Promise.race()` cuando la primera promesa en terminar es rechazada?",
    hint: "Promise.race() se liquida con la primera promesa que termine (cumplida o rechazada); Promise.any() espera a que alguna se cumpla o a que todas rechacen.",
    options: [
      { text: "Promise.any() ignora rechazos mientras haya posibilidad de éxito y solo rechaza con AggregateError si todas son rechazadas; Promise.race() adopta el primer settlement (cumplido o rechazado)", correct: true, feedback: "✅ Esa es la diferencia clave: Promise.any() busca el primer cumplimiento, mientras Promise.race() toma el primer estado final (cumplido o rechazado)." },
      { text: "Son exactamente iguales en todos los casos", correct: false, feedback: "❌ Tienen comportamientos distintos ante rechazos." },
      { text: "Promise.race() devuelve siempre un AggregateError", correct: false, feedback: "❌ Promise.race() rechaza con el motivo de la primera promesa rechazada si es la primera en asentarse." },
      { text: "Promise.any() devuelve siempre un arreglo", correct: false, feedback: "❌ Promise.any() resuelve con el valor de la primera promesa cumplida." },
    ],
    explanation: "`Promise.any()` resuelve con el primer cumplimiento (o rechaza con `AggregateError` si todas rechazan), mientras `Promise.race()` adopta el primer asentamiento de cualquier tipo.",
  },
  {
    code: "const p = Promise.any([Promise.resolve('ok')]);\nconsole.log(p instanceof Promise);",
    question: "¿Qué tipo de objeto devuelve directamente `Promise.any(iterable)`?",
    hint: "Una instancia de Promise.",
    options: [
      { text: "true (siempre devuelve una Promise)", correct: true, feedback: "✅ Promise.any() devuelve una Promise." },
      { text: "false (devuelve el valor directo de forma síncrona)", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "AggregateError", correct: false, feedback: "❌ Devuelve una Promise." },
    ],
    explanation: "`Promise.any()` devuelve una `Promise`.",
  },
  {
    code: "try {\n  const dato = await Promise.any([reqA, reqB]);\n  console.log(dato);\n} catch (err) {\n  console.log(err instanceof AggregateError);\n}",
    question: "¿Qué verifica `err instanceof AggregateError` en el bloque `catch` de `Promise.any()`?",
    hint: "Que todas las promesas del iterable fueron rechazadas.",
    options: [
      { text: "Que todas las promesas fueron rechazadas y err es un AggregateError", correct: true, feedback: "✅ Cuando todas las promesas rechazan, el error capturado es un AggregateError." },
      { text: "Que al menos una promesa se cumplió", correct: false, feedback: "❌ Si alguna se cumple, Promise.any() resuelve y no entra al catch." },
      { text: "Que el iterable tenía un solo elemento", correct: false, feedback: "❌ No verifica la longitud del iterable." },
      { text: "Que la red está desconectada siempre", correct: false, feedback: "❌ Verifica el tipo de error cuando todas las promesas del iterable son rechazadas." },
    ],
    explanation: "Si todas las promesas del iterable son rechazadas, la promesa devuelta se rechaza con un `AggregateError`.",
  },
  {
    code: "const set = new Set([Promise.resolve('uno'), Promise.resolve('dos')]);\nconst primero = await Promise.any(set);",
    question: "¿Acepta `Promise.any()` cualquier iterable, como un `Set`?",
    hint: "Sí, toma un iterable como argumento.",
    options: [
      { text: "Sí, acepta cualquier iterable", correct: true, feedback: "✅ Promise.any() acepta cualquier iterable (Array, Set, etc.)." },
      { text: "No, solo acepta Array", correct: false, feedback: "❌ Acepta cualquier iterable." },
      { text: "Rechaza con TypeError por usar Set", correct: false, feedback: "❌ Set es un iterable válido." },
      { text: "Devuelve un Set", correct: false, feedback: "❌ Resuelve con el primer valor cumplido." },
    ],
    explanation: "`Promise.any(iterable)` funciona sobre cualquier iterable.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Promise.any(): primer valor cumplido, AggregateError ante fallo total, iterables vacíos y diferencia con race/all." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de AggregateError o comparaciones que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá las opciones en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: Promise.any() resuelve con el primer valor cumplido y solo rechaza con AggregateError si todas fallan." };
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

function PromiseAnyChallenge() {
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
  any: {
    emoji: "⚡",
    title: "Promise.any()",
    desc: "resuelve con el primer valor cumplido; rechaza con AggregateError si todas fallan",
    color: "#38bdf8",
    code: "const primero = await Promise.any([p1, p2, p3]);",
    role: "Centro de esta página: devuelve una Promise que se cumple tan pronto como una promesa del iterable se cumple.",
    extremo: "PRIMER ÉXITO",
    accion: "BUSCA CUMPLIMIENTO",
    retorno: "Promise<valor>",
    muta: "NO",
    costo: "Hasta primer éxito",
  },
  aggregateError: {
    emoji: "🛑",
    title: "AggregateError",
    desc: "error lanzado/rechazado cuando todas las promesas del iterable son rechazadas",
    color: "#f87171",
    code: "try {\n  await Promise.any([Promise.reject('a'), Promise.reject('b')]);\n} catch (err) {\n  console.log(err instanceof AggregateError); // true\n}",
    role: "Representa múltiples errores agrupados cuando ninguna promesa del iterable se cumple (incluyendo iterable vacío).",
    extremo: "FALLO COLECTIVO",
    accion: "AGRUPA RECHAZOS",
    retorno: "Instancia AggregateError",
    muta: "NO",
    costo: "O(1)",
  },
  promiseAll: {
    emoji: "📦",
    title: "Promise.all()",
    desc: "exige que todas cumplan; rechaza en cuanto una falla",
    color: "#fbbf24",
    code: "const todos = await Promise.all([p1, p2]);",
    role: "Contraste: Promise.all() requiere éxito de todas y rechaza ante el primer fallo; Promise.any() cumple con el primer éxito.",
    extremo: "TODO O NADA",
    accion: "EXIGE TODAS OK",
    retorno: "Promise<Array>",
    muta: "NO",
    costo: "O(n) entradas",
  },
  promiseRace: {
    emoji: "🏁",
    title: "Promise.race()",
    desc: "adopta el estado de la primera promesa en asentarse (cumplida o rechazada)",
    color: "#c084fc",
    code: "const veloz = await Promise.race([p1, p2]);",
    role: "Contraste: Promise.race() se resuelve o rechaza según la primera promesa que finalice, sea éxito o error.",
    extremo: "PRIMER SETTLEMENT",
    accion: "TOMA PRIMERA FINAL",
    retorno: "Promise<valor>",
    muta: "NO",
    costo: "Primer settlement",
  },
};

function PromiseAnyConceptMap() {
  const [selected, setSelected] = useState("any");

  const positions = {
    any: { x: 330, y: 170 },
    aggregateError: { x: 40, y: 20 },
    promiseAll: { x: 620, y: 20 },
    promiseRace: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "panyConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ae", target: "aggregateError", sh: "l", th: "b", label: "si todas fallan", color: "#f87171", animated: true },
    { id: "e-al", target: "promiseAll", sh: "r", th: "b", label: "contrasta con all()", color: "#fbbf24" },
    { id: "e-rc", target: "promiseRace", sh: "b", th: "t", label: "contrasta con race()", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "any",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "any" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:promise-any") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:promise-any", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Promise.any() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function PromiseAnyPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⚡</div>
        <div>
          <span className="push-hero-badge">📄 Promise</span>
          <h1 className="push-hero-title">Promise.any()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método estático <code>Promise.any(iterable)</code> toma un iterable de promesas y devuelve una única <code>Promise</code> que se cumple tan pronto como una de las promesas del iterable se cumple, con el valor de esa promesa; si todas las promesas son rechazadas (o el iterable está vacío), la promesa devuelta es rechazada con un <code>AggregateError</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de composición de promesas orientado a obtener el primer resultado exitoso disponible entre varias alternativas asíncronas, tolerando rechazos individuales siempre que al menos una promesa se cumpla.
        </p>
        <CodeBlock code={'const respuestaRapida = await Promise.any([\n  fetch("https://mirror1.ejemplo.test/datos"),\n  fetch("https://mirror2.ejemplo.test/datos"),\n]);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el primer valor cumplido entre múltiples promesas o fuentes redundantes</li>
          <li>Continuar con éxito aunque algunas promesas del iterable fallen, siempre que al menos una se cumpla</li>
          <li>Capturar un <code>AggregateError</code> cuando todas las alternativas fallan</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un <code>iterable</code> de promesas o valores y devuelve una nueva <code>Promise</code>. En cuanto una promesa del iterable se cumple, la promesa devuelta se cumple con ese valor. Si alguna promesa es rechazada pero otras siguen pendientes o se cumplen, <code>Promise.any()</code> no rechaza por ese fallo aislado; solo cuando todas las promesas del iterable son rechazadas (o si el iterable está vacío) rechaza con un <code>AggregateError</code>. Si el argumento no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>iterable</code></p>
            <p className="param-note">
              Un objeto iterable (por ejemplo, un <code>Array</code>) de promesas o valores. Si no es iterable, devuelve una <code>Promise</code> rechazada con <code>TypeError</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise</code></p>
            <p className="param-note">
              Resuelve con el valor de la primera promesa cumplida; rechaza con un <code>AggregateError</code> si todas son rechazadas.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Alterná promesas entre <code>RESOLVE</code> y <code>REJECT</code> y ejecutá <code>Promise.any()</code> para ver el primer valor cumplido o el <code>AggregateError</code> si todas fallan.
        </p>
        <PromiseAnySimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <PromiseAnyExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de carrera hacia el primer éxito</h3>
        <PromiseAnyDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Resolver con la primera promesa cumplida</h4>
            <CodeBlock code={'const pErr = new Promise((_, reject) => setTimeout(reject, 50, "error"));\nconst pOk1 = new Promise((resolve) => setTimeout(resolve, 150, "primero-ok"));\nconst pOk2 = new Promise((resolve) => setTimeout(resolve, 300, "segundo-ok"));\n\nconst first = await Promise.any([pErr, pOk1, pOk2]);\nconsole.log(first); // "primero-ok"'} />
          </div>
          <div className="example-item">
            <h4>2. Capturar AggregateError cuando todas las promesas rechazan</h4>
            <CodeBlock code={'Promise.any([\n  Promise.reject(new Error("fallo A")),\n  Promise.reject(new Error("fallo B")),\n]).catch((error) => {\n  console.log(error instanceof AggregateError); // true\n  console.log(error.errors);\n});'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que Promise.any([]) resuelva en []</h4>
            <CodeBlock code={'// Un iterable vacío en Promise.any([]) rechaza con AggregateError:\n// await Promise.any([]); → AggregateError: All promises were rejected'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que un rechazo individual hace fallar a Promise.any()</strong>
              Mientras haya otras promesas que puedan cumplirse, un rechazo aislado no hace que <code>Promise.any()</code> rechace.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que el rechazo por fallo total o iterable vacío es un AggregateError</strong>
              Si todas las promesas rechazan (o el iterable está vacío), el motivo de rechazo es un <code>AggregateError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir Promise.any() con Promise.race() o Promise.all()</strong>
              <code>Promise.any()</code> busca el primer cumplimiento; <code>Promise.race()</code> toma el primer asentamiento (éxito o error); <code>Promise.all()</code> exige que todas cumplan.
            </div>
          </div>
        </div>

        <PromiseAnyChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Consulta a réplicas o endpoints alternativos:</strong> aprovechar la respuesta del primer servidor o espejo que responda con éxito.</li>
          <li><Briefcase size={14} /> <strong>Fuentes de respaldo (fallback):</strong> intentar varias fuentes asíncronas y quedarse con la primera válida.</li>
          <li><Briefcase size={14} /> <strong>Carga tolerante a fallos parciales:</strong> avanzar en cuanto una de varias opciones disponibles se complete.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PromiseAnyConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>Promise.any()</code> es como <strong>preguntarle a tres amigos dónde está abierto un local</strong>: si el primero dice que está cerrado (rechazo) pero el segundo te pasa la dirección correcta (cumplimiento), ya tenés lo que necesitás; solo te quedás sin respuesta (<code>AggregateError</code>) si los tres fallan.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/Promise/any" target="_blank" rel="noreferrer">
              Promise.any()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Método estático <code>Promise.any</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
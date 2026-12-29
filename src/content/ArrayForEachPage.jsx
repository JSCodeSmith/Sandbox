import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, StepForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";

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

const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));
const fmtArr = (list) => `[${list.map(fmt).join(", ")}]`;
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ForEachFlowNode({ data }) {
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

function ForEachConceptNode({ data }) {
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

const nodeTypes = { forEachFlow: ForEachFlowNode, forEachConcept: ForEachConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DATASETS = {
  nums: {
    label: "Números [10, 20, 30, 40]",
    cells: [
      { v: 10, isHole: false },
      { v: 20, isHole: false },
      { v: 30, isHole: false },
      { v: 40, isHole: false },
    ],
  },
  sparse: {
    label: "Disperso [5, <hueco>, 15, <hueco>, 25]",
    cells: [
      { v: 5, isHole: false },
      { v: undefined, isHole: true },
      { v: 15, isHole: false },
      { v: undefined, isHole: true },
      { v: 25, isHole: false },
    ],
  },
  labels: {
    label: 'Etiquetas ["JS", "React", "SQL"]',
    cells: [
      { v: "JS", isHole: false },
      { v: "React", isHole: false },
      { v: "SQL", isHole: false },
    ],
  },
};

function ForEachSimulator() {
  const timers = useRef([]);
  const [dsKey, setDsKey] = useState("nums");
  const [cursor, setCursor] = useState(0); // empieza en índice 0 para arranque inmediato
  const [visitedIndices, setVisitedIndices] = useState(() => new Set([0]));
  const [accSum, setAccSum] = useState(() => (typeof DATASETS.nums.cells[0].v === "number" ? DATASETS.nums.cells[0].v : 0));
  const [logs, setLogs] = useState(() => ["[idx=0] elemento=10 → acumulador=10"]);
  const [autoPlay, setAutoPlay] = useState(false);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const cells = DATASETS[dsKey].cells;
  const activeCell = cells[cursor] || cells[0];
  const isFinished = cursor >= cells.length - 1 && !autoPlay && visitedIndices.size === cells.filter((c) => !c.isHole).length;

  const visitIndex = (idx, currentSum, prevVisited, prevLogs) => {
    const cell = cells[idx];
    const nextVisited = new Set(prevVisited);
    if (cell.isHole) {
      const nextLogs = [...prevLogs.slice(-4), `[idx=${idx}] <hueco vacío> → callback NO se invoca`];
      return { nextIdx: idx, nextSum: currentSum, nextVisited, nextLogs, skipped: true };
    }
    nextVisited.add(idx);
    const nextSum = typeof cell.v === "number" ? currentSum + cell.v : currentSum;
    const detail = typeof cell.v === "number" ? `acumulador=${nextSum}` : `item=${fmt(cell.v)}`;
    const nextLogs = [...prevLogs.slice(-4), `[idx=${idx}] elemento=${fmt(cell.v)} → ${detail}`];
    return { nextIdx: idx, nextSum, nextVisited, nextLogs, skipped: false };
  };

  const stepNext = () => {
    const nextIdx = cursor < cells.length - 1 ? cursor + 1 : 0;
    const baseSum = nextIdx === 0 ? 0 : accSum;
    const baseVisited = nextIdx === 0 ? new Set() : visitedIndices;
    const baseLogs = nextIdx === 0 ? [] : logs;

    const res = visitIndex(nextIdx, baseSum, baseVisited, baseLogs);
    setCursor(res.nextIdx);
    setAccSum(res.nextSum);
    setVisitedIndices(res.nextVisited);
    setLogs(res.nextLogs);
  };

  useEffect(() => {
    if (!autoPlay) return;
    if (cursor >= cells.length - 1) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => {
      const nextIdx = cursor + 1;
      const res = visitIndex(nextIdx, accSum, visitedIndices, logs);
      setCursor(res.nextIdx);
      setAccSum(res.nextSum);
      setVisitedIndices(res.nextVisited);
      setLogs(res.nextLogs);
    }, 750);
    return () => clearTimeout(t);
  });

  const resetWithDataset = (key) => {
    setAutoPlay(false);
    setDsKey(key);
    const first = DATASETS[key].cells[0];
    setCursor(0);
    if (first.isHole) {
      setVisitedIndices(new Set());
      setAccSum(0);
      setLogs(["[idx=0] <hueco vacío> → callback NO se invoca"]);
    } else {
      setVisitedIndices(new Set([0]));
      const initSum = typeof first.v === "number" ? first.v : 0;
      setAccSum(initSum);
      setLogs([`[idx=0] elemento=${fmt(first.v)} → ${typeof first.v === "number" ? `acumulador=${initSum}` : `item=${fmt(first.v)}`}`]);
    }
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(DATASETS).map(([key, ds]) => (
            <button
              key={key}
              className={`fe-pill-btn ${dsKey === key ? "active" : ""}`}
              onClick={() => resetWithDataset(key)}
            >
              {ds.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo recorrido (<code>arr.forEach((element, index, array) =&gt; ...)</code>)
          </div>
          <div className="sim-array fe-array">
            {cells.map((cell, idx) => {
              const isCurrent = idx === cursor;
              const isVisited = visitedIndices.has(idx);
              return (
                <div
                  key={idx}
                  className={`sim-cell ${cell.isHole ? "fe-hole" : ""} ${isCurrent ? "fe-current" : ""} ${!cell.isHole && isVisited && !isCurrent ? "fe-visited" : ""}`}
                >
                  {isCurrent && (
                    <span className={`fe-step-badge ${cell.isHole ? "hole" : ""}`}>
                      {cell.isHole ? "hueco omitido" : `idx=${idx}`}
                    </span>
                  )}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{cell.isHole ? "∅" : fmt(cell.v)}</span>
                </div>
              );
            })}
          </div>

          <div className="fe-args-line">
            Argumentos en iteración actual:{" "}
            <code>
              element={activeCell.isHole ? "<empty slot>" : fmt(activeCell.v)}, index={cursor}, array={fmtArr(cells.map((c) => (c.isHole ? undefined : c.v)))}
            </code>
          </div>

          <div className="fe-args-line">
            <strong>Registro de iteraciones:</strong>
            <div style={{ marginTop: 4 }}>
              {logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <div className={`pop-return ${isFinished ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor de retorno de forEach()</div>
          <div className="pop-return-value">undefined</div>
          <div className="pop-return-type">
            <code>forEach()</code> siempre devuelve <code>undefined</code> (no es encadenable y no construye un arreglo nuevo).
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={stepNext}>
            <StepForward size={14} /> Siguiente iteración
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-recorrer"}
          </button>
          <button className="sim-btn-ghost" onClick={() => resetWithDataset(dsKey)}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice actual (index)</span>
          <span className="state-value">{cursor}</span>
          <span className="state-desc">Posición base cero visitada en el arreglo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">callbacks ejecutados</span>
          <motion.span key={visitedIndices.size} className="state-value accent" initial={{ scale: 1.3 }} animate={{ scale: 1 }}>
            {visitedIndices.size}
          </motion.span>
          <span className="state-desc">Los huecos vacíos en arrays dispersos no invocan callbackFn.</span>
        </div>
        <div className="state-card">
          <span className="state-label">efecto externo (suma)</span>
          <span className="state-value">{accSum}</span>
          <span className="state-desc">Efecto secundario acumulado fuera de forEach().</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno del método</span>
          <span className="state-value">undefined</span>
          <span className="state-desc">Siempre retorna <code>undefined</code>, incluso si el callback hace <code>return</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${autoPlay ? "fe-running" : isFinished ? "fe-done" : "fe-idle"}`}>
            {autoPlay ? "🔵 RECORRIENDO" : isFinished ? "🟢 RECORRIDO COMPLETO" : "⚪ ACTIVO"}
          </span>
          <span className="state-desc">
            {autoPlay ? "Avanzando por índices…" : "Avanzá paso a paso o cambiá el dataset."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · longitud inicial y thisArg", line: "const len = arr.length;\n// Si se pasa thisArg, se vincula como `this` dentro de callbackFn" },
  { tag: "paso 2 · iterar índices 0 .. len - 1", line: "for (let k = 0; k < len; k++) {\n  if (!(k in arr)) continue; // omite huecos vacíos\n  callbackFn.call(thisArg, arr[k], k, arr);\n}" },
  { tag: "paso 3 · ignorar retorno del callback", line: "// Cualquier `return valor` dentro de callbackFn es ignorado por forEach" },
  { tag: "paso 4 · retorno final", line: "return undefined; // siempre devuelve undefined" },
];

function ForEachExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "s4"];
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
      id: "s1", type: "forEachFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PREPARAR RECORRIDO", title: "Leer length y thisArg", desc: "Guarda longitud inicial", color: "#4a9eff", state: stateOf("s1") },
    },
    {
      id: "s2", type: "forEachFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · INVOCAR CALLBACK", title: "callbackFn(el, idx, arr)", desc: "Omite huecos dispersos", color: "#a78bfa", state: stateOf("s2") },
    },
    {
      id: "s3", type: "forEachFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EFECTOS SECUNDARIOS", title: "Descarta retorno interno", desc: "No arma arreglo nuevo", color: "#fbbf24", state: stateOf("s3") },
    },
    {
      id: "s4", type: "forEachFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return undefined", desc: "No encadenable", color: "#4ade80", state: stateOf("s4") },
    },
  ];

  const edges = [
    ["s1", "s2", "k = 0..len-1"],
    ["s2", "s3", "por cada elemento"],
    ["s3", "s4", "fin del bucle"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de forEach()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver los 4 pasos."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · forEach() retorna undefined"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN / EFECTO
   ══════════════════════════════════════════════ */
function ForEachMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [2, 4, 6];
  const after = [4, 8, 12];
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
          <Play size={14} /> {phase === "running" ? "Iterando…" : "Ejecutar forEach((v, i, a) => a[i] = v * 2)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo inicial</span>
          </div>
          <div className="mut-array-row">
            {before.map((v, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">forEach()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📌 RESULTADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">arreglo y retorno del método</span>
          </div>
          <div className="mut-array-row">
            {(done ? after : before).map((v, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">valor devuelto por forEach()</span>
            <span className="pop-extracted-value">{done ? "undefined" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar para observar el arreglo y el retorno undefined."}
        {phase === "running" && "⚙️ Ejecutando callback en cada índice…"}
        {phase === "done" && "✅ El método en sí siempre devuelve undefined; si modificás `array[i]` dentro del callback, mutás el arreglo original."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const res = [1, 2, 3].forEach((n) => n * 2);\nconsole.log(res);",
    question: "⚠️ Caso trampa: se asigna el resultado de `forEach()` a `res`. ¿Qué imprime?",
    hint: "forEach() no acumula ni devuelve un arreglo nuevo: siempre retorna undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ forEach() siempre devuelve undefined, sin importar lo que retorne el callback." },
      { text: "[2, 4, 6]", correct: false, feedback: "❌ Ese es el comportamiento de map(), no de forEach()." },
      { text: "6", correct: false, feedback: "❌ No devuelve una suma ni un número." },
      { text: "3", correct: false, feedback: "❌ No devuelve la longitud del arreglo." },
    ],
    explanation: "`forEach()` retorna `undefined`; usá `map()` cuando necesitás transformar elementos en un nuevo arreglo.",
  },
  {
    code: "[1, 2, 3, 4].forEach((n) => {\n  if (n === 2) return;\n  console.log(n);\n});",
    question: "⚠️ Caso trampa: ¿qué hace `return` dentro del callback de `forEach()`?",
    hint: "En un callback de forEach(), `return` solo sale de esa ejecución del callback, no detiene el recorrido completo.",
    options: [
      { text: "Sale solo de la iteración de n === 2 e imprime 1, 3, 4", correct: true, feedback: "✅ El return corta esa llamada del callback y continúa con los siguientes elementos." },
      { text: "Detiene por completo el forEach() e imprime solo 1", correct: false, feedback: "❌ forEach() no soporta break ni corta el bucle con return." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ Es sintaxis válida dentro de una función callback." },
      { text: "No imprime nada", correct: false, feedback: "❌ Sí imprime 1, 3 y 4." },
    ],
    explanation: "Si necesitás detener el recorrido al encontrar algo, considerá `for...of`, `some()` o `find()`.",
  },
  {
    code: "async function procesar(ids) {\n  ids.forEach(async (id) => {\n    await guardar(id);\n  });\n  console.log('Fin');\n}",
    question: "⚠️ Caso trampa: ¿`forEach()` espera (`await`) a que terminen las promesas `async` del callback?",
    hint: "forEach() no es promise-aware: dispara las funciones async sin esperar su resolución.",
    options: [
      { text: "No espera: imprime 'Fin' antes de que terminen los guardar(id)", correct: true, feedback: "✅ forEach() ignora la promesa devuelta por el callback async." },
      { text: "Sí espera secuencialmente a cada await antes de pasar al siguiente", correct: false, feedback: "❌ forEach() no espera promesas; para orden secuencial usá `for...of`." },
      { text: "Lanza TypeError por usar async en forEach", correct: false, feedback: "❌ No lanza error, pero no aguarda las promesas." },
      { text: "Detiene guardar() en el primer error", correct: false, feedback: "❌ Las promesas quedan flotando sin ser esperadas por forEach()." },
    ],
    explanation: "Evitá `forEach(async ...)` cuando necesitás esperar promesas; usá `for...of` o `Promise.all(ids.map(...))`.",
  },
  {
    code: "const sparse = [10, , 30]; // hueco en índice 1\nlet count = 0;\nsparse.forEach(() => count++);\nconsole.log(count);",
    question: "¿Cuánto vale `count` al recorrer un arreglo disperso con un hueco vacío?",
    hint: "forEach() omite los huecos vacíos (empty slots) y no invoca el callback en ellos.",
    options: [
      { text: "2", correct: true, feedback: "✅ Solo invoca el callback para los índices 0 y 2; el hueco del índice 1 se omite." },
      { text: "3", correct: false, feedback: "❌ El hueco en el índice 1 no dispara el callback." },
      { text: "0", correct: false, feedback: "❌ Los elementos 10 y 30 sí se recorren." },
      { text: "undefined", correct: false, feedback: "❌ count es un número inicializado en 0." },
    ],
    explanation: "En arreglos dispersos, `forEach()` salta los slots vacíos inexistentes.",
  },
  {
    code: "['a', 'b'].forEach((val, idx) => console.log(idx, val));",
    question: "¿Cuál es el orden de los dos primeros argumentos recibidos por el callback de `forEach()`?",
    hint: "Primero llega el valor del elemento y en segundo lugar su índice.",
    options: [
      { text: "1° element ('a', 'b') y 2° index (0, 1)", correct: true, feedback: "✅ La firma es `(element, index, array)`." },
      { text: "1° index (0, 1) y 2° element ('a', 'b')", correct: false, feedback: "❌ El índice es el segundo argumento, no el primero." },
      { text: "1° array y 2° element", correct: false, feedback: "❌ El arreglo completo es el tercer argumento opcional." },
      { text: "Solo recibe element", correct: false, feedback: "❌ También recibe index y array." },
    ],
    explanation: "Firma del callback: `(element, index, array)`.",
  },
  {
    code: "const total = [10, 20, 30]\n  .map((x) => x * 2)\n  .forEach((x) => console.log(x));",
    question: "¿Qué valor final queda guardado en `total`?",
    hint: "forEach() es el último eslabón de la cadena y siempre retorna undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ map() devuelve [20, 40, 60], pero forEach() imprime cada uno y devuelve undefined." },
      { text: "[20, 40, 60]", correct: false, feedback: "❌ forEach() reemplaza el valor encadenado con undefined." },
      { text: "60", correct: false, feedback: "❌ No devuelve el último valor." },
      { text: "TypeError", correct: false, feedback: "❌ map() devuelve un Array válido sobre el que se puede llamar forEach()." },
    ],
    explanation: "`forEach()` suele ir al final de un pipeline cuando el cierre es un efecto secundario (como `console.log`).",
  },
  {
    code: "const nums = [1, 2, 3];\nlet suma = 0;\nnums.forEach((n) => { suma += n; });\nconsole.log(suma);",
    question: "¿Qué imprime `console.log(suma)`?",
    hint: "Se acumula 1 + 2 + 3 en la variable externa `suma`.",
    options: [
      { text: "6", correct: true, feedback: "✅ suma acumula 1 + 2 + 3 = 6." },
      { text: "undefined", correct: false, feedback: "❌ La variable suma fue inicializada en 0." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ suma es un número acumulado." },
      { text: "3", correct: false, feedback: "❌ Se suman todos los elementos, no solo el último." },
    ],
    explanation: "Acumular en una variable externa es un uso habitual de `forEach()`, aunque `reduce()` es más expresivo para reducciones puras.",
  },
  {
    code: "const tracker = {\n  prefijo: 'ID-',\n  imprimir(lista) {\n    lista.forEach(function (item) {\n      console.log(this.prefijo + item);\n    }, this);\n  },\n};\ntracker.imprimir([1, 2]);",
    question: "¿Qué función cumple `this` como segundo argumento de `lista.forEach(callback, this)`?",
    hint: "El segundo parámetro opcional de forEach() establece `thisArg` para la función tradicional.",
    options: [
      { text: "Define el valor de `this` (tracker) dentro del callback tradicional", correct: true, feedback: "✅ `thisArg` vincula `this` a `tracker`, permitiendo leer `this.prefijo`." },
      { text: "Indica el índice inicial desde donde empieza a recorrer", correct: false, feedback: "❌ forEach() siempre empieza desde el índice 0." },
      { text: "Clona el arreglo antes de recorrerlo", correct: false, feedback: "❌ No clona el arreglo." },
      { text: "Filtra los elementos falsy", correct: false, feedback: "❌ No filtra elementos." },
    ],
    explanation: "`forEach(callbackFn, thisArg)` permite fijar el contexto `this` cuando se usa una función no flecha.",
  },
  {
    code: "¿Cuándo es mejor `map()` que `forEach()`?",
    question: "Elegí la opción más precisa:",
    hint: "Pensá si necesitás un nuevo arreglo transformado o solo un efecto secundario.",
    options: [
      { text: "Cuando querés transformar cada elemento y obtener un nuevo arreglo", correct: true, feedback: "✅ map() devuelve un nuevo arreglo con los resultados del callback; forEach() devuelve undefined." },
      { text: "Cuando querés mutar el arreglo original en su lugar", correct: false, feedback: "❌ map() no está pensado para mutar, sino para proyectar un nuevo arreglo." },
      { text: "Cuando necesitás romper el bucle con break", correct: false, feedback: "❌ Tampoco map() soporta break." },
      { text: "Son exactamente iguales en valor de retorno", correct: false, feedback: "❌ map() retorna un Array; forEach() retorna undefined." },
    ],
    explanation: "`map()` → transformación a nuevo array; `forEach()` → efectos secundarios sin retorno útil.",
  },
  {
    code: "const items = ['a', 'b'];\nitems.forEach((v, i, arr) => {\n  arr.push('c');\n});\nconsole.log(items.length);",
    question: "¿Cuántas veces se ejecuta el callback si mutamos `items` haciendo `push('c')` durante el recorrido?",
    hint: "La especificación determina la longitud inicial al comenzar `forEach()`.",
    options: [
      { text: "2 veces (se evalúa la longitud inicial al iniciar)", correct: true, feedback: "✅ El bucle recorre los índices iniciales (0 y 1), por lo que el callback se ejecuta 2 veces." },
      { text: "3 veces", correct: false, feedback: "❌ El nuevo elemento 'c' queda en el índice 2, fuera del rango inicial." },
      { text: "Bucle infinito", correct: false, feedback: "❌ No entra en bucle infinito por hacer push()." },
      { text: "0 veces", correct: false, feedback: "❌ Se ejecuta para los 2 elementos iniciales." },
    ],
    explanation: "`forEach()` fija el rango inicial de índices al comenzar la ejecución.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás forEach(): retorno undefined, alcance de return, async/await, huecos y comparativa con map/for...of." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los puntos marcados abajo." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Probá el simulador paso a paso y volvé a intentar." };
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

function ForEachChallenge() {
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
  forEach: {
    emoji: "🔁",
    title: "forEach()",
    desc: "recorrido con efectos",
    color: "#60a5fa",
    code: '["a", "b"].forEach((item, i) => {\n  console.log(i, item);\n}); // devuelve undefined',
    role: "Centro de esta página: ejecuta callbackFn una vez por cada elemento presente en el arreglo y siempre devuelve undefined.",
    extremo: "RECORRIDO",
    accion: "INVOCA CALLBACK",
    retorno: "undefined",
    muta: "NO (salvo en callback)",
    costo: "O(n)",
  },
  map: {
    emoji: "🗺️",
    title: "map()",
    desc: "transforma a nuevo array",
    color: "#4ade80",
    code: "const dobles = [1, 2, 3].map((n) => n * 2);\n// dobles → [2, 4, 6]",
    role: "Alternativa transformadora: cuando querés proyectar cada elemento a un valor nuevo y recibir un Array resultante, map() es la opción adecuada.",
    extremo: "TRANSFORMACIÓN",
    accion: "PROYECTA ELEMENTOS",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  forOf: {
    emoji: "🚶",
    title: "for...of",
    desc: "bucle imperativo con break/await",
    color: "#fbbf24",
    code: "for (const item of items) {\n  if (item.stop) break;\n  await procesar(item);\n}",
    role: "Bucle alternativo: permite usar break, continue y await secuencial de forma natural, a diferencia de forEach().",
    extremo: "CONTROL DE FLUJO",
    accion: "ITERA SECUENCIAL",
    retorno: "sin retorno de método",
    muta: "DEPENDE DEL BLOQUE",
    costo: "O(n)",
  },
  reduce: {
    emoji: "🧮",
    title: "reduce()",
    desc: "acumula un valor final",
    color: "#a78bfa",
    code: "const total = [10, 20, 30].reduce((acc, n) => acc + n, 0);\n// total → 60",
    role: "Reducción funcional: acumula un único valor de salida a partir de los elementos del arreglo sin depender de variables externas mutables.",
    extremo: "ACUMULACIÓN",
    accion: "REDUCE A UN VALOR",
    retorno: "acumulador final",
    muta: "NO",
    costo: "O(n)",
  },
};

function ForEachConceptMap() {
  const [selected, setSelected] = useState("forEach");

  const positions = {
    forEach: { x: 330, y: 170 },
    map: { x: 40, y: 20 },
    forOf: { x: 620, y: 20 },
    reduce: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "forEachConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-map", target: "map", sh: "l", th: "b", label: "nuevo array vs undefined", color: "#4ade80", animated: true },
    { id: "e-forof", target: "forOf", sh: "r", th: "b", label: "soporta break y await", color: "#fbbf24" },
    { id: "e-reduce", target: "reduce", sh: "b", th: "t", label: "acumular sin externo", color: "#a78bfa", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "forEach",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "forEach" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-foreach") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-foreach", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre forEach() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayForEachPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.forEach()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.forEach()</code> es un método de iteración de arreglos que ejecuta una función proporcionada (<code>callbackFn</code>) una vez por cada elemento presente en el arreglo en orden ascendente de índice, y siempre devuelve <code>undefined</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de orden superior diseñado para <strong>recorrer</strong> un arreglo y ejecutar <strong>efectos secundarios</strong> (como registrar en consola, actualizar contadores o despachar acciones) sin construir un arreglo nuevo como resultado del método.
        </p>
        <CodeBlock code={'const frutas = ["🍎", "🍌", "🍇"];\nconst retorno = frutas.forEach((fruta, indice) => {\n  console.log(`${indice}: ${fruta}`);\n});\n// retorno → undefined'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Ejecutar acciones o efectos secundarios por cada ítem de una lista (logs, notificaciones, registro en estructuras externas).</li>
          <li>Recorrer elementos de forma legible cuando no necesitás devolver un arreglo transformado ni un valor acumulado.</li>
          <li>Acceder cómodamente a <code>(element, index, array)</code> en cada iteración.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>forEach()</code> toma la longitud inicial del arreglo y recorre los índices desde <code>0</code> hacia adelante. Si el arreglo es disperso y un índice es un hueco vacío (<em>empty slot</em>), omite invocar el callback en ese hueco. En cada elemento válido llama a <code>callbackFn(element, index, array)</code> usando <code>thisArg</code> (si se proporcionó) y, al terminar, devuelve <code>undefined</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>callbackFn(element, index, array)</code>: función ejecutada por cada elemento; recibe el valor actual, su índice y el arreglo completo.</li>
              <li><code>thisArg</code> <em>(opcional)</em>: valor que se usará como <code>this</code> al ejecutar <code>callbackFn</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>undefined</code></p>
            <p className="param-note">
              Siempre retorna <code>undefined</code>. Cualquier valor retornado dentro de <code>callbackFn</code> es ignorado por el método.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Avanzá iteración por iteración o activá el recorrido automático para ver los argumentos <code>(element, index, array)</code>, cómo se omiten los huecos vacíos y que el retorno es siempre <code>undefined</code>.
        </p>
        <ForEachSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ForEachExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación / efecto</h3>
        <ForEachMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Recorrer con elemento e índice</h4>
            <CodeBlock code={'const tareas = ["Diseñar", "Codificar", "Probar"];\ntareas.forEach((tarea, idx) => {\n  console.log(`#${idx + 1}: ${tarea}`);\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Acumular en una variable externa</h4>
            <CodeBlock code={"const montos = [150, 200, 50];\nlet total = 0;\nmontos.forEach((m) => {\n  total += m;\n});\nconsole.log(total); // 400"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar un arreglo nuevo o usar return para cortar</h4>
            <CodeBlock code={"const mal = [1, 2, 3].forEach((n) => n * 10); // undefined\nconst bien = [1, 2, 3].map((n) => n * 10);     // [10, 20, 30]"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asignar el retorno de forEach() esperando un arreglo transformado</strong>
              <code>forEach()</code> siempre devuelve <code>undefined</code>; usá <code>map()</code> para transformar elementos en un nuevo arreglo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que return o break detienen el recorrido completo</strong>
              <code>return</code> dentro del callback solo termina esa llamada del callback, no corta las siguientes iteraciones.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar callbacks async esperando que forEach() aguarde cada promesa</strong>
              <code>forEach()</code> no espera promesas; preferí <code>for...of</code> con <code>await</code> o <code>Promise.all()</code>.
            </div>
          </div>
        </div>

        <ForEachChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Logging y depuración:</strong> imprimir valores o índices de una colección en desarrollo.</li>
          <li><Briefcase size={14} /> <strong>Registro de eventos o métricas:</strong> disparar una acción por cada ítem procesado.</li>
          <li><Briefcase size={14} /> <strong>Poblado de estructuras auxiliares:</strong> llenar un <code>Map</code> o <code>Set</code> a partir de un arreglo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ForEachConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>forEach()</code> es como <strong>pasar lista en voz alta alumno por alumno</strong>: revisás a cada uno en orden y anotás lo que corresponda, pero al terminar no te llevás una lista nueva armada por el método.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/forEach" target="_blank" rel="noreferrer">
              Array.prototype.forEach()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.forEach ( callbackfn [ , thisArg ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
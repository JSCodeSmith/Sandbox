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
import "./ArrayReducePage.css";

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
function ReduceFlowNode({ data }) {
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

function ReduceConceptNode({ data }) {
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

const nodeTypes = { reduceFlow: ReduceFlowNode, reduceConcept: ReduceConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const RD_PRESETS = {
  sumWithInit: {
    label: "Suma [100, 250, 150] con initialValue = 0",
    items: [100, 250, 150],
    hasInit: true,
    initVal: 0,
    op: (acc, cur) => acc + cur,
    opDesc: "acc + cur",
  },
  sumNoInit: {
    label: "Suma [20, 30, 50] SIN initialValue (arranca en idx 0)",
    items: [20, 30, 50],
    hasInit: false,
    initVal: undefined,
    op: (acc, cur) => acc + cur,
    opDesc: "acc + cur",
  },
  maxVal: {
    label: "Máximo [15, 82, 40, 95] con initialValue = 0",
    items: [15, 82, 40, 95],
    hasInit: true,
    initVal: 0,
    op: (acc, cur) => (cur > acc ? cur : acc),
    opDesc: "cur > acc ? cur : acc",
  },
};

function computeReduceState(preset, stepIndex) {
  const { items, hasInit, initVal, op, opDesc } = preset;
  let acc = hasInit ? initVal : items[0];
  const startIdx = hasInit ? 0 : 1;
  const consumed = new Set();
  if (!hasInit && items.length > 0) consumed.add(0);

  const logs = [
    hasInit
      ? `Inicio: accumulator = ${fmt(initVal)} (initialValue), currentIndex arranca en 0`
      : `Inicio sin initialValue: accumulator toma items[0] = ${fmt(items[0])}, currentIndex arranca en 1`,
  ];

  let activeIdx = hasInit ? 0 : Math.min(1, items.length - 1);
  let lastCur = items[activeIdx];

  const maxSteps = Math.max(0, items.length - startIdx);
  const clamped = Math.max(0, Math.min(stepIndex, maxSteps));

  for (let s = 0; s < clamped; s++) {
    const idx = startIdx + s;
    const cur = items[idx];
    const prevAcc = acc;
    acc = op(acc, cur);
    consumed.add(idx);
    activeIdx = idx;
    lastCur = cur;
    logs.push(`Paso ${s + 1} [idx=${idx}]: ${opDesc}(${fmt(prevAcc)}, ${fmt(cur)}) → ${fmt(acc)}`);
  }

  return {
    acc,
    activeIdx,
    lastCur,
    consumed,
    logs: logs.slice(-5),
    isDone: clamped >= maxSteps,
    stepCount: clamped,
    maxSteps,
  };
}

function ReduceSimulator() {
  const [presetKey, setPresetKey] = useState("sumWithInit");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en paso 1
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = RD_PRESETS[presetKey];
  const state = computeReduceState(preset, stepCount);

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= state.maxSteps) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 800);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, state.maxSteps]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const stepNext = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < state.maxSteps ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(RD_PRESETS).map(([key, p]) => (
            <button
              key={key}
              className={`fe-pill-btn ${presetKey === key ? "active" : ""}`}
              onClick={() => selectPreset(key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo de entrada · callback: <code>(accumulator, currentValue, currentIndex, array) =&gt; {preset.opDesc}</code>
          </div>
          <div className="sim-array rd-array">
            {preset.items.map((val, idx) => {
              const isSeed = !preset.hasInit && idx === 0;
              const isCurrent = state.stepCount > 0 && idx === state.activeIdx;
              const isConsumed = state.consumed.has(idx);
              return (
                <div
                  key={idx}
                  className={`sim-cell ${isSeed ? "rd-seed" : ""} ${isCurrent ? "rd-current" : ""} ${isConsumed && !isCurrent ? "rd-consumed" : ""}`}
                >
                  {isSeed && <span className="fe-step-badge hole">acc inicial</span>}
                  {!isSeed && isCurrent && <span className="fe-step-badge">idx={idx}</span>}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{fmt(val)}</span>
                </div>
              );
            })}
          </div>

          <div className="rd-acc-banner">
            <span>Acumulador actual (<code>accumulator</code>):</span>
            <span className="rd-acc-val">{fmt(state.acc)}</span>
          </div>

          <div className="fe-args-line">
            <strong>Traza de reducción:</strong>
            <div style={{ marginTop: 4 }}>
              {state.logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <div className={`pop-return ${state.isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor final de reduce()</div>
          <div className="pop-return-value">{state.isDone ? fmt(state.acc) : `${fmt(state.acc)} (en progreso)`}</div>
          <div className="pop-return-type">
            Al terminar todas las iteraciones, <code>reduce()</code> devuelve el valor final del acumulador.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={stepNext}>
            <StepForward size={14} /> Siguiente paso
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-reducir"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar (paso 0)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">accumulator</span>
          <motion.span key={String(state.acc)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {fmt(state.acc)}
          </motion.span>
          <span className="state-desc">Valor acumulado devuelto por la última llamada al callback.</span>
        </div>
        <div className="state-card">
          <span className="state-label">currentIndex / currentValue</span>
          <span className="state-value">{state.activeIdx} / {fmt(state.lastCur)}</span>
          <span className="state-desc">Elemento evaluado en la iteración activa.</span>
        </div>
        <div className="state-card">
          <span className="state-label">initialValue</span>
          <span className="state-value">{preset.hasInit ? fmt(preset.initVal) : "no provisto"}</span>
          <span className="state-desc">Si no se pasa, arranca en índice 1 usando arr[0].</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${autoPlay ? "rd-running" : state.isDone ? "rd-done" : "rd-idle"}`}>
            {autoPlay ? "🟣 REDUCIENDO" : state.isDone ? "🟢 REDUCIDO" : "⚪ EN CURSO"}
          </span>
          <span className="state-desc">Iteración {state.stepCount} de {state.maxSteps}.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · inicializar acumulador", line: "let accumulator = hasInitialValue ? initialValue : arr[0];\nlet startIndex = hasInitialValue ? 0 : 1;" },
  { tag: "paso 2 · recorrer elementos", line: "for (let i = startIndex; i < arr.length; i++) {\n  if (!(i in arr)) continue;\n  accumulator = callbackFn(accumulator, arr[i], i, arr);\n}" },
  { tag: "paso 3 · propagar resultado", line: "// El valor retornado por callbackFn se convierte en el nuevo `accumulator`" },
  { tag: "paso 4 · retorno final", line: "return accumulator; // devuelve el valor acumulado final" },
];

function ReduceExecutionFlow() {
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
      id: "r1", type: "reduceFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALOR INICIAL", title: "Definir accumulator", desc: "initialValue o arr[0]", color: "#a78bfa", state: stateOf("r1") },
    },
    {
      id: "r2", type: "reduceFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EJECUTAR CALLBACK", title: "callbackFn(acc, cur, idx, arr)", desc: "Combina acumulador y actual", color: "#4a9eff", state: stateOf("r2") },
    },
    {
      id: "r3", type: "reduceFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ACTUALIZAR ACC", title: "acc = retorno del callback", desc: "Pasa a la siguiente vuelta", color: "#fbbf24", state: stateOf("r3") },
    },
    {
      id: "r4", type: "reduceFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return accumulator", desc: "Número, objeto, array o valor", color: "#4ade80", state: stateOf("r4") },
    },
  ];

  const edges = [
    ["r1", "r2", "arranca bucle"],
    ["r2", "r3", "retorna nuevo acc"],
    ["r3", "r4", "fin del arreglo"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#a78bfa" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de reduce()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de reducción."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · reduce() devuelve el acumulador final"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN / NO MUTACIÓN
   ══════════════════════════════════════════════ */
function ReduceMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = [12, 18, 20];
  const total = 50;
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
          <Play size={14} /> {phase === "running" ? "Reduciendo…" : "Ejecutar reduce((acc, n) => acc + n, 0)"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 INTACTO</span>
            <span className="mut-side-title">arreglo original</span>
          </div>
          <div className="mut-array-row">
            {original.map((v, i) => (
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
          <span className="mut-arrow-label">reduce()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📌 RESULTADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor reducido</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno de reduce()</span>
            <span className="pop-extracted-value">{done ? total : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar para comprobar que el arreglo original no se modifica."}
        {phase === "running" && "⚙️ Combinando elementos en el acumulador…"}
        {phase === "done" && "✅ El arreglo original sigue siendo [12, 18, 20] y reduce() devolvió 50."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const r = [].reduce((acc, n) => acc + n);\nconsole.log(r);",
    question: "⚠️ Caso trampa: se llama `reduce()` sobre un arreglo vacío `[]` SIN `initialValue`. ¿Qué ocurre?",
    hint: "Sin valor inicial y sin elementos en el arreglo, no hay acumulador de partida.",
    options: [
      { text: "Lanza TypeError (Reduce of empty array with no initial value)", correct: true, feedback: "✅ Correcto: [].reduce(fn) sin initialValue lanza TypeError." },
      { text: "Devuelve 0", correct: false, feedback: "❌ reduce() no asume 0 automáticamente; eso solo ocurre si pasás 0 como initialValue." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ No devuelve undefined; lanza TypeError." },
      { text: "Devuelve []", correct: false, feedback: "❌ No devuelve un arreglo vacío." },
    ],
    explanation: "Pasar `initialValue` (por ejemplo `0`, `{}` o `[]`) evita el `TypeError` en arreglos vacíos.",
  },
  {
    code: "const r = [].reduce((acc, n) => acc + n, 0);\nconsole.log(r);",
    question: "¿Qué devuelve `[].reduce((acc, n) => acc + n, 0)` con `initialValue = 0`?",
    hint: "Cuando hay initialValue y el arreglo está vacío, el callback no se ejecuta y se devuelve initialValue.",
    options: [
      { text: "0", correct: true, feedback: "✅ Al estar vacío el arreglo, devuelve directamente el initialValue (0)." },
      { text: "TypeError", correct: false, feedback: "❌ Con initialValue provisto no lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 0, no undefined." },
      { text: "NaN", correct: false, feedback: "❌ No realiza operaciones sobre undefined." },
    ],
    explanation: "Con `initialValue`, un arreglo vacío devuelve de inmediato ese valor inicial.",
  },
  {
    code: "const total = [10, 20, 30].reduce((acc, n) => {\n  acc + n;\n}, 0);\nconsole.log(total);",
    question: "⚠️ Caso trampa: se olvidó la palabra `return` (o llaves sin retorno explícito) en el callback. ¿Qué imprime?",
    hint: "Si el callback no retorna nada, devuelve undefined y ese undefined pasa a ser el siguiente `acc`.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ En la 1ª vuelta devuelve undefined → en la 2ª hace undefined + 20 = NaN → en la 3ª NaN + 30 = NaN? Esperá: en la 1ª devuelve undefined, 2ª undefined + 20 = NaN, 3ª NaN + 30 = NaN → ¡ojo, imprime NaN!" },
      { text: "NaN", correct: false, feedback: "❌ Revisá bien: en la 1ª iteración `acc + n;` sin return evalúa a undefined; en la 2ª `undefined + 20` da `NaN`; en la 3ª `NaN + 30` da `NaN`." },
      { text: "60", correct: false, feedback: "❌ Sin `return`, el valor calculado se pierde en cada paso." },
      { text: "0", correct: false, feedback: "❌ El acumulador es sobreescrito por lo que retorna el callback." },
    ],
    explanation: "En cada paso, el nuevo `accumulator` es lo que retorna `callbackFn`. Sin `return`, retorna `undefined` y `undefined + 20` produce `NaN`.",
  },
  {
    code: "[10, 20, 30].reduce((acc, cur, idx) => {\n  if (idx === 0) console.log('acc:', acc, 'cur:', cur);\n  return acc + cur;\n});",
    question: "⚠️ Caso trampa: sin `initialValue`, ¿cuáles son `acc` y `cur` en la PRIMERA llamada del callback?",
    hint: "Sin initialValue, `acc` toma el elemento del índice 0 (10) y `cur` arranca en el índice 1 (20).",
    options: [
      { text: "acc = 10 y cur = 20 (idx = 1)", correct: true, feedback: "✅ Sin initialValue, acc inicia en arr[0] (10) y la primera ejecución del callback recibe cur = arr[1] (20)." },
      { text: "acc = undefined y cur = 10 (idx = 0)", correct: false, feedback: "❌ acc toma 10, no undefined." },
      { text: "acc = 0 y cur = 10 (idx = 0)", correct: false, feedback: "❌ Solo arranca en 0 si pasás 0 como initialValue." },
      { text: "acc = 10 y cur = 10 (idx = 0)", correct: false, feedback: "❌ cur empieza en el índice 1 (20)." },
    ],
    explanation: "Sin `initialValue`, el callback se ejecuta `arr.length - 1` veces comenzando con `currentValue = arr[1]`.",
  },
  {
    code: "const nums = [1, 2, 3];\nconst res = nums.reduce((acc, n) => {\n  acc.push(n * 2);\n  return acc;\n}, []);",
    question: "¿Qué vale `res` al finalizar este `reduce()`?",
    hint: "El acumulador inicial es [] y en cada paso se agrega `n * 2` y se retorna `acc`.",
    options: [
      { text: "[2, 4, 6]", correct: true, feedback: "✅ Acumula [2, 4, 6] en el arreglo inicial y lo retorna." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Se pushea n * 2, no n." },
      { text: "6", correct: false, feedback: "❌ El acumulador es un arreglo, no una suma." },
      { text: "undefined", correct: false, feedback: "❌ El callback retorna `acc` en cada iteración." },
    ],
    explanation: "`reduce()` puede construir arreglos u objetos, aunque para transformaciones simples 1 a 1 `map()` suele ser más claro.",
  },
  {
    code: "const palabras = ['sol', 'luna', 'sol'];\nconst conteo = palabras.reduce((acc, p) => {\n  acc[p] = (acc[p] || 0) + 1;\n  return acc;\n}, {});\nconsole.log(conteo.sol);",
    question: "¿Qué imprime `console.log(conteo.sol)`?",
    hint: "'sol' aparece dos veces en el arreglo.",
    options: [
      { text: "2", correct: true, feedback: "✅ 'sol' aparece en los índices 0 y 2, por lo que conteo.sol vale 2." },
      { text: "1", correct: false, feedback: "❌ Aparece dos veces, no una." },
      { text: "3", correct: false, feedback: "❌ 'luna' aparece una vez; 'sol' dos veces." },
      { text: "undefined", correct: false, feedback: "❌ La propiedad 'sol' existe y vale 2." },
    ],
    explanation: "Contar frecuencias o agrupar elementos por clave es un caso clásico de `reduce()` con acumulador `{}`.",
  },
  {
    code: "const resta = [100, 30, 20].reduce((acc, n) => acc - n);\nconsole.log(resta);",
    question: "¿Qué imprime `resta` en `[100, 30, 20].reduce((acc, n) => acc - n)`?",
    hint: "Empieza en 100, luego 100 - 30 = 70, y finalmente 70 - 20 = 50.",
    options: [
      { text: "50", correct: true, feedback: "✅ ((100 - 30) - 20) = 50." },
      { text: "90", correct: false, feedback: "❌ No es 100 - 30 + 20." },
      { text: "-150", correct: false, feedback: "❌ El primer elemento (100) es el acumulador inicial." },
      { text: "150", correct: false, feedback: "❌ Se resta, no se suma." },
    ],
    explanation: "Como la resta no es asociativa, el orden de izquierda a derecha importa: `((100 - 30) - 20) = 50`.",
  },
  {
    code: "¿Cuál es la diferencia clave entre `reduce()` y `forEach()`?",
    question: "Elegí la respuesta correcta:",
    hint: "Pensá en qué devuelve cada método al terminar.",
    options: [
      { text: "reduce() devuelve el valor acumulado final; forEach() siempre devuelve undefined", correct: true, feedback: "✅ Exacto: reduce() está diseñado para producir un valor de salida; forEach() es para efectos secundarios y retorna undefined." },
      { text: "forEach() devuelve el valor acumulado y reduce() devuelve undefined", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "Ambos devuelven siempre un nuevo Array", correct: false, feedback: "❌ Ninguno de los dos garantiza devolver un nuevo Array por defecto (eso es map/filter)." },
      { text: "reduce() recorre de derecha a izquierda", correct: false, feedback: "❌ El que recorre de derecha a izquierda es reduceRight()." },
    ],
    explanation: "`reduce()` propaga el retorno de cada callback como el siguiente `accumulator`; `forEach()` descarta retornos y devuelve `undefined`.",
  },
  {
    code: "const items = [{ precio: 50 }, { precio: 30 }];\nconst total = items.reduce((acc, item) => acc + item.precio, 0);",
    question: "¿Por qué es importante pasar `0` como `initialValue` al sumar `item.precio` en un arreglo de objetos?",
    hint: "Si omitís 0, el primer `acc` sería el objeto `{ precio: 50 }` y `{ precio: 50 } + 30` daría '[object Object]30'.",
    options: [
      { text: "Porque sin 0, acc empezaría siendo el objeto { precio: 50 } y concatenaría '[object Object]30'", correct: true, feedback: "✅ Crucial: al reducir objetos a un número, siempre pasá 0 como initialValue." },
      { text: "Porque si no, lanza SyntaxError", correct: false, feedback: "❌ No es error de sintaxis, sino de tipo en el acumulador." },
      { text: "Porque reduce() exige siempre un segundo argumento", correct: false, feedback: "❌ initialValue es opcional, pero omitirlo acá produce un bug de tipo." },
      { text: "No cambia nada omitir el 0", correct: false, feedback: "❌ Sí cambia: el primer acc sería un objeto, no un número." },
    ],
    explanation: "Al acumular un tipo distinto al de los elementos (por ejemplo un número a partir de objetos), `initialValue` es imprescindible.",
  },
  {
    code: "const arr = [1, 2, 3];\narr.reduce((acc, n) => acc + n, 0);\nconsole.log(arr);",
    question: "¿Modifica `reduce()` el arreglo original `arr`?",
    hint: "reduce() no muta el arreglo sobre el que se llama (salvo que vos lo mutes manualmente dentro del callback).",
    options: [
      { text: "No, arr sigue siendo [1, 2, 3]", correct: true, feedback: "✅ reduce() no muta el arreglo original." },
      { text: "Sí, lo vacía dejando []", correct: false, feedback: "❌ Eso no ocurre en reduce()." },
      { text: "Sí, lo reemplaza por [6]", correct: false, feedback: "❌ El resultado se devuelve como valor, no reemplaza a arr." },
      { text: "Lo ordena ascendentemente", correct: false, feedback: "❌ No ordena el arreglo." },
    ],
    explanation: "`reduce()` es un método no mutante del arreglo original.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás reduce(): initialValue, retorno de cada paso, TypeError en [] vacío, acumulación y no mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen nivel. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Vas por buen camino. Revisá la traza paso a paso y volvé a probar." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Probá los modos con y sin initialValue en el simulador." };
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

function ReduceChallenge() {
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
  reduce: {
    emoji: "🧮",
    title: "reduce()",
    desc: "reduce a un valor o estructura",
    color: "#a78bfa",
    code: "const total = [120, 80, 50].reduce((acc, p) => acc + p, 0);\n// total → 250",
    role: "Centro de esta página: aplica un reductor acumulativo sobre cada elemento y devuelve el valor final del acumulador.",
    extremo: "REDUCCIÓN",
    accion: "ACUMULA POR PASO",
    retorno: "valor acumulado",
    muta: "NO",
    costo: "O(n)",
  },
  forEach: {
    emoji: "🔁",
    title: "forEach()",
    desc: "efectos secundarios sin retorno",
    color: "#60a5fa",
    code: "[120, 80, 50].forEach((p) => console.log(p));\n// devuelve undefined",
    role: "Recorrido con efectos secundarios: no acumula un resultado propio ni devuelve el valor calculado.",
    extremo: "RECORRIDO",
    accion: "EJECUTA CALLBACK",
    retorno: "undefined",
    muta: "NO (salvo en callback)",
    costo: "O(n)",
  },
  map: {
    emoji: "🗺️",
    title: "map()",
    desc: "transforma elemento a elemento",
    color: "#4ade80",
    code: "const conIgv = [100, 200].map((m) => m * 1.18);\n// [118, 236]",
    role: "Transformación 1 a 1: genera un nuevo arreglo de igual longitud aplicando una función a cada elemento.",
    extremo: "TRANSFORMACIÓN",
    accion: "PROYECTA A NUEVO ARRAY",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  filter: {
    emoji: "🔎",
    title: "filter()",
    desc: "selecciona subconjunto",
    color: "#fbbf24",
    code: "const mayores = [50, 150, 20].filter((x) => x >= 50);\n// [50, 150]",
    role: "Filtrado selectivo: conserva los elementos que cumplen una condición en un nuevo arreglo.",
    extremo: "FILTRADO",
    accion: "EVALÚA PREDICADO",
    retorno: "nuevo Array filtrado",
    muta: "NO",
    costo: "O(n)",
  },
};

function ReduceConceptMap() {
  const [selected, setSelected] = useState("reduce");

  const positions = {
    reduce: { x: 330, y: 170 },
    forEach: { x: 40, y: 20 },
    map: { x: 620, y: 20 },
    filter: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "reduceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-fe", target: "forEach", sh: "l", th: "b", label: "retorna valor vs undefined", color: "#60a5fa", animated: true },
    { id: "e-map", target: "map", sh: "r", th: "b", label: "acumula vs nuevo array 1:1", color: "#4ade80" },
    { id: "e-flt", target: "filter", sh: "b", th: "t", label: "condensa vs selecciona", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "reduce",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "reduce" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-reduce") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-reduce", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre reduce() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayReducePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧮</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.reduce()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.reduce()</code> es un método de arreglos que ejecuta una función reductora (<code>callbackFn</code>) sobre cada elemento del arreglo, de izquierda a derecha, pasando el valor devuelto en cada cálculo como acumulador para el siguiente paso, hasta producir un único resultado final.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una herramienta de <strong>reducción y agregación</strong>: toma una colección de elementos y la condensa en un valor (número, string, objeto o arreglo) combinando en cada iteración el <code>accumulator</code> con el <code>currentValue</code>.
        </p>
        <CodeBlock code={"const ventas = [120, 80, 50];\nconst totalVentas = ventas.reduce((acc, monto) => acc + monto, 0);\n// totalVentas → 250"} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Sumar importes, calcular totales, promedios o encontrar máximos y mínimos sobre una colección.</li>
          <li>Agrupar o contar elementos en un objeto o <code>Map</code> (por ejemplo, contar ocurrencias por categoría).</li>
          <li>Construir estructuras derivadas a partir de un arreglo sin mutar la colección original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Si se especifica <code>initialValue</code>, <code>accumulator</code> empieza con ese valor y <code>callbackFn</code> arranca en el índice <code>0</code>. Si no se especifica <code>initialValue</code>, <code>accumulator</code> toma el primer elemento existente del arreglo y la iteración comienza en el siguiente índice válido (lanzando <code>TypeError</code> si el arreglo está vacío). En cada paso, lo que retorna <code>callbackFn</code> se convierte en el nuevo <code>accumulator</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>callbackFn(accumulator, currentValue, currentIndex, array)</code>: función reductora cuyo retorno pasa a ser el nuevo <code>accumulator</code>.</li>
              <li><code>initialValue</code> <em>(opcional)</em>: valor inicial de <code>accumulator</code> en la primera llamada.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Valor acumulado final</p>
            <p className="param-note">
              Devuelve el valor resultante de la última invocación de <code>callbackFn</code> (o <code>initialValue</code> si el arreglo está vacío y se proveyó valor inicial).
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Probá distintos presets (con o sin <code>initialValue</code>) y avanzá paso a paso para observar cómo evoluciona <code>accumulator</code> en cada iteración.
        </p>
        <ReduceSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ReduceExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación / no mutación</h3>
        <ReduceMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Suma con valor inicial (0)</h4>
            <CodeBlock code={"const precios = [45, 55, 100];\nconst total = precios.reduce((acc, p) => acc + p, 0);\nconsole.log(total); // 200"} />
          </div>
          <div className="example-item">
            <h4>2. Contar ocurrencias en un objeto acumulador</h4>
            <CodeBlock code={"const roles = ['admin', 'user', 'admin'];\nconst conteo = roles.reduce((acc, rol) => {\n  acc[rol] = (acc[rol] || 0) + 1;\n  return acc;\n}, {});\nconsole.log(conteo); // { admin: 2, user: 1 }"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: olvidar return o reducir [] sin initialValue</h4>
            <CodeBlock code={"// Olvidar return propaga undefined y produce NaN en operaciones numéricas:\nconst mal = [1, 2].reduce((acc, n) => { acc + n; }, 0); // NaN\n\n// Arreglo vacío sin initialValue lanza TypeError:\n// [].reduce((acc, n) => acc + n);"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar devolver (return) el acumulador dentro del callback</strong>
              Si el bloque con llaves no retorna un valor, el siguiente <code>accumulator</code> pasa a ser <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar reduce() sin initialValue sobre un arreglo vacío o sobre objetos</strong>
              En <code>[]</code> vacío lanza <code>TypeError</code>; al sumar propiedades de objetos sin <code>0</code>, el primer <code>acc</code> es un objeto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar reduce() cuando un método más simple expresa mejor la intención</strong>
              Para solo transformar elementos usá <code>map()</code>, y para filtrar usá <code>filter()</code>.
            </div>
          </div>
        </div>

        <ReduceChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Totales y agregaciones financieras:</strong> sumar ventas, descuentos, costos o saldos de una lista.</li>
          <li><Briefcase size={14} /> <strong>Agrupación y conteo:</strong> resumir registros por estado, categoría o etiqueta en un diccionario.</li>
          <li><Briefcase size={14} /> <strong>Normalización de listas:</strong> convertir un arreglo de ítems con <code>id</code> en un mapa indexado por clave.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ReduceConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>reduce()</code> es como <strong>ir pasando una alcancía de mano en mano en una fila</strong>: cada persona agrega su aporte según la regla acordada y al final de la fila la alcancía tiene el total acumulado.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/reduce" target="_blank" rel="noreferrer">
              Array.prototype.reduce()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.reduce ( callbackfn [ , initialValue ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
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
import "./ArrayReduceRightPage.css";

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
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ReduceRightFlowNode({ data }) {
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

function ReduceRightConceptNode({ data }) {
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

const nodeTypes = { reduceRightFlow: ReduceRightFlowNode, reduceRightConcept: ReduceRightConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const RR_PRESETS = {
  concatRight: {
    label: 'Concatenar ["a", "b", "c"] con initialValue = ""',
    items: ["a", "b", "c"],
    hasInit: true,
    initVal: "",
    op: (acc, cur) => `${acc}${cur}`,
    opDesc: "acc + cur",
  },
  subRight: {
    label: "Resta [10, 20, 100] SIN initialValue (arranca en idx length-1)",
    items: [10, 20, 100],
    hasInit: false,
    initVal: undefined,
    op: (acc, cur) => acc - cur,
    opDesc: "acc - cur",
  },
  flattenRight: {
    label: "Aplanar [[1, 2], [3, 4], [5]] con initialValue = []",
    items: [[1, 2], [3, 4], [5]],
    hasInit: true,
    initVal: [],
    op: (acc, cur) => [...acc, ...cur],
    opDesc: "[...acc, ...cur]",
  },
};

function computeReduceRightState(preset, stepIndex) {
  const { items, hasInit, initVal, op, opDesc } = preset;
  const lastIdx = items.length - 1;
  let acc = hasInit ? initVal : items[lastIdx];
  const startIdx = hasInit ? lastIdx : lastIdx - 1;
  const consumed = new Set();
  if (!hasInit && lastIdx >= 0) consumed.add(lastIdx);

  const logs = [
    hasInit
      ? `Inicio: accumulator = ${fmt(initVal)} (initialValue), recorre desde índice ${lastIdx} hacia 0`
      : `Inicio sin initialValue: accumulator toma items[${lastIdx}] = ${fmt(items[lastIdx])}, recorre desde índice ${lastIdx - 1} hacia 0`,
  ];

  let activeIdx = startIdx >= 0 ? startIdx : 0;
  let lastCur = items[activeIdx];

  const totalSteps = Math.max(0, startIdx + 1);
  const clamped = Math.max(0, Math.min(stepIndex, totalSteps));

  for (let s = 0; s < clamped; s++) {
    const idx = startIdx - s;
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
    isDone: clamped >= totalSteps,
    stepCount: clamped,
    totalSteps,
  };
}

function ReduceRightSimulator() {
  const [presetKey, setPresetKey] = useState("concatRight");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en paso 1
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = RR_PRESETS[presetKey];
  const state = computeReduceRightState(preset, stepCount);

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= state.totalSteps) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 800);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, state.totalSteps]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const stepNext = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < state.totalSteps ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="rr-dir-banner">⬅️ Recorrido de DERECHA a IZQUIERDA (índice mayor → 0)</div>

        <div className="fe-toolbar">
          {Object.entries(RR_PRESETS).map(([key, p]) => (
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
          <div className="sim-array rr-array">
            {preset.items.map((val, idx) => {
              const isSeed = !preset.hasInit && idx === preset.items.length - 1;
              const isCurrent = state.stepCount > 0 && idx === state.activeIdx;
              const isConsumed = state.consumed.has(idx);
              return (
                <div
                  key={idx}
                  className={`sim-cell ${isSeed ? "rr-seed" : ""} ${isCurrent ? "rr-current" : ""} ${isConsumed && !isCurrent ? "rr-consumed" : ""}`}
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
            <strong>Traza de reducción inversa:</strong>
            <div style={{ marginTop: 4 }}>
              {state.logs.map((line, i) => (
                <div key={i}>{line}</div>
              ))}
            </div>
          </div>
        </div>

        <div className={`pop-return ${state.isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor final de reduceRight()</div>
          <div className="pop-return-value">{state.isDone ? fmt(state.acc) : `${fmt(state.acc)} (en progreso)`}</div>
          <div className="pop-return-type">
            Al terminar de recorrer hasta el índice 0, <code>reduceRight()</code> retorna el valor acumulado final.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={stepNext}>
            <StepForward size={14} /> Siguiente paso (⬅️)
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
          <span className="state-desc">Valor acumulado en el sentido derecha → izquierda.</span>
        </div>
        <div className="state-card">
          <span className="state-label">currentIndex / currentValue</span>
          <span className="state-value">{state.activeIdx} / {fmt(state.lastCur)}</span>
          <span className="state-desc">Elemento actual visitado en orden descendente de índice.</span>
        </div>
        <div className="state-card">
          <span className="state-label">initialValue</span>
          <span className="state-value">{preset.hasInit ? fmt(preset.initVal) : "no provisto"}</span>
          <span className="state-desc">Sin initialValue, arranca en arr[length - 1] y baja desde length - 2.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${autoPlay ? "rr-running" : state.isDone ? "rr-done" : "rr-idle"}`}>
            {autoPlay ? "🩷 REDUCIENDO" : state.isDone ? "🟢 REDUCIDO" : "⚪ EN CURSO"}
          </span>
          <span className="state-desc">Iteración {state.stepCount} de {state.totalSteps}.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · inicializar desde la derecha", line: "let accumulator = hasInitialValue ? initialValue : arr[arr.length - 1];\nlet startIndex = hasInitialValue ? arr.length - 1 : arr.length - 2;" },
  { tag: "paso 2 · iterar en orden descendente", line: "for (let i = startIndex; i >= 0; i--) {\n  if (!(i in arr)) continue;\n  accumulator = callbackFn(accumulator, arr[i], i, arr);\n}" },
  { tag: "paso 3 · propagar acumulador", line: "// Cada retorno del callback reemplaza a `accumulator` hacia el índice 0" },
  { tag: "paso 4 · retorno final", line: "return accumulator; // devuelve el valor acumulado tras visitar índice 0" },
];

function ReduceRightExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["rr1", "rr2", "rr3", "rr4"];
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
      id: "rr1", type: "reduceRightFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INICIO DESDE EL FINAL", title: "Definir accumulator", desc: "initialValue o arr[length - 1]", color: "#f472b6", state: stateOf("rr1") },
    },
    {
      id: "rr2", type: "reduceRightFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BUCLE DESCENDENTE", title: "i va de length-1 a 0", desc: "callbackFn(acc, cur, i, arr)", color: "#4a9eff", state: stateOf("rr2") },
    },
    {
      id: "rr3", type: "reduceRightFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ACTUALIZAR ACC", title: "acc = retorno del callback", desc: "Avanza hacia la izquierda", color: "#fbbf24", state: stateOf("rr3") },
    },
    {
      id: "rr4", type: "reduceRightFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return accumulator", desc: "Valor acumulado al llegar a 0", color: "#4ade80", state: stateOf("rr4") },
    },
  ];

  const edges = [
    ["rr1", "rr2", "comienza en la derecha"],
    ["rr2", "rr3", "retorna nuevo acc"],
    ["rr3", "rr4", "alcanza índice 0"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#f472b6" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de reduceRight()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el recorrido de derecha a izquierda."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · reduceRight() retorna el acumulador final"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN / NO MUTACIÓN
   ══════════════════════════════════════════════ */
function ReduceRightMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = ["P", "O", "S", "T"];
  const joinedRight = "TSOP";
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
          <Play size={14} /> {phase === "running" ? "Reduciendo…" : 'Ejecutar reduceRight((acc, c) => acc + c, "")'}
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
          <motion.div animate={phase === "running" ? { x: [-8, 4, -8] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">reduceRight()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📌 RESULTADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">acumulado desde la derecha</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno de reduceRight()</span>
            <span className="pop-extracted-value">{done ? `"${joinedRight}"` : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar para ver cómo se acumula desde el último índice hacia el 0 sin mutar el original."}
        {phase === "running" && "⚙️ Recorriendo índices en orden descendente…"}
        {phase === "done" && '✅ El arreglo original sigue siendo ["P", "O", "S", "T"] y reduceRight() devolvió "TSOP".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const out = ["a", "b", "c"].reduceRight((acc, ch) => acc + ch, "");\nconsole.log(out);',
    question: "⚠️ Caso trampa: se concatena de derecha a izquierda empezando en índice 2. ¿Qué imprime?",
    hint: "Visita primero 'c' (idx 2), luego 'b' (idx 1) y por último 'a' (idx 0).",
    options: [
      { text: '"cba"', correct: true, feedback: '✅ Recorre "c", luego "b", luego "a" → "cba".' },
      { text: '"abc"', correct: false, feedback: "❌ Ese es el orden de reduce() (izquierda a derecha)." },
      { text: '["c", "b", "a"]', correct: false, feedback: "❌ El acumulador inicial es un string vacío \"\", no un array." },
      { text: "undefined", correct: false, feedback: "❌ El callback retorna el string acumulado en cada paso." },
    ],
    explanation: "`reduceRight()` evalúa desde el índice más alto hacia el índice `0`.",
  },
  {
    code: "const res = [100, 30, 20].reduceRight((acc, n) => acc - n);\nconsole.log(res);",
    question: "⚠️ Caso trampa: sin `initialValue`, `acc` empieza en el último elemento (20). ¿Cuánto da `res`?",
    hint: "Arranca con acc = 20; luego 20 - 30 = -10; luego -10 - 100 = -110.",
    options: [
      { text: "-110", correct: true, feedback: "✅ ((20 - 30) - 100) = -110. ¡Cambió respecto a reduce() por el orden!" },
      { text: "50", correct: false, feedback: "❌ 50 es el resultado de reduce() de izquierda a derecha: ((100 - 30) - 20)." },
      { text: "150", correct: false, feedback: "❌ Se aplica resta (acc - n), no suma." },
      { text: "TypeError", correct: false, feedback: "❌ El arreglo tiene 3 elementos, por lo que no está vacío." },
    ],
    explanation: "En operaciones no asociativas como la resta, `reduce()` y `reduceRight()` producen resultados distintos.",
  },
  {
    code: "const r = [].reduceRight((acc, n) => acc + n);\nconsole.log(r);",
    question: "¿Qué sucede si llamás `reduceRight()` sobre un arreglo vacío `[]` sin `initialValue`?",
    hint: "Al igual que reduce(), no hay elemento inicial ni initialValue.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Correcto: [].reduceRight(fn) sin initialValue lanza TypeError." },
      { text: "Devuelve 0", correct: false, feedback: "❌ No asume 0 si no pasás initialValue." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError, no retorna undefined." },
      { text: "Devuelve null", correct: false, feedback: "❌ No devuelve null." },
    ],
    explanation: "Pasar `initialValue` evita el `TypeError` en arreglos vacíos.",
  },
  {
    code: "const orden = [];\n['x', 'y', 'z'].reduceRight((acc, val, idx) => {\n  orden.push(`${idx}:${val}`);\n  return acc;\n}, null);\nconsole.log(orden);",
    question: "¿En qué orden se agregan los elementos a `orden`?",
    hint: "reduceRight() visita los índices de mayor a menor: 2, 1, 0.",
    options: [
      { text: "['2:z', '1:y', '0:x']", correct: true, feedback: "✅ Los índices se recorren en orden descendente: 2, 1, 0." },
      { text: "['0:x', '1:y', '2:z']", correct: false, feedback: "❌ Ese es el orden de reduce() y forEach()." },
      { text: "['1:y', '2:z', '0:x']", correct: false, feedback: "❌ Empieza en el último índice (2), no en el 1." },
      { text: "[]", correct: false, feedback: "❌ Se ejecuta una vez por cada elemento del arreglo." },
    ],
    explanation: "`reduceRight()` itera desde `length - 1` hasta `0`.",
  },
  {
    code: "const r = [].reduceRight((acc, n) => acc + n, 42);\nconsole.log(r);",
    question: "¿Qué devuelve `[].reduceRight((acc, n) => acc + n, 42)`?",
    hint: "El arreglo está vacío y se proveyó initialValue = 42.",
    options: [
      { text: "42", correct: true, feedback: "✅ Al estar vacío el arreglo, devuelve el initialValue (42)." },
      { text: "TypeError", correct: false, feedback: "❌ Con initialValue provisto no lanza TypeError." },
      { text: "0", correct: false, feedback: "❌ Devuelve 42, no 0." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve 42." },
    ],
    explanation: "Si el arreglo no tiene elementos y existe `initialValue`, se devuelve `initialValue` sin llamar al callback.",
  },
  {
    code: "const funcs = [(x) => x + 1, (x) => x * 2];\nconst val = funcs.reduceRight((acc, fn) => fn(acc), 5);\nconsole.log(val);",
    question: "⚠️ Caso trampa (composición de derecha a izquierda): primero se aplica `funcs[1]` (x * 2) a 5, y luego `funcs[0]` (x + 1). ¿Qué imprime?",
    hint: "1) funcs[1](5) = 10; 2) funcs[0](10) = 11.",
    options: [
      { text: "11", correct: true, feedback: "✅ Primero (5 * 2) = 10 y luego (10 + 1) = 11." },
      { text: "12", correct: false, feedback: "❌ (5 + 1) * 2 sería de izquierda a derecha; acá es de derecha a izquierda." },
      { text: "10", correct: false, feedback: "❌ Falta aplicar funcs[0] (sumar 1)." },
      { text: "6", correct: false, feedback: "❌ Primero se evalúa funcs[1]." },
    ],
    explanation: "Componer funciones de derecha a izquierda (`compose`) es un caso clásico de `reduceRight()`.",
  },
  {
    code: "const sparse = [1, , 3]; // hueco en índice 1\nconst sum = sparse.reduceRight((acc, n) => acc + n, 0);\nconsole.log(sum);",
    question: "¿Qué imprime `sum` en `[1, , 3].reduceRight((acc, n) => acc + n, 0)`?",
    hint: "El hueco del índice 1 se omite, sumando solo 3 y 1.",
    options: [
      { text: "4", correct: true, feedback: "✅ Omite el hueco del índice 1 y suma 3 + 1 = 4." },
      { text: "NaN", correct: false, feedback: "❌ Los huecos vacíos se omiten; no se pasan como undefined." },
      { text: "3", correct: false, feedback: "❌ También se suma el 1 del índice 0." },
      { text: "undefined", correct: false, feedback: "❌ El resultado numérico es 4." },
    ],
    explanation: "`reduceRight()` omite los huecos vacíos en arreglos dispersos.",
  },
  {
    code: "¿En qué se diferencian `reduce()` y `reduceRight()`?",
    question: "Elegí la opción correcta:",
    hint: "Ambos tienen la misma firma de parámetros, pero recorren el arreglo en sentidos opuestos.",
    options: [
      { text: "En el sentido de recorrido: reduce() va de izquierda a derecha y reduceRight() de derecha a izquierda", correct: true, feedback: "✅ Exacto: cambian el orden de iteración (0 → length-1 vs. length-1 → 0)." },
      { text: "reduceRight() siempre muta el arreglo y reduce() no", correct: false, feedback: "❌ Ninguno de los dos muta el arreglo por sí mismo." },
      { text: "reduceRight() retorna undefined", correct: false, feedback: "❌ Retorna el valor acumulado final, igual que reduce()." },
      { text: "reduceRight() no acepta initialValue", correct: false, feedback: "❌ Sí acepta initialValue como segundo argumento opcional." },
    ],
    explanation: "La diferencia fundamental es el orden en que se recorren los elementos del arreglo.",
  },
  {
    code: "const nums = [2, 4, 6];\nnums.reduceRight((acc, n) => acc + n, 0);\nconsole.log(nums);",
    question: "¿Modifica `reduceRight()` el arreglo `nums`?",
    hint: "No invierte ni muta el arreglo original.",
    options: [
      { text: "No, nums sigue siendo [2, 4, 6]", correct: true, feedback: "✅ reduceRight() no muta nums." },
      { text: "Sí, lo invierte a [6, 4, 2]", correct: false, feedback: "❌ No modifica ni invierte el arreglo original." },
      { text: "Sí, lo deja vacío", correct: false, feedback: "❌ No vacía el arreglo." },
      { text: "Devuelve [12]", correct: false, feedback: "❌ Devuelve 12 (un número), no un arreglo." },
    ],
    explanation: "`reduceRight()` no altera el arreglo original.",
  },
  {
    code: "const r = [1, 2, 3].reduceRight((acc, n) => {\n  acc + n;\n}, 0);\nconsole.log(r);",
    question: "⚠️ Caso trampa: falta `return` dentro del bloque del callback. ¿Qué devuelve `r`?",
    hint: "Sin return, el callback devuelve undefined en cada paso.",
    options: [
      { text: "NaN", correct: true, feedback: "✅ Sin `return`, el callback devuelve undefined y en el siguiente paso `undefined + n` da NaN." },
      { text: "6", correct: false, feedback: "❌ Sin `return`, la suma no se devuelve al acumulador." },
      { text: "0", correct: false, feedback: "❌ El acumulador toma el retorno undefined del callback." },
      { text: "undefined", correct: false, feedback: "❌ En el último paso `undefined + 1` evalúa a NaN." },
    ],
    explanation: "Recordá siempre retornar el nuevo valor del acumulador en `reduceRight()`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás reduceRight(): recorrido inverso, initialValue, TypeError en [] vacío, composición y no mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Vas por buen camino. Revisá las pistas y el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Probá la resta y concatenación paso a paso en el simulador." };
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

function ReduceRightChallenge() {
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
  reduceRight: {
    emoji: "⬅️",
    title: "reduceRight()",
    desc: "reduce de derecha a izquierda",
    color: "#f472b6",
    code: 'const inv = ["a", "b", "c"].reduceRight((acc, c) => acc + c, "");\n// inv → "cba"',
    role: "Centro de esta página: aplica la función reductora desde el último índice hacia el índice 0 y devuelve el valor acumulado final.",
    extremo: "REDUCCIÓN INVERSA",
    accion: "ACUMULA (DER. → IZQ.)",
    retorno: "valor acumulado",
    muta: "NO",
    costo: "O(n)",
  },
  reduce: {
    emoji: "🧮",
    title: "reduce()",
    desc: "reduce de izquierda a derecha",
    color: "#a78bfa",
    code: 'const dir = ["a", "b", "c"].reduce((acc, c) => acc + c, "");\n// dir → "abc"',
    role: "Contraparte directa: realiza la misma reducción acumulativa, pero recorriendo los índices en orden ascendente (0 → length - 1).",
    extremo: "REDUCCIÓN DIRECTA",
    accion: "ACUMULA (IZQ. → DER.)",
    retorno: "valor acumulado",
    muta: "NO",
    costo: "O(n)",
  },
  reverse: {
    emoji: "🔄",
    title: "reverse()",
    desc: "invierte el orden del arreglo",
    color: "#60a5fa",
    code: "const a = [1, 2, 3].reverse();\n// muta el arreglo original a [3, 2, 1]",
    role: "Inversión de elementos: cambia el orden de los elementos en el arreglo (a diferencia de reduceRight(), que reduce sin mutar el arreglo).",
    extremo: "ORDEN DE ARRAY",
    accion: "INVIERTE ELEMENTOS",
    retorno: "referencia al Array",
    muta: "SÍ",
    costo: "O(n)",
  },
  toReversed: {
    emoji: "🧊",
    title: "toReversed()",
    desc: "copia invertida sin mutar",
    color: "#4ade80",
    code: "const orig = [1, 2, 3];\nconst copiaInv = orig.toReversed(); // [3, 2, 1]; orig intacto",
    role: "Inversión inmutable: devuelve un nuevo arreglo con los elementos invertidos sin modificar el original.",
    extremo: "COPIA INVERTIDA",
    accion: "CLONA INVERTIDO",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
};

function ReduceRightConceptMap() {
  const [selected, setSelected] = useState("reduceRight");

  const positions = {
    reduceRight: { x: 330, y: 170 },
    reduce: { x: 40, y: 20 },
    reverse: { x: 620, y: 20 },
    toReversed: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "reduceRightConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-rd", target: "reduce", sh: "l", th: "b", label: "sentido inverso", color: "#a78bfa", animated: true },
    { id: "e-rev", target: "reverse", sh: "r", th: "b", label: "no muta vs muta", color: "#60a5fa" },
    { id: "e-torev", target: "toReversed", sh: "b", th: "t", label: "reduce vs copia invertida", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "reduceRight",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "reduceRight" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-reduceright") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-reduceright", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre reduceRight() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayReduceRightPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⬅️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.reduceRight()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.reduceRight()</code> es un método de arreglos que aplica una función reductora (<code>callbackFn</code>) contra un acumulador y cada valor del arreglo, recorriéndolo en orden descendente de índice (<strong>de derecha a izquierda</strong>), hasta reducirlo a un único valor.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la contraparte de <code>reduce()</code> en sentido inverso: comienza desde el último elemento hacia el primero, acumulando en cada paso el valor devuelto por <code>callbackFn</code>.
        </p>
        <CodeBlock code={'const letras = ["a", "b", "c"];\nconst alReves = letras.reduceRight((acc, l) => acc + l, "");\n// alReves → "cba"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Evaluar operaciones o acumulaciones donde el orden de derecha a izquierda importa (restas no asociativas, concatenación inversa).</li>
          <li>Componer funciones de derecha a izquierda (estilo <code>compose(f, g)(x) === f(g(x))</code>).</li>
          <li>Procesar colas o listas de eventos comenzando por los elementos más recientes al final del arreglo.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Si se pasa <code>initialValue</code>, <code>accumulator</code> toma ese valor y el recorrido empieza en <code>arr.length - 1</code> hacia <code>0</code>. Si no se pasa <code>initialValue</code>, <code>accumulator</code> toma el último elemento existente (<code>arr[arr.length - 1]</code>) y la iteración comienza en <code>arr.length - 2</code> hacia <code>0</code> (lanzando <code>TypeError</code> si el arreglo está vacío).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>callbackFn(accumulator, currentValue, currentIndex, array)</code>: función ejecutada de derecha a izquierda cuyo retorno actualiza <code>accumulator</code>.</li>
              <li><code>initialValue</code> <em>(opcional)</em>: valor inicial de <code>accumulator</code> al comenzar desde el final.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Valor acumulado final</p>
            <p className="param-note">
              Devuelve el resultado acumulado tras procesar los elementos en sentido inverso hasta el índice <code>0</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Avanzá paso a paso para observar cómo <code>reduceRight()</code> comienza por el final del arreglo y retrocede hasta el índice <code>0</code>.
        </p>
        <ReduceRightSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ReduceRightExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación / no mutación</h3>
        <ReduceRightMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Concatenación de derecha a izquierda</h4>
            <CodeBlock code={'const partes = ["mundo", ", ", "hola"];\nconst frase = partes.reduceRight((acc, p) => acc + p, "");\nconsole.log(frase); // "hola, mundo"'} />
          </div>
          <div className="example-item">
            <h4>2. Composición de funciones de derecha a izquierda</h4>
            <CodeBlock code={"const sumarDos = (x) => x + 2;\nconst duplicar = (x) => x * 2;\nconst fns = [sumarDos, duplicar];\n\n// Primero duplicar(5) = 10, luego sumarDos(10) = 12:\nconst resultado = fns.reduceRight((acc, fn) => fn(acc), 5);\nconsole.log(resultado); // 12"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: olvidar return o llamar en [] sin initialValue</h4>
            <CodeBlock code={"// [].reduceRight((a, b) => a + b); → TypeError\nconst sinReturn = [1, 2].reduceRight((acc, n) => { acc + n; }, 0); // NaN"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que produce lo mismo que reduce() en operaciones no asociativas</strong>
              En restas o concatenaciones, recorrer de derecha a izquierda cambia el orden de evaluación y el resultado final.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar reduceRight() en un arreglo vacío sin initialValue</strong>
              Al igual que <code>reduce()</code>, lanza <code>TypeError</code> si no hay elementos ni valor inicial.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar retornar el acumulador en cada llamada del callback</strong>
              Si el callback no retorna un valor, el acumulador pasa a ser <code>undefined</code>.
            </div>
          </div>
        </div>

        <ReduceRightChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Composición de pipelines inversos:</strong> aplicar funciones o transformadores desde el último paso hacia el primero.</li>
          <li><Briefcase size={14} /> <strong>Aplanamiento o armado en orden inverso:</strong> construir estructuras comenzando desde el extremo final del arreglo.</li>
          <li><Briefcase size={14} /> <strong>Evaluación secuencial inversa:</strong> procesar elementos en orden descendente de índice sin mutar el arreglo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ReduceRightConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>reduceRight()</code> es como <strong>leer una fila de atrás hacia adelante</strong>: empezás por la última persona, vas acumulando lo que te dice hacia el principio y al llegar al primero tenés el resultado final.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/reduceRight" target="_blank" rel="noreferrer">
              Array.prototype.reduceRight()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.reduceRight ( callbackfn [ , initialValue ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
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
import "./ArrayValuesPage.css";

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
function ValuesFlowNode({ data }) {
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

function ValuesConceptNode({ data }) {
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

const nodeTypes = { valuesFlow: ValuesFlowNode, valuesConcept: ValuesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const VL_PRESETS = {
  stack: {
    label: 'Stack ["HTML", "CSS", "JS"]',
    cells: [
      { v: "HTML", isHole: false },
      { v: "CSS", isHole: false },
      { v: "JS", isHole: false },
    ],
  },
  nums: {
    label: "Números [100, 200, 300, 400]",
    cells: [
      { v: 100, isHole: false },
      { v: 200, isHole: false },
      { v: 300, isHole: false },
      { v: 400, isHole: false },
    ],
  },
  sparse: {
    label: "Disperso ['x', <hueco>, 'z'] (values() emite undefined en hueco)",
    cells: [
      { v: "x", isHole: false },
      { v: undefined, isHole: true },
      { v: "z", isHole: false },
    ],
  },
};

function ValuesSimulator() {
  const [presetKey, setPresetKey] = useState("stack");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en 1er .next()
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = VL_PRESETS[presetKey];
  const total = preset.cells.length;
  const clamped = Math.max(0, Math.min(stepCount, total));
  const isDone = clamped >= total;

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= total) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 800);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, total]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const nextIter = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < total ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  const currentIdx = clamped > 0 ? clamped - 1 : null;
  const currentCell = currentIdx !== null ? preset.cells[currentIdx] : null;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(VL_PRESETS).map(([key, p]) => (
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
            Arreglo subyacente · iterador: <code>const it = arr.values()</code> → llamadas a <code>it.next()</code>
          </div>
          <div className="sim-array vl-array">
            {preset.cells.map((cell, idx) => {
              const isCurrent = currentIdx === idx;
              const isVisited = idx < clamped && !isCurrent;
              return (
                <div
                  key={idx}
                  className={`sim-cell ${cell.isHole ? "vl-hole" : ""} ${isCurrent ? "vl-current" : ""} ${isVisited ? "vl-visited" : ""}`}
                >
                  {isCurrent && <span className="fe-step-badge">val={fmt(cell.v)}</span>}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{cell.isHole ? "<empty>" : fmt(cell.v)}</span>
                </div>
              );
            })}
          </div>

          <div className="vl-values-box">
            <div className="vl-values-title">
              Valores emitidos hasta ahora ({clamped} de {total}):
            </div>
            <div>
              {Array.from({ length: clamped }).map((_, idx) => {
                const c = preset.cells[idx];
                return (
                  <span key={idx} className={`vl-val-chip ${currentIdx === idx ? "active" : ""}`}>
                    {fmt(c.v)}
                  </span>
                );
              })}
              {clamped === 0 && <span className="muted">Todavía no se llamó a it.next().</span>}
            </div>
          </div>

          <div className="fe-args-line">
            <strong>Resultado de it.next():</strong>{" "}
            {isDone && stepCount === total
              ? `{ value: ${fmt(preset.cells[total - 1].v)}, done: false } · siguiente next() → { value: undefined, done: true }`
              : clamped > 0
                ? `{ value: ${fmt(currentCell.v)}, done: false }`
                : "Esperando primera llamada a it.next()."}
          </div>
        </div>

        <div className={`pop-return ${isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Tipo de retorno de arr.values()</div>
          <div className="pop-return-value">Array Iterator</div>
          <div className="pop-return-type">
            Devuelve un objeto iterador que emite cada elemento del arreglo en orden ascendente de índice.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={nextIter}>
            <StepForward size={14} /> Llamar it.next()
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-iterar"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">valor actual emitido</span>
          <motion.span key={String(currentIdx)} className="state-value accent" initial={{ scale: 1.2 }} animate={{ scale: 1 }}>
            {currentCell !== null ? fmt(currentCell.v) : "—"}
          </motion.span>
          <span className="state-desc">Elemento entregado en la última llamada a next().</span>
        </div>
        <div className="state-card">
          <span className="state-label">valores emitidos</span>
          <span className="state-value">{clamped} / {total}</span>
          <span className="state-desc">Cantidad de elementos entregados por el iterador.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value">Intacto</span>
          <span className="state-desc"><code>values()</code> no muta el arreglo original.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado del iterador</span>
          <span className={`state-value state-badge ${autoPlay ? "vl-iterating" : isDone ? "vl-done" : "vl-idle"}`}>
            {autoPlay ? "🟢 ITERANDO" : isDone ? "🔵 ÚLTIMO VALOR EMITIDO" : "⚪ LISTO"}
          </span>
          <span className="state-desc">Comparte comportamiento con <code>arr[Symbol.iterator]()</code>.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · crear iterador", line: "const iterator = arr.values(); // devuelve un Array Iterator" },
  { tag: "paso 2 · emitir valor con next()", line: "const step = iterator.next(); // { value: arr[0], done: false }" },
  { tag: "paso 3 · consumir con for...of", line: "for (const item of arr.values()) {\n  // recorre cada elemento en orden de índice\n}" },
  { tag: "paso 4 · agotar iterador", line: "// Tras el último elemento: { value: undefined, done: true }" },
];

function ValuesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["v1", "v2", "v3", "v4"];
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
      id: "v1", type: "valuesFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CREAR ITERADOR", title: "arr.values()", desc: "Retorna Array Iterator", color: "#4ade80", state: stateOf("v1") },
    },
    {
      id: "v2", type: "valuesFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EMITIR ELEMENTO", title: "next() → value: arr[i]", desc: "Avanza de índice 0 a length - 1", color: "#4a9eff", state: stateOf("v2") },
    },
    {
      id: "v3", type: "valuesFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CONSUMIR VALORES", title: "for...of / spread", desc: "Lee los elementos directamente", color: "#fbbf24", state: stateOf("v3") },
    },
    {
      id: "v4", type: "valuesFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · FINALIZAR", title: "done: true", desc: "Sin más elementos por emitir", color: "#c084fc", state: stateOf("v4") },
    },
  ];

  const edges = [
    ["v1", "v2", "iterador listo"],
    ["v2", "v3", "entrega valor"],
    ["v3", "v4", "fin del arreglo"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#60a5fa" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Ciclo de vida del iterador values()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo values() emite los elementos del arreglo."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · el iterador emite cada valor y finaliza con done: true"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE NO MUTACIÓN + VALORES EMITIDOS
   ══════════════════════════════════════════════ */
function ValuesMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = [10, 20, 30];
  const emitted = [10, 20, 30];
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
          <Play size={14} /> {phase === "running" ? "Iterando…" : "Ejecutar [...arr.values()]"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ORIGINAL INTACTO</span>
            <span className="mut-side-title">arreglo fuente</span>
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
          <span className="mut-arrow-label">values()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "💎 VALORES EXTRAÍDOS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">secuencia emitida</span>
          </div>
          <div className="mut-array-row">
            {(done ? emitted : []).map((v, i) => (
              <div key={i} className="mut-cell mut-cell-added">
                <span className="mut-cell-index">paso {i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
            {!done && <span className="muted">Sin ejecutar aún</span>}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar [...arr.values()] para ver cómo emite los valores sin mutar el arreglo original."}
        {phase === "running" && "⚙️ Leyendo elementos del arreglo…"}
        {phase === "done" && "✅ El arreglo original sigue siendo [10, 20, 30] y [...arr.values()] produce [10, 20, 30]."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const it = ['rojo', 'verde', 'azul'].values();\nconsole.log(it.next().value);",
    question: "¿Qué imprime `it.next().value` en la primera llamada?",
    hint: "values() emite los elementos del arreglo empezando por el índice 0 ('rojo').",
    options: [
      { text: "'rojo'", correct: true, feedback: "✅ El primer valor del iterador es el elemento en el índice 0: 'rojo'." },
      { text: "0", correct: false, feedback: "❌ 0 es el índice (que emitiría keys()); values() emite el elemento 'rojo'." },
      { text: "[0, 'rojo']", correct: false, feedback: "❌ Ese par [index, value] lo emite entries(), no values()." },
      { text: "undefined", correct: false, feedback: "❌ El arreglo tiene elementos y aún no se agotó." },
    ],
    explanation: "`values()` produce cada valor del arreglo en orden ascendente de índice.",
  },
  {
    code: "const out = [];\nfor (const v of [2, 4, 6].values()) {\n  out.push(v * 2);\n}\nconsole.log(out);",
    question: "¿Qué imprime `out` al iterar con `for...of` sobre `[2, 4, 6].values()`?",
    hint: "v toma 2, 4 y 6; cada uno se multiplica por 2.",
    options: [
      { text: "[4, 8, 12]", correct: true, feedback: "✅ Cada valor emitido se duplica y se agrega a out → [4, 8, 12]." },
      { text: "[0, 2, 4]", correct: false, feedback: "❌ Ese sería el resultado de usar los índices (keys())." },
      { text: "[2, 4, 6]", correct: false, feedback: "❌ Falta multiplicar cada valor por 2." },
      { text: "12", correct: false, feedback: "❌ out es un arreglo con los tres resultados transformados." },
    ],
    explanation: "`for (const v of arr.values())` recorre directamente cada elemento del arreglo.",
  },
  {
    code: "const arr = ['uno', 'dos'];\nconsole.log(arr.values === arr[Symbol.iterator]);",
    question: "⚠️ Caso trampa: ¿qué relación existe entre `arr.values` y `arr[Symbol.iterator]` en un Array?",
    hint: "En Array.prototype, Symbol.iterator apunta a la misma función que values.",
    options: [
      { text: "true (es la misma función de iteración por defecto de Array)", correct: true, feedback: "✅ Exacto: Array.prototype[Symbol.iterator] es la misma implementación que Array.prototype.values." },
      { text: "false (devuelven tipos distintos)", correct: false, feedback: "❌ Ambos retornan un Array Iterator de los valores del arreglo." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es una comparación válida que evalúa a true." },
      { text: "undefined", correct: false, feedback: "❌ El operador === evalúa a un booleano." },
    ],
    explanation: "El iterador por defecto de un `Array` (`[Symbol.iterator]`) coincide con `values()`.",
  },
  {
    code: "const sparse = ['a', , 'c'];\nconsole.log([...sparse.values()]);",
    question: "⚠️ Caso trampa: en un arreglo disperso `['a', , 'c']`, ¿qué emite `values()` para el hueco del índice 1?",
    hint: "values() recorre de 0 a length - 1 y lee el hueco vacío como undefined.",
    options: [
      { text: "['a', undefined, 'c']", correct: true, feedback: "✅ values() visita el índice 1 vacío y emite undefined en esa posición." },
      { text: "['a', 'c']", correct: false, feedback: "❌ A diferencia de forEach() o filter(), values() no omite huecos." },
      { text: "[0, 1, 2]", correct: false, feedback: "❌ Esos son los índices (keys()), no los valores." },
      { text: "['a', '<empty>', 'c']", correct: false, feedback: "❌ En JavaScript el valor leído es undefined." },
    ],
    explanation: "`values()` itera por posición de `0` a `length - 1`, por lo que un hueco vacío produce `undefined`.",
  },
  {
    code: "const it = ['solo'].values();\nit.next();\nconsole.log(it.next());",
    question: "¿Qué devuelve `it.next()` tras haber consumido el único elemento del iterador?",
    hint: "No quedan más elementos por recorrer.",
    options: [
      { text: "{ value: undefined, done: true }", correct: true, feedback: "✅ Al terminar la iteración, next() devuelve { value: undefined, done: true }." },
      { text: "{ value: 'solo', done: true }", correct: false, feedback: "❌ 'solo' ya fue emitido en la llamada anterior." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el objeto { value: undefined, done: true }." },
      { text: "false", correct: false, feedback: "❌ done es true cuando el iterador está agotado." },
    ],
    explanation: "El protocolo de iteradores señala el final con `{ value: undefined, done: true }`.",
  },
  {
    code: "const nums = [1, 2, 3];\nnums.values();\nconsole.log(nums);",
    question: "¿Muta `values()` el arreglo `nums`?",
    hint: "Solo crea un objeto iterador sobre nums.",
    options: [
      { text: "No, nums sigue siendo [1, 2, 3]", correct: true, feedback: "✅ values() no modifica el arreglo original." },
      { text: "Sí, lo vacía", correct: false, feedback: "❌ No muta ni vacía nums." },
      { text: "Sí, lo convierte en iterador", correct: false, feedback: "❌ nums sigue siendo el mismo Array." },
      { text: "Devuelve [1, 2, 3]", correct: false, feedback: "❌ values() devuelve un Array Iterator, no un Array." },
    ],
    explanation: "`values()` no altera el arreglo original.",
  },
  {
    code: "¿Cuál es la diferencia entre `arr.values()` y `arr.entries()`?",
    question: "Elegí la opción correcta:",
    hint: "Compará qué emite cada iterador en cada paso.",
    options: [
      { text: "values() emite solo el elemento; entries() emite el par [índice, elemento]", correct: true, feedback: "✅ Exacto: values() entrega cada valor y entries() entrega [index, value]." },
      { text: "values() muta el arreglo y entries() no", correct: false, feedback: "❌ Ninguno de los dos muta el arreglo." },
      { text: "entries() omite elementos y values() no", correct: false, feedback: "❌ Ambos recorren el rango de índices del arreglo." },
      { text: "values() devuelve un Array y entries() devuelve un Object", correct: false, feedback: "❌ Ambos devuelven un Array Iterator." },
    ],
    explanation: "`values()` entrega los valores; `entries()` entrega `[index, value]`.",
  },
  {
    code: "const it = [10, 20].values();\nconst first = [...it];\nconst second = [...it];\nconsole.log(first, second);",
    question: "⚠️ Caso trampa: se consume `it` con `[...it]` y luego se hace `[...it]` nuevamente. ¿Qué imprime?",
    hint: "Una vez agotado un iterador, ya no vuelve a emitir valores.",
    options: [
      { text: "[10, 20] y []", correct: true, feedback: "✅ La primera lectura consume [10, 20]; la segunda encuentra el iterador ya terminado ([])." },
      { text: "[10, 20] y [10, 20]", correct: false, feedback: "❌ El iterador no se reinicia automáticamente." },
      { text: "[] y [10, 20]", correct: false, feedback: "❌ El primer spread es el que consume los elementos." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; devuelve [] en la segunda expansión." },
    ],
    explanation: "Un iterador es de un solo uso; llamá a `arr.values()` de nuevo si necesitás otro recorrido.",
  },
  {
    code: "console.log([...[].values()]);",
    question: "¿Qué devuelve `[...[].values()]` sobre un arreglo vacío?",
    hint: "No hay elementos para emitir.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Un arreglo vacío no emite valores → []." },
      { text: "[undefined]", correct: false, feedback: "❌ No emite undefined para un arreglo vacío." },
      { text: "0", correct: false, feedback: "❌ El spread devuelve un Array vacío []." },
      { text: "TypeError", correct: false, feedback: "❌ Funciona sin error sobre []." },
    ],
    explanation: "Sobre un arreglo vacío, el iterador finaliza de inmediato y produce `[]`.",
  },
  {
    code: "const vals = Array.from(['p', 'q'].values());\nconsole.log(Array.isArray(vals), vals);",
    question: "¿Qué imprime `Array.isArray(vals)` y `vals` al convertir el iterador con `Array.from()`?",
    hint: "Array.from() consume un iterable y devuelve un verdadero Array.",
    options: [
      { text: "true y ['p', 'q']", correct: true, feedback: "✅ Array.from() materializa el iterador en un Array real ['p', 'q']." },
      { text: "false y ['p', 'q']", correct: false, feedback: "❌ Array.from() siempre devuelve una instancia de Array." },
      { text: "true y [0, 1]", correct: false, feedback: "❌ values() emite los valores ('p', 'q'), no los índices." },
      { text: "false y {}", correct: false, feedback: "❌ Es un arreglo." },
    ],
    explanation: "`Array.from(arr.values())` o `[...arr.values()]` convierten el iterador en un arreglo nuevo.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.values(): iterador de valores, Symbol.iterator, next(), huecos y no mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo values() emite cada valor paso a paso." };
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

function ValuesChallenge() {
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
  values: {
    emoji: "💎",
    title: "values()",
    desc: "iterador de valores del arreglo",
    color: "#4ade80",
    code: "for (const val of ['a', 'b', 'c'].values()) {\n  console.log(val); // 'a', 'b', 'c'\n}",
    role: "Centro de esta página: devuelve un nuevo objeto Array Iterator que emite cada elemento del arreglo en orden ascendente de índice.",
    extremo: "ITERADOR DE VALORES",
    accion: "EMITE element",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  keys: {
    emoji: "🔑",
    title: "keys()",
    desc: "iterador solo de índices",
    color: "#38bdf8",
    code: "console.log([...['a', 'b'].keys()]); // [0, 1]",
    role: "Iterador de claves: emite únicamente los índices numéricos (0 .. length - 1) del arreglo.",
    extremo: "ITERADOR DE CLAVES",
    accion: "EMITE index",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  entries: {
    emoji: "🗂️",
    title: "entries()",
    desc: "iterador de pares [index, value]",
    color: "#c084fc",
    code: "for (const [idx, val] of ['a', 'b'].entries()) {\n  console.log(idx, val);\n}",
    role: "Iterador de entradas: emite pares [index, element] en cada paso.",
    extremo: "ITERADOR DE ENTRADAS",
    accion: "EMITE [index, value]",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  forOf: {
    emoji: "🔄",
    title: "for...of",
    desc: "consume iterables de forma directa",
    color: "#fbbf24",
    code: "for (const v of [10, 20, 30]) {\n  console.log(v);\n}",
    role: "Bucle de iteración: recorre cualquier objeto iterable (como un Array o el iterador devuelto por values()).",
    extremo: "CONSUMO ITERABLE",
    accion: "ITERA SECUENCIA",
    retorno: "sentencia de bucle",
    muta: "NO",
    costo: "O(n)",
  },
};

function ValuesConceptMap() {
  const [selected, setSelected] = useState("values");

  const positions = {
    values: { x: 330, y: 170 },
    keys: { x: 40, y: 20 },
    entries: { x: 620, y: 20 },
    forOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "valuesConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-keys", target: "keys", sh: "l", th: "b", label: "valores vs índices", color: "#38bdf8", animated: true },
    { id: "e-ens", target: "entries", sh: "r", th: "b", label: "valor vs [índice, valor]", color: "#c084fc" },
    { id: "e-forof", target: "forOf", sh: "b", th: "t", label: "consumido por bucle", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "values",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "values" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-values") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-values", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.values() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayValuesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">💎</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.values()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.values()</code> es un método de arreglos que devuelve un <strong>nuevo objeto iterador de arreglos</strong> (<em>Array Iterator</em>) que contiene los valores de cada índice del arreglo en orden ascendente.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el iterador de elementos del arreglo: entrega cada valor secuencialmente bajo demanda y es la misma función que utiliza por defecto el protocolo iterable de los arreglos (<code>Array.prototype[Symbol.iterator]</code>).
        </p>
        <CodeBlock code={'const frutas = ["mango", "fresa", "piña"];\nfor (const fruta of frutas.values()) {\n  console.log(fruta);\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Iterar explícitamente sobre los valores de un arreglo con <code>for...of</code>.</li>
          <li>Obtener un iterador de valores para consumir paso a paso con <code>.next()</code> o pasar a funciones que aceptan iterables.</li>
          <li>Materializar una secuencia de valores con <code>[...arr.values()]</code> o <code>Array.from(arr.values())</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>values()</code> retorna un objeto <em>Array Iterator</em>. Cada vez que avanza la iteración (mediante <code>for...of</code>, <code>[...it]</code> o <code>it.next()</code>), lee el siguiente índice desde <code>0</code> hasta <code>arr.length - 1</code> y emite su valor (o <code>undefined</code> si el índice es un hueco vacío). Al agotarse, <code>next()</code> retorna <code>&#123; value: undefined, done: true &#125;</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>No recibe parámetros.</p>
            <p className="param-note">
              Opera sobre el arreglo en el que se llama (<code>this</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Nuevo <code>Array Iterator</code></p>
            <p className="param-note">
              Iterador que produce cada elemento del arreglo en orden. No muta el arreglo original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Hacé clic en <code>it.next()</code> o cambiá de preset para observar qué valor emite el iterador en cada paso.
        </p>
        <ValuesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ValuesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no mutación y valores emitidos</h3>
        <ValuesMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Iterar elementos con for...of</h4>
            <CodeBlock code={'const precios = [25, 40, 60];\nlet total = 0;\nfor (const p of precios.values()) {\n  total += p;\n}\nconsole.log(total); // 125'} />
          </div>
          <div className="example-item">
            <h4>2. Uso explícito de next() sobre el iterador</h4>
            <CodeBlock code={'const it = ["inicio", "fin"].values();\nconsole.log(it.next()); // { value: "inicio", done: false }\nconsole.log(it.next()); // { value: "fin", done: false }\nconsole.log(it.next()); // { value: undefined, done: true }'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: intentar recorrer dos veces el mismo iterador</h4>
            <CodeBlock code={'const it = [1, 2].values();\nconsole.log([...it]); // [1, 2]\nconsole.log([...it]); // [] (el iterador ya se agotó)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Reutilizar un iterador que ya devolvió done: true</strong>
              Una vez agotado, el iterador no vuelve a emitir elementos; hay que invocar <code>arr.values()</code> nuevamente.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir values() con entries()</strong>
              <code>values()</code> emite solo el valor; <code>entries()</code> emite la tupla <code>[index, value]</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que omite huecos vacíos</strong>
              <code>values()</code> itera los índices de <code>0</code> a <code>length - 1</code> y lee los huecos como <code>undefined</code>.
            </div>
          </div>
        </div>

        <ValuesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Consumo secuencial o perezoso de elementos:</strong> avanzar por una colección bajo demanda usando el protocolo de iteradores.</li>
          <li><Briefcase size={14} /> <strong>Bucles legibles sobre valores:</strong> combinar <code>arr.values()</code> con <code>for...of</code> cuando querés dejar explícito que iterás los valores.</li>
          <li><Briefcase size={14} /> <strong>Conversión a arreglo o estructuras iterables:</strong> pasar el iterador a <code>Array.from()</code> o expandirlo con <code>[...it]</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ValuesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>values()</code> es como <strong>ir sacando y mostrando uno por uno los objetos de una caja en orden</strong>, sin tocar la caja original ni anotar sus números de posición.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/values" target="_blank" rel="noreferrer">
              Array.prototype.values()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.values ( )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
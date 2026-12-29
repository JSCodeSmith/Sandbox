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
import "./ArraySlicePage.css";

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
function SliceFlowNode({ data }) {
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

function SliceConceptNode({ data }) {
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

const nodeTypes = { sliceFlow: SliceFlowNode, sliceConcept: SliceConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const BASE_ITEMS = ["A", "B", "C", "D", "E"];

function normalizeBounds(len, startRaw, endRaw) {
  const sNum = startRaw === "" || startRaw === undefined ? 0 : Math.trunc(Number(startRaw) || 0);
  const normStart = sNum < 0 ? Math.max(len + sNum, 0) : Math.min(sNum, len);

  let normEnd = len;
  if (endRaw !== "" && endRaw !== undefined) {
    const eNum = Math.trunc(Number(endRaw) || 0);
    normEnd = eNum < 0 ? Math.max(len + eNum, 0) : Math.min(eNum, len);
  }

  return { normStart, normEnd };
}

function SliceSimulator() {
  const [startInput, setStartInput] = useState("1");
  const [endInput, setEndInput] = useState("4");

  const { normStart, normEnd } = normalizeBounds(BASE_ITEMS.length, startInput, endInput);
  const sliced = normEnd > normStart ? BASE_ITEMS.slice(normStart, normEnd) : [];

  const applyPreset = (s, e) => {
    setStartInput(s);
    setEndInput(e);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button className={`fe-pill-btn ${startInput === "1" && endInput === "4" ? "active" : ""}`} onClick={() => applyPreset("1", "4")}>
            slice(1, 4) → índices 1..3
          </button>
          <button className={`fe-pill-btn ${startInput === "-2" && endInput === "" ? "active" : ""}`} onClick={() => applyPreset("-2", "")}>
            slice(-2) → últimos 2
          </button>
          <button className={`fe-pill-btn ${startInput === "0" && endInput === "" ? "active" : ""}`} onClick={() => applyPreset("0", "")}>
            slice() → copia superficial
          </button>
          <button className={`fe-pill-btn ${startInput === "3" && endInput === "1" ? "active" : ""}`} onClick={() => applyPreset("3", "1")}>
            slice(3, 1) → start &gt; end ([])
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (longitud {BASE_ITEMS.length}) · rango efectivo: <code>[{normStart}, {normEnd})</code> (<code>end</code> excluido)
          </div>
          <div className="sim-array sl-array">
            {BASE_ITEMS.map((val, idx) => {
              const isInRange = normEnd > normStart && idx >= normStart && idx < normEnd;
              return (
                <div
                  key={idx}
                  className={`sim-cell ${isInRange ? "sl-selected" : "sl-outside"}`}
                >
                  {isInRange && <span className="fe-step-badge">copiado</span>}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{fmt(val)}</span>
                </div>
              );
            })}
          </div>

          <div className="sl-range-inputs">
            <label className="muted" htmlFor="sl-start"><code>start</code>:</label>
            <input
              id="sl-start"
              type="number"
              className="sl-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
            <label className="muted" htmlFor="sl-end"><code>end</code> (opcional):</label>
            <input
              id="sl-end"
              type="number"
              placeholder="fin"
              className="sl-num-input"
              value={endInput}
              onChange={(e) => setEndInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">
            <strong>Resolución de índices:</strong> start normalizado = <code>{normStart}</code>, end normalizado = <code>{normEnd}</code> (se incluyen índices donde <code>{normStart} &lt;= i &lt; {normEnd}</code>).
          </div>
        </div>

        <div className="pop-return has">
          <div className="pop-return-label">📤 Nuevo arreglo devuelto por slice()</div>
          <div className="pop-return-value">{fmtArr(sliced)}</div>
          <div className="pop-return-type">
            El arreglo original <code>["A", "B", "C", "D", "E"]</code> permanece intacto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("1", "4")}>
            <RotateCcw size={14} /> Restablecer (1, 4)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">start / end normalizados</span>
          <motion.span key={`${normStart}-${normEnd}`} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {normStart} / {normEnd}
          </motion.span>
          <span className="state-desc">Índices negativos se suman a <code>length</code> ({BASE_ITEMS.length}).</span>
        </div>
        <div className="state-card">
          <span className="state-label">elementos extraídos</span>
          <span className="state-value">{sliced.length}</span>
          <span className="state-desc">Cantidad de ítems en el nuevo arreglo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value">Intacto</span>
          <span className="state-desc"><code>slice()</code> nunca muta el arreglo original.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo de copia</span>
          <span className="state-value state-badge sl-copied">🔵 COPIA SUPERFICIAL</span>
          <span className="state-desc">Objetos internos comparten referencia.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar start", line: "let startIdx = start < 0 ? Math.max(len + start, 0) : Math.min(start ?? 0, len);" },
  { tag: "paso 2 · normalizar end", line: "let endIdx = end === undefined ? len : (end < 0 ? Math.max(len + end, 0) : Math.min(end, len));" },
  { tag: "paso 3 · copiar rango [startIdx, endIdx)", line: "const result = [];\nfor (let i = startIdx; i < endIdx; i++) { if (i in arr) result.push(arr[i]); }" },
  { tag: "paso 4 · retornar nuevo Array", line: "return result; // arr original no se modifica" },
];

function SliceExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sl1", "sl2", "sl3", "sl4"];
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
      id: "sl1", type: "sliceFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ÍNDICE INICIAL", title: "Calcular startIdx", desc: "Soporta negativos desde el final", color: "#38bdf8", state: stateOf("sl1") },
    },
    {
      id: "sl2", type: "sliceFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ÍNDICE FINAL", title: "Calcular endIdx (excluido)", desc: "Por defecto vale arr.length", color: "#4a9eff", state: stateOf("sl2") },
    },
    {
      id: "sl3", type: "sliceFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EXTRAER ELEMENTOS", title: "Copiar i desde startIdx hasta endIdx - 1", desc: "No modifica el arreglo origen", color: "#fbbf24", state: stateOf("sl3") },
    },
    {
      id: "sl4", type: "sliceFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return nuevoArray", desc: "Copia superficial del segmento", color: "#4ade80", state: stateOf("sl4") },
    },
  ];

  const edges = [
    ["sl1", "sl2", "start definido"],
    ["sl2", "sl3", "rango [start, end)"],
    ["sl3", "sl4", "copia completada"],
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de slice()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo slice() calcula el rango y crea un nuevo arreglo."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · slice() devuelve un nuevo arreglo sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE NO MUTACIÓN (vs splice)
   ══════════════════════════════════════════════ */
function SliceMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = [10, 20, 30, 40];
  const sub = [20, 30];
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
          <Play size={14} /> {phase === "running" ? "Copiando…" : "Ejecutar arr.slice(1, 3)"}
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
          <span className="mut-arrow-label">slice(1, 3)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📋 NUEVO SEGMENTO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">arreglo retornado</span>
          </div>
          <div className="mut-array-row">
            {(done ? sub : []).map((v, i) => (
              <div key={i} className="mut-cell mut-cell-added">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
            {!done && <span className="muted">Sin ejecutar aún</span>}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar arr.slice(1, 3) para ver que extrae los índices 1 y 2 sin alterar el original."}
        {phase === "running" && "⚙️ Copiando rango [1, 3)…"}
        {phase === "done" && "✅ El arreglo original sigue siendo [10, 20, 30, 40] y slice(1, 3) devolvió [20, 30]."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const arr = ['a', 'b', 'c', 'd'];\nconst sub = arr.slice(1, 3);\nconsole.log(sub, arr);",
    question: "⚠️ Caso trampa: `end` (3) se excluye. ¿Qué imprime `sub` y cómo queda `arr`?",
    hint: "Se incluyen los índices 1 y 2 ('b' y 'c'); el índice 3 no entra, y arr no muta.",
    options: [
      { text: "['b', 'c'] y ['a', 'b', 'c', 'd']", correct: true, feedback: "✅ slice(1, 3) toma índices 1 y 2; arr permanece intacto." },
      { text: "['b', 'c', 'd'] y ['a', 'b', 'c', 'd']", correct: false, feedback: "❌ El índice end (3) es exclusivo, no inclusivo." },
      { text: "['b', 'c'] y ['a', 'd']", correct: false, feedback: "❌ slice() no elimina elementos de arr (eso haría splice)." },
      { text: "['a', 'b'] y ['a', 'b', 'c', 'd']", correct: false, feedback: "❌ Comienza en start = 1, no en 0." },
    ],
    explanation: "`slice(start, end)` extrae desde `start` hasta `end - 1` sin mutar el arreglo original.",
  },
  {
    code: "const nums = [10, 20, 30, 40, 50];\nconsole.log(nums.slice(-2));",
    question: "¿Qué devuelve `nums.slice(-2)` con un índice inicial negativo?",
    hint: "start = -2 equivale a length + (-2) = 5 - 2 = 3 hasta el final.",
    options: [
      { text: "[40, 50]", correct: true, feedback: "✅ -2 cuenta 2 posiciones desde el final → índices 3 y 4 ([40, 50])." },
      { text: "[10, 20]", correct: false, feedback: "❌ Los índices negativos empiezan a contar desde el final del arreglo." },
      { text: "[30, 40]", correct: false, feedback: "❌ Ese sería slice(-3, -1)." },
      { text: "[]", correct: false, feedback: "❌ Devuelve los últimos dos elementos." },
    ],
    explanation: "Un `start` negativo se calcula como `Math.max(length + start, 0)`.",
  },
  {
    code: "const letras = ['x', 'y', 'z', 'w'];\nconsole.log(letras.slice(1, -1));",
    question: "⚠️ Caso trampa: `start = 1` y `end = -1` (excluye el último elemento). ¿Qué devuelve?",
    hint: "start = 1 ('y'); end = -1 equivale a índice 3 ('w'), el cual queda excluido.",
    options: [
      { text: "['y', 'z']", correct: true, feedback: "✅ Incluye desde el índice 1 ('y') hasta antes del último índice (3), devolviendo ['y', 'z']." },
      { text: "['y', 'z', 'w']", correct: false, feedback: "❌ end = -1 excluye el último elemento ('w')." },
      { text: "['x', 'y', 'z']", correct: false, feedback: "❌ Empieza en el índice 1 ('y'), no en 0." },
      { text: "[]", correct: false, feedback: "❌ El rango [1, 3) contiene dos elementos." },
    ],
    explanation: "Cuando `end` es negativo, indica la posición final contando desde el final y también se excluye del resultado.",
  },
  {
    code: "const orig = [1, 2, 3];\nconst copia = orig.slice();\nconsole.log(copia === orig, copia);",
    question: "¿Qué imprime `copia === orig` y `copia` al llamar `orig.slice()` sin argumentos?",
    hint: "Crea un nuevo arreglo con todos los elementos, por lo que no es la misma referencia.",
    options: [
      { text: "false y [1, 2, 3]", correct: true, feedback: "✅ slice() sin argumentos devuelve una nueva instancia de Array (copia superficial) con los mismos elementos." },
      { text: "true y [1, 2, 3]", correct: false, feedback: "❌ Es un arreglo nuevo, por lo que copia === orig es false." },
      { text: "false y []", correct: false, feedback: "❌ Copia todos los elementos desde el índice 0 hasta el final." },
      { text: "undefined y [1, 2, 3]", correct: false, feedback: "❌ slice() siempre devuelve un nuevo Array." },
    ],
    explanation: "`arr.slice()` es una forma clásica de crear una copia superficial de un arreglo.",
  },
  {
    code: "const items = [5, 10, 15, 20];\nconsole.log(items.slice(3, 1));",
    question: "⚠️ Caso trampa: ¿qué devuelve `items.slice(3, 1)` cuando `start` es mayor que `end`?",
    hint: "Cuando el índice normalizado de inicio supera al de fin, el rango está vacío.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Si start normalizado >= end normalizado, slice() devuelve un arreglo vacío []." },
      { text: "[20, 15, 10]", correct: false, feedback: "❌ slice() no recorre en reversa ni invierte elementos." },
      { text: "[10, 15, 20]", correct: false, feedback: "❌ No intercambia start y end." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; devuelve []." },
    ],
    explanation: "Si el rango efectivo es vacío (`startIdx >= endIdx`), retorna `[]`.",
  },
  {
    code: "const data = [{ count: 1 }];\nconst copy = data.slice();\ncopy[0].count = 99;\nconsole.log(data[0].count);",
    question: "⚠️ Caso trampa (copia superficial): se modifica `copy[0].count = 99`. ¿Qué vale `data[0].count`?",
    hint: "slice() hace una copia superficial: el arreglo es nuevo, pero el objeto interior es el mismo.",
    options: [
      { text: "99", correct: true, feedback: "✅ Como es una copia superficial, data[0] y copy[0] apuntan al mismo objeto en memoria." },
      { text: "1", correct: false, feedback: "❌ Modificar una propiedad del objeto compartido se refleja en ambos arreglos." },
      { text: "undefined", correct: false, feedback: "❌ La propiedad count sigue existiendo y vale 99." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`slice()` realiza una copia superficial (*shallow copy*): los objetos internos se comparten por referencia.",
  },
  {
    code: "¿Cuál es la diferencia principal entre `slice()` y `splice()`?",
    question: "Elegí la opción correcta:",
    hint: "Pensá en si mutan el arreglo original.",
    options: [
      { text: "slice() no muta el arreglo original (devuelve copia); splice() sí muta el arreglo original", correct: true, feedback: "✅ Exacto: slice() es no mutante y splice() muta el arreglo en su lugar." },
      { text: "splice() no muta el arreglo original y slice() sí lo muta", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "Ambos devuelven un booleano", correct: false, feedback: "❌ Ambos devuelven un Array." },
      { text: "slice() solo funciona con strings", correct: false, feedback: "❌ Funciona con cualquier arreglo." },
    ],
    explanation: "Recordá: **s**lice = **s**egmento sin mutar; **spl**ice = muta el arreglo original.",
  },
  {
    code: "const arr = ['a', 'b', 'c'];\nconsole.log(arr.slice(10));",
    question: "¿Qué devuelve `arr.slice(10)` si `start` supera `arr.length`?",
    hint: "start se acota a arr.length (3), dejando un rango vacío [3, 3).",
    options: [
      { text: "[]", correct: true, feedback: "✅ Si start >= length, devuelve un arreglo vacío [] sin lanzar error." },
      { text: "['c']", correct: false, feedback: "❌ No devuelve el último elemento; devuelve []." },
      { text: "[undefined]", correct: false, feedback: "❌ Devuelve un arreglo vacío []." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "Un `start` mayor que `length` produce un arreglo vacío `[]`.",
  },
  {
    code: "const a = [1, 2, 3, 4];\nconsole.log(a.slice(2, 2));",
    question: "¿Qué devuelve `a.slice(2, 2)` cuando `start` y `end` son iguales?",
    hint: "El rango [2, 2) no contiene ningún índice.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Como end es exclusivo, el rango [2, 2) está vacío y devuelve []." },
      { text: "[3]", correct: false, feedback: "❌ El índice 2 es excluido porque end === 2." },
      { text: "[2, 3]", correct: false, feedback: "❌ Devuelve []." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un Array vacío []." },
    ],
    explanation: "Cuando `start === end`, no hay elementos en el intervalo `[start, end)` y retorna `[]`.",
  },
  {
    code: "const arr = [100, 200, 300];\nconsole.log(arr.slice(-10));",
    question: "¿Qué devuelve `arr.slice(-10)` si el valor negativo supera la longitud del arreglo?",
    hint: "Math.max(3 + (-10), 0) = Math.max(-7, 0) = 0.",
    options: [
      { text: "[100, 200, 300]", correct: true, feedback: "✅ Se acota a 0, copiando todo el arreglo desde el inicio." },
      { text: "[]", correct: false, feedback: "❌ Un start negativo muy bajo se clamp-ea a 0, no a vacío." },
      { text: "[100]", correct: false, feedback: "❌ Incluye todos los elementos desde el índice 0." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Los índices negativos que se van más allá del inicio se ajustan al índice `0`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.slice(): rangos [start, end), índices negativos, copia superficial y no mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo funciona el límite exclusivo end y los índices negativos." };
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

function SliceChallenge() {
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
  slice: {
    emoji: "🍰",
    title: "slice()",
    desc: "copia un rango sin mutar",
    color: "#38bdf8",
    code: "const a = [1, 2, 3, 4];\nconst sub = a.slice(1, 3); // [2, 3]; a sigue intacto",
    role: "Centro de esta página: devuelve una copia superficial de una porción del arreglo desde start hasta end (excluido) sin mutar el original.",
    extremo: "EXTRACCIÓN NO MUTANTE",
    accion: "COPIA RANGO [start, end)",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(k)",
  },
  splice: {
    emoji: "✂️",
    title: "splice()",
    desc: "edita y muta el arreglo original",
    color: "#f87171",
    code: "const a = [1, 2, 3, 4];\nconst removed = a.splice(1, 2); // a muta a [1, 4], removed es [2, 3]",
    role: "Edición mutante: elimina, reemplaza o inserta elementos directamente sobre el arreglo original.",
    extremo: "EDICIÓN MUTANTE",
    accion: "MODIFICA EN EL LUGAR",
    retorno: "elementos eliminados",
    muta: "SÍ",
    costo: "O(n)",
  },
  spread: {
    emoji: "spread",
    title: "[...arr]",
    desc: "copia superficial por sintaxis spread",
    color: "#4ade80",
    code: "const orig = [1, 2, 3];\nconst copia = [...orig]; // equivalente a orig.slice()",
    role: "Sintaxis de propagación: crea una copia superficial de un iterable en un nuevo arreglo, similar a slice() sin argumentos.",
    extremo: "COPIA SUPERFICIAL",
    accion: "DESEMPAQUETA EN ARRAY",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
  toSpliced: {
    emoji: "🧊",
    title: "toSpliced()",
    desc: "edición inmutable con copia",
    color: "#a78bfa",
    code: "const a = [1, 2, 3];\nconst next = a.toSpliced(1, 1); // [1, 3]; a sigue siendo [1, 2, 3]",
    role: "Alternativa inmutable a splice(): devuelve un nuevo arreglo con los cambios aplicados sin mutar el original.",
    extremo: "EDICIÓN NO MUTANTE",
    accion: "CLONA Y MODIFICA",
    retorno: "nuevo Array",
    muta: "NO",
    costo: "O(n)",
  },
};

function SliceConceptMap() {
  const [selected, setSelected] = useState("slice");

  const positions = {
    slice: { x: 330, y: 170 },
    splice: { x: 40, y: 20 },
    spread: { x: 620, y: 20 },
    toSpliced: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "sliceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sp", target: "splice", sh: "l", th: "b", label: "no muta vs muta", color: "#f87171", animated: true },
    { id: "e-spr", target: "spread", sh: "r", th: "b", label: "copia superficial", color: "#4ade80" },
    { id: "e-tos", target: "toSpliced", sh: "b", th: "t", label: "rango vs edición inmutable", color: "#a78bfa", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "slice",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "slice" || selected === e.target ? 2.2 : 1.2,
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
            {c.emoji === "spread" ? "✨" : c.emoji} {c.title}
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
          <span className="pop-detail-emoji">{info.emoji === "spread" ? "✨" : info.emoji}</span>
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-slice") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-slice", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.slice() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArraySlicePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🍰</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.slice()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.slice()</code> es un método de arreglos que devuelve una <strong>copia superficial</strong> de una porción del arreglo en un nuevo objeto <code>Array</code> seleccionado desde <code>start</code> hasta <code>end</code> (<code>end</code> no se incluye), sin modificar el arreglo original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de recorte o clonado no mutante: toma un subrango de índices de un arreglo y entrega un nuevo arreglo con esos elementos, dejando intacto el arreglo de origen.
        </p>
        <CodeBlock code={'const lenguajes = ["JS", "Python", "Java", "C#"];\nconst top2 = lenguajes.slice(0, 2);\n// top2 → ["JS", "Python"] · lenguajes sigue igual'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer un subarreglo o paginar/limitar resultados sin mutar el arreglo original.</li>
          <li>Obtener los últimos <code>N</code> elementos usando índices negativos (por ejemplo, <code>arr.slice(-3)</code>).</li>
          <li>Crear una copia superficial rápida de un arreglo mediante <code>arr.slice()</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>start</code> indica el índice inicial (por defecto <code>0</code>; si es negativo, se cuenta desde el final sumando <code>arr.length</code>). <code>end</code> indica el índice final exclusivo (por defecto <code>arr.length</code>; si es negativo, también se cuenta desde el final). Los elementos copiados se colocan en un nuevo arreglo.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>start</code> <em>(opcional)</em>: índice de inicio (soporta negativos). Por defecto <code>0</code>.</li>
              <li><code>end</code> <em>(opcional)</em>: índice de fin exclusivo (soporta negativos). Por defecto <code>arr.length</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Nuevo <code>Array</code></p>
            <p className="param-note">
              Devuelve una copia superficial con los elementos del rango <code>[start, end)</code>. El arreglo original no se altera.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Probá valores positivos, negativos o vacíos para <code>start</code> y <code>end</code> y observá qué índices entran en el nuevo arreglo.
        </p>
        <SliceSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <SliceExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no mutación</h3>
        <SliceMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer un subrango con start y end</h4>
            <CodeBlock code={'const dias = ["Lun", "Mar", "Mié", "Jue", "Vie"];\nconst medio = dias.slice(1, 4);\nconsole.log(medio); // ["Mar", "Mié", "Jue"]'} />
          </div>
          <div className="example-item">
            <h4>2. Leer los últimos elementos con índices negativos</h4>
            <CodeBlock code={"const logs = ['e1', 'e2', 'e3', 'e4', 'e5'];\nconst ultimosDos = logs.slice(-2);\nconsole.log(ultimosDos); // ['e4', 'e5']"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir slice() con splice() o asumir copia profunda</h4>
            <CodeBlock code={"const orig = [{ x: 1 }];\nconst shallow = orig.slice();\nshallow[0].x = 2; // afecta a orig[0].x porque es copia superficial"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Incluir el índice end por error</strong>
              El parámetro <code>end</code> es exclusivo: <code>arr.slice(0, 2)</code> toma los índices <code>0</code> y <code>1</code>, no el <code>2</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir slice() con splice()</strong>
              <code>slice()</code> devuelve un nuevo arreglo sin mutar el original; <code>splice()</code> modifica el arreglo original en el lugar.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que slice() hace una copia profunda (deep copy)</strong>
              Copia las referencias de objetos/arreglos internos; mutar un objeto interno se verá en ambas referencias.
            </div>
          </div>
        </div>

        <SliceChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Paginación o vista previa de listas:</strong> tomar un corte de ítems (por ejemplo, los primeros 5 o los últimos 10) sin tocar el arreglo completo.</li>
          <li><Briefcase size={14} /> <strong>Clonado superficial seguro antes de ordenar o manipular:</strong> combinar <code>arr.slice().sort(...)</code> para no mutar el arreglo original.</li>
          <li><Briefcase size={14} /> <strong>Subconjuntos de datos en estado inmutable:</strong> obtener fragmentos de colecciones en React sin efectos colaterales sobre el estado previo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <SliceConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>slice()</code> es como <strong>sacar una fotocopia de unas páginas de un cuaderno</strong>: tenés tu copia con el tramo elegido, y el cuaderno original queda intacto en su lugar.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/slice" target="_blank" rel="noreferrer">
              Array.prototype.slice()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.slice ( start , end )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
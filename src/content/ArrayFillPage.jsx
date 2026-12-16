import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, PaintBucket, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayFillPage.css";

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

const fmt = (v) =>
  v === undefined
    ? "undefined"
    : typeof v === "string"
      ? `"${v}"`
      : JSON.stringify(v);

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function FillFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div
          className="vflow-pulse"
          animate={{ opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function FillConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer" }}>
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
      {data.isSelected && <div className="concept-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { flFlow: FillFlowNode, flConcept: FillConceptNode };

/* ══════════════════════════════════════════════
   CÁLCULO PURO DE fill() SOBRE UN ARREGLO
   ══════════════════════════════════════════════ */
function normIdx(idx, len) {
  const n = Math.trunc(Number(idx));
  if (Number.isNaN(n)) return 0;
  return n < 0 ? Math.max(len + n, 0) : Math.min(n, len);
}

function parseFillValue(raw) {
  if (raw === "undefined") return undefined;
  if (raw === "null") return null;
  if (raw === "true") return true;
  if (raw === "false") return false;
  if (raw !== "" && !Number.isNaN(Number(raw))) return Number(raw);
  return raw;
}

function computeFill(baseArr, valRaw, startRaw, hasStart, endRaw, hasEnd) {
  const len = baseArr.length;
  const fillVal = parseFillValue(valRaw);
  const start = hasStart ? normIdx(startRaw, len) : 0;
  const end = hasEnd ? normIdx(endRaw, len) : len;

  const filledIndices = [];
  const nextArr = [...baseArr];

  for (let i = start; i < end; i++) {
    nextArr[i] = fillVal;
    filledIndices.push(i);
  }

  return {
    fillVal,
    start,
    end,
    count: filledIndices.length,
    filledIndices,
    nextArr,
  };
}

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const INITIAL_ARR = ["A", "B", "C", "D", "E"]; // length = 5

const PRESETS = [
  { id: "p1", label: "fill(0, 1, 4)", val: "0", start: "1", hasStart: true, end: "4", hasEnd: true },
  { id: "p2", label: 'fill("X") todo', val: "X", start: "", hasStart: false, end: "", hasEnd: false },
  { id: "p3", label: "fill(9, -2)", val: "9", start: "-2", hasStart: true, end: "", hasEnd: false },
  { id: "p4", label: "fill(7, 3, 1) vacío", val: "7", start: "3", hasStart: true, end: "1", hasEnd: true },
];

function FillSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [valStr, setValStr] = useState("0");
  const [hasStart, setHasStart] = useState(true);
  const [startStr, setStartStr] = useState("1");
  const [hasEnd, setHasEnd] = useState(true);
  const [endStr, setEndStr] = useState("4");

  const calc = computeFill(INITIAL_ARR, valStr, startStr, hasStart, endStr, hasEnd);

  const applyPreset = (p) => {
    setPresetId(p.id);
    setValStr(p.val);
    setHasStart(p.hasStart);
    setStartStr(p.start);
    setHasEnd(p.hasEnd);
    setEndStr(p.end);
  };

  const reset = () => {
    applyPreset(PRESETS[0]);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="fl-presets">
          <span className="fl-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fl-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Argumentos value, start, end */}
        <div className="fl-args-bar">
          <label className="fl-field">
            <span>value:</span>
            <input
              className="sim-input fl-val-input"
              value={valStr}
              onChange={(e) => {
                setPresetId("");
                setValStr(e.target.value);
              }}
            />
          </label>
          <label className="fl-field fl-check-field">
            <input
              type="checkbox"
              checked={hasStart}
              onChange={(e) => {
                setPresetId("");
                setHasStart(e.target.checked);
              }}
            />
            <span>start:</span>
          </label>
          <input
            type="number"
            className="sim-input fl-num-input"
            value={startStr}
            disabled={!hasStart}
            placeholder="0"
            onChange={(e) => {
              setPresetId("");
              setStartStr(e.target.value);
            }}
          />
          <label className="fl-field fl-check-field">
            <input
              type="checkbox"
              checked={hasEnd}
              onChange={(e) => {
                setPresetId("");
                setHasEnd(e.target.checked);
              }}
            />
            <span>end:</span>
          </label>
          <input
            type="number"
            className="sim-input fl-num-input"
            value={endStr}
            disabled={!hasEnd}
            placeholder="length"
            onChange={(e) => {
              setPresetId("");
              setEndStr(e.target.value);
            }}
          />
        </div>

        {/* Arreglo con rango [start, end) resaltado */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo ({INITIAL_ARR.length} elementos) · Rango normalizado [{calc.start}, {calc.end}) ·{" "}
            {calc.count} celda(s) modificada(s)
          </div>

          <div className="sim-array fl-array">
            {INITIAL_ARR.map((origEl, i) => {
              const isFilled = calc.filledIndices.includes(i);
              const afterVal = calc.nextArr[i];

              return (
                <motion.div
                  key={i}
                  className={`sim-cell fl-cell ${isFilled ? "fl-filled" : "fl-untouched"}`}
                  animate={isFilled ? { scale: [1, 1.08, 1.03] } : { scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isFilled && <span className="fl-badge">RELLENO</span>}
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="fl-orig-mini">antes: {origEl}</span>
                  <span className="sim-cell-value fl-after-val">{fmt(afterVal)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="fl-trace-line">
            Rango normalizado: <code>start = {calc.start}</code> (incluido) hasta <code>end = {calc.end}</code>{" "}
            (exclusivo) → rellena con <code>{fmt(calc.fillVal)}</code> en{" "}
            <strong>{calc.count}</strong> posición(es). La longitud se mantiene en{" "}
            <strong>{calc.nextArr.length}</strong>.
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className="fl-return has">
          <div className="fl-return-label">📤 Arreglo retornado por fill() (misma referencia · mutado in-place)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={calc.nextArr.map(fmt).join("-")}
              className="fl-return-value"
              initial={{ opacity: 0, y: -10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              [{calc.nextArr.map(fmt).join(", ")}]
            </motion.div>
          </AnimatePresence>
          <div className="fl-return-type">
            res === arr → true · length: {calc.nextArr.length} (sin cambios)
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => applyPreset(PRESETS[1])}>
            <PaintBucket size={14} /> Rellenar todo
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">rango [start, end)</span>
          <span className="state-value accent" style={{ fontSize: 15 }}>
            [{calc.start}, {calc.end})
          </span>
          <span className="state-desc">
            <code>start</code> incluido · <code>end</code> exclusivo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">celdas rellenadas</span>
          <motion.span
            key={calc.count}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {calc.count} / {INITIAL_ARR.length}
          </motion.span>
          <span className="state-desc">
            0 si <code>start &gt;= end</code> tras normalizar.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud (length)</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            {calc.nextArr.length} (FIJA)
          </span>
          <span className="state-desc">
            Nunca agrega ni elimina elementos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value state-badge fl-st-mut">
            🟡 MUTA IN-PLACE
          </span>
          <span className="state-desc">
            Modifica el mismo arreglo y retorna su referencia.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + RANGO DE RELLENO
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · normalizar", line: "// normaliza start (default 0) y end (default arr.length)" },
  { tag: "paso 2 · recorrer rango", line: "for (let i = start; i < end; i++) { arr[i] = value; }" },
  { tag: "paso 3 · mutar in-place", line: "// sobrescribe posiciones existentes sin cambiar arr.length" },
  { tag: "paso 4 · salida única", line: "// retorna el mismo `arr` ya modificado (res === arr)" },
];

function FillExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outSame"];
  const lastStep = path.length - 1;
  const lineMap = [0, 1, 2, 3];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const run = () => {
    setStep(0);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1000);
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
      id: "s1",
      type: "flFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · RANGO [1, 3)",
        title: "fill(0, 1, 3)",
        desc: "start=1 (in) · end=3 (ex)",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "flFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · ASIGNAR",
        title: "Escribe 0 en [1] y [2]",
        desc: "índice 3 no se toca",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "flFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · IN-PLACE",
        title: "Muta el mismo Array",
        desc: "[1, 0, 0, 4] · length = 4",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outSame",
      type: "flFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · MISMA REF.",
        title: "return arr mutado",
        desc: "res === arr · sin copia",
        color: "#4ade80",
        state: stateOf("outSame"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outSame", "retorna mismo arr"],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(t);
    const act = step === idx;
    const done = step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
      },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineMap[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <span className="fl-flow-expr">
          <code>[1, 2, 3, 4].fill(0, 1, 3)</code>
        </span>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}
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
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Rango [start, end) en fill()</div>
          {SEQ_CODE.map((l, i) => (
            <div
              key={i}
              className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}
            >
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code">{l.line}</span>
            </div>
          ))}

          {/* Esquema visual del rango */}
          <div className="fl-range-strip">
            <div className="fl-range-title">📐 Rango en [1, 2, 3, 4] con fill(0, 1, 3)</div>
            <div className="fl-range-cells">
              <div className="fl-r-cell excl">[0] 1 (antes de start=1)</div>
              <div className="fl-r-cell hit">[1] 2 → 0 (start=1)</div>
              <div className="fl-r-cell hit">[2] 3 → 0 (antes de end=3)</div>
              <div className="fl-r-cell excl">[3] 4 (end=3 exclusivo)</div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo se rellena el rango"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ arr mutado a [1, 0, 0, 4] y retornado (res === arr)"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA (Casos trampa)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const arr = [1, 2, 3, 4];\nconsole.log(arr.fill(0, 1, 3));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `[1, 2, 3, 4].fill(0, 1, 3)`?",
    hint: "`start = 1` se incluye y `end = 3` es exclusivo: solo se rellenan los índices 1 y 2.",
    options: [
      { text: "[1, 0, 0, 4]", correct: true, feedback: "✅ Rellena los índices 1 y 2 con 0; el índice 3 (end=3) no se modifica." },
      { text: "[1, 0, 0, 0]", correct: false, feedback: "❌ `end` (3) es exclusivo, por lo que el índice 3 conserva 4." },
      { text: "[0, 0, 0, 4]", correct: false, feedback: "❌ `start` es 1, por lo que el índice 0 conserva 1." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ Sí muta los índices 1 y 2 a 0." },
    ],
    explanation: "`fill(value, start, end)` modifica los índices desde `start` (incluido) hasta `end - 1` (exclusivo).",
  },
  {
    code: `const orig = ["a", "b", "c"];\nconst res = orig.fill("z");\nconsole.log(orig, res === orig);`,
    question: "¿Qué imprime `orig` y `res === orig`?",
    hint: "`fill()` muta el arreglo original in-place y retorna su misma referencia.",
    options: [
      { text: '["z", "z", "z"]   ·   true', correct: true, feedback: '✅ `orig` queda ["z", "z", "z"] y `res === orig` es `true`.' },
      { text: '["z", "z", "z"]   ·   false', correct: false, feedback: "❌ No devuelve un arreglo nuevo; retorna el mismo arreglo mutado." },
      { text: '["a", "b", "c"]   ·   true', correct: false, feedback: "❌ `fill()` sí modifica el arreglo original." },
      { text: '["a", "b", "c"]   ·   false', correct: false, feedback: "❌ Muta `orig` y devuelve la misma referencia." },
    ],
    explanation: "`Array.prototype.fill()` muta el arreglo sobre el que se llama y devuelve esa misma referencia.",
  },
  {
    code: `const arr = [1, 2, 3, 4];\nconsole.log(arr.fill(9, -2));`,
    question: "¿Qué devuelve `[1, 2, 3, 4].fill(9, -2)`?",
    hint: "`start = -2` equivale al índice `4 + (-2) = 2`, y al omitirse `end` va hasta `length` (4).",
    options: [
      { text: "[1, 2, 9, 9]", correct: true, feedback: "✅ -2 equivale al índice 2; rellena índices 2 y 3 con 9." },
      { text: "[9, 9, 3, 4]", correct: false, feedback: "❌ -2 cuenta desde el final (índice 2), no desde el inicio." },
      { text: "[1, 9, 9, 9]", correct: false, feedback: "❌ length es 4, por lo que -2 es índice 2." },
      { text: "RangeError", correct: false, feedback: "❌ Los índices negativos se normalizan sin lanzar RangeError." },
    ],
    explanation: "Si `start` es negativo, se suma `length` (4 + (-2) = 2) y `end` por defecto es `length`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.fill(8, 2, 1));`,
    question: "⚠️ Caso trampa: ¿qué ocurre cuando `start` (2) es mayor que `end` (1)?",
    hint: "Si `start >= end` tras normalizar, el rango está vacío y no se modifica ningún elemento.",
    options: [
      { text: "[1, 2, 3] (sin cambios)", correct: true, feedback: "✅ Como `start` (2) no es menor que `end` (1), no se rellena ninguna posición." },
      { text: "[1, 8, 3]", correct: false, feedback: "❌ No rellena en orden inverso cuando start > end." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "[8, 8, 8]", correct: false, feedback: "❌ No modifica elementos cuando start >= end." },
    ],
    explanation: "Cuando el índice inicial normalizado es mayor o igual que el final normalizado, no se sobrescribe nada.",
  },
  {
    code: `const vacio = new Array(3).fill(0);\nconsole.log(vacio, vacio.length);`,
    question: "¿Qué imprime `new Array(3).fill(0)` y su `length`?",
    hint: "Crea un arreglo de longitud 3 y rellena todas sus posiciones con `0`.",
    options: [
      { text: "[0, 0, 0]   ·   3", correct: true, feedback: "✅ Inicializa un arreglo de 3 elementos con `0` en cada posición." },
      { text: "[3, 3, 3]   ·   3", correct: false, feedback: "❌ El primer argumento de `fill()` es el valor de relleno (0), no la cantidad." },
      { text: "[0]   ·   1", correct: false, feedback: "❌ `new Array(3)` tiene longitud 3." },
      { text: "[<3 empty items>]   ·   3", correct: false, feedback: "✅ `fill(0)` asigna explícitamente `0` en los 3 índices." },
    ],
    explanation: "`new Array(n).fill(valor)` es un patrón habitual para crear un arreglo de longitud `n` con un valor inicial.",
  },
  {
    code: `const grid = new Array(2).fill({ x: 0 });\ngrid[0].x = 5;\nconsole.log(grid[1].x);`,
    question: "⚠️ Caso trampa: ¿qué imprime `grid[1].x` al pasar un objeto a `fill()`?",
    hint: "`fill()` copia el mismo valor (la misma referencia de objeto) en todas las celdas del rango.",
    options: [
      { text: "5 (comparten la misma referencia)", correct: true, feedback: "✅ `grid[0]` y `grid[1]` apuntan al mismo objeto `{ x: 0 }`; mutar uno afecta al otro." },
      { text: "0 (cada celda tiene su propio objeto)", correct: false, feedback: "❌ `fill()` no clona objetos; asigna la misma referencia a cada índice." },
      { text: "undefined", correct: false, feedback: "❌ La propiedad `.x` vale 5." },
      { text: "TypeError", correct: false, feedback: "❌ Pasar un objeto a `fill()` es válido." },
    ],
    explanation: "Si `value` es un objeto, `fill()` coloca la misma referencia en cada posición del rango.",
  },
  {
    code: `const arr = [10, 20, 30];\nconsole.log(arr.fill(99, 10));`,
    question: "¿Qué devuelve `[10, 20, 30].fill(99, 10)` cuando `start` (10) excede `length` (3)?",
    hint: "`start` se normaliza/acota a `length` (3) y `end` vale 3 → rango `[3, 3)` vacío.",
    options: [
      { text: "[10, 20, 30]", correct: true, feedback: "✅ `start` queda acotado a 3, dejando el rango vacío y sin cambios." },
      { text: "[10, 20, 30, 99]", correct: false, feedback: "❌ `fill()` nunca extiende la longitud del arreglo." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error por índices fuera de rango." },
      { text: "[99, 99, 99]", correct: false, feedback: "❌ No modifica elementos." },
    ],
    explanation: "`fill()` acota los índices a `[0, length]` y nunca amplía el arreglo.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.fill(7, 1, 99));`,
    question: "¿Qué devuelve `[1, 2, 3].fill(7, 1, 99)` cuando `end` (99) es mayor que `length` (3)?",
    hint: "`end` se acota a `length` (3), rellenando desde el índice 1 hasta el 2.",
    options: [
      { text: "[1, 7, 7]", correct: true, feedback: "✅ `end` se limita a `length` (3), rellenando los índices 1 y 2 con 7." },
      { text: "[1, 7, 7, ...]", correct: false, feedback: "❌ No agrega posiciones más allá de `length`." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error si `end > length`." },
      { text: "[7, 7, 7]", correct: false, feedback: "❌ `start` es 1, por lo que el índice 0 sigue siendo 1." },
    ],
    explanation: "`end` se acota como máximo a `array.length`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.fill());`,
    question: "¿Qué devuelve `[1, 2, 3].fill()` si se omite `value`?",
    hint: "Si no pasás `value`, su valor por defecto es `undefined`.",
    options: [
      { text: "[undefined, undefined, undefined]", correct: true, feedback: "✅ Sin argumento `value`, rellena el rango con `undefined`." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Sí sobrescribe las posiciones con `undefined`." },
      { text: "[]", correct: false, feedback: "❌ Conserva la longitud 3." },
      { text: "TypeError", correct: false, feedback: "❌ `value` es opcional y vale `undefined` por defecto." },
    ],
    explanation: "Si se omite `value`, `fill()` asigna `undefined` en las posiciones del rango.",
  },
  {
    code: `const arr = ["a", "b", "c", "d"];\nconsole.log(arr.fill("-", 1, -1));`,
    question: "¿Qué devuelve `[\"a\", \"b\", \"c\", \"d\"].fill(\"-\", 1, -1)`?",
    hint: "`start = 1`; `end = -1` equivale a `4 + (-1) = 3` (exclusivo), por lo que rellena índices 1 y 2.",
    options: [
      { text: '["a", "-", "-", "d"]', correct: true, feedback: '✅ `end = -1` es el índice 3 (exclusivo); rellena índices 1 y 2 con "-".' },
      { text: '["a", "-", "-", "-"]', correct: false, feedback: "❌ El índice 3 no se incluye porque `end` es exclusivo." },
      { text: '["-", "-", "-", "d"]', correct: false, feedback: "❌ `start` es 1, por lo que el índice 0 sigue siendo \"a\"." },
      { text: '["a", "b", "-", "d"]', correct: false, feedback: "❌ Rellena tanto el índice 1 como el 2." },
    ],
    explanation: "`end = -1` se normaliza al índice `length - 1` (3) y, al ser exclusivo, cubre los índices 1 y 2.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás fill() al 100%: rango [start, end), mutación in-place y referencias." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá que `end` es exclusivo y que `fill()` muta el arreglo, y reintentá." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador y volvé a intentarlo." };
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
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171",
          }}
        />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯</div>
      )}

      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function FillChallenge() {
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
    if (current === CHALLENGES.length - 1) {
      setFinished(true);
      return;
    }
    setCurrent((c) => c + 1);
    setSelected(null);
    setAnswered(false);
    setShowHint(false);
  };

  const restart = () => {
    setCurrent(0);
    setSelected(null);
    setAnswered(false);
    setAnswers({});
    setShowHint(false);
    setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && (
            <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>
          )}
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
            <motion.div
              className="hint-box"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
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
  fillMethod: {
    emoji: "🖌️",
    title: "fill(value, start, end)",
    desc: "rellena [start, end) MUTANDO in-place",
    code: `const arr = [1, 2, 3, 4];\narr.fill(0, 1, 3); // muta arr → [1, 0, 0, 4]`,
    role: "Núcleo de esta página: asigna un valor estático desde start (incluido) hasta end (exclusivo) in-place, sin modificar length, y devuelve el mismo arreglo.",
    muta: "SÍ (in-place)",
    cambiaLength: "NO",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Mismo Array",
  },
  copyWithinMethod: {
    emoji: "📋",
    title: "copyWithin(target, start, end)",
    desc: "copia elementos del mismo Array in-place",
    code: `const arr = [1, 2, 3, 4];\narr.copyWithin(0, 2); // [3, 4, 3, 4]`,
    role: "Mutación in-place con copia interna: copyWithin() copia elementos existentes del arreglo; fill() asigna un mismo valor estático.",
    muta: "SÍ (in-place)",
    cambiaLength: "NO",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Mismo Array",
  },
  sliceMethod: {
    emoji: "✂️",
    title: "slice(start, end)",
    desc: "extrae copia SIN mutar en nuevo Array",
    code: `const arr = [1, 2, 3, 4];\narr.slice(1, 3); // devuelve [2, 3]`,
    role: "Lectura de rango inmutable: slice() usa la misma convención de rango [start, end) con end exclusivo, pero devuelve un nuevo arreglo sin mutar.",
    muta: "NO",
    cambiaLength: "Nuevo Array",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Nuevo Array",
  },
  spliceMethod: {
    emoji: "🔧",
    title: "splice(start, del, ...items)",
    desc: "inserta o elimina y SÍ cambia length",
    code: `const arr = [1, 2, 3];\narr.splice(1, 1, 9); // [1, 9, 3]`,
    role: "Edición estructural: splice() puede modificar la longitud insertando o eliminando; fill() sobrescribe posiciones existentes manteniendo length.",
    muta: "SÍ (in-place)",
    cambiaLength: "SÍ",
    rangoEnd: "Usa deleteCount",
    retorno: "Eliminados",
  },
  arrayFrom: {
    emoji: "🏗️",
    title: "Array.from({ length }, fn)",
    desc: "genera valores frescos por índice",
    code: `Array.from({ length: 3 }, () => ({ ok: true }));`,
    role: "Inicialización con valores distintos: a diferencia de fill({ ok: true }) que comparte referencia, Array.from() invoca una función por cada posición.",
    muta: "Crea nuevo Array",
    cambiaLength: "Define length",
    rangoEnd: "Por índice 0..n-1",
    retorno: "Nuevo Array",
  },
};

function FillConceptMap() {
  const [selected, setSelected] = useState("fillMethod");

  const base = [
    { id: "fillMethod", position: { x: 330, y: 185 } },
    { id: "copyWithinMethod", position: { x: 30, y: 20 } },
    { id: "sliceMethod", position: { x: 620, y: 20 } },
    { id: "spliceMethod", position: { x: 30, y: 350 } },
    { id: "arrayFrom", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "flConcept",
    data: {
      emoji: CONCEPTS[n.id].emoji,
      title: CONCEPTS[n.id].title,
      desc: CONCEPTS[n.id].desc,
      isSelected: n.id === selected,
    },
  }));

  const lbl = (color) => ({
    labelStyle: { fill: color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  });

  const edges = [
    {
      id: "e-fl-cw",
      source: "fillMethod",
      sourceHandle: "l",
      target: "copyWithinMethod",
      targetHandle: "b",
      label: "valor fijo vs. copia rango",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-fl-sl",
      source: "fillMethod",
      sourceHandle: "r",
      target: "sliceMethod",
      targetHandle: "b",
      label: "muta vs. nuevo Array",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-fl-sp",
      source: "fillMethod",
      sourceHandle: "l",
      target: "spliceMethod",
      targetHandle: "t",
      label: "length fija vs. altera length",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-fl-af",
      source: "fillMethod",
      sourceHandle: "r",
      target: "arrayFrom",
      targetHandle: "t",
      label: "misma ref. vs. fábrica por ítem",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="fl-concept">
      <div className="fl-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="fl-detail">
        <div className="fl-detail-header">
          <span className="fl-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="fl-detail-title">{info.title}</h3>
            <p className="fl-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="fl-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="fl-meta-grid">
          {[
            ["Muta", info.muta],
            ["Cambia length", info.cambiaLength],
            ["Rango / end", info.rangoEnd],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="fl-meta-item">
              <span className="fl-meta-label">{k}</span>
              <span className="fl-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="fl-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-fill") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-fill", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.fill() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFillPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🖌️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">fill()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.fill()</code> es un método <strong>mutador</strong> que cambia todos los elementos en
          un rango de índices de un arreglo a un <strong>valor estático</strong> (desde <code>start</code> incluido
          hasta <code>end</code> excluido) <em>in-place</em> y devuelve el <strong>mismo arreglo</strong> modificado.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES6 (ECMAScript 2015), permite sobrescribir posiciones existentes de un arreglo con un
          mismo valor sin alterar su <code>length</code>. Es útil tanto para resetear o rellenar un tramo de un
          arreglo existente como para inicializar un arreglo de tamaño fijo creado con <code>new Array(n)</code>.
        </p>
        <CodeBlock
          code={`const marcas = [1, 2, 3, 4];\nmarcas.fill(0, 1, 3);\n// marcas → [1, 0, 0, 4] (mutado in-place, length = 4)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Rellenar o reiniciar un rango específico (o todo el arreglo) con un valor estático <em>in-place</em>.</li>
          <li>Inicializar arreglos de longitud fija con valores por defecto (por ejemplo <code>new Array(5).fill(0)</code>).</li>
          <li>Sobrescribir tramos usando índices positivos o negativos sin modificar <code>length</code>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.fill(value, start, end)</code>, los índices <code>start</code> (por defecto{" "}
          <code>0</code>) y <code>end</code> (por defecto <code>arr.length</code>) se convierten a enteros truncando
          hacia cero. Si un índice es negativo, se le suma <code>arr.length</code>; luego se acotan al rango{" "}
          <code>[0, arr.length]</code>. El método recorre desde <code>start</code> hasta <code>end - 1</code> (
          <code>end</code> es <strong>exclusivo</strong>) asignando <code>value</code> en cada posición y retorna el
          mismo arreglo.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="fl-param-list">
              <li>
                <code>value</code> <strong>(obligatorio)</strong>: valor con el que se rellenarán las posiciones del
                rango (si se omite, vale <code>undefined</code>).
              </li>
              <li>
                <code>start</code> <strong>(opcional, por defecto 0)</strong>: índice inicial{" "}
                <strong>incluido</strong> donde comienza el relleno (si es negativo, <code>length + start</code>).
              </li>
              <li>
                <code>end</code> <strong>(opcional, por defecto array.length)</strong>: índice final{" "}
                <strong>exclusivo</strong> donde termina el relleno (si es negativo, <code>length + end</code>).
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (el mismo arreglo mutado)</p>
            <p className="param-note">
              Devuelve el <strong>mismo arreglo</strong> modificado <em>in-place</em>; su <code>length</code> no
              cambia.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="fl-subblock">
          <h3 className="fl-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Probá los presets o modificá <code>value</code>, <code>start</code> y <code>end</code> en vivo para
            ver el rango <code>[start, end)</code>, cuántas celdas cambian y que <code>length</code> se mantiene
            fija.
          </p>
          <FillSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de rango */}
        <div className="fl-subblock">
          <h3 className="fl-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de rango de relleno</h3>
          <p className="muted">
            Seguí el recorrido de <code>fill(0, 1, 3)</code>: normalización de índices, asignación en el rango
            exclusivo y retorno del mismo arreglo mutado.
          </p>
          <FillExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Rellenar todo el arreglo</h4>
            <CodeBlock code={`const arr = [1, 2, 3];\narr.fill(0);\n// → [0, 0, 0]`} />
          </div>
          <div className="example-item">
            <h4>2. Rango con start y end (end exclusivo)</h4>
            <CodeBlock code={`const arr = [1, 2, 3, 4];\narr.fill(9, 1, 3);\n// → [1, 9, 9, 4]`} />
          </div>
          <div className="example-item">
            <h4>3. Índices negativos</h4>
            <CodeBlock code={`const arr = ["a", "b", "c", "d"];\narr.fill("*", -2);\n// → ["a", "b", "*", "*"]`} />
          </div>
          <div className="example-item">
            <h4>4. Inicializar un arreglo de tamaño fijo</h4>
            <CodeBlock code={`const ceros = new Array(4).fill(0);\n// ceros → [0, 0, 0, 0]`} />
          </div>
          <div className="example-item">
            <h4>5. Rango vacío cuando start &gt;= end</h4>
            <CodeBlock code={`const arr = [10, 20, 30];\narr.fill(5, 2, 1); // [10, 20, 30]`} />
          </div>
          <div className="example-item">
            <h4>6. Misma referencia de objeto en todas las celdas</h4>
            <CodeBlock code={`const refs = new Array(2).fill({ ok: false });\nrefs[0].ok = true;\n// refs[1].ok → true (mismo objeto)`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que fill() devuelve un arreglo nuevo sin mutar</strong>
              <code>fill()</code> modifica el arreglo original <em>in-place</em> y devuelve esa misma referencia.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Incluir el índice end en el relleno</strong>
              <code>end</code> es <strong>exclusivo</strong>: el relleno abarca desde <code>start</code> hasta{" "}
              <code>end - 1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un objeto esperando copias independientes</strong>
              Si pasás un objeto como <code>value</code>, todas las posiciones rellenadas apuntan a la{" "}
              <strong>misma referencia</strong>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que fill() extienda la longitud del arreglo</strong>
              <code>fill()</code> solo sobrescribe posiciones existentes dentro de <code>[0, length)</code>; nunca
              aumenta <code>length</code>.
            </div>
          </div>
        </div>

        <FillChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Inicialización de buffers o tablas:</strong> crear arreglos de longitud
            conocida rellenos de ceros, banderas o marcadores iniciales.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Reinicio de un tramo de estado:</strong> limpiar o resetear un rango
            de posiciones dentro de un arreglo mutable existente.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Relleno parcial con índices negativos:</strong> sobrescribir los últimos
            elementos de un arreglo sin calcular <code>length - n</code>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>fill()</code> con <code>copyWithin()</code>, <code>slice()</code>, <code>splice()</code> y{" "}
          <code>Array.from()</code>. <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <FillConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método copyWithin():</strong> muta <em>in-place</em> igual que <code>fill()</code>, pero copia
            elementos existentes del propio arreglo en vez de asignar un valor estático.
          </p>
          <p>
            <strong>Método slice():</strong> usa el mismo rango <code>[start, end)</code> con <code>end</code>{" "}
            exclusivo, pero devuelve un <strong>nuevo arreglo</strong> sin mutar el original.
          </p>
          <p>
            <strong>Método splice():</strong> muta <em>in-place</em> y puede cambiar <code>length</code>;{" "}
            <code>fill()</code> conserva <code>length</code>.
          </p>
          <p>
            <strong>Array.from():</strong> permite crear un nuevo arreglo generando un valor distinto o nuevo
            objeto por cada índice.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <PaintBucket size={20} className="analogy-icon" />
          <p>
            <code>fill()</code> es como <strong>pasar un rodillo con la misma pintura sobre un tramo marcado de una estantería con casilleros numerados</strong>: pintás desde la marca inicial hasta antes de la marca final sobre los mismos casilleros, sin agregar ni quitar casilleros.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/fill"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.fill()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.prototype.fill
          </li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Layers, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayCopyWithinPage.css";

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
function CopyWithinFlowNode({ data }) {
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

function CopyWithinConceptNode({ data }) {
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

const nodeTypes = { cwFlow: CopyWithinFlowNode, cwConcept: CopyWithinConceptNode };

/* ══════════════════════════════════════════════
   CÁLCULO PURO DE copyWithin() SOBRE UN ARREGLO
   ══════════════════════════════════════════════ */
function normIdx(idx, len) {
  const n = Math.trunc(Number(idx));
  if (Number.isNaN(n)) return 0;
  return n < 0 ? Math.max(len + n, 0) : Math.min(n, len);
}

function computeCopyWithin(baseArr, targetRaw, startRaw, endRaw, hasEnd) {
  const len = baseArr.length;
  const to = normIdx(targetRaw, len);
  const from = normIdx(startRaw, len);
  const finalPos = hasEnd ? normIdx(endRaw, len) : len;

  const count = Math.min(Math.max(finalPos - from, 0), len - to);
  const snapshotSource = baseArr.slice(from, from + count);
  const nextArr = [...baseArr];

  const overwrittenIndices = [];
  for (let i = 0; i < count; i++) {
    nextArr[to + i] = snapshotSource[i];
    overwrittenIndices.push(to + i);
  }

  const sourceIndices = [];
  for (let i = 0; i < count; i++) {
    sourceIndices.push(from + i);
  }

  return {
    to,
    from,
    finalPos,
    count,
    snapshotSource,
    nextArr,
    sourceIndices,
    overwrittenIndices,
  };
}

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const INITIAL_ITEMS = ["A", "B", "C", "D", "E"]; // length = 5

const PRESETS = [
  { id: "p1", label: "copyWithin(0, 3) → [D,E,C,D,E]", target: "0", start: "3", end: "", hasEnd: false },
  { id: "p2", label: "copyWithin(1, 0, 2) → [A,A,B,D,E]", target: "1", start: "0", end: "2", hasEnd: true },
  { id: "p3", label: "copyWithin(-2, 0, 2) → [A,B,C,A,B]", target: "-2", start: "0", end: "2", hasEnd: true },
  { id: "p4", label: "copyWithin(0, -1) → [E,B,C,D,E]", target: "0", start: "-1", end: "", hasEnd: false },
];

function CopyWithinSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [targetStr, setTargetStr] = useState("0");
  const [startStr, setStartStr] = useState("3");
  const [endStr, setEndStr] = useState("");
  const [hasEnd, setHasEnd] = useState(false);

  const calc = computeCopyWithin(INITIAL_ITEMS, targetStr, startStr, endStr, hasEnd);

  const applyPreset = (p) => {
    setPresetId(p.id);
    setTargetStr(p.target);
    setStartStr(p.start);
    setEndStr(p.end);
    setHasEnd(p.hasEnd);
  };

  const reset = () => {
    applyPreset(PRESETS[0]);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="cw-presets">
          <span className="cw-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`cw-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => applyPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Argumentos target, start, end */}
        <div className="cw-args-bar">
          <label className="cw-field">
            <span>target:</span>
            <input
              type="number"
              className="sim-input cw-num-input"
              value={targetStr}
              onChange={(e) => {
                setPresetId("");
                setTargetStr(e.target.value);
              }}
            />
          </label>
          <label className="cw-field">
            <span>start:</span>
            <input
              type="number"
              className="sim-input cw-num-input"
              value={startStr}
              onChange={(e) => {
                setPresetId("");
                setStartStr(e.target.value);
              }}
            />
          </label>
          <label className="cw-field cw-check-field">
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
            className="sim-input cw-num-input"
            value={endStr}
            disabled={!hasEnd}
            placeholder="length"
            onChange={(e) => {
              setPresetId("");
              setEndStr(e.target.value);
            }}
          />
        </div>

        {/* Arreglo con origen y destino resaltados */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo ({INITIAL_ITEMS.length} elementos) · Origen [{calc.from}..{Math.max(calc.from, calc.from + calc.count - 1)}] → Destino [{calc.to}..{Math.max(calc.to, calc.to + calc.count - 1)}]
          </div>

          <div className="sim-array cw-array">
            {INITIAL_ITEMS.map((origEl, i) => {
              const isSrc = calc.sourceIndices.includes(i);
              const isDst = calc.overwrittenIndices.includes(i);
              const afterVal = calc.nextArr[i];

              return (
                <motion.div
                  key={i}
                  className={`sim-cell cw-cell ${isDst ? "cw-dst" : isSrc ? "cw-src" : ""}`}
                  animate={isDst ? { scale: [1, 1.08, 1.03] } : { scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isDst && <span className="cw-badge dst">DESTINO</span>}
                  {!isDst && isSrc && <span className="cw-badge src">ORIGEN</span>}
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="cw-orig-mini">antes: {origEl}</span>
                  <span className="sim-cell-value cw-after-val">{afterVal}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="cw-trace-line">
            Índices normalizados: <code>target = {calc.to}</code>, <code>start = {calc.from}</code>,{" "}
            <code>end = {calc.finalPos}</code> → copia <strong>{calc.count}</strong> elemento(s):{" "}
            <code>[{calc.snapshotSource.map(fmt).join(", ")}]</code>. La longitud se mantiene en{" "}
            <strong>{calc.nextArr.length}</strong>.
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className="cw-return has">
          <div className="cw-return-label">📤 Arreglo resultante (misma referencia · mutado in-place)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={calc.nextArr.join("-")}
              className="cw-return-value"
              initial={{ opacity: 0, y: -10, scale: 0.94 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              [{calc.nextArr.map(fmt).join(", ")}]
            </motion.div>
          </AnimatePresence>
          <div className="cw-return-type">
            length: {calc.nextArr.length} (sin cambios) · elementos copiados: {calc.count}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => applyPreset(PRESETS[1])}>
            <Layers size={14} /> Probar con end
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
          <span className="state-label">target / start / end</span>
          <span className="state-value accent" style={{ fontSize: 14 }}>
            {calc.to} / {calc.from} / {calc.finalPos}
          </span>
          <span className="state-desc">
            Índices normalizados dentro de <code>0..{INITIAL_ITEMS.length}</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">elementos copiados</span>
          <motion.span
            key={calc.count}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {calc.count}
          </motion.span>
          <span className="state-desc">
            Se trunca si excede <code>length - target</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud (length)</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            {calc.nextArr.length} (FIJA)
          </span>
          <span className="state-desc">
            Nunca aumenta ni reduce el tamaño del arreglo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value state-badge cw-st-mut">
            🟡 MUTA IN-PLACE
          </span>
          <span className="state-desc">
            Sobrescribe en el mismo arreglo y retorna esa referencia.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + RANGO DE COPIA
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · normalizar", line: "// normaliza target, start y end (negativos suman length)" },
  { tag: "paso 2 · leer rango", line: "const slice = arr.slice(from, finalPos); // rango [start, end)" },
  { tag: "paso 3 · sobrescribir", line: "// escribe desde `to` sin extender `arr.length`" },
  { tag: "paso 4 · salida única", line: "// muta `arr` in-place y retorna el mismo `arr`" },
];

function CopyWithinExecutionFlow() {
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
      type: "cwFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · ÍNDICES",
        title: "copyWithin(0, 2, 4)",
        desc: "target=0 · start=2 · end=4",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "cwFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · RANGO [2, 4)",
        title: "Toma [2] y [3]",
        desc: "end (4) es exclusivo",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "cwFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · ESCRIBIR EN 0",
        title: "Copia en [0] y [1]",
        desc: "muta in-place · length igual",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outSame",
      type: "cwFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · MISMO ARRAY",
        title: "arr mutado y retornado",
        desc: "res === arr · misma length",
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
        <span className="cw-flow-expr">
          <code>[&quot;a&quot;, &quot;b&quot;, &quot;c&quot;, &quot;d&quot;].copyWithin(0, 2, 4)</code>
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
          <div className="exec-code-header">🖥️ Rango [start, end) y copia hacia target</div>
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

          {/* Esquema del rango */}
          <div className="cw-range-strip">
            <div className="cw-range-title">📐 Rango en [&quot;a&quot;, &quot;b&quot;, &quot;c&quot;, &quot;d&quot;]</div>
            <div className="cw-range-cells">
              <div className="cw-r-cell dst">[0] &quot;a&quot; → &quot;c&quot; (target=0)</div>
              <div className="cw-r-cell dst">[1] &quot;b&quot; → &quot;d&quot;</div>
              <div className="cw-r-cell src">[2] &quot;c&quot; (start=2)</div>
              <div className="cw-r-cell excl">[3] &quot;d&quot; (antes de end=4)</div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo copia el rango"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && '✅ arr mutado a ["c", "d", "c", "d"] y retornado (misma referencia)'}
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
    code: `const arr = [1, 2, 3, 4, 5];\nconsole.log(arr.copyWithin(0, 3));`,
    question: "¿Qué devuelve y en qué queda `arr` tras `arr.copyWithin(0, 3)`?",
    hint: "`start = 3`, `end` por defecto es `length` (5) → copia [4, 5] desde el índice 0.",
    options: [
      { text: "[4, 5, 3, 4, 5]", correct: true, feedback: "✅ Copia los elementos desde índice 3 hasta el final ([4, 5]) a partir del índice 0." },
      { text: "[4, 5, 3, 4, 5, 4, 5]", correct: false, feedback: "❌ `copyWithin()` nunca aumenta la longitud del arreglo." },
      { text: "[3, 4, 5, 4, 5]", correct: false, feedback: "❌ El índice 3 contiene 4, no 3." },
      { text: "[1, 2, 3, 4, 5]", correct: false, feedback: "❌ Sí muta el arreglo sobrescribiendo desde el índice 0." },
    ],
    explanation: "`copyWithin(0, 3)` copia desde el índice 3 al final (`4, 5`) hacia la posición `0` sin cambiar `length`.",
  },
  {
    code: `const arr = ["a", "b", "c", "d"];\nconsole.log(arr.copyWithin(1, 0, 2));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `[\"a\", \"b\", \"c\", \"d\"].copyWithin(1, 0, 2)`?",
    hint: "`end = 2` es exclusivo: toma los índices 0 y 1 (\"a\", \"b\") y los copia a partir del índice 1.",
    options: [
      { text: '["a", "a", "b", "d"]', correct: true, feedback: '✅ Toma índices [0..1] ("a", "b") y los escribe en [1..2], conservando [0]="a" y [3]="d".' },
      { text: '["a", "a", "b", "c"]', correct: false, feedback: "❌ El último elemento en el índice 3 no se sobrescribe (solo se copian 2 elementos)." },
      { text: '["b", "c", "c", "d"]', correct: false, feedback: "❌ `start` es 0, no 1." },
      { text: '["a", "b", "c", "d"]', correct: false, feedback: "❌ Sí sobrescribe las posiciones 1 y 2." },
    ],
    explanation: "El rango `[start, end)` incluye `0` y `1` (`end = 2` no se incluye), copiando 2 elementos a partir de `target = 1`.",
  },
  {
    code: `const orig = [10, 20, 30];\nconst res = orig.copyWithin(0, 1);\nconsole.log(res === orig, orig);`,
    question: "¿Qué imprime `res === orig` y `orig`?",
    hint: "`copyWithin()` muta el arreglo original in-place y devuelve la misma referencia.",
    options: [
      { text: "true   ·   [20, 30, 30]", correct: true, feedback: "✅ `res === orig` es `true` porque `copyWithin()` muta `orig` y retorna ese mismo arreglo." },
      { text: "false   ·   [20, 30, 30]", correct: false, feedback: "❌ No crea un arreglo nuevo; retorna el mismo arreglo mutado." },
      { text: "true   ·   [10, 20, 30]", correct: false, feedback: "❌ `orig` sí es mutado in-place." },
      { text: "false   ·   [10, 20, 30]", correct: false, feedback: "❌ Muta `orig` y retorna la misma referencia." },
    ],
    explanation: "`copyWithin()` es mutador: modifica el arreglo original y devuelve su misma referencia.",
  },
  {
    code: `const arr = [1, 2, 3, 4];\nconsole.log(arr.copyWithin(-1, 0, 1));`,
    question: "¿Qué devuelve `[1, 2, 3, 4].copyWithin(-1, 0, 1)`?",
    hint: "`target = -1` apunta al último índice (3); `start = 0, end = 1` toma el elemento del índice 0 (`1`).",
    options: [
      { text: "[1, 2, 3, 1]", correct: true, feedback: "✅ Copia el índice 0 (`1`) hacia el último índice (-1 → índice 3)." },
      { text: "[1, 2, 1, 4]", correct: false, feedback: "❌ -1 es el último elemento (índice 3), no el índice 2." },
      { text: "[4, 2, 3, 4]", correct: false, feedback: "❌ `target` es -1 (destino final), no 0." },
      { text: "[1, 2, 3, 4, 1]", correct: false, feedback: "❌ No agrega un elemento extra; sobrescribe el índice 3." },
    ],
    explanation: "Los índices negativos también funcionan en `target`, `start` y `end`, sumando `length`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.copyWithin(0, 5));`,
    question: "⚠️ Caso trampa: ¿qué pasa cuando `start` (5) es mayor o igual que `length` (3)?",
    hint: "Si `start` normalizado queda en `length` (3), el rango `[3, 3)` está vacío y no copia nada.",
    options: [
      { text: "[1, 2, 3] (sin cambios, sin error)", correct: true, feedback: "✅ `start` se acota a `length` (3), dejando 0 elementos para copiar y sin lanzar error." },
      { text: "RangeError", correct: false, feedback: "❌ `copyWithin()` no lanza RangeError por índices fuera de límite; los normaliza/acota." },
      { text: "[undefined, 2, 3]", correct: false, feedback: "❌ No copia `undefined`." },
      { text: "[1, 2, 3, undefined, undefined]", correct: false, feedback: "❌ No extiende el arreglo." },
    ],
    explanation: "`copyWithin()` normaliza y acota los índices dentro de `[0, length]`; si el rango queda vacío, no altera elementos.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.copyWithin(0, 2, 1));`,
    question: "¿Qué devuelve `[1, 2, 3].copyWithin(0, 2, 1)` cuando `start` (2) > `end` (1)?",
    hint: "Cuando `start >= end` tras normalizar, no hay elementos en el rango `[start, end)` para copiar.",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ Como `start` (2) es mayor que `end` (1), no se copia ningún elemento." },
      { text: "[3, 2, 3]", correct: false, feedback: "❌ No invierte ni retrocede cuando `start > end`." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "[2, 2, 3]", correct: false, feedback: "❌ No copia nada." },
    ],
    explanation: "Si el índice inicial normalizado es mayor o igual que el final normalizado, el rango está vacío y no se copia nada.",
  },
  {
    code: `const arr = ["x", "y", "z"];\nconsole.log(arr.copyWithin(2, 0));`,
    question: "⚠️ Caso trampa: ¿qué pasa si se copian 2 elementos a partir del índice `target = 2` en un arreglo de longitud 3?",
    hint: "La longitud del arreglo es 3 (índices 0, 1, 2): los elementos que exceden `length` se truncan.",
    options: [
      { text: '["x", "y", "x"] (solo cabe "x" en el índice 2)', correct: true, feedback: '✅ En el índice 2 cabe solo 1 elemento ("x"); "y" no extiende el arreglo.' },
      { text: '["x", "y", "x", "y"]', correct: false, feedback: "❌ `copyWithin()` jamás agranda el arreglo." },
      { text: '["x", "y", "y"]', correct: false, feedback: "❌ `start` es 0, cuyo valor es \"x\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; simplemente copia hasta llenar `length`." },
    ],
    explanation: "`copyWithin()` respeta la longitud fija del arreglo y descarta lo que exceda `length - target`.",
  },
  {
    code: `const arr = [10, 20, 30];\nconsole.log(arr.copyWithin(0));`,
    question: "¿Qué ocurre si llamás a `arr.copyWithin(0)` pasando solo `target`?",
    hint: "`start` por defecto es `0` y `end` por defecto es `length`.",
    options: [
      { text: "[10, 20, 30]", correct: true, feedback: "✅ Copia desde 0 hasta el final sobre el índice 0, dejando los mismos valores." },
      { text: "[undefined, 20, 30]", correct: false, feedback: "❌ `start` por defecto es 0, no `undefined`." },
      { text: "[]", correct: false, feedback: "❌ Conserva los 3 elementos." },
      { text: "TypeError", correct: false, feedback: "❌ `start` y `end` son opcionales." },
    ],
    explanation: "`start` vale `0` por defecto y `end` vale `length` por defecto.",
  },
  {
    code: `const arr = ["a", "b", "c", "d"];\nconsole.log(arr.copyWithin(1, -2));`,
    question: "¿Qué devuelve `[\"a\", \"b\", \"c\", \"d\"].copyWithin(1, -2)`?",
    hint: "`start = -2` → índice 2 (`\"c\"`), hasta el final (`\"d\"`), copiado desde el índice 1.",
    options: [
      { text: '["a", "c", "d", "d"]', correct: true, feedback: '✅ Copia ["c", "d"] a partir del índice 1: [0]="a", [1]="c", [2]="d", [3]="d".' },
      { text: '["a", "b", "c", "d"]', correct: false, feedback: '❌ Sí sobrescribe índices 1 y 2 con "c" y "d".' },
      { text: '["c", "d", "c", "d"]', correct: false, feedback: "❌ `target` es 1, no 0." },
      { text: '["a", "c", "c", "d"]', correct: false, feedback: "❌ Copia dos elementos (\"c\" y \"d\")." },
    ],
    explanation: "`-2` equivale al índice 2, copiando `\"c\"` y `\"d\"` hacia las posiciones 1 y 2.",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.copyWithin(0, 0));`,
    question: "¿Qué devuelve `[].copyWithin(0, 0)` sobre un arreglo vacío?",
    hint: "Un arreglo vacío tiene `length === 0` y no tiene elementos que copiar.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sobre un arreglo vacío, devuelve el arreglo vacío [] sin errores." },
      { text: "[undefined]", correct: false, feedback: "❌ No agrega elementos a un arreglo vacío." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
      { text: "null", correct: false, feedback: "❌ Devuelve el arreglo vacío [] ." },
    ],
    explanation: "En un arreglo vacío `[]`, `copyWithin()` retorna `[]` sin modificar su longitud.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás copyWithin() al 100%: rangos [start, end), mutación in-place y longitud fija." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá que `end` es exclusivo y que `length` nunca cambia, y reintentá." };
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

function CopyWithinChallenge() {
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
  copyWithin: {
    emoji: "📋",
    title: "copyWithin(target, start, end)",
    desc: "copia un rango interno MUTANDO in-place",
    code: `const arr = [1, 2, 3, 4, 5];\narr.copyWithin(0, 3); // muta arr → [4, 5, 3, 4, 5]`,
    role: "Núcleo de esta página: copia una secuencia interna de elementos [start, end) hacia otra posición target dentro del mismo arreglo, sin modificar length.",
    muta: "SÍ (in-place)",
    cambiaLength: "NO",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Mismo Array",
  },
  sliceMethod: {
    emoji: "✂️",
    title: "slice(start, end)",
    desc: "extrae copia SIN mutar en nuevo Array",
    code: `const arr = [1, 2, 3, 4, 5];\narr.slice(3); // devuelve [4, 5] (no muta arr)`,
    role: "Extracción no mutadora: slice() toma un rango [start, end) y devuelve un nuevo arreglo con esos elementos sin tocar el original.",
    muta: "NO",
    cambiaLength: "Nuevo Array",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Nuevo Array",
  },
  fillMethod: {
    emoji: "🖌️",
    title: "fill(value, start, end)",
    desc: "rellena un rango con un MISMO valor",
    code: `const arr = [1, 2, 3, 4];\narr.fill(0, 1, 3); // [1, 0, 0, 4]`,
    role: "Relleno uniforme: fill() escribe el mismo value en el rango [start, end) in-place; copyWithin() copia elementos existentes del propio arreglo.",
    muta: "SÍ (in-place)",
    cambiaLength: "NO",
    rangoEnd: "Exclusivo [start, end)",
    retorno: "Mismo Array",
  },
  spliceMethod: {
    emoji: "🔧",
    title: "splice(start, del, ...items)",
    desc: "inserta o elimina y SÍ cambia length",
    code: `const arr = [1, 2, 3, 4];\narr.splice(1, 2, 9); // [1, 9, 4] (cambia length)`,
    role: "Edición estructural: splice() puede insertar o borrar elementos cambiando la longitud; copyWithin() sobrescribe posiciones existentes manteniendo length.",
    muta: "SÍ (in-place)",
    cambiaLength: "SÍ",
    rangoEnd: "Usa deleteCount",
    retorno: "Eliminados",
  },
  withMethod: {
    emoji: "🔁",
    title: "with(index, value)",
    desc: "reemplaza 1 índice en un NUEVO Array",
    code: `const arr = [1, 2, 3];\narr.with(0, 9); // nuevo [9, 2, 3] (no muta arr)`,
    role: "Actualización inmutable: with() reemplaza un único índice devolviendo un nuevo arreglo sin mutar el original.",
    muta: "NO (nuevo Array)",
    cambiaLength: "NO (en copia)",
    rangoEnd: "Un solo índice",
    retorno: "Nuevo Array",
  },
};

function CopyWithinConceptMap() {
  const [selected, setSelected] = useState("copyWithin");

  const base = [
    { id: "copyWithin", position: { x: 330, y: 185 } },
    { id: "sliceMethod", position: { x: 30, y: 20 } },
    { id: "fillMethod", position: { x: 620, y: 20 } },
    { id: "spliceMethod", position: { x: 30, y: 350 } },
    { id: "withMethod", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "cwConcept",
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
      id: "e-cw-slice",
      source: "copyWithin",
      sourceHandle: "l",
      target: "sliceMethod",
      targetHandle: "b",
      label: "muta vs. nuevo Array",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-cw-fill",
      source: "copyWithin",
      sourceHandle: "r",
      target: "fillMethod",
      targetHandle: "b",
      label: "copia rango vs. valor fijo",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-cw-splice",
      source: "copyWithin",
      sourceHandle: "l",
      target: "spliceMethod",
      targetHandle: "t",
      label: "length fija vs. altera length",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-cw-with",
      source: "copyWithin",
      sourceHandle: "r",
      target: "withMethod",
      targetHandle: "t",
      label: "in-place vs. inmutable",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="cw-concept">
      <div className="cw-concept-flow">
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

      <div className="cw-detail">
        <div className="cw-detail-header">
          <span className="cw-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="cw-detail-title">{info.title}</h3>
            <p className="cw-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="cw-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="cw-meta-grid">
          {[
            ["Muta", info.muta],
            ["Cambia length", info.cambiaLength],
            ["Rango / end", info.rangoEnd],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="cw-meta-item">
              <span className="cw-meta-label">{k}</span>
              <span className="cw-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="cw-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-copywithin") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-copywithin", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.copyWithin() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayCopyWithinPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">📋</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">copyWithin()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.copyWithin()</code> es un método <strong>mutador</strong> que copia una secuencia de
          elementos de un arreglo hacia otra posición (<code>target</code>) dentro del{" "}
          <strong>mismo arreglo</strong>, sobrescribiendo los valores existentes sin modificar su{" "}
          <code>length</code> y devolviendo el mismo arreglo modificado.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES6 (ECMAScript 2015), está inspirado en la función <code>memmove</code> de C/C++: permite
          desplazar o duplicar bloques internos de un arreglo <em>in-place</em> (incluso cuando los rangos de origen y
          destino se superponen) sin asignar un arreglo nuevo ni alterar el tamaño del arreglo.
        </p>
        <CodeBlock
          code={`const letras = ["a", "b", "c", "d", "e"];\nletras.copyWithin(0, 3);\n// letras → ["d", "e", "c", "d", "e"] (mutado in-place, length = 5)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Mover o replicar un bloque interno de elementos dentro del mismo arreglo sin crear arreglos adicionales.</li>
          <li>Trabajar con buffers o arreglos de tamaño fijo donde se necesita desplazar datos <em>in-place</em>.</li>
          <li>Sobrescribir tramos específicos usando índices positivos o negativos (contando desde el final).</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.copyWithin(target, start, end)</code>, los índices se convierten a enteros truncando
          hacia cero. Si un índice es negativo, se le suma <code>arr.length</code>; luego se acotan al rango{" "}
          <code>[0, arr.length]</code>. Se lee el rango <code>[start, end)</code> (donde <code>end</code> es
          exclusivo y vale <code>arr.length</code> por defecto) y se escriben esos elementos a partir de{" "}
          <code>target</code>, truncando si exceden el final del arreglo y manteniendo <code>arr.length</code>{" "}
          constante.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="cw-param-list">
              <li>
                <code>target</code> <strong>(obligatorio)</strong>: índice entero donde se comenzará a escribir la
                secuencia copiada (si es negativo, se calcula como <code>length + target</code>).
              </li>
              <li>
                <code>start</code> <strong>(opcional, por defecto 0)</strong>: índice entero inicial (incluido)
                desde donde se empiezan a copiar elementos (si es negativo, <code>length + start</code>).
              </li>
              <li>
                <code>end</code> <strong>(opcional, por defecto array.length)</strong>: índice entero final{" "}
                <strong>exclusivo</strong> hasta donde se copian elementos (si es negativo, <code>length + end</code>).
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (el mismo arreglo mutado)</p>
            <p className="param-note">
              Devuelve el mismo arreglo modificado <em>in-place</em>; su <code>length</code> no cambia.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="cw-subblock">
          <h3 className="cw-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Probá los presets o ajustá <code>target</code>, <code>start</code> y <code>end</code> en vivo para
            ver qué celdas actúan como <strong>origen</strong>, cuáles son sobrescritas como{" "}
            <strong>destino</strong> y cómo se mantiene fija la longitud del arreglo.
          </p>
          <CopyWithinSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de rango */}
        <div className="cw-subblock">
          <h3 className="cw-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de rango de copia</h3>
          <p className="muted">
            Seguí el recorrido de <code>copyWithin(0, 2, 4)</code>: lectura del rango <code>[start, end)</code> con{" "}
            <code>end</code> exclusivo, escritura en <code>target</code> y retorno del mismo arreglo mutado.
          </p>
          <CopyWithinExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Copia desde start hasta el final (end omitido)</h4>
            <CodeBlock code={`const arr = [1, 2, 3, 4, 5];\narr.copyWithin(0, 3);\n// → [4, 5, 3, 4, 5]`} />
          </div>
          <div className="example-item">
            <h4>2. Rango acotado con start y end (end exclusivo)</h4>
            <CodeBlock code={`const arr = ["a", "b", "c", "d"];\narr.copyWithin(1, 0, 2);\n// → ["a", "a", "b", "d"]`} />
          </div>
          <div className="example-item">
            <h4>3. Índices negativos</h4>
            <CodeBlock code={`const arr = [1, 2, 3, 4];\narr.copyWithin(-1, 0, 1);\n// → [1, 2, 3, 1]`} />
          </div>
          <div className="example-item">
            <h4>4. Muta el arreglo original y conserva length</h4>
            <CodeBlock code={`const orig = ["x", "y", "z"];\nconst res = orig.copyWithin(0, 2);\n// orig → ["z", "y", "z"] · res === orig · length === 3`} />
          </div>
          <div className="example-item">
            <h4>5. Rango vacío (start &gt;= end o start fuera de rango)</h4>
            <CodeBlock code={`const arr = [10, 20, 30];\narr.copyWithin(0, 2, 1); // [10, 20, 30]`} />
          </div>
          <div className="example-item">
            <h4>6. Solapamiento de origen y destino</h4>
            <CodeBlock code={`const nums = [1, 2, 3, 4, 5];\nnums.copyWithin(1, 0, 3);\n// → [1, 1, 2, 3, 5] (length sigue siendo 5)`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que copyWithin() no muta el arreglo original</strong>
              <code>copyWithin()</code> modifica el arreglo <em>in-place</em> y retorna esa misma referencia.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Incluir el índice end en el rango copiado</strong>
              El parámetro <code>end</code> es <strong>exclusivo</strong>: el rango copiado abarca desde{" "}
              <code>start</code> hasta <code>end - 1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que el arreglo crezca cuando se copia cerca del final</strong>
              <code>copyWithin()</code> nunca aumenta <code>length</code>; los elementos que superen el final del
              arreglo se truncan.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar RangeError cuando un índice excede length</strong>
              Los índices fuera de límites se normalizan/acotan y no arrojan <code>RangeError</code>.
            </div>
          </div>
        </div>

        <CopyWithinChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Desplazamiento de ventanas deslizantes en arreglos fijos:</strong> mover
            una porción de datos hacia el inicio o final sin reasignar todo el contenedor.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Duplicación rápida de patrones o tramos:</strong> repetir una sección de
            elementos dentro del mismo arreglo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Operaciones sobre buffers y arrays tipados:</strong> manipular bloques de
            bytes o números <em>in-place</em>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>copyWithin()</code> con <code>slice()</code>, <code>fill()</code>, <code>splice()</code> y{" "}
          <code>with()</code>. <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <CopyWithinConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método slice():</strong> también usa un rango <code>[start, end)</code> con <code>end</code>{" "}
            exclusivo, pero devuelve un <strong>nuevo arreglo</strong> sin mutar el original.
          </p>
          <p>
            <strong>Método fill():</strong> muta <em>in-place</em> igual que <code>copyWithin()</code>, pero rellena
            el rango con un <strong>mismo valor</strong> en lugar de copiar elementos existentes.
          </p>
          <p>
            <strong>Método splice():</strong> muta <em>in-place</em> y puede alterar <code>length</code> al insertar o
            eliminar elementos; <code>copyWithin()</code> conserva <code>length</code>.
          </p>
          <p>
            <strong>Método with():</strong> reemplaza un índice devolviendo un <strong>nuevo arreglo</strong> sin
            mutar el original.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Layers size={20} className="analogy-icon" />
          <p>
            <code>copyWithin()</code> es como <strong>copiar un tramo de casillas dentro de la misma pizarra magnética y pegar las fichas encima de otras casillas de la misma pizarra</strong>: no agregás casillas nuevas ni creás otra pizarra, solo sobrescribís las posiciones indicadas en el lugar.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/copyWithin"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.copyWithin()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.prototype.copyWithin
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
import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Copy, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayToReversedPage.css";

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
function ToReversedFlowNode({ data }) {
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

function ToReversedConceptNode({ data }) {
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

const nodeTypes = { trevFlow: ToReversedFlowNode, trevConcept: ToReversedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "p1",
    label: "[1, 2, 3, 4]",
    cells: [
      { value: 1, hole: false },
      { value: 2, hole: false },
      { value: 3, hole: false },
      { value: 4, hole: false },
    ],
  },
  {
    id: "p2",
    label: '["A", "B", "C"]',
    cells: [
      { value: "A", hole: false },
      { value: "B", hole: false },
      { value: "C", hole: false },
    ],
  },
  {
    id: "p3",
    label: "[10, , 30] (hueco)",
    cells: [
      { value: 10, hole: false },
      { value: undefined, hole: true },
      { value: 30, hole: false },
    ],
  },
  {
    id: "p4",
    label: "[] (vacío)",
    cells: [],
  },
];

function ToReversedSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [cells, setCells] = useState(PRESETS[0].cells);
  const [newItemVal, setNewItemVal] = useState("5");
  const [applied, setApplied] = useState(true);

  const selectPreset = (p) => {
    setPresetId(p.id);
    setCells(p.cells);
    setApplied(true);
  };

  const addElement = (e) => {
    e.preventDefault();
    const trimmed = newItemVal.trim();
    if (!trimmed) return;
    const parsed = Number.isNaN(Number(trimmed)) ? trimmed : Number(trimmed);
    setPresetId("");
    setCells((prev) => [...prev, { value: parsed, hole: false }]);
    setNewItemVal("");
    setApplied(true);
  };

  const reset = () => {
    selectPreset(PRESETS[0]);
    setNewItemVal("5");
  };

  const holeCount = cells.filter((c) => c.hole).length;
  const reversedCells = [...cells].reverse().map((c) => ({
    value: c.hole ? undefined : c.value,
    wasHole: c.hole,
  }));

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="trev-presets">
          <span className="trev-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`trev-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Agregar elemento para probar en vivo */}
        <form className="trev-add-form" onSubmit={addElement}>
          <input
            className="sim-input"
            value={newItemVal}
            onChange={(e) => setNewItemVal(e.target.value)}
            placeholder="Agregar elemento al original…"
          />
          <button type="submit" className="sim-btn-primary">
            + Agregar al original
          </button>
        </form>

        {/* Arreglo original intacto */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (intacto · {cells.length} elementos)
          </div>
          <div className="sim-array trev-array">
            {cells.length === 0 ? (
              <span className="sim-empty">[] (vacío)</span>
            ) : (
              cells.map((c, i) => (
                <div key={i} className={`sim-cell trev-cell ${c.hole ? "trev-hole" : ""}`}>
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value">{c.hole ? "<vacío>" : c.value}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bloque de retorno: nuevo arreglo invertido */}
        <div className="trev-return has">
          <div className="trev-return-label">
            📤 Nuevo arreglo retornado por arr.toReversed() (copia ≠ original)
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${presetId}-${cells.length}-${applied}`}
              className="sim-array trev-array trev-result-array"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {reversedCells.length === 0 ? (
                <span className="sim-empty">[] (nuevo Array vacío)</span>
              ) : (
                reversedCells.map((rc, i) => (
                  <div key={i} className={`sim-cell trev-cell trev-rev-cell ${rc.wasHole ? "trev-undef" : ""}`}>
                    <span className="sim-cell-index">[{i}]</span>
                    <span className="sim-cell-value">{rc.wasHole ? "undefined" : rc.value}</span>
                  </div>
                ))
              )}
            </motion.div>
          </AnimatePresence>

          <div className="trev-return-type">
            Nuevo Array · length: {reversedCells.length} · original sin mutar
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => setApplied((a) => !a)}>
            <Copy size={14} /> Refrescar copia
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
          <span className="state-label">longitud (length)</span>
          <motion.span
            key={cells.length}
            className="state-value accent"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {cells.length}
          </motion.span>
          <span className="state-desc">
            La copia conserva exactamente el mismo <code>length</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · COPIA NUEVA
          </span>
          <span className="state-desc">
            No muta el arreglo original; retorna uno nuevo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">huecos (sparse)</span>
          <span className="state-value" style={{ color: holeCount > 0 ? "#fbbf24" : "#a3a3a3", fontSize: 14 }}>
            {holeCount > 0 ? `${holeCount} → undefined` : "0 huecos"}
          </span>
          <span className="state-desc">
            Los huecos se leen y escriben como <code>undefined</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className="state-value state-badge trev-st-ok">
            🟢 COPIA INVERTIDA
          </span>
          <span className="state-desc">
            Original intacto y nuevo arreglo invertido listo.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + COPIA INMUTABLE
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · leer original", line: "// recorre `arr` desde el último índice hacia el 0" },
  { tag: "paso 2 · crear copia", line: "const copy = new Array(arr.length); // arreglo nuevo" },
  { tag: "paso 3 · invertir orden", line: "// coloca arr[length - 1 - i] en copy[i] (sin mutar arr)" },
  { tag: "paso 4 · doble salida", line: "// salida A: arr original intacto | salida B: nuevo Array" },
];

function ToReversedExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outs"];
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

  const keyOf = (id) => (id === "outOrig" || id === "outCopy" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "trevFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · LECTURA",
        title: "Lee ['a', 'b', 'c']",
        desc: "desde el final al inicio",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "trevFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · NUEVO ARRAY",
        title: "Crea copia nueva",
        desc: "misma length (3)",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "trevFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · INVERTIR",
        title: "Ordena en la copia",
        desc: "original sin tocar",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outOrig",
      type: "trevFlow",
      position: { x: 45, y: 405 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "['a', 'b', 'c']",
        desc: "intacto · sin mutar",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outCopy",
      type: "trevFlow",
      position: { x: 310, y: 405 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: "['c', 'b', 'a']",
        desc: "nuevo Array retornado",
        color: "#4ade80",
        state: stateOf("outCopy"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outOrig", ""],
    ["s3", "outCopy", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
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
        <span className="trev-flow-expr">
          <code>[&quot;a&quot;, &quot;b&quot;, &quot;c&quot;].toReversed()</code>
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
          <div className="exec-code-header">🖥️ Copia inmutable invertida</div>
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

          {/* Esquema de copia inmutable */}
          <div className="trev-diff-strip">
            <div className="trev-diff-title">🔄 Original vs. Nuevo Array</div>
            <div className="trev-diff-line">
              <span>Original:</span>
              <code>[&quot;a&quot;, &quot;b&quot;, &quot;c&quot;]</code>
            </div>
            <div className="trev-diff-line">
              <span>Retorno:</span>
              <code className="trev-txt-ok">[&quot;c&quot;, &quot;b&quot;, &quot;a&quot;]</code>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver la copia inmutable"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && '✅ Doble salida: original ["a", "b", "c"] intacto + copia ["c", "b", "a"]'}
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
    code: `const orig = [1, 2, 3];\nconst inv = orig.toReversed();\nconsole.log(orig, inv);`,
    question: "¿Qué imprime `orig` y `inv`?",
    hint: "`toReversed()` no muta `orig` y devuelve un nuevo arreglo con los elementos en orden inverso.",
    options: [
      { text: "[1, 2, 3]   ·   [3, 2, 1]", correct: true, feedback: "✅ `orig` queda [1, 2, 3] e `inv` es un nuevo arreglo [3, 2, 1]." },
      { text: "[3, 2, 1]   ·   [3, 2, 1]", correct: false, feedback: "❌ `toReversed()` no muta `orig`; conserva [1, 2, 3]." },
      { text: "[1, 2, 3]   ·   [1, 2, 3]", correct: false, feedback: "❌ `inv` tiene los elementos en orden inverso: [3, 2, 1]." },
      { text: "[3, 2, 1]   ·   [1, 2, 3]", correct: false, feedback: "❌ Es al revés: `orig` no muta y `inv` está invertido." },
    ],
    explanation: "`toReversed()` devuelve un nuevo arreglo invertido sin modificar el arreglo original.",
  },
  {
    code: `const a = ["x", "y"];\nconst b = a.toReversed();\nconsole.log(a === b);`,
    question: "¿Qué imprime `a === b`?",
    hint: "`toReversed()` crea y retorna una nueva instancia de Array.",
    options: [
      { text: "false", correct: true, feedback: "✅ `b` es un arreglo nuevo distinto de `a` (`a === b` es `false`)." },
      { text: "true", correct: false, feedback: "❌ `toReversed()` retorna un nuevo Array, no la misma referencia." },
      { text: "undefined", correct: false, feedback: "❌ `===` siempre evalúa a true o false." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación válida." },
    ],
    explanation: "`toReversed()` siempre retorna un nuevo arreglo (`a !== b`).",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.toReversed());`,
    question: "¿Qué devuelve `[].toReversed()`?",
    hint: "Devuelve un nuevo arreglo vacío [] .",
    options: [
      { text: "[]", correct: true, feedback: "✅ Devuelve un nuevo arreglo vacío []." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve [], no undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve []." },
      { text: "RangeError", correct: false, feedback: "❌ `toReversed()` no lanza error en arreglos vacíos." },
    ],
    explanation: "[].toReversed() devuelve un nuevo arreglo vacío.",
  },
  {
    code: `const nums = [10, 2, 1];\nconsole.log(nums.toReversed());`,
    question: "⚠️ Caso trampa: ¿`toReversed()` ordena los números de menor a mayor o solo invierte el orden actual?",
    hint: "`toReversed()` no ordena por valor; solo invierte la posición de los elementos del arreglo.",
    options: [
      { text: "[1, 2, 10] (solo invierte el orden actual)", correct: true, feedback: "✅ Invierte [10, 2, 1] → [1, 2, 10] sin realizar ordenamiento por criterio." },
      { text: "[1, 2, 10] (ordenado numéricamente)", correct: false, feedback: "❌ Coincide el resultado visual, pero el motivo es invertir el orden, no ordenar." },
      { text: "[10, 2, 1]", correct: false, feedback: "❌ Sí invierte el orden de los elementos." },
      { text: "[2, 1, 10]", correct: false, feedback: "❌ El último elemento (1) pasa al índice 0." },
    ],
    explanation: "`toReversed()` invierte el orden de los elementos sin comparar ni ordenar valores.",
  },
  {
    code: `const sparse = [1, , 3];\nconst inv = sparse.toReversed();\nconsole.log(inv);`,
    question: "⚠️ Caso trampa: ¿cómo trata `toReversed()` los huecos en un sparse array como `[1, , 3]`?",
    hint: "`toReversed()` siempre crea un arreglo denso y trata los huecos como `undefined`.",
    options: [
      { text: "[3, undefined, 1]", correct: true, feedback: "✅ `toReversed()` lee el hueco como `undefined` y produce un arreglo denso [3, undefined, 1]." },
      { text: "[3, <1 empty item>, 1]", correct: false, feedback: "❌ A diferencia de `reverse()`, `toReversed()` materializa los huecos como `undefined`." },
      { text: "[3, 1]", correct: false, feedback: "❌ Conserva la longitud 3 colocando `undefined` en el medio." },
      { text: "TypeError", correct: false, feedback: "❌ Funciona sin error sobre sparse arrays." },
    ],
    explanation: "`toReversed()` siempre crea un arreglo denso donde los huecos se asignan como `undefined`.",
  },
  {
    code: `const orig = [{ n: 1 }, { n: 2 }];\nconst inv = orig.toReversed();\ninv[0].n = 99;\nconsole.log(orig[1].n);`,
    question: "⚠️ Caso trampa: ¿qué imprime `orig[1].n`? (Copia superficial)",
    hint: "La copia del arreglo es superficial: los objetos internos siguen compartiendo referencia.",
    options: [
      { text: "99", correct: true, feedback: "✅ `inv[0]` es el mismo objeto que `orig[1]`, así que mutar `.n` se refleja en ambos." },
      { text: "2", correct: false, feedback: "❌ `toReversed()` hace copia superficial del arreglo, no clona objetos anidados." },
      { text: "1", correct: false, feedback: "❌ `orig[1]` era `{ n: 2 }`, que pasó a `inv[0]`." },
      { text: "undefined", correct: false, feedback: "❌ La propiedad `.n` existe y vale 99." },
    ],
    explanation: "`toReversed()` crea un nuevo arreglo (copia superficial), por lo que los elementos objeto siguen compartiendo referencia.",
  },
  {
    code: `const letras = ["a", "b", "c", "d"];\nconst inv = letras.toReversed();\nconsole.log(inv.length);`,
    question: "¿Cuál es la longitud (`length`) del arreglo retornado por `toReversed()`?",
    hint: "Tiene la misma cantidad de elementos que el arreglo original.",
    options: [
      { text: "4", correct: true, feedback: "✅ Conserva la misma longitud (4) que el arreglo original." },
      { text: "3", correct: false, feedback: "❌ No elimina elementos." },
      { text: "0", correct: false, feedback: "❌ Contiene los 4 elementos invertidos." },
      { text: "undefined", correct: false, feedback: "`length` es un número." },
    ],
    explanation: "El arreglo devuelto por `toReversed()` tiene exactamente el mismo `length` que el original.",
  },
  {
    code: `const orig = [1, 2, 3];\nconst inv = orig.toReversed();\nconsole.log(orig);`,
    question: "¿Qué ocurre con `orig` después de llamar a `orig.toReversed()`?",
    hint: "Es un método de copia/inmutabilidad (ES2023).",
    options: [
      { text: "Permanece intacto como [1, 2, 3]", correct: true, feedback: "✅ `orig` no se muta; sigue siendo [1, 2, 3]." },
      { text: "Pasa a ser [3, 2, 1]", correct: false, feedback: "❌ Eso hace `reverse()`, no `toReversed()`." },
      { text: "Queda vacío []", correct: false, feedback: "❌ No vacía el arreglo original." },
      { text: "Se vuelve inmutable con Object.freeze", correct: false, feedback: "❌ Solo no se muta durante la llamada." },
    ],
    explanation: "`toReversed()` nunca muta el arreglo original.",
  },
  {
    code: `const palabras = ["mundo", "hola"];\nconst saludo = palabras.toReversed().join(" ");\nconsole.log(saludo, palabras);`,
    question: "¿Qué imprime `saludo` y `palabras`?",
    hint: "`toReversed()` devuelve un nuevo arreglo `[\"hola\", \"mundo\"]` sin tocar `palabras`.",
    options: [
      { text: '"hola mundo"   ·   ["mundo", "hola"]', correct: true, feedback: '✅ `saludo` es "hola mundo" y `palabras` mantiene ["mundo", "hola"].' },
      { text: '"hola mundo"   ·   ["hola", "mundo"]', correct: false, feedback: "❌ `palabras` no es mutado por `toReversed()`." },
      { text: '"mundo hola"   ·   ["mundo", "hola"]', correct: false, feedback: "❌ `toReversed()` invierte a [\"hola\", \"mundo\"] antes de join(\" \")." },
      { text: '"aloh odnum"   ·   ["mundo", "hola"]', correct: false, feedback: "❌ Invierte el orden de los elementos, no los caracteres." },
    ],
    explanation: "`toReversed()` permite encadenar métodos como `join()` sobre el nuevo arreglo sin mutar el original.",
  },
  {
    code: `const nums = [5, 10, 15];\nconsole.log(nums.toReversed()[0], nums[0]);`,
    question: "¿Qué imprime `nums.toReversed()[0]` y `nums[0]`?",
    hint: "El primero del arreglo invertido es 15; el primero del original sigue siendo 5.",
    options: [
      { text: "15   ·   5", correct: true, feedback: "✅ `toReversed()[0]` es 15 y `nums[0]` sigue siendo 5." },
      { text: "5   ·   15", correct: false, feedback: "❌ `nums` no se muta, por lo que `nums[0]` sigue siendo 5." },
      { text: "15   ·   15", correct: false, feedback: "❌ `nums[0]` no cambia." },
      { text: "5   ·   5", correct: false, feedback: "❌ `toReversed()[0]` es el último elemento de `nums` (15)." },
    ],
    explanation: "`toReversed()[0]` lee el primer elemento de la copia invertida, mientras `nums[0]` conserva su valor original.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás toReversed() al 100%: copia inmutable, sparse arrays y copia superficial." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia con `reverse()` y el manejo de huecos/copia superficial, y reintentá." };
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

function ToReversedChallenge() {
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
  toReversed: {
    emoji: "🪞",
    title: "toReversed()",
    desc: "invierte SIN mutar en un NUEVO Array",
    code: `const arr = [1, 2, 3];\nconst copy = arr.toReversed();\n// copy → [3, 2, 1] · arr sigue [1, 2, 3]`,
    role: "Núcleo de esta página: devuelve un nuevo arreglo con los elementos en orden inverso sin mutar el arreglo original (ES2023).",
    muta: "NO (nuevo Array)",
    retorno: "Nuevo Array",
    huecos: "A undefined",
    uso: "Inversión inmutable",
  },
  reverseMethod: {
    emoji: "🔄",
    title: "reverse()",
    desc: "invierte MUTANDO in-place",
    code: `const arr = [1, 2, 3];\narr.reverse(); // muta arr → [3, 2, 1] y retorna arr`,
    role: "Contraparte mutadora: reverse() invierte el arreglo in-place y devuelve su misma referencia, alterando el arreglo original.",
    muta: "SÍ (in-place)",
    retorno: "Mismo Array",
    huecos: "Conserva hueco",
    uso: "Invertir in-place",
  },
  toSortedMethod: {
    emoji: "↕️",
    title: "toSorted(compareFn)",
    desc: "ordena SIN mutar en un NUEVO Array",
    code: `const nums = [3, 1, 2];\nconst asc = nums.toSorted((a, b) => a - b); // [1, 2, 3]`,
    role: "Hermano inmutable (ES2023): toSorted() devuelve un nuevo arreglo ordenado sin mutar el original; toReversed() invierte el orden actual.",
    muta: "NO (nuevo Array)",
    retorno: "Nuevo Array",
    huecos: "A undefined",
    uso: "Ordenar sin mutar",
  },
  withMethod: {
    emoji: "🔁",
    title: "with(index, value)",
    desc: "reemplaza 1 índice en un NUEVO Array",
    code: `const arr = [1, 2, 3];\narr.with(0, 9); // nuevo [9, 2, 3]`,
    role: "Hermano inmutable (ES2023): with() devuelve un nuevo arreglo con un índice reemplazado sin mutar el original.",
    muta: "NO (nuevo Array)",
    retorno: "Nuevo Array",
    huecos: "A undefined",
    uso: "Reemplazo inmutable",
  },
  toSplicedMethod: {
    emoji: "✂️",
    title: "toSpliced()",
    desc: "inserta/elimina SIN mutar en NUEVO Array",
    code: `const arr = [1, 2, 3];\narr.toSpliced(1, 1); // nuevo [1, 3]`,
    role: "Hermano inmutable (ES2023): toSpliced() agrega o quita elementos devolviendo un nuevo arreglo sin mutar el original.",
    muta: "NO (nuevo Array)",
    retorno: "Nuevo Array",
    huecos: "A undefined",
    uso: "Edición inmutable",
  },
};

function ToReversedConceptMap() {
  const [selected, setSelected] = useState("toReversed");

  const base = [
    { id: "toReversed", position: { x: 330, y: 185 } },
    { id: "reverseMethod", position: { x: 30, y: 20 } },
    { id: "toSortedMethod", position: { x: 620, y: 20 } },
    { id: "withMethod", position: { x: 30, y: 350 } },
    { id: "toSplicedMethod", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "trevConcept",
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
      id: "e-trev-rev",
      source: "toReversed",
      sourceHandle: "l",
      target: "reverseMethod",
      targetHandle: "b",
      label: "copia vs. muta in-place",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-trev-sort",
      source: "toReversed",
      sourceHandle: "r",
      target: "toSortedMethod",
      targetHandle: "b",
      label: "invierte vs. ordena (ES2023)",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-trev-with",
      source: "toReversed",
      sourceHandle: "l",
      target: "withMethod",
      targetHandle: "t",
      label: "familia inmutable ES2023",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-trev-spliced",
      source: "toReversed",
      sourceHandle: "r",
      target: "toSplicedMethod",
      targetHandle: "t",
      label: "familia inmutable ES2023",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="trev-concept">
      <div className="trev-concept-flow">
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

      <div className="trev-detail">
        <div className="trev-detail-header">
          <span className="trev-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="trev-detail-title">{info.title}</h3>
            <p className="trev-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="trev-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="trev-meta-grid">
          {[
            ["Muta", info.muta],
            ["Retorno", info.retorno],
            ["Huecos", info.huecos],
            ["Uso", info.uso],
          ].map(([k, v]) => (
            <div key={k} className="trev-meta-item">
              <span className="trev-meta-label">{k}</span>
              <span className="trev-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="trev-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-toreversed") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-toreversed", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.toReversed() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayToReversedPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🪞</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">toReversed()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.toReversed()</code> es un método <strong>no mutador</strong> que devuelve un{" "}
          <strong>nuevo arreglo</strong> con los elementos en orden inverso, sin modificar el arreglo original.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES2023 (ECMAScript 2023) como la contraparte inmutable de <code>reverse()</code> (junto con{" "}
          <code>toSorted()</code>, <code>toSpliced()</code> y <code>with()</code>), crea y retorna una nueva copia
          del arreglo con sus elementos invertidos, dejando intacto el arreglo sobre el que se invoca.
        </p>
        <CodeBlock
          code={`const pasos = ["paso 1", "paso 2", "paso 3"];\nconst inverso = pasos.toReversed();\n// inverso → ["paso 3", "paso 2", "paso 1"]\n// pasos   → ["paso 1", "paso 2", "paso 3"] (intacto)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener una versión invertida de un arreglo sin mutar el arreglo original ni tener que clonar manualmente antes de <code>reverse()</code>.</li>
          <li>Mantener el estado inmutable en aplicaciones (por ejemplo en React o funciones puras) al mostrar listas en orden inverso.</li>
          <li>Encadenar operaciones sobre el arreglo invertido sin alterar referencias compartidas.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.toReversed()</code>, JavaScript crea un nuevo arreglo de la misma longitud y copia
          sus elementos en orden inverso (desde el último índice hacia el primero), sin modificar el arreglo
          original. Si el arreglo es <em>sparse</em> (tiene huecos), los lee y escribe como{" "}
          <code>undefined</code> en el nuevo arreglo.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="trev-param-list">
              <li>
                No recibe parámetros. Devuelve un nuevo arreglo con todos los elementos del arreglo original en
                orden inverso.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo)</p>
            <p className="param-note">
              Un nuevo arreglo con los elementos en orden inverso; el arreglo original no se modifica.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="trev-subblock">
          <h3 className="trev-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Probá presets (incluyendo huecos <em>sparse</em>) o agregá elementos al arreglo original para ver cómo{" "}
            <code>toReversed()</code> genera un <strong>nuevo arreglo invertido</strong> sin mutar el original.
          </p>
          <ToReversedSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de copia inmutable */}
        <div className="trev-subblock">
          <h3 className="trev-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de copia inmutable</h3>
          <p className="muted">
            Seguí el flujo de <code>toReversed()</code>: lectura inversa, creación de copia y{" "}
            <strong>doble salida</strong> (original intacto + nuevo arreglo invertido).
          </p>
          <ToReversedExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Copia invertida sin mutar el original</h4>
            <CodeBlock code={`const orig = [1, 2, 3, 4];\nconst inv = orig.toReversed();\n// inv  → [4, 3, 2, 1]\n// orig → [1, 2, 3, 4]`} />
          </div>
          <div className="example-item">
            <h4>2. Arreglo de strings</h4>
            <CodeBlock code={`const letras = ["a", "b", "c"];\nconst res = letras.toReversed();\n// res → ["c", "b", "a"]`} />
          </div>
          <div className="example-item">
            <h4>3. Arreglo vacío</h4>
            <CodeBlock code={`const vacio = [];\nvacio.toReversed(); // [] (nuevo Array)`} />
          </div>
          <div className="example-item">
            <h4>4. Encadenamiento con join()</h4>
            <CodeBlock code={`const texto = ["mundo", "hola"].toReversed().join(" ");\n// texto → "hola mundo"`} />
          </div>
          <div className="example-item">
            <h4>5. Sparse array (huecos → undefined)</h4>
            <CodeBlock code={`const sparse = [1, , 3];\nsparse.toReversed(); // [3, undefined, 1]`} />
          </div>
          <div className="example-item">
            <h4>6. Copia superficial con objetos</h4>
            <CodeBlock code={`const items = [{ id: 1 }, { id: 2 }];\nconst invItems = items.toReversed();\n// invItems[0] === items[1] → true`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir toReversed() con reverse()</strong>
              <code>reverse()</code> muta el arreglo original <em>in-place</em>; <code>toReversed()</code> devuelve un{" "}
              <strong>nuevo arreglo</strong> y deja el original intacto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que toReversed() ordena por valor</strong>
              Solo invierte el orden actual de los elementos; no compara ni ordena valores numéricos o alfabéticos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que la copia es superficial</strong>
              Si el arreglo contiene objetos, ambos arreglos apuntan a las mismas referencias internas.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No notar que los huecos se vuelven undefined</strong>
              En arreglos con huecos, <code>toReversed()</code> produce un arreglo denso con{" "}
              <code>undefined</code> en esas posiciones.
            </div>
          </div>
        </div>

        <ToReversedChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Renderizado inverso en React / estado inmutable:</strong> mostrar
            mensajes o registros en orden inverso sin mutar el array de estado.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Funciones puras:</strong> devolver una lista invertida a partir de una
            entrada sin alterar los datos del llamador.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Pipelines encadenados:</strong> encadenar{" "}
            <code>arr.toReversed().map(...)</code> manteniendo intacto <code>arr</code>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>toReversed()</code> con <code>reverse()</code>, <code>toSorted()</code>,{" "}
          <code>with()</code> y <code>toSpliced()</code>. <strong>Hacé clic en cualquier nodo</strong> para
          inspeccionar su ficha.
        </p>

        <ToReversedConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método reverse():</strong> invierte el arreglo original <em>in-place</em> y devuelve la misma
            referencia; <code>toReversed()</code> devuelve un <strong>nuevo arreglo</strong> sin mutar.
          </p>
          <p>
            <strong>Métodos toSorted(), with() y toSpliced():</strong> forman junto con <code>toReversed()</code>{" "}
            el conjunto de métodos no mutadores por copia introducidos en ES2023.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Copy size={20} className="analogy-icon" />
          <p>
            <code>toReversed()</code> es como <strong>anotar en una hoja nueva los ítems de una lista empezando desde el último hasta el primero</strong>: la hoja original queda intacta tal como estaba, y obtenés una hoja nueva con el orden invertido.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/toReversed"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.toReversed()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2023 (ES14) — Array.prototype.toReversed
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
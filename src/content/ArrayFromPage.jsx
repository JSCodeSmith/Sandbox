import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Sparkles, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayFromPage.css";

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
function FromFlowNode({ data }) {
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

function FromConceptNode({ data }) {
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

const nodeTypes = { afFlow: FromFlowNode, afConcept: FromConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "p1",
    label: 'String "abc"',
    kind: "string",
    sourceLabel: '"abc"',
    inputCells: [
      { key: "[0]", raw: "a", hasKey: true },
      { key: "[1]", raw: "b", hasKey: true },
      { key: "[2]", raw: "c", hasKey: true },
    ],
    mapMode: "identity",
  },
  {
    id: "p2",
    label: "Set {10, 20, 30}",
    kind: "Set",
    sourceLabel: "new Set([10, 20, 30])",
    inputCells: [
      { key: "iter 0", raw: 10, hasKey: true },
      { key: "iter 1", raw: 20, hasKey: true },
      { key: "iter 2", raw: 30, hasKey: true },
    ],
    mapMode: "double",
  },
  {
    id: "p3",
    label: "Array-like {0:'x', 2:'z', length:3}",
    kind: "array-like",
    sourceLabel: '{ 0: "x", 2: "z", length: 3 }',
    inputCells: [
      { key: "0", raw: "x", hasKey: true },
      { key: "1", raw: undefined, hasKey: false },
      { key: "2", raw: "z", hasKey: true },
    ],
    mapMode: "identity",
  },
  {
    id: "p4",
    label: "{ length: 4 } + idx",
    kind: "{ length: 4 }",
    sourceLabel: "{ length: 4 }",
    inputCells: [
      { key: "0", raw: undefined, hasKey: false },
      { key: "1", raw: undefined, hasKey: false },
      { key: "2", raw: undefined, hasKey: false },
      { key: "3", raw: undefined, hasKey: false },
    ],
    mapMode: "index",
  },
];

function applyMap(val, idx, mode) {
  if (mode === "double") {
    const n = Number(val);
    return Number.isNaN(n) ? `${val}${val}` : n * 2;
  }
  if (mode === "index") return idx;
  if (mode === "upper") return val === undefined ? undefined : String(val).toUpperCase();
  return val;
}

function ArrayFromSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [kind, setKind] = useState("string");
  const [sourceLabel, setSourceLabel] = useState('"abc"');
  const [inputCells, setInputCells] = useState(PRESETS[0].inputCells);
  const [mapMode, setMapMode] = useState("identity");
  const [customText, setCustomText] = useState("");

  const selectPreset = (p) => {
    setPresetId(p.id);
    setKind(p.kind);
    setSourceLabel(p.sourceLabel);
    setInputCells(p.inputCells);
    setMapMode(p.mapMode);
  };

  const buildFromString = (e) => {
    e.preventDefault();
    const s = customText.trim() || "hola";
    const chars = [...s].map((ch, idx) => ({ key: `[${idx}]`, raw: ch, hasKey: true }));
    setPresetId("");
    setKind("string");
    setSourceLabel(`"${s}"`);
    setInputCells(chars);
    setCustomText("");
  };

  const reset = () => {
    selectPreset(PRESETS[0]);
    setCustomText("");
  };

  const outputCells = inputCells.map((c, idx) => applyMap(c.raw, idx, mapMode));

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="af-presets">
          <span className="af-presets-label">Origen:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`af-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Selector de mapFn + string personalizado */}
        <div className="af-controls-row">
          <div className="af-map-group">
            <span className="af-map-label">mapFn:</span>
            {[
              ["identity", "(el) => el"],
              ["double", "(el) => el * 2"],
              ["index", "(_, i) => i"],
              ["upper", "(el) => el?.toUpperCase()"],
            ].map(([mode, lbl]) => (
              <button
                key={mode}
                className={`af-map-btn ${mapMode === mode ? "active" : ""}`}
                onClick={() => setMapMode(mode)}
              >
                {lbl}
              </button>
            ))}
          </div>

          <form className="af-custom-form" onSubmit={buildFromString}>
            <input
              className="sim-input af-custom-input"
              value={customText}
              onChange={(e) => setCustomText(e.target.value)}
              placeholder="Probar string…"
            />
            <button type="submit" className="sim-btn-ghost">
              Usar
            </button>
          </form>
        </div>

        {/* Fuente iterable o array-like */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Fuente: <code>{sourceLabel}</code> · tipo: <strong>{kind}</strong>
          </div>
          <div className="sim-array af-array">
            {inputCells.map((c, i) => (
              <div key={i} className={`sim-cell af-cell ${!c.hasKey ? "af-missing" : ""}`}>
                <span className="sim-cell-index">{c.key}</span>
                <span className="sim-cell-value af-in-val">
                  {c.hasKey ? fmt(c.raw) : "undefined"}
                </span>
              </div>
            ))}
          </div>
        </div>

        {/* Bloque de retorno: nuevo Array */}
        <div className="af-return has">
          <div className="af-return-label">
            📤 Nuevo Array retornado por Array.from(source, mapFn)
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${presetId}-${mapMode}-${outputCells.map(fmt).join(",")}`}
              className="sim-array af-array af-result-array"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {outputCells.map((val, i) => (
                <div key={i} className="sim-cell af-cell af-out-cell">
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value af-out-val">{fmt(val)}</span>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

          <div className="af-return-type">
            Array.isArray(res) === true · length: {outputCells.length}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => selectPreset(PRESETS[3])}>
            <Sparkles size={14} /> Probar {"{ length: 4 }"}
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
          <span className="state-label">tipo de fuente</span>
          <span className="state-value accent" style={{ fontSize: 14 }}>
            {kind}
          </span>
          <span className="state-desc">
            Iterable (String, Set…) o array-like con <code>length</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud resultante</span>
          <motion.span
            key={outputCells.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {outputCells.length}
          </motion.span>
          <span className="state-desc">
            Determinada por la iterable o <code>source.length</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación origen</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · NUEVO ARRAY
          </span>
          <span className="state-desc">
            Crea siempre una instancia nueva de <code>Array</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className="state-value state-badge af-st-ok">
            🟢 ARRAY CREADO
          </span>
          <span className="state-desc">
            <code>mapFn</code> aplicado a cada elemento.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + TRANSFORMACIÓN mapFn
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · detectar fuente", line: "// si es iterable (String, Set, Map) itera; si no, lee `length`" },
  { tag: "paso 2 · crear Array", line: "const arr = new Array(len); // instancia nueva de Array" },
  { tag: "paso 3 · mapFn(el, i)", line: "// opcional: transforma cada elemento e índice antes de guardar" },
  { tag: "paso 4 · salida única", line: "// retorna el nuevo `Array` poblado con length = len" },
];

function ArrayFromExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outArr"];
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
      type: "afFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · FUENTE",
        title: "Array.from({ length: 3 }, fn)",
        desc: "array-like con length = 3",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "afFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · NUEVO ARRAY",
        title: "Crea Array(3)",
        desc: "índices 0, 1, 2",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "afFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · mapFn(el, i)",
        title: "(_, i) => i * 10",
        desc: "0→0 · 1→10 · 2→20",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outArr",
      type: "afFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · NUEVO ARRAY",
        title: "[0, 10, 20]",
        desc: "Array.isArray() === true",
        color: "#4ade80",
        state: stateOf("outArr"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outArr", "retorna nuevo Array"],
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
        <span className="af-flow-expr">
          <code>Array.from({"{ length: 3 }"}, (_, i) =&gt; i * 10)</code>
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
          <div className="exec-code-header">🖥️ Construcción y mapFn en Array.from()</div>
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

          {/* Esquema de mapeo */}
          <div className="af-map-strip">
            <div className="af-map-title">⚙️ Transformación paso a paso: (_, i) =&gt; i * 10</div>
            <div className="af-map-pills">
              <span className="af-map-pill">i=0 (undef) → 0</span>
              <span className="af-map-pill">i=1 (undef) → 10</span>
              <span className="af-map-pill">i=2 (undef) → 20</span>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo se construye el arreglo"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Nuevo Array [0, 10, 20] creado y retornado"}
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
    code: `console.log(Array.from("hola"));`,
    question: "¿Qué devuelve `Array.from(\"hola\")`?",
    hint: "Un string es iterable: `Array.from()` crea un arreglo con cada carácter.",
    options: [
      { text: '["h", "o", "l", "a"]', correct: true, feedback: '✅ Un string es iterable; devuelve ["h", "o", "l", "a"].' },
      { text: '["hola"]', correct: false, feedback: "❌ Itera carácter por carácter, no mete el string entero en un solo elemento." },
      { text: '"hola"', correct: false, feedback: "❌ Devuelve un Array, no un string." },
      { text: "TypeError", correct: false, feedback: "❌ Los strings son iterables válidos en Array.from()." },
    ],
    explanation: "`Array.from(\"hola\")` itera el string y devuelve `[\"h\", \"o\", \"l\", \"a\"]`.",
  },
  {
    code: `const set = new Set([1, 2, 2, 3]);\nconsole.log(Array.from(set));`,
    question: "¿Qué devuelve `Array.from(new Set([1, 2, 2, 3]))`?",
    hint: "Un `Set` es iterable y ya contiene valores únicos (1, 2, 3).",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ Convierte el Set iterable en el arreglo [1, 2, 3]." },
      { text: "[1, 2, 2, 3]", correct: false, feedback: "❌ El Set ya había eliminado el 2 duplicado." },
      { text: "Set {1, 2, 3}", correct: false, feedback: "❌ `Array.from()` retorna un Array, no un Set." },
      { text: "[3]", correct: false, feedback: "❌ Incluye todos los elementos del Set." },
    ],
    explanation: "`Array.from()` convierte cualquier iterable (como `Set` o `Map`) en un `Array`.",
  },
  {
    code: `console.log(Array.from({ length: 3 }, (_, i) => i + 1));`,
    question: "¿Qué devuelve `Array.from({ length: 3 }, (_, i) => i + 1)`?",
    hint: "El objeto `{ length: 3 }` es un array-like de longitud 3; `mapFn` recibe `(undefined, index)` para `i = 0, 1, 2`.",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ Genera 3 posiciones con `i + 1` → [1, 2, 3]." },
      { text: "[0, 1, 2]", correct: false, feedback: "❌ La función suma +1 a `i`." },
      { text: "[3, 3, 3]", correct: false, feedback: "❌ Usa el índice `i` (0, 1, 2), no `length`." },
      { text: "[undefined, undefined, undefined]", correct: false, feedback: "❌ `mapFn` transforma cada posición a `i + 1`." },
    ],
    explanation: "Un objeto con `length` funciona como array-like y `mapFn` recibe `(elemento, índice)`.",
  },
  {
    code: `console.log(Array.from([1, 2, 3], (x) => x * 10));`,
    question: "¿Qué devuelve `Array.from([1, 2, 3], (x) => x * 10)`?",
    hint: "El segundo argumento es `mapFn`, que transforma cada elemento en el nuevo arreglo.",
    options: [
      { text: "[10, 20, 30]", correct: true, feedback: "✅ Multiplica cada elemento por 10 al construir el nuevo arreglo." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ `mapFn` aplica `x * 10` a cada elemento." },
      { text: "[1, 2, 3, 10]", correct: false, feedback: "❌ No agrega un elemento extra; transforma cada uno." },
      { text: "30", correct: false, feedback: "❌ Devuelve un Array, no la suma." },
    ],
    explanation: "El segundo argumento de `Array.from()` actúa como un `map()` integrado durante la creación del arreglo.",
  },
  {
    code: `console.log(Array.from({ 0: "a", 2: "c", length: 3 }));`,
    question: "⚠️ Caso trampa: ¿qué hay en el índice 1 de `Array.from({ 0: \"a\", 2: \"c\", length: 3 })`?",
    hint: "En un array-like con `length: 3`, la propiedad `1` no existe (`undefined`) y se lee como `undefined` en el nuevo arreglo.",
    options: [
      { text: '["a", undefined, "c"]', correct: true, feedback: '✅ El índice 1 vale `undefined` en el nuevo arreglo denso ["a", undefined, "c"].' },
      { text: '["a", "c"]', correct: false, feedback: "❌ `length` es 3, por lo que el arreglo resultante tiene 3 elementos." },
      { text: '["a", null, "c"]', correct: false, feedback: "❌ Es `undefined`, no `null`." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error por faltar la clave 1." },
    ],
    explanation: "`Array.from()` lee `source[i]` para `0 <= i < length`, asignando `undefined` si la clave no está definida.",
  },
  {
    code: `console.log(Array.from(123));`,
    question: "⚠️ Caso trampa: ¿qué ocurre al pasar un número como `123` a `Array.from(123)`?",
    hint: "Un número no es iterable y `123` no tiene una propiedad `length` numérica.",
    options: [
      { text: "[] (arreglo vacío)", correct: true, feedback: "✅ `123` no es iterable ni tiene `length` válido, por lo que `Array.from(123)` devuelve []." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Los números no son iterables en JS; solo los strings como \"123\" lo son." },
      { text: "[123]", correct: false, feedback: "❌ No envuelve un no-iterable en un arreglo; devuelve []." },
      { text: "TypeError", correct: false, feedback: "❌ `Array.from(123)` devuelve [] (a diferencia de `Array.of(123)` que devuelve [123])." },
    ],
    explanation: "`Array.from(123)` devuelve `[]` porque `123` no es iterable ni array-like; para `[123]` se usa `Array.of(123)` o `[123]`.",
  },
  {
    code: `const orig = [1, 2, 3];\nconst copia = Array.from(orig);\nconsole.log(copia === orig);`,
    question: "¿Qué imprime `copia === orig`?",
    hint: "`Array.from()` siempre crea una nueva instancia de `Array`.",
    options: [
      { text: "false", correct: true, feedback: "✅ `copia` es un nuevo Array distinto de `orig` (`false`)." },
      { text: "true", correct: false, feedback: "❌ `Array.from()` siempre retorna un arreglo nuevo." },
      { text: "undefined", correct: false, feedback: "❌ `===` devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Comparación válida." },
    ],
    explanation: "`Array.from()` siempre retorna un nuevo arreglo (`copia !== orig`).",
  },
  {
    code: `const arr = [1, 2, 3];\nArray.from(arr, (x) => x + 1);\nconsole.log(arr);`,
    question: "¿Muta `Array.from()` al arreglo original `arr`?",
    hint: "`Array.from()` construye un nuevo arreglo sin modificar el origen.",
    options: [
      { text: "No, `arr` sigue siendo [1, 2, 3]", correct: true, feedback: "✅ `Array.from()` no muta `arr`; el resultado transformado se devuelve en un arreglo nuevo." },
      { text: "Sí, `arr` pasa a [2, 3, 4]", correct: false, feedback: "❌ `Array.from()` no muta el arreglo de entrada." },
      { text: "Sí, `arr` queda vacío []", correct: false, feedback: "❌ No vacía `arr`." },
      { text: "Lanza error si `arr` ya es un Array", correct: false, feedback: "❌ Funciona perfectamente sobre Arrays." },
    ],
    explanation: "`Array.from()` nunca muta el arreglo o iterable de origen.",
  },
  {
    code: 'console.log(Array.from("ab", (ch, i) => `${i}:${ch}`));',
    question: '¿Qué devuelve `Array.from("ab", (ch, i) => `${i}:${ch}`)`?',
    hint: "En un string iterable, `ch` es cada carácter (\"a\", \"b\") e `i` es su índice (0, 1).",
    options: [
      { text: '["0:a", "1:b"]', correct: true, feedback: '✅ Aplica `mapFn` a cada carácter e índice: ["0:a", "1:b"].' },
      { text: '["a:0", "b:1"]', correct: false, feedback: "❌ El template es `${i}:${ch}`, índice primero y carácter después." },
      { text: '["a", "b"]', correct: false, feedback: "❌ `mapFn` formatea cada ítem como `${i}:${ch}`." },
      { text: '["0:ab"]', correct: false, feedback: "❌ Procesa cada carácter por separado." },
    ],
    explanation: "`mapFn(element, index)` recibe cada carácter y su índice correspondiente.",
  },
  {
    code: `console.log(Array.from({ length: 0 }));`,
    question: "¿Qué devuelve `Array.from({ length: 0 })`?",
    hint: "Un array-like con `length: 0` produce un arreglo de longitud 0.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Con `length: 0` devuelve el arreglo vacío []." },
      { text: "[undefined]", correct: false, feedback: "❌ `length` es 0, así que no tiene elementos." },
      { text: "RangeError", correct: false, feedback: "❌ `length: 0` es válido." },
      { text: "{}", correct: false, feedback: "❌ `Array.from()` siempre retorna un Array." },
    ],
    explanation: "`Array.from({ length: 0 })` retorna un arreglo vacío `[]`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.from() al 100%: iterables, array-like, mapFn y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá cómo trata array-like, iterables y `mapFn`, y reintentá." };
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

function ArrayFromChallenge() {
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
  arrayFrom: {
    emoji: "🏗️",
    title: "Array.from(source, mapFn)",
    desc: "crea Array desde iterable o array-like",
    code: `Array.from("abc"); // ["a", "b", "c"]\nArray.from({ length: 3 }, (_, i) => i); // [0, 1, 2]`,
    role: "Núcleo de esta página: método estático de Array que crea una nueva instancia de Array a partir de un objeto iterable o array-like, aplicando opcionalmente mapFn.",
    muta: "NO (crea Array)",
    admite: "Iterable / array-like",
    mapFn: "2.º arg (el, i)",
    retorno: "Nuevo Array",
  },
  spreadSyntax: {
    emoji: "✨",
    title: "[...iterable]",
    desc: "expande solo iterables en un Array",
    code: `[..."abc"]; // ["a", "b", "c"]\n[...new Set([1, 2])]; // [1, 2]`,
    role: "Propagación de iterables: [...x] funciona sobre objetos iterables, pero NO sobre objetos array-like sin Symbol.iterator como { length: 3 }.",
    muta: "NO (crea Array)",
    admite: "Solo iterables",
    mapFn: "No (usar .map)",
    retorno: "Nuevo Array",
  },
  arrayOf: {
    emoji: "📦",
    title: "Array.of(...items)",
    desc: "crea Array con los argumentos dados",
    code: `Array.of(3);    // [3] (un elemento)\nnew Array(3);   // [<3 empty items>]`,
    role: "Creación desde argumentos: Array.of() toma cada argumento como elemento del arreglo; Array.from() interpreta una fuente iterable o array-like.",
    muta: "NO (crea Array)",
    admite: "Argumentos sueltos",
    mapFn: "No",
    retorno: "Nuevo Array",
  },
  mapMethod: {
    emoji: "🗺️",
    title: "Array.prototype.map()",
    desc: "transforma un Array existente en otro",
    code: `[1, 2, 3].map((x) => x * 2); // [2, 4, 6]`,
    role: "Transformación sobre Array: map() ya opera sobre un arreglo existente; Array.from(src, mapFn) construye y transforma en un solo paso.",
    muta: "NO (crea Array)",
    admite: "Array existente",
    mapFn: "1.º arg (el, i, arr)",
    retorno: "Nuevo Array",
  },
  arrayLikeObj: {
    emoji: "📐",
    title: "Objeto array-like",
    desc: "tiene length y claves numéricas 0..n-1",
    code: `const like = { 0: "x", 1: "y", length: 2 };\nArray.from(like); // ["x", "y"]`,
    role: "Estructura tipo arreglo: no hereda de Array.prototype ni es necesariamente iterable, pero expone length y propiedades en índices numéricos.",
    muta: "Intacto",
    admite: "Propiedad length",
    mapFn: "Vía Array.from()",
    retorno: "Convertido a Array",
  },
};

function ArrayFromConceptMap() {
  const [selected, setSelected] = useState("arrayFrom");

  const base = [
    { id: "arrayFrom", position: { x: 330, y: 185 } },
    { id: "spreadSyntax", position: { x: 30, y: 20 } },
    { id: "arrayOf", position: { x: 620, y: 20 } },
    { id: "arrayLikeObj", position: { x: 30, y: 350 } },
    { id: "mapMethod", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "afConcept",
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
      id: "e-af-sp",
      source: "arrayFrom",
      sourceHandle: "l",
      target: "spreadSyntax",
      targetHandle: "b",
      label: "iterable + array-like vs. iterable",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-af-of",
      source: "arrayFrom",
      sourceHandle: "r",
      target: "arrayOf",
      targetHandle: "b",
      label: "fuente vs. argumentos",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-af-like",
      source: "arrayFrom",
      sourceHandle: "l",
      target: "arrayLikeObj",
      targetHandle: "t",
      label: "convierte array-like en Array",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-af-map",
      source: "arrayFrom",
      sourceHandle: "r",
      target: "mapMethod",
      targetHandle: "t",
      label: "mapFn integrado al crear",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="af-concept">
      <div className="af-concept-flow">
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

      <div className="af-detail">
        <div className="af-detail-header">
          <span className="af-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="af-detail-title">{info.title}</h3>
            <p className="af-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="af-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="af-meta-grid">
          {[
            ["Muta", info.muta],
            ["Admite", info.admite],
            ["Mapeo", info.mapFn],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="af-meta-item">
              <span className="af-meta-label">{k}</span>
              <span className="af-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="af-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-from") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-from", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.from() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFromPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🏗️</div>
        <div>
          <span className="push-hero-badge">📄 Array (estático)</span>
          <h1 className="push-hero-title">from()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.from()</code> es un método <strong>estático</strong> que crea y devuelve una{" "}
          <strong>nueva instancia de Array</strong> (copia superficial) a partir de un objeto{" "}
          <strong>iterable</strong> o <strong>array-like</strong> (con propiedad <code>length</code>), aplicando
          opcionalmente una función de mapeo <code>mapFn</code> a cada elemento.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES6 (ECMAScript 2015), se invoca directamente sobre el constructor <code>Array</code> (no
          sobre un arreglo existente). Permite convertir en arreglos reales estructuras como strings,{" "}
          <code>Set</code>, <code>Map</code>, <code>arguments</code>, colecciones del DOM o cualquier objeto con{" "}
          <code>length</code>, además de generar arreglos a partir de <code>{"{ length: n }"}</code> con una
          función transformadora.
        </p>
        <CodeBlock
          code={`Array.from("abc");                    // ["a", "b", "c"]\nArray.from({ length: 4 }, (_, i) => i); // [0, 1, 2, 3]`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Convertir iterables (strings, <code>Set</code>, <code>Map</code>, generadores) en un <code>Array</code> para usar métodos como <code>map()</code>, <code>filter()</code> o <code>reduce()</code>.</li>
          <li>Transformar objetos <em>array-like</em> (que tienen <code>length</code> y claves numéricas) en arreglos reales.</li>
          <li>Generar o inicializar arreglos de longitud <code>n</code> con valores calculados mediante <code>mapFn</code>.</li>
          <li>Mapear elementos al momento de crear el arreglo sin hacer un <code>.map()</code> adicional.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al ejecutar <code>Array.from(arrayLike, mapFn, thisArg)</code>, si el primer argumento es un objeto{" "}
          <strong>iterable</strong> (implementa <code>[Symbol.iterator]</code>), itera sus valores; de lo contrario,
          lo trata como un objeto <em>array-like</em> leyendo su <code>length</code> (convertida a entero no
          negativo) y accediendo a las claves <code>0</code> hasta <code>length - 1</code>. Si se provee{" "}
          <code>mapFn</code>, cada valor se pasa por <code>mapFn(element, index)</code> antes de asignarse al
          nuevo arreglo.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="af-param-list">
              <li>
                <code>arrayLike</code> <strong>(obligatorio)</strong>: objeto iterable (como String, Set o Map) o
                un objeto tipo arreglo con propiedad <code>length</code>.
              </li>
              <li>
                <code>mapFn</code> <strong>(opcional)</strong>: función <code>(element, index) =&gt; nuevoValor</code>{" "}
                que se ejecuta sobre cada elemento del arreglo a crear.
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor de <code>this</code> al ejecutar{" "}
                <code>mapFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nueva instancia)</p>
            <p className="param-note">
              Una nueva instancia de <code>Array</code> con los elementos (transformados por <code>mapFn</code> si se
              indica).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="af-subblock">
          <h3 className="af-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Cambiá entre un <code>String</code>, un <code>Set</code>, un objeto <em>array-like</em> o{" "}
            <code>{"{ length: 4 }"}</code>, probá distintas funciones <code>mapFn</code> y observá el nuevo{" "}
            <code>Array</code> resultante.
          </p>
          <ArrayFromSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de transformación */}
        <div className="af-subblock">
          <h3 className="af-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de transformación mapFn</h3>
          <p className="muted">
            Seguí cómo <code>Array.from()</code> lee la fuente, crea un nuevo <code>Array</code>, aplica{" "}
            <code>mapFn(el, i)</code> y retorna el arreglo final.
          </p>
          <ArrayFromExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Desde un string iterable</h4>
        <CodeBlock code={`Array.from("123"); // ["1", "2", "3"]`} />
          </div>
          <div className="example-item">
            <h4>2. Desde un Set</h4>
            <CodeBlock code={`const unicos = new Set(["a", "b", "a"]);\nArray.from(unicos); // ["a", "b"]`} />
          </div>
          <div className="example-item">
            <h4>3. Desde un objeto array-like con length</h4>
            <CodeBlock code={`const like = { 0: "uno", 1: "dos", length: 2 };\nArray.from(like); // ["uno", "dos"]`} />
          </div>
          <div className="example-item">
            <h4>4. Generar secuencia con {"{ length: n }"} y mapFn</h4>
            <CodeBlock code={`Array.from({ length: 5 }, (_, i) => i * 2);\n// → [0, 2, 4, 6, 8]`} />
          </div>
          <div className="example-item">
            <h4>5. Mapear durante la creación</h4>
            <CodeBlock code={`Array.from([2, 4, 6], (n) => n / 2);\n// → [1, 2, 3]`} />
          </div>
          <div className="example-item">
            <h4>6. Valor no iterable sin length (como un número)</h4>
<CodeBlock code={`Array.from(42); // [] (no iterable ni array-like)`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre un arreglo en vez de sobre Array</strong>
              <code>Array.from()</code> es un método <strong>estático</strong> de <code>Array</code>, no de{" "}
              <code>Array.prototype</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar length en un objeto array-like</strong>
              Un objeto plano como <code>{"{ 0: 'a', 1: 'b' }"}</code> sin <code>length</code> tiene longitud{" "}
              <code>0</code> y devuelve <code>[]</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir Array.from(123) con Array.of(123)</strong>
              <code>Array.from(123)</code> devuelve <code>[]</code> porque <code>123</code> no es iterable;{" "}
              <code>Array.of(123)</code> devuelve <code>[123]</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que realiza una copia profunda (deep copy)</strong>
              La copia es <strong>superficial</strong>: objetos internos siguen compartiendo referencia.
            </div>
          </div>
        </div>

        <ArrayFromChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Normalizar colecciones iterables:</strong> convertir un{" "}
            <code>Set</code>, <code>Map</code> o cadena de texto en un arreglo para ordenarlo o filtrarlo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Generar rangos o arreglos iniciales:</strong> crear arreglos de{" "}
            <code>n</code> elementos calculados por índice sin armar un bucle manual previo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Convertir estructuras array-like:</strong> pasar objetos con{" "}
            <code>length</code> a arreglos manipulables con métodos de <code>Array</code>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>Array.from()</code> con la sintaxis spread <code>[...x]</code>, <code>Array.of()</code>,{" "}
          <code>map()</code> y los objetos <em>array-like</em>. <strong>Hacé clic en cualquier nodo</strong> para
          inspeccionar su ficha.
        </p>

        <ArrayFromConceptMap />

        <div className="map-notes">
          <p>
            <strong>Sintaxis spread ([...x]):</strong> expande iterables en un arreglo, pero no convierte objetos{" "}
            <em>array-like</em> sin iterador como <code>{"{ length: 3 }"}</code>.
          </p>
          <p>
            <strong>Método Array.of():</strong> crea un arreglo a partir de los argumentos pasados directamente;{" "}
            <code>Array.from()</code> lee una fuente iterable o <em>array-like</em>.
          </p>
          <p>
            <strong>Método map():</strong> transforma un arreglo ya existente; <code>Array.from(src, mapFn)</code>{" "}
            construye y transforma en un solo paso.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Sparkles size={20} className="analogy-icon" />
          <p>
            <code>Array.from()</code> es como <strong>pasar el contenido de una bolsa, fila numerada o texto a una bandeja de casilleros nueva</strong>, dándoles formato o transformación a medida que entran en cada casillero.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/from"
              target="_blank"
              rel="noreferrer"
            >
              Array.from()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.from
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
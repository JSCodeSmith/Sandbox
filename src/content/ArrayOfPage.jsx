import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Package, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayOfPage.css";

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
function OfFlowNode({ data }) {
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

function OfConceptNode({ data }) {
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

const nodeTypes = { aoFlow: OfFlowNode, aoConcept: OfConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "p1",
    label: "Array.of(5) [trampa]",
    expr: "Array.of(5)",
    args: [5],
    newArrayNote: "new Array(5) → [<5 empty items>]",
  },
  {
    id: "p2",
    label: "Array.of(1, 2, 3)",
    expr: "Array.of(1, 2, 3)",
    args: [1, 2, 3],
    newArrayNote: "new Array(1, 2, 3) → [1, 2, 3]",
  },
  {
    id: "p3",
    label: 'Array.of("hola")',
    expr: 'Array.of("hola")',
    args: ["hola"],
    newArrayNote: 'new Array("hola") → ["hola"]',
  },
  {
    id: "p4",
    label: "Array.of() vacío",
    expr: "Array.of()",
    args: [],
    newArrayNote: "new Array() → []",
  },
];

function parseArgToken(raw) {
  const trimmed = raw.trim();
  if (trimmed === "undefined") return undefined;
  if (trimmed === "null") return null;
  if (trimmed === "true") return true;
  if (trimmed === "false") return false;
  if (trimmed !== "" && !Number.isNaN(Number(trimmed))) return Number(trimmed);
  if (
    (trimmed.startsWith('"') && trimmed.endsWith('"') && trimmed.length >= 2) ||
    (trimmed.startsWith("'") && trimmed.endsWith("'") && trimmed.length >= 2)
  ) {
    return trimmed.slice(1, -1);
  }
  return trimmed;
}

function ArrayOfSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [args, setArgs] = useState([5]);
  const [expr, setExpr] = useState("Array.of(5)");
  const [newArrayNote, setNewArrayNote] = useState("new Array(5) → [<5 empty items>]");
  const [customInput, setCustomInput] = useState("");

  const selectPreset = (p) => {
    setPresetId(p.id);
    setArgs(p.args);
    setExpr(p.expr);
    setNewArrayNote(p.newArrayNote);
  };

  const handleAddArg = (e) => {
    e.preventDefault();
    if (!customInput.trim()) return;
    const parsed = parseArgToken(customInput);
    const nextArgs = [...args, parsed];
    setPresetId("");
    setArgs(nextArgs);
    setExpr(`Array.of(${nextArgs.map(fmt).join(", ")})`);
    setNewArrayNote(
      nextArgs.length === 1 && typeof nextArgs[0] === "number"
        ? `new Array(${nextArgs[0]}) → [<${nextArgs[0]} empty items>]`
        : `new Array(${nextArgs.map(fmt).join(", ")}) → [${nextArgs.map(fmt).join(", ")}]`
    );
    setCustomInput("");
  };

  const reset = () => {
    selectPreset(PRESETS[0]);
    setCustomInput("");
  };

  const singleNumberTrap = args.length === 1 && typeof args[0] === "number";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="ao-presets">
          <span className="ao-presets-label">Ejemplos:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`ao-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Agregar argumento */}
        <form className="ao-add-form" onSubmit={handleAddArg}>
          <input
            className="sim-input"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            placeholder='Agregar argumento (ej. 10, "js", true, undefined)…'
          />
          <button type="submit" className="sim-btn-primary">
            + Argumento
          </button>
        </form>

        {/* Argumentos recibidos */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Argumentos pasados ({args.length}): <code>{expr}</code>
          </div>
          <div className="sim-array ao-array">
            {args.length === 0 ? (
              <div className="sim-empty-msg">Sin argumentos → creará un Array vacío de longitud 0.</div>
            ) : (
              args.map((arg, i) => (
                <div key={i} className="sim-cell ao-cell ao-arg-cell">
                  <span className="sim-cell-index">arg {i + 1}</span>
                  <span className="sim-cell-value ao-arg-val">{fmt(arg)}</span>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Bloque de retorno: nuevo Array */}
        <div className="ao-return has">
          <div className="ao-return-label">
            📤 Nuevo Array retornado por {expr}
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${expr}-${args.length}`}
              className="sim-array ao-array ao-result-array"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {args.length === 0 ? (
                <div className="ao-empty-badge">[] (length: 0)</div>
              ) : (
                args.map((arg, i) => (
                  <div key={i} className="sim-cell ao-cell ao-out-cell">
                    <span className="sim-cell-index">[{i}]</span>
                    <span className="sim-cell-value ao-out-val">{fmt(arg)}</span>
                  </div>
                ))
              )}
            </motion.div>
          </AnimatePresence>

          <div className="ao-return-type">
            Array.isArray() === true · length: {args.length} · {newArrayNote}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => selectPreset(PRESETS[0])}>
            <Package size={14} /> Probar Array.of(5)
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
          <span className="state-label">cantidad de argumentos</span>
          <motion.span
            key={args.length}
            className="state-value accent"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#4a9eff" }}
            transition={{ duration: 0.35 }}
          >
            {args.length}
          </motion.span>
          <span className="state-desc">
            Cada argumento se convierte en un elemento.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud (length)</span>
          <span className="state-value">{args.length}</span>
          <span className="state-desc">
            Siempre igual al número de argumentos recibidos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">número único</span>
          <span
            className="state-value"
            style={{ color: singleNumberTrap ? "#fbbf24" : "#b4b4b4", fontSize: 13 }}
          >
            {singleNumberTrap ? `⚠️ ELEMENTO [${args[0]}]` : "N/A"}
          </span>
          <span className="state-desc">
            <code>Array.of(5)</code> crea <code>[5]</code>, no 5 huecos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value state-badge ao-st-pure">
            🟢 NUEVO ARRAY
          </span>
          <span className="state-desc">
            Construye una nueva instancia de <code>Array</code>.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + COMPARATIVA new Array()
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · leer argumentos", line: "// recibe un número variable de argumentos: (...items)" },
  { tag: "paso 2 · sin caso especial", line: "// un único número NO define length: se guarda como elemento [0]" },
  { tag: "paso 3 · crear Array", line: "// asigna items[i] en el índice i del nuevo Array" },
  { tag: "paso 4 · salida única", line: "// retorna la nueva instancia de `Array` con length = items.length" },
];

function ArrayOfExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outOf"];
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
      type: "aoFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · ARGUMENTO",
        title: "Array.of(5)",
        desc: "1 argumento numérico: 5",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "aoFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · REGLA UNIFORME",
        title: "Trata 5 como valor",
        desc: "no crea 5 posiciones vacías",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "aoFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · ASIGNAR [0]",
        title: "arr[0] = 5",
        desc: "longitud resultante: 1",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outOf",
      type: "aoFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · NUEVO ARRAY",
        title: "[5]",
        desc: "length === 1",
        color: "#4ade80",
        state: stateOf("outOf"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outOf", "retorna nuevo Array"],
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
        <span className="ao-flow-expr">
          <code>Array.of(5)</code>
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
          <div className="exec-code-header">🖥️ Array.of() vs. new Array()</div>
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

          {/* Comparativa visual */}
          <div className="ao-cmp-strip">
            <div className="ao-cmp-title">⚖️ Contraste directo con un único argumento</div>
            <div className="ao-cmp-rows">
              <div className="ao-c-row hit">
                <code>Array.of(3)</code> → <strong>[3]</strong> (length 1)
              </div>
              <div className="ao-c-row warn">
                <code>new Array(3)</code> → <strong>[&lt;3 empty items&gt;]</strong> (length 3)
              </div>
              <div className="ao-c-row hit">
                <code>Array.of(1, 2, 3)</code> → <strong>[1, 2, 3]</strong> (length 3)
              </div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo se procesa Array.of(5)"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Nuevo Array [5] creado con length = 1"}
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
    code: `console.log(Array.of(5));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `Array.of(5)`?",
    hint: "A diferencia de `new Array(5)`, `Array.of(5)` toma `5` como el primer elemento del arreglo.",
    options: [
      { text: "[5] (length: 1)", correct: true, feedback: "✅ `Array.of(5)` crea un arreglo de 1 elemento cuyo valor es 5." },
      { text: "[<5 empty items>] (length: 5)", correct: false, feedback: "❌ Ese es el comportamiento ambiguo de `new Array(5)`, no de `Array.of(5)`." },
      { text: "[0, 0, 0, 0, 0]", correct: false, feedback: "❌ No rellena con ceros." },
      { text: "5", correct: false, feedback: "❌ `Array.of()` siempre devuelve un Array." },
    ],
    explanation: "`Array.of(5)` crea `[5]` con `length = 1`; nunca interpreta un número como longitud de huecos.",
  },
  {
    code: `console.log(Array.of(1, 2, 3));`,
    question: "¿Qué devuelve `Array.of(1, 2, 3)`?",
    hint: "Cada argumento pasado a `Array.of()` se convierte en un elemento en el mismo orden.",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ Devuelve el nuevo arreglo [1, 2, 3]." },
      { text: "[[1, 2, 3]]", correct: false, feedback: "❌ Cada argumento es un elemento independiente, no un subarreglo." },
      { text: "6", correct: false, feedback: "❌ Devuelve el arreglo, no la suma." },
      { text: "[3]", correct: false, feedback: "❌ Incluye los tres argumentos." },
    ],
    explanation: "`Array.of(1, 2, 3)` crea `[1, 2, 3]` con `length = 3`.",
  },
  {
    code: `console.log(Array.of());`,
    question: "¿Qué devuelve `Array.of()` sin argumentos?",
    hint: "Cero argumentos producen un arreglo de longitud 0.",
    options: [
      { text: "[] (length: 0)", correct: true, feedback: "✅ Sin argumentos devuelve un arreglo vacío [] de longitud 0." },
      { text: "[undefined]", correct: false, feedback: "❌ Si no pasás argumentos no hay elementos `undefined`." },
      { text: "null", correct: false, feedback: "❌ Devuelve un Array vacío []." },
      { text: "TypeError", correct: false, feedback: "❌ No requiere argumentos obligatorios." },
    ],
    explanation: "`Array.of()` sin argumentos retorna `[]`.",
  },
  {
    code: `console.log(Array.of(undefined, null, "js"));`,
    question: "¿Qué devuelve `Array.of(undefined, null, \"js\")`?",
    hint: "Cada valor explícito (incluido `undefined` o `null`) se guarda como elemento del arreglo.",
    options: [
      { text: '[undefined, null, "js"]', correct: true, feedback: '✅ Guarda cada argumento tal cual: [undefined, null, "js"].' },
      { text: '["js"]', correct: false, feedback: "❌ `undefined` y `null` también se conservan como elementos." },
      { text: '[]', correct: false, feedback: "❌ Hay 3 argumentos, así que el arreglo tiene 3 elementos." },
      { text: 'TypeError', correct: false, feedback: "❌ `undefined` y `null` son argumentos válidos." },
    ],
    explanation: "Pasar `undefined` explícitamente crea un elemento con valor `undefined` (no un hueco vacío).",
  },
  {
    code: `console.log(Array.of("abc"));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `Array.of(\"abc\")` a diferencia de `Array.from(\"abc\")`?",
    hint: "`Array.of()` no itera strings: trata `\"abc\"` como un único argumento.",
    options: [
      { text: '["abc"] (length: 1)', correct: true, feedback: '✅ `Array.of("abc")` crea un arreglo con el string completo como único elemento.' },
      { text: '["a", "b", "c"] (length: 3)', correct: false, feedback: '❌ Eso hace `Array.from("abc")` o `[..."abc"]`, no `Array.of("abc")`.' },
      { text: '"abc"', correct: false, feedback: "❌ Devuelve un Array, no un string." },
      { text: "[]", correct: false, feedback: "❌ Tiene 1 elemento: \"abc\"." },
    ],
    explanation: "`Array.of()` no itera su argumento; `Array.of(\"abc\")` devuelve `[\"abc\"]`.",
  },
  {
    code: `const arr = [1, 2];\nconsole.log(typeof arr.of);`,
    question: "⚠️ Caso trampa: ¿qué imprime `typeof [1, 2].of`?",
    hint: "`of()` es un método estático del constructor `Array`, no un método de `Array.prototype`.",
    options: [
      { text: '"undefined"', correct: true, feedback: '✅ `[1, 2].of` es `undefined` porque `of` está en `Array`, no en `Array.prototype`.' },
      { text: '"function"', correct: false, feedback: "❌ Los arreglos no heredan `.of()`; se llama como `Array.of(...)`." },
      { text: '"object"', correct: false, feedback: "❌ El typeof de un método inexistente en el arreglo es \"undefined\"." },
      { text: "TypeError", correct: false, feedback: "❌ Acceder a una propiedad inexistente devuelve `undefined`." },
    ],
    explanation: "`Array.of` es un método estático de `Array`, no de las instancias de arreglo.",
  },
  {
    code: `const obj = { x: 1 };\nconst res = Array.of(obj);\nconsole.log(res[0] === obj);`,
    question: "¿Qué imprime `res[0] === obj` cuando se pasa un objeto a `Array.of(obj)`?",
    hint: "Los objetos se almacenan por referencia dentro del nuevo arreglo.",
    options: [
      { text: "true", correct: true, feedback: "✅ `res[0]` contiene la misma referencia al objeto `obj` (`true`)." },
      { text: "false", correct: false, feedback: "❌ No clona el objeto; guarda su referencia." },
      { text: "undefined", correct: false, feedback: "❌ `res[0]` es `obj`." },
      { text: "TypeError", correct: false, feedback: "❌ Comparación válida." },
    ],
    explanation: "`Array.of()` coloca la referencia del objeto `obj` en el índice 0 del nuevo arreglo.",
  },
  {
    code: `console.log(Array.of(10, 20).length);`,
    question: "¿Cuál es la `.length` de `Array.of(10, 20)`?",
    hint: "Se pasaron 2 argumentos.",
    options: [
      { text: "2", correct: true, feedback: "✅ Hay 2 argumentos, por lo que `length` es 2." },
      { text: "30", correct: false, feedback: "❌ `length` indica cantidad de elementos, no su suma." },
      { text: "10", correct: false, feedback: "❌ No toma el primer valor como longitud." },
      { text: "0", correct: false, feedback: "❌ Contiene dos elementos." },
    ],
    explanation: "`length` es igual al número de argumentos pasados a `Array.of()`.",
  },
  {
    code: `console.log(Array.isArray(Array.of(1, 2)));`,
    question: "¿Qué devuelve `Array.isArray(Array.of(1, 2))`?",
    hint: "`Array.of()` construye una instancia estándar de `Array`.",
    options: [
      { text: "true", correct: true, feedback: "✅ `Array.of()` siempre retorna un verdadero `Array` (`true`)." },
      { text: "false", correct: false, feedback: "❌ El valor retornado es un Array." },
      { text: "undefined", correct: false, feedback: "❌ `Array.isArray()` devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Invocación válida." },
    ],
    explanation: "`Array.of()` devuelve una instancia de `Array`, por lo que `Array.isArray()` es `true`.",
  },
  {
    code: `console.log(Array.of(0));`,
    question: "¿Qué devuelve `Array.of(0)`?",
    hint: "Un único argumento numérico `0` se convierte en el único elemento del arreglo.",
    options: [
      { text: "[0] (length: 1)", correct: true, feedback: "✅ `Array.of(0)` devuelve [0] con length 1." },
      { text: "[] (length: 0)", correct: false, feedback: "❌ `0` sí se incluye como elemento en el índice 0." },
      { text: "[<0 empty items>]", correct: false, feedback: "❌ Devuelve el arreglo con el número 0." },
      { text: "0", correct: false, feedback: "❌ Devuelve un Array." },
    ],
    explanation: "`Array.of(0)` crea `[0]` de longitud 1.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.of() al 100%: argumentos, trampa de un número y diferencia con new Array()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá `Array.of(5)` vs. `new Array(5)` y `Array.from()`, y reintentá." };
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

function ArrayOfChallenge() {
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
  arrayOf: {
    emoji: "📦",
    title: "Array.of(...items)",
    desc: "crea Array con cada argumento como ítem",
    code: `Array.of(5);       // [5] (1 elemento)\nArray.of(1, 2, 3); // [1, 2, 3]`,
    role: "Núcleo de esta página: método estático de Array que crea una nueva instancia de Array con un número variable de argumentos, sin tratar un único número como longitud.",
    muta: "NO (crea Array)",
    unNumArg: "Elemento [n]",
    iteraFuente: "NO",
    retorno: "Nuevo Array",
  },
  newArrayCtor: {
    emoji: "🧱",
    title: "new Array(lenOrItems)",
    desc: "1 número crea huecos; 2+ args son ítems",
    code: `new Array(3);       // [<3 empty items>]\nnew Array(1, 2, 3); // [1, 2, 3]`,
    role: "Constructor clásico: si recibe un solo número entero, crea un arreglo disperso de esa longitud con huecos; si recibe múltiples argumentos, los usa como elementos.",
    muta: "NO (crea Array)",
    unNumArg: "length (huecos)",
    iteraFuente: "NO",
    retorno: "Nuevo Array",
  },
  arrayFromFn: {
    emoji: "🏗️",
    title: "Array.from(src, mapFn)",
    desc: "crea Array desde iterable o array-like",
    code: `Array.from("abc"); // ["a", "b", "c"]\nArray.from(5);     // []`,
    role: "Conversión desde fuente: itera iterables o lee length de objetos array-like; Array.of() recibe directamente los elementos como argumentos.",
    muta: "NO (crea Array)",
    unNumArg: "[] si no iterable",
    iteraFuente: "SÍ",
    retorno: "Nuevo Array",
  },
  literalArray: {
    emoji: "[ ]",
    title: "Literal de arreglo [a, b]",
    desc: "forma directa de declarar elementos",
    code: `const arr = [1, 2, 3];`,
    role: "Sintaxis literal: crea un arreglo directamente con expresiones conocidas; Array.of() es útil cuando construís arreglos a partir de argumentos dinámicos.",
    muta: "NO (crea Array)",
    unNumArg: "Elemento [n]",
    iteraFuente: "NO",
    retorno: "Nuevo Array",
  },
  spreadArray: {
    emoji: "✨",
    title: "[...iterable]",
    desc: "despliega un iterable dentro de []",
    code: `[..."abc"]; // ["a", "b", "c"]`,
    role: "Spread de iterable: expande los ítems de un iterable; Array.of() toma cada argumento tal cual sin iterarlo.",
    muta: "NO (crea Array)",
    unNumArg: "Error si no iterable",
    iteraFuente: "SÍ",
    retorno: "Nuevo Array",
  },
};

function ArrayOfConceptMap() {
  const [selected, setSelected] = useState("arrayOf");

  const base = [
    { id: "arrayOf", position: { x: 330, y: 185 } },
    { id: "newArrayCtor", position: { x: 30, y: 20 } },
    { id: "arrayFromFn", position: { x: 620, y: 20 } },
    { id: "literalArray", position: { x: 30, y: 350 } },
    { id: "spreadArray", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "aoConcept",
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
      id: "e-ao-na",
      source: "arrayOf",
      sourceHandle: "l",
      target: "newArrayCtor",
      targetHandle: "b",
      label: "evita trampa de new Array(n)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-ao-af",
      source: "arrayOf",
      sourceHandle: "r",
      target: "arrayFromFn",
      targetHandle: "b",
      label: "argumentos vs. iterable/array-like",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-ao-lt",
      source: "arrayOf",
      sourceHandle: "l",
      target: "literalArray",
      targetHandle: "t",
      label: "equivalente para args dinámicos",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-ao-sp",
      source: "arrayOf",
      sourceHandle: "r",
      target: "spreadArray",
      targetHandle: "t",
      label: "no itera strings/iterables",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="ao-concept">
      <div className="ao-concept-flow">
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

      <div className="ao-detail">
        <div className="ao-detail-header">
          <span className="ao-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="ao-detail-title">{info.title}</h3>
            <p className="ao-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="ao-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="ao-meta-grid">
          {[
            ["Muta", info.muta],
            ["1 número", info.unNumArg],
            ["Itera fuente", info.iteraFuente],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="ao-meta-item">
              <span className="ao-meta-label">{k}</span>
              <span className="ao-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="ao-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-of") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-of", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.of() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayOfPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">📦</div>
        <div>
          <span className="push-hero-badge">📄 Array (estático)</span>
          <h1 className="push-hero-title">of()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.of()</code> es un método <strong>estático</strong> que crea y devuelve una{" "}
          <strong>nueva instancia de Array</strong> a partir de un número variable de argumentos, sin importar el
          tipo ni la cantidad de argumentos recibidos (incluyendo un único número).
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES6 (ECMAScript 2015), se invoca sobre <code>Array</code> y resuelve la ambigüedad del
          constructor <code>new Array(x)</code> cuando se pasa un único número entero: mientras{" "}
          <code>new Array(5)</code> crea un arreglo con 5 huecos vacíos, <code>Array.of(5)</code> crea{" "}
          <code>[5]</code> con un único elemento.
        </p>
        <CodeBlock
          code={`Array.of(5);       // [5] (length = 1)\nnew Array(5);      // [<5 empty items>] (length = 5)\nArray.of(1, 2, 3); // [1, 2, 3]`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Crear un arreglo con un único elemento numérico de forma predecible (<code>Array.of(5)</code> → <code>[5]</code>).</li>
          <li>Construir un nuevo <code>Array</code> a partir de una lista variable de argumentos sin depender de si son iterables.</li>
          <li>Evitar los huecos vacíos (<em>empty slots</em>) que genera <code>new Array(n)</code> al recibir un solo número.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>Array.of(element0, element1, /* …, */ elementN)</code>, JavaScript crea un nuevo{" "}
          <code>Array</code> de longitud igual al número de argumentos recibidos y asigna cada argumento en su
          índice correspondiente (<code>0</code>, <code>1</code>, …). No itera strings ni otros iterables y no
          otorga un trato especial a un argumento numérico único.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="ao-param-list">
              <li>
                <code>element0, element1, …, elementN</code> <strong>(opcionales)</strong>: elementos que se
                utilizan para crear el nuevo arreglo. Si no se pasa ninguno, devuelve un arreglo vacío{" "}
                <code>[]</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nueva instancia)</p>
            <p className="param-note">
              Una <strong>nueva instancia de Array</strong> que contiene cada argumento como elemento, con{" "}
              <code>length</code> igual a la cantidad de argumentos.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="ao-subblock">
          <h3 className="ao-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Probá los presets o agregá argumentos en vivo para ver cómo <code>Array.of()</code> arma el nuevo{" "}
            <code>Array</code> sin tratar un número único como longitud.
          </p>
          <ArrayOfSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Comparativa */}
        <div className="ao-subblock">
          <h3 className="ao-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Comparativa con new Array()</h3>
          <p className="muted">
            Seguí el flujo de <code>Array.of(5)</code> y compará su resultado frente a <code>new Array(3)</code>.
          </p>
          <ArrayOfExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Un único número como elemento</h4>
          <CodeBlock code={`Array.of(7); // [7] (length: 1)`} />

          </div>
          <div className="example-item">
            <h4>2. Múltiples valores de distintos tipos</h4>
            <CodeBlock code={`Array.of(1, "dos", true, null);\n// → [1, "dos", true, null]`} />
          </div>
          <div className="example-item">
            <h4>3. Sin argumentos</h4>
            <CodeBlock code={`Array.of(); // [] (length: 0)`} />

          </div>
          <div className="example-item">
            <h4>4. String como único elemento (no se itera)</h4>
            <CodeBlock code={`Array.of("abc"); // ["abc"] (length: 1)`} />

          </div>
          <div className="example-item">
            <h4>5. Contraste con new Array(n)</h4>
            <CodeBlock code={`Array.of(4);  // [4]\nnew Array(4); // [<4 empty items>]`} />
          </div>
          <div className="example-item">
            <h4>6. Con undefined explícito</h4>
            <CodeBlock code={`Array.of(undefined); // [undefined] (length: 1)`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que Array.of(5) crea 5 huecos vacíos</strong>
              <code>Array.of(5)</code> crea <code>[5]</code> con <code>length = 1</code>; quien crea huecos al
              recibir un solo número es <code>new Array(5)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que Array.of("abc") separe caracteres</strong>
              <code>Array.of()</code> no itera su argumento; devuelve <code>["abc"]</code>. Para iterar se usa{" "}
              <code>Array.from("abc")</code> o <code>[..."abc"]</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar llamarlo como [1, 2].of(...)</strong>
              <code>of()</code> es un método estático de <code>Array</code>, no de <code>Array.prototype</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un array-like esperando que lea length</strong>
              <code>Array.of({" { length: 3 } "})</code> crea un arreglo de 1 elemento que contiene ese objeto,
              no un arreglo de 3 elementos.
            </div>
          </div>
        </div>

        <ArrayOfChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Envolver valores dinámicos en un Array:</strong> crear un arreglo a
            partir de parámetros recibidos sin riesgo de que un número único genere huecos.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Fábricas de arreglos explícitas:</strong> dejar claro en el código que
            los argumentos son elementos del arreglo y no una longitud.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Construcción con valores indefinidos o nulos:</strong> guardar{" "}
            <code>undefined</code> o <code>null</code> como elementos reales del arreglo.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>Array.of()</code> con <code>new Array()</code>, <code>Array.from()</code>, los
          arreglos literales <code>[]</code> y el spread <code>[...x]</code>. <strong>Hacé clic en cualquier nodo</strong>{" "}
          para inspeccionar su ficha.
        </p>

        <ArrayOfConceptMap />

        <div className="map-notes">
          <p>
            <strong>Constructor new Array():</strong> si recibe un único número crea huecos vacíos;{" "}
            <code>Array.of()</code> siempre trata cada argumento como elemento.
          </p>
          <p>
            <strong>Método Array.from():</strong> construye un arreglo a partir de un iterable o array-like;{" "}
            <code>Array.of()</code> toma directamente cada argumento pasado.
          </p>
          <p>
            <strong>Spread ([...x]):</strong> expande iterables; <code>Array.of()</code> no itera sus
            argumentos.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Package size={20} className="analogy-icon" />
          <p>
            <code>Array.of()</code> es como <strong>poner cada objeto que te entregan en la mano dentro de una caja nueva en orden</strong>: si te dan el número <code>5</code>, metés un paquete con el <code>5</code> adentro, en vez de abrir cinco cajas vacías.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/of"
              target="_blank"
              rel="noreferrer"
            >
              Array.of()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.of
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
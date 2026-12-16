import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, CopyCheck, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayWithPage.css";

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
function WithFlowNode({ data }) {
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

function WithConceptNode({ data }) {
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

const nodeTypes = { wthFlow: WithFlowNode, wthConcept: WithConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const INITIAL_ARR = ["A", "B", "C", "D"]; // length = 4 → índices [0..3] o [-4..-1]

function WithSimulator() {
  const [rawIndex, setRawIndex] = useState("-1");
  const [newVal, setNewVal] = useState("Z");
  const [resolvedIndex, setResolvedIndex] = useState(3);
  const [status, setStatus] = useState("replaced"); // replaced | out_of_bounds

  const parseIndex = (val) => {
    const n = Number(val);
    if (val === "" || Number.isNaN(n)) return 0;
    return Math.trunc(n);
  };

  const evaluate = (idxStr) => {
    const idx = parseIndex(idxStr);
    const len = INITIAL_ARR.length;
    const normalized = idx < 0 ? len + idx : idx;
    const inRange = normalized >= 0 && normalized < len;
    setResolvedIndex(normalized);
    setStatus(inRange ? "replaced" : "out_of_bounds");
  };

  const handleIndexChange = (val) => {
    setRawIndex(val);
    evaluate(val);
  };

  const pickPreset = (idx) => {
    const s = String(idx);
    setRawIndex(s);
    evaluate(s);
  };

  const reset = () => {
    setRawIndex("-1");
    setNewVal("Z");
    evaluate("-1");
  };

  const numericIndex = parseIndex(rawIndex);
  const displayValue = newVal === "" ? `""` : newVal;
  const newArr =
    status === "replaced"
      ? INITIAL_ARR.map((el, i) => (i === resolvedIndex ? displayValue : el))
      : null;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="wth-presets">
          <span className="wth-presets-label">Probar índice:</span>
          {[0, 1, 3, -1, -2, -4, -5, 4].map((idx) => (
            <button
              key={idx}
              className={`wth-preset-btn ${numericIndex === idx ? "active" : ""}`}
              onClick={() => pickPreset(idx)}
            >
              with({idx}, ...)
            </button>
          ))}
        </div>

        {/* Inputs de índice y nuevo valor */}
        <div className="wth-inputs-bar">
          <label className="wth-field">
            <span>index:</span>
            <input
              type="number"
              className="sim-input wth-num-input"
              value={rawIndex}
              onChange={(e) => handleIndexChange(e.target.value)}
            />
          </label>
          <label className="wth-field">
            <span>value:</span>
            <input
              className="sim-input wth-val-input"
              value={newVal}
              onChange={(e) => setNewVal(e.target.value)}
              placeholder="Nuevo valor"
            />
          </label>
          <code className="wth-call-preview">
            arr.with({numericIndex}, {fmt(displayValue)})
          </code>
        </div>

        {/* Arreglo original intacto */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (intacto · {INITIAL_ARR.length} elementos)
          </div>
          <div className="sim-array wth-array">
            {INITIAL_ARR.map((el, i) => {
              const negIdx = i - INITIAL_ARR.length;
              const isTarget = status === "replaced" && resolvedIndex === i;
              return (
                <div key={i} className={`sim-cell wth-cell ${isTarget ? "wth-orig-target" : ""}`}>
                  <span className="sim-cell-index wth-pos-idx">[{i}]</span>
                  <span className="wth-neg-idx">({negIdx})</span>
                  <span className="sim-cell-value">{el}</span>
                </div>
              );
            })}
          </div>

          <div className="wth-trace-line">
            {numericIndex < 0 ? (
              <>
                <code>index = {numericIndex}</code> es negativo → índice resuelto ={" "}
                <code>{INITIAL_ARR.length} + ({numericIndex})</code> = <strong>{resolvedIndex}</strong>.
              </>
            ) : (
              <>
                <code>index = {numericIndex}</code> no es negativo → índice resuelto ={" "}
                <strong>{resolvedIndex}</strong>.
              </>
            )}{" "}
            {status === "replaced" ? (
              <span className="wth-txt-ok">
                Dentro de [0..{INITIAL_ARR.length - 1}]: crea copia reemplazando [{resolvedIndex}] por{" "}
                {fmt(displayValue)}.
              </span>
            ) : (
              <span className="wth-txt-err">
                Fuera de rango → lanza <code>RangeError</code>.
              </span>
            )}
          </div>
        </div>

        {/* Bloque de retorno (nuevo arreglo o RangeError) */}
        <div className={`wth-return ${status === "replaced" ? "has" : "is-err"}`}>
          <div className="wth-return-label">
            {status === "replaced"
              ? "📤 Nuevo arreglo retornado por arr.with()"
              : "💥 Excepción lanzada por arr.with()"}
          </div>

          <AnimatePresence mode="wait">
            {status === "replaced" ? (
              <motion.div
                key={`ok-${resolvedIndex}-${displayValue}`}
                className="sim-array wth-array wth-result-array"
                initial={{ opacity: 0, y: 10, scale: 0.96 }}
                animate={{ opacity: 1, y: 0, scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }}
              >
                {newArr.map((el, i) => {
                  const changed = i === resolvedIndex;
                  return (
                    <div key={i} className={`sim-cell wth-cell ${changed ? "wth-changed" : ""}`}>
                      {changed && <span className="wth-cell-badge">NEW</span>}
                      <span className="sim-cell-index">[{i}]</span>
                      <span className="sim-cell-value">{el}</span>
                    </div>
                  );
                })}
              </motion.div>
            ) : (
              <motion.div
                key={`err-${numericIndex}`}
                className="wth-err-box"
                initial={{ opacity: 0, scale: 0.92 }}
                animate={{ opacity: 1, scale: 1 }}
                transition={{ type: "spring", stiffness: 320, damping: 22 }}
              >
                RangeError: Invalid index ({numericIndex} → resuelto {resolvedIndex})
              </motion.div>
            )}
          </AnimatePresence>

          <div className="wth-return-type">
            {status === "replaced"
              ? `Nuevo Array con length ${newArr.length} · original sigue intacto`
              : "Fuera de límites (< -length o >= length) → lanza RangeError"}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => evaluate(rawIndex)}>
            <CopyCheck size={14} /> Aplicar with()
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
          <span className="state-label">índice resuelto</span>
          <motion.span
            key={resolvedIndex}
            className="state-value accent"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {resolvedIndex}
          </motion.span>
          <span className="state-desc">
            {numericIndex < 0
              ? `length (${INITIAL_ARR.length}) + (${numericIndex}) = ${resolvedIndex}`
              : `Directo: ${resolvedIndex}`}
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">nuevo valor</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            {fmt(displayValue)}
          </span>
          <span className="state-desc">
            Reemplaza solo la posición resuelta en la copia.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · COPIA NUEVA
          </span>
          <span className="state-desc">
            No muta el arreglo original; devuelve uno nuevo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge wth-st-${status}`}>
            {status === "replaced" && `🟢 REEMPLAZADO [${resolvedIndex}]`}
            {status === "out_of_bounds" && "🔴 RANGEERROR"}
          </span>
          <span className="state-desc">
            {status === "replaced"
              ? "Copia generada con el elemento actualizado."
              : "Índice fuera de rango → RangeError."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + REEMPLAZO
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · normalizar", line: "const idx = index < 0 ? arr.length + index : index;" },
  { tag: "paso 2 · validar rango", line: "if (idx < 0 || idx >= arr.length) throw new RangeError(...);" },
  { tag: "paso 3 · copiar + asignar", line: "const copy = [...arr]; copy[idx] = value; // sin mutar `arr`" },
  { tag: "paso 4 · doble salida", line: "// salida A: arr original intacto | salida B: nuevo Array" },
];

function WithExecutionFlow() {
  const [mode, setMode] = useState("ok"); // ok | err
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isOk = mode === "ok";
  const path = isOk ? ["s1", "s2_ok", "outs"] : ["s1", "s2_err"];
  const lastStep = path.length - 1;
  const lineMap = isOk ? [0, 2, 3] : [0, 1];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const changeMode = (m) => {
    setMode(m);
    reset();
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
    if (idx === -1) return "idle skipped";
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "wthFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · ÍNDICE",
        title: isOk ? "with(-1, 'X') en len 3" : "with(5, 'X') en len 3",
        desc: isOk ? "3 + (-1) = idx 2" : "idx 5 >= length 3",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2_ok",
      type: "wthFlow",
      position: { x: 15, y: 150 },
      data: {
        tag: "2A · COPIA INMUTABLE",
        title: "Copia y reemplaza [2]",
        desc: "['a', 'b', 'c'] → ['a', 'b', 'X']",
        color: "#4ade80",
        state: stateOf("s2_ok"),
      },
    },
    {
      id: "s2_err",
      type: "wthFlow",
      position: { x: 315, y: 150 },
      data: {
        tag: "2B · FUERA DE RANGO",
        title: "throw RangeError",
        desc: "índice inválido para length 3",
        color: "#f87171",
        state: stateOf("s2_err"),
      },
    },
    {
      id: "outOrig",
      type: "wthFlow",
      position: { x: 45, y: 315 },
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
      type: "wthFlow",
      position: { x: 310, y: 315 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: "['a', 'b', 'X']",
        desc: "nuevo Array retornado",
        color: "#4ade80",
        state: stateOf("outCopy"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2_ok", "en rango"],
    ["s1", "s2_err", "fuera"],
    ["s2_ok", "outOrig", ""],
    ["s2_ok", "outCopy", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const onPath = idx !== -1 && path.includes(keyOf(s));
    const act = onPath && step === idx;
    const done = onPath && step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
        opacity: onPath ? 1 : 0.22,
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
        <div className="wth-toggle">
          <button className={isOk ? "on" : ""} onClick={() => changeMode("ok")} disabled={running}>
            [&apos;a&apos;, &apos;b&apos;, &apos;c&apos;].with(-1, &apos;X&apos;)
          </button>
          <button className={!isOk ? "on" : ""} onClick={() => changeMode("err")} disabled={running}>
            [&apos;a&apos;, &apos;b&apos;, &apos;c&apos;].with(5, &apos;X&apos;)
          </button>
        </div>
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
          <div className="exec-code-header">🖥️ Reemplazo inmutable en with()</div>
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

          {/* Esquema de reemplazo */}
          <div className="wth-diff-strip">
            <div className="wth-diff-title">🔄 Original vs. Nuevo Array</div>
            <div className="wth-diff-line">
              <span>Original:</span>
              <code>[&quot;a&quot;, &quot;b&quot;, &quot;c&quot;]</code>
            </div>
            <div className="wth-diff-line">
              <span>Retorno:</span>
              <code className={isOk ? "wth-txt-ok" : "wth-txt-err"}>
                {isOk ? '["a", "b", "X"]' : "RangeError"}
              </code>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && isOk && "✅ Doble salida: original ['a', 'b', 'c'] intacto + nuevo ['a', 'b', 'X']"}
            {finished && !isOk && "💥 Excepción RangeError: índice 5 fuera de rango"}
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
    code: `const orig = [10, 20, 30];\nconst copia = orig.with(1, 99);\nconsole.log(orig, copia);`,
    question: "¿Qué imprime `orig` y `copia`?",
    hint: "`with()` no muta `orig` y devuelve un nuevo arreglo con el índice 1 reemplazado por 99.",
    options: [
      { text: "[10, 20, 30]   ·   [10, 99, 30]", correct: true, feedback: "✅ `orig` queda intacto y `copia` tiene 99 en el índice 1." },
      { text: "[10, 99, 30]   ·   [10, 99, 30]", correct: false, feedback: "❌ `with()` no muta `orig`; son dos arreglos distintos." },
      { text: "[10, 20, 30]   ·   [99, 20, 30]", correct: false, feedback: "❌ El índice pasado es 1, no 0." },
      { text: "[10, 20, 30]   ·   99", correct: false, feedback: "❌ `with()` devuelve un nuevo Array, no el valor reemplazado." },
    ],
    explanation: "`arr.with(index, value)` devuelve un nuevo arreglo con `value` en `index` sin modificar el original.",
  },
  {
    code: `const letras = ["a", "b", "c"];\nconst res = letras.with(-1, "Z");\nconsole.log(res);`,
    question: "¿Qué devuelve `letras.with(-1, \"Z\")`?",
    hint: "El índice -1 apunta al último elemento (índice 2).",
    options: [
      { text: '["a", "b", "Z"]', correct: true, feedback: '✅ -1 reemplaza el último elemento ("c" → "Z") en un nuevo arreglo.' },
      { text: '["Z", "b", "c"]', correct: false, feedback: '❌ -1 es el último elemento, no el primero.' },
      { text: '["a", "Z", "c"]', correct: false, feedback: '❌ -2 sería el índice 1 ("b").' },
      { text: "RangeError", correct: false, feedback: "❌ -1 está dentro de un arreglo de longitud 3 (-3 a -1)." },
    ],
    explanation: "`with()` admite índices negativos contando desde el final (-1 es el último elemento).",
  },
  {
    code: `const nums = [1, 2, 3];\nconsole.log(nums.with(5, 10));`,
    question: "⚠️ Caso trampa: ¿qué pasa al llamar a `nums.with(5, 10)` en un arreglo de longitud 3?",
    hint: "A diferencia de `at()` o `arr[5] = 10`, `with()` lanza un error cuando el índice está fuera de rango.",
    options: [
      { text: "Lanza RangeError", correct: true, feedback: "✅ `with()` lanza `RangeError` si el índice resuelto está fuera de [0..length - 1]." },
      { text: "[1, 2, 3, undefined, undefined, 10]", correct: false, feedback: "❌ `with()` no rellena huecos ni extiende el arreglo; lanza RangeError." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ No devuelve el arreglo sin cambios; arroja RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza una excepción RangeError." },
    ],
    explanation: "Si `index` queda fuera de rango, `Array.prototype.with()` lanza `RangeError`.",
  },
  {
    code: `const nums = [1, 2, 3];\nconsole.log(nums.with(-4, 0));`,
    question: "¿Qué ocurre con `nums.with(-4, 0)` cuando `nums.length === 3`?",
    hint: "3 + (-4) = -1, que está fuera del rango válido [0..2].",
    options: [
      { text: "Lanza RangeError", correct: true, feedback: "✅ El índice resuelto es -1 (< 0), por lo que `with()` lanza `RangeError`." },
      { text: "[0, 2, 3]", correct: false, feedback: "❌ -4 no se ajusta al índice 0; lanza RangeError." },
      { text: "[1, 2, 3, 0]", correct: false, feedback: "❌ No agrega elementos al final; lanza RangeError." },
      { text: "false", correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "Cualquier índice resuelto menor que `0` o mayor o igual que `length` provoca `RangeError`.",
  },
  {
    code: `const a = ["x", "y"];\nconst b = a.with(0, "w");\nconsole.log(a === b);`,
    question: "¿Qué imprime `a === b`?",
    hint: "`with()` crea y retorna una nueva instancia de Array.",
    options: [
      { text: "false", correct: true, feedback: "✅ `b` es un nuevo arreglo (`a !== b`), aunque comparta elementos no modificados." },
      { text: "true", correct: false, feedback: "❌ `with()` no devuelve la misma referencia de arreglo." },
      { text: "undefined", correct: false, feedback: "❌ `===` siempre evalúa a true o false." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación válida." },
    ],
    explanation: "`with()` siempre retorna un nuevo arreglo (`a !== b`).",
  },
  {
    code: `const arr = [10, 20, 30];\nconsole.log(arr.with(1.9, 99));`,
    question: "⚠️ Caso trampa: ¿cómo trata `with()` un índice decimal como `1.9`?",
    hint: "El índice se convierte a entero truncando hacia cero (`Math.trunc(1.9)` → `1`).",
    options: [
      { text: "[10, 99, 30] (trunca 1.9 a 1)", correct: true, feedback: "✅ `Math.trunc(1.9)` es 1, por lo que reemplaza el elemento en el índice 1." },
      { text: "[10, 20, 99] (redondea 1.9 a 2)", correct: false, feedback: "❌ Trunca hacia cero, no redondea al entero más cercano." },
      { text: "RangeError", correct: false, feedback: "❌ 1 está dentro del rango [0..2]." },
      { text: "TypeError", correct: false, feedback: "❌ Coerciona y trunca el número." },
    ],
    explanation: "`with()` trunca el índice hacia cero (`1.9` → `1`).",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.with(0, "a"));`,
    question: "¿Qué pasa al ejecutar `[].with(0, \"a\")` sobre un arreglo vacío?",
    hint: "Un arreglo vacío tiene `length === 0`, por lo que el índice 0 está fuera de rango (0 >= 0).",
    options: [
      { text: "Lanza RangeError", correct: true, feedback: "✅ En un arreglo vacío (length 0), el índice 0 está fuera de rango y lanza `RangeError`." },
      { text: '["a"]', correct: false, feedback: "❌ `with()` no inserta en índices >= length; lanza RangeError." },
      { text: "[]", correct: false, feedback: "❌ Lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "Sobre `[]`, cualquier índice lanza `RangeError` porque no hay posiciones existentes.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.with(1));`,
    question: "¿Qué ocurre si llamás a `arr.with(1)` sin pasar el segundo argumento (`value`)?",
    hint: "Si se omite `value`, su valor es `undefined` y reemplaza el elemento en ese índice por `undefined`.",
    options: [
      { text: "[1, undefined, 3]", correct: true, feedback: "✅ El segundo argumento por defecto es `undefined`, reemplazando el índice 1 por `undefined`." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Reemplaza el elemento del índice 1 por `undefined`." },
      { text: "[1, 3]", correct: false, feedback: "❌ No elimina el elemento; lo reemplaza por `undefined`." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError por omitir `value`." },
    ],
    explanation: "Si omitís `value`, se asigna `undefined` en la posición indicada de la copia.",
  },
  {
    code: `const arr = ["a", "b", "c"];\nconst out = arr.with(-2, "B");\nconsole.log(out);`,
    question: "¿Qué devuelve `[\"a\", \"b\", \"c\"].with(-2, \"B\")`?",
    hint: "length (3) + (-2) = índice 1.",
    options: [
      { text: '["a", "B", "c"]', correct: true, feedback: '✅ -2 corresponde al índice 1 ("b"), reemplazándolo por "B" en la copia.' },
      { text: '["B", "b", "c"]', correct: false, feedback: '❌ -3 es el índice 0.' },
      { text: '["a", "b", "B"]', correct: false, feedback: '❌ -1 es el índice 2.' },
      { text: "RangeError", correct: false, feedback: "❌ -2 está dentro de [-3..-1]." },
    ],
    explanation: "`with(-2, \"B\")` reemplaza el penúltimo elemento (índice 1) en un nuevo arreglo.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst copy = arr.with(0, 9);\nconsole.log(copy.with(2, 8));`,
    question: "¿Por qué es cómodo encadenar llamadas a `with()`?",
    hint: "Porque `with()` devuelve un nuevo Array sin mutar el anterior.",
    options: [
      { text: "Porque devuelve un nuevo Array sin mutar el anterior", correct: true, feedback: "✅ Al retornar un nuevo Array cada vez, permite encadenar actualizaciones de forma inmutable." },
      { text: "Porque muta y devuelve undefined", correct: false, feedback: "❌ Devuelve el nuevo Array, no undefined." },
      { text: "Porque elimina elementos en cada llamada", correct: false, feedback: "❌ Reemplaza por índice, no elimina." },
      { text: "Solo funciona con índices negativos", correct: false, feedback: "❌ Funciona con índices positivos y negativos válidos." },
    ],
    explanation: "El retorno inmutable de `with()` facilita encadenar cambios sobre arreglos sin mutar originales.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás with() al 100%: copia inmutable, índices negativos y RangeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá cuándo lanza RangeError y cómo actúa sobre el original, y reintentá." };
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

function WithChallenge() {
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
  withMethod: {
    emoji: "🔁",
    title: "with(index, value)",
    desc: "copia inmutable con índice reemplazado",
    code: `const arr = ["a", "b", "c"];\narr.with(1, "B");  // ["a", "B", "c"]\narr.with(-1, "C"); // ["a", "b", "C"]`,
    role: "Núcleo de esta página: devuelve un nuevo Array con el elemento en index reemplazado por value (soporta índices negativos), sin mutar el original; lanza RangeError si está fuera de rango.",
    muta: "NO (nuevo Array)",
    fueraRango: "RangeError",
    negativos: "SÍ",
    uso: "Actualizar posición inmutable",
  },
  assignBracket: {
    emoji: "✏️",
    title: "arr[i] = value",
    desc: "asignación directa que MUTA el arreglo",
    code: `const arr = ["a", "b", "c"];\narr[1] = "B"; // muta arr directamente`,
    role: "Asignación mutadora: modifica el arreglo original in-place y no acepta índices negativos desde el final.",
    muta: "SÍ (in-place)",
    fueraRango: "Extiende / crea clave",
    negativos: "NO",
    uso: "Mutación directa",
  },
  atMethod: {
    emoji: "🎯",
    title: "at(index)",
    desc: "lee elemento (+ / -), devuelve undefined",
    code: `const arr = ["a", "b", "c"];\narr.at(-1); // "c"\narr.at(99); // undefined`,
    role: "Lectura con índices + / -: comparte el cálculo de índices negativos de with(), pero solo lee un elemento y retorna undefined si está fuera de rango.",
    muta: "NO",
    fueraRango: "undefined",
    negativos: "SÍ",
    uso: "Leer índice (+ / -)",
  },
  toSpliced: {
    emoji: "✂️",
    title: "toSpliced()",
    desc: "inserta/elimina/reemplaza sin mutar",
    code: `const arr = ["a", "b", "c"];\narr.toSpliced(1, 1, "B"); // ["a", "B", "c"]`,
    role: "Familia de métodos inmutables (ES2023): toSpliced() permite insertar o eliminar múltiples elementos sin mutar; with() se enfoca en reemplazar un único índice.",
    muta: "NO (nuevo Array)",
    fueraRango: "Ajusta / trunca",
    negativos: "SÍ",
    uso: "Cambios estructurales inmutables",
  },
  mapCopy: {
    emoji: "🗺️",
    title: "map() por índice",
    desc: "transforma elementos en nuevo Array",
    code: `const arr = ["a", "b", "c"];\narr.map((el, i) => (i === 1 ? "B" : el));`,
    role: "Transformación general: map() recorre todo el arreglo para transformar elementos; with() es más directo y expresivo cuando solo querés reemplazar un índice.",
    muta: "NO (nuevo Array)",
    fueraRango: "No aplica",
    negativos: "No",
    uso: "Transformar elementos",
  },
};

function WithConceptMap() {
  const [selected, setSelected] = useState("withMethod");

  const base = [
    { id: "withMethod", position: { x: 330, y: 185 } },
    { id: "assignBracket", position: { x: 30, y: 20 } },
    { id: "atMethod", position: { x: 620, y: 20 } },
    { id: "toSpliced", position: { x: 30, y: 350 } },
    { id: "mapCopy", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "wthConcept",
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
      id: "e-wth-assign",
      source: "withMethod",
      sourceHandle: "l",
      target: "assignBracket",
      targetHandle: "b",
      label: "copia vs. mutación directa",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-wth-at",
      source: "withMethod",
      sourceHandle: "r",
      target: "atMethod",
      targetHandle: "b",
      label: "misma lógica de índice (+ / -)",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-wth-spliced",
      source: "withMethod",
      sourceHandle: "l",
      target: "toSpliced",
      targetHandle: "t",
      label: "reemplazo vs. splice inmutable",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-wth-map",
      source: "withMethod",
      sourceHandle: "r",
      target: "mapCopy",
      targetHandle: "t",
      label: "un índice vs. recorrer todo",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="wth-concept">
      <div className="wth-concept-flow">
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

      <div className="wth-detail">
        <div className="wth-detail-header">
          <span className="wth-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="wth-detail-title">{info.title}</h3>
            <p className="wth-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="wth-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="wth-meta-grid">
          {[
            ["Muta", info.muta],
            ["Fuera rango", info.fueraRango],
            ["Índices neg.", info.negativos],
            ["Uso", info.uso],
          ].map(([k, v]) => (
            <div key={k} className="wth-meta-item">
              <span className="wth-meta-label">{k}</span>
              <span className="wth-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="wth-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-with") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-with", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.with() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayWithPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">with()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.with()</code> es un método <strong>no mutador</strong> que devuelve un{" "}
          <strong>nuevo arreglo</strong> en el que el elemento en el <code>index</code> indicado se reemplaza por{" "}
          <code>value</code>. Admite índices positivos y negativos (contando desde el final) y lanza{" "}
          <code>RangeError</code> si el índice resuelto está fuera de rango.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES2023 (ECMAScript 2023) como parte de los métodos de arreglos por copia/inmutabilidad,
          ofrece una alternativa no mutadora a la asignación directa <code>arr[index] = value</code>. Deja el
          arreglo original intacto y permite actualizar una posición —incluso contando desde el final con índices
          negativos— devolviendo una nueva copia con ese cambio.
        </p>
        <CodeBlock
          code={`const tareas = ["leer", "codear", "probar"];\nconst actualizada = tareas.with(-1, "desplegar");\n// actualizada → ["leer", "codear", "desplegar"]\n// tareas      → ["leer", "codear", "probar"] (intacto)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Actualizar el valor de un índice concreto sin mutar el arreglo original (ideal para estado inmutable o funciones puras).</li>
          <li>Reemplazar elementos contando desde el final usando índices negativos como <code>-1</code> o <code>-2</code>.</li>
          <li>Detectar índices inválidos mediante <code>RangeError</code> en vez de crear huecos o modificar datos existentes.</li>
          <li>Encadenar actualizaciones inmutables sobre arreglos sin efectos secundarios.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.with(index, value)</code>, JavaScript convierte <code>index</code> a entero truncando
          hacia cero. Si <code>index &lt; 0</code>, calcula <code>array.length + index</code>. Si el índice resuelto es
          menor que <code>0</code> o mayor o igual que <code>array.length</code>, lanza un <code>RangeError</code>.
          En caso contrario, crea y retorna un nuevo arreglo con los mismos elementos excepto en la posición
          resuelta, donde coloca <code>value</code>, sin modificar el arreglo original.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="wth-param-list">
              <li>
                <code>index</code> <strong>(obligatorio)</strong>: índice entero de la posición a reemplazar (se
                trunca hacia cero). Si es negativo, se calcula como <code>length + index</code>.
              </li>
              <li>
                <code>value</code> <strong>(obligatorio)</strong>: nuevo valor que ocupará la posición indicada en
                el arreglo resultante.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo)</p>
            <p className="param-note">
              Un nuevo arreglo con el elemento en <code>index</code> sustituido por <code>value</code>. Lanza{" "}
              <code>RangeError</code> si el índice está fuera de los límites del arreglo.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="wth-subblock">
          <h3 className="wth-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Probá índices positivos, negativos o fuera de rango y cambiá el valor de reemplazo. Observá cómo el
            arreglo original se mantiene intacto mientras se genera el nuevo arreglo (o se lanza{" "}
            <code>RangeError</code>).
          </p>
          <WithSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de reemplazo */}
        <div className="wth-subblock">
          <h3 className="wth-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de reemplazo</h3>
          <p className="muted">
            Seguí cómo <code>with()</code> resuelve el índice, valida el rango y produce la{" "}
            <strong>doble salida</strong> (original intacto + nuevo arreglo) o lanza <code>RangeError</code>.
          </p>
          <WithExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Reemplazo con índice positivo</h4>
            <CodeBlock code={`const colores = ["rojo", "verde", "azul"];\nconst nuevo = colores.with(1, "amarillo");\n// nuevo   → ["rojo", "amarillo", "azul"]\n// colores → ["rojo", "verde", "azul"]`} />
          </div>
          <div className="example-item">
            <h4>2. Reemplazo con índice negativo (-1 = último)</h4>
            <CodeBlock code={`const letras = ["a", "b", "c"];\nconst res = letras.with(-1, "z");\n// res → ["a", "b", "z"]`} />
          </div>
          <div className="example-item">
            <h4>3. Índice fuera de rango → RangeError</h4>
            <CodeBlock code={`const nums = [10, 20];\n// nums.with(2, 30)  → RangeError\n// nums.with(-3, 5)  → RangeError`} />
          </div>
          <div className="example-item">
            <h4>4. Comparación con asignación directa arr[i] = val</h4>
            <CodeBlock code={`const orig = [1, 2, 3];\nconst copia = orig.with(0, 99); // no muta orig\n// orig[0] = 99 sí mutaría orig`} />
          </div>
          <div className="example-item">
            <h4>5. Sin mutar el arreglo original</h4>
            <CodeBlock code={`const base = ["uno", "dos"];\nconst mod = base.with(0, "UNO");\n// base sigue siendo ["uno", "dos"]`} />
          </div>
          <div className="example-item">
            <h4>6. Encadenamiento inmutable</h4>
            <CodeBlock code={`const paso1 = [1, 2, 3].with(0, 10).with(-1, 30);\n// paso1 → [10, 2, 30]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que with() muta el arreglo original</strong>
              <code>with()</code> no modifica el arreglo sobre el que se llama; devuelve un{" "}
              <strong>nuevo arreglo</strong>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar undefined en vez de RangeError fuera de rango</strong>
              A diferencia de <code>at()</code>, pasar un índice fuera de <code>[-length .. length - 1]</code> a{" "}
              <code>with()</code> lanza un <code>RangeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir with() con asignación por corchetes</strong>
              <code>arr[i] = v</code> muta el arreglo y no admite <code>-1</code> como último elemento;{" "}
              <code>arr.with(i, v)</code> es inmutable y acepta índices negativos.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que with() agrega elementos al final</strong>
              <code>with()</code> reemplaza un elemento existente en un índice válido; no expande la longitud del
              arreglo.
            </div>
          </div>
        </div>

        <WithChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Actualización de estado en React u otras UIs:</strong> sustituir un ítem
            de una lista por índice sin mutar el estado anterior.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Corrección del último registro:</strong> actualizar el último elemento de
            un historial con <code>arr.with(-1, nuevoValor)</code> sin calcular <code>length - 1</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Funciones puras y pipelines inmutables:</strong> transformar una posición
            concreta sin alterar entradas compartidas.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Validación estricta de índices:</strong> garantizar que el índice exista
            en el arreglo, lanzando <code>RangeError</code> si no es válido.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>with()</code> con la asignación directa <code>arr[i] = v</code>, <code>at()</code>,{" "}
          <code>toSpliced()</code> y <code>map()</code>. <strong>Hacé clic en cualquier nodo</strong> para
          inspeccionar su ficha.
        </p>

        <WithConceptMap />

        <div className="map-notes">
          <p>
            <strong>Asignación directa (arr[i] = v):</strong> muta el arreglo original y no soporta índices
            negativos desde el final; <code>with()</code> devuelve una copia y acepta índices negativos.
          </p>
          <p>
            <strong>Método at():</strong> usa la misma lógica de índices positivos y negativos, pero solo lee un
            elemento y devuelve <code>undefined</code> si está fuera de rango (mientras <code>with()</code> lanza{" "}
            <code>RangeError</code>).
          </p>
          <p>
            <strong>Método toSpliced():</strong> también devuelve un nuevo arreglo sin mutar, pero permite
            insertar o eliminar elementos; <code>with()</code> reemplaza en un índice dado.
          </p>
          <p>
            <strong>Método map():</strong> recorre todo el arreglo para transformar elementos; <code>with()</code>{" "}
            apunta directamente a una única posición.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <CopyCheck size={20} className="analogy-icon" />
          <p>
            <code>with()</code> es como <strong>fotocopiar una planilla y tachar solo una casilla para escribir el nuevo dato en la copia</strong>: la planilla original queda intacta tal como estaba, y obtenés una nueva planilla con el cambio aplicado.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/with"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.with()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2023 (ES14) — Array.prototype.with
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
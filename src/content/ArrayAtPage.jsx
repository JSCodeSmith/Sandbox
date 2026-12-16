import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Crosshair, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayAtPage.css";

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
      : typeof v === "object" && v !== null
        ? JSON.stringify(v)
        : String(v);

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function AtFlowNode({ data }) {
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

function AtConceptNode({ data }) {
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

const nodeTypes = { atpFlow: AtFlowNode, atpConcept: AtConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const ITEMS = ["🍎", "🍌", "🍒", "🍇", "🍓"]; // length = 5 → índices [0..4] o [-5..-1]

function AtSimulator() {
  const [rawIndex, setRawIndex] = useState("-1");
  const [resolvedIndex, setResolvedIndex] = useState(4); // arranque inmediato en -1 -> 4
  const [hasEvaluated, setHasEvaluated] = useState(true);
  const [status, setStatus] = useState("in_bounds"); // in_bounds | out_of_bounds

  const parseIndex = (val) => {
    const n = Number(val);
    if (val === "" || Number.isNaN(n)) return 0;
    return Math.trunc(n);
  };

  const applyIndex = (inputStr) => {
    const idx = parseIndex(inputStr);
    const len = ITEMS.length;
    const normalized = idx < 0 ? len + idx : idx;
    const inRange = normalized >= 0 && normalized < len;

    setResolvedIndex(normalized);
    setHasEvaluated(true);
    setStatus(inRange ? "in_bounds" : "out_of_bounds");
  };

  const handleChange = (val) => {
    setRawIndex(val);
    applyIndex(val);
  };

  const pickPreset = (val) => {
    const s = String(val);
    setRawIndex(s);
    applyIndex(s);
  };

  const reset = () => {
    setRawIndex("-1");
    applyIndex("-1");
  };

  const numericInput = parseIndex(rawIndex);
  const returnedValue = status === "in_bounds" ? ITEMS[resolvedIndex] : undefined;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Accesos rápidos a índices positivos, negativos y fuera de rango */}
        <div className="atp-presets">
          <span className="atp-presets-label">Probar índice:</span>
          {[0, 2, 4, -1, -2, -5, -6, 7].map((idx) => (
            <button
              key={idx}
              className={`atp-preset-btn ${numericInput === idx ? "active" : ""}`}
              onClick={() => pickPreset(idx)}
            >
              at({idx})
            </button>
          ))}
        </div>

        {/* Input de índice */}
        <div className="atp-expr-bar">
          <span className="atp-expr-prefix">arr.at(</span>
          <input
            type="number"
            className="sim-input atp-num-input"
            value={rawIndex}
            onChange={(e) => handleChange(e.target.value)}
            placeholder="Ej: -1, 0, -5, 10"
          />
          <span className="atp-expr-prefix">)</span>
        </div>

        {/* Celdas con doble rotulación: positivo [0..4] y negativo [-5..-1] */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo ({ITEMS.length} elementos) · índice positivo [0..{ITEMS.length - 1}] / negativo [-{ITEMS.length}..-1]
          </div>
          <div className="sim-array atp-array">
            {ITEMS.map((el, i) => {
              const negIdx = i - ITEMS.length;
              const isTarget = hasEvaluated && status === "in_bounds" && resolvedIndex === i;

              return (
                <motion.div
                  key={i}
                  className={`sim-cell atp-cell ${isTarget ? "atp-selected" : ""}`}
                  animate={isTarget ? { scale: [1, 1.1, 1.04], y: -4 } : { scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isTarget && <span className="atp-cell-badge">✓ MATCH</span>}
                  <span className="sim-cell-index atp-pos-idx">[{i}]</span>
                  <span className="atp-neg-idx">({negIdx})</span>
                  <span className="sim-cell-value atp-cell-val">{el}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="atp-trace-line">
            {numericInput < 0 ? (
              <>
                <code>index = {numericInput}</code> es negativo → calcula <code>length + index</code> ={" "}
                <code>{ITEMS.length} + ({numericInput})</code> = <strong>{resolvedIndex}</strong>.
              </>
            ) : (
              <>
                <code>index = {numericInput}</code> es no negativo → evalúa directamente el índice{" "}
                <strong>{resolvedIndex}</strong>.
              </>
            )}{" "}
            {status === "in_bounds" ? (
              <span className="atp-txt-ok">Dentro del rango [0..{ITEMS.length - 1}].</span>
            ) : (
              <span className="atp-txt-err">Fuera de rango → devuelve undefined.</span>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div className={`atp-return ${status === "in_bounds" ? "has" : "is-undef"}`}>
          <div className="atp-return-label">📤 Valor de retorno de arr.at({numericInput})</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${numericInput}-${resolvedIndex}-${status}`}
              className="atp-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {fmt(returnedValue)}
            </motion.div>
          </AnimatePresence>
          <div className="atp-return-type">
            {status === "in_bounds"
              ? `Índice resuelto: [${resolvedIndex}] · typeof → ${typeof returnedValue}`
              : `Índice resuelto ${resolvedIndex} fuera de [0..${ITEMS.length - 1}] · retorna undefined`}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => applyIndex(rawIndex)}>
            <Crosshair size={14} /> Resolver índice
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset (-1)
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">índice ingresado</span>
          <span className="state-value accent">{numericInput}</span>
          <span className="state-desc">
            Acepta positivos (<code>0..n-1</code>) y negativos (<code>-1..-n</code>).
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">índice resuelto</span>
          <motion.span
            key={resolvedIndex}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {resolvedIndex}
          </motion.span>
          <span className="state-desc">
            {numericInput < 0
              ? `length (${ITEMS.length}) + (${numericInput}) = ${resolvedIndex}`
              : `Directo: ${resolvedIndex}`}
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · INTACTO
          </span>
          <span className="state-desc">
            Solo lectura; nunca modifica el arreglo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge atp-st-${status}`}>
            {status === "in_bounds" && `🟢 EN RANGO [${resolvedIndex}]`}
            {status === "out_of_bounds" && "🔴 FUERA DE RANGO"}
          </span>
          <span className="state-desc">
            {status === "in_bounds"
              ? `Elemento hallado: ${fmt(returnedValue)}`
              : "Fuera de límites → retorna undefined."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + RESOLUCIÓN DE ÍNDICE
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · normalizar", line: "const idx = index < 0 ? arr.length + index : index;" },
  { tag: "paso 2 · validar", line: "if (idx < 0 || idx >= arr.length) return undefined;" },
  { tag: "paso 3 · leer", line: "return arr[idx]; // sin mutar el arreglo original" },
  { tag: "paso 4 · doble salida", line: "// salida A: arr intacto | salida B: elemento o undefined" },
];

function AtExecutionFlow() {
  const [mode, setMode] = useState("neg"); // neg | oob
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isNeg = mode === "neg";
  const path = isNeg ? ["s1", "s2_ok", "outs"] : ["s1", "s2_oob", "outs"];
  const lastStep = path.length - 1;
  const lineMap = isNeg ? [0, 2, 3] : [0, 1, 3];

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

  const keyOf = (id) => (id === "outOrig" || id === "outRet" ? "outs" : id);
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
      type: "atpFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · RESOLVER ÍNDICE",
        title: isNeg ? "at(-1) en length 4" : "at(-6) en length 4",
        desc: isNeg ? "4 + (-1) = idx 3" : "4 + (-6) = idx -2",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2_ok",
      type: "atpFlow",
      position: { x: 15, y: 150 },
      data: {
        tag: "2A · EN RANGO",
        title: "0 <= idx < 4 (idx = 3)",
        desc: "accede a arr[3]",
        color: "#4ade80",
        state: stateOf("s2_ok"),
      },
    },
    {
      id: "s2_oob",
      type: "atpFlow",
      position: { x: 315, y: 150 },
      data: {
        tag: "2B · FUERA DE RANGO",
        title: "idx < 0 (idx = -2)",
        desc: "no existe en el arreglo",
        color: "#f87171",
        state: stateOf("s2_oob"),
      },
    },
    {
      id: "outOrig",
      type: "atpFlow",
      position: { x: 45, y: 315 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "arr sigue intacto",
        desc: "['a', 'b', 'c', 'd']",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "atpFlow",
      position: { x: 310, y: 315 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isNeg ? 'return "d"' : "return undefined",
        desc: isNeg ? "último elemento" : "fuera de límites",
        color: isNeg ? "#4ade80" : "#f87171",
        state: stateOf("outRet"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2_ok", "en rango"],
    ["s1", "s2_oob", "fuera"],
    ["s2_ok", "outOrig", ""],
    ["s2_ok", "outRet", ""],
    ["s2_oob", "outOrig", ""],
    ["s2_oob", "outRet", ""],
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
        <div className="atp-toggle">
          <button className={isNeg ? "on" : ""} onClick={() => changeMode("neg")} disabled={running}>
            [&apos;a&apos;, &apos;b&apos;, &apos;c&apos;, &apos;d&apos;].at(-1)
          </button>
          <button className={!isNeg ? "on" : ""} onClick={() => changeMode("oob")} disabled={running}>
            [&apos;a&apos;, &apos;b&apos;, &apos;c&apos;, &apos;d&apos;].at(-6)
          </button>
        </div>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Resolviendo…" : "Ejecutar"}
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
          <div className="exec-code-header">🖥️ Resolución de índice en at()</div>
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

          {/* Mapa de índices + / - */}
          <div className="atp-map-strip">
            <div className="atp-map-title">📐 Correspondencia en [&apos;a&apos;, &apos;b&apos;, &apos;c&apos;, &apos;d&apos;] (length = 4)</div>
            <div className="atp-map-cells">
              {["a", "b", "c", "d"].map((ch, idx) => {
                const neg = idx - 4;
                const hit = isNeg && idx === 3 && step >= 1;
                return (
                  <div key={idx} className={`atp-mini-cell ${hit ? "hit" : ""}`}>
                    <span className="atp-mini-pos">[{idx}]</span>
                    <span className="atp-mini-val">{ch}</span>
                    <span className="atp-mini-neg">({neg})</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && isNeg && "✅ Doble salida: original intacto + retorno = 'd' (idx 3)"}
            {finished && !isNeg && "✅ Doble salida: original intacto + retorno = undefined (fuera de rango)"}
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
    code: `const colores = ["rojo", "verde", "azul"];\nconsole.log(colores.at(-1));`,
    question: "¿Qué imprime `colores.at(-1)`?",
    hint: "Un índice negativo cuenta desde el final: -1 es el último elemento (length - 1).",
    options: [
      { text: '"azul"', correct: true, feedback: '✅ -1 corresponde al último elemento del arreglo ("azul").' },
      { text: '"rojo"', correct: false, feedback: "❌ -1 no es el índice 0; es el último elemento." },
      { text: "undefined", correct: false, feedback: "❌ -1 sí está dentro del rango de un arreglo de 3 elementos (-3 a -1)." },
      { text: '"verde"', correct: false, feedback: "❌ -2 sería 'verde'; -1 es 'azul'." },
    ],
    explanation: "`arr.at(-1)` accede de forma directa al último elemento sin escribir `arr[arr.length - 1]`.",
  },
  {
    code: `const letras = ["a", "b", "c", "d"];\nconsole.log(letras[-1], letras.at(-1));`,
    question: "⚠️ Caso trampa: ¿qué imprime `letras[-1]` frente a `letras.at(-1)`?",
    hint: "La notación con corchetes `arr[-1]` busca la propiedad literal \"-1\" en el objeto arreglo; `at(-1)` cuenta desde el final.",
    options: [
      { text: 'undefined   ·   "d"', correct: true, feedback: '✅ `letras[-1]` es `undefined` (no existe la clave "-1"); `letras.at(-1)` es `"d"`.' },
      { text: '"d"   ·   "d"', correct: false, feedback: "❌ `letras[-1]` no resuelve índices negativos desde el final." },
      { text: '"d"   ·   undefined', correct: false, feedback: "❌ Está invertido: `at(-1)` devuelve `'d'`." },
      { text: "undefined   ·   undefined", correct: false, feedback: "❌ `at(-1)` devuelve `'d'`." },
    ],
    explanation: "La gran ventaja de `at()` sobre `[]` es el soporte nativo para índices negativos contando desde el final.",
  },
  {
    code: `const nums = [10, 20, 30];\nconsole.log(nums.at(-5));`,
    question: "¿Qué devuelve `nums.at(-5)` cuando `nums.length === 3`?",
    hint: "3 + (-5) = -2, que está fuera del rango [0..2].",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Cuando el índice resuelto queda fuera de [0..length - 1], `at()` devuelve `undefined`." },
      { text: "10", correct: false, feedback: "❌ No hace wrap-around circular ni se queda en el primer elemento." },
      { text: "RangeError", correct: false, feedback: "❌ `at()` no lanza error por índice fuera de rango; retorna `undefined`." },
      { text: "-2", correct: false, feedback: "❌ -2 es el índice calculado, no el elemento retornado." },
    ],
    explanation: "Si el índice queda fuera de los límites del arreglo, `at()` retorna `undefined`.",
  },
  {
    code: `const nums = [10, 20, 30];\nconsole.log(nums.at(3));`,
    question: "¿Qué devuelve `nums.at(3)` en un arreglo de longitud 3 (índices 0, 1, 2)?",
    hint: "El índice 3 es igual a `length`, por lo que está fuera de rango.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Los índices válidos positivos van de 0 a 2; el índice 3 devuelve `undefined`." },
      { text: "30", correct: false, feedback: "❌ 30 está en el índice 2 (y en -1)." },
      { text: "null", correct: false, feedback: "❌ Fuera de rango devuelve `undefined`." },
      { text: "0", correct: false, feedback: "❌ No devuelve 0." },
    ],
    explanation: "Para un arreglo de longitud `n`, los índices positivos válidos van de `0` a `n - 1`.",
  },
  {
    code: `const arr = [100, 200, 300];\nconsole.log(arr.at(0));`,
    question: "¿Qué devuelve `arr.at(0)`?",
    hint: "El índice 0 es el primer elemento del arreglo.",
    options: [
      { text: "100", correct: true, feedback: "✅ `arr.at(0)` accede al elemento en el índice 0 (100)." },
      { text: "300", correct: false, feedback: "❌ 300 es el último elemento (`at(-1)`)." },
      { text: "undefined", correct: false, feedback: "❌ 0 es un índice válido dentro del arreglo." },
      { text: "0", correct: false, feedback: "❌ 0 es el índice, no el valor almacenado en él." },
    ],
    explanation: "`arr.at(0)` es equivalente a `arr[0]` cuando el arreglo no está vacío.",
  },
  {
    code: `const arr = ["x", "y", "z"];\nconsole.log(arr.at(-2));`,
    question: "¿Qué devuelve `arr.at(-2)`?",
    hint: "length (3) + (-2) = índice 1.",
    options: [
      { text: '"y"', correct: true, feedback: '✅ -2 apunta al penúltimo elemento (índice 1 → "y").' },
      { text: '"z"', correct: false, feedback: '❌ "z" está en -1 (índice 2).' },
      { text: '"x"', correct: false, feedback: '❌ "x" está en -3 (índice 0).' },
      { text: "undefined", correct: false, feedback: '❌ -2 está dentro de [-3..-1].' },
    ],
    explanation: "`at(-2)` obtiene el penúltimo elemento del arreglo de forma directa.",
  },
  {
    code: `const arr = [1, 2, 3];\nconsole.log(arr.at(-1.9));`,
    question: "⚠️ Caso trampa: ¿cómo trata `at()` los índices decimales como `-1.9`?",
    hint: "El índice se convierte a entero truncando hacia cero (`Math.trunc(-1.9)` → `-1`).",
    options: [
      { text: "3 (trunca -1.9 a -1 → último elemento)", correct: true, feedback: "✅ `Math.trunc(-1.9)` es -1, por lo que accede al último elemento (3)." },
      { text: "2 (redondea -1.9 a -2)", correct: false, feedback: "❌ Trunca hacia cero, no redondea al entero más cercano." },
      { text: "undefined", correct: false, feedback: "❌ -1 está dentro del rango del arreglo." },
      { text: "TypeError", correct: false, feedback: "❌ Coerciona y trunca el número sin lanzar error." },
    ],
    explanation: "`at()` convierte el argumento a entero truncando hacia cero (`-1.9` → `-1`).",
  },
  {
    code: `const arr = [10, 20, 30];\nconsole.log(arr.at());`,
    question: "¿Qué devuelve `arr.at()` sin pasar argumento?",
    hint: "`undefined` convertido a entero con `ToIntegerOrInfinity` resulta en `0`.",
    options: [
      { text: "10 (equivale a arr.at(0))", correct: true, feedback: "✅ Sin argumento, el índice por defecto equivale a 0 y devuelve el primer elemento (10)." },
      { text: "30 (equivale a arr.at(-1))", correct: false, feedback: "❌ Sin argumento no toma el último elemento; toma el índice 0." },
      { text: "undefined", correct: false, feedback: "❌ El índice resuelto es 0, que contiene 10." },
      { text: "TypeError", correct: false, feedback: "❌ El argumento de `at()` es opcional." },
    ],
    explanation: "Llamar a `arr.at()` sin argumentos resuelve el índice como `0` y devuelve `arr[0]`.",
  },
  {
    code: `const orig = ["a", "b", "c"];\nconst res = orig.at(-1);\nconsole.log(orig);`,
    question: "¿`at()` muta el arreglo original?",
    hint: "Es un método de lectura (acceso).",
    options: [
      { text: 'No, `orig` sigue siendo ["a", "b", "c"]', correct: true, feedback: '✅ `at()` es estrictamente de lectura y nunca muta el arreglo.' },
      { text: 'Sí, elimina el último elemento ("c")', correct: false, feedback: "❌ Quitar el último elemento mutando es `pop()`, no `at()`." },
      { text: 'Sí, invierte el arreglo', correct: false, feedback: "❌ `at()` no reordena ni invierte nada." },
      { text: "Solo si el índice es negativo", correct: false, feedback: "❌ Nunca muta el arreglo para ningún índice." },
    ],
    explanation: "`at()` solo lee el elemento en el índice resuelto y no modifica el arreglo.",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.at(0), vacio.at(-1));`,
    question: "¿Qué devuelve `at()` sobre un arreglo vacío `[]`?",
    hint: "En un arreglo de longitud 0, ningún índice está dentro del rango [0..-1].",
    options: [
      { text: "undefined   ·   undefined", correct: true, feedback: "✅ En un arreglo vacío, cualquier índice está fuera de rango y devuelve `undefined`." },
      { text: "null   ·   undefined", correct: false, feedback: "❌ Ambos retornan `undefined`." },
      { text: "-1   ·   -1", correct: false, feedback: "❌ No devuelve -1." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; retorna `undefined`." },
    ],
    explanation: "Sobre un arreglo vacío `[]`, tanto `at(0)` como `at(-1)` devuelven `undefined`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás at() al 100%: índices negativos, límites y lectura sin mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá cómo se calculan los índices negativos y fuera de rango." };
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

function AtChallenge() {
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
  at: {
    emoji: "🎯",
    title: "at()",
    desc: "índice positivo o negativo desde el final",
    code: `const arr = [10, 20, 30, 40];\narr.at(-1); // 40 (último)\narr.at(1);  // 20\narr.at(99); // undefined`,
    role: "Núcleo de esta página: lee el elemento en el índice indicado (positivo o negativo contado desde el final) sin mutar y retorna undefined si está fuera de rango.",
    negativos: "SÍ (length + index)",
    fueraRango: "undefined",
    muta: "NO",
    uso: "Lectura directa (+ / -)",
  },
  brackets: {
    emoji: "🔢",
    title: "arr[i] (corchetes)",
    desc: "acceso clásico solo con índices >= 0",
    code: `const arr = [10, 20, 30, 40];\narr[arr.length - 1]; // 40\narr[-1];              // undefined (clave "-1")`,
    role: "Acceso por corchetes: funciona directo para índices positivos (0..length-1), pero requiere calcular length - 1 para el final y no cuenta atrás con -1.",
    negativos: "NO (busca propiedad)",
    fueraRango: "undefined",
    muta: "NO",
    uso: "Índices >= 0 / length - 1",
  },
  pop: {
    emoji: "📤",
    title: "pop()",
    desc: "extrae y ELIMINA el último elemento",
    code: `const arr = [10, 20, 30];\nconst ultimo = arr.pop();\n// ultimo = 30 · arr ahora es [10, 20]`,
    role: "Extracción mutadora: a diferencia de at(-1), pop() sí modifica el arreglo eliminando el último elemento.",
    negativos: "Solo último elemento",
    fueraRango: "undefined (si vacío)",
    muta: "SÍ (quita último)",
    uso: "Consumir último ítem",
  },
  slice: {
    emoji: "✂️",
    title: "slice()",
    desc: "subarreglo (devuelve Array, no elemento)",
    code: `const arr = [10, 20, 30, 40];\narr.slice(-1); // [40] (arreglo de 1 elemento)\narr.at(-1);    // 40   (elemento directo)`,
    role: "Subarreglo vs. elemento: slice(-1) acepta índices negativos y devuelve un nuevo Array ([40]); at(-1) devuelve el elemento en sí (40).",
    negativos: "SÍ",
    fueraRango: "[] (en slice)",
    muta: "NO",
    uso: "Obtener porción en Array",
  },
  findLast: {
    emoji: "🔎",
    title: "findLast()",
    desc: "busca por condición desde el final",
    code: `const arr = [10, 25, 30, 5];\narr.findLast((n) => n > 15); // 30\narr.at(-1);                  // 5`,
    role: "Búsqueda condicional inversa: at() accede por posición/índice; findLast() recorre desde el final buscando el último elemento que cumpla un predicado.",
    negativos: "Recorre length-1 → 0",
    fueraRango: "undefined",
    muta: "NO",
    uso: "Último match por condición",
  },
};

function AtConceptMap() {
  const [selected, setSelected] = useState("at");

  const base = [
    { id: "at", position: { x: 330, y: 185 } },
    { id: "brackets", position: { x: 30, y: 20 } },
    { id: "pop", position: { x: 620, y: 20 } },
    { id: "slice", position: { x: 30, y: 350 } },
    { id: "findLast", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "atpConcept",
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
      id: "e-at-brackets",
      source: "at",
      sourceHandle: "l",
      target: "brackets",
      targetHandle: "b",
      label: "índice neg. vs. arr[i]",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-at-pop",
      source: "at",
      sourceHandle: "r",
      target: "pop",
      targetHandle: "b",
      label: "lee sin mutar vs. quita último",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-at-slice",
      source: "at",
      sourceHandle: "l",
      target: "slice",
      targetHandle: "t",
      label: "elemento vs. subarreglo []",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-at-findlast",
      source: "at",
      sourceHandle: "r",
      target: "findLast",
      targetHandle: "t",
      label: "por índice vs. por predicado",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="atp-concept">
      <div className="atp-concept-flow">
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

      <div className="atp-detail">
        <div className="atp-detail-header">
          <span className="atp-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="atp-detail-title">{info.title}</h3>
            <p className="atp-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="atp-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="atp-meta-grid">
          {[
            ["Índices neg.", info.negativos],
            ["Fuera rango", info.fueraRango],
            ["Muta", info.muta],
            ["Uso", info.uso],
          ].map(([k, v]) => (
            <div key={k} className="atp-meta-item">
              <span className="atp-meta-label">{k}</span>
              <span className="atp-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="atp-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-at") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-at", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.at() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayAtPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🎯</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">at()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.at()</code> es un método de acceso <strong>no mutador</strong> que recibe un índice
          entero y devuelve el elemento ubicado en esa posición, permitiendo tanto{" "}
          <strong>índices positivos</strong> (desde el inicio) como <strong>índices negativos</strong> (contando hacia
          atrás desde el final del arreglo). Si el índice está fuera de rango, devuelve <code>undefined</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Incorporado en ES2022 (ECMAScript 2022), ofrece una forma limpia y directa de leer elementos por índice
          sin tener que escribir expresiones verbosas como <code>arr[arr.length - 1]</code> ni caer en el
          comportamiento de <code>arr[-1]</code> (que busca la propiedad de objeto <code>&quot;-1&quot;</code> y no el
          último elemento).
        </p>
        <CodeBlock
          code={`const pasos = ["inicio", "validación", "proceso", "fin"];\n\npasps = pasos;\npasos.at(0);  // "inicio" (índice 0)\npasos.at(-1); // "fin"    (último elemento)\npasos.at(-2); // "proceso" (penúltimo)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Leer el último, penúltimo o enésimo elemento desde el final con <code>-1</code>, <code>-2</code>, etc., sin calcular <code>length - k</code>.</li>
          <li>Evitar repetir <code>arr[arr.length - 1]</code> en código donde el arreglo puede tener nombres o expresiones largas.</li>
          <li>Acceder de forma segura a índices que pueden quedar fuera de límites obteniendo <code>undefined</code> en vez de errores.</li>
          <li>Mantener la lectura estrictamente inmutable sin alterar ni extraer elementos del arreglo.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.at(index)</code>, JavaScript convierte <code>index</code> a entero truncando hacia
          cero. Si <code>index &gt;= 0</code>, evalúa directamente esa posición; si <code>index &lt; 0</code>, calcula{" "}
          <code>array.length + index</code> para contar desde el final. Si el índice resuelto es menor que{" "}
          <code>0</code> o mayor o igual que <code>array.length</code>, devuelve <code>undefined</code>; en caso
          contrario, retorna el elemento correspondiente sin mutar el arreglo.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="atp-param-list">
              <li>
                <code>index</code> <strong>(opcional, por defecto 0)</strong>: índice entero del elemento a devolver
                (se convierte con truncamiento hacia cero):
                <ul>
                  <li>Si es <strong>positivo o 0</strong>: accede a la posición <code>0</code> a <code>length - 1</code>.</li>
                  <li>Si es <strong>negativo</strong>: cuenta hacia atrás desde el final (<code>-1</code> es el último elemento, <code>-2</code> el penúltimo, equivalente a <code>length + index</code>).</li>
                </ul>
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Element | undefined</code></p>
            <p className="param-note">
              El elemento del arreglo que coincide con el índice resuelto, o <code>undefined</code> si el índice está
              fuera de los límites del arreglo.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="atp-subblock">
          <h3 className="atp-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Ingresá cualquier índice positivo, negativo o fuera de rango (o usá los botones rápidos). Cada celda
            muestra su índice positivo <code>[0..4]</code> y negativo <code>(-5..-1)</code>, destacando el elemento
            seleccionado y mostrando su valor o <code>undefined</code>.
          </p>
          <AtSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de resolución de índice */}
        <div className="atp-subblock">
          <h3 className="atp-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de resolución de índice</h3>
          <p className="muted">
            Observá cómo <code>at()</code> normaliza el índice, comprueba el rango y entrega la{" "}
            <strong>doble salida</strong>: arreglo original intacto frente al valor o <code>undefined</code>.
          </p>
          <AtExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Índices positivos desde el inicio</h4>
            <CodeBlock code={`const items = ["A", "B", "C", "D"];\nitems.at(0); // "A"\nitems.at(2); // "C"`} />
          </div>
          <div className="example-item">
            <h4>2. Índices negativos desde el final</h4>
            <CodeBlock code={`const items = ["A", "B", "C", "D"];\nitems.at(-1); // "D" (último)\nitems.at(-2); // "C" (penúltimo)`} />
          </div>
          <div className="example-item">
            <h4>3. Índice fuera de rango → undefined</h4>
            <CodeBlock code={`const items = ["A", "B", "C"];\nitems.at(5);  // undefined\nitems.at(-4); // undefined`} />
          </div>
          <div className="example-item">
            <h4>4. Comparación con arr[arr.length - 1]</h4>
            <CodeBlock code={`const historial = ["v1", "v2", "v3"];\nhistorial.at(-1);                  // "v3"\nhistorial[historial.length - 1]; // "v3"`} />
          </div>
          <div className="example-item">
            <h4>5. Arreglo vacío → undefined</h4>
            <CodeBlock code={`const vacio = [];\nvacio.at(0);  // undefined\nvacio.at(-1); // undefined`} />
          </div>
          <div className="example-item">
            <h4>6. Sin mutar el arreglo original</h4>
            <CodeBlock code={`const nums = [10, 20, 30];\nconst ultimo = nums.at(-1);\n// ultimo → 30 · nums sigue siendo [10, 20, 30]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que arr[-1] funciona igual que arr.at(-1)</strong>
              En corchetes <code>arr[-1]</code> busca la clave de propiedad <code>&quot;-1&quot;</code> (suele dar{" "}
              <code>undefined</code>); <code>arr.at(-1)</code> calcula <code>length - 1</code> y devuelve el último
              elemento.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un error cuando el índice está fuera de rango</strong>
              Si el índice es menor que <code>-length</code> o mayor o igual que <code>length</code>,{" "}
              <code>at()</code> no lanza excepción: devuelve <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que at(-1) elimina o muta el último elemento</strong>
              <code>at(-1)</code> solo lee el elemento; para quitar el último elemento mutando el arreglo se usa{" "}
              <code>pop()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir at(-1) con slice(-1)</strong>
              <code>at(-1)</code> devuelve el <strong>elemento</strong> en sí; <code>slice(-1)</code> devuelve un{" "}
              <strong>nuevo arreglo</strong> de un elemento.
            </div>
          </div>
        </div>

        <AtChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Último comando, token o paso ejecutado:</strong> obtener el elemento más
            reciente de una secuencia con <code>arr.at(-1)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Comparar último contra penúltimo estado:</strong> contrastar{" "}
            <code>arr.at(-1)</code> y <code>arr.at(-2)</code> de forma legible.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Lectura segura en listas dinámicas:</strong> inspeccionar posiciones
            calculadas sin mutar el arreglo ni escribir <code>arr.length - ...</code> repetidas veces.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Acceso unificado por índice:</strong> pasar un índice que puede ser
            positivo o negativo desde otra función sin ramificar con <code>if</code>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>at()</code> con el acceso por corchetes <code>arr[i]</code>, <code>pop()</code> (extracción
          mutadora), <code>slice()</code> (subarreglo) y <code>findLast()</code> (búsqueda por condición desde el
          final). <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <AtConceptMap />

        <div className="map-notes">
          <p>
            <strong>Acceso por corchetes (arr[i]):</strong> lee por índice positivo directamente, pero no cuenta
            hacia atrás con índices negativos como <code>-1</code>.
          </p>
          <p>
            <strong>Extracción mutadora (pop()):</strong> <code>at(-1)</code> solo consulta el último elemento sin
            alterar el arreglo; <code>pop()</code> lo elimina y muta el arreglo.
          </p>
          <p>
            <strong>Subarreglo (slice()):</strong> <code>slice(-1)</code> devuelve un arreglo con el último
            elemento (<code>[item]</code>); <code>at(-1)</code> devuelve directamente el elemento (<code>item</code>).
          </p>
          <p>
            <strong>Búsqueda inversa por condición (findLast()):</strong> <code>at()</code> ubica por índice;{" "}
            <code>findLast()</code> recorre desde el final evaluando una función predicado.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Crosshair size={20} className="analogy-icon" />
          <p>
            <code>at()</code> es como <strong>señalar una casilla en una fila numerada desde ambos extremos</strong>: si
            decís <code>0</code> o <code>2</code> contás desde la izquierda, y si decís <code>-1</code> o{" "}
            <code>-2</code> contás desde la derecha empezando en la última casilla, sin mover ni sacar nada de la
            fila.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/at"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.at()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2022 (ES13) — Array.prototype.at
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
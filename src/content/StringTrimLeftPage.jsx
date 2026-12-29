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
import "./StringTrimLeftPage.css";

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

const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function TrimLeftFlowNode({ data }) {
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

function TrimLeftConceptNode({ data }) {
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

const nodeTypes = { trimLeftFlow: TrimLeftFlowNode, trimLeftConcept: TrimLeftConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function formatToken(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "\\t";
  if (ch === "\n") return "\\n";
  return ch;
}

function computeTrimLeft(rawStr) {
  const base = String(rawStr);
  const trimmed = base.trimLeft();
  const removedCount = base.length - trimmed.length;
  const startKeptIdx = removedCount;

  const cells = base.split("").map((ch, idx) => {
    const isRemoved = idx < startKeptIdx;
    return {
      idx,
      ch,
      display: formatToken(ch),
      isRemoved,
      badge: idx === 0 && isRemoved ? "quita" : idx === startKeptIdx ? "inicio" : undefined,
    };
  });

  return {
    base,
    trimmed,
    removedCount,
    cells,
    reason:
      removedCount > 0
        ? `Se eliminaron ${removedCount} carácter(es) de espacio en blanco al inicio (izquierda); los espacios internos y finales se conservan.`
        : "No había espacios en blanco al inicio: se devuelve un nuevo string con el mismo contenido.",
  };
}

function StringTrimLeftSimulator() {
  const [inputVal, setInputVal] = useState("   Hola mundo  ");
  const evalState = computeTrimLeft(inputVal);

  const applyPreset = (val) => setInputVal(val);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${inputVal === "   Hola mundo  " ? "active" : ""}`}
            onClick={() => applyPreset("   Hola mundo  ")}
          >
            Espacios inicio y final
          </button>
          <button
            className={`fe-pill-btn ${inputVal === "\t\n  SQL Server  " ? "active" : ""}`}
            onClick={() => applyPreset("\t\n  SQL Server  ")}
          >
            Tabs + salto + espacios
          </button>
          <button
            className={`fe-pill-btn ${inputVal === "SinEspaciosAlInicio  " ? "active" : ""}`}
            onClick={() => applyPreset("SinEspaciosAlInicio  ")}
          >
            Solo espacios al final
          </button>
          <button
            className={`fe-pill-btn ${inputVal === "     " ? "active" : ""}`}
            onClick={() => applyPreset("     ")}
          >
            Solo espacios
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original (longitud {evalState.base.length}) · Quitados a la izquierda: <code>{evalState.removedCount}</code>
          </div>

          <div className="tl-chars-row">
            {evalState.cells.length > 0 ? (
              evalState.cells.map((c) => (
                <div
                  key={c.idx}
                  className={`tl-char-cell ${c.isRemoved ? "removed" : "kept"}`}
                >
                  {c.badge && <span className="fe-step-badge">{c.badge}</span>}
                  <span className="tl-char-idx">{c.idx}</span>
                  <span className="tl-char-val">{c.display}</span>
                </div>
              ))
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="tl-controls-bar">
            <label className="muted" htmlFor="tl-input"><code>str</code>:</label>
            <input
              id="tl-input"
              type="text"
              className="tl-text-input"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.removedCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por trimLeft()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.trimmed.length > 22 ? 16 : undefined }}>
            "{evalState.trimmed}"
          </div>
          <div className="pop-return-type">
            Alias de <code>trimStart()</code>; no muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("   Hola mundo  ")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">quitados izq.</span>
          <motion.span key={String(evalState.removedCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.removedCount}
          </motion.span>
          <span className="state-desc">Espacios eliminados al inicio.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud nueva</span>
          <span className="state-value">{evalState.trimmed.length}</span>
          <span className="state-desc">Longitud del string retornado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.removedCount > 0 ? "tl-trimmed" : "tl-clean"}`}>
            {evalState.removedCount > 0 ? "🟢 RECORTADO IZQ." : "🔵 SIN RECORTE IZQ."}
          </span>
          <span className="state-desc">{evalState.removedCount > 0 ? "Eliminó inicio." : "Sin espacios iniciales."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · iniciar desde el extremo izquierdo", line: "// Recorre desde el índice 0 hacia adelante" },
  { tag: "paso 2 · omitir espacios en blanco iniciales", line: "// Salta espacios, tabulaciones y saltos de línea al comienzo" },
  { tag: "paso 3 · detenerse al primer no-espacio", line: "// Conserva todo desde el primer carácter no blanco hasta el final" },
  { tag: "paso 4 · retornar nuevo string", line: "return nuevoString; // equivale a trimStart(); original intacto" },
];

function StringTrimLeftExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["tl1", "tl2", "tl3", "tl4"];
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
      id: "tl1", type: "trimLeftFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · INICIO IZQUIERDO", title: "Comenzar en índice 0", desc: "Analiza desde el comienzo del string", color: "#38bdf8", state: stateOf("tl1") },
    },
    {
      id: "tl2", type: "trimLeftFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ESPACIOS INICIALES", title: "Descartar whitespace izq.", desc: "Espacios, tabs y saltos al inicio", color: "#fbbf24", state: stateOf("tl2") },
    },
    {
      id: "tl3", type: "trimLeftFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CORTE DE INICIO", title: "Conservar resto de cadena", desc: "Mantiene espacios internos y finales", color: "#4ade80", state: stateOf("tl3") },
    },
    {
      id: "tl4", type: "trimLeftFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return trimmedLeftStr", desc: "Nuevo string (alias de trimStart)", color: "#c084fc", state: stateOf("tl4") },
    },
  ];

  const edges = [
    ["tl1", "tl2", "recorrido izq."],
    ["tl2", "tl3", "primer carácter útil"],
    ["tl3", "tl4", "subcadena restante"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.trimLeft()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera trimLeft()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · trimLeft() quita espacios iniciales sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringTrimLeftMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "   dato  ";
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
          <Play size={14} /> {phase === "running" ? "Recortando…" : 'Ejecutar "   dato  ".trimLeft()'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 STRING INMUTABLE</span>
            <span className="mut-side-title">cadena original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">trimLeft()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"dato  "' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "   dato  ".trimLeft() para ver el resultado.'}
        {phase === "running" && "⚙️ Quitando espacios en blanco del inicio..."}
        {phase === "done" && '✅ El string original sigue siendo "   dato  " y trimLeft() devolvió "dato  " (conservando los espacios finales).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("   hola mundo   ".trimLeft());',
    question: "¿Qué devuelve `\"   hola mundo   \".trimLeft()`?",
    hint: "Elimina solo los espacios en blanco del principio (izquierda), dejando los del final.",
    options: [
      { text: '"hola mundo   "', correct: true, feedback: "✅ Quita los espacios iniciales y conserva los finales → \"hola mundo   \"." },
      { text: '"hola mundo"', correct: false, feedback: "❌ Eso lo haría trim(); trimLeft() solo quita los del inicio." },
      { text: '"   hola mundo"', correct: false, feedback: "❌ Quita los de la izquierda, no los de la derecha." },
      { text: '"holamundo"', correct: false, feedback: "❌ No elimina espacios internos." },
    ],
    explanation: "`trimLeft()` remueve únicamente los espacios en blanco iniciales.",
  },
  {
    code: 'console.log("  abc  ".trimLeft() === "  abc  ".trimStart());',
    question: "¿Qué devuelve `\"  abc  \".trimLeft() === \"  abc  \".trimStart()`?",
    hint: "trimLeft es un alias de trimStart en JavaScript.",
    options: [
      { text: "true", correct: true, feedback: "✅ trimLeft y trimStart son alias con el mismo comportamiento." },
      { text: "false", correct: false, feedback: "❌ Producen exactamente el mismo resultado." },
      { text: "undefined", correct: false, feedback: "❌ La comparación === devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos son válidos en String.prototype." },
    ],
    explanation: "`trimLeft()` es un alias de `trimStart()`.",
  },
  {
    code: 'console.log("  dos  espacios  ".trimLeft());',
    question: "⚠️ Caso trampa: hay espacios dobles entre `\"dos\"` y `\"espacios\"`. ¿Qué devuelve `trimLeft()`?",
    hint: "trimLeft() solo actúa sobre espacios al inicio de la cadena.",
    options: [
      { text: '"dos  espacios  "', correct: true, feedback: "✅ Solo elimina los espacios iniciales; los internos y finales se mantienen." },
      { text: '"dos espacios  "', correct: false, feedback: "❌ No colapsa ni elimina espacios internos." },
      { text: '"dos  espacios"', correct: false, feedback: "❌ Conserva los espacios finales también." },
      { text: '"dos espacios"', correct: false, feedback: "❌ Solo quita espacios al comienzo." },
    ],
    explanation: "Los espacios internos nunca son eliminados por `trimLeft()`.",
  },
  {
    code: 'let txt = "  dato";\ntxt.trimLeft();\nconsole.log(txt);',
    question: "⚠️ Caso trampa: se llama `txt.trimLeft()` sin reasignar `txt`. ¿Qué imprime `console.log(txt)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"  dato"', correct: true, feedback: "✅ txt no se muta; sigue conservando \"  dato\"." },
      { text: '"dato"', correct: false, feedback: "❌ Falta asignar o usar el retorno de trimLeft()." },
      { text: "undefined", correct: false, feedback: "❌ txt conserva su valor." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`trimLeft()` retorna un nuevo string y no modifica la variable original.",
  },
  {
    code: 'console.log("\\t\\n  inicio".trimLeft());',
    question: "¿Qué devuelve `\"\\t\\n  inicio\".trimLeft()`?",
    hint: "Tabulaciones (\\t), saltos de línea (\\n) y espacios cuentan como espacios en blanco.",
    options: [
      { text: '"inicio"', correct: true, feedback: "✅ Elimina \\t, \\n y espacios iniciales → \"inicio\"." },
      { text: '"\\n  inicio"', correct: false, feedback: "❌ También elimina el salto de línea \\n al comienzo." },
      { text: '"  inicio"', correct: false, feedback: "❌ También elimina los espacios tras \\t y \\n." },
      { text: '""', correct: false, feedback: "❌ \"inicio\" permanece intacto." },
    ],
    explanation: "`trimLeft()` quita todos los caracteres de espacio en blanco consecutivos desde el inicio.",
  },
  {
    code: 'console.log("sinEspacios".trimLeft());',
    question: "¿Qué devuelve `\"sinEspacios\".trimLeft()`?",
    hint: "Si no hay espacios iniciales, devuelve una cadena con el mismo contenido.",
    options: [
      { text: '"sinEspacios"', correct: true, feedback: "✅ No hay espacios al inicio; devuelve \"sinEspacios\"." },
      { text: '""', correct: false, feedback: "❌ No borra caracteres no blancos." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string." },
      { text: "null", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Sin espacios en blanco iniciales, el resultado conserva el mismo texto.",
  },
  {
    code: 'console.log("   ".trimLeft());',
    question: "¿Qué devuelve `\"   \".trimLeft()` sobre una cadena compuesta solo por espacios?",
    hint: "Todos los caracteres son espacios iniciales, por lo que todos se eliminan.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Al quitar todos los espacios iniciales queda \"\"." },
      { text: '" "', correct: false, feedback: "❌ Elimina todos los espacios de la cadena." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string vacío \"\", no undefined." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Si todo el string son espacios en blanco, `trimLeft()` retorna `\"\"`.",
  },
  {
    code: 'console.log("  fin   ".trimLeft());',
    question: "¿Qué devuelve `\"  fin   \".trimLeft()`?",
    hint: "Quita los 2 espacios iniciales y deja los 3 espacios finales.",
    options: [
      { text: '"fin   "', correct: true, feedback: "✅ Elimina los espacios iniciales y deja los finales → \"fin   \"." },
      { text: '"fin"', correct: false, feedback: "❌ Los espacios finales no se eliminan con trimLeft()." },
      { text: '"  fin"', correct: false, feedback: "❌ Quita los iniciales, no los finales." },
      { text: '" fin "', correct: false, feedback: "❌ Mantiene los 3 espacios finales." },
    ],
    explanation: "Solo quita espacios del extremo izquierdo.",
  },
  {
    code: 'console.log(typeof "  x".trimLeft());',
    question: "¿Qué tipo devuelve `typeof \"  x\".trimLeft()`?",
    hint: "Siempre retorna un valor primitivo de tipo string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado siempre es de tipo \"string\"." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
      { text: '"boolean"', correct: false, feedback: "❌ No retorna booleano." },
    ],
    explanation: "`trimLeft()` siempre retorna un `string`.",
  },
  {
    code: 'console.log("  A  B  ".trimLeft().length);',
    question: "¿Cuál es la longitud de `\"  A  B  \".trimLeft()`?",
    hint: "Original tiene 8 caracteres y se quitan 2 espacios iniciales: \"A  B  \" tiene longitud 6.",
    options: [
      { text: "6", correct: true, feedback: "✅ \"A  B  \" tiene 6 caracteres (1 + 2 + 1 + 2)." },
      { text: "8", correct: false, feedback: "❌ 8 es la longitud original antes de quitar los 2 espacios iniciales." },
      { text: "4", correct: false, feedback: "❌ Cuenta también los espacios internos y finales." },
      { text: "2", correct: false, feedback: "❌ \"A  B  \" tiene 6 caracteres." },
    ],
    explanation: "Al quitar 2 espacios iniciales de una cadena de 8 caracteres, quedan 6.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.trimLeft(): recorte inicial, alias de trimStart(), inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que trimLeft() elimina espacios iniciales (alias de trimStart()) y deja intacto el string original." };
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

function StringTrimLeftChallenge() {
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
  trimLeft: {
    emoji: "⬅️",
    title: "trimLeft()",
    desc: "quita espacios iniciales (alias de trimStart)",
    color: "#fbbf24",
    code: 'console.log("   hola  ".trimLeft()); // "hola  "',
    role: "Centro de esta página: elimina los espacios en blanco al principio de la cadena y retorna un nuevo string. Es un alias de trimStart().",
    extremo: "RECORTE INICIAL",
    accion: "QUITA ESPACIOS IZQ.",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  trimStart: {
    emoji: "⏮️",
    title: "trimStart()",
    desc: "nombre estándar moderno para quitar inicio",
    color: "#4ade80",
    code: 'console.log("   hola  ".trimStart()); // "hola  "',
    role: "Equivalente estándar: trimStart() realiza exactamente la misma operación que trimLeft(), pero es el nombre preferido en código moderno.",
    extremo: "ESTÁNDAR INICIAL",
    accion: "QUITA ESPACIOS INICIO",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#38bdf8",
    code: 'console.log("   hola  ".trim()); // "hola"',
    role: "Recorte bilateral: trim() elimina espacios en blanco tanto al inicio como al final, mientras trimLeft() solo recorta al principio.",
    extremo: "RECORTE COMPLETO",
    accion: "QUITA AMBOS EXTREMOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trimEnd: {
    emoji: "⏭️",
    title: "trimEnd()",
    desc: "quita espacios al final (derecha)",
    color: "#c084fc",
    code: 'console.log("   hola  ".trimEnd()); // "   hola"',
    role: "Extremo opuesto: trimEnd() quita los espacios en blanco al final de la cadena, mientras trimLeft() los quita al comienzo.",
    extremo: "RECORTE FINAL",
    accion: "QUITA ESPACIOS DER.",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringTrimLeftConceptMap() {
  const [selected, setSelected] = useState("trimLeft");

  const positions = {
    trimLeft: { x: 330, y: 170 },
    trimStart: { x: 40, y: 20 },
    trim: { x: 620, y: 20 },
    trimEnd: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "trimLeftConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ts", target: "trimStart", sh: "l", th: "b", label: "alias del mismo comportamiento", color: "#4ade80", animated: true },
    { id: "e-tr", target: "trim", sh: "r", th: "b", label: "solo inicio vs ambos extremos", color: "#38bdf8" },
    { id: "e-te", target: "trimEnd", sh: "b", th: "t", label: "inicio vs final del string", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "trimLeft",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "trimLeft" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-trimleft") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-trimleft", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.trimLeft() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringTrimLeftPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⬅️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.trimLeft()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.trimLeft()</code> es un método de cadenas de texto que elimina los caracteres de espacio en blanco al comienzo (izquierda) de la cadena y devuelve un nuevo <code>String</code>, sin modificar la cadena original. Funciona como un alias de <code>String.prototype.trimStart()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de recorte inicial inmutable: quita espacios, tabulaciones y saltos de línea que aparecen al principio del string y deja intacto el resto del texto. En código moderno se prefiere <code>trimStart()</code> por claridad y compatibilidad con la especificación.
        </p>
        <CodeBlock code={'const entrada = "   Hola";\nconsole.log(entrada.trimLeft()); // "Hola"\nconsole.log(entrada); // "   Hola"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Limpiar sangrías o espacios iniciales accidentales en líneas o entradas de texto.</li>
          <li>Preparar cadenas donde los espacios al final o en el interior deben conservarse.</li>
          <li>Mantener compatibilidad al leer o refactorizar código heredado que use <code>trimLeft()</code> hacia <code>trimStart()</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>trimLeft()</code> no recibe argumentos. Recorre desde el inicio de la cadena descartando caracteres de espacio en blanco (espacios, tabulaciones, saltos de línea, etc.) hasta encontrar el primer carácter no blanco, y devuelve un nuevo string desde ese punto sin mutar el original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno.</p>
            <p className="param-note">
              No acepta argumentos; siempre recorta espacios en blanco al comienzo de la cadena.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena sin los espacios iniciales; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas con espacios al inicio, al final o con tabulaciones y saltos de línea para ver qué se recorta.
        </p>
        <StringTrimLeftSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringTrimLeftExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringTrimLeftMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Quitar espacios iniciales conservando los finales</h4>
            <CodeBlock code={'console.log("   texto   ".trimLeft()); // "texto   "'} />
          </div>
          <div className="example-item">
            <h4>2. Equivalencia directa con trimStart()</h4>
            <CodeBlock code={'const s = "  abc";\nconsole.log(s.trimLeft() === s.trimStart()); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que elimine espacios finales o internos</h4>
            <CodeBlock code={'// "  a  b  ".trimLeft() → "a  b  " (solo quita los espacios de la izquierda)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que quita espacios en ambos extremos</strong>
              <code>trimLeft()</code> solo elimina espacios al inicio; para ambos extremos se usa <code>trim()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar reasignar el resultado</strong>
              Como los strings son inmutables, debés guardar o usar el nuevo string devuelto.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No reconocer que es un alias de trimStart()</strong>
              En bases de código modernas se recomienda <code>trimStart()</code> en lugar de <code>trimLeft()</code>.
            </div>
          </div>
        </div>

        <StringTrimLeftChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Limpieza de sangrías iniciales:</strong> quitar indentación accidental al principio de líneas de texto.</li>
          <li><Briefcase size={14} /> <strong>Preprocesamiento de entradas:</strong> normalizar el borde izquierdo de campos de texto antes de validar.</li>
          <li><Briefcase size={14} /> <strong>Modernización de código:</strong> identificar <code>trimLeft()</code> y unificarlo con <code>trimStart()</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringTrimLeftConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>trimLeft()</code> es como <strong>recortar el margen blanco izquierdo de una hoja copiada</strong>, dejando intacto el contenido y el margen derecho.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimLeft" target="_blank" rel="noreferrer">
              String.prototype.trimLeft()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimStart" target="_blank" rel="noreferrer">
              String.prototype.trimStart()
            </a>
          </li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
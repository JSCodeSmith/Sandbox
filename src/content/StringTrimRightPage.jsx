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
import "./StringTrimRightPage.css";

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
function TrimRightFlowNode({ data }) {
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

function TrimRightConceptNode({ data }) {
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

const nodeTypes = { trimRightFlow: TrimRightFlowNode, trimRightConcept: TrimRightConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function formatToken(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "\\t";
  if (ch === "\n") return "\\n";
  return ch;
}

function computeTrimRight(rawStr) {
  const base = String(rawStr);
  const trimmed = base.trimRight();
  const removedCount = base.length - trimmed.length;
  const firstRemovedIdx = trimmed.length;

  const cells = base.split("").map((ch, idx) => {
    const isRemoved = idx >= firstRemovedIdx;
    return {
      idx,
      ch,
      display: formatToken(ch),
      isRemoved,
      badge: idx === firstRemovedIdx && isRemoved ? "quita" : undefined,
    };
  });

  return {
    base,
    trimmed,
    removedCount,
    cells,
    reason:
      removedCount > 0
        ? `Se eliminaron ${removedCount} carácter(es) de espacio en blanco al final (derecha); los espacios iniciales e internos se conservan.`
        : "No había espacios en blanco al final: se devuelve un nuevo string con el mismo contenido.",
  };
}

function StringTrimRightSimulator() {
  const [inputVal, setInputVal] = useState("  Hola mundo   ");
  const evalState = computeTrimRight(inputVal);

  const applyPreset = (val) => setInputVal(val);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${inputVal === "  Hola mundo   " ? "active" : ""}`}
            onClick={() => applyPreset("  Hola mundo   ")}
          >
            Espacios inicio y final
          </button>
          <button
            className={`fe-pill-btn ${inputVal === "  T-SQL  \t\n" ? "active" : ""}`}
            onClick={() => applyPreset("  T-SQL  \t\n")}
          >
            Espacios + tab + salto final
          </button>
          <button
            className={`fe-pill-btn ${inputVal === "  SinEspaciosAlFinal" ? "active" : ""}`}
            onClick={() => applyPreset("  SinEspaciosAlFinal")}
          >
            Solo espacios al inicio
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
            String original (longitud {evalState.base.length}) · Quitados a la derecha: <code>{evalState.removedCount}</code>
          </div>

          <div className="tr-chars-row">
            {evalState.cells.length > 0 ? (
              evalState.cells.map((c) => (
                <div
                  key={c.idx}
                  className={`tr-char-cell ${c.isRemoved ? "removed" : "kept"}`}
                >
                  {c.badge && <span className="fe-step-badge">{c.badge}</span>}
                  <span className="tr-char-idx">{c.idx}</span>
                  <span className="tr-char-val">{c.display}</span>
                </div>
              ))
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="tr-controls-bar">
            <label className="muted" htmlFor="tr-input"><code>str</code>:</label>
            <input
              id="tr-input"
              type="text"
              className="tr-text-input"
              value={inputVal}
              onChange={(e) => setInputVal(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.removedCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por trimRight()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.trimmed.length > 22 ? 16 : undefined }}>
            "{evalState.trimmed}"
          </div>
          <div className="pop-return-type">
            Alias de <code>trimEnd()</code>; no muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("  Hola mundo   ")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">quitados der.</span>
          <motion.span key={String(evalState.removedCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.removedCount}
          </motion.span>
          <span className="state-desc">Espacios eliminados al final.</span>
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
          <span className={`state-value state-badge ${evalState.removedCount > 0 ? "tr-trimmed" : "tr-clean"}`}>
            {evalState.removedCount > 0 ? "🟢 RECORTADO DER." : "🔵 SIN RECORTE DER."}
          </span>
          <span className="state-desc">{evalState.removedCount > 0 ? "Eliminó final." : "Sin espacios finales."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · partir desde el extremo derecho", line: "// Analiza desde el final de la cadena hacia atrás" },
  { tag: "paso 2 · omitir espacios en blanco finales", line: "// Descarta espacios, tabulaciones y saltos de línea al final" },
  { tag: "paso 3 · detenerse al último no-espacio", line: "// Conserva todo desde el inicio hasta el último carácter no blanco" },
  { tag: "paso 4 · retornar nuevo string", line: "return nuevoString; // equivale a trimEnd(); original intacto" },
];

function StringTrimRightExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["tr1", "tr2", "tr3", "tr4"];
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
      id: "tr1", type: "trimRightFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · EXTREMO DERECHO", title: "Comenzar al final", desc: "Inspecciona desde el cierre de la cadena", color: "#38bdf8", state: stateOf("tr1") },
    },
    {
      id: "tr2", type: "trimRightFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ESPACIOS FINALES", title: "Descartar whitespace der.", desc: "Espacios, tabs y saltos al final", color: "#fbbf24", state: stateOf("tr2") },
    },
    {
      id: "tr3", type: "trimRightFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CORTE DE FINAL", title: "Conservar inicio y centro", desc: "Mantiene espacios iniciales e internos", color: "#4ade80", state: stateOf("tr3") },
    },
    {
      id: "tr4", type: "trimRightFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return trimmedRightStr", desc: "Nuevo string (alias de trimEnd)", color: "#c084fc", state: stateOf("tr4") },
    },
  ];

  const edges = [
    ["tr1", "tr2", "recorrido der."],
    ["tr2", "tr3", "último carácter útil"],
    ["tr3", "tr4", "subcadena resultante"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.trimRight()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera trimRight()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · trimRight() quita espacios finales sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringTrimRightMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "  dato   ";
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
          <Play size={14} /> {phase === "running" ? "Recortando…" : 'Ejecutar "  dato   ".trimRight()'}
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
          <span className="mut-arrow-label">trimRight()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"  dato"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "  dato   ".trimRight() para ver el resultado.'}
        {phase === "running" && "⚙️ Quitando espacios en blanco del final..."}
        {phase === "done" && '✅ El string original sigue siendo "  dato   " y trimRight() devolvió "  dato" (conservando los espacios iniciales).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("   hola mundo   ".trimRight());',
    question: "¿Qué devuelve `\"   hola mundo   \".trimRight()`?",
    hint: "Elimina solo los espacios en blanco del final (derecha), conservando los del inicio.",
    options: [
      { text: '"   hola mundo"', correct: true, feedback: "✅ Quita los espacios finales y conserva los iniciales → \"   hola mundo\"." },
      { text: '"hola mundo"', correct: false, feedback: "❌ Eso lo haría trim(); trimRight() solo quita los del final." },
      { text: '"hola mundo   "', correct: false, feedback: "❌ Quita los de la derecha, no los de la izquierda." },
      { text: '"holamundo"', correct: false, feedback: "❌ No elimina espacios internos." },
    ],
    explanation: "`trimRight()` remueve únicamente los espacios en blanco finales.",
  },
  {
    code: 'console.log("  abc  ".trimRight() === "  abc  ".trimEnd());',
    question: "¿Qué devuelve `\"  abc  \".trimRight() === \"  abc  \".trimEnd()`?",
    hint: "trimRight es un alias de trimEnd en JavaScript.",
    options: [
      { text: "true", correct: true, feedback: "✅ trimRight y trimEnd son alias con el mismo comportamiento." },
      { text: "false", correct: false, feedback: "❌ Producen exactamente el mismo resultado." },
      { text: "undefined", correct: false, feedback: "❌ La comparación === devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos son válidos en String.prototype." },
    ],
    explanation: "`trimRight()` es un alias de `trimEnd()`.",
  },
  {
    code: 'console.log("  uno  dos  ".trimRight());',
    question: "⚠️ Caso trampa: hay espacios dobles entre `\"uno\"` y `\"dos\"`. ¿Qué devuelve `trimRight()`?",
    hint: "trimRight() solo actúa sobre espacios al final de la cadena.",
    options: [
      { text: '"  uno  dos"', correct: true, feedback: "✅ Solo elimina los espacios finales; los iniciales e internos se mantienen." },
      { text: '"  uno dos"', correct: false, feedback: "❌ No colapsa ni elimina espacios internos." },
      { text: '"uno  dos"', correct: false, feedback: "❌ Conserva los espacios iniciales también." },
      { text: '"uno dos"', correct: false, feedback: "❌ Solo quita espacios al final." },
    ],
    explanation: "Los espacios iniciales e internos nunca son eliminados por `trimRight()`.",
  },
  {
    code: 'let txt = "dato   ";\ntxt.trimRight();\nconsole.log(txt);',
    question: "⚠️ Caso trampa: se llama `txt.trimRight()` sin reasignar `txt`. ¿Qué imprime `console.log(txt)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"dato   "', correct: true, feedback: "✅ txt no se muta; sigue conservando \"dato   \"." },
      { text: '"dato"', correct: false, feedback: "❌ Falta asignar o usar el retorno de trimRight()." },
      { text: "undefined", correct: false, feedback: "❌ txt conserva su valor." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`trimRight()` retorna un nuevo string y no modifica la variable original.",
  },
  {
    code: 'console.log("final  \\t\\n".trimRight());',
    question: "¿Qué devuelve `\"final  \\t\\n\".trimRight()`?",
    hint: "Espacios, tabulaciones (\\t) y saltos de línea (\\n) al final se consideran espacios en blanco.",
    options: [
      { text: '"final"', correct: true, feedback: "✅ Elimina espacios, \\t y \\n finales → \"final\"." },
      { text: '"final  \\t"', correct: false, feedback: "❌ También quita la tabulación y los espacios previos al final." },
      { text: '"final  "', correct: false, feedback: "❌ Quita todos los caracteres de espacio en blanco contiguos al final." },
      { text: '""', correct: false, feedback: "❌ \"final\" permanece intacto." },
    ],
    explanation: "`trimRight()` quita todos los espacios en blanco consecutivos desde el final.",
  },
  {
    code: 'console.log("sinEspacios".trimRight());',
    question: "¿Qué devuelve `\"sinEspacios\".trimRight()`?",
    hint: "Si no hay espacios finales, devuelve una cadena con el mismo contenido.",
    options: [
      { text: '"sinEspacios"', correct: true, feedback: "✅ No hay espacios al final; devuelve \"sinEspacios\"." },
      { text: '""', correct: false, feedback: "❌ No borra caracteres no blancos." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string." },
      { text: "null", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Sin espacios en blanco finales, el resultado conserva el mismo texto.",
  },
  {
    code: 'console.log("   ".trimRight());',
    question: "¿Qué devuelve `\"   \".trimRight()` sobre una cadena compuesta solo por espacios?",
    hint: "Todos los caracteres son espacios finales, por lo que todos se eliminan.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Al quitar todos los espacios finales queda \"\"." },
      { text: '" "', correct: false, feedback: "❌ Elimina todos los espacios de la cadena." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string vacío \"\", no undefined." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Si todo el string son espacios en blanco, `trimRight()` retorna `\"\"`.",
  },
  {
    code: 'console.log("   inicio  ".trimRight());',
    question: "¿Qué devuelve `\"   inicio  \".trimRight()`?",
    hint: "Quita los 2 espacios finales y deja los 3 espacios iniciales.",
    options: [
      { text: '"   inicio"', correct: true, feedback: "✅ Elimina los espacios finales y deja los iniciales → \"   inicio\"." },
      { text: '"inicio"', correct: false, feedback: "❌ Los espacios iniciales no se eliminan con trimRight()." },
      { text: '"inicio  "', correct: false, feedback: "❌ Quita los de la derecha, no los de la izquierda." },
      { text: '" inicio "', correct: false, feedback: "❌ Mantiene los 3 espacios iniciales." },
    ],
    explanation: "Solo quita espacios del extremo derecho.",
  },
  {
    code: 'console.log(typeof "x  ".trimRight());',
    question: "¿Qué tipo devuelve `typeof \"x  \".trimRight()`?",
    hint: "Siempre retorna un valor primitivo de tipo string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado siempre es de tipo \"string\"." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
      { text: '"boolean"', correct: false, feedback: "❌ No retorna booleano." },
    ],
    explanation: "`trimRight()` siempre retorna un `string`.",
  },
  {
    code: 'console.log("  A  B  ".trimRight().length);',
    question: "¿Cuál es la longitud de `\"  A  B  \".trimRight()`?",
    hint: "Original tiene 8 caracteres y se quitan 2 espacios finales: \"  A  B\" tiene longitud 6.",
    options: [
      { text: "6", correct: true, feedback: "✅ \"  A  B\" tiene 6 caracteres (2 + 1 + 2 + 1)." },
      { text: "8", correct: false, feedback: "❌ 8 es la longitud original antes de quitar los 2 espacios finales." },
      { text: "4", correct: false, feedback: "❌ Cuenta también los espacios iniciales e internos." },
      { text: "2", correct: false, feedback: "❌ \"  A  B\" tiene 6 caracteres." },
    ],
    explanation: "Al quitar 2 espacios finales de una cadena de 8 caracteres, quedan 6.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.trimRight(): recorte final, alias de trimEnd(), inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que trimRight() elimina espacios finales (alias de trimEnd()) y deja intacto el string original." };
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

function StringTrimRightChallenge() {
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
  trimRight: {
    emoji: "➡️",
    title: "trimRight()",
    desc: "quita espacios finales (alias de trimEnd)",
    color: "#38bdf8",
    code: 'console.log("  hola   ".trimRight()); // "  hola"',
    role: "Centro de esta página: elimina los espacios en blanco al final de la cadena y devuelve un nuevo string. Es un alias de trimEnd().",
    extremo: "RECORTE FINAL",
    accion: "QUITA ESPACIOS DER.",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  trimEnd: {
    emoji: "⏭️",
    title: "trimEnd()",
    desc: "nombre estándar moderno para quitar final",
    color: "#4ade80",
    code: 'console.log("  hola   ".trimEnd()); // "  hola"',
    role: "Equivalente estándar: trimEnd() ejecuta exactamente la misma operación que trimRight(), pero es el nombre preferido en código moderno.",
    extremo: "ESTÁNDAR FINAL",
    accion: "QUITA ESPACIOS FINAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#c084fc",
    code: 'console.log("  hola   ".trim()); // "hola"',
    role: "Recorte bilateral: trim() elimina espacios en blanco al inicio y al final, mientras trimRight() solo quita los del final.",
    extremo: "RECORTE COMPLETO",
    accion: "QUITA AMBOS EXTREMOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trimLeft: {
    emoji: "⬅️",
    title: "trimLeft()",
    desc: "quita espacios al inicio (alias de trimStart)",
    color: "#fbbf24",
    code: 'console.log("  hola   ".trimLeft()); // "hola   "',
    role: "Extremo opuesto: trimLeft() quita los espacios en blanco al principio de la cadena, mientras trimRight() los quita al final.",
    extremo: "RECORTE INICIAL",
    accion: "QUITA ESPACIOS IZQ.",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringTrimRightConceptMap() {
  const [selected, setSelected] = useState("trimRight");

  const positions = {
    trimRight: { x: 330, y: 170 },
    trimEnd: { x: 40, y: 20 },
    trim: { x: 620, y: 20 },
    trimLeft: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "trimRightConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-te", target: "trimEnd", sh: "l", th: "b", label: "alias del mismo comportamiento", color: "#4ade80", animated: true },
    { id: "e-tr", target: "trim", sh: "r", th: "b", label: "solo final vs ambos extremos", color: "#c084fc" },
    { id: "e-tl", target: "trimLeft", sh: "b", th: "t", label: "final vs inicio del string", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "trimRight",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "trimRight" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-trimright") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-trimright", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.trimRight() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringTrimRightPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">➡️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.trimRight()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.trimRight()</code> es un método de cadenas de texto que elimina los caracteres de espacio en blanco al final (derecha) de la cadena y devuelve un nuevo <code>String</code>, sin modificar la cadena original. Funciona como un alias de <code>String.prototype.trimEnd()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de recorte final inmutable: quita espacios, tabulaciones y saltos de línea que aparecen al cierre del string y deja intacto el resto del texto. En código moderno se prefiere <code>trimEnd()</code> por claridad y consistencia con la especificación.
        </p>
        <CodeBlock code={'const salida = "Dato   ";\nconsole.log(salida.trimRight()); // "Dato"\nconsole.log(salida); // "Dato   "'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Quitar espacios o saltos de línea sobrantes al final de líneas o entradas de texto.</li>
          <li>Conservar la sangría inicial o los espacios internos mientras se limpia el extremo derecho.</li>
          <li>Comprender o migrar código heredado que utilice <code>trimRight()</code> hacia <code>trimEnd()</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>trimRight()</code> no recibe argumentos. Recorre desde el final de la cadena hacia atrás descartando caracteres de espacio en blanco (espacios, tabulaciones, saltos de línea, etc.) hasta encontrar el último carácter no blanco, y devuelve un nuevo string hasta ese punto sin mutar el original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>Ninguno.</p>
            <p className="param-note">
              No acepta argumentos; siempre recorta espacios en blanco al final de la cadena.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena sin los espacios finales; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas con espacios al inicio, al final o con tabulaciones y saltos de línea para ver qué se recorta a la derecha.
        </p>
        <StringTrimRightSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringTrimRightExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringTrimRightMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Quitar espacios finales conservando los iniciales</h4>
            <CodeBlock code={'console.log("   texto   ".trimRight()); // "   texto"'} />
          </div>
          <div className="example-item">
            <h4>2. Equivalencia directa con trimEnd()</h4>
            <CodeBlock code={'const s = "abc  ";\nconsole.log(s.trimRight() === s.trimEnd()); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que elimine espacios iniciales o internos</h4>
            <CodeBlock code={'// "  a  b  ".trimRight() → "  a  b" (solo quita los espacios de la derecha)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que quita espacios en ambos extremos</strong>
              <code>trimRight()</code> solo elimina espacios al final; para ambos extremos se usa <code>trim()</code>.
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
              <strong>No reconocer que es un alias de trimEnd()</strong>
              En bases de código modernas se prefiere <code>trimEnd()</code> en lugar de <code>trimRight()</code>.
            </div>
          </div>
        </div>

        <StringTrimRightChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Limpieza de cierres de línea:</strong> eliminar espacios o saltos de línea sobrantes al final de un texto.</li>
          <li><Briefcase size={14} /> <strong>Conservación de sangrías:</strong> limpiar el borde derecho sin tocar la indentación izquierda.</li>
          <li><Briefcase size={14} /> <strong>Refactorización de código legado:</strong> identificar <code>trimRight()</code> y estandarizarlo hacia <code>trimEnd()</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringTrimRightConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>trimRight()</code> es como <strong>recortar el margen blanco derecho de una hoja copiada</strong>, dejando intacto el contenido y el margen izquierdo.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimRight" target="_blank" rel="noreferrer">
              String.prototype.trimRight()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimEnd" target="_blank" rel="noreferrer">
              String.prototype.trimEnd()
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
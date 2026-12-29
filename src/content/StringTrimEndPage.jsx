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
import "./StringTrimEndPage.css";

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
function TrimEndFlowNode({ data }) {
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

function TrimEndConceptNode({ data }) {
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

const nodeTypes = { trimEndFlow: TrimEndFlowNode, trimEndConcept: TrimEndConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DEFAULT_INPUT = "  ORDEN-512   ";

function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  if (ch === "\n") return "↵";
  return ch;
}

function computeTrimEnd(rawStr) {
  const base = String(rawStr);
  const trimmed = base.trimEnd();

  let endIdx = base.length;
  while (endIdx > 0 && /\s/.test(base[endIdx - 1])) {
    endIdx--;
  }

  const trailingRemoved = base.length - endIdx;

  return {
    base,
    trimmed,
    endIdx,
    trailingRemoved,
    reason:
      trailingRemoved > 0
        ? `Se eliminaron ${trailingRemoved} carácter(es) de espacio en blanco al final; los espacios iniciales y el contenido interno se conservan intactos.`
        : "No había espacios ni blancos al final; se devuelve el string tal como está.",
  };
}

function TrimEndSimulator() {
  const [textInput, setTextInput] = useState(DEFAULT_INPUT);

  const evalState = computeTrimEnd(textInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === DEFAULT_INPUT ? "active" : ""}`}
            onClick={() => setTextInput(DEFAULT_INPUT)}
          >
            "  ORDEN-512   "
          </button>
          <button
            className={`fe-pill-btn ${textInput === "  hola   " ? "active" : ""}`}
            onClick={() => setTextInput("  hola   ")}
          >
            Conserva espacios iniciales
          </button>
          <button
            className={`fe-pill-btn ${textInput === "fila CSV  \n\t" ? "active" : ""}`}
            onClick={() => setTextInput("fila CSV  \n\t")}
          >
            Saltos y tabs finales
          </button>
          <button
            className={`fe-pill-btn ${textInput === "  sinFinal" ? "active" : ""}`}
            onClick={() => setTextInput("  sinFinal")}
          >
            0 quitados al final
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{formatVisualChar(evalState.base)}"</code> (longitud {evalState.base.length}) · Quitados al final: <code>{evalState.trailingRemoved}</code>
          </div>

          <div className="te-chars-row">
            {evalState.base.split("").map((ch, idx) => {
              const isKept = idx < evalState.endIdx;
              return (
                <div
                  key={idx}
                  className={`te-char-cell ${isKept ? "kept" : "trimmed"}`}
                >
                  {!isKept && <span className="fe-step-badge">recorta</span>}
                  {idx === evalState.endIdx - 1 && isKept && <span className="fe-step-badge">fin</span>}
                  <span className="te-char-idx">{idx}</span>
                  <span className="te-char-val">{formatVisualChar(ch)}</span>
                </div>
              );
            })}
          </div>

          <div className="te-controls-bar">
            <label className="muted" htmlFor="te-input"><code>str</code> de entrada:</label>
            <input
              id="te-input"
              type="text"
              className="te-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.trailingRemoved > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por trimEnd()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.trimmed.length > 20 ? 17 : undefined }}>
            "{formatVisualChar(evalState.trimmed)}"
          </div>
          <div className="pop-return-type">
            Longitud final: <code>{evalState.trimmed.length}</code> · Retorna un nuevo <code>string</code> sin mutar el original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setTextInput(DEFAULT_INPUT)}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">quitados final</span>
          <motion.span key={String(evalState.trailingRemoved)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.trailingRemoved}
          </motion.span>
          <span className="state-desc">Espacios o blancos eliminados al final.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">0</span>
          <span className="state-desc">No recibe argumentos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <span className="state-value">{evalState.trimmed.length}</span>
          <span className="state-desc">Conserva el inicio y el cuerpo del string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.trailingRemoved > 0 ? "te-trimmed" : "te-clean"}`}>
            {evalState.trailingRemoved > 0 ? "🟡 RECORTADO" : "🟢 INTACTO"}
          </span>
          <span className="state-desc">String original nunca muta.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer string de entrada", line: "const s = String(this); // asegura operar sobre un valor de cadena" },
  { tag: "paso 2 · retroceder desde el final", line: "// Descarta espacios en blanco, tabs y saltos de línea al final" },
  { tag: "paso 3 · conservar inicio e interior", line: "// Mantiene intactos los blancos iniciales y el cuerpo del texto" },
  { tag: "paso 4 · retornar nuevo string", line: "return s.slice(0, endIndex); // nuevo string sin mutar el original" },
];

function TrimEndExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["te1", "te2", "te3", "te4"];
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
      id: "te1", type: "trimEndFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALOR RECEPTOR", title: "Leer string original", desc: "Convierte el receptor a string si aplica", color: "#fbbf24", state: stateOf("te1") },
    },
    {
      id: "te2", type: "trimEndFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTREMO FINAL", title: "Quitar blancos al final", desc: "Solo elimina blancos del cierre", color: "#4ade80", state: stateOf("te2") },
    },
    {
      id: "te3", type: "trimEndFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · INICIO Y CUERPO", title: "Preservar comienzo e interior", desc: "Espacios iniciales quedan sin tocar", color: "#38bdf8", state: stateOf("te3") },
    },
    {
      id: "te4", type: "trimEndFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return trimmedEndStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("te4") },
    },
  ];

  const edges = [
    ["te1", "te2", "cadena base"],
    ["te2", "te3", "final limpio"],
    ["te3", "te4", "tramo listo"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#c084fc" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.trimEnd()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el recorte únicamente al final."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · trimEnd() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function TrimEndMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "  hola   ";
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
          <Play size={14} /> {phase === "running" ? "Recortando…" : 'Ejecutar "  hola   ".trimEnd()'}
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
          <span className="mut-arrow-label">trimEnd()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"  hola"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "  hola   ".trimEnd() para ver el resultado.'}
        {phase === "running" && "⚙️ Eliminando espacios en blanco del final…"}
        {phase === "done" && '✅ El string original sigue siendo "  hola   " y trimEnd() devolvió un nuevo string "  hola" (conservando los espacios iniciales).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("hola   ".trimEnd());',
    question: "¿Qué devuelve `\"hola   \".trimEnd()`?",
    hint: "Elimina los espacios en blanco al final de la cadena.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Quita los 3 espacios finales → \"hola\"." },
      { text: '"hola   "', correct: false, feedback: "❌ Sí quita los espacios del final." },
      { text: '"hola  "', correct: false, feedback: "❌ Quita todos los espacios en blanco finales (3 espacios)." },
      { text: "4", correct: false, feedback: "❌ Retorna el string \"hola\", no su longitud." },
    ],
    explanation: "`trimEnd()` remueve los espacios en blanco al final de la cadena.",
  },
  {
    code: 'console.log("  abc  ".trimEnd());',
    question: "⚠️ Caso trampa: `\"  abc  \"` tiene espacios al inicio y al final. ¿Qué devuelve `trimEnd()`?",
    hint: "trimEnd() solo quita los espacios del final, no los del inicio.",
    options: [
      { text: '"  abc"', correct: true, feedback: "✅ Conserva los 2 espacios iniciales y quita los 2 espacios finales → \"  abc\"." },
      { text: '"abc"', correct: false, feedback: "❌ \"abc\" sin espacios iniciales sería el resultado de trim(), no de trimEnd()." },
      { text: '"abc  "', correct: false, feedback: "❌ Quita los espacios finales y deja los iniciales." },
      { text: '"  abc  "', correct: false, feedback: "❌ Elimina los espacios del final." },
    ],
    explanation: "`trimEnd()` únicamente recorta espacios en blanco al final; los del comienzo se mantienen.",
  },
  {
    code: 'let s = "dato   ";\ns.trimEnd();\nconsole.log(s);',
    question: "⚠️ Caso trampa: se invoca `s.trimEnd()` sin guardar el retorno. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"dato   "', correct: true, feedback: "✅ Los strings son inmutables: s conserva sus espacios finales si no reasignás." },
      { text: '"dato"', correct: false, feedback: "❌ s no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor original." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`trimEnd()` devuelve un nuevo string y no modifica el string original.",
  },
  {
    code: 'console.log("texto  \\r\\n\\t".trimEnd());',
    question: "¿Qué devuelve `\"texto  \\r\\n\\t\".trimEnd()`?",
    hint: "Espacios, retornos de carro (\\r), saltos de línea (\\n) y tabulaciones (\\t) al final son blancos finales.",
    options: [
      { text: '"texto"', correct: true, feedback: "✅ Elimina los espacios, \\r, \\n y \\t al final → \"texto\"." },
      { text: '"texto  "', correct: false, feedback: "❌ También quita los espacios previos a \\r\\n\\t." },
      { text: '"texto  \\n"', correct: false, feedback: "❌ Elimina todos los blancos consecutivos al final." },
      { text: '""', correct: false, feedback: "❌ Conserva \"texto\"." },
    ],
    explanation: "`trimEnd()` elimina cualquier carácter de espacio en blanco al final del string.",
  },
  {
    code: 'console.log("dos  palabras  ".trimEnd());',
    question: "¿Qué pasa con los espacios entre `\"dos\"` y `\"palabras\"` en `\"dos  palabras  \".trimEnd()`?",
    hint: "Solo se recortan los espacios del final.",
    options: [
      { text: '"dos  palabras"', correct: true, feedback: "✅ Quita los 2 espacios finales y deja intactos los espacios internos." },
      { text: '"dospalabras"', correct: false, feedback: "❌ No elimina espacios dentro del texto." },
      { text: '"dos palabras"', correct: false, feedback: "❌ Conserva los dos espacios internos tal cual." },
      { text: '"dos  palabras  "', correct: false, feedback: "❌ Quita los espacios finales." },
    ],
    explanation: "Los espacios en el interior de la cadena no son modificados por `trimEnd()`.",
  },
  {
    code: 'console.log("fin  ".trimEnd().length);',
    question: "¿Qué imprime `\"fin  \".trimEnd().length`?",
    hint: "\"fin  \".trimEnd() es \"fin\", que tiene 3 caracteres.",
    options: [
      { text: "3", correct: true, feedback: "✅ \"fin\" tiene longitud 3." },
      { text: "5", correct: false, feedback: "❌ 5 es la longitud antes de quitar los 2 espacios finales." },
      { text: "0", correct: false, feedback: "❌ Quedan 3 letras." },
      { text: "TypeError", correct: false, feedback: "❌ trimEnd() retorna un string, que tiene length." },
    ],
    explanation: "Tras quitar los dos espacios finales, `\"fin\"` mide 3 caracteres.",
  },
  {
    code: 'const x = undefined;\nconsole.log(x.trimEnd());',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `undefined.trimEnd()`?",
    hint: "null y undefined no tienen String.prototype.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Llamar .trimEnd() sobre undefined (o null) lanza TypeError." },
      { text: '""', correct: false, feedback: "❌ No retorna \"\"; lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "null", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Asegurate de tener un string antes de invocar `.trimEnd()`.",
  },
  {
    code: 'console.log("".trimEnd());',
    question: "¿Qué devuelve `\"\".trimEnd()` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene blancos finales y devuelve \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\", no null." },
      { text: "-1", correct: false, feedback: "❌ No retorna un número." },
      { text: "false", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "`\"\".trimEnd()` devuelve `\"\"`.",
  },
  {
    code: 'console.log("    ".trimEnd());',
    question: "¿Qué devuelve `\"    \".trimEnd()` sobre una cadena formada solo por espacios?",
    hint: "Todos los espacios están al final, por lo que se eliminan todos y queda \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Al eliminar todos los espacios finales queda \"\"." },
      { text: '" "', correct: false, feedback: "❌ Queda vacío (\"\", longitud 0)." },
      { text: '"    "', correct: false, feedback: "❌ Los espacios finales sí se remueven." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Si toda la cadena son espacios en blanco, `trimEnd()` remueve todo y devuelve `\"\"`.",
  },
  {
    code: 'console.log("  xyz  ".trimEnd().trimStart());',
    question: "¿A qué equivale encadenar `trimEnd().trimStart()` sobre `\"  xyz  \"`?",
    hint: "Quita los espacios del final y luego los del inicio, produciendo \"xyz\" (igual que trim()).",
    options: [
      { text: '"xyz"', correct: true, feedback: "✅ Primero queda \"  xyz\" y luego \"xyz\"." },
      { text: '"  xyz  "', correct: false, feedback: "❌ Ambos extremos fueron recortados." },
      { text: '"  xyz"', correct: false, feedback: "❌ trimStart() también quitó los espacios iniciales." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos retornan strings y se pueden encadenar." },
    ],
    explanation: "Encadenar `trimEnd()` y `trimStart()` recorta ambos extremos, logrando el mismo efecto que `trim()`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.trimEnd(): recorte final, conservación de iniciales e internos, e inmutabilidad." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que trimEnd() solo quita blancos al final y retorna un nuevo string." };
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

function TrimEndChallenge() {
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
  trimEnd: {
    emoji: "🏁",
    title: "trimEnd()",
    desc: "quita espacios solo al final",
    color: "#fbbf24",
    code: 'console.log("  hola   ".trimEnd()); // "  hola"',
    role: "Centro de esta página: elimina los espacios en blanco (y otros blancos como \\n o \\t) únicamente al final del string, retornando uno nuevo.",
    extremo: "LIMPIEZA FINAL",
    accion: "RECORTA FINAL",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#4ade80",
    code: 'console.log("  hola   ".trim()); // "hola"',
    role: "Limpieza bilateral: elimina los espacios en blanco tanto al inicio como al final del string.",
    extremo: "LIMPIEZA DE EXTREMOS",
    accion: "RECORTA INICIO Y FIN",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trimStart: {
    emoji: "🧹",
    title: "trimStart()",
    desc: "quita espacios solo al inicio",
    color: "#38bdf8",
    code: 'console.log("  hola   ".trimStart()); // "hola   "',
    role: "Recorte unilateral inicial: elimina únicamente los espacios en blanco al comienzo del string.",
    extremo: "LIMPIEZA INICIAL",
    accion: "RECORTA INICIO",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  padEnd: {
    emoji: "➡️",
    title: "padEnd()",
    desc: "rellena al final hasta targetLength",
    color: "#c084fc",
    code: 'console.log("ID".padEnd(5, ".")); // "ID..."',
    role: "Operación opuesta en el borde final: agrega caracteres de relleno al final hasta alcanzar targetLength.",
    extremo: "RELLENO FINAL",
    accion: "SUFIJA CARACTERES",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
};

function TrimEndConceptMap() {
  const [selected, setSelected] = useState("trimEnd");

  const positions = {
    trimEnd: { x: 330, y: 170 },
    trim: { x: 40, y: 20 },
    trimStart: { x: 620, y: 20 },
    padEnd: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "trimEndConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tr", target: "trim", sh: "l", th: "b", label: "solo final vs ambos extremos", color: "#4ade80", animated: true },
    { id: "e-ts", target: "trimStart", sh: "r", th: "b", label: "recorte final vs inicial", color: "#38bdf8" },
    { id: "e-pe", target: "padEnd", sh: "b", th: "t", label: "quita blancos vs agrega relleno", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "trimEnd",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "trimEnd" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-trimend") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-trimend", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.trimEnd() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringTrimEndPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🏁</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.trimEnd()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.trimEnd()</code> es un método de cadenas de texto que elimina los <strong>espacios en blanco</strong> (y otros caracteres de espacio en blanco como tabulaciones o saltos de línea) del <strong>final</strong> de una cadena y devuelve un nuevo <code>String</code>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una función de recorte final inmutable: quita únicamente los espacios en blanco al cierre del string y deja intactos tanto los espacios iniciales como el contenido interno.
        </p>
        <CodeBlock code={'const campo = "  Producto A   ";\nconsole.log(campo.trimEnd()); // "  Producto A"\nconsole.log(campo); // "  Producto A   "'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Quitar espacios sobrantes o saltos de línea al final de una cadena sin alterar el comienzo.</li>
          <li>Limpiar campos exportados o leídos línea a línea donde sobran blancos al cierre.</li>
          <li>Sanitizar el final de un string sin mutar la variable original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>trimEnd()</code> recorre la cadena desde el final hacia atrás (convirtiendo su receptor a string si fuera necesario) y descarta los caracteres de espacio en blanco finales, devolviendo un nuevo string con el tramo restante intacto y sin recibir parámetros.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p className="param-note">
              No recibe parámetros. Para quitar blancos solo al inicio usá <code>trimStart()</code>, y en ambos extremos usá <code>trim()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena sin blancos finales; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí textos con espacios, tabs o saltos al inicio y al final para ver qué se recorta y qué se conserva.
        </p>
        <TrimEndSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <TrimEndExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <TrimEndMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Quitar espacios finales conservando los iniciales</h4>
            <CodeBlock code={'const texto = "  hola   ";\nconsole.log(texto.trimEnd()); // "  hola"'} />
          </div>
          <div className="example-item">
            <h4>2. Limpiar saltos de línea o espacios al cierre</h4>
            <CodeBlock code={'const lineaRaw = "item-01  \\r\\n";\nconsole.log(lineaRaw.trimEnd()); // "item-01"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir trimEnd() con trim()</h4>
            <CodeBlock code={'const valor = "  abc  ";\nconsole.log(valor.trimEnd()); // "  abc" (conserva espacios al inicio)\nconsole.log(valor.trim());    // "abc"   (quita en ambos lados)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que elimine espacios iniciales</strong>
              <code>trimEnd()</code> solo recorta blancos al final; si necesitás quitar también los iniciales, usá <code>trim()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar guardar el string retornado</strong>
              Como los strings son inmutables, <code>trimEnd()</code> devuelve un nuevo string y no modifica la variable original.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre null o undefined</strong>
              Invocar <code>.trimEnd()</code> sobre <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <TrimEndChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Lectura de archivos o registros de texto:</strong> eliminar retornos de carro o espacios sobrantes al final de cada línea.</li>
          <li><Briefcase size={14} /> <strong>Campos de texto con sangría intencional:</strong> conservar espacios al inicio mientras se limpian blancos al final.</li>
          <li><Briefcase size={14} /> <strong>Normalización previa a comparaciones finales:</strong> evitar falsos desajustes por espacios invisibles al cierre.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TrimEndConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>trimEnd()</code> es como <strong>recortar solo el margen derecho sobrante de una hoja</strong>, dejando intacto tanto el margen izquierdo como lo escrito.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimEnd" target="_blank" rel="noreferrer">
              String.prototype.trimEnd()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trim" target="_blank" rel="noreferrer">
              String.prototype.trim()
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
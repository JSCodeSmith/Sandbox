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
import "./StringTrimStartPage.css";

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
function TrimStartFlowNode({ data }) {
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

function TrimStartConceptNode({ data }) {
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

const nodeTypes = { trimStartFlow: TrimStartFlowNode, trimStartConcept: TrimStartConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DEFAULT_INPUT = "   FOLIO-089  ";

function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  if (ch === "\n") return "↵";
  return ch;
}

function computeTrimStart(rawStr) {
  const base = String(rawStr);
  const trimmed = base.trimStart();

  let startIdx = 0;
  while (startIdx < base.length && /\s/.test(base[startIdx])) {
    startIdx++;
  }

  const leadingRemoved = startIdx;

  return {
    base,
    trimmed,
    startIdx,
    leadingRemoved,
    reason:
      leadingRemoved > 0
        ? `Se eliminaron ${leadingRemoved} carácter(es) de espacio en blanco al inicio; el resto del string (incluidos espacios finales) se conserva intacto.`
        : "No había espacios ni blancos al inicio; se devuelve el string tal como está.",
  };
}

function TrimStartSimulator() {
  const [textInput, setTextInput] = useState(DEFAULT_INPUT);

  const evalState = computeTrimStart(textInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === DEFAULT_INPUT ? "active" : ""}`}
            onClick={() => setTextInput(DEFAULT_INPUT)}
          >
            "   FOLIO-089  "
          </button>
          <button
            className={`fe-pill-btn ${textInput === "    sangría  " ? "active" : ""}`}
            onClick={() => setTextInput("    sangría  ")}
          >
            Conserva espacios finales
          </button>
          <button
            className={`fe-pill-btn ${textInput === "\t\n  SELECT * FROM tbl" ? "active" : ""}`}
            onClick={() => setTextInput("\t\n  SELECT * FROM tbl")}
          >
            Tabs y saltos iniciales
          </button>
          <button
            className={`fe-pill-btn ${textInput === "sinEspacio  " ? "active" : ""}`}
            onClick={() => setTextInput("sinEspacio  ")}
          >
            0 quitados al inicio
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{formatVisualChar(evalState.base)}"</code> (longitud {evalState.base.length}) · Quitados al inicio: <code>{evalState.leadingRemoved}</code>
          </div>

          <div className="ts-chars-row">
            {evalState.base.split("").map((ch, idx) => {
              const isKept = idx >= evalState.startIdx;
              return (
                <div
                  key={idx}
                  className={`ts-char-cell ${isKept ? "kept" : "trimmed"}`}
                >
                  {!isKept && <span className="fe-step-badge">recorta</span>}
                  {idx === evalState.startIdx && isKept && <span className="fe-step-badge">inicio</span>}
                  <span className="ts-char-idx">{idx}</span>
                  <span className="ts-char-val">{formatVisualChar(ch)}</span>
                </div>
              );
            })}
          </div>

          <div className="ts-controls-bar">
            <label className="muted" htmlFor="ts-input"><code>str</code> de entrada:</label>
            <input
              id="ts-input"
              type="text"
              className="ts-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.leadingRemoved > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por trimStart()</div>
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
          <span className="state-label">quitados inicio</span>
          <motion.span key={String(evalState.leadingRemoved)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.leadingRemoved}
          </motion.span>
          <span className="state-desc">Espacios o blancos eliminados al comienzo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">0</span>
          <span className="state-desc">No recibe argumentos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <span className="state-value">{evalState.trimmed.length}</span>
          <span className="state-desc">Conserva el resto del string y sus finales.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.leadingRemoved > 0 ? "ts-trimmed" : "ts-clean"}`}>
            {evalState.leadingRemoved > 0 ? "🔵 RECORTADO" : "🟢 INTACTO"}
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
  { tag: "paso 2 · avanzar desde el inicio", line: "// Descarta espacios en blanco, tabs y saltos de línea al comienzo" },
  { tag: "paso 3 · conservar el resto", line: "// Mantiene intactos el cuerpo del texto y los espacios finales" },
  { tag: "paso 4 · retornar nuevo string", line: "return s.slice(startIndex); // nuevo string sin mutar el original" },
];

function TrimStartExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ts1", "ts2", "ts3", "ts4"];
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
      id: "ts1", type: "trimStartFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALOR RECEPTOR", title: "Leer string original", desc: "Convierte el receptor a string si aplica", color: "#38bdf8", state: stateOf("ts1") },
    },
    {
      id: "ts2", type: "trimStartFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTREMO INICIAL", title: "Quitar blancos al inicio", desc: "Solo elimina blancos del comienzo", color: "#4ade80", state: stateOf("ts2") },
    },
    {
      id: "ts3", type: "trimStartFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RESTO DEL TEXTO", title: "Preservar final e interior", desc: "Espacios finales quedan sin tocar", color: "#fbbf24", state: stateOf("ts3") },
    },
    {
      id: "ts4", type: "trimStartFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return trimmedStartStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("ts4") },
    },
  ];

  const edges = [
    ["ts1", "ts2", "cadena base"],
    ["ts2", "ts3", "inicio limpio"],
    ["ts3", "ts4", "tramo listo"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#38bdf8" : done ? "#c084fc" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.trimStart()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el recorte únicamente al inicio."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · trimStart() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function TrimStartMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "   hola  ";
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
          <Play size={14} /> {phase === "running" ? "Recortando…" : 'Ejecutar "   hola  ".trimStart()'}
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
          <span className="mut-arrow-label">trimStart()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"hola  "' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "   hola  ".trimStart() para ver el resultado.'}
        {phase === "running" && "⚙️ Eliminando espacios en blanco del inicio…"}
        {phase === "done" && '✅ El string original sigue siendo "   hola  " y trimStart() devolvió un nuevo string "hola  " (conservando los espacios finales).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("   hola".trimStart());',
    question: "¿Qué devuelve `\"   hola\".trimStart()`?",
    hint: "Elimina los espacios en blanco al inicio de la cadena.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Quita los 3 espacios iniciales → \"hola\"." },
      { text: '"   hola"', correct: false, feedback: "❌ Sí quita los espacios del principio." },
      { text: '"  hola"', correct: false, feedback: "❌ Quita todos los espacios en blanco iniciales (3 espacios)." },
      { text: "false", correct: false, feedback: "❌ Retorna un string, no un booleano." },
    ],
    explanation: "`trimStart()` remueve los espacios en blanco al comienzo de la cadena.",
  },
  {
    code: 'console.log("  abc  ".trimStart());',
    question: "⚠️ Caso trampa: `\"  abc  \"` tiene espacios al inicio y al final. ¿Qué devuelve `trimStart()`?",
    hint: "trimStart() solo quita los espacios del inicio, no los del final.",
    options: [
      { text: '"abc  "', correct: true, feedback: "✅ Quita los 2 espacios iniciales y conserva los 2 espacios finales → \"abc  \"." },
      { text: '"abc"', correct: false, feedback: "❌ \"abc\" sin espacios finales sería el resultado de trim(), no de trimStart()." },
      { text: '"  abc"', correct: false, feedback: "❌ Quita los espacios iniciales y deja los finales." },
      { text: '"  abc  "', correct: false, feedback: "❌ Elimina los espacios del comienzo." },
    ],
    explanation: "`trimStart()` únicamente recorta espacios en blanco al principio; los del final se mantienen.",
  },
  {
    code: 'let s = "   dato";\ns.trimStart();\nconsole.log(s);',
    question: "⚠️ Caso trampa: se invoca `s.trimStart()` sin guardar el retorno. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"   dato"', correct: true, feedback: "✅ Los strings son inmutables: s conserva sus espacios iniciales si no reasignás." },
      { text: '"dato"', correct: false, feedback: "❌ s no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor original." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`trimStart()` devuelve un nuevo string y no modifica el string original.",
  },
  {
    code: 'console.log("\\t\\n  texto".trimStart());',
    question: "¿Qué devuelve `\"\\t\\n  texto\".trimStart()`?",
    hint: "Tabulaciones (\\t), saltos de línea (\\n) y espacios iniciales se consideran blancos iniciales.",
    options: [
      { text: '"texto"', correct: true, feedback: "✅ Elimina \\t, \\n y los espacios iniciales → \"texto\"." },
      { text: '"\\n  texto"', correct: false, feedback: "❌ También elimina el salto de línea inicial." },
      { text: '"  texto"', correct: false, feedback: "❌ Elimina tanto \\t\\n como los espacios previos a texto." },
      { text: '""', correct: false, feedback: "❌ Conserva \"texto\"." },
    ],
    explanation: "`trimStart()` elimina cualquier carácter de espacio en blanco al comienzo del string.",
  },
  {
    code: 'console.log("  dos  palabras".trimStart());',
    question: "¿Qué pasa con el espacio entre `\"dos\"` y `\"palabras\"` en `\"  dos  palabras\".trimStart()`?",
    hint: "Solo se recortan los espacios del comienzo.",
    options: [
      { text: '"dos  palabras"', correct: true, feedback: "✅ Quita los 2 espacios del inicio y deja intactos los espacios internos." },
      { text: '"dospalabras"', correct: false, feedback: "❌ No elimina espacios dentro del texto." },
      { text: '"dos palabras"', correct: false, feedback: "❌ Conserva los dos espacios internos tal cual." },
      { text: '"  dos  palabras"', correct: false, feedback: "❌ Quita los espacios iniciales." },
    ],
    explanation: "Los espacios en el interior de la cadena nunca son eliminados por `trimStart()`.",
  },
  {
    code: 'console.log("  ok".trimStart().length);',
    question: "¿Qué imprime `\"  ok\".trimStart().length`?",
    hint: "\"  ok\".trimStart() es \"ok\", que tiene 2 caracteres.",
    options: [
      { text: "2", correct: true, feedback: "✅ \"ok\" tiene longitud 2." },
      { text: "4", correct: false, feedback: "❌ 4 es la longitud antes de quitar los 2 espacios iniciales." },
      { text: "0", correct: false, feedback: "❌ Quedan 2 letras." },
      { text: "TypeError", correct: false, feedback: "❌ trimStart() retorna un string, que tiene length." },
    ],
    explanation: "Tras quitar los dos espacios iniciales, `\"ok\"` mide 2 caracteres.",
  },
  {
    code: 'const x = null;\nconsole.log(x.trimStart());',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `null.trimStart()`?",
    hint: "null y undefined no tienen String.prototype.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Llamar .trimStart() sobre null (o undefined) lanza TypeError." },
      { text: '""', correct: false, feedback: "❌ No retorna \"\"; lanza TypeError." },
      { text: "null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Asegurate de tener un string antes de invocar `.trimStart()`.",
  },
  {
    code: 'console.log("".trimStart());',
    question: "¿Qué devuelve `\"\".trimStart()` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene blancos iniciales y devuelve \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\", no null." },
      { text: "-1", correct: false, feedback: "❌ No retorna un número." },
      { text: "false", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "`\"\".trimStart()` devuelve `\"\"`.",
  },
  {
    code: 'console.log("   ".trimStart());',
    question: "¿Qué devuelve `\"   \".trimStart()` sobre una cadena formada solo por espacios?",
    hint: "Todos los espacios están al inicio, por lo que se eliminan todos y queda \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Al eliminar todos los espacios iniciales queda \"\"." },
      { text: '" "', correct: false, feedback: "❌ Queda vacío (\"\", longitud 0)." },
      { text: '"   "', correct: false, feedback: "❌ Los espacios iniciales sí se remueven." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Si toda la cadena son espacios en blanco, `trimStart()` remueve todo y devuelve `\"\"`.",
  },
  {
    code: 'console.log("  abc  ".trimStart().trimEnd());',
    question: "¿A qué equivale encadenar `trimStart().trimEnd()` sobre `\"  abc  \"`?",
    hint: "Quita los espacios del inicio y luego los del final, produciendo \"abc\" (igual que trim()).",
    options: [
      { text: '"abc"', correct: true, feedback: "✅ Primero queda \"abc  \" y luego \"abc\"." },
      { text: '"  abc  "', correct: false, feedback: "❌ Ambos extremos fueron recortados." },
      { text: '"abc  "', correct: false, feedback: "❌ trimEnd() también quitó los espacios finales." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos retornan strings y se pueden encadenar." },
    ],
    explanation: "Encadenar `trimStart()` y `trimEnd()` recorta ambos extremos, logrando el mismo efecto que `trim()`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.trimStart(): recorte inicial, conservación de finales e internos, e inmutabilidad." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que trimStart() solo quita blancos al inicio y retorna un nuevo string." };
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

function TrimStartChallenge() {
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
  trimStart: {
    emoji: "🧹",
    title: "trimStart()",
    desc: "quita espacios solo al inicio",
    color: "#38bdf8",
    code: 'console.log("   hola  ".trimStart()); // "hola  "',
    role: "Centro de esta página: elimina los espacios en blanco (y otros blancos como \\n o \\t) únicamente al comienzo del string, retornando uno nuevo.",
    extremo: "LIMPIEZA INICIAL",
    accion: "RECORTA INICIO",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#4ade80",
    code: 'console.log("   hola  ".trim()); // "hola"',
    role: "Limpieza bilateral: elimina los espacios en blanco tanto al inicio como al final del string.",
    extremo: "LIMPIEZA DE EXTREMOS",
    accion: "RECORTA INICIO Y FIN",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trimEnd: {
    emoji: "➡️",
    title: "trimEnd()",
    desc: "quita espacios solo al final",
    color: "#fbbf24",
    code: 'console.log("   hola  ".trimEnd()); // "   hola"',
    role: "Recorte unilateral final: elimina únicamente los espacios en blanco al final del string.",
    extremo: "LIMPIEZA FINAL",
    accion: "RECORTA FINAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  padStart: {
    emoji: "⬅️",
    title: "padStart()",
    desc: "rellena al inicio hasta targetLength",
    color: "#c084fc",
    code: 'console.log("5".padStart(3, "0")); // "005"',
    role: "Operación opuesta en el borde inicial: agrega caracteres de relleno al comienzo hasta alcanzar targetLength.",
    extremo: "RELLENO INICIAL",
    accion: "PREFIJA CARACTERES",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
};

function TrimStartConceptMap() {
  const [selected, setSelected] = useState("trimStart");

  const positions = {
    trimStart: { x: 330, y: 170 },
    trim: { x: 40, y: 20 },
    trimEnd: { x: 620, y: 20 },
    padStart: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "trimStartConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tr", target: "trim", sh: "l", th: "b", label: "solo inicio vs ambos extremos", color: "#4ade80", animated: true },
    { id: "e-te", target: "trimEnd", sh: "r", th: "b", label: "recorte inicial vs final", color: "#fbbf24" },
    { id: "e-ps", target: "padStart", sh: "b", th: "t", label: "quita blancos vs agrega relleno", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "trimStart",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "trimStart" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-trimstart") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-trimstart", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.trimStart() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringTrimStartPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧹</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.trimStart()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.trimStart()</code> es un método de cadenas de texto que elimina los <strong>espacios en blanco</strong> (y otros caracteres de espacio en blanco como tabulaciones o saltos de línea) del <strong>inicio</strong> de una cadena y devuelve un nuevo <code>String</code>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una función de recorte inicial inmutable: quita únicamente los espacios en blanco al comienzo del string y deja intactos tanto el contenido interno como los espacios al final.
        </p>
        <CodeBlock code={'const linea = "    SELECT * FROM tabla  ";\nconsole.log(linea.trimStart()); // "SELECT * FROM tabla  "\nconsole.log(linea); // "    SELECT * FROM tabla  "'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Quitar sangrías o espacios iniciales accidentales sin alterar espacios finales o internos.</li>
          <li>Limpiar líneas de texto, comandos o entradas que comienzan con espacios o saltos de línea.</li>
          <li>Sanitizar el comienzo de un string sin mutar la variable original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>trimStart()</code> recorre la cadena desde el comienzo (convirtiendo su receptor a string si fuera necesario) y descarta los caracteres de espacio en blanco iniciales, devolviendo un nuevo string con el resto de la cadena intacto y sin recibir parámetros.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p className="param-note">
              No recibe parámetros. Para quitar blancos solo al final usá <code>trimEnd()</code>, y en ambos extremos usá <code>trim()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena sin blancos iniciales; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí textos con espacios, tabs o saltos al inicio y al final para ver qué se recorta y qué se conserva.
        </p>
        <TrimStartSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <TrimStartExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <TrimStartMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Quitar espacios iniciales conservando los finales</h4>
            <CodeBlock code={'const texto = "   hola  ";\nconsole.log(texto.trimStart()); // "hola  "'} />
          </div>
          <div className="example-item">
            <h4>2. Limpiar líneas indentadas o saltos al inicio</h4>
            <CodeBlock code={'const rawLine = "\\n\\t  -- comentario";\nconsole.log(rawLine.trimStart()); // "-- comentario"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir trimStart() con trim()</h4>
            <CodeBlock code={'const valor = "  abc  ";\nconsole.log(valor.trimStart()); // "abc  " (conserva espacios al final)\nconsole.log(valor.trim());      // "abc"   (quita en ambos lados)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que elimine espacios finales</strong>
              <code>trimStart()</code> solo recorta blancos al comienzo; si necesitás quitar también los finales, usá <code>trim()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar guardar el string retornado</strong>
              Como los strings son inmutables, <code>trimStart()</code> devuelve un nuevo string y no modifica la variable original.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre null o undefined</strong>
              Invocar <code>.trimStart()</code> sobre <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <TrimStartChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Procesamiento de líneas o scripts:</strong> quitar sangrías o saltos de línea iniciales sin tocar el resto de la línea.</li>
          <li><Briefcase size={14} /> <strong>Entradas con prefijos variables:</strong> limpiar blancos al comienzo antes de validar o parsear un texto.</li>
          <li><Briefcase size={14} /> <strong>Formateo de bloques de texto:</strong> eliminar indentación izquierda manteniendo el formato al final.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TrimStartConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>trimStart()</code> es como <strong>recortar solo el margen izquierdo sobrante de una hoja</strong>, dejando intacto tanto lo escrito como el margen derecho.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trimStart" target="_blank" rel="noreferrer">
              String.prototype.trimStart()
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
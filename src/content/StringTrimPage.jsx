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
import "./StringTrimPage.css";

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
function TrimFlowNode({ data }) {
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

function TrimConceptNode({ data }) {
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

const nodeTypes = { trimFlow: TrimFlowNode, trimConcept: TrimConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DEFAULT_INPUT = "  SKU-104  ";

function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  if (ch === "\n") return "↵";
  return ch;
}

function computeTrim(rawStr) {
  const base = String(rawStr);
  const trimmed = base.trim();

  // Encontrar el rango [startIdx, endIdx) que sobrevive tras trim()
  let startIdx = 0;
  while (startIdx < base.length && /\s/.test(base[startIdx])) {
    startIdx++;
  }
  let endIdx = base.length;
  while (endIdx > startIdx && /\s/.test(base[endIdx - 1])) {
    endIdx--;
  }

  const leadingRemoved = startIdx;
  const trailingRemoved = base.length - endIdx;
  const removedTotal = leadingRemoved + trailingRemoved;

  return {
    base,
    trimmed,
    startIdx,
    endIdx,
    leadingRemoved,
    trailingRemoved,
    removedTotal,
    reason:
      removedTotal > 0
        ? `Se eliminaron ${leadingRemoved} espacio(s) al inicio y ${trailingRemoved} al final; los espacios intermedios se conservan.`
        : "No había espacios ni saltos de línea en los extremos; se devuelve el string tal cual.",
  };
}

function TrimSimulator() {
  const [textInput, setTextInput] = useState(DEFAULT_INPUT);

  const evalState = computeTrim(textInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === DEFAULT_INPUT ? "active" : ""}`}
            onClick={() => setTextInput(DEFAULT_INPUT)}
          >
            "  SKU-104  "
          </button>
          <button
            className={`fe-pill-btn ${textInput === "  hola   mundo  " ? "active" : ""}`}
            onClick={() => setTextInput("  hola   mundo  ")}
          >
            Espacios intermedios intactos
          </button>
          <button
            className={`fe-pill-btn ${textInput === "\t\n  dato  \n" ? "active" : ""}`}
            onClick={() => setTextInput("\t\n  dato  \n")}
          >
            Tabs y saltos de línea
          </button>
          <button
            className={`fe-pill-btn ${textInput === "limpio" ? "active" : ""}`}
            onClick={() => setTextInput("limpio")}
          >
            "limpio" (sin extremos)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{formatVisualChar(evalState.base)}"</code> (longitud {evalState.base.length}) · Eliminados: <code>{evalState.removedTotal}</code>
          </div>

          <div className="tr-chars-row">
            {evalState.base.split("").map((ch, idx) => {
              const isKept = idx >= evalState.startIdx && idx < evalState.endIdx;
              return (
                <div
                  key={idx}
                  className={`tr-char-cell ${isKept ? "kept" : "trimmed"}`}
                >
                  {!isKept && <span className="fe-step-badge">recorta</span>}
                  {idx === evalState.startIdx && isKept && <span className="fe-step-badge">inicio</span>}
                  <span className="tr-char-idx">{idx}</span>
                  <span className="tr-char-val">{formatVisualChar(ch)}</span>
                </div>
              );
            })}
          </div>

          <div className="tr-controls-bar">
            <label className="muted" htmlFor="tr-input"><code>str</code> de entrada:</label>
            <input
              id="tr-input"
              type="text"
              className="tr-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.removedTotal > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por trim()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.trimmed.length > 20 ? 17 : undefined }}>
            "{evalState.trimmed}"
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
          <span className="state-desc">Espacios o blancos al comienzo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">quitados final</span>
          <span className="state-value">{evalState.trailingRemoved}</span>
          <span className="state-desc">Espacios o blancos al final.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <span className="state-value">{evalState.trimmed.length}</span>
          <span className="state-desc">Longitud del nuevo string resultante.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.removedTotal > 0 ? "tr-trimmed" : "tr-clean"}`}>
            {evalState.removedTotal > 0 ? "🟡 RECORTADO" : "🟢 INTACTO"}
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
  { tag: "paso 1 · escanear desde el inicio", line: "// Avanza mientras haya espacios en blanco o saltos de línea al comienzo" },
  { tag: "paso 2 · escanear desde el final", line: "// Retrocede mientras haya espacios en blanco o saltos de línea al final" },
  { tag: "paso 3 · preservar el interior", line: "// Conserva intactos los caracteres y espacios internos de la cadena" },
  { tag: "paso 4 · retornar nuevo string", line: "return str.slice(start, end); // nuevo string sin mutar el original" },
];

function TrimExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["t1", "t2", "t3", "t4"];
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
      id: "t1", type: "trimFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · EXTREMO INICIAL", title: "Quitar blancos al inicio", desc: "Descarta espacios/tabs/saltos iniciales", color: "#4ade80", state: stateOf("t1") },
    },
    {
      id: "t2", type: "trimFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EXTREMO FINAL", title: "Quitar blancos al final", desc: "Descarta espacios/tabs/saltos finales", color: "#38bdf8", state: stateOf("t2") },
    },
    {
      id: "t3", type: "trimFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ZONA CENTRAL", title: "Conservar espacios internos", desc: "Espacios entre palabras no se tocan", color: "#fbbf24", state: stateOf("t3") },
    },
    {
      id: "t4", type: "trimFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return trimmedStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("t4") },
    },
  ];

  const edges = [
    ["t1", "t2", "inicio limpio"],
    ["t2", "t3", "final limpio"],
    ["t3", "t4", "fragmento listo"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#c084fc" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.trim()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el recorte en ambos extremos."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · trim() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function TrimMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "  cibertec  ";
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
          <Play size={14} /> {phase === "running" ? "Recortando…" : 'Ejecutar "  cibertec  ".trim()'}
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
          <span className="mut-arrow-label">trim()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"cibertec"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "  cibertec  ".trim() para ver el resultado.'}
        {phase === "running" && "⚙️ Eliminando espacios en ambos extremos…"}
        {phase === "done" && '✅ El string original sigue siendo "  cibertec  " y trim() devolvió un nuevo string "cibertec".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("  hola  ".trim());',
    question: "¿Qué devuelve `\"  hola  \".trim()`?",
    hint: "Elimina los espacios en blanco al inicio y al final.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Quita los espacios del principio y del final → \"hola\"." },
      { text: '"  hola"', correct: false, feedback: "❌ También quita los espacios del final." },
      { text: '"hola  "', correct: false, feedback: "❌ También quita los espacios del inicio." },
      { text: '"  hola  "', correct: false, feedback: "❌ Sí elimina los espacios en ambos extremos." },
    ],
    explanation: "`trim()` elimina los espacios en blanco de ambos extremos de la cadena.",
  },
  {
    code: 'console.log("  hola   mundo  ".trim());',
    question: "⚠️ Caso trampa: ¿qué ocurre con los tres espacios entre `\"hola\"` y `\"mundo\"`?",
    hint: "trim() solo actúa en los extremos del string, no en el medio.",
    options: [
      { text: '"hola   mundo"', correct: true, feedback: "✅ Los espacios internos se conservan tal cual → \"hola   mundo\"." },
      { text: '"hola mundo"', correct: false, feedback: "❌ trim() no colapsa espacios múltiples en el interior." },
      { text: '"holamundo"', correct: false, feedback: "❌ No elimina espacios intermedios." },
      { text: '""', correct: false, feedback: "❌ Solo quita espacios en los bordes." },
    ],
    explanation: "`trim()` no modifica los espacios en blanco internos entre palabras.",
  },
  {
    code: 'let texto = "  abc  ";\ntexto.trim();\nconsole.log(texto);',
    question: "⚠️ Caso trampa: se llama `texto.trim()` sin guardar el retorno. ¿Qué imprime `console.log(texto)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"  abc  "', correct: true, feedback: "✅ Los strings son inmutables: texto sigue teniendo los espacios si no reasignás." },
      { text: '"abc"', correct: false, feedback: "❌ texto no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ texto conserva \"  abc  \"." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`trim()` retorna un nuevo string sin mutar el string original.",
  },
  {
    code: 'console.log("   \\n\\t  ".trim());',
    question: "¿Qué devuelve `trim()` sobre una cadena compuesta solo por espacios, salto de línea (`\\n`) y tabulación (`\\t`)?",
    hint: "Saltos de línea y tabulaciones también cuentan como espacios en blanco.",
    options: [
      { text: '""', correct: true, feedback: "✅ Al quitar todos los caracteres de espacio en blanco de los extremos, queda un string vacío \"\"." },
      { text: '" "', correct: false, feedback: "❌ Queda completamente vacía (\"\", longitud 0)." },
      { text: '"\\n\\t"', correct: false, feedback: "❌ \\n y \\t son eliminados por trim()." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío, no null." },
    ],
    explanation: "`trim()` remueve espacios, tabulaciones, saltos de línea y otros caracteres de espacio en blanco Unicode en los extremos.",
  },
  {
    code: 'const raw = "  Admin  ";\nconsole.log(raw.trim().toUpperCase());',
    question: "¿Qué imprime el encadenamiento `raw.trim().toUpperCase()`?",
    hint: "Primero recorta los bordes y luego pasa el resultado a mayúsculas.",
    options: [
      { text: '"ADMIN"', correct: true, feedback: "✅ Primero queda \"Admin\" y luego \"ADMIN\"." },
      { text: '"  ADMIN  "', correct: false, feedback: "❌ trim() quitó los espacios exteriores." },
      { text: '"admin"', correct: false, feedback: "❌ toUpperCase() convierte a mayúsculas." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos devuelven strings." },
    ],
    explanation: "Encadenar `trim()` con `toUpperCase()` o `toLowerCase()` es muy común al procesar entradas de usuario.",
  },
  {
    code: 'console.log("  dato  ".trim().length);',
    question: "¿Qué imprime `\"  dato  \".trim().length`?",
    hint: "\"  dato  \".trim() es \"dato\", que tiene 4 caracteres.",
    options: [
      { text: "4", correct: true, feedback: "✅ \"dato\" tiene longitud 4." },
      { text: "8", correct: false, feedback: "❌ 8 es la longitud del string original con espacios." },
      { text: "6", correct: false, feedback: "❌ Ya se quitaron los espacios de ambos lados." },
      { text: "0", correct: false, feedback: "❌ \"dato\" tiene 4 letras." },
    ],
    explanation: "Después de recortar los extremos, la cadena resultante tiene 4 caracteres.",
  },
  {
    code: 'const input = null;\nconsole.log(input.trim());',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `null.trim()`?",
    hint: "null y undefined no tienen String.prototype.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Invocar .trim() sobre null (o undefined) lanza TypeError." },
      { text: '""', correct: false, feedback: "❌ No devuelve \"\"; lanza TypeError." },
      { text: "null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Verificá o asegurá que el valor sea un string antes de llamar a `.trim()`.",
  },
  {
    code: 'console.log("".trim());',
    question: "¿Qué devuelve `\"\".trim()` sobre una cadena vacía?",
    hint: "Una cadena vacía ya no tiene extremos con espacios y devuelve \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\", no null." },
      { text: "-1", correct: false, feedback: "❌ No retorna un número." },
      { text: "false", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "`\"\".trim()` devuelve `\"\"`.",
  },
  {
    code: 'const s = "abc";\nconsole.log(s.trim() === s);',
    question: "¿Qué devuelve `s.trim() === s` cuando `s` es `\"abc\"` y no tiene espacios en los extremos?",
    hint: "El contenido resultante es \"abc\", igual que s.",
    options: [
      { text: "true", correct: true, feedback: "✅ \"abc\".trim() produce \"abc\", por lo que \"abc\" === \"abc\" es true." },
      { text: "false", correct: false, feedback: "❌ Ambos valores son \"abc\"." },
      { text: '"abc"', correct: false, feedback: "❌ === evalúa a boolean." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación válida." },
    ],
    explanation: "Cuando no hay espacios en los extremos, `trim()` devuelve una cadena con el mismo contenido.",
  },
  {
    code: 'console.log("  ok  ".trimStart().length);',
    question: "⚠️ Caso trampa: ¿qué imprime `\"  ok  \".trimStart().length`?",
    hint: "trimStart() solo quita los 2 espacios del inicio; deja los 2 espacios del final (\"ok  \").",
    options: [
      { text: "4", correct: true, feedback: "✅ \"  ok  \".trimStart() es \"ok  \" (2 letras + 2 espacios finales = 4)." },
      { text: "2", correct: false, feedback: "❌ trimStart() no quita los espacios del final." },
      { text: "6", correct: false, feedback: "❌ Se quitaron los 2 espacios iniciales." },
      { text: "0", correct: false, feedback: "❌ Quedan 4 caracteres." },
    ],
    explanation: "A diferencia de `trim()`, `trimStart()` elimina únicamente los blancos del comienzo.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.trim(): espacios en extremos, espacios internos, inmutabilidad y trimStart/trimEnd." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que trim() no muta el string original y no altera espacios internos." };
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

function TrimChallenge() {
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
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#4ade80",
    code: 'console.log("  hola  ".trim()); // "hola"',
    role: "Centro de esta página: elimina los espacios en blanco (y otros blancos como \\n o \\t) del inicio y del final, retornando un nuevo string.",
    extremo: "LIMPIEZA DE EXTREMOS",
    accion: "RECORTA INICIO Y FIN",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  trimStart: {
    emoji: "⬅️",
    title: "trimStart()",
    desc: "quita espacios solo al inicio",
    color: "#38bdf8",
    code: 'console.log("  hola  ".trimStart()); // "hola  "',
    role: "Recorte unilateral inicial: elimina únicamente los espacios en blanco al comienzo del string.",
    extremo: "LIMPIEZA INICIAL",
    accion: "RECORTA INICIO",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trimEnd: {
    emoji: "➡️",
    title: "trimEnd()",
    desc: "quita espacios solo al final",
    color: "#fbbf24",
    code: 'console.log("  hola  ".trimEnd()); // "  hola"',
    role: "Recorte unilateral final: elimina únicamente los espacios en blanco al final del string.",
    extremo: "LIMPIEZA FINAL",
    accion: "RECORTA FINAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  toLowerCase: {
    emoji: "🔡",
    title: "toLowerCase()",
    desc: "convierte texto a minúsculas",
    color: "#c084fc",
    code: 'console.log("  USER@MAIL.COM  ".trim().toLowerCase()); // "user@mail.com"',
    role: "Compañero frecuente de normalización: se encadena con trim() para limpiar espacios externos y unificar mayúsculas/minúsculas.",
    extremo: "NORMALIZACIÓN DE TEXTO",
    accion: "TRANSFORMA A MINÚSCULA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function TrimConceptMap() {
  const [selected, setSelected] = useState("trim");

  const positions = {
    trim: { x: 330, y: 170 },
    trimStart: { x: 40, y: 20 },
    trimEnd: { x: 620, y: 20 },
    toLowerCase: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "trimConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ts", target: "trimStart", sh: "l", th: "b", label: "ambos lados vs solo inicio", color: "#38bdf8", animated: true },
    { id: "e-te", target: "trimEnd", sh: "r", th: "b", label: "ambos lados vs solo final", color: "#fbbf24" },
    { id: "e-tl", target: "toLowerCase", sh: "b", th: "t", label: "se encadena para normalizar", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "trim",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "trim" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-trim") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-trim", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.trim() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringTrimPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.trim()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.trim()</code> es un método de cadenas de texto que elimina los <strong>espacios en blanco</strong> (y otros caracteres de espacio en blanco como tabulaciones o saltos de línea) de <strong>ambos extremos</strong> de una cadena y devuelve un nuevo <code>String</code>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una función de limpieza inmutable para los bordes de un texto: quita blancos iniciales y finales, pero conserva intactos los espacios o caracteres que estén dentro del string.
        </p>
        <CodeBlock code={'const entrada = "   MINEMARKET   ";\nconsole.log(entrada.trim()); // "MINEMARKET"\nconsole.log(entrada); // "   MINEMARKET   "'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Limpiar campos de formularios, inputs de usuario o códigos pegados con espacios accidentales.</li>
          <li>Evitar fallos de validación o búsquedas causados por espacios sobrantes al principio o al final.</li>
          <li>Sanitizar cadenas de texto sin mutar la variable original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>trim()</code> recorre los extremos de la cadena (convirtiendo su receptor a string si fuera necesario) para descartar los caracteres de espacio en blanco al inicio y al final, devolviendo un nuevo string con el tramo restante y sin recibir parámetros.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p className="param-note">
              No recibe parámetros. Para eliminar blancos solo al inicio usá <code>trimStart()</code>, y solo al final usá <code>trimEnd()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena sin blancos en los extremos; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí textos con espacios, tabs o saltos de línea para ver qué caracteres se recortan y cuáles quedan intactos.
        </p>
        <TrimSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <TrimExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <TrimMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar inputs evitando campos vacíos con solo espacios</h4>
            <CodeBlock code={'const nombre = "    ";\nconst limpio = nombre.trim();\nconsole.log(limpio.length === 0); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Normalizar cadenas combinando trim() y toLowerCase()</h4>
            <CodeBlock code={'const emailRaw = "  Alumno@Cibertec.edu.pe  ";\nconst emailNormalizado = emailRaw.trim().toLowerCase();\nconsole.log(emailNormalizado); // "alumno@cibertec.edu.pe"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que limpie espacios en el medio</h4>
            <CodeBlock code={'const frase = "  a   b  ";\nconsole.log(frase.trim()); // "a   b" (los espacios entre a y b siguen ahí)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que elimina espacios internos</strong>
              <code>trim()</code> solo quita espacios en blanco de los extremos; no altera espacios entre palabras.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar guardar el string retornado</strong>
              Como los strings son inmutables, <code>trim()</code> devuelve un nuevo string y no modifica la variable original.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre null o undefined</strong>
              Invocar <code>.trim()</code> sobre <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
        </div>

        <TrimChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Formularios y búsquedas:</strong> limpiar entradas de texto antes de validar longitudes o consultar una API.</li>
          <li><Briefcase size={14} /> <strong>Lectura de códigos o identificadores:</strong> eliminar espacios accidentales al copiar y pegar SKUs o correos.</li>
          <li><Briefcase size={14} /> <strong>Preprocesamiento de archivos o líneas de texto:</strong> quitar saltos de línea o espacios sobrantes en los bordes.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <TrimConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>trim()</code> es como <strong>recortar los bordes sobrantes de una hoja de papel</strong> dejando intacto todo lo que está escrito en el centro.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/trim" target="_blank" rel="noreferrer">
              String.prototype.trim()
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
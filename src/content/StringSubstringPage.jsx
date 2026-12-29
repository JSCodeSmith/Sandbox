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
import "./StringSubstringPage.css";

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
function SubstringFlowNode({ data }) {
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

function SubstringConceptNode({ data }) {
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

const nodeTypes = { substringFlow: SubstringFlowNode, substringConcept: SubstringConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function normalizeIndex(raw, len) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") return 0;
  const num = Number(trimmed);
  if (Number.isNaN(num)) return 0;
  const trunc = Math.trunc(num);
  if (trunc < 0) return 0;
  if (trunc > len) return len;
  return trunc;
}

function computeSubstring(rawStr, rawStart, rawEnd) {
  const base = String(rawStr);
  const len = base.length;

  let start = normalizeIndex(rawStart, len);
  const endTrim = String(rawEnd ?? "").trim();
  const hasEnd = endTrim !== "";
  let end = hasEnd ? normalizeIndex(rawEnd, len) : len;

  const swapped = hasEnd && start > end;
  if (swapped) {
    const tmp = start;
    start = end;
    end = tmp;
  }

  const result = hasEnd ? base.substring(start, end) : base.substring(start);

  return {
    base,
    len,
    start,
    end,
    hasEnd,
    swapped,
    result,
    reason: swapped
      ? `indexStart > indexEnd: substring() intercambia los límites y extrae desde ${start} hasta ${end} (sin incluir ${end}) → "${result}".`
      : `Extrae desde el índice ${start} hasta ${end} (sin incluir ${end}) → "${result}".`,
  };
}

function StringSubstringSimulator() {
  const [textInput, setTextInput] = useState("JavaScript");
  const [startInput, setStartInput] = useState("0");
  const [endInput, setEndInput] = useState("4");

  const evalState = computeSubstring(textInput, startInput, endInput);

  const applyPreset = (txt, st, en) => {
    setTextInput(txt);
    setStartInput(String(st));
    setEndInput(en === undefined ? "" : String(en));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "JavaScript" && startInput === "0" && endInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", 0, 4)}
          >
            (0, 4) → "Java"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JavaScript" && startInput === "4" && endInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", 4, 0)}
          >
            Invertidos (4, 0) → "Java"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JavaScript" && startInput === "-3" && endInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", -3, 4)}
          >
            Negativo -3 → 0
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JavaScript" && startInput === "4" && endInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", 4, undefined)}
          >
            Sin indexEnd (4)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> (longitud {evalState.len}) · Rango efectivo: <code>[{evalState.start}, {evalState.end})</code>
          </div>

          <div className="sub-chars-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((ch, idx) => {
                const inRange = idx >= evalState.start && idx < evalState.end;
                return (
                  <div
                    key={idx}
                    className={`sub-char-cell ${inRange ? "in-range" : ""}`}
                  >
                    {idx === evalState.start && inRange && <span className="fe-step-badge">inicio</span>}
                    <span className="sub-char-idx">{idx}</span>
                    <span className="sub-char-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="sub-controls-bar">
            <label className="muted" htmlFor="sub-str"><code>str</code>:</label>
            <input
              id="sub-str"
              type="text"
              className="sub-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="sub-start"><code>indexStart</code>:</label>
            <input
              id="sub-start"
              type="number"
              className="sub-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
            <label className="muted" htmlFor="sub-end"><code>indexEnd</code>:</label>
            <input
              id="sub-end"
              type="number"
              placeholder="opc."
              className="sub-num-input"
              value={endInput}
              onChange={(e) => setEndInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Subcadena retornada por substring()</div>
          <div className="pop-return-value">
            "{evalState.result}"
          </div>
          <div className="pop-return-type">
            Incluye <code>indexStart</code> y excluye <code>indexEnd</code>; nunca muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("JavaScript", 0, 4)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <motion.span key={String(evalState.result.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.result.length}
          </motion.span>
          <span className="state-desc">Caracteres extraídos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">límites</span>
          <span className="state-value">{evalState.start}..{evalState.end}</span>
          <span className="state-desc">Fin no incluido.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">intercambio</span>
          <span className="state-value state-badge sub-ok">
            {evalState.swapped ? "🔄 INVERTIDOS" : "🟢 DIRECTO"}
          </span>
          <span className="state-desc">{evalState.swapped ? "start > end intercambiados." : "Orden normal."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar indexStart e indexEnd", line: "// Convierte a entero, clampea en [0, length] (negativos pasan a 0)" },
  { tag: "paso 2 · intercambiar si start > end", line: "// Si indexStart es mayor que indexEnd, intercambia ambos valores" },
  { tag: "paso 3 · copiar tramo [start, end)", line: "// Toma caracteres desde start hasta end - 1 sin mutar el string original" },
  { tag: "paso 4 · retornar nuevo string", line: "return subStr; // original permanece intacto" },
];

function StringSubstringExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["su1", "su2", "su3", "su4"];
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
      id: "su1", type: "substringFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CLAMPEAR ÍNDICES", title: "Ajustar a [0, length]", desc: "Negativos o NaN se vuelven 0", color: "#38bdf8", state: stateOf("su1") },
    },
    {
      id: "su2", type: "substringFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · ORDENAR LÍMITES", title: "Si start > end, intercambiar", desc: "Asegura rango ascendente", color: "#fbbf24", state: stateOf("su2") },
    },
    {
      id: "su3", type: "substringFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EXTRAER TRAMO", title: "Copiar desde start hasta end", desc: "Excluye el índice end", color: "#4ade80", state: stateOf("su3") },
    },
    {
      id: "su4", type: "substringFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return subStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("su4") },
    },
  ];

  const edges = [
    ["su1", "su2", "índices en [0, len]"],
    ["su2", "su3", "rango [start, end)"],
    ["su3", "su4", "subcadena extraída"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#4ade80" : done ? "#38bdf8" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.substring()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera substring()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · substring() retorna una nueva subcadena sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringSubstringMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "RestauranteDB";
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : 'Ejecutar "RestauranteDB".substring(0, 10)'}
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
          <span className="mut-arrow-label">substring(0, 10)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✂️ NUEVA SUBCADENA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '"Restaurante"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "RestauranteDB".substring(0, 10) para ver la extracción.'}
        {phase === "running" && "⚙️ Extrayendo caracteres desde 0 hasta 10..."}
        {phase === "done" && '✅ El string original sigue siendo "RestauranteDB" y substring(0, 10) devolvió "Restaurante".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Programacion".substring(0, 7));',
    question: "¿Qué devuelve `\"Programacion\".substring(0, 7)`?",
    hint: "Incluye el índice 0 y excluye el índice 7 (índices 0 a 6).",
    options: [
      { text: '"Program"', correct: true, feedback: "✅ Índices 0..6 de \"Programacion\" forman \"Program\"." },
      { text: '"Programa"', correct: false, feedback: "❌ \"a\" está en el índice 7 y indexEnd no se incluye." },
      { text: '"rograma"', correct: false, feedback: "❌ Empieza en el índice 0 (\"P\")." },
      { text: '"Programacion"', correct: false, feedback: "❌ Se detiene antes del índice 7." },
    ],
    explanation: "`substring(0, 7)` extrae desde el índice `0` hasta antes del índice `7` (`\"Program\"`).",
  },
  {
    code: 'console.log("HolaMundo".substring(4));',
    question: "¿Qué devuelve `\"HolaMundo\".substring(4)` al omitir `indexEnd`?",
    hint: "Si se omite indexEnd, extrae hasta el final del string.",
    options: [
      { text: '"Mundo"', correct: true, feedback: "✅ Desde el índice 4 hasta el final devuelve \"Mundo\"." },
      { text: '"Hola"', correct: false, feedback: "❌ \"Hola\" ocupa los índices 0..3." },
      { text: '"undo"', correct: false, feedback: "❌ El índice 4 es 'M', no 'u'." },
      { text: '""', correct: false, feedback: "❌ Hay caracteres desde el índice 4 en adelante." },
    ],
    explanation: "Sin `indexEnd`, `substring(4)` toma desde el índice `4` hasta el final de la cadena.",
  },
  {
    code: 'console.log("abcdef".substring(4, 1));',
    question: "⚠️ Caso trampa: `indexStart` (4) es mayor que `indexEnd` (1). ¿Qué devuelve `\"abcdef\".substring(4, 1)`?",
    hint: "A diferencia de slice(4, 1) que devuelve \"\", substring() intercambia los argumentos y extrae (1, 4).",
    options: [
      { text: '"bcd"', correct: true, feedback: "✅ substring() intercambia 4 y 1 → substring(1, 4) → \"bcd\"." },
      { text: '"" (string vacío)', correct: false, feedback: "❌ \"\" es lo que devuelve slice(4, 1); substring() intercambia los índices." },
      { text: '"ef"', correct: false, feedback: "❌ No toma desde el índice 4 hasta el final." },
      { text: '"dcb"', correct: false, feedback: "❌ No invierte el orden de los caracteres, solo intercambia los límites." },
    ],
    explanation: "Cuando `indexStart > indexEnd`, `substring()` intercambia ambos argumentos antes de extraer.",
  },
  {
    code: 'console.log("abcdef".substring(-2, 3));',
    question: "⚠️ Caso trampa: `indexStart` es negativo (`-2`). ¿Qué devuelve `\"abcdef\".substring(-2, 3)`?",
    hint: "A diferencia de slice(-2, 3), substring() trata cualquier número negativo como 0.",
    options: [
      { text: '"abc"', correct: true, feedback: "✅ -2 se clampea a 0 → substring(0, 3) → \"abc\"." },
      { text: '"ef"', correct: false, feedback: "❌ substring() no cuenta desde el final con negativos; los convierte en 0." },
      { text: '""', correct: false, feedback: "❌ El rango efectivo es [0, 3), que devuelve \"abc\"." },
      { text: '"bc"', correct: false, feedback: "❌ Empieza en 0, no en 1." },
    ],
    explanation: "En `substring()`, cualquier argumento negativo se trata como `0`.",
  },
  {
    code: 'let s = "JavaScript";\ns.substring(0, 4);\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.substring(0, 4)` sin reasignar. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"JavaScript"', correct: true, feedback: "✅ s no cambia; sigue siendo \"JavaScript\"." },
      { text: '"Java"', correct: false, feedback: "❌ \"Java\" es el valor retornado, no muta s." },
      { text: '"Script"', correct: false, feedback: "❌ s conserva su valor original." },
      { text: "undefined", correct: false, feedback: "❌ s sigue valiendo \"JavaScript\"." },
    ],
    explanation: "`substring()` devuelve una nueva cadena y no modifica el string original.",
  },
  {
    code: 'console.log("abc".substring(2, 2));',
    question: "¿Qué devuelve `\"abc\".substring(2, 2)` cuando `indexStart === indexEnd`?",
    hint: "Si los límites son iguales, no hay caracteres entre ambos.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Con inicio y fin iguales (2 y 2), devuelve \"\"." },
      { text: '"c"', correct: false, feedback: "❌ indexEnd no se incluye; el rango es vacío." },
      { text: '"b"', correct: false, feedback: "❌ Devuelve string vacío \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Cuando `indexStart` e `indexEnd` son iguales, `substring()` retorna `\"\"`.",
  },
  {
    code: 'console.log("hola".substring(0, 99));',
    question: "¿Qué devuelve `\"hola\".substring(0, 99)` cuando `indexEnd` supera la longitud del string?",
    hint: "Los índices mayores a str.length se ajustan a str.length.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ 99 se ajusta a la longitud (4) y devuelve \"hola\"." },
      { text: '""', correct: false, feedback: "❌ No falla ni devuelve vacío; extrae hasta el final." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"hola\"." },
      { text: "RangeError", correct: false, feedback: "❌ substring() no lanza RangeError por índices grandes." },
    ],
    explanation: "`substring()` clampea los índices que superan `str.length` al valor de `str.length`.",
  },
  {
    code: 'console.log("abcdef".substring(1, 5).length);',
    question: "¿Cuál es la longitud del resultado de `\"abcdef\".substring(1, 5)`?",
    hint: "La longitud de substring(start, end) cuando start <= end es end - start (5 - 1 = 4).",
    options: [
      { text: "4", correct: true, feedback: "✅ \"bcde\" tiene 4 caracteres (5 - 1 = 4)." },
      { text: "5", correct: false, feedback: "❌ El índice 5 no se incluye; son 4 caracteres." },
      { text: "3", correct: false, feedback: "❌ 5 - 1 = 4." },
      { text: "6", correct: false, feedback: "❌ Extrae solo 4 caracteres." },
    ],
    explanation: "Extrae los índices `1, 2, 3, 4` (`\"bcde\"`), cuya longitud es `4`.",
  },
  {
    code: 'console.log(typeof "12345".substring(1, 3));',
    question: "¿Qué tipo devuelve `typeof \"12345\".substring(1, 3)`?",
    hint: "Siempre devuelve un string primitivo.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado siempre es de tipo \"string\"." },
      { text: '"number"', correct: false, feedback: "❌ Aunque el texto sea \"23\", substring() devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "`substring()` siempre retorna un `string`.",
  },
  {
    code: 'console.log("".substring(0, 3));',
    question: "¿Qué devuelve `\"\".substring(0, 3)` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene caracteres para extraer.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" siempre devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "En una cadena vacía, `substring()` devuelve `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.substring(): rangos [start, end), negativos a 0, intercambio y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que substring() excluye indexEnd, trata negativos como 0 e intercambia si start > end." };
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

function StringSubstringChallenge() {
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
  substring: {
    emoji: "✂️",
    title: "substring()",
    desc: "extrae entre indexStart e indexEnd (negativos → 0, invierte si start > end)",
    color: "#4ade80",
    code: 'console.log("JavaScript".substring(0, 4)); // "Java"',
    role: "Centro de esta página: devuelve un nuevo string con los caracteres entre indexStart e indexEnd (sin incluir indexEnd), tratando negativos como 0 e intercambiando si start > end.",
    extremo: "SUBCADENA POR LÍMITES",
    accion: "EXTRAE [START, END)",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(k)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae por índices con soporte para negativos desde el final",
    color: "#38bdf8",
    code: 'console.log("JavaScript".slice(-6)); // "Script"',
    role: "Negativos desde el final: slice() acepta índices negativos contando desde el final y no intercambia argumentos si start > end.",
    extremo: "CORTE CON NEGATIVOS",
    accion: "EXTRAE POR ÍNDICE +/-",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
  substr: {
    emoji: "📏",
    title: "substr()",
    desc: "método en desuso basado en inicio y longitud",
    color: "#fbbf24",
    code: '// En desuso: "JavaScript".substr(0, 4)',
    role: "Inicio + longitud (en desuso): substr() recibía longitud como segundo argumento; está marcado como legacy/deprecated y se prefiere substring() o slice().",
    extremo: "INICIO + LONGITUD (LEGACY)",
    accion: "CORTA POR CANTIDAD",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "busca el índice donde empieza una subcadena",
    color: "#c084fc",
    code: 'console.log("JavaScript".indexOf("Script")); // 4',
    role: "Ubicar antes de cortar: indexOf() suele usarse para encontrar el índice inicial o final que luego se pasa a substring().",
    extremo: "BÚSQUEDA DE POSICIÓN",
    accion: "DEVUELVE ÍNDICE",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function StringSubstringConceptMap() {
  const [selected, setSelected] = useState("substring");

  const positions = {
    substring: { x: 330, y: 170 },
    slice: { x: 40, y: 20 },
    substr: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "substringConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sl", target: "slice", sh: "l", th: "b", label: "negativos a 0 vs desde el final", color: "#38bdf8", animated: true },
    { id: "e-sb", target: "substr", sh: "r", th: "b", label: "índice fin vs longitud (legacy)", color: "#fbbf24" },
    { id: "e-io", target: "indexOf", sh: "b", th: "t", label: "extraer tramo vs ubicar índice", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "substring",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "substring" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-substring") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-substring", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.substring() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringSubstringPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.substring()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.substring()</code> es un método de cadenas de texto que devuelve la parte de la cadena desde el índice inicial (<code>indexStart</code>) hasta antes del índice final (<code>indexEnd</code>), o hasta el final de la cadena si se omite <code>indexEnd</code>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método estándar para extraer una subcadena delimitada por dos posiciones de índice (con <code>indexEnd</code> excluido), normalizando valores negativos o fuera de rango a los extremos válidos y ordenando los límites si <code>indexStart &gt; indexEnd</code>.
        </p>
        <CodeBlock code={'const frase = "Hola mundo";\nconsole.log(frase.substring(0, 4)); // "Hola"\nconsole.log(frase.substring(5)); // "mundo"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer un prefijo, sufijo o segmento intermedio de un string conociendo sus índices.</li>
          <li>Recortar texto a partir de una posición calculada (por ejemplo, tras un <code>indexOf()</code>).</li>
          <li>Obtener subcadenas de forma inmutable sin alterar la cadena de origen.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>substring(indexStart, indexEnd)</code> convierte ambos argumentos a enteros y los ajusta al rango <code>[0, str.length]</code> (los números negativos o <code>NaN</code> se convierten en <code>0</code>). Si <code>indexStart &gt; indexEnd</code>, intercambia ambos valores antes de extraer desde <code>indexStart</code> hasta <code>indexEnd</code> (sin incluir <code>indexEnd</code>). Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>indexStart</code>: índice del primer carácter incluido en la subcadena (si es negativo o <code>NaN</code>, se trata como <code>0</code>).</li>
              <li><code>indexEnd</code> (opcional): índice antes del cual termina la extracción (no incluido; si se omite, va hasta <code>str.length</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nueva subcadena)</p>
            <p className="param-note">
              Devuelve una nueva cadena con los caracteres extraídos; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá valores de <code>indexStart</code> e <code>indexEnd</code> (positivos, negativos, mayores a la longitud o invertidos) para ver cómo recorta <code>substring()</code>.
        </p>
        <StringSubstringSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringSubstringExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringSubstringMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer un rango [start, end)</h4>
            <CodeBlock code={'console.log("JavaScript".substring(0, 4)); // "Java"'} />
          </div>
          <div className="example-item">
            <h4>2. Extraer desde un índice hasta el final</h4>
            <CodeBlock code={'console.log("JavaScript".substring(4)); // "Script"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que substring(-2) cuente desde el final como slice(-2)</h4>
            <CodeBlock code={'// "JavaScript".substring(-2) → "JavaScript" (-2 se vuelve 0; usá slice(-2) para los últimos 2 chars)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar números negativos esperando indexación desde el final</strong>
              <code>substring()</code> convierte negativos en <code>0</code>; para contar desde el final usá <code>slice()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que indexEnd no se incluye</strong>
              <code>substring(0, 3)</code> toma los índices <code>0</code>, <code>1</code> y <code>2</code> (3 caracteres).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No notar que start &gt; end intercambia los argumentos</strong>
              <code>substring(4, 1)</code> se comporta como <code>substring(1, 4)</code>, a diferencia de <code>slice(4, 1)</code> que retorna <code>""</code>.
            </div>
          </div>
        </div>

        <StringSubstringChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Extracción de segmentos por posición:</strong> obtener códigos, prefijos o partes fijas de identificadores y cadenas.</li>
          <li><Briefcase size={14} /> <strong>Corte combinado con búsquedas:</strong> extraer antes o después de un delimitador encontrado con <code>indexOf()</code>.</li>
          <li><Briefcase size={14} /> <strong>Formateo y vistas previas de texto:</strong> generar resúmenes o fragmentos sin alterar la cadena original.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringSubstringConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>substring(inicio, fin)</code> es como <strong>marcar dos posiciones en una regla y copiar el tramo entre ellas</strong> (sin incluir la marca final), dejando intacta la regla original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/substring" target="_blank" rel="noreferrer">
              String.prototype.substring()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/slice" target="_blank" rel="noreferrer">
              String.prototype.slice()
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
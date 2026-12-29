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
import "./StringSlicePage.css";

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
function SliceFlowNode({ data }) {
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

function SliceConceptNode({ data }) {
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

const nodeTypes = { sliceFlow: SliceFlowNode, sliceConcept: SliceConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function resolveSliceIndex(raw, len, fallbackWhenEmpty) {
  const trimmed = String(raw ?? "").trim();
  if (trimmed === "") return fallbackWhenEmpty;
  const num = Number(trimmed);
  if (Number.isNaN(num)) return 0;
  const trunc = Math.trunc(num);
  if (trunc < 0) return Math.max(len + trunc, 0);
  return Math.min(trunc, len);
}

function computeSlice(rawStr, rawStart, rawEnd) {
  const base = String(rawStr);
  const len = base.length;

  const start = resolveSliceIndex(rawStart, len, 0);
  const hasEnd = String(rawEnd ?? "").trim() !== "";
  const end = resolveSliceIndex(rawEnd, len, len);

  const result = hasEnd ? base.slice(start, end) : base.slice(start);
  const emptyRange = start >= end;

  return {
    base,
    len,
    start,
    end,
    hasEnd,
    emptyRange,
    result,
    reason: emptyRange
      ? `Índice de inicio (${start}) >= índice de fin (${end}): slice() no intercambia límites y retorna ""`
      : `Extrae desde el índice ${start} hasta antes de ${end} → "${result}" (no muta el string original).`,
  };
}

function StringSliceSimulator() {
  const [textInput, setTextInput] = useState("MineMarket");
  const [startInput, setStartInput] = useState("-6");
  const [endInput, setEndInput] = useState("");

  const evalState = computeSlice(textInput, startInput, endInput);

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
            className={`fe-pill-btn ${textInput === "MineMarket" && startInput === "-6" && endInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("MineMarket", -6, undefined)}
          >
            (-6) → "Market"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "MineMarket" && startInput === "0" && endInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("MineMarket", 0, 4)}
          >
            (0, 4) → "Mine"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "MineMarket" && startInput === "6" && endInput === "2" ? "active" : ""}`}
            onClick={() => applyPreset("MineMarket", 6, 2)}
          >
            start &gt; end (6, 2) → ""
          </button>
          <button
            className={`fe-pill-btn ${textInput === "MineMarket" && startInput === "1" && endInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("MineMarket", 1, -1)}
          >
            (1, -1) sin extremos
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> (longitud {evalState.len}) · Índices resueltos: <code>[{evalState.start}, {evalState.end})</code>
          </div>

          <div className="sl-chars-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((ch, idx) => {
                const inRange = idx >= evalState.start && idx < evalState.end;
                return (
                  <div
                    key={idx}
                    className={`sl-char-cell ${inRange ? "in-range" : ""}`}
                  >
                    {idx === evalState.start && inRange && <span className="fe-step-badge">inicio</span>}
                    <span className="sl-char-idx">{idx}</span>
                    <span className="sl-char-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="sl-controls-bar">
            <label className="muted" htmlFor="sl-str"><code>str</code>:</label>
            <input
              id="sl-str"
              type="text"
              className="sl-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="sl-start"><code>indexStart</code>:</label>
            <input
              id="sl-start"
              type="number"
              className="sl-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
            <label className="muted" htmlFor="sl-end"><code>indexEnd</code>:</label>
            <input
              id="sl-end"
              type="number"
              placeholder="opc."
              className="sl-num-input"
              value={endInput}
              onChange={(e) => setEndInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Subcadena retornada por slice()</div>
          <div className="pop-return-value">
            "{evalState.result}"
          </div>
          <div className="pop-return-type">
            Incluye <code>indexStart</code> y excluye <code>indexEnd</code>; soporta índices negativos desde el final.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("MineMarket", -6, undefined)}>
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
          <span className="state-label">índices</span>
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
          <span className="state-value state-badge sl-ok">
            {evalState.emptyRange ? "∅ VACÍO" : "🟢 DIRECTO"}
          </span>
          <span className="state-desc">{evalState.emptyRange ? "No invierte start y end." : "Rango válido."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · resolver indexStart", line: "// Si es negativo, suma str.length (mínimo 0); si supera length, toma length" },
  { tag: "paso 2 · resolver indexEnd", line: "// Si se omite, toma str.length; si es negativo, suma str.length" },
  { tag: "paso 3 · copiar tramo [start, end)", line: "// Si start >= end devuelve ''; si no, copia hasta end - 1 sin mutar el original" },
  { tag: "paso 4 · retornar nuevo string", line: "return slicedStr; // original permanece intacto" },
];

function StringSliceExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sl1", "sl2", "sl3", "sl4"];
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
      id: "sl1", type: "sliceFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · RESOLVER INICIO", title: "Calcular indexStart", desc: "Negativos cuentan desde el final", color: "#38bdf8", state: stateOf("sl1") },
    },
    {
      id: "sl2", type: "sliceFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · RESOLVER FIN", title: "Calcular indexEnd", desc: "Por defecto es str.length", color: "#fbbf24", state: stateOf("sl2") },
    },
    {
      id: "sl3", type: "sliceFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EXTRAER TRAMO", title: "Copiar [start, end)", desc: "No invierte si start >= end", color: "#4ade80", state: stateOf("sl3") },
    },
    {
      id: "sl4", type: "sliceFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return slicedStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("sl4") },
    },
  ];

  const edges = [
    ["sl1", "sl2", "inicio resuelto"],
    ["sl2", "sl3", "rango [start, end)"],
    ["sl3", "sl4", "subcadena lista"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.slice()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera slice()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · slice() retorna una nueva subcadena sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringSliceMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "forge_agent.py";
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : 'Ejecutar "forge_agent.py".slice(-3)'}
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
          <span className="mut-arrow-label">slice(-3)</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '".py"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "forge_agent.py".slice(-3) para ver la extracción.'}
        {phase === "running" && "⚙️ Extrayendo los últimos 3 caracteres..."}
        {phase === "done" && '✅ El string original sigue siendo "forge_agent.py" y slice(-3) devolvió ".py".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("JavaScript".slice(0, 4));',
    question: "¿Qué devuelve `\"JavaScript\".slice(0, 4)`?",
    hint: "Incluye el índice 0 y excluye el índice 4 (índices 0, 1, 2, 3).",
    options: [
      { text: '"Java"', correct: true, feedback: "✅ Índices 0..3 de \"JavaScript\" forman \"Java\"." },
      { text: '"JavaS"', correct: false, feedback: "❌ \"S\" está en el índice 4 y indexEnd no se incluye." },
      { text: '"ava"', correct: false, feedback: "❌ Empieza en el índice 0 (\"J\")." },
      { text: '"JavaScript"', correct: false, feedback: "❌ Se detiene antes del índice 4." },
    ],
    explanation: "`slice(0, 4)` devuelve `\"Java\"` (índices `0` a `3`).",
  },
  {
    code: 'console.log("archivo.txt".slice(-4));',
    question: "¿Qué devuelve `\"archivo.txt\".slice(-4)` con un índice inicial negativo?",
    hint: "Un índice negativo cuenta desde el final de la cadena (-4 toma los últimos 4 caracteres).",
    options: [
      { text: '".txt"', correct: true, feedback: "✅ Los últimos 4 caracteres de \"archivo.txt\" son \".txt\"." },
      { text: '"txt"', correct: false, feedback: "❌ Incluye el punto: son 4 caracteres desde el final (\".txt\")." },
      { text: '"arch"', correct: false, feedback: "❌ -4 cuenta desde el final, no desde el inicio." },
      { text: '""', correct: false, feedback: "❌ slice() soporta índices negativos." },
    ],
    explanation: "`slice(-4)` extrae desde 4 posiciones antes del final hasta el final: `\"txt\"` con su punto (`\".txt\"`).",
  },
  {
    code: 'console.log("abcdef".slice(4, 1));',
    question: "⚠️ Caso trampa: `indexStart` (4) es mayor que `indexEnd` (1). ¿Qué devuelve `\"abcdef\".slice(4, 1)`?",
    hint: "A diferencia de substring(4, 1), slice() NO intercambia los índices si indexStart > indexEnd.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Cuando start > end, slice() devuelve \"\" sin intercambiar límites." },
      { text: '"bcd"', correct: false, feedback: "❌ \"bcd\" es lo que devuelve substring(4, 1); slice() no intercambia argumentos." },
      { text: '"ef"', correct: false, feedback: "❌ Hay un indexEnd (1) especificado." },
      { text: '"dcb"', correct: false, feedback: "❌ slice() no invierte caracteres." },
    ],
    explanation: "En `slice()`, si `indexStart` apunta después de `indexEnd`, retorna un string vacío `\"\"`.",
  },
  {
    code: 'console.log("abcdef".slice(1, -1));',
    question: "¿Qué devuelve `\"abcdef\".slice(1, -1)`?",
    hint: "Empieza en el índice 1 (\"b\") y termina antes del último carácter (índice -1).",
    options: [
      { text: '"bcde"', correct: true, feedback: "✅ Desde índice 1 hasta un carácter antes del final da \"bcde\"." },
      { text: '"abcdef"', correct: false, feedback: "❌ Recorta el primer y el último carácter." },
      { text: '"bcd"', correct: false, feedback: "❌ El índice -1 excluye solo el último carácter (\"f\")." },
      { text: '""', correct: false, feedback: "❌ Hay caracteres entre los índices 1 y length - 1." },
    ],
    explanation: "`slice(1, -1)` extrae desde el índice `1` hasta el penúltimo carácter (`\"bcde\"`).",
  },
  {
    code: 'let s = "backend";\ns.slice(0, 4);\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.slice(0, 4)` sin reasignar. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"backend"', correct: true, feedback: "✅ s no se muta; sigue valiendo \"backend\"." },
      { text: '"back"', correct: false, feedback: "❌ \"back\" es el valor retornado, no modifica s." },
      { text: '"end"', correct: false, feedback: "❌ s conserva su valor original." },
      { text: "undefined", correct: false, feedback: "❌ s sigue siendo \"backend\"." },
    ],
    explanation: "`slice()` devuelve un nuevo string sin modificar la cadena original.",
  },
  {
    code: 'console.log("Hola".slice(2));',
    question: "¿Qué devuelve `\"Hola\".slice(2)` omitiendo `indexEnd`?",
    hint: "Si no se pasa indexEnd, extrae hasta el final del string.",
    options: [
      { text: '"la"', correct: true, feedback: "✅ Desde el índice 2 hasta el final es \"la\"." },
      { text: '"Ho"', correct: false, feedback: "❌ \"Ho\" ocupa los índices 0 y 1." },
      { text: '"a"', correct: false, feedback: "❌ El índice 2 es 'l', por lo que toma \"la\"." },
      { text: '""', correct: false, feedback: "❌ Quedan caracteres desde el índice 2." },
    ],
    explanation: "Sin `indexEnd`, `slice(2)` extrae desde el índice `2` hasta el final (`\"la\"`).",
  },
  {
    code: 'console.log("abc".slice(1, 1));',
    question: "¿Qué devuelve `\"abc\".slice(1, 1)`?",
    hint: "Si indexStart === indexEnd, el rango extraído está vacío.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Con límites iguales devuelve \"\"." },
      { text: '"b"', correct: false, feedback: "❌ indexEnd no se incluye." },
      { text: '"bc"', correct: false, feedback: "❌ El rango es vacío." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Cuando `indexStart` e `indexEnd` coinciden, `slice()` retorna `\"\"`.",
  },
  {
    code: 'console.log("hola".slice(0, 50).length);',
    question: "¿Cuál es la longitud de `\"hola\".slice(0, 50)`?",
    hint: "Un indexEnd mayor a str.length se ajusta a str.length (4).",
    options: [
      { text: "4", correct: true, feedback: "✅ \"hola\" tiene 4 caracteres; 50 se ajusta al final." },
      { text: "50", correct: false, feedback: "❌ No rellena con caracteres extra." },
      { text: "0", correct: false, feedback: "❌ Extrae todo \"hola\"." },
      { text: "5", correct: false, feedback: "❌ \"hola\" mide 4." },
    ],
    explanation: "`slice(0, 50)` devuelve `\"hola\"`, cuya longitud es `4`.",
  },
  {
    code: 'console.log(typeof "1234".slice(0, 2));',
    question: "¿Qué tipo devuelve `typeof \"1234\".slice(0, 2)`?",
    hint: "Siempre retorna un string primitivo.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado es de tipo \"string\"." },
      { text: '"number"', correct: false, feedback: "❌ slice() sobre un string siempre devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "`String.prototype.slice()` siempre devuelve un `string`.",
  },
  {
    code: 'console.log("".slice(0, 2));',
    question: "¿Qué devuelve `\"\".slice(0, 2)` sobre un string vacío?",
    hint: "Un string vacío devuelve un string vacío.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "false", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "En una cadena vacía, `slice()` devuelve `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.slice(): índices negativos, rangos [start, end), inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que slice() excluye indexEnd, acepta negativos desde el final y no intercambia si start > end." };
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

function StringSliceChallenge() {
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
  slice: {
    emoji: "✂️",
    title: "slice()",
    desc: "extrae entre indexStart e indexEnd con soporte para negativos desde el final",
    color: "#38bdf8",
    code: 'console.log("JavaScript".slice(-6)); // "Script"',
    role: "Centro de esta página: devuelve un nuevo string con los caracteres entre indexStart e indexEnd (sin incluir indexEnd), aceptando índices negativos desde el final sin mutar el original.",
    extremo: "CORTE POR ÍNDICE +/-",
    accion: "EXTRAE [START, END)",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(k)",
  },
  substring: {
    emoji: "📐",
    title: "substring()",
    desc: "negativos pasan a 0 e intercambia límites si start > end",
    color: "#4ade80",
    code: 'console.log("JavaScript".substring(4, 0)); // "Java"',
    role: "Límites sin negativos desde el final: substring() trata negativos como 0 e intercambia start y end si start > end; slice() no invierte y acepta negativos desde el final.",
    extremo: "SUBCADENA CON INTERCAMBIO",
    accion: "EXTRAE ENTRE LÍMITES",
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
    role: "Inicio + longitud (en desuso): substr() usaba longitud como segundo parámetro; está marcado como legacy y se recomienda usar slice() o substring().",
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
    role: "Ubicar posición antes de cortar: indexOf() devuelve el índice de inicio de una coincidencia para pasarlo luego a slice().",
    extremo: "BÚSQUEDA DE ÍNDICE",
    accion: "DEVUELVE POSICIÓN",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function StringSliceConceptMap() {
  const [selected, setSelected] = useState("slice");

  const positions = {
    slice: { x: 330, y: 170 },
    substring: { x: 40, y: 20 },
    substr: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "sliceConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-su", target: "substring", sh: "l", th: "b", label: "negativos desde el final vs a 0", color: "#4ade80", animated: true },
    { id: "e-sb", target: "substr", sh: "r", th: "b", label: "índice fin vs longitud (legacy)", color: "#fbbf24" },
    { id: "e-io", target: "indexOf", sh: "b", th: "t", label: "extraer tramo vs ubicar índice", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "slice",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "slice" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-slice") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-slice", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.slice() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringSlicePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.slice()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.slice()</code> es un método de cadenas de texto que extrae una sección de la cadena desde <code>indexStart</code> hasta antes de <code>indexEnd</code> (o hasta el final si se omite <code>indexEnd</code>) y devuelve una nueva cadena sin modificar la original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método estándar y más flexible para obtener subcadenas por índice, ya que admite índices negativos contando desde el final de la cadena y nunca altera el string original.
        </p>
        <CodeBlock code={'const ruta = "api/v1/productos";\nconsole.log(ruta.slice(0, 6)); // "api/v1"\nconsole.log(ruta.slice(-9)); // "productos"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer fragmentos de texto usando índices positivos o negativos desde el final.</li>
          <li>Obtener extensiones, sufijos o prefijos de rutas, códigos o cadenas.</li>
          <li>Crear nuevas subcadenas de forma inmutable sin modificar el texto original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>slice(indexStart, indexEnd)</code> convierte los índices a enteros y resuelve los negativos sumando <code>str.length</code> (limitados a <code>[0, str.length]</code>). Si se omite <code>indexEnd</code>, toma hasta <code>str.length</code>. Copia los caracteres en <code>[start, end)</code> (excluyendo <code>indexEnd</code>) y devuelve un nuevo <code>String</code> sin mutar el original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>indexStart</code>: índice inicial (si es negativo, se calcula como <code>Math.max(str.length + indexStart, 0)</code>).</li>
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
          Probá índices positivos, negativos o invertidos para ver cómo resuelve los rangos <code>String.prototype.slice()</code>.
        </p>
        <StringSliceSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringSliceExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringSliceMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer un rango [start, end)</h4>
            <CodeBlock code={'console.log("MineMarket".slice(0, 4)); // "Mine"'} />
          </div>
          <div className="example-item">
            <h4>2. Extraer desde el final con índice negativo</h4>
            <CodeBlock code={'console.log("MineMarket".slice(-6)); // "Market"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que slice(5, 2) intercambie límites como substring()</h4>
            <CodeBlock code={'// "abcdef".slice(5, 2) → "" (slice() no invierte argumentos cuando indexStart > indexEnd)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que indexEnd no se incluye</strong>
              <code>slice(0, 3)</code> devuelve los índices <code>0</code>, <code>1</code> y <code>2</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir slice(a, b) con substring(a, b) cuando a &gt; b</strong>
              <code>slice()</code> devuelve <code>""</code> si el inicio supera al fin; <code>substring()</code> intercambia los valores.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que slice() muta el string original</strong>
              Siempre retorna un nuevo string; la cadena original permanece intacta.
            </div>
          </div>
        </div>

        <StringSliceChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Extracción de sufijos y extensiones:</strong> obtener los últimos caracteres de nombres de archivo, códigos o tokens con índices negativos.</li>
          <li><Briefcase size={14} /> <strong>Recorte por posición conocida:</strong> aislar prefijos o partes específicas de cadenas estructuradas.</li>
          <li><Briefcase size={14} /> <strong>Transformaciones inmutables:</strong> generar nuevas subcadenas sin alterar el dato original.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringSliceConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>slice(inicio, fin)</code> es como <strong>cortar una tira de papel desde una marca de inicio hasta antes de una marca de fin</strong> (pudiendo contar marcas desde el final con números negativos), sin dañar la tira original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/slice" target="_blank" rel="noreferrer">
              String.prototype.slice()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/substring" target="_blank" rel="noreferrer">
              String.prototype.substring()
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
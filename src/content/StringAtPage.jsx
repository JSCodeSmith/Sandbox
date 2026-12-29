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
import "./StringAtPage.css";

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
function AtFlowNode({ data }) {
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

function AtConceptNode({ data }) {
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

const nodeTypes = { atFlow: AtFlowNode, atConcept: AtConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeAt(str, rawIndex) {
  const s = String(str ?? "");
  const parsed = Number(rawIndex);
  const truncIdx = Number.isNaN(parsed) ? 0 : Math.trunc(parsed);
  const resolvedIdx = truncIdx >= 0 ? truncIdx : s.length + truncIdx;
  const inRange = resolvedIdx >= 0 && resolvedIdx < s.length;
  const value = s.at(truncIdx);

  return {
    s,
    truncIdx,
    resolvedIdx,
    inRange,
    value,
    explanation: inRange
      ? truncIdx < 0
        ? `Índice negativo ${truncIdx} se cuenta desde el final (${s.length} + (${truncIdx}) = ${resolvedIdx}) → "${value}".`
        : `Índice positivo ${truncIdx} dentro del rango [0, ${s.length - 1}] → "${value}".`
      : `Índice resuelto ${resolvedIdx} fuera del rango válido [0, ${Math.max(0, s.length - 1)}] → undefined.`,
  };
}

function StringAtSimulator() {
  const [str, setStr] = useState("JavaScript");
  const [indexInput, setIndexInput] = useState("-1");

  const evalState = computeAt(str, indexInput);

  const applyPreset = (nextStr, nextIdx) => {
    setStr(nextStr);
    setIndexInput(String(nextIdx));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${str === "JavaScript" && indexInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", -1)}
          >
            Último carácter (-1)
          </button>
          <button
            className={`fe-pill-btn ${str === "JavaScript" && indexInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", 0)}
          >
            Primer carácter (0)
          </button>
          <button
            className={`fe-pill-btn ${str === "JavaScript" && indexInput === "-4" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", -4)}
          >
            4.º desde el final (-4)
          </button>
          <button
            className={`fe-pill-btn ${str === "JavaScript" && indexInput === "50" ? "active" : ""}`}
            onClick={() => applyPreset("JavaScript", 50)}
          >
            Fuera de rango (50)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Longitud: <code>{evalState.s.length}</code> · Índice truncado: <code>{evalState.truncIdx}</code> · Resuelto:{" "}
            <code>{evalState.inRange ? evalState.resolvedIdx : "fuera de rango"}</code>
          </div>

          <div className="at-units-row">
            {[...evalState.s].length > 0 ? (
              [...evalState.s].map((ch, idx) => {
                const isTarget = evalState.inRange && evalState.resolvedIdx === idx;
                const negIdx = idx - evalState.s.length;
                return (
                  <div key={idx} className={`at-unit-cell ${isTarget ? "target" : ""}`}>
                    {isTarget && <span className="fe-step-badge">at()</span>}
                    <span className="at-unit-idx">+{idx} / {negIdx}</span>
                    <span className="at-unit-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code> → siempre devuelve <code>undefined</code></span>
            )}
          </div>

          <div className="at-controls-bar">
            <label className="muted" htmlFor="at-str"><code>str</code>:</label>
            <input
              id="at-str"
              type="text"
              className="at-text-input"
              value={str}
              onChange={(e) => setStr(e.target.value)}
            />
            <label className="muted" htmlFor="at-idx"><code>index</code>:</label>
            <input
              id="at-idx"
              type="number"
              className="at-num-input"
              value={indexInput}
              onChange={(e) => setIndexInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.explanation}</div>
        </div>

        <div className={`pop-return ${evalState.inRange ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado por str.at(index)</div>
          <div className="pop-return-value">
            {evalState.value === undefined ? "undefined" : `"${evalState.value}"`}
          </div>
          <div className="pop-return-type">
            Acepta índices positivos y negativos (contando desde el final); devuelve <code>undefined</code> si el índice queda fuera de rango.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("JavaScript", -1)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice</span>
          <motion.span key={String(evalState.truncIdx)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.truncIdx}
          </motion.span>
          <span className="state-desc">Entero truncado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">posición</span>
          <span className="state-value">{evalState.inRange ? evalState.resolvedIdx : "—"}</span>
          <span className="state-desc">Índice efectivo (0..length-1).</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Solo lee una unidad.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className={`state-value state-badge ${evalState.inRange ? "at-hit" : "at-miss"}`}>
            {evalState.inRange ? `"${evalState.value}"` : "undefined"}
          </span>
          <span className="state-desc">{evalState.inRange ? "Unidad encontrada." : "Fuera de rango."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir y truncar índice", line: "// Convierte index a entero (truncando decimales hacia cero; undefined → 0)" },
  { tag: "paso 2 · resolver índices negativos", line: "// Si index < 0, calcula length + index; si index >= 0, usa index directo" },
  { tag: "paso 3 · comprobar límites", line: "// Verifica si la posición resuelta está entre 0 y length - 1" },
  { tag: "paso 4 · retornar unidad o undefined", line: "return inBounds ? str[resolvedIndex] : undefined;" },
];

function StringAtExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["at1", "at2", "at3", "at4"];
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
      id: "at1", type: "atFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · TRUNCAR ÍNDICE", title: "Entero hacia cero", desc: "Ej: -1.8 → -1 · sin arg → 0", color: "#38bdf8", state: stateOf("at1") },
    },
    {
      id: "at2", type: "atFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · AJUSTAR SIGNO", title: "Si < 0: length + index", desc: "Permite indexar desde el final", color: "#c084fc", state: stateOf("at2") },
    },
    {
      id: "at3", type: "atFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · VALIDAR RANGO", title: "0 <= pos < length", desc: "Fuera de rango → undefined", color: "#fbbf24", state: stateOf("at3") },
    },
    {
      id: "at4", type: "atFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO UNIDAD", title: "return string | undefined", desc: "String original sin cambios", color: "#4ade80", state: stateOf("at4") },
    },
  ];

  const edges = [
    ["at1", "at2", "índice entero"],
    ["at2", "at3", "posición calculada"],
    ["at3", "at4", "valor o undefined"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.at()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera String.prototype.at()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · at() soporta índices positivos y negativos de forma segura"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringAtMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "Hola";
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
          <Play size={14} /> {phase === "running" ? "Leyendo…" : 'Ejecutar ("Hola").at(-1)'}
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
          <span className="mut-arrow-label">at(-1)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔤 ÚLTIMA UNIDAD" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"a"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar ("Hola").at(-1) para ver el resultado.'}
        {phase === "running" && "⚙️ Calculando índice desde el final de \"Hola\"..."}
        {phase === "done" && '✅ "Hola" permanece intacto y ("Hola").at(-1) devolvió "a".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola".at(-1));',
    question: "¿Qué devuelve `\"Hola\".at(-1)`?",
    hint: "El índice -1 apunta a la última unidad de la cadena ('a').",
    options: [
      { text: '"a"', correct: true, feedback: "✅ El índice -1 obtiene el último carácter: \"a\"." },
      { text: '"H"', correct: false, feedback: "❌ \"H\" está en el índice 0." },
      { text: "undefined", correct: false, feedback: "❌ -1 está dentro del rango válido de \"Hola\"." },
      { text: '""', correct: false, feedback: "❌ Devuelve \"a\", no string vacío." },
    ],
    explanation: "`\"Hola\".at(-1)` devuelve `\"a\"` (el último carácter).",
  },
  {
    code: 'console.log("Hola".at(1));',
    question: "¿Qué devuelve `\"Hola\".at(1)`?",
    hint: "En indexación base 0, el índice 1 corresponde a 'o'.",
    options: [
      { text: '"o"', correct: true, feedback: "✅ Índice 0 es 'H', índice 1 es 'o'." },
      { text: '"H"', correct: false, feedback: "❌ \"H\" es el índice 0." },
      { text: '"l"', correct: false, feedback: "❌ \"l\" es el índice 2." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"o\"." },
    ],
    explanation: "`\"Hola\".at(1)` devuelve `\"o\"`.",
  },
  {
    code: 'console.log("Hola".at(10));',
    question: "⚠️ Caso trampa: se pide un índice mayor o igual a `length` (`10`). ¿Qué devuelve `at()`?",
    hint: "A diferencia de charAt() que retorna \"\", at() retorna undefined fuera de rango.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Fuera de rango positivo, at() devuelve undefined." },
      { text: '""', correct: false, feedback: "❌ charAt(10) devuelve \"\", pero at(10) devuelve undefined." },
      { text: '"a"', correct: false, feedback: "❌ No cicla al final; devuelve undefined." },
      { text: "RangeError", correct: false, feedback: "❌ at() no lanza error fuera de rango; retorna undefined." },
    ],
    explanation: "Cuando el índice queda fuera de rango, `String.prototype.at()` devuelve `undefined`.",
  },
  {
    code: 'console.log("Hola".at());',
    question: "⚠️ Caso trampa: se llama a `\"Hola\".at()` sin argumentos. ¿Qué ocurre?",
    hint: "Cuando index es undefined, se convierte a 0.",
    options: [
      { text: '"H"', correct: true, feedback: "✅ Sin argumento, index vale 0 y devuelve \"H\"." },
      { text: "undefined", correct: false, feedback: "❌ index se convierte a 0, devolviendo el primer carácter \"H\"." },
      { text: '"a"', correct: false, feedback: "❌ No toma el último; toma el índice 0 (\"H\")." },
      { text: '""', correct: false, feedback: "❌ Devuelve \"H\"." },
    ],
    explanation: "`\"Hola\".at()` sin argumento trata el índice como `0`, devolviendo `\"H\"`.",
  },
  {
    code: 'console.log("Hola".at(-4));',
    question: "¿Qué devuelve `\"Hola\".at(-4)` sobre una cadena de longitud 4?",
    hint: "4 + (-4) = 0, que es el primer carácter ('H').",
    options: [
      { text: '"H"', correct: true, feedback: "✅ 4 + (-4) = 0 → \"H\"." },
      { text: '"a"', correct: false, feedback: "❌ \"a\" es -1." },
      { text: "undefined", correct: false, feedback: "❌ -4 es el primer elemento en una cadena de longitud 4." },
      { text: '"l"', correct: false, feedback: "❌ \"l\" es -2." },
    ],
    explanation: "En una cadena de longitud 4, `-4` corresponde al índice `0` (`\"H\"`).",
  },
  {
    code: 'console.log("Hola".at(-5));',
    question: "¿Qué devuelve `\"Hola\".at(-5)` sobre una cadena de longitud 4?",
    hint: "4 + (-5) = -1, que está fuera del rango válido [0, 3].",
    options: [
      { text: "undefined", correct: true, feedback: "✅ 4 + (-5) = -1 (fuera de rango) → undefined." },
      { text: '"H"', correct: false, feedback: "❌ \"H\" es -4." },
      { text: '""', correct: false, feedback: "❌ Devuelve undefined." },
      { text: '"a"', correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "`4 + (-5)` da `-1`, fuera del rango válido, por lo que retorna `undefined`.",
  },
  {
    code: 'console.log("Hola".at(2.9));',
    question: "¿Qué devuelve `\"Hola\".at(2.9)` con un índice decimal?",
    hint: "El índice se trunca hacia cero (2.9 → 2), obteniendo 'l'.",
    options: [
      { text: '"l"', correct: true, feedback: "✅ 2.9 se trunca a 2 → \"l\"." },
      { text: '"a"', correct: false, feedback: "❌ No redondea hacia arriba a 3; trunca a 2." },
      { text: "undefined", correct: false, feedback: "❌ El índice 2 es válido (\"l\")." },
      { text: '"o"', correct: false, feedback: "❌ \"o\" es el índice 1." },
    ],
    explanation: "`at()` trunca los números decimales hacia cero (`2.9` → `2`), devolviendo `\"l\"`.",
  },
  {
    code: 'console.log(typeof "abc".at(0));',
    question: "¿Qué tipo devuelve `typeof \"abc\".at(0)`?",
    hint: "Cuando el índice está en rango, devuelve un string de longitud 1.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ Devuelve un \"string\"." },
      { text: '"number"', correct: false, feedback: "❌ Devuelve el carácter como string, no su código numérico." },
      { text: '"boolean"', correct: false, feedback: "❌ Devuelve un string." },
      { text: '"object"', correct: false, feedback: "❌ Es primitivo string." },
    ],
    explanation: "Si el índice está en rango, `at()` retorna un `string`.",
  },
  {
    code: 'console.log("".at(0));',
    question: "¿Qué devuelve `\"\".at(0)` sobre una cadena vacía?",
    hint: "Una cadena vacía tiene longitud 0, así que cualquier índice queda fuera de rango.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ En \"\" (longitud 0), el índice 0 está fuera de rango → undefined." },
      { text: '""', correct: false, feedback: "❌ at() devuelve undefined fuera de rango, no \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve undefined." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "Sobre una cadena vacía, `at(0)` devuelve `undefined`.",
  },
  {
    code: 'let s = "Hola";\ns.at(-1);\nconsole.log(s);',
    question: "¿Qué imprime `console.log(s)` tras llamar a `s.at(-1)`?",
    hint: "at() es un método de lectura y no modifica el string.",
    options: [
      { text: '"Hola"', correct: true, feedback: "✅ s sigue siendo \"Hola\" porque at() no muta el string." },
      { text: '"Hol"', correct: false, feedback: "❌ at() no elimina ni recorta caracteres." },
      { text: '"a"', correct: false, feedback: "❌ s no se sobrescribe con el retorno." },
      { text: "undefined", correct: false, feedback: "❌ s conserva \"Hola\"." },
    ],
    explanation: "`at()` solo lee y devuelve la unidad en la posición indicada sin modificar `s`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.at(): índices positivos/negativos, truncamiento, undefined fuera de rango y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que at() acepta índices negativos desde el final y devuelve undefined si el índice está fuera de rango." };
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

function StringAtChallenge() {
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
  at: {
    emoji: "📍",
    title: "at()",
    desc: "devuelve la unidad en el índice indicado (soporta índices negativos)",
    color: "#38bdf8",
    code: 'console.log("Hola".at(-1)); // "a"\nconsole.log("Hola".at(10)); // undefined',
    role: "Centro de esta página: obtiene la unidad de cadena en el índice dado (positivos desde el inicio o negativos desde el final) y devuelve undefined si está fuera de rango.",
    extremo: "INDEXACIÓN CON NEGATIVOS",
    accion: "LEE UNIDAD EN ÍNDICE",
    retorno: "string | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  charAt: {
    emoji: "🔤",
    title: "charAt()",
    desc: "devuelve el carácter en el índice dado (sin soporte de negativos)",
    color: "#4ade80",
    code: 'console.log("Hola".charAt(0)); // "H"\nconsole.log("Hola".charAt(-1)); // ""',
    role: "Indexación clásica: charAt() no interpreta índices negativos como posiciones desde el final y retorna \"\" cuando el índice está fuera de rango.",
    extremo: "ÍNDICE SOLO NO NEGATIVO",
    accion: "LEE CARÁCTER EN ÍNDICE",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  charCodeAt: {
    emoji: "🧮",
    title: "charCodeAt()",
    desc: "devuelve el código numérico UTF-16 de 16 bits en el índice",
    color: "#fbbf24",
    code: 'console.log("A".charCodeAt(0)); // 65',
    role: "Código numérico UTF-16: charCodeAt() retorna el entero de 16 bits en el índice (o NaN fuera de rango), mientras at() retorna el string.",
    extremo: "CÓDIGO NUMÉRICO UTF-16",
    accion: "LEE CODE UNIT EN ÍNDICE",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "devuelve el punto de código Unicode completo en la posición",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Punto de código Unicode: codePointAt() lee el punto de código numérico completo en una posición, incluyendo caracteres fuera del plano básico.",
    extremo: "PUNTO DE CÓDIGO UNICODE",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringAtConceptMap() {
  const [selected, setSelected] = useState("at");

  const positions = {
    at: { x: 330, y: 170 },
    charAt: { x: 40, y: 20 },
    charCodeAt: { x: 620, y: 20 },
    codePointAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "atConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ca", target: "charAt", sh: "l", th: "b", label: "negativos y fuera de rango", color: "#4ade80", animated: true },
    { id: "e-cca", target: "charCodeAt", sh: "r", th: "b", label: "string vs código 16-bit", color: "#fbbf24" },
    { id: "e-cpa", target: "codePointAt", sh: "b", th: "t", label: "índice con negativos vs code point", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "at",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "at" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-at") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-at", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.at() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringAtPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📍</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.at()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.at()</code> es un método de cadenas de texto que recibe un índice entero y devuelve un nuevo string formado por una única unidad en esa posición, admitiendo índices positivos y negativos (contados desde el final de la cadena).
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una forma moderna y legible de acceder a una posición de un string sin tener que calcular manualmente <code>str.length - n</code> cuando querés leer caracteres desde el final.
        </p>
        <CodeBlock code={'console.log("JavaScript".at(0)); // "J"\nconsole.log("JavaScript".at(-1)); // "t"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Acceder fácilmente al último o anteúltimo carácter de una cadena usando índices negativos (<code>-1</code>, <code>-2</code>).</li>
          <li>Leer posiciones de un string de forma clara y consistente con <code>Array.prototype.at()</code>.</li>
          <li>Obtener <code>undefined</code> de manera predecible cuando el índice está fuera de rango.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>str.at(index)</code> convierte <code>index</code> a entero truncando hacia cero (si se omite, vale <code>0</code>). Si el índice es negativo, se suma a <code>str.length</code>; si la posición resultante está dentro de <code>[0, str.length - 1]</code>, devuelve la unidad en esa posición; de lo contrario, devuelve <code>undefined</code>. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>index</code> (opcional): índice entero de la unidad a obtener (si es negativo, se cuenta desde el final).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> o <code>undefined</code></p>
            <p className="param-note">
              Devuelve un string con la unidad en la posición indicada, o <code>undefined</code> si el índice está fuera de rango.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de índices + Simulador de estado</h3>
        <p className="muted">
          Probá índices positivos, negativos (como <code>-1</code>) o fuera de rango sobre cualquier texto para ver qué retorna <code>at()</code>.
        </p>
        <StringAtSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringAtExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringAtMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Leer el último carácter con índice negativo</h4>
            <CodeBlock code={'console.log("Hola".at(-1)); // "a"'} />
          </div>
          <div className="example-item">
            <h4>2. Leer por índice positivo</h4>
            <CodeBlock code={'console.log("Hola".at(1)); // "o"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar string vacío "" fuera de rango como en charAt()</h4>
            <CodeBlock code={'// "Hola".at(10) devuelve undefined (no "")'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno fuera de rango de at() con charAt()</strong>
              <code>at()</code> devuelve <code>undefined</code> fuera de rango, mientras que <code>charAt()</code> devuelve <code>""</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que sin argumentos el índice por defecto es 0</strong>
              Llamar a <code>str.at()</code> equivale a <code>str.at(0)</code>, no al último carácter.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que mutile o recorte el string original</strong>
              <code>at()</code> solo lee el valor en la posición indicada y deja la cadena intacta.
            </div>
          </div>
        </div>

        <StringAtChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Inspección del final de cadenas:</strong> comprobar el último carácter o sufijo de un texto con <code>str.at(-1)</code>.</li>
          <li><Briefcase size={14} /> <strong>Acceso legible desde el final:</strong> evitar cálculos repetitivos de <code>str.length - k</code>.</li>
          <li><Briefcase size={14} /> <strong>Lectura segura con verificación de undefined:</strong> detectar fácilmente posiciones inexistentes.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringAtConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>at()</code> es como <strong>señalar una casilla en una fila pudiendo contar desde el principio (0, 1, 2...) o desde el final (-1, -2...)</strong>, avisando con <code>undefined</code> si señalás fuera de la fila.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/at" target="_blank" rel="noreferrer">
              String.prototype.at()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/charAt" target="_blank" rel="noreferrer">
              String.prototype.charAt()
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
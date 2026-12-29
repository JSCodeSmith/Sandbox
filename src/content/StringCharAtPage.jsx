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
import "./StringCharAtPage.css";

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
function CharAtFlowNode({ data }) {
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

function CharAtConceptNode({ data }) {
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

const nodeTypes = { charAtFlow: CharAtFlowNode, charAtConcept: CharAtConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeCharAt(rawStr, rawIndex) {
  const base = String(rawStr);
  const trimmedIdx = String(rawIndex).trim();
  const parsed = trimmedIdx === "" ? 0 : Number(trimmedIdx);
  const indexInt = Number.isNaN(parsed) ? 0 : Math.trunc(parsed);

  const inRange = indexInt >= 0 && indexInt < base.length;
  const result = inRange ? base.charAt(indexInt) : "";

  return {
    base,
    indexInt,
    inRange,
    result,
    reason: inRange
      ? `Índice ${indexInt} dentro de [0, ${base.length - 1}]: devuelve el string "${result === " " ? " " : result}".`
      : `Índice ${indexInt} fuera de [0, ${Math.max(base.length - 1, 0)}]: charAt() devuelve un string vacío "" (nunca undefined).`,
  };
}

function StringCharAtSimulator() {
  const [textInput, setTextInput] = useState("Cibertec");
  const [indexInput, setIndexInput] = useState("0");

  const evalState = computeCharAt(textInput, indexInput);

  const applyPreset = (txt, idx) => {
    setTextInput(txt);
    setIndexInput(String(idx));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "Cibertec" && indexInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("Cibertec", 0)}
          >
            Índice 0 → "C"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "Cibertec" && indexInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("Cibertec", 4)}
          >
            Índice 4 → "r"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "Cibertec" && indexInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("Cibertec", -1)}
          >
            Índice -1 → ""
          </button>
          <button
            className={`fe-pill-btn ${textInput === "Cibertec" && indexInput === "50" ? "active" : ""}`}
            onClick={() => applyPreset("Cibertec", 50)}
          >
            Índice 50 → ""
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> (longitud {evalState.base.length}) · Índice: <code>{evalState.indexInt}</code>
          </div>

          <div className="ca-chars-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((ch, idx) => {
                const isSel = evalState.inRange && idx === evalState.indexInt;
                return (
                  <div
                    key={idx}
                    className={`ca-char-cell ${isSel ? "selected" : ""}`}
                  >
                    {isSel && <span className="fe-step-badge">índice</span>}
                    <span className="ca-char-idx">{idx}</span>
                    <span className="ca-char-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="ca-controls-bar">
            <label className="muted" htmlFor="ca-str"><code>str</code>:</label>
            <input
              id="ca-str"
              type="text"
              className="ca-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="ca-idx"><code>index</code>:</label>
            <input
              id="ca-idx"
              type="number"
              className="ca-num-input"
              value={indexInput}
              onChange={(e) => setIndexInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.inRange ? "has" : ""}`}>
          <div className="pop-return-label">📤 String retornado por charAt()</div>
          <div className="pop-return-value">
            "{evalState.result}"
          </div>
          <div className="pop-return-type">
            Siempre retorna un <code>string</code> (carácter o <code>""</code> si está fuera de rango); nunca muta el original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("Cibertec", 0)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span key={evalState.result} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.inRange ? `"${evalState.result}"` : '""'}
          </motion.span>
          <span className="state-desc">Carácter o string vacío.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo retorno</span>
          <span className="state-value">string</span>
          <span className="state-desc">Siempre primitivo string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">rango</span>
          <span className={`state-value state-badge ${evalState.inRange ? "ca-found" : "ca-empty"}`}>
            {evalState.inRange ? "🟢 EN RANGO" : "🟡 FUERA → \"\""}
          </span>
          <span className="state-desc">{evalState.inRange ? "Posición válida." : "Retorna \"\"."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir index a entero", line: "// Convierte index a entero (por defecto 0 si se omite)" },
  { tag: "paso 2 · comprobar rango [0, length - 1]", line: "// Si index < 0 o index >= str.length, no hay carácter válido" },
  { tag: "paso 3 · extraer unidad UTF-16 como string", line: "// Construye un nuevo string de 1 unidad o \"\" si está fuera de rango" },
  { tag: "paso 4 · retornar string resultante", line: "return charStr; // nunca muta el string original" },
];

function StringCharAtExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ca1", "ca2", "ca3", "ca4"];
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
      id: "ca1", type: "charAtFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · NORMALIZAR ÍNDICE", title: "Convertir index", desc: "Entero (0 si se omite)", color: "#38bdf8", state: stateOf("ca1") },
    },
    {
      id: "ca2", type: "charAtFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDAR LÍMITES", title: "Verificar 0 <= idx < len", desc: "Fuera de rango → \"\"", color: "#fbbf24", state: stateOf("ca2") },
    },
    {
      id: "ca3", type: "charAtFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · LEER CARÁCTER", title: "Obtener string resultante", desc: "Carácter en idx o \"\"", color: "#4ade80", state: stateOf("ca3") },
    },
    {
      id: "ca4", type: "charAtFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return string", desc: "Original permanece intacto", color: "#c084fc", state: stateOf("ca4") },
    },
  ];

  const edges = [
    ["ca1", "ca2", "índice entero"],
    ["ca2", "ca3", "evaluación de rango"],
    ["ca3", "ca4", "string de 1 o 0 chars"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.charAt()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera charAt()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · charAt() retorna el carácter o \"\" sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringCharAtMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "JavaScript";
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
          <Play size={14} /> {phase === "running" ? "Leyendo…" : 'Ejecutar "JavaScript".charAt(4)'}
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
          <span className="mut-arrow-label">charAt(4)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔤 CARÁCTER" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">string retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? '"S"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "JavaScript".charAt(4) para ver el carácter en el índice 4.'}
        {phase === "running" && "⚙️ Leyendo el carácter en la posición 4..."}
        {phase === "done" && '✅ El string original sigue siendo "JavaScript" y charAt(4) devolvió "S".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola".charAt(0));',
    question: "¿Qué devuelve `\"Hola\".charAt(0)`?",
    hint: "El índice 0 corresponde al primer carácter del string.",
    options: [
      { text: '"H"', correct: true, feedback: "✅ En el índice 0 de \"Hola\" está \"H\"." },
      { text: '"o"', correct: false, feedback: "❌ \"o\" está en el índice 1." },
      { text: "72", correct: false, feedback: "❌ 72 es el código UTF-16 (charCodeAt(0)), no el carácter." },
      { text: '""', correct: false, feedback: "❌ El índice 0 es válido y devuelve \"H\"." },
    ],
    explanation: "`charAt(0)` devuelve el primer carácter como string: `\"H\"`.",
  },
  {
    code: 'console.log("Hola".charAt(10));',
    question: "⚠️ Caso trampa: el índice `10` está fuera del rango de `\"Hola\"`. ¿Qué devuelve `charAt(10)`?",
    hint: "A diferencia de la indexación con corchetes (str[10] → undefined), charAt() fuera de rango devuelve \"\".",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ charAt() devuelve \"\" cuando el índice está fuera de rango." },
      { text: "undefined", correct: false, feedback: "❌ undefined es lo que devuelve \"Hola\"[10], no \"Hola\".charAt(10)." },
      { text: "NaN", correct: false, feedback: "❌ NaN es lo que devuelve charCodeAt() fuera de rango." },
      { text: '"a"', correct: false, feedback: "❌ \"a\" está en el índice 3." },
    ],
    explanation: "Cuando `index >= str.length` o `index < 0`, `charAt()` devuelve un string vacío `\"\"`.",
  },
  {
    code: 'console.log("abc".charAt(-1));',
    question: "⚠️ Caso trampa: a diferencia de `at(-1)`, ¿qué devuelve `\"abc\".charAt(-1)`?",
    hint: "charAt() no acepta índices negativos para contar desde el final.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Un índice negativo está fuera de rango para charAt(), por lo que devuelve \"\"." },
      { text: '"c"', correct: false, feedback: "❌ \"c\" se obtiene con at(-1) o charAt(str.length - 1), no con charAt(-1)." },
      { text: "undefined", correct: false, feedback: "❌ charAt(-1) devuelve \"\", no undefined." },
      { text: '"a"', correct: false, feedback: "❌ \"a\" está en el índice 0." },
    ],
    explanation: "`charAt(-1)` retorna `\"\"` porque no soporta índices negativos.",
  },
  {
    code: 'console.log("JS".charAt());',
    question: "¿Qué devuelve `\"JS\".charAt()` si se omite el argumento `index`?",
    hint: "Si no pasás index, toma el valor por defecto 0.",
    options: [
      { text: '"J"', correct: true, feedback: "✅ Sin argumento toma index = 0 y devuelve \"J\"." },
      { text: '"S"', correct: false, feedback: "❌ \"S\" está en el índice 1." },
      { text: '""', correct: false, feedback: "❌ Omitir index equivale a pasar 0." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"J\"." },
    ],
    explanation: "Cuando se omite `index`, `charAt()` utiliza `0` como índice por defecto.",
  },
  {
    code: 'let palabra = "Codigo";\npalabra.charAt(0);\nconsole.log(palabra);',
    question: "⚠️ Caso trampa: se llama `palabra.charAt(0)` sin reasignar. ¿Qué imprime `console.log(palabra)`?",
    hint: "Los strings son inmutables en JavaScript.",
    options: [
      { text: '"Codigo"', correct: true, feedback: "✅ palabra no cambia; sigue siendo \"Codigo\"." },
      { text: '"C"', correct: false, feedback: "❌ \"C\" es el valor retornado, no modifica palabra." },
      { text: '"odigo"', correct: false, feedback: "❌ charAt() no recorta ni muta el string." },
      { text: "undefined", correct: false, feedback: "❌ palabra conserva su valor." },
    ],
    explanation: "`charAt()` solo lee el carácter y no modifica el string original.",
  },
  {
    code: 'console.log("Cibertec".charAt(7));',
    question: "¿Qué devuelve `\"Cibertec\".charAt(7)` (último carácter)?",
    hint: "\"Cibertec\" tiene longitud 8, por lo que su último índice es 7.",
    options: [
      { text: '"c"', correct: true, feedback: "✅ En el índice 7 de \"Cibertec\" está \"c\"." },
      { text: '"C"', correct: false, feedback: "❌ \"C\" está en el índice 0." },
      { text: '""', correct: false, feedback: "❌ El índice 7 es el último índice válido." },
      { text: '"e"', correct: false, feedback: "❌ \"e\" está en el índice 6." },
    ],
    explanation: "El último índice de una cadena de longitud 8 es `7` (`\"c\"`).",
  },
  {
    code: 'console.log("abc".charAt(2.8));',
    question: "¿Qué devuelve `\"abc\".charAt(2.8)` al pasar un índice decimal?",
    hint: "El índice se convierte a entero truncando la parte decimal (2.8 → 2).",
    options: [
      { text: '"c"', correct: true, feedback: "✅ 2.8 se trunca al índice 2, donde está \"c\"." },
      { text: '""', correct: false, feedback: "❌ El índice 2 es válido y existe en \"abc\"." },
      { text: '"b"', correct: false, feedback: "❌ El truncamiento de 2.8 es 2, no 1." },
      { text: "NaN", correct: false, feedback: "❌ charAt() devuelve un string, nunca NaN." },
    ],
    explanation: "`2.8` se convierte a entero `2`, devolviendo `\"c\"`.",
  },
  {
    code: 'console.log(typeof "abc".charAt(99));',
    question: "¿Qué tipo devuelve `typeof \"abc\".charAt(99)` incluso cuando el índice está fuera de rango?",
    hint: "Fuera de rango devuelve \"\", que sigue siendo un string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ Aunque esté fuera de rango, devuelve \"\" que es de tipo \"string\"." },
      { text: '"undefined"', correct: false, feedback: "❌ charAt() devuelve \"\", no undefined." },
      { text: '"number"', correct: false, feedback: "❌ charCodeAt() devuelve number; charAt() devuelve string." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
    ],
    explanation: "`charAt()` siempre retorna un `string`.",
  },
  {
    code: 'console.log(" ".charAt(0) === " ");',
    question: "¿Qué devuelve `\" \".charAt(0) === \" \"`?",
    hint: "Un espacio en blanco también es un carácter válido en el índice 0.",
    options: [
      { text: "true", correct: true, feedback: "✅ El carácter en el índice 0 es el espacio \" \"." },
      { text: "false", correct: false, feedback: "❌ \" \" en el índice 0 es igual a \" \"." },
      { text: '""', correct: false, feedback: "❌ La comparación === devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "El espacio en blanco es un carácter en el índice `0`, por lo que `charAt(0)` retorna `\" \"`.",
  },
  {
    code: 'console.log("".charAt(0));',
    question: "¿Qué devuelve `\"\".charAt(0)` sobre una cadena vacía?",
    hint: "Una cadena vacía tiene longitud 0, así que el índice 0 está fuera de rango.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ En un string vacío, cualquier índice está fuera de rango y devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ charAt() devuelve \"\", no undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve un string vacío." },
      { text: "NaN", correct: false, feedback: "❌ charAt() no devuelve NaN." },
    ],
    explanation: "En `\"\"`, no hay caracteres en ningún índice, por lo que `charAt(0)` retorna `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.charAt(): índices, retorno \"\" fuera de rango, diferencias con at()/[] y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que charAt() devuelve el carácter como string o \"\" si el índice está fuera de rango." };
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

function StringCharAtChallenge() {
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
  charAt: {
    emoji: "🔤",
    title: "charAt()",
    desc: "devuelve el carácter en index o \"\" si está fuera de rango",
    color: "#4ade80",
    code: 'console.log("ABC".charAt(1)); // "B"',
    role: "Centro de esta página: devuelve un nuevo string con el carácter en index, o \"\" si el índice es negativo o mayor/igual a length.",
    extremo: "CARÁCTER POR ÍNDICE",
    accion: "LEE CARÁCTER (0..len-1)",
    retorno: "string (o \"\")",
    muta: "NO (strings inmutables)",
    costo: "O(1)",
  },
  charCodeAt: {
    emoji: "🔢",
    title: "charCodeAt()",
    desc: "devuelve la unidad numérica UTF-16 (o NaN)",
    color: "#fbbf24",
    code: 'console.log("ABC".charCodeAt(1)); // 66',
    role: "Carácter vs código numérico: charAt() devuelve el texto del carácter (\"B\"), mientras charCodeAt() devuelve su número UTF-16 (66).",
    extremo: "CÓDIGO NUMÉRICO UTF-16",
    accion: "LEE CÓDIGO UTF-16",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
  at: {
    emoji: "🎯",
    title: "at()",
    desc: "soporta índices negativos y devuelve undefined fuera de rango",
    color: "#38bdf8",
    code: 'console.log("ABC".at(-1)); // "C"',
    role: "Índices negativos y fuera de rango: at(-1) cuenta desde el final y devuelve undefined fuera de rango; charAt() devuelve \"\" fuera de rango.",
    extremo: "INDEXACIÓN CON NEGATIVOS",
    accion: "LEE CARÁCTER (+ / -)",
    retorno: "string | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae una subcadena de varios caracteres",
    color: "#c084fc",
    code: 'console.log("ABC".slice(0, 2)); // "AB"',
    role: "Un carácter vs subcadena: charAt() apunta a una sola posición, mientras slice() corta un tramo entre un inicio y un fin.",
    extremo: "SUBCADENA POR RANGO",
    accion: "CORTA TRAMO DE TEXTO",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
};

function StringCharAtConceptMap() {
  const [selected, setSelected] = useState("charAt");

  const positions = {
    charAt: { x: 330, y: 170 },
    charCodeAt: { x: 40, y: 20 },
    at: { x: 620, y: 20 },
    slice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "charAtConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-cca", target: "charCodeAt", sh: "l", th: "b", label: "carácter vs código UTF-16", color: "#fbbf24", animated: true },
    { id: "e-at", target: "at", sh: "r", th: "b", label: "sin negativos vs con negativos", color: "#38bdf8" },
    { id: "e-sl", target: "slice", sh: "b", th: "t", label: "posición única vs rango", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "charAt",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "charAt" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-charat") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-charat", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.charAt() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringCharAtPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔤</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.charAt()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.charAt()</code> es un método de cadenas de texto que devuelve un nuevo <code>String</code> con el carácter (unidad de código UTF-16) ubicado en el índice especificado, o un string vacío <code>""</code> si el índice está fuera del rango válido (<code>index &lt; 0</code> o <code>index &gt;= str.length</code>), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una forma explícita y segura de leer el carácter en una posición entera no negativa de un string garantizando siempre un retorno de tipo <code>string</code> (incluso cuando la posición no existe, devolviendo <code>""</code>).
        </p>
        <CodeBlock code={'const texto = "Hola";\nconsole.log(texto.charAt(1)); // "o"\nconsole.log(texto.charAt(99)); // ""'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Leer un carácter específico de una cadena por su índice sin depender de <code>undefined</code> fuera de rango.</li>
          <li>Inspeccionar la inicial, el separador o un carácter en una posición fija de un texto.</li>
          <li>Recorrer o analizar posiciones específicas de un string de forma legible y predecible.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>charAt(index)</code> convierte <code>index</code> a entero (<code>0</code> por defecto si se omite). Si el índice se encuentra entre <code>0</code> y <code>str.length - 1</code>, devuelve un string con esa unidad de código; si es menor que <code>0</code> o mayor o igual a <code>str.length</code>, devuelve <code>""</code>. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>index</code> (opcional): índice entero basado en 0 del carácter a obtener (por defecto <code>0</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (carácter o <code>""</code>)</p>
            <p className="param-note">
              Devuelve el carácter en <code>index</code> o <code>""</code> si está fuera de rango; nunca muta el original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá distintos índices (positivos, <code>0</code>, negativos o mayores a la longitud) para ver qué retorna <code>charAt()</code>.
        </p>
        <StringCharAtSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringCharAtExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringCharAtMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Obtener el carácter en una posición dada</h4>
            <CodeBlock code={'console.log("Cibertec".charAt(0)); // "C"'} />
          </div>
          <div className="example-item">
            <h4>2. Comportamiento fuera de rango vs corchetes</h4>
            <CodeBlock code={'console.log("abc".charAt(10)); // ""\nconsole.log("abc"[10]); // undefined'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que charAt(-1) lea el último carácter</h4>
            <CodeBlock code={'// "abc".charAt(-1) → "" (para el último carácter usá "abc".charAt("abc".length - 1) o "abc".at(-1))'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar índices negativos esperando que cuenten desde el final</strong>
              <code>charAt(-1)</code> devuelve <code>""</code>, no el último carácter.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno fuera de rango de charAt() con []</strong>
              Fuera de rango, <code>charAt()</code> retorna <code>""</code>, mientras que <code>str[idx]</code> retorna <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar el código numérico en lugar del carácter</strong>
              <code>charAt()</code> devuelve el string del carácter; para el código UTF-16 numérico se usa <code>charCodeAt()</code>.
            </div>
          </div>
        </div>

        <StringCharAtChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Lectura de iniciales o prefijos:</strong> extraer el primer carácter de un texto para agrupar o formatear.</li>
          <li><Briefcase size={14} /> <strong>Validación posicional de cadenas:</strong> comprobar un carácter fijo (como un guion o delimitador) en una posición conocida.</li>
          <li><Briefcase size={14} /> <strong>Retorno seguro como string:</strong> garantizar siempre un valor de tipo <code>string</code> sin <code>undefined</code> al indexar posiciones.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringCharAtConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>charAt(index)</code> es como <strong>sacar la letra de la casilla numerada <code>index</code> de un estante</strong>; si la casilla no existe, te devolvés con las manos vacías (<code>""</code>) pero sin romper el estante.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/charAt" target="_blank" rel="noreferrer">
              String.prototype.charAt()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/charCodeAt" target="_blank" rel="noreferrer">
              String.prototype.charCodeAt()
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
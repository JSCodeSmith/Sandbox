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
import "./StringPadStartPage.css";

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
function PadStartFlowNode({ data }) {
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

function PadStartConceptNode({ data }) {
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

const nodeTypes = { padStartFlow: PadStartFlowNode, padStartConcept: PadStartConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "42";

function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  return ch;
}

function computePadStart(source, targetLenRaw, padStrRaw) {
  const numericTarget = Number(targetLenRaw);
  const targetLen = Number.isNaN(numericTarget) ? 0 : Math.trunc(numericTarget);
  const padString = padStrRaw === undefined || padStrRaw === "" ? " " : String(padStrRaw);
  const result = source.padStart(targetLen, padStrRaw === undefined ? " " : padStrRaw);
  const padAddedCount = Math.max(0, result.length - source.length);

  let reason = "";
  if (padAddedCount === 0) {
    reason = `targetLength (${targetLen}) <= str.length (${source.length}): no se agrega relleno y se devuelve "${source}".`;
  } else if (padStrRaw === "") {
    reason = `padString es "" (vacío): no hay caracteres para rellenar; se devuelve "${source}" sin cambios.`;
  } else {
    reason = `Se agregan ${padAddedCount} carácter(es) de relleno al inicio repitiendo "${padString}" (y truncando si excede targetLength = ${targetLen}).`;
  }

  return {
    targetLen,
    padString,
    result,
    padAddedCount,
    wasPadded: padAddedCount > 0,
    reason,
  };
}

function PadStartSimulator() {
  const [targetLenInput, setTargetLenInput] = useState("5");
  const [padStrInput, setPadStrInput] = useState("0");

  const evalState = computePadStart(SOURCE_STR, targetLenInput, padStrInput);

  const applyPreset = (len, pad) => {
    setTargetLenInput(String(len));
    setPadStrInput(pad);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${targetLenInput === "5" && padStrInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset(5, "0")}
          >
            padStart(5, "0") → "00042"
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "6" && padStrInput === "ab" ? "active" : ""}`}
            onClick={() => applyPreset(6, "ab")}
          >
            padStart(6, "ab") → "abab42"
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "5" && padStrInput === "ab" ? "active" : ""}`}
            onClick={() => applyPreset(5, "ab")}
          >
            padStart(5, "ab") → "aba42" (trunca)
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "1" && padStrInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset(1, "0")}
          >
            padStart(1, "0") → "42" (menor)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · Resultado: <code>"{evalState.result}"</code> (longitud {evalState.result.length})
          </div>

          <div className="ps-chars-row">
            {evalState.result.split("").map((ch, idx) => {
              const isPadChar = idx < evalState.padAddedCount;
              return (
                <div
                  key={idx}
                  className={`ps-char-cell ${isPadChar ? "padded" : "original"}`}
                >
                  {idx === 0 && evalState.padAddedCount > 0 && <span className="fe-step-badge">relleno</span>}
                  {idx === evalState.padAddedCount && <span className="fe-step-badge">original</span>}
                  <span className="ps-char-idx">{idx}</span>
                  <span className="ps-char-val">{formatVisualChar(ch)}</span>
                </div>
              );
            })}
          </div>

          <div className="ps-controls-bar">
            <label className="muted" htmlFor="ps-target"><code>targetLength</code>:</label>
            <input
              id="ps-target"
              type="number"
              className="ps-num-input"
              value={targetLenInput}
              onChange={(e) => setTargetLenInput(e.target.value)}
            />
            <label className="muted" htmlFor="ps-pad"><code>padString</code> (opcional):</label>
            <input
              id="ps-pad"
              type="text"
              className="ps-text-input"
              value={padStrInput}
              onChange={(e) => setPadStrInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.wasPadded ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por padStart()</div>
          <div className="pop-return-value">"{evalState.result}"</div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> de longitud <code>{evalState.result.length}</code>; el string original <code>"{SOURCE_STR}"</code> permanece intacto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset(5, "0")}>
            <RotateCcw size={14} /> Restablecer (5, "0")
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <motion.span key={String(evalState.result.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.result.length}
          </motion.span>
          <span className="state-desc">Igual a <code>targetLength</code> si era mayor que <code>str.length</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">chars agregados</span>
          <span className="state-value">{evalState.padAddedCount}</span>
          <span className="state-desc">Insertados al comienzo de la cadena.</span>
        </div>
        <div className="state-card">
          <span className="state-label">padString efectivo</span>
          <span className="state-value">"{formatVisualChar(evalState.padString)}"</span>
          <span className="state-desc">Por defecto es espacio <code>" "</code> si se omite.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.wasPadded ? "ps-padded" : "ps-unchanged"}`}>
            {evalState.wasPadded ? "🟢 RELLENADO" : "🔵 SIN RELLENO"}
          </span>
          <span className="state-desc">Nunca muta el string original.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · evaluar targetLength", line: "const target = Math.trunc(Number(targetLength) || 0);\nif (target <= str.length) return String(str);" },
  { tag: "paso 2 · determinar padString", line: "const pad = padString === undefined ? ' ' : String(padString);\nif (pad.length === 0) return String(str);" },
  { tag: "paso 3 · repetir y truncar al inicio", line: "const needed = target - str.length;\nconst filler = pad.repeat(Math.ceil(needed / pad.length)).slice(0, needed);" },
  { tag: "paso 4 · concatenar delante y retornar", line: "return filler + str; // nuevo string sin mutar el original" },
];

function PadStartExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["p1", "p2", "p3", "p4"];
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
      id: "p1", type: "padStartFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LONGITUD OBJETIVO", title: "Comparar targetLength", desc: "Si target <= str.length, retorna str", color: "#4ade80", state: stateOf("p1") },
    },
    {
      id: "p2", type: "padStartFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CADENA DE RELLENO", title: "Resolver padString", desc: "Por defecto ' '; si es '', no rellena", color: "#38bdf8", state: stateOf("p2") },
    },
    {
      id: "p3", type: "padStartFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · REPETIR Y RECORTAR", title: "Ajustar a needed chars", desc: "Trunca padString si supera needed", color: "#fbbf24", state: stateOf("p3") },
    },
    {
      id: "p4", type: "padStartFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return filler + str", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("p4") },
    },
  ];

  const edges = [
    ["p1", "p2", "faltan chars"],
    ["p2", "p3", "pad no vacío"],
    ["p3", "p4", "prefijo listo"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.padStart()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se construye el relleno al inicio."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · padStart() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function PadStartMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "7";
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
          <Play size={14} /> {phase === "running" ? "Rellenando…" : 'Ejecutar "7".padStart(3, "0")'}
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
          <span className="mut-arrow-label">padStart()</span>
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
            <span className="pop-extracted-value">{done ? '"007"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "7".padStart(3, "0") para ver el nuevo string generado.'}
        {phase === "running" && "⚙️ Construyendo prefijo de relleno…"}
        {phase === "done" && '✅ El string original sigue siendo "7" y padStart(3, "0") devolvió un nuevo string "007".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("5".padStart(3, "0"));',
    question: "¿Qué devuelve `\"5\".padStart(3, \"0\")`?",
    hint: "Faltan 2 caracteres para llegar a longitud 3, por lo que se agregan dos '0' al inicio.",
    options: [
      { text: '"005"', correct: true, feedback: "✅ Se agregan dos '0' delante de '5' → \"005\"." },
      { text: '"500"', correct: false, feedback: "❌ padStart() rellena al inicio; para rellenar al final existe padEnd()." },
      { text: '"05"', correct: false, feedback: "❌ La longitud objetivo es 3: '0' + '0' + '5' = 3 caracteres." },
      { text: "5", correct: false, feedback: "❌ Retorna un string, no un número." },
    ],
    explanation: "`padStart()` añade caracteres de relleno al comienzo hasta alcanzar `targetLength`.",
  },
  {
    code: 'console.log("abc".padStart(2, "*"));',
    question: "⚠️ Caso trampa: `targetLength` (`2`) es menor que la longitud de `\"abc\"` (`3`). ¿Qué devuelve?",
    hint: "Si targetLength es menor o igual a str.length, no se recorta ni se agrega nada.",
    options: [
      { text: '"abc"', correct: true, feedback: "✅ Como targetLength (2) <= length (3), devuelve el string original \"abc\" sin cambios." },
      { text: '"ab"', correct: false, feedback: "❌ padStart() no trunca un string que ya es igual o más largo que targetLength." },
      { text: '"*abc"', correct: false, feedback: "❌ Ya supera la longitud objetivo de 2." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "Si `targetLength <= str.length`, `padStart()` devuelve la cadena tal como está.",
  },
  {
    code: 'console.log("9".padStart(4, "ab"));',
    question: "⚠️ Caso trampa: se necesitan 3 caracteres de relleno y `padString` es `\"ab\"` (longitud 2). ¿Qué devuelve?",
    hint: "'ab' se repite ('abab') y se recorta a los 3 caracteres necesarios ('aba') antes de '9'.",
    options: [
      { text: '"aba9"', correct: true, feedback: "✅ 'ab' repetido y truncado a 3 caracteres es 'aba', más '9' → \"aba9\"." },
      { text: '"abab9"', correct: false, feedback: "❌ Tendría 5 caracteres en vez de targetLength = 4." },
      { text: '"aab9"', correct: false, feedback: "❌ El patrón se repite desde el inicio de padString ('a', 'b', 'a')." },
      { text: '"9aba"', correct: false, feedback: "❌ El relleno va al inicio, no al final." },
    ],
    explanation: "`padString` se repite y se trunca si excede la cantidad de caracteres faltantes.",
  },
  {
    code: 'console.log("ok".padStart(5));',
    question: "¿Qué carácter se usa por defecto cuando se omite `padString` en `\"ok\".padStart(5)`?",
    hint: "Si no pasás padString, el valor por defecto es un espacio en blanco (' ').",
    options: [
      { text: '"   ok" (3 espacios al inicio)', correct: true, feedback: "✅ Por defecto usa espacios (' ') hasta alcanzar longitud 5." },
      { text: '"000ok"', correct: false, feedback: "❌ No rellena con ceros por defecto; rellena con espacios." },
      { text: '"ok"', correct: false, feedback: "❌ Al omitir padString, usa espacio (' '), no cadena vacía." },
      { text: "TypeError", correct: false, feedback: "❌ padString es opcional." },
    ],
    explanation: "Cuando `padString` es `undefined`, `padStart()` utiliza un espacio (`\" \"`).",
  },
  {
    code: 'console.log("ok".padStart(5, ""));',
    question: "⚠️ Caso trampa: se pasa `padString = \"\"` (cadena vacía). ¿Qué devuelve?",
    hint: "Un padString vacío no puede añadir caracteres, por lo que devuelve el string original.",
    options: [
      { text: '"ok" (sin cambios)', correct: true, feedback: "✅ Con padString vacío (\"\"), no se agrega relleno y devuelve \"ok\"." },
      { text: '"   ok"', correct: false, feedback: "❌ Solo usa espacio cuando padString es undefined, no cuando es \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
      { text: '""', correct: false, feedback: "❌ No borra el string original." },
    ],
    explanation: "Si `padString` es `\"\"`, no se añaden caracteres y se retorna el string sin modificar.",
  },
  {
    code: 'let s = "1";\ns.padStart(3, "0");\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.padStart(3, \"0\")` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings en JavaScript son inmutables; padStart() retorna un nuevo string.",
    options: [
      { text: '"1"', correct: true, feedback: "✅ Los strings son inmutables: padStart() retorna \"001\", pero s sigue siendo \"1\"." },
      { text: '"001"', correct: false, feedback: "❌ s no fue reasignado." },
      { text: '"100"', correct: false, feedback: "❌ No muta s ni rellena al final." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor \"1\"." },
    ],
    explanation: "Como todos los métodos de `String.prototype`, `padStart()` no muta la cadena original; devuelve una nueva.",
  },
  {
    code: 'console.log((42).padStart(4, "0"));',
    question: "⚠️ Caso trampa: ¿qué pasa al llamar `.padStart(4, \"0\")` directamente sobre un `Number` (`42`)?",
    hint: "padStart() pertenece a String.prototype, no a Number.prototype.",
    options: [
      { text: "Lanza TypeError: (42).padStart is not a function", correct: true, feedback: "✅ Correcto: primero hay que convertir el número a string, ej. String(42).padStart(4, '0')." },
      { text: '"0042"', correct: false, feedback: "❌ Number no tiene el método padStart directamente." },
      { text: "42", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "NaN", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Convertí el número a string primero (`String(42).padStart(4, \"0\")` → `\"0042\"`).",
  },
  {
    code: 'console.log("x".padStart(-3, "0"));',
    question: "¿Qué devuelve `\"x\".padStart(-3, \"0\")` con un `targetLength` negativo?",
    hint: "Un targetLength negativo no supera str.length (1), por lo que devuelve \"x\".",
    options: [
      { text: '"x"', correct: true, feedback: "✅ targetLength (-3) no es mayor que str.length (1), así que devuelve \"x\"." },
      { text: '"000x"', correct: false, feedback: "❌ No agrega caracteres para longitudes negativas." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: '""', correct: false, feedback: "❌ Devuelve el string original \"x\"." },
    ],
    explanation: "Si `targetLength` es menor o igual a `str.length`, se retorna el string original.",
  },
  {
    code: 'const hora = "8";\nconst min = "5";\nconsole.log(`${hora.padStart(2, "0")}:${min.padStart(2, "0")}`);',
    question: "¿Qué imprime el formateo de hora y minuto?",
    hint: "\"8\".padStart(2, \"0\") es \"08\" y \"5\".padStart(2, \"0\") es \"05\".",
    options: [
      { text: '"08:05"', correct: true, feedback: "✅ Ambos valores quedan con dos dígitos: \"08:05\"." },
      { text: '"8:5"', correct: false, feedback: "❌ Ambos se rellenan con '0' hasta longitud 2." },
      { text: '"80:50"', correct: false, feedback: "❌ El relleno se agrega al inicio (padStart), no al final." },
      { text: '"008:005"', correct: false, feedback: "❌ targetLength es 2 en ambos casos." },
    ],
    explanation: "Formatear horas, minutos, días o folios con ceros a la izquierda es uno de los usos más frecuentes de `padStart()`.",
  },
  {
    code: 'console.log("abc".padStart(6, "123"));',
    question: "¿Qué devuelve `\"abc\".padStart(6, \"123\")`?",
    hint: "Faltan 3 caracteres (6 - 3 = 3) y padString es \"123\" (3 caracteres).",
    options: [
      { text: '"123abc"', correct: true, feedback: "✅ Se agregan los 3 caracteres \"123\" al inicio de \"abc\" → \"123abc\"." },
      { text: '"abc123"', correct: false, feedback: "❌ padStart() coloca el relleno al comienzo." },
      { text: '"123123abc"', correct: false, feedback: "❌ Solo se agregan los caracteres necesarios para llegar a longitud 6." },
      { text: '"321abc"', correct: false, feedback: "❌ El orden de padString se respeta de izquierda a derecha." },
    ],
    explanation: "Con `targetLength = 6` y `str.length = 3`, se añaden exactamente 3 caracteres de `\"123\"` delante.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.padStart(): relleno al inicio, truncado, valores por defecto, inmutabilidad y coerción de tipos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo actúa targetLength y recordá convertir números a string antes de usar padStart()." };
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

function PadStartChallenge() {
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
  padStart: {
    emoji: "⬅️",
    title: "padStart()",
    desc: "rellena al inicio hasta targetLength",
    color: "#4ade80",
    code: 'console.log("12".padStart(4, "0")); // "0012"',
    role: "Centro de esta página: agrega caracteres al comienzo del string hasta alcanzar targetLength, devolviendo una nueva cadena sin mutar la original.",
    extremo: "RELLENO INICIAL DE STRING",
    accion: "PREFIJA CARACTERES",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(targetLength)",
  },
  padEnd: {
    emoji: "➡️",
    title: "padEnd()",
    desc: "rellena al final hasta targetLength",
    color: "#38bdf8",
    code: 'console.log("ID".padEnd(5, ".")); // "ID..."',
    role: "Contraparte final: agrega caracteres al final del string hasta alcanzar targetLength.",
    extremo: "RELLENO FINAL DE STRING",
    accion: "SUFIJA CARACTERES",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
  trimStart: {
    emoji: "🧹",
    title: "trimStart()",
    desc: "elimina espacios al inicio",
    color: "#fbbf24",
    code: 'console.log("   hola".trimStart()); // "hola"',
    role: "Operación inversa común en espacios: quita espacios en blanco o saltos de línea del comienzo del string.",
    extremo: "LIMPIEZA INICIAL",
    accion: "RECORTA INICIO",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  repeat: {
    emoji: "🔁",
    title: "repeat()",
    desc: "repite la cadena N veces",
    color: "#c084fc",
    code: 'console.log("0".repeat(3)); // "000"',
    role: "Repetición directa: construye una cadena repitiendo un patrón un número entero de veces.",
    extremo: "REPETICIÓN DE STRING",
    accion: "DUPLICA PATRÓN",
    retorno: "string",
    muta: "NO",
    costo: "O(n * count)",
  },
};

function PadStartConceptMap() {
  const [selected, setSelected] = useState("padStart");

  const positions = {
    padStart: { x: 330, y: 170 },
    padEnd: { x: 40, y: 20 },
    trimStart: { x: 620, y: 20 },
    repeat: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "padStartConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-pe", target: "padEnd", sh: "l", th: "b", label: "relleno al inicio vs al final", color: "#38bdf8", animated: true },
    { id: "e-ts", target: "trimStart", sh: "r", th: "b", label: "agregar relleno vs quitar espacios", color: "#fbbf24" },
    { id: "e-rp", target: "repeat", sh: "b", th: "t", label: "longitud objetivo vs conteo fijo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "padStart",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "padStart" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-padstart") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-padstart", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.padStart() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringPadStartPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⬅️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.padStart()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.padStart()</code> es un método de cadenas de texto que rellena la cadena actual con otra cadena (repetida y truncada si es necesario) desde el <strong>inicio</strong> hasta que la cadena resultante alcance una longitud dada (<code>targetLength</code>), devolviendo un nuevo <code>String</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una herramienta de alineación y relleno por la izquierda (al comienzo del texto) que garantiza una longitud mínima cuando <code>targetLength</code> es mayor que <code>str.length</code>, sin modificar el string original.
        </p>
        <CodeBlock code={'const folio = "25";\nconsole.log(folio.padStart(5, "0")); // "00025"\nconsole.log(folio.padStart(2, "0")); // "25"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Formatear números, códigos, folios o fechas/horas con ceros o caracteres fijos a la izquierda.</li>
          <li>Alinear columnas de texto o identificadores a un ancho uniforme en salidas o reportes.</li>
          <li>Normalizar longitudes mínimas de cadenas sin mutar el valor original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Si <code>targetLength</code> es menor o igual que <code>str.length</code> (o <code>padString</code> es <code>""</code>), <code>padStart()</code> devuelve el string sin cambios. En caso contrario, calcula cuántos caracteres faltan (<code>targetLength - str.length</code>), repite <code>padString</code> (por defecto <code>" "</code>), recorta si excede la cantidad necesaria y concatena ese prefijo delante del string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>targetLength</code>: longitud deseada del string resultante. Si es menor o igual a <code>str.length</code>, se retorna el string original.</li>
              <li><code>padString</code> <em>(opcional)</em>: cadena usada para rellenar al inicio. Por defecto es un espacio (<code>" "</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena con el relleno aplicado al inicio; no muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Cambiá <code>targetLength</code> o <code>padString</code> o probá los presets para ver cómo se genera el prefijo y cuál es la longitud final.
        </p>
        <PadStartSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <PadStartExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <PadStartMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Completar folios o códigos numéricos con ceros</h4>
            <CodeBlock code={'const ticket = "84";\nconsole.log(ticket.padStart(6, "0")); // "000084"'} />
          </div>
          <div className="example-item">
            <h4>2. Relleno con patrón multi-carácter y truncado automático</h4>
            <CodeBlock code={'const etiqueta = "ID";\nconsole.log(etiqueta.padStart(7, ".-")); // ".-.-.ID"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamar padStart() sobre un Number sin convertir a String</h4>
            <CodeBlock code={'const num = 7;\n// num.padStart(3, "0"); → TypeError\nconsole.log(String(num).padStart(3, "0")); // "007"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar padStart() directamente sobre un número</strong>
              <code>padStart()</code> es un método de strings; si tenés un <code>number</code>, convertilo primero con <code>String(valor)</code> o template literals.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que recorte strings más largos que targetLength</strong>
              Si <code>str.length &gt;= targetLength</code>, <code>padStart()</code> no corta la cadena; devuelve el string original completo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que retorna un nuevo string</strong>
              No modifica la variable original; debés asignar o usar el valor retornado.
            </div>
          </div>
        </div>

        <PadStartChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Formateo de comprobantes, códigos o IDs:</strong> generar correlativos de ancho fijo (por ejemplo, <code>0001</code>).</li>
          <li><Briefcase size={14} /> <strong>Formato de fechas y horas:</strong> asegurar dos dígitos en días, meses, horas o minutos.</li>
          <li><Briefcase size={14} /> <strong>Alineación visual en consola o reportes de texto:</strong> rellenar espacios o puntos a la izquierda.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PadStartConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>padStart()</code> es como <strong>poner ceros a la izquierda en el odómetro o en un número de ticket</strong> para que siempre ocupe la misma cantidad de casilleros.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/padStart" target="_blank" rel="noreferrer">
              String.prototype.padStart()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/padEnd" target="_blank" rel="noreferrer">
              String.prototype.padEnd()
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
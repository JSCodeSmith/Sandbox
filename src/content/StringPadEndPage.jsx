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
import "./StringPadEndPage.css";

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
function PadEndFlowNode({ data }) {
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

function PadEndConceptNode({ data }) {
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

const nodeTypes = { padEndFlow: PadEndFlowNode, padEndConcept: PadEndConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "SKU";

function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  return ch;
}

function computePadEnd(source, targetLenRaw, padStrRaw) {
  const numericTarget = Number(targetLenRaw);
  const targetLen = Number.isNaN(numericTarget) ? 0 : Math.trunc(numericTarget);
  const padString = padStrRaw === undefined || padStrRaw === "" ? " " : String(padStrRaw);
  const result = source.padEnd(targetLen, padStrRaw === undefined ? " " : padStrRaw);
  const padAddedCount = Math.max(0, result.length - source.length);

  let reason = "";
  if (padAddedCount === 0) {
    reason = `targetLength (${targetLen}) <= str.length (${source.length}): no se agrega relleno y se devuelve "${source}".`;
  } else if (padStrRaw === "") {
    reason = `padString es "" (vacío): no hay caracteres para rellenar; se devuelve "${source}" sin cambios.`;
  } else {
    reason = `Se agregan ${padAddedCount} carácter(es) de relleno al final repitiendo "${padString}" (y truncando si excede targetLength = ${targetLen}).`;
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

function PadEndSimulator() {
  const [targetLenInput, setTargetLenInput] = useState("6");
  const [padStrInput, setPadStrInput] = useState(".");

  const evalState = computePadEnd(SOURCE_STR, targetLenInput, padStrInput);

  const applyPreset = (len, pad) => {
    setTargetLenInput(String(len));
    setPadStrInput(pad);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${targetLenInput === "6" && padStrInput === "." ? "active" : ""}`}
            onClick={() => applyPreset(6, ".")}
          >
            padEnd(6, ".") → "SKU..."
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "7" && padStrInput === "xy" ? "active" : ""}`}
            onClick={() => applyPreset(7, "xy")}
          >
            padEnd(7, "xy") → "SKUxyxy"
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "6" && padStrInput === "xy" ? "active" : ""}`}
            onClick={() => applyPreset(6, "xy")}
          >
            padEnd(6, "xy") → "SKUxyx" (trunca)
          </button>
          <button
            className={`fe-pill-btn ${targetLenInput === "2" && padStrInput === "." ? "active" : ""}`}
            onClick={() => applyPreset(2, ".")}
          >
            padEnd(2, ".") → "SKU" (menor)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · Resultado: <code>"{evalState.result}"</code> (longitud {evalState.result.length})
          </div>

          <div className="pe-chars-row">
            {evalState.result.split("").map((ch, idx) => {
              const isPadChar = idx >= SOURCE_STR.length;
              return (
                <div
                  key={idx}
                  className={`pe-char-cell ${isPadChar ? "padded" : "original"}`}
                >
                  {idx === 0 && <span className="fe-step-badge">original</span>}
                  {idx === SOURCE_STR.length && evalState.padAddedCount > 0 && <span className="fe-step-badge">relleno</span>}
                  <span className="pe-char-idx">{idx}</span>
                  <span className="pe-char-val">{formatVisualChar(ch)}</span>
                </div>
              );
            })}
          </div>

          <div className="pe-controls-bar">
            <label className="muted" htmlFor="pe-target"><code>targetLength</code>:</label>
            <input
              id="pe-target"
              type="number"
              className="pe-num-input"
              value={targetLenInput}
              onChange={(e) => setTargetLenInput(e.target.value)}
            />
            <label className="muted" htmlFor="pe-pad"><code>padString</code> (opcional):</label>
            <input
              id="pe-pad"
              type="text"
              className="pe-text-input"
              value={padStrInput}
              onChange={(e) => setPadStrInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.wasPadded ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por padEnd()</div>
          <div className="pop-return-value">"{evalState.result}"</div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> de longitud <code>{evalState.result.length}</code>; el string original <code>"{SOURCE_STR}"</code> permanece intacto.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset(6, ".")}>
            <RotateCcw size={14} /> Restablecer (6, ".")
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
          <span className="state-desc">Insertados al final de la cadena.</span>
        </div>
        <div className="state-card">
          <span className="state-label">padString efectivo</span>
          <span className="state-value">"{formatVisualChar(evalState.padString)}"</span>
          <span className="state-desc">Por defecto es espacio <code>" "</code> si se omite.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.wasPadded ? "pe-padded" : "pe-unchanged"}`}>
            {evalState.wasPadded ? "🔵 RELLENADO" : "🟢 SIN RELLENO"}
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
  { tag: "paso 3 · repetir y truncar al final", line: "const needed = target - str.length;\nconst filler = pad.repeat(Math.ceil(needed / pad.length)).slice(0, needed);" },
  { tag: "paso 4 · concatenar detrás y retornar", line: "return str + filler; // nuevo string sin mutar el original" },
];

function PadEndExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["pe1", "pe2", "pe3", "pe4"];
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
      id: "pe1", type: "padEndFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LONGITUD OBJETIVO", title: "Comparar targetLength", desc: "Si target <= str.length, retorna str", color: "#38bdf8", state: stateOf("pe1") },
    },
    {
      id: "pe2", type: "padEndFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CADENA DE RELLENO", title: "Resolver padString", desc: "Por defecto ' '; si es '', no rellena", color: "#4ade80", state: stateOf("pe2") },
    },
    {
      id: "pe3", type: "padEndFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · REPETIR Y RECORTAR", title: "Ajustar a needed chars", desc: "Trunca padString si supera needed", color: "#fbbf24", state: stateOf("pe3") },
    },
    {
      id: "pe4", type: "padEndFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return str + filler", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("pe4") },
    },
  ];

  const edges = [
    ["pe1", "pe2", "faltan chars"],
    ["pe2", "pe3", "pad no vacío"],
    ["pe3", "pe4", "sufijo listo"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.padEnd()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se construye el relleno al final."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · padEnd() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function PadEndMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "POS";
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
          <Play size={14} /> {phase === "running" ? "Rellenando…" : 'Ejecutar "POS".padEnd(6, "!")'}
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
          <span className="mut-arrow-label">padEnd()</span>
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
            <span className="pop-extracted-value">{done ? '"POS!!!"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "POS".padEnd(6, "!") para ver el nuevo string generado.'}
        {phase === "running" && "⚙️ Construyendo sufijo de relleno…"}
        {phase === "done" && '✅ El string original sigue siendo "POS" y padEnd(6, "!") devolvió un nuevo string "POS!!!".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("5".padEnd(3, "0"));',
    question: "¿Qué devuelve `\"5\".padEnd(3, \"0\")`?",
    hint: "Faltan 2 caracteres para llegar a longitud 3, y padEnd() los agrega al final.",
    options: [
      { text: '"500"', correct: true, feedback: "✅ Se agregan dos '0' al final de '5' → \"500\"." },
      { text: '"005"', correct: false, feedback: "❌ \"005\" es lo que devuelve padStart(3, '0'); padEnd() rellena al final." },
      { text: '"50"', correct: false, feedback: "❌ La longitud objetivo es 3: '5' + '0' + '0' = 3 caracteres." },
      { text: "500", correct: false, feedback: "❌ Retorna un string, no un número." },
    ],
    explanation: "`padEnd()` añade caracteres de relleno al final hasta alcanzar `targetLength`.",
  },
  {
    code: 'console.log("hola".padEnd(3, "."));',
    question: "⚠️ Caso trampa: `targetLength` (`3`) es menor que la longitud de `\"hola\"` (`4`). ¿Qué devuelve?",
    hint: "Si targetLength <= str.length, no se recorta ni se agrega nada.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Como targetLength (3) <= length (4), devuelve el string original \"hola\"." },
      { text: '"hol"', correct: false, feedback: "❌ padEnd() no trunca strings más largos que targetLength." },
      { text: '"hola."', correct: false, feedback: "❌ Ya supera la longitud objetivo de 3." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "Si `targetLength <= str.length`, `padEnd()` devuelve la cadena original sin modificar.",
  },
  {
    code: 'console.log("A".padEnd(4, "12"));',
    question: "⚠️ Caso trampa: faltan 3 caracteres para longitud 4 y `padString` es `\"12\"` (longitud 2). ¿Qué devuelve?",
    hint: "'12' se repite ('1212') y se recorta a los 3 caracteres necesarios ('121') detrás de 'A'.",
    options: [
      { text: '"A121"', correct: true, feedback: "✅ '12' repetido y truncado a 3 caracteres es '121', detrás de 'A' → \"A121\"." },
      { text: '"A1212"', correct: false, feedback: "❌ Tendría 5 caracteres en vez de targetLength = 4." },
      { text: '"121A"', correct: false, feedback: "❌ El relleno va al final, no al inicio." },
      { text: '"A112"', correct: false, feedback: "❌ El patrón se repite desde el inicio de padString ('1', '2', '1')." },
    ],
    explanation: "`padString` se repite y se trunca si excede la cantidad de caracteres faltantes.",
  },
  {
    code: 'console.log("ID".padEnd(5));',
    question: "¿Qué carácter se usa por defecto cuando se omite `padString` en `\"ID\".padEnd(5)`?",
    hint: "Si se omite padString, el valor por defecto es un espacio en blanco (' ').",
    options: [
      { text: '"ID   " (3 espacios al final)', correct: true, feedback: "✅ Por defecto agrega espacios (' ') al final hasta llegar a longitud 5." },
      { text: '"ID000"', correct: false, feedback: "❌ No rellena con ceros por defecto; rellena con espacios." },
      { text: '"ID"', correct: false, feedback: "❌ Al omitir padString, usa espacio (' '), no cadena vacía." },
      { text: "TypeError", correct: false, feedback: "❌ padString es opcional." },
    ],
    explanation: "Cuando `padString` es `undefined`, `padEnd()` usa un espacio (`\" \"`).",
  },
  {
    code: 'console.log("ID".padEnd(5, ""));',
    question: "⚠️ Caso trampa: se pasa `padString = \"\"` (cadena vacía). ¿Qué devuelve?",
    hint: "Un padString vacío no agrega caracteres; devuelve el string original.",
    options: [
      { text: '"ID" (sin cambios)', correct: true, feedback: "✅ Con padString vacío (\"\"), no se agrega relleno y devuelve \"ID\"." },
      { text: '"ID   "', correct: false, feedback: "❌ Solo usa espacio cuando padString es undefined, no cuando es \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
      { text: '""', correct: false, feedback: "❌ No vacía la cadena original." },
    ],
    explanation: "Si `padString` es `\"\"`, no se añaden caracteres y se retorna el string original.",
  },
  {
    code: 'let label = "Total";\nlabel.padEnd(8, ".");\nconsole.log(label);',
    question: "⚠️ Caso trampa: se invoca `label.padEnd(8, \".\")` sin reasignar `label`. ¿Qué imprime `console.log(label)`?",
    hint: "Los strings son inmutables; padEnd() retorna una nueva cadena.",
    options: [
      { text: '"Total"', correct: true, feedback: "✅ Los strings son inmutables: padEnd() retorna \"Total...\", pero label sigue siendo \"Total\"." },
      { text: '"Total..."', correct: false, feedback: "❌ label no fue reasignado." },
      { text: '"...Total"', correct: false, feedback: "❌ No muta label ni rellena al inicio." },
      { text: "undefined", correct: false, feedback: "❌ label conserva su valor \"Total\"." },
    ],
    explanation: "`padEnd()` no muta el string original; devuelve un nuevo string.",
  },
  {
    code: 'console.log((10).padEnd(4, "0"));',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `.padEnd(4, \"0\")` directamente sobre un `Number` (`10`)?",
    hint: "padEnd() es un método de String.prototype, no de Number.prototype.",
    options: [
      { text: "Lanza TypeError: (10).padEnd is not a function", correct: true, feedback: "✅ Correcto: primero convertí el número a string, por ejemplo String(10).padEnd(4, '0')." },
      { text: '"1000"', correct: false, feedback: "❌ Number no tiene padEnd directamente." },
      { text: "10", correct: false, feedback: "❌ Lanza TypeError." },
      { text: "NaN", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Convertí el número a string antes de llamar a `padEnd()` (`String(10).padEnd(4, \"0\")` → `\"1000\"`).",
  },
  {
    code: 'console.log("ab".padEnd(-4, "-"));',
    question: "¿Qué devuelve `\"ab\".padEnd(-4, \"-\")` si `targetLength` es negativo?",
    hint: "targetLength (-4) no supera str.length (2), por lo que retorna \"ab\".",
    options: [
      { text: '"ab"', correct: true, feedback: "✅ targetLength (-4) <= length (2), así que devuelve \"ab\"." },
      { text: '"ab----"', correct: false, feedback: "❌ No agrega caracteres cuando targetLength es negativo." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: '""', correct: false, feedback: "❌ Devuelve el string original \"ab\"." },
    ],
    explanation: "Si `targetLength` es menor o igual que `str.length`, se devuelve el string original.",
  },
  {
    code: 'console.log("Item".padEnd(7, ".") + " $12");',
    question: "¿Qué imprime la concatenación?",
    hint: "\"Item\".padEnd(7, \".\") agrega 3 puntos al final (\"Item...\") y luego concatena \" $12\".",
    options: [
      { text: '"Item... $12"', correct: true, feedback: "✅ \"Item\" se rellena con 3 puntos hasta longitud 7 (\"Item...\") y se une con \" $12\"." },
      { text: '"...Item $12"', correct: false, feedback: "❌ padEnd() coloca los puntos al final de \"Item\", no al inicio." },
      { text: '"Item.... $12"', correct: false, feedback: "❌ \"Item\" tiene 4 caracteres; faltan 3 para llegar a 7." },
      { text: '"Item $12"', correct: false, feedback: "❌ El targetLength de 7 agrega 3 puntos." },
    ],
    explanation: "`padEnd()` es muy útil para alinear etiquetas, conceptos y montos en recibos o salidas de texto.",
  },
  {
    code: 'console.log("xyz".padEnd(5, "ab"));',
    question: "¿Qué devuelve `\"xyz\".padEnd(5, \"ab\")`?",
    hint: "Faltan 2 caracteres (5 - 3 = 2) y padString es \"ab\" (2 caracteres).",
    options: [
      { text: '"xyzab"', correct: true, feedback: "✅ Se agregan los 2 caracteres \"ab\" al final de \"xyz\" → \"xyzab\"." },
      { text: '"abxyz"', correct: false, feedback: "❌ padEnd() agrega el relleno al final." },
      { text: '"xyzabab"', correct: false, feedback: "❌ Solo se agregan los caracteres necesarios para llegar a longitud 5." },
      { text: '"xyzba"', correct: false, feedback: "❌ El orden de padString se mantiene ('a', 'b')." },
    ],
    explanation: "Con `targetLength = 5` y `str.length = 3`, se añaden exactamente 2 caracteres de `\"ab\"` al final.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.padEnd(): relleno al final, truncado, valores por defecto, inmutabilidad y coerción de tipos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo actúa targetLength y recordá convertir números a string antes de usar padEnd()." };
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

function PadEndChallenge() {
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
  padEnd: {
    emoji: "➡️",
    title: "padEnd()",
    desc: "rellena al final hasta targetLength",
    color: "#38bdf8",
    code: 'console.log("COD".padEnd(6, ".")); // "COD..."',
    role: "Centro de esta página: agrega caracteres al final del string hasta alcanzar targetLength, devolviendo una nueva cadena sin mutar la original.",
    extremo: "RELLENO FINAL DE STRING",
    accion: "SUFIJA CARACTERES",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(targetLength)",
  },
  padStart: {
    emoji: "⬅️",
    title: "padStart()",
    desc: "rellena al inicio hasta targetLength",
    color: "#4ade80",
    code: 'console.log("7".padStart(3, "0")); // "007"',
    role: "Contraparte inicial: agrega caracteres al comienzo del string hasta alcanzar targetLength.",
    extremo: "RELLENO INICIAL DE STRING",
    accion: "PREFIJA CARACTERES",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
  trimEnd: {
    emoji: "🧹",
    title: "trimEnd()",
    desc: "elimina espacios al final",
    color: "#fbbf24",
    code: 'console.log("hola   ".trimEnd()); // "hola"',
    role: "Limpieza en el extremo final: quita espacios en blanco o saltos de línea del final del string.",
    extremo: "LIMPIEZA FINAL",
    accion: "RECORTA FINAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  repeat: {
    emoji: "🔁",
    title: "repeat()",
    desc: "repite la cadena N veces",
    color: "#c084fc",
    code: 'console.log(".".repeat(3)); // "..."',
    role: "Repetición directa: genera una cadena repitiendo un patrón un número entero de veces.",
    extremo: "REPETICIÓN DE STRING",
    accion: "DUPLICA PATRÓN",
    retorno: "string",
    muta: "NO",
    costo: "O(n * count)",
  },
};

function PadEndConceptMap() {
  const [selected, setSelected] = useState("padEnd");

  const positions = {
    padEnd: { x: 330, y: 170 },
    padStart: { x: 40, y: 20 },
    trimEnd: { x: 620, y: 20 },
    repeat: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "padEndConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ps", target: "padStart", sh: "l", th: "b", label: "relleno al final vs al inicio", color: "#4ade80", animated: true },
    { id: "e-te", target: "trimEnd", sh: "r", th: "b", label: "agregar relleno vs quitar espacios", color: "#fbbf24" },
    { id: "e-rp", target: "repeat", sh: "b", th: "t", label: "longitud objetivo vs conteo fijo", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "padEnd",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "padEnd" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-padend") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-padend", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.padEnd() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringPadEndPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">➡️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.padEnd()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.padEnd()</code> es un método de cadenas de texto que rellena la cadena actual con otra cadena (repetida y truncada si es necesario) desde el <strong>final</strong> hasta que la cadena resultante alcance una longitud dada (<code>targetLength</code>), devolviendo un nuevo <code>String</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una herramienta de alineación y relleno por la derecha (al final del texto) que garantiza una longitud mínima cuando <code>targetLength</code> supera <code>str.length</code>, sin mutar el string original.
        </p>
        <CodeBlock code={'const codigo = "A1";\nconsole.log(codigo.padEnd(6, ".")); // "A1...."\nconsole.log(codigo.padEnd(2, ".")); // "A1"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Alinear columnas de texto, etiquetas, menús o conceptos en salidas de consola o reportes.</li>
          <li>Completar cadenas hasta una longitud fija agregando caracteres de relleno al final.</li>
          <li>Formatear textos sin mutar la cadena original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Si <code>targetLength</code> es menor o igual que <code>str.length</code> (o <code>padString</code> es <code>""</code>), <code>padEnd()</code> devuelve el string sin cambios. Si no, calcula cuántos caracteres faltan (<code>targetLength - str.length</code>), repite <code>padString</code> (por defecto <code>" "</code>), recorta si excede lo necesario y concatena ese sufijo al final del string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>targetLength</code>: longitud deseada del string resultante. Si es menor o igual a <code>str.length</code>, se retorna el string original.</li>
              <li><code>padString</code> <em>(opcional)</em>: cadena usada para rellenar al final. Por defecto es un espacio (<code>" "</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena con el relleno aplicado al final; no muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Cambiá <code>targetLength</code> o <code>padString</code> o probá los presets para ver cómo se genera el sufijo y cuál es la longitud final.
        </p>
        <PadEndSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <PadEndExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <PadEndMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Alinear etiquetas con puntos o espacios al final</h4>
            <CodeBlock code={'const concepto = "Subtotal";\nconsole.log(concepto.padEnd(12, ".")); // "Subtotal...."'} />
          </div>
          <div className="example-item">
            <h4>2. Relleno con patrón multi-carácter y truncado automático</h4>
            <CodeBlock code={'const prefijo = "OK";\nconsole.log(prefijo.padEnd(6, "-+")); // "OK-+--"\n// ojo: "OK" (2) + "-+" (2) + "-+" (2) = 6 → "OK-+-+"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamar padEnd() sobre un Number sin convertir a String</h4>
            <CodeBlock code={'const monto = 5;\n// monto.padEnd(3, "0"); → TypeError\nconsole.log(String(monto).padEnd(3, "0")); // "500"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamar padEnd() directamente sobre un número</strong>
              <code>padEnd()</code> pertenece a <code>String.prototype</code>; convertí el número con <code>String(valor)</code> antes de invocarlo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que recorte strings más largos que targetLength</strong>
              Si <code>str.length &gt;= targetLength</code>, <code>padEnd()</code> no corta la cadena; devuelve el string original completo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que retorna un nuevo string</strong>
              No modifica el string original; debés asignar o usar el resultado retornado.
            </div>
          </div>
        </div>

        <PadEndChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Tablas o tickets en texto plano:</strong> alinear nombres de ítems o columnas a un ancho fijo antes de concatenar valores.</li>
          <li><Briefcase size={14} /> <strong>Formatos de ancho fijo:</strong> completar campos de texto hasta una longitud mínima requerida.</li>
          <li><Briefcase size={14} /> <strong>Decoración o separadores al final:</strong> añadir puntos, guiones o espacios de forma declarativa.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <PadEndConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>padEnd()</code> es como <strong>poner puntos suspensivos o espacios al final de una etiqueta</strong> en un menú o recibo para que todos los textos ocupen el mismo ancho.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/padEnd" target="_blank" rel="noreferrer">
              String.prototype.padEnd()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/padStart" target="_blank" rel="noreferrer">
              String.prototype.padStart()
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
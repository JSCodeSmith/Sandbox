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
import "./StringSubstrPage.css";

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
function SubstrFlowNode({ data }) {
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

function SubstrConceptNode({ data }) {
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

const nodeTypes = { substrFlow: SubstrFlowNode, substrConcept: SubstrConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeSubstr(rawStr, rawStart, rawLength) {
  const base = String(rawStr);
  const startTrim = String(rawStart).trim();
  const startNum = startTrim === "" ? 0 : Number(startTrim);
  const startInt = Number.isNaN(startNum) ? 0 : Math.trunc(startNum);

  const lenTrim = String(rawLength).trim();
  const hasLength = lenTrim !== "";
  const lenNum = hasLength ? Number(lenTrim) : undefined;
  const lenInt = hasLength && !Number.isNaN(lenNum) ? Math.trunc(lenNum) : undefined;

  const startPos = startInt < 0 ? Math.max(base.length + startInt, 0) : Math.min(startInt, base.length);
  const count = !hasLength
    ? base.length - startPos
    : lenInt <= 0
      ? 0
      : Math.min(lenInt, base.length - startPos);

  const endPos = startPos + count;
  const result = base.slice(startPos, endPos);

  return {
    base,
    startInt,
    hasLength,
    lenInt,
    startPos,
    endPos,
    count,
    result,
    reason: !hasLength
      ? `Inicio resuelto en ${startPos}; sin longitud indicada, toma ${count} carácter(es) hasta el final → "${result}".`
      : `Inicio resuelto en ${startPos} y longitud efectiva ${count} → extrae "${result}" (índices ${startPos} a ${Math.max(endPos - 1, startPos)}).`,
  };
}

function StringSubstrSimulator() {
  const [textInput, setTextInput] = useState("JAVASCRIPT");
  const [startInput, setStartInput] = useState("4");
  const [lengthInput, setLengthInput] = useState("6");

  const evalState = computeSubstr(textInput, startInput, lengthInput);

  const applyPreset = (txt, st, ln) => {
    setTextInput(txt);
    setStartInput(String(st));
    setLengthInput(ln === undefined ? "" : String(ln));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "JAVASCRIPT" && startInput === "4" && lengthInput === "6" ? "active" : ""}`}
            onClick={() => applyPreset("JAVASCRIPT", 4, 6)}
          >
            substr(4, 6) → "SCRIPT"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JAVASCRIPT" && startInput === "-6" && lengthInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("JAVASCRIPT", -6, undefined)}
          >
            substr(-6) → "SCRIPT"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JAVASCRIPT" && startInput === "2" && lengthInput === "3" ? "active" : ""}`}
            onClick={() => applyPreset("JAVASCRIPT", 2, 3)}
          >
            substr(2, 3) → "VAS"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JAVASCRIPT" && startInput === "2" && lengthInput === "-2" ? "active" : ""}`}
            onClick={() => applyPreset("JAVASCRIPT", 2, -2)}
          >
            length negativo (-2) → ""
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> (len {evalState.base.length}) · <code>start</code>: <code>{evalState.startInt}</code> · <code>length</code>: <code>{evalState.hasLength ? evalState.lenInt : "omitido"}</code>
          </div>

          <div className="sub-chars-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((ch, idx) => {
                const isExtracted = idx >= evalState.startPos && idx < evalState.endPos;
                return (
                  <div
                    key={idx}
                    className={`sub-char-cell ${isExtracted ? "extracted" : ""}`}
                  >
                    {idx === evalState.startPos && evalState.count > 0 && (
                      <span className="fe-step-badge">inicio</span>
                    )}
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
            <label className="muted" htmlFor="sub-start"><code>start</code>:</label>
            <input
              id="sub-start"
              type="number"
              className="sub-num-input"
              value={startInput}
              onChange={(e) => setStartInput(e.target.value)}
            />
            <label className="muted" htmlFor="sub-len"><code>length</code>:</label>
            <input
              id="sub-len"
              type="number"
              placeholder="opcional"
              className="sub-num-input"
              value={lengthInput}
              onChange={(e) => setLengthInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Subcadena retornada por substr()</div>
          <div className="pop-return-value">"{evalState.result}"</div>
          <div className="pop-return-type">
            Extrae <code>{evalState.count}</code> carácter(es) desde la posición resuelta; no muta el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("JAVASCRIPT", 4, 6)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">inicio real</span>
          <motion.span key={String(evalState.startPos)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.startPos}
          </motion.span>
          <span className="state-desc">Índice donde comienza la lectura.</span>
        </div>
        <div className="state-card">
          <span className="state-label">cantidad</span>
          <span className="state-value">{evalState.count}</span>
          <span className="state-desc">Caracteres extraídos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className={`state-value state-badge ${evalState.result.length > 0 ? "sub-ok" : "sub-empty"}`}>
            {evalState.result.length > 0 ? "🟣 SUBCADENA" : "🟡 VACÍO"}
          </span>
          <span className="state-desc">{evalState.result.length > 0 ? "Porción extraída." : "Retorna \"\"."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · resolver inicio (start)", line: "// Si start < 0, suma str.length (acotado a >= 0)" },
  { tag: "paso 2 · resolver longitud (length)", line: "// Si se omite, va hasta el final; si length <= 0, devuelve ''" },
  { tag: "paso 3 · copiar cantidad de caracteres", line: "// Toma hasta 'length' caracteres a partir de 'start'" },
  { tag: "paso 4 · retornar nueva subcadena", line: "return subcadena; // el string original permanece intacto" },
];

function StringSubstrExecutionFlow() {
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
      id: "su1", type: "substrFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · POSICIÓN INICIAL", title: "Resolver start", desc: "Soporta negativos desde el final", color: "#38bdf8", state: stateOf("su1") },
    },
    {
      id: "su2", type: "substrFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CANTIDAD A LEER", title: "Resolver length", desc: "Cantidad de caracteres (no índice fin)", color: "#c084fc", state: stateOf("su2") },
    },
    {
      id: "su3", type: "substrFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EXTRACCIÓN", title: "Leer caracteres", desc: "Copia el tramo dentro del rango", color: "#4ade80", state: stateOf("su3") },
    },
    {
      id: "su4", type: "substrFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return subStr", desc: "Nuevo string; original intacto", color: "#fbbf24", state: stateOf("su4") },
    },
  ];

  const edges = [
    ["su1", "su2", "inicio resuelto"],
    ["su2", "su3", "longitud efectiva"],
    ["su3", "su4", "caracteres leídos"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#c084fc" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.substr()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera substr()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · substr() extrae por (inicio, longitud) sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringSubstrMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "CIBERTEC";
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
          <Play size={14} /> {phase === "running" ? "Extrayendo…" : 'Ejecutar "CIBERTEC".substr(0, 5)'}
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
          <span className="mut-arrow-label">substr(0, 5)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVA SUBCADENA" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"CIBER"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "CIBERTEC".substr(0, 5) para ver la extracción.'}
        {phase === "running" && "⚙️ Leyendo 5 caracteres desde el índice 0..."}
        {phase === "done" && '✅ El string original sigue siendo "CIBERTEC" y substr(0, 5) devolvió "CIBER".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("programacion".substr(0, 4));',
    question: "¿Qué devuelve `\"programacion\".substr(0, 4)`?",
    hint: "El segundo argumento de substr() es la longitud (cantidad de caracteres), no el índice final.",
    options: [
      { text: '"prog"', correct: true, feedback: "✅ Desde el índice 0 toma 4 caracteres: 'p', 'r', 'o', 'g' → \"prog\"." },
      { text: '"pro"', correct: false, feedback: "❌ En substr(0, 4), 4 indica cantidad de caracteres (4), no índice fin." },
      { text: '"progr"', correct: false, feedback: "❌ Son 4 caracteres, no 5." },
      { text: '"gram"', correct: false, feedback: "❌ Empieza en el índice 0." },
    ],
    explanation: "`substr(start, length)` toma `length` caracteres comenzando en `start`.",
  },
  {
    code: 'console.log("programacion".substr(7));',
    question: "¿Qué devuelve `\"programacion\".substr(7)` sin segundo argumento?",
    hint: "Sin length, extrae desde el índice 7 hasta el final de la cadena.",
    options: [
      { text: '"acion"', correct: true, feedback: "✅ Desde el índice 7 hasta el final de \"programacion\" es \"acion\"." },
      { text: '"cion"', correct: false, feedback: "❌ El índice 7 en \"programacion\" es 'a'." },
      { text: '"program"', correct: false, feedback: "❌ Empieza en el índice 7, no en 0." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Si se omite `length`, `substr(start)` extrae desde `start` hasta el final.",
  },
  {
    code: 'console.log("abcdef".substr(-2));',
    question: "¿Qué devuelve `\"abcdef\".substr(-2)`?",
    hint: "Un start negativo cuenta desde el final de la cadena (6 - 2 = 4).",
    options: [
      { text: '"ef"', correct: true, feedback: "✅ Empieza 2 caracteres antes del final (índice 4) → \"ef\"." },
      { text: '"ab"', correct: false, feedback: "❌ Los valores negativos en start cuentan desde el final." },
      { text: '"f"', correct: false, feedback: "❌ Toma desde 2 antes del final hasta el final (\"ef\")." },
      { text: "undefined", correct: false, feedback: "❌ substr() sí admite start negativo." },
    ],
    explanation: "`start` negativo se calcula como `Math.max(str.length + start, 0)`.",
  },
  {
    code: 'console.log("abcdef".substr(1, -3));',
    question: "⚠️ Caso trampa: el segundo argumento (`length`) es negativo (`-3`). ¿Qué devuelve `\"abcdef\".substr(1, -3)`?",
    hint: "Si length es negativo o 0, la cantidad de caracteres a extraer es 0 y devuelve string vacío \"\".",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Una longitud negativa equivale a 0 caracteres extraídos → \"\"." },
      { text: '"bcd"', correct: false, feedback: "❌ length no funciona como índice negativo de fin; si es <= 0 devuelve \"\"." },
      { text: '"a"', correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; devuelve \"\"." },
    ],
    explanation: "Cuando `length <= 0`, `substr()` retorna una cadena vacía `\"\"`.",
  },
  {
    code: 'console.log("hola".substr(2, 0));',
    question: "¿Qué devuelve `\"hola\".substr(2, 0)` cuando `length` es `0`?",
    hint: "Extraer 0 caracteres produce un string vacío.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Extraer 0 caracteres devuelve \"\"." },
      { text: '"l"', correct: false, feedback: "❌ 0 indica cantidad 0 de caracteres, no el índice 0." },
      { text: '"la"', correct: false, feedback: "❌ Con longitud 0 no toma caracteres." },
      { text: "undefined", correct: false, feedback: "❌ Retorna \"\"." },
    ],
    explanation: "Con `length = 0`, no se extrae ningún carácter y retorna `\"\"`.",
  },
  {
    code: 'let s = "NODE";\ns.substr(0, 2);\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.substr(0, 2)` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings son inmutables.",
    options: [
      { text: '"NODE"', correct: true, feedback: "✅ s sigue siendo \"NODE\"; substr() no muta el string." },
      { text: '"NO"', correct: false, feedback: "❌ \"NO\" es el retorno de substr(0, 2), no el nuevo valor de s." },
      { text: '"DE"', correct: false, feedback: "❌ s no cambia." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor." },
    ],
    explanation: "`substr()` retorna una nueva cadena y no modifica la original.",
  },
  {
    code: 'console.log("abcdef".substr(1, 3) === "abcdef".slice(1, 4));',
    question: "¿Qué devuelve `\"abcdef\".substr(1, 3) === \"abcdef\".slice(1, 4)`?",
    hint: "substr(1, 3) toma 3 caracteres desde índice 1 (\"bcd\"); slice(1, 4) toma índices 1, 2 y 3 (\"bcd\").",
    options: [
      { text: "true", correct: true, feedback: "✅ Ambos evalúan a \"bcd\", por lo que === es true." },
      { text: "false", correct: false, feedback: "❌ substr(1, 3) es \"bcd\" y slice(1, 4) también es \"bcd\"." },
      { text: "undefined", correct: false, feedback: "❌ === retorna un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación válida." },
    ],
    explanation: "En `substr(start, length)`, el segundo argumento es cantidad; en `slice(start, end)`, el segundo es índice final exclusivo.",
  },
  {
    code: 'console.log("abc".substr(10, 5));',
    question: "¿Qué devuelve `\"abc\".substr(10, 5)` cuando `start` supera la longitud del string?",
    hint: "El inicio se limita a str.length (3), por lo que no quedan caracteres disponibles.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Al superar la longitud, no hay caracteres desde esa posición → \"\"." },
      { text: "undefined", correct: false, feedback: "❌ substr() devuelve \"\", no undefined." },
      { text: '"abc"', correct: false, feedback: "❌ start 10 está más allá de \"abc\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "Si `start >= str.length`, `substr()` retorna `\"\"`.",
  },
  {
    code: 'console.log("abcdef".substr(-4, 2));',
    question: "¿Qué devuelve `\"abcdef\".substr(-4, 2)`?",
    hint: "-4 desde longitud 6 es el índice 2 ('c'), y length = 2 toma 2 caracteres ('c', 'd').",
    options: [
      { text: '"cd"', correct: true, feedback: "✅ Índice -4 es 'c' y length 2 toma \"cd\"." },
      { text: '"de"', correct: false, feedback: "❌ 'e' está en el índice 4 (-2)." },
      { text: '"bc"', correct: false, feedback: "❌ Empieza en el índice -4 ('c'), no en -5 ('b')." },
      { text: '"c"', correct: false, feedback: "❌ Toma 2 caracteres, no 1." },
    ],
    explanation: "Combina inicio en `-4` (índice `2`) con una longitud de `2` caracteres (`\"cd\"`).",
  },
  {
    code: 'console.log("".substr(0, 3));',
    question: "¿Qué devuelve `\"\".substr(0, 3)` sobre un string vacío?",
    hint: "Un string vacío no tiene caracteres para extraer.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" siempre devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string vacío \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\"." },
      { text: "3", correct: false, feedback: "❌ No retorna el argumento length." },
    ],
    explanation: "Sobre una cadena vacía, `substr()` devuelve `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.substr(): (start, length), negativos, casos trampa y diferencia con slice()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que en substr(start, length) el segundo parámetro es longitud, no índice final." };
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

function StringSubstrChallenge() {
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
  substr: {
    emoji: "✂️",
    title: "substr()",
    desc: "extrae desde start una cantidad length (legado)",
    color: "#c084fc",
    code: 'console.log("JAVASCRIPT".substr(0, 4)); // "JAVA"',
    role: "Centro de esta página: extrae una subcadena comenzando en start y tomando length caracteres (opcional). Método heredado; en código nuevo se prefiere slice().",
    extremo: "EXTRACCIÓN POR LONGITUD",
    accion: "LEE (START, LENGTH)",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(k)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae entre índices start y end (recomendado)",
    color: "#4ade80",
    code: 'console.log("JAVASCRIPT".slice(0, 4)); // "JAVA"',
    role: "Alternativa estándar moderna: slice(start, end) usa índices de inicio y fin (no cantidad de caracteres) y soporta negativos en ambos parámetros.",
    extremo: "EXTRACCIÓN ESTÁNDAR",
    accion: "CORTA (START, END)",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
  at: {
    emoji: "🎯",
    title: "at()",
    desc: "lee un solo carácter por índice (+ o -)",
    color: "#38bdf8",
    code: 'console.log("JAVASCRIPT".at(-1)); // "T"',
    role: "Acceso unitario: at() devuelve un único carácter en la posición indicada, mientras substr() extrae un tramo de texto.",
    extremo: "CARÁCTER INDIVIDUAL",
    accion: "LEE 1 CARÁCTER",
    retorno: "string | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "busca índice de una subcadena",
    color: "#fbbf24",
    code: 'console.log("JAVASCRIPT".indexOf("SCRIPT")); // 4',
    role: "Búsqueda de posición: indexOf() ubica dónde aparece un texto, mientras substr() corta a partir de una posición conocida.",
    extremo: "BÚSQUEDA DE ÍNDICE",
    accion: "DEVUELVE POSICIÓN",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function StringSubstrConceptMap() {
  const [selected, setSelected] = useState("substr");

  const positions = {
    substr: { x: 330, y: 170 },
    slice: { x: 40, y: 20 },
    at: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "substrConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sl", target: "slice", sh: "l", th: "b", label: "longitud vs índice final (slice)", color: "#4ade80", animated: true },
    { id: "e-at", target: "at", sh: "r", th: "b", label: "subcadena vs 1 carácter", color: "#38bdf8" },
    { id: "e-io", target: "indexOf", sh: "b", th: "t", label: "cortar por posición vs buscar", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "substr",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "substr" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-substr") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-substr", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.substr() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringSubstrPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✂️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.substr()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.substr()</code> es un método heredado de cadenas de texto que devuelve una porción de la cadena comenzando en el índice <code>start</code> y tomando una cantidad opcional de <code>length</code> caracteres, sin modificar la cadena original. En JavaScript moderno se desaconseja su uso nuevo en favor de <code>slice()</code> o <code>substring()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una forma histórica de extraer una subcadena indicando <strong>dónde empezar</strong> y <strong>cuántos caracteres tomar</strong> (a diferencia de <code>slice(start, end)</code>, cuyo segundo argumento es el índice final).
        </p>
        <CodeBlock code={'const codigo = "PROD-2026";\nconsole.log(codigo.substr(0, 4)); // "PROD"\nconsole.log(codigo.substr(5));    // "2026"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer un número fijo de caracteres a partir de un índice de inicio.</li>
          <li>Leer desde un desplazamiento negativo respecto al final de la cadena.</li>
          <li>Comprender o mantener código heredado que use <code>substr()</code> y migrarlo a <code>slice()</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>substr(start, length)</code> resuelve <code>start</code> (si es negativo, suma <code>str.length</code>, sin bajar de <code>0</code>). Si se omite <code>length</code>, lee hasta el final del string; si <code>length</code> es menor o igual a <code>0</code>, retorna <code>""</code>. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>start</code>: índice inicial de extracción (si es negativo, cuenta desde el final).</li>
              <li><code>length</code> (opcional): número de caracteres a extraer. Si se omite, va hasta el final.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve la subcadena extraída (o <code>""</code> si no hay caracteres en el rango); no muta el original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá valores de <code>start</code> (positivos o negativos) y <code>length</code> para ver qué caracteres se extraen.
        </p>
        <StringSubstrSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringSubstrExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringSubstrMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer cantidad fija de caracteres desde un índice</h4>
            <CodeBlock code={'console.log("abcdef".substr(1, 3)); // "bcd" (3 caracteres desde índice 1)'} />
          </div>
          <div className="example-item">
            <h4>2. Extraer con start negativo hasta el final</h4>
            <CodeBlock code={'console.log("abcdef".substr(-3)); // "def"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: confundir length con el índice final</h4>
            <CodeBlock code={'// "abcdef".substr(1, 3) → "bcd" (longitud 3), NO "bc" (que sería slice(1, 3))'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar length como índice final</strong>
              En <code>substr(start, length)</code>, el segundo argumento indica cuántos caracteres tomar, no dónde detenerse por índice.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un length negativo esperando cortar desde el final</strong>
              Si <code>length &lt;= 0</code>, <code>substr()</code> devuelve <code>""</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usarlo en código nuevo en lugar de slice()</strong>
              <code>substr()</code> está en desuso en la especificación; <code>slice()</code> es la opción recomendada.
            </div>
          </div>
        </div>

        <StringSubstrChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Lectura de campos de longitud fija:</strong> extraer bloques de ancho conocido en cadenas estructuradas.</li>
          <li><Briefcase size={14} /> <strong>Extracción desde el final:</strong> tomar los últimos caracteres de un identificador cuando se conoce su ancho.</li>
          <li><Briefcase size={14} /> <strong>Auditoría y migración de código legado:</strong> detectar llamadas a <code>substr()</code> y expresarlas con <code>slice()</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringSubstrConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>substr(start, length)</code> es como <strong>pararte en una letra y contar un paso fijo de <code>N</code> fichas</strong> para copiar ese tramo, dejando intacta la tira original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/substr" target="_blank" rel="noreferrer">
              String.prototype.substr()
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
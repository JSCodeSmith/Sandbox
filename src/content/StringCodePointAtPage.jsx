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
import "./StringCodePointAtPage.css";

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
function CodePointFlowNode({ data }) {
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

function CodePointConceptNode({ data }) {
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

const nodeTypes = { codePointFlow: CodePointFlowNode, codePointConcept: CodePointConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeCodePointAt(rawStr, rawIdx) {
  const base = String(rawStr);
  const len = base.length;
  const trimmed = String(rawIdx ?? "").trim();
  const parsed = trimmed === "" ? 0 : Number(trimmed);
  const pos = Number.isNaN(parsed) ? 0 : Math.trunc(parsed);

  const outOfRange = pos < 0 || pos >= len;
  const codePoint = outOfRange ? undefined : base.codePointAt(pos);
  const unitCode = outOfRange ? undefined : base.charCodeAt(pos);
  const isHighSurrogate = !outOfRange && unitCode >= 0xd800 && unitCode <= 0xdbff;
  const isLowSurrogate = !outOfRange && unitCode >= 0xdc00 && unitCode <= 0xdfff;

  const hex = codePoint !== undefined ? `0x${codePoint.toString(16).toUpperCase()}` : "—";

  return {
    base,
    len,
    pos,
    outOfRange,
    codePoint,
    unitCode,
    isHighSurrogate,
    isLowSurrogate,
    hex,
    reason: outOfRange
      ? `Índice ${pos} fuera del rango válido [0, ${Math.max(len - 1, 0)}]: codePointAt() devuelve undefined.`
      : isHighSurrogate
        ? `En el índice ${pos} hay un high surrogate (UTF-16 0x${unitCode.toString(16).toUpperCase()}): codePointAt() combina el par sustituto y devuelve el punto de código Unicode completo (${codePoint} / ${hex}).`
        : isLowSurrogate
          ? `En el índice ${pos} hay un low surrogate suelto (UTF-16 0x${unitCode.toString(16).toUpperCase()}): devuelve su valor de unidad de código (${codePoint} / ${hex}).`
          : `En el índice ${pos} (unidad "${base[pos]}") el punto de código Unicode es ${codePoint} (${hex}).`,
  };
}

function StringCodePointAtSimulator() {
  const [textInput, setTextInput] = useState("A🚀Z");
  const [posInput, setPosInput] = useState("1");

  const evalState = computeCodePointAt(textInput, posInput);

  const applyPreset = (txt, idx) => {
    setTextInput(txt);
    setPosInput(String(idx));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "A🚀Z" && posInput === "1" ? "active" : ""}`}
            onClick={() => applyPreset("A🚀Z", 1)}
          >
            Emoji en idx 1 (par sustituto)
          </button>
          <button
            className={`fe-pill-btn ${textInput === "A🚀Z" && posInput === "2" ? "active" : ""}`}
            onClick={() => applyPreset("A🚀Z", 2)}
          >
            Low surrogate en idx 2
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABC" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("ABC", 0)}
          >
            "A" en idx 0 (65)
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABC" && posInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("ABC", -1)}
          >
            Negativo -1 → undefined
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> ({evalState.len} unidades UTF-16) · Índice consultado: <code>{evalState.pos}</code>
          </div>

          <div className="cpa-units-row">
            {evalState.base.length > 0 ? (
              evalState.base.split("").map((unit, idx) => {
                const isTarget = !evalState.outOfRange && idx === evalState.pos;
                const uCode = evalState.base.charCodeAt(idx);
                const isSurr = uCode >= 0xd800 && uCode <= 0xdfff;
                return (
                  <div
                    key={idx}
                    className={`cpa-unit-cell ${isTarget ? "target" : ""} ${isSurr ? "surrogate-pair" : ""}`}
                  >
                    {isTarget && <span className="fe-step-badge">pos</span>}
                    <span className="cpa-unit-idx">u{idx}</span>
                    <span className="cpa-unit-val">{unit === " " ? "␣" : unit}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="cpa-controls-bar">
            <label className="muted" htmlFor="cpa-str"><code>str</code>:</label>
            <input
              id="cpa-str"
              type="text"
              className="cpa-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="cpa-pos"><code>pos</code>:</label>
            <input
              id="cpa-pos"
              type="number"
              className="cpa-num-input"
              value={posInput}
              onChange={(e) => setPosInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.codePoint !== undefined ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor retornado por codePointAt()</div>
          <div className="pop-return-value">
            {evalState.codePoint !== undefined ? `${evalState.codePoint} (${evalState.hex})` : "undefined"}
          </div>
          <div className="pop-return-type">
            {evalState.codePoint !== undefined
              ? "Número entero positivo que representa el punto de código Unicode."
              : "Fuera de los límites del string; no soporta índices negativos."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("A🚀Z", 1)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">code point</span>
          <motion.span key={String(evalState.codePoint)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.codePoint !== undefined ? evalState.codePoint : "undefined"}
          </motion.span>
          <span className="state-desc">Decimal Unicode.</span>
        </div>
        <div className="state-card">
          <span className="state-label">hex</span>
          <span className="state-value">{evalState.hex}</span>
          <span className="state-desc">Notación hexadecimal.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className={`state-value state-badge ${evalState.outOfRange ? "cpa-miss" : "cpa-ok"}`}>
            {evalState.outOfRange ? "⚠️ FUERA DE RANGO" : "🟣 CODE POINT"}
          </span>
          <span className="state-desc">{evalState.outOfRange ? "Retorna undefined." : "Lectura válida."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir pos a entero", line: "// Convierte pos a entero (por defecto 0); no ajusta negativos desde el final" },
  { tag: "paso 2 · validar rango [0, length)", line: "// Si pos < 0 o pos >= str.length, retorna undefined" },
  { tag: "paso 3 · leer punto de código Unicode", line: "// Combina par sustituto UTF-16 si corresponde o lee la unidad de código" },
  { tag: "paso 4 · retornar número o undefined", line: "return codePoint; // no muta el string original" },
];

function StringCodePointAtExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["cp1", "cp2", "cp3", "cp4"];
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
      id: "cp1", type: "codePointFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · RESOLVER POSICIÓN", title: "Entero pos (o 0)", desc: "Negativos quedan < 0", color: "#38bdf8", state: stateOf("cp1") },
    },
    {
      id: "cp2", type: "codePointFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VERIFICAR LÍMITES", title: "0 <= pos < length", desc: "Fuera de rango → undefined", color: "#fbbf24", state: stateOf("cp2") },
    },
    {
      id: "cp3", type: "codePointFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · RESOLVER CODE POINT", title: "Leer punto Unicode", desc: "Soporta pares sustitutos UTF-16", color: "#c084fc", state: stateOf("cp3") },
    },
    {
      id: "cp4", type: "codePointFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return number | undefined", desc: "String original intacto", color: "#4ade80", state: stateOf("cp4") },
    },
  ];

  const edges = [
    ["cp1", "cp2", "índice entero"],
    ["cp2", "cp3", "índice válido"],
    ["cp3", "cp4", "punto de código"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.codePointAt()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera codePointAt()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · codePointAt() retorna el punto de código Unicode o undefined"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringCodePointAtMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "🚀";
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
          <Play size={14} /> {phase === "running" ? "Leyendo…" : 'Ejecutar "🚀".codePointAt(0)'}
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
              <span className="mut-cell-value" style={{ fontSize: 15 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">codePointAt(0)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔢 PUNTO UNICODE" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? "128640" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "🚀".codePointAt(0) para ver el resultado.'}
        {phase === "running" && "⚙️ Calculando el punto de código Unicode..."}
        {phase === "done" && '✅ El string original sigue siendo "🚀" y codePointAt(0) devolvió 128640 (0x1F680).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("A".codePointAt(0));',
    question: "¿Qué devuelve `\"A\".codePointAt(0)`?",
    hint: "El punto de código Unicode de 'A' en decimal es 65 (0x41).",
    options: [
      { text: "65", correct: true, feedback: "✅ El punto de código de \"A\" es 65." },
      { text: '"A"', correct: false, feedback: "❌ codePointAt() devuelve un número, no un carácter." },
      { text: "97", correct: false, feedback: "❌ 97 corresponde a \"a\" minúscula." },
      { text: "undefined", correct: false, feedback: "❌ El índice 0 es válido." },
    ],
    explanation: "`\"A\".codePointAt(0)` devuelve el número `65`.",
  },
  {
    code: 'console.log("ABC".codePointAt(5));',
    question: "⚠️ Caso trampa: el índice `5` supera la longitud de `\"ABC\"`. ¿Qué devuelve `codePointAt(5)`?",
    hint: "A diferencia de charCodeAt(5) que devuelve NaN, codePointAt() devuelve undefined fuera de rango.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Fuera del rango válido, codePointAt() devuelve undefined." },
      { text: "NaN", correct: false, feedback: "❌ NaN es lo que devuelve charCodeAt(5); codePointAt(5) devuelve undefined." },
      { text: "-1", correct: false, feedback: "❌ No devuelve -1." },
      { text: "0", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "Cuando `pos` está fuera de `[0, str.length - 1]`, `codePointAt()` retorna `undefined`.",
  },
  {
    code: 'console.log("ABC".codePointAt(-1));',
    question: "⚠️ Caso trampa: ¿soporta `codePointAt(-1)` índices negativos desde el final?",
    hint: "codePointAt() no ajusta índices negativos desde el final; un índice negativo está fuera de rango.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ codePointAt(-1) devuelve undefined (no cuenta desde el final)." },
      { text: "67", correct: false, feedback: "❌ No lee el último carácter con índices negativos." },
      { text: "65", correct: false, feedback: "❌ No equivale al índice 0." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; retorna undefined." },
    ],
    explanation: "`codePointAt()` no admite indexación negativa desde el final; para `-1` retorna `undefined`.",
  },
  {
    code: 'console.log("🚀".codePointAt(0));',
    question: "¿Qué devuelve `\"🚀\".codePointAt(0)` sobre un emoji fuera del plano BMP?",
    hint: "Combina el par sustituto UTF-16 y devuelve el punto de código completo (128640).",
    options: [
      { text: "128640", correct: true, feedback: "✅ \"🚀\" corresponde al punto de código Unicode 128640 (0x1F680)." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve el punto de código entero 128640." },
      { text: "undefined", correct: false, feedback: "❌ El índice 0 existe y tiene el punto de código 128640." },
      { text: '"🚀"', correct: false, feedback: "❌ Retorna un número, no el emoji." },
    ],
    explanation: "`codePointAt(0)` sobre `\"🚀\"` devuelve `128640` (`0x1F680`).",
  },
  {
    code: 'let s = "Hola";\ns.codePointAt(0);\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.codePointAt(0)`. ¿Qué imprime `console.log(s)`?",
    hint: "Consultar un punto de código nunca modifica el string.",
    options: [
      { text: '"Hola"', correct: true, feedback: "✅ s no muta; sigue siendo \"Hola\"." },
      { text: "72", correct: false, feedback: "❌ 72 es el retorno de codePointAt(0), no el valor de s." },
      { text: '"ola"', correct: false, feedback: "❌ s conserva su valor original." },
      { text: "undefined", correct: false, feedback: "❌ s sigue valiendo \"Hola\"." },
    ],
    explanation: "`codePointAt()` es de solo lectura y no modifica el string original.",
  },
  {
    code: 'console.log("a".codePointAt());',
    question: "¿Qué devuelve `\"a\".codePointAt()` cuando se omite el argumento `pos`?",
    hint: "Si pos se omite, su valor por defecto es 0.",
    options: [
      { text: "97", correct: true, feedback: "✅ Sin argumento, pos vale 0 y devuelve 97 (código de \"a\")." },
      { text: "undefined", correct: false, feedback: "❌ pos toma 0 por defecto." },
      { text: "65", correct: false, feedback: "❌ 65 es \"A\"; \"a\" minúscula es 97." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve 97." },
    ],
    explanation: "Cuando se omite `pos`, `codePointAt()` evalúa en el índice `0` (`97`).",
  },
  {
    code: 'console.log(typeof "Z".codePointAt(0));',
    question: "¿Qué tipo devuelve `typeof \"Z\".codePointAt(0)`?",
    hint: "Cuando encuentra un punto de código, devuelve un número.",
    options: [
      { text: '"number"', correct: true, feedback: "✅ \"Z\".codePointAt(0) es 90, de tipo \"number\"." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve el código numérico, no un string." },
      { text: '"bigint"', correct: false, feedback: "❌ Es un number estándar." },
      { text: '"object"', correct: false, feedback: "❌ Es primitivo tipo number." },
    ],
    explanation: "`codePointAt(0)` sobre `\"Z\"` retorna `90` (`\"number\"`).",
  },
  {
    code: 'console.log("0".codePointAt(0));',
    question: "¿Qué devuelve `\"0\".codePointAt(0)` (el carácter `'0'`, no el número 0)?",
    hint: "El carácter '0' tiene código Unicode 48 (0x30).",
    options: [
      { text: "48", correct: true, feedback: "✅ El punto de código del carácter \"0\" es 48." },
      { text: "0", correct: false, feedback: "❌ 0 es el valor numérico, no el punto de código del carácter \"0\" (48)." },
      { text: "65", correct: false, feedback: "❌ 65 es \"A\"." },
      { text: "undefined", correct: false, feedback: "❌ El índice 0 es válido." },
    ],
    explanation: "El punto de código Unicode del carácter `\"0\"` es `48`.",
  },
  {
    code: 'console.log("AB".codePointAt(1));',
    question: "¿Qué devuelve `\"AB\".codePointAt(1)`?",
    hint: "'A' está en 0 (65) y 'B' está en el índice 1 (66).",
    options: [
      { text: "66", correct: true, feedback: "✅ En el índice 1 está \"B\", cuyo código es 66." },
      { text: "65", correct: false, feedback: "❌ 65 está en el índice 0 (\"A\")." },
      { text: "67", correct: false, feedback: "❌ 67 es \"C\"." },
      { text: "undefined", correct: false, feedback: "❌ El índice 1 existe en \"AB\"." },
    ],
    explanation: "`\"AB\".codePointAt(1)` lee `\"B\"` y retorna `66`.",
  },
  {
    code: 'console.log("".codePointAt(0));',
    question: "¿Qué devuelve `\"\".codePointAt(0)` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene índice 0.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ En un string vacío, el índice 0 está fuera de rango y retorna undefined." },
      { text: "0", correct: false, feedback: "❌ No devuelve 0; retorna undefined." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "Sobre `\"\"`, `codePointAt(0)` retorna `undefined`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.codePointAt(): puntos Unicode, pares sustitutos, límites y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que codePointAt() devuelve el punto de código Unicode o undefined fuera de rango." };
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

function StringCodePointAtChallenge() {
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
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "devuelve el punto de código Unicode en pos (o undefined fuera de rango)",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Centro de esta página: retorna un entero con el punto de código Unicode en la posición indicada (combinando pares sustitutos UTF-16 cuando aplica) o undefined si está fuera de rango.",
    extremo: "PUNTO DE CÓDIGO UNICODE",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO (strings inmutables)",
    costo: "O(1)",
  },
  charCodeAt: {
    emoji: "🧮",
    title: "charCodeAt()",
    desc: "devuelve la unidad UTF-16 de 16 bits (o NaN fuera de rango)",
    color: "#38bdf8",
    code: 'console.log("🚀".charCodeAt(0)); // 55357',
    role: "Unidad UTF-16 vs punto Unicode: charCodeAt() lee solo una unidad de código de 16 bits y devuelve NaN fuera de rango; codePointAt() resuelve pares sustitutos y devuelve undefined.",
    extremo: "UNIDAD UTF-16 (16 BITS)",
    accion: "LEE CODE UNIT EN POS",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
  charAt: {
    emoji: "🔤",
    title: "charAt()",
    desc: "devuelve la unidad de texto como string (o '' fuera de rango)",
    color: "#4ade80",
    code: 'console.log("Hola".charAt(1)); // "o"',
    role: "Carácter como string vs número: charAt() devuelve un string (o '' fuera de rango), mientras codePointAt() devuelve el valor numérico Unicode.",
    extremo: "LECTURA COMO STRING",
    accion: "DEVUELVE CARÁCTER",
    retorno: "string",
    muta: "NO",
    costo: "O(1)",
  },
  at: {
    emoji: "🎯",
    title: "at()",
    desc: "lee el elemento en el índice admitiendo negativos desde el final",
    color: "#fbbf24",
    code: 'console.log("Hola".at(-1)); // "a"',
    role: "Índices negativos desde el final: at() soporta índices negativos contando desde el final y retorna un string (o undefined); codePointAt() retorna el punto de código numérico.",
    extremo: "ÍNDICE CON NEGATIVOS",
    accion: "LEE POSICIÓN +/-",
    retorno: "string | undefined",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringCodePointAtConceptMap() {
  const [selected, setSelected] = useState("codePointAt");

  const positions = {
    codePointAt: { x: 330, y: 170 },
    charCodeAt: { x: 40, y: 20 },
    charAt: { x: 620, y: 20 },
    at: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "codePointConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-cca", target: "charCodeAt", sh: "l", th: "b", label: "punto Unicode vs unidad UTF-16", color: "#38bdf8", animated: true },
    { id: "e-ca", target: "charAt", sh: "r", th: "b", label: "número Unicode vs string", color: "#4ade80" },
    { id: "e-at", target: "at", sh: "b", th: "t", label: "code point vs índice negativo", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "codePointAt",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "codePointAt" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-codepointat") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-codepointat", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.codePointAt() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringCodePointAtPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔢</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.codePointAt()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.codePointAt()</code> es un método de cadenas de texto que devuelve un número entero no negativo que representa el punto de código Unicode del carácter ubicado en la posición indicada (<code>pos</code>), o <code>undefined</code> si la posición está fuera del rango válido.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método moderno para consultar el valor Unicode completo de un carácter en un string, manejando adecuadamente caracteres codificados mediante pares sustitutos UTF-16 (como muchos emojis y símbolos fuera del plano básico).
        </p>
        <CodeBlock code={'console.log("A".codePointAt(0)); // 65\nconsole.log("🚀".codePointAt(0)); // 128640'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el punto de código Unicode numérico de un carácter en una posición dada.</li>
          <li>Inspeccionar caracteres fuera del plano básico (emojis, símbolos especiales) con su código completo.</li>
          <li>Analizar o validar símbolos de texto sin mutar la cadena original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>codePointAt(pos)</code> convierte <code>pos</code> a entero (por defecto <code>0</code>). Si <code>pos</code> es menor que <code>0</code> o mayor o igual que <code>str.length</code>, devuelve <code>undefined</code>. Si hay un par sustituto válido en UTF-16, combina ambas unidades para devolver el punto de código Unicode completo; de lo contrario, retorna el valor numérico en esa posición. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>pos</code> (opcional, por defecto <code>0</code>): índice del carácter cuyo punto de código se desea obtener.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code> o <code>undefined</code></p>
            <p className="param-note">
              Devuelve el entero del punto de código Unicode o <code>undefined</code> si <code>pos</code> está fuera de rango.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas con letras o emojis y distintos valores de <code>pos</code> para observar el punto de código Unicode resultante.
        </p>
        <StringCodePointAtSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringCodePointAtExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringCodePointAtMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Código Unicode de un carácter ASCII</h4>
            <CodeBlock code={'console.log("H".codePointAt(0)); // 72'} />
          </div>
          <div className="example-item">
            <h4>2. Punto de código completo de un emoji</h4>
            <CodeBlock code={'console.log("🚀".codePointAt(0)); // 128640'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que codePointAt(-1) cuente desde el final</h4>
            <CodeBlock code={'// "ABC".codePointAt(-1) → undefined (fuera de rango; no soporta negativos como at(-1))'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir undefined con NaN fuera de rango</strong>
              <code>codePointAt()</code> devuelve <code>undefined</code> cuando <code>pos</code> está fuera de rango, a diferencia de <code>charCodeAt()</code> que devuelve <code>NaN</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar índices negativos esperando el último carácter</strong>
              Un índice negativo retorna <code>undefined</code>; no indexa desde el final.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve el carácter en lugar de su código</strong>
              Retorna un número entero (el punto de código Unicode), no un string.
            </div>
          </div>
        </div>

        <StringCodePointAtChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Inspección de símbolos y emojis:</strong> leer el punto de código Unicode exacto de caracteres especiales.</li>
          <li><Briefcase size={14} /> <strong>Análisis léxico y validación de texto:</strong> comprobar rangos numéricos de caracteres de forma segura.</li>
          <li><Briefcase size={14} /> <strong>Comparación con tablas o códigos Unicode:</strong> relacionar caracteres con sus identificadores numéricos sin mutar el texto.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringCodePointAtConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>codePointAt(pos)</code> es como <strong>consultar el número de ficha en el catálogo Unicode del símbolo ubicado en esa posición</strong>, sin mover ni alterar la cadena original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/codePointAt" target="_blank" rel="noreferrer">
              String.prototype.codePointAt()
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
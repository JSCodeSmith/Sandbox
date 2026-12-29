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
import "./StringIsWellFormedPage.css";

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
function IsWellFormedFlowNode({ data }) {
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

function IsWellFormedConceptNode({ data }) {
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

const nodeTypes = { isWellFormedFlow: IsWellFormedFlowNode, isWellFormedConcept: IsWellFormedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function decodeEscapes(raw) {
  return String(raw ?? "").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
}

function analyzeUnits(str) {
  const units = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const isHigh = code >= 0xd800 && code <= 0xdbff;
    const isLow = code >= 0xdc00 && code <= 0xdfff;
    units.push({ index: i, code, isHigh, isLow, isLone: false, label: str[i] });
  }

  let loneCount = 0;
  for (let i = 0; i < units.length; i++) {
    const u = units[i];
    if (u.isHigh) {
      const next = units[i + 1];
      if (next && next.isLow) {
        i++;
      } else {
        u.isLone = true;
        loneCount++;
      }
    } else if (u.isLow) {
      u.isLone = true;
      loneCount++;
    }
  }

  const wellFormed = str.isWellFormed();
  return { units, loneCount, wellFormed };
}

function StringIsWellFormedSimulator() {
  const [rawInput, setRawInput] = useState("ab\\uD800");

  const decoded = decodeEscapes(rawInput);
  const { units, loneCount, wellFormed } = analyzeUnits(decoded);

  const applyPreset = (val) => {
    setRawInput(val);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${rawInput === "ab\\uD800" ? "active" : ""}`}
            onClick={() => applyPreset("ab\\uD800")}
          >
            Lone leading (\uD800) → false
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "\\uDFFFab" ? "active" : ""}`}
            onClick={() => applyPreset("\\uDFFFab")}
          >
            Lone trailing (\uDFFF) → false
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "ab\\uD83D\\uDE04c" ? "active" : ""}`}
            onClick={() => applyPreset("ab\\uD83D\\uDE04c")}
          >
            Par válido (😄) → true
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "Hola mundo" ? "active" : ""}`}
            onClick={() => applyPreset("Hola mundo")}
          >
            Texto normal → true
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Unidades UTF-16: <code>{units.length}</code> · Surrogates sueltos detectados: <code>{loneCount}</code>
          </div>

          <div className="iwf-units-row">
            {units.length > 0 ? (
              units.map((u) => {
                const hex = `0x${u.code.toString(16).toUpperCase().padStart(4, "0")}`;
                return (
                  <div
                    key={u.index}
                    className={`iwf-unit-cell ${u.isLone ? "lone" : u.isHigh || u.isLow ? "paired" : ""}`}
                  >
                    {u.isLone && <span className="fe-step-badge">suelto</span>}
                    <span className="iwf-unit-idx">u{u.index} · {hex}</span>
                    <span className="iwf-unit-val">{u.isLone ? "⚠️" : u.label === " " ? "␣" : u.label}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code> (sin surrogates sueltos → <code>true</code>)</span>
            )}
          </div>

          <div className="iwf-controls-bar">
            <label className="muted" htmlFor="iwf-str"><code>str</code> (admite escapes <code>\uD800</code>):</label>
            <input
              id="iwf-str"
              type="text"
              className="iwf-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">
            {wellFormed
              ? "No contiene surrogates sueltos (ni high surrogates sin low surrogate ni low surrogates sin high surrogate) → isWellFormed() devuelve true."
              : `Contiene ${loneCount} surrogate(s) suelto(s) en UTF-16 (por ejemplo encodeURI() lanzaría URIError sobre esta cadena) → isWellFormed() devuelve false.`}
          </div>
        </div>

        <div className={`pop-return ${wellFormed ? "has" : ""}`}>
          <div className="pop-return-label">📤 Booleano retornado por isWellFormed()</div>
          <div className="pop-return-value">
            {String(wellFormed)}
          </div>
          <div className="pop-return-type">
            Retorna <code>true</code> si el string no tiene surrogates sueltos y <code>false</code> si contiene al menos uno.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("ab\\uD800")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span key={String(wellFormed)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {String(wellFormed)}
          </motion.span>
          <span className="state-desc">Booleano retornado.</span>
        </div>
        <div className="state-card">
          <span className="state-label">sueltos</span>
          <span className="state-value">{loneCount}</span>
          <span className="state-desc">Lone surrogates hallados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Solo inspecciona el string.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado UTF-16</span>
          <span className={`state-value state-badge ${wellFormed ? "iwf-ok" : "iwf-bad"}`}>
            {wellFormed ? "✅ WELL-FORMED" : "❌ LONE SURROGATE"}
          </span>
          <span className="state-desc">{wellFormed ? "Seguro para encodeURI()." : "Requiere toWellFormed()."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recorrer unidades UTF-16", line: "// Inspecciona las unidades de código de 16 bits del string" },
  { tag: "paso 2 · detectar surrogates sueltos", line: "// Busca high surrogates (0xD800..0xDBFF) sin low surrogate (0xDC00..0xDFFF) o viceversa" },
  { tag: "paso 3 · determinar validez", line: "// Sin surrogates sueltos → true; con algún surrogate suelto → false" },
  { tag: "paso 4 · retornar booleano", line: "return Boolean(isValid); // no muta el string original" },
];

function StringIsWellFormedExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["wf1", "wf2", "wf3", "wf4"];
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
      id: "wf1", type: "isWellFormedFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER UNIDADES", title: "Recorrer código UTF-16", desc: "Analiza unidades de 16 bits", color: "#38bdf8", state: stateOf("wf1") },
    },
    {
      id: "wf2", type: "isWellFormedFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BUSCAR SUELTOS", title: "Detectar lone surrogates", desc: "Pares válidos no son sueltos", color: "#fbbf24", state: stateOf("wf2") },
    },
    {
      id: "wf3", type: "isWellFormedFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · EVALUAR FORMATO", title: "¿Sin surrogates sueltos?", desc: "0 sueltos → true · >=1 → false", color: "#4ade80", state: stateOf("wf3") },
    },
    {
      id: "wf4", type: "isWellFormedFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO BOOLEAN", title: "return true | false", desc: "String original intacto", color: "#c084fc", state: stateOf("wf4") },
    },
  ];

  const edges = [
    ["wf1", "wf2", "unidades UTF-16"],
    ["wf2", "wf3", "conteo de sueltos"],
    ["wf3", "wf4", "resultado booleano"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.isWellFormed()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera isWellFormed()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · isWellFormed() retorna true o false sin mutar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringIsWellFormedMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "ab\\uD800";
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
          <Play size={14} /> {phase === "running" ? "Verificando…" : 'Ejecutar ("ab\\uD800").isWellFormed()'}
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
          <span className="mut-arrow-label">isWellFormed()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔘 BOOLEANO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">valor retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? "false" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar ("ab\\uD800").isWellFormed() para ver el resultado.'}
        {phase === "running" && "⚙️ Buscando surrogates sueltos en el string..."}
        {phase === "done" && '✅ El string original sigue intacto y isWellFormed() devolvió false.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola".isWellFormed());',
    question: "¿Qué devuelve `\"Hola\".isWellFormed()` sobre un string normal?",
    hint: "No contiene surrogates sueltos; devuelve true.",
    options: [
      { text: "true", correct: true, feedback: "✅ \"Hola\" no tiene surrogates sueltos, así que devuelve true." },
      { text: "false", correct: false, feedback: "❌ \"Hola\" es una cadena bien formada (true)." },
      { text: "undefined", correct: false, feedback: "❌ isWellFormed() siempre devuelve un booleano." },
      { text: '"Hola"', correct: false, feedback: "❌ Devuelve true o false, no el string." },
    ],
    explanation: "`\"Hola\".isWellFormed()` devuelve `true` porque no contiene surrogates sueltos.",
  },
  {
    code: 'console.log("ab\\uD800".isWellFormed());',
    question: "⚠️ Caso trampa: `\\uD800` es un surrogate suelto sin su pareja. ¿Qué devuelve `isWellFormed()`?",
    hint: "Un surrogate suelto hace que la cadena no esté bien formada en UTF-16 → false.",
    options: [
      { text: "false", correct: true, feedback: "✅ Contiene un lone surrogate (\\uD800), por lo que devuelve false." },
      { text: "true", correct: false, feedback: "❌ Un surrogate suelto rompe la buena formación UTF-16." },
      { text: "URIError", correct: false, feedback: "❌ isWellFormed() no lanza error; devuelve false." },
      { text: "null", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`\"ab\\uD800\".isWellFormed()` devuelve `false` porque `\\uD800` es un surrogate suelto.",
  },
  {
    code: 'console.log("ab\\uD83D\\uDE04c".isWellFormed());',
    question: "¿Qué devuelve `\"ab\\uD83D\\uDE04c\".isWellFormed()` donde `\\uD83D\\uDE04` forman un par sustituto completo (`😄`)?",
    hint: "Cuando el par sustituto está completo (high + low), no es un surrogate suelto.",
    options: [
      { text: "true", correct: true, feedback: "✅ El par sustituto está completo (\"😄\"), por lo que es true." },
      { text: "false", correct: false, feedback: "❌ No es un lone surrogate; ambos forman un par válido." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un booleano (true)." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "Un par sustituto válido (`\\uD83D\\uDE04`) está bien formado, por lo que `isWellFormed()` retorna `true`.",
  },
  {
    code: 'console.log("".isWellFormed());',
    question: "¿Qué devuelve `\"\".isWellFormed()` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene surrogates sueltos.",
    options: [
      { text: "true", correct: true, feedback: "✅ Una cadena vacía no contiene surrogates sueltos y devuelve true." },
      { text: "false", correct: false, feedback: "❌ No hay surrogates sueltos en \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
      { text: "null", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`\"\".isWellFormed()` devuelve `true`.",
  },
  {
    code: 'let s = "ab\\uD800";\ns.isWellFormed();\nconsole.log(s.isWellFormed());',
    question: "⚠️ Caso trampa: llamar a `isWellFormed()` ¿repara o modifica el string `s`?",
    hint: "isWellFormed() solo consulta el estado y devuelve un booleano; no altera s.",
    options: [
      { text: "false", correct: true, feedback: "✅ isWellFormed() no modifica s; sigue teniendo \\uD800 y devuelve false." },
      { text: "true", correct: false, feedback: "❌ isWellFormed() no corrige surrogates sueltos (para reemplazarlos existe toWellFormed())." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
      { text: "URIError", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`isWellFormed()` solo verifica y devuelve un booleano sin modificar `s`.",
  },
  {
    code: 'console.log(typeof "test".isWellFormed());',
    question: "¿Qué tipo devuelve `typeof \"test\".isWellFormed()`?",
    hint: "Es un método predicado que devuelve true o false.",
    options: [
      { text: '"boolean"', correct: true, feedback: "✅ El valor retornado es de tipo \"boolean\"." },
      { text: '"string"', correct: false, feedback: "❌ No devuelve un string; devuelve true o false." },
      { text: '"number"', correct: false, feedback: "❌ Es un booleano." },
      { text: '"undefined"', correct: false, feedback: "❌ Es un booleano." },
    ],
    explanation: "`String.prototype.isWellFormed()` siempre retorna un `boolean` (`\"boolean\"`).",
  },
  {
    code: 'console.log("\\uDFFFab".isWellFormed());',
    question: "¿Qué devuelve `\"\\uDFFFab\".isWellFormed()` con un low surrogate al inicio?",
    hint: "Un low surrogate (0xDC00..0xDFFF) sin high surrogate previo es un surrogate suelto.",
    options: [
      { text: "false", correct: true, feedback: "✅ \\uDFFF sin su par previo es un lone surrogate → false." },
      { text: "true", correct: false, feedback: "❌ Es un lone surrogate, por lo que devuelve false." },
      { text: "RangeError", correct: false, feedback: "❌ Devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`\\uDFFF` sin un high surrogate válido delante es un surrogate suelto, retornando `false`.",
  },
  {
    code: 'console.log("🚀".isWellFormed());',
    question: "¿Qué devuelve `\"🚀\".isWellFormed()`?",
    hint: "El emoji \"🚀\" está codificado con un par sustituto completo y válido.",
    options: [
      { text: "true", correct: true, feedback: "✅ \"🚀\" es un carácter Unicode válido y bien formado → true." },
      { text: "false", correct: false, feedback: "❌ \"🚀\" está bien formado en UTF-16." },
      { text: "128640", correct: false, feedback: "❌ 128640 es su code point; isWellFormed() devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`\"🚀\".isWellFormed()` devuelve `true`.",
  },
  {
    code: 'console.log("123".isWellFormed());',
    question: "¿Qué devuelve `\"123\".isWellFormed()`?",
    hint: "Solo dígitos ASCII; no contiene surrogates sueltos.",
    options: [
      { text: "true", correct: true, feedback: "✅ \"123\" está bien formado y devuelve true." },
      { text: "false", correct: false, feedback: "❌ Devuelve true." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`\"123\".isWellFormed()` devuelve `true`.",
  },
  {
    code: 'console.log("ab\\uD800".toWellFormed().isWellFormed());',
    question: "¿Qué devuelve `\"ab\\uD800\".toWellFormed().isWellFormed()`?",
    hint: "toWellFormed() reemplaza surrogates sueltos por U+FFFD, dejando un string bien formado.",
    options: [
      { text: "true", correct: true, feedback: "✅ Tras toWellFormed(), el nuevo string ya no tiene surrogates sueltos → true." },
      { text: "false", correct: false, feedback: "❌ toWellFormed() reemplaza el lone surrogate por U+FFFD, resultando bien formado." },
      { text: "URIError", correct: false, feedback: "❌ No lanza error; devuelve true." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve true." },
    ],
    explanation: "`toWellFormed()` reemplaza los surrogates sueltos por `U+FFFD`, por lo que `.isWellFormed()` sobre el resultado es `true`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.isWellFormed(): lone surrogates, pares UTF-16, inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que isWellFormed() devuelve true si no hay surrogates sueltos y false si los hay." };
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

function StringIsWellFormedChallenge() {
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
  isWellFormed: {
    emoji: "✅",
    title: "isWellFormed()",
    desc: "indica con un booleano si el string no contiene surrogates sueltos",
    color: "#4ade80",
    code: 'console.log("ab\\uD800".isWellFormed()); // false\nconsole.log("Hola".isWellFormed()); // true',
    role: "Centro de esta página: devuelve true si el string no tiene lone surrogates y false si contiene al menos uno, sin mutar la cadena.",
    extremo: "VALIDACIÓN UTF-16",
    accion: "DETECTA LONE SURROGATES",
    retorno: "boolean",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  toWellFormed: {
    emoji: "🛠️",
    title: "toWellFormed()",
    desc: "reemplaza surrogates sueltos por U+FFFD en un nuevo string",
    color: "#38bdf8",
    code: 'console.log("ab\\uD800".toWellFormed()); // "ab"',
    role: "Saneamiento de cadena: toWellFormed() devuelve un nuevo string sustituyendo cualquier lone surrogate por el carácter de reemplazo U+FFFD.",
    extremo: "REPARACIÓN UTF-16",
    accion: "REEMPLAZA POR U+FFFD",
    retorno: "string",
    muta: "NO (retorna nuevo string)",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "lee el punto de código Unicode en una posición del string",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Puntos de código Unicode: codePointAt() lee el punto de código numérico en una posición, combinando pares sustitutos cuando están completos.",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  charCodeAt: {
    emoji: "🧮",
    title: "charCodeAt()",
    desc: "lee la unidad de código UTF-16 de 16 bits en un índice",
    color: "#fbbf24",
    code: 'console.log("\\uD800".charCodeAt(0)); // 55296',
    role: "Unidades de 16 bits: charCodeAt() permite inspeccionar directamente el valor numérico de 16 bits de cada unidad UTF-16.",
    extremo: "UNIDAD UTF-16 (16 BITS)",
    accion: "LEE CODE UNIT EN ÍNDICE",
    retorno: "number | NaN",
    muta: "NO",
    costo: "O(1)",
  },
};

function StringIsWellFormedConceptMap() {
  const [selected, setSelected] = useState("isWellFormed");

  const positions = {
    isWellFormed: { x: 330, y: 170 },
    toWellFormed: { x: 40, y: 20 },
    codePointAt: { x: 620, y: 20 },
    charCodeAt: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "isWellFormedConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-twf", target: "toWellFormed", sh: "l", th: "b", label: "verificar vs reemplazar sueltos", color: "#38bdf8", animated: true },
    { id: "e-cpa", target: "codePointAt", sh: "r", th: "b", label: "formato UTF-16 vs code point", color: "#c084fc" },
    { id: "e-cca", target: "charCodeAt", sh: "b", th: "t", label: "validación vs unidad de 16 bits", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "isWellFormed",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "isWellFormed" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-iswellformed") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-iswellformed", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.isWellFormed() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringIsWellFormedPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✅</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.isWellFormed()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.isWellFormed()</code> es un método de cadenas de texto que devuelve un booleano que indica si la cadena contiene o no algún surrogate suelto (<em>lone surrogate</em>) en su codificación UTF-16.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de inspección que comprueba si todas las unidades UTF-16 de un string forman secuencias válidas (caracteres del plano básico o pares sustitutos completos), devolviendo <code>true</code> cuando no hay surrogates sueltos y <code>false</code> cuando sí los hay.
        </p>
        <CodeBlock code={'console.log("Hola".isWellFormed()); // true\nconsole.log("ab\\uD800".isWellFormed()); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Detectar cadenas con surrogates sueltos antes de pasarlas a funciones sensibles al formato como <code>encodeURI()</code>.</li>
          <li>Validar texto entrante antes de serializar, codificar o procesar caracteres Unicode.</li>
          <li>Comprobar de forma rápida e inmutable si un string está bien formado en UTF-16.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>str.isWellFormed()</code> inspecciona las unidades de código UTF-16 de <code>str</code> para verificar si existe algún <em>lone surrogate</em> (un high surrogate sin low surrogate siguiente o un low surrogate sin high surrogate anterior). Si no encuentra surrogates sueltos retorna <code>true</code>; si encuentra alguno retorna <code>false</code>. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>No recibe parámetros.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code> (<code>true</code> o <code>false</code>)</p>
            <p className="param-note">
              Devuelve <code>true</code> si no hay surrogates sueltos y <code>false</code> si contiene algún surrogate suelto.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de unidades UTF-16 + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas normales, pares sustitutos completos o surrogates sueltos (como <code>\uD800</code> o <code>\uDFFF</code>) para ver qué devuelve <code>isWellFormed()</code>.
        </p>
        <StringIsWellFormedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringIsWellFormedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringIsWellFormedMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Cadena bien formada</h4>
            <CodeBlock code={'console.log("Hola".isWellFormed()); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Cadena con lone surrogate</h4>
            <CodeBlock code={'console.log("ab\\uD800".isWellFormed()); // false'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que isWellFormed() repare el string en lugar de solo comprobarlo</h4>
            <CodeBlock code={'// "ab\\uD800".isWellFormed() → false (para obtener una copia saneada usá .toWellFormed())'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que isWellFormed() corrige o reemplaza surrogates sueltos</strong>
              Solo devuelve un booleano; para reemplazar surrogates sueltos por <code>U+FFFD</code> existe <code>toWellFormed()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir un par sustituto válido con un surrogate suelto</strong>
              Un par sustituto completo (high + low surrogate) forma un carácter válido y da <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar cadenas con lone surrogates a encodeURI() sin validar</strong>
              <code>encodeURI()</code> lanza <code>URIError</code> ante cadenas que no están bien formadas.
            </div>
          </div>
        </div>

        <StringIsWellFormedChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Guardia antes de codificar URIs:</strong> comprobar <code>str.isWellFormed()</code> antes de llamar a <code>encodeURI()</code>.</li>
          <li><Briefcase size={14} /> <strong>Validación de entradas de texto:</strong> detectar secuencias UTF-16 mal formadas provenientes de fuentes externas o binarias.</li>
          <li><Briefcase size={14} /> <strong>Diagnóstico Unicode:</strong> identificar rápidamente si una cadena contiene surrogates sueltos sin mutarla.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringIsWellFormedConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>isWellFormed()</code> es como <strong>revisar que todas las piezas de un rompecabezas doble en UTF-16 estén emparejadas y ninguna haya quedado suelta</strong>, devolviendo sí o no sin tocar las piezas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed" target="_blank" rel="noreferrer">
              String.prototype.isWellFormed()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed" target="_blank" rel="noreferrer">
              String.prototype.toWellFormed()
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
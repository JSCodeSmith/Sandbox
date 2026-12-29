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
import "./StringToWellFormedPage.css";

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
function ToWellFormedFlowNode({ data }) {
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

function ToWellFormedConceptNode({ data }) {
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

const nodeTypes = { toWellFormedFlow: ToWellFormedFlowNode, toWellFormedConcept: ToWellFormedConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function decodeEscapes(raw) {
  return String(raw ?? "").replace(/\\u([0-9a-fA-F]{4})/g, (_, hex) =>
    String.fromCharCode(parseInt(hex, 16))
  );
}

function buildWellFormedPreview(str) {
  const rawUnits = [];
  for (let i = 0; i < str.length; i++) {
    const code = str.charCodeAt(i);
    const isHigh = code >= 0xd800 && code <= 0xdbff;
    const isLow = code >= 0xdc00 && code <= 0xdfff;
    rawUnits.push({ index: i, code, isHigh, isLow, replaced: false, outChar: str[i], outCode: code });
  }

  let replacedCount = 0;
  for (let i = 0; i < rawUnits.length; i++) {
    const u = rawUnits[i];
    if (u.isHigh) {
      const next = rawUnits[i + 1];
      if (next && next.isLow) {
        i++;
      } else {
        u.replaced = true;
        u.outChar = "\uFFFD";
        u.outCode = 0xfffd;
        replacedCount++;
      }
    } else if (u.isLow) {
      u.replaced = true;
      u.outChar = "\uFFFD";
      u.outCode = 0xfffd;
      replacedCount++;
    }
  }

  const result = str.toWellFormed();
  return { rawUnits, replacedCount, result };
}

function StringToWellFormedSimulator() {
  const [rawInput, setRawInput] = useState("ab\\uD800");

  const decoded = decodeEscapes(rawInput);
  const { rawUnits, replacedCount, result } = buildWellFormedPreview(decoded);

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
            Lone leading (\uD800 → )
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "\\uDFFFab" ? "active" : ""}`}
            onClick={() => applyPreset("\\uDFFFab")}
          >
            Lone trailing (\uDFFF → )
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "ab\\uD83D\\uDE04c" ? "active" : ""}`}
            onClick={() => applyPreset("ab\\uD83D\\uDE04c")}
          >
            Par válido (😄 intacto)
          </button>
          <button
            className={`fe-pill-btn ${rawInput === "Hola" ? "active" : ""}`}
            onClick={() => applyPreset("Hola")}
          >
            Sin cambios ("Hola")
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Unidades UTF-16: <code>{rawUnits.length}</code> · Reemplazos por U+FFFD (): <code>{replacedCount}</code>
          </div>

          <div className="twf-units-row">
            {rawUnits.length > 0 ? (
              rawUnits.map((u) => {
                const hex = `0x${u.outCode.toString(16).toUpperCase().padStart(4, "0")}`;
                return (
                  <div
                    key={u.index}
                    className={`twf-unit-cell ${u.replaced ? "replaced" : u.isHigh || u.isLow ? "paired" : ""}`}
                  >
                    {u.replaced && <span className="fe-step-badge">U+FFFD</span>}
                    <span className="twf-unit-idx">u{u.index} · {hex}</span>
                    <span className="twf-unit-val">{u.outChar === " " ? "␣" : u.outChar}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code> → retorna <code>""</code></span>
            )}
          </div>

          <div className="twf-controls-bar">
            <label className="muted" htmlFor="twf-str"><code>str</code> (admite escapes <code>\uD800</code>):</label>
            <input
              id="twf-str"
              type="text"
              className="twf-text-input"
              value={rawInput}
              onChange={(e) => setRawInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">
            {replacedCount > 0
              ? `Se reemplazaron ${replacedCount} surrogate(s) suelto(s) por U+FFFD ("") en un nuevo string → result.isWellFormed() es ${String(result.isWellFormed())}.`
              : `No había surrogates sueltos; devuelve una cadena bien formada ("${result}") sin mutar el original.`}
          </div>
        </div>

        <div className={`pop-return ${result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por toWellFormed()</div>
          <div className="pop-return-value">
            "{result}"
          </div>
          <div className="pop-return-type">
            Reemplaza cada surrogate suelto por <code>U+FFFD</code> (); nunca muta el string original.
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
          <span className="state-label">reemplazos</span>
          <motion.span key={String(replacedCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {replacedCount}
          </motion.span>
          <span className="state-desc">Surrogates → U+FFFD.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{result.length}</span>
          <span className="state-desc">Unidades del string final.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">salida</span>
          <span className="state-value state-badge twf-ok">
            {result.isWellFormed() ? "🛠️ WELL-FORMED" : "⚠️ REVISAR"}
          </span>
          <span className="state-desc">Sin surrogates sueltos.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer unidades UTF-16", line: "// Recorre las unidades de código de 16 bits del string original" },
  { tag: "paso 2 · identificar surrogates sueltos", line: "// Detecta high surrogates sin low surrogate siguiente o low surrogates sin high previo" },
  { tag: "paso 3 · sustituir por U+FFFD", line: "// Reemplaza cada lone surrogate por U+FFFD () conservando pares válidos" },
  { tag: "paso 4 · retornar nuevo string", line: "return wellFormedStr; // string original permanece intacto" },
];

function StringToWellFormedExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["tw1", "tw2", "tw3", "tw4"];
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
      id: "tw1", type: "toWellFormedFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LEER UNIDADES", title: "Recorrer UTF-16", desc: "Analiza unidades de 16 bits", color: "#38bdf8", state: stateOf("tw1") },
    },
    {
      id: "tw2", type: "toWellFormedFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · HALLAR SUELTOS", title: "Detectar lone surrogates", desc: "Respeta pares sustitutos válidos", color: "#fbbf24", state: stateOf("tw2") },
    },
    {
      id: "tw3", type: "toWellFormedFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SUSTITUIR", title: "Reemplazar por U+FFFD", desc: "Cada suelto pasa a ", color: "#4ade80", state: stateOf("tw3") },
    },
    {
      id: "tw4", type: "toWellFormedFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO STRING", title: "return wellFormedStr", desc: "Nuevo string; original intacto", color: "#c084fc", state: stateOf("tw4") },
    },
  ];

  const edges = [
    ["tw1", "tw2", "unidades UTF-16"],
    ["tw2", "tw3", "surrogates sueltos"],
    ["tw3", "tw4", "cadena saneada"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.toWellFormed()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera toWellFormed()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toWellFormed() retorna un nuevo string bien formado"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringToWellFormedMutationDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Transformando…" : 'Ejecutar ("ab\\uD800").toWellFormed()'}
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
          <span className="mut-arrow-label">toWellFormed()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🛠️ NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '"ab"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar ("ab\\uD800").toWellFormed() para ver la transformación.'}
        {phase === "running" && "⚙️ Reemplazando surrogate suelto por U+FFFD..."}
        {phase === "done" && '✅ El string original sigue intacto y toWellFormed() devolvió "ab".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola".toWellFormed());',
    question: "¿Qué devuelve `\"Hola\".toWellFormed()` sobre una cadena sin surrogates sueltos?",
    hint: "Si no hay surrogates sueltos, devuelve una cadena con el mismo texto.",
    options: [
      { text: '"Hola"', correct: true, feedback: "✅ \"Hola\" ya está bien formada y devuelve \"Hola\"." },
      { text: "true", correct: false, feedback: "❌ toWellFormed() devuelve un string, no un booleano (ese es isWellFormed())." },
      { text: '""', correct: false, feedback: "❌ Conserva el contenido \"Hola\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el string \"Hola\"." },
    ],
    explanation: "`\"Hola\".toWellFormed()` retorna el string `\"Hola\"`.",
  },
  {
    code: 'console.log("ab\\uD800".toWellFormed());',
    question: "⚠️ Caso trampa: `\\uD800` es un surrogate suelto. ¿Qué reemplazo inserta `toWellFormed()`?",
    hint: "Cada surrogate suelto se reemplaza por el carácter de reemplazo Unicode U+FFFD (\"\").",
    options: [
      { text: '"ab"', correct: true, feedback: "✅ El surrogate suelto \\uD800 se reemplaza por U+FFFD (\"\") → \"ab\"." },
      { text: '"ab"', correct: false, feedback: "❌ No elimina el surrogate suelto; lo reemplaza por U+FFFD (\"\")." },
      { text: "false", correct: false, feedback: "❌ toWellFormed() retorna un string, no false." },
      { text: "URIError", correct: false, feedback: "❌ Precisamente evita errores en funciones como encodeURI()." },
    ],
    explanation: "`toWellFormed()` reemplaza cada surrogate suelto por `U+FFFD` (`\"\"`), produciendo `\"ab\"`.",
  },
  {
    code: 'let s = "ab\\uD800";\ns.toWellFormed();\nconsole.log(s.isWellFormed());',
    question: "⚠️ Caso trampa: se llama `s.toWellFormed()` sin reasignar. ¿Qué imprime `console.log(s.isWellFormed())`?",
    hint: "Los strings son inmutables; s no cambia.",
    options: [
      { text: "false", correct: true, feedback: "✅ s sigue siendo \"ab\\uD800\", por lo que s.isWellFormed() sigue devolviendo false." },
      { text: "true", correct: false, feedback: "❌ toWellFormed() no muta s; retorna un string nuevo." },
      { text: '"ab"', correct: false, feedback: "❌ s.isWellFormed() devuelve un booleano, no el string." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "`toWellFormed()` no muta `s`; `s` conserva el surrogate suelto y `s.isWellFormed()` sigue siendo `false`.",
  },
  {
    code: 'console.log("ab\\uD83D\\uDE04c".toWellFormed());',
    question: "¿Qué devuelve `\"ab\\uD83D\\uDE04c\".toWellFormed()` cuando `\\uD83D\\uDE04` forman un par sustituto válido (`😄`)?",
    hint: "Los pares sustitutos válidos no son surrogates sueltos y se preservan.",
    options: [
      { text: '"ab😄c"', correct: true, feedback: "✅ El par sustituto válido se conserva intacto como \"😄\"." },
      { text: '"abc"', correct: false, feedback: "❌ Como el par sustituto está completo, no se reemplaza por ." },
      { text: "true", correct: false, feedback: "❌ Devuelve el string \"ab😄c\"." },
      { text: '"abc"', correct: false, feedback: "❌ Conserva el emoji \"😄\"." },
    ],
    explanation: "Un par sustituto completo es válido y se mantiene como `\"😄\"` en el string retornado.",
  },
  {
    code: 'console.log("".toWellFormed());',
    question: "¿Qué devuelve `\"\".toWellFormed()` sobre una cadena vacía?",
    hint: "Una cadena vacía retorna una cadena vacía.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" devuelve \"\"." },
      { text: '""', correct: false, feedback: "❌ No hay surrogates sueltos que reemplazar." },
      { text: "true", correct: false, feedback: "❌ Devuelve un string vacío \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "`\"\".toWellFormed()` devuelve `\"\"`.",
  },
  {
    code: 'console.log(typeof "abc".toWellFormed());',
    question: "¿Qué tipo devuelve `typeof \"abc\".toWellFormed()`?",
    hint: "Siempre retorna un string.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ toWellFormed() siempre retorna un \"string\"." },
      { text: '"boolean"', correct: false, feedback: "❌ isWellFormed() devuelve boolean; toWellFormed() devuelve string." },
      { text: '"object"', correct: false, feedback: "❌ Es primitivo tipo string." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un string." },
    ],
    explanation: "`String.prototype.toWellFormed()` devuelve un `string`.",
  },
  {
    code: 'console.log("\\uDFFFab".toWellFormed());',
    question: "¿Qué devuelve `\"\\uDFFFab\".toWellFormed()`?",
    hint: "\\uDFFF al inicio es un low surrogate suelto y pasa a \"\".",
    options: [
      { text: '"ab"', correct: true, feedback: "✅ El lone low surrogate \\uDFFF se convierte en \"\", dando \"ab\"." },
      { text: '"ab"', correct: false, feedback: "❌ Reemplaza por \"\", no lo elimina." },
      { text: "false", correct: false, feedback: "❌ Devuelve un string, no false." },
      { text: '"\\uDFFFab"', correct: false, feedback: "❌ Sustituye el surrogate suelto por U+FFFD." },
    ],
    explanation: "`\\uDFFF` suelto se reemplaza por `\"\"`, retornando `\"ab\"`.",
  },
  {
    code: 'console.log("🚀".toWellFormed());',
    question: "¿Qué devuelve `\"🚀\".toWellFormed()`?",
    hint: "\"🚀\" ya está bien formado; devuelve \"🚀\".",
    options: [
      { text: '"🚀"', correct: true, feedback: "✅ \"🚀\" ya está bien formado y retorna \"🚀\"." },
      { text: '""', correct: false, feedback: "❌ \"🚀\" es un par sustituto válido, no un surrogate suelto." },
      { text: "true", correct: false, feedback: "❌ Devuelve el string \"🚀\"." },
      { text: "128640", correct: false, feedback: "❌ Devuelve el string \"🚀\"." },
    ],
    explanation: "`\"🚀\".toWellFormed()` devuelve `\"🚀\"`.",
  },
  {
    code: 'console.log("a\\uD800b\\uDFFFc".toWellFormed().length);',
    question: "¿Cuál es la longitud de `\"a\\uD800b\\uDFFFc\".toWellFormed()`?",
    hint: "Cada unidad de 16 bits produce 1 unidad en el string (5 unidades: 'a', '', 'b', '', 'c').",
    options: [
      { text: "5", correct: true, feedback: "✅ Son 5 unidades UTF-16: 'a', '', 'b', '' y 'c'." },
      { text: "3", correct: false, feedback: "❌ Los surrogates sueltos se reemplazan por '' (1 unidad cada uno), no se borran." },
      { text: "7", correct: false, feedback: "❌ Cada surrogate suelto es una unidad de 16 bits." },
      { text: "4", correct: false, feedback: "❌ Son 5 caracteres/unidades." },
    ],
    explanation: "El original tiene `5` unidades UTF-16 y cada surrogate suelto se sustituye por una unidad `U+FFFD`, manteniendo longitud `5`.",
  },
  {
    code: 'console.log(encodeURI("hola\\uD800".toWellFormed()));',
    question: "¿Por qué suele usarse `.toWellFormed()` antes de `encodeURI()`?",
    hint: "encodeURI() lanza URIError si el string contiene surrogates sueltos; toWellFormed() los reemplaza por U+FFFD.",
    options: [
      { text: "Para evitar URIError reemplazando surrogates sueltos por U+FFFD", correct: true, feedback: "✅ toWellFormed() sanea el string para que encodeURI() no lance URIError." },
      { text: "Para eliminar todos los emojis de la cadena", correct: false, feedback: "❌ Los emojis válidos no se eliminan ni alteran." },
      { text: "Para mutar el string original en su lugar", correct: false, feedback: "❌ Strings son inmutables; devuelve un string nuevo." },
      { text: "Para convertir el string a minúsculas", correct: false, feedback: "❌ No cambia mayúsculas o minúsculas." },
    ],
    explanation: "`toWellFormed()` reemplaza surrogates sueltos por `U+FFFD`, evitando que `encodeURI()` lance `URIError`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.toWellFormed(): reemplazo U+FFFD, inmutabilidad, pares UTF-16 y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que toWellFormed() devuelve un nuevo string reemplazando surrogates sueltos por U+FFFD." };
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

function StringToWellFormedChallenge() {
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
  toWellFormed: {
    emoji: "🛠️",
    title: "toWellFormed()",
    desc: "devuelve un nuevo string reemplazando surrogates sueltos por U+FFFD",
    color: "#38bdf8",
    code: 'console.log("ab\\uD800".toWellFormed()); // "ab"',
    role: "Centro de esta página: retorna una nueva cadena en la que cada surrogate suelto se sustituye por U+FFFD (\"\"), sin mutar el string original.",
    extremo: "REPARACIÓN UTF-16",
    accion: "REEMPLAZA POR U+FFFD",
    retorno: "string",
    muta: "NO (retorna nuevo string)",
    costo: "O(n)",
  },
  isWellFormed: {
    emoji: "✅",
    title: "isWellFormed()",
    desc: "comprueba con un booleano si el string no tiene surrogates sueltos",
    color: "#4ade80",
    code: 'console.log("ab\\uD800".isWellFormed()); // false',
    role: "Predicado complementario: isWellFormed() indica si hay surrogates sueltos (true/false); toWellFormed() devuelve una copia saneada.",
    extremo: "VALIDACIÓN UTF-16",
    accion: "DETECTA LONE SURROGATES",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n)",
  },
  codePointAt: {
    emoji: "🔢",
    title: "codePointAt()",
    desc: "lee el punto de código Unicode en una posición del string",
    color: "#c084fc",
    code: 'console.log("🚀".codePointAt(0)); // 128640',
    role: "Puntos de código Unicode: codePointAt() lee el punto de código numérico de una posición en el string.",
    extremo: "LECTURA DE CODE POINT",
    accion: "LEE CODE POINT EN POS",
    retorno: "number | undefined",
    muta: "NO",
    costo: "O(1)",
  },
  fromCodePoint: {
    emoji: "🌐",
    title: "String.fromCodePoint()",
    desc: "crea un string a partir de puntos de código Unicode completos",
    color: "#fbbf24",
    code: 'console.log(String.fromCodePoint(128640)); // "🚀"',
    role: "Construcción desde Unicode: String.fromCodePoint() genera cadenas bien formadas a partir de puntos de código Unicode válidos.",
    extremo: "CONSTRUCTOR ESTÁTICO UNICODE",
    accion: "CREA STRING DESDE CODE POINT",
    retorno: "string (o RangeError)",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringToWellFormedConceptMap() {
  const [selected, setSelected] = useState("toWellFormed");

  const positions = {
    toWellFormed: { x: 330, y: 170 },
    isWellFormed: { x: 40, y: 20 },
    codePointAt: { x: 620, y: 20 },
    fromCodePoint: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toWellFormedConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-iwf", target: "isWellFormed", sh: "l", th: "b", label: "reemplazar vs comprobar sueltos", color: "#4ade80", animated: true },
    { id: "e-cpa", target: "codePointAt", sh: "r", th: "b", label: "saneamiento vs lectura code point", color: "#c084fc" },
    { id: "e-fcp", target: "fromCodePoint", sh: "b", th: "t", label: "reparar vs construir desde Unicode", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toWellFormed",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toWellFormed" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-towellformed") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-towellformed", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.toWellFormed() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringToWellFormedPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🛠️</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.toWellFormed()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.toWellFormed()</code> es un método de cadenas de texto que devuelve una nueva cadena donde todos los surrogates sueltos (<em>lone surrogates</em>) se reemplazan por el carácter de reemplazo Unicode <code>U+FFFD</code> (<code>""</code>), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de saneamiento inmutable que garantiza que la cadena resultante no contenga surrogates sueltos en UTF-16, preservando los caracteres normales y los pares sustitutos válidos intactos.
        </p>
        <CodeBlock code={'console.log("ab\\uD800".toWellFormed()); // "ab"\nconsole.log("Hola".toWellFormed()); // "Hola"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Preparar cadenas con posibles surrogates sueltos antes de pasarlas a APIs como <code>encodeURI()</code>.</li>
          <li>Normalizar texto recibido de fuentes externas o binarias para evitar fallos por secuencias UTF-16 incompletas.</li>
          <li>Obtener una versión saneada de forma inmutable sin alterar la cadena original.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>str.toWellFormed()</code> recorre las unidades de código UTF-16 de <code>str</code>. Cada <em>lone surrogate</em> (un high surrogate sin low surrogate siguiente o un low surrogate sin high surrogate previo) se sustituye por <code>U+FFFD</code> (<code>""</code>), mientras que las unidades normales y los pares sustitutos completos se mantienen. Devuelve un nuevo <code>String</code> sin mutar el original.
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
            <p><code>String</code> (nueva cadena)</p>
            <p className="param-note">
              Devuelve una nueva cadena con los surrogates sueltos reemplazados por <code>U+FFFD</code>; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de reemplazo + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas con surrogates sueltos (como <code>\uD800</code> o <code>\uDFFF</code>), pares sustitutos válidos o texto normal para ver qué retorna <code>toWellFormed()</code>.
        </p>
        <StringToWellFormedSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringToWellFormedExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringToWellFormedMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Reemplazar un lone surrogate por U+FFFD</h4>
            <CodeBlock code={'console.log("ab\\uD800".toWellFormed()); // "ab"'} />
          </div>
          <div className="example-item">
            <h4>2. Uso previo a encodeURI()</h4>
            <CodeBlock code={'console.log(encodeURI("hola\\uD800".toWellFormed())); // "hola%EF%BF%BD"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar que toWellFormed() mute el string original</h4>
            <CodeBlock code={'// const s = "ab\\uD800"; s.toWellFormed(); // s sigue teniendo \\uD800; asigná el retorno'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar guardar o reasignar el string retornado</strong>
              Como los strings son inmutables, llamar a <code>s.toWellFormed()</code> sin usar su retorno no modifica <code>s</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que elimine los surrogates sueltos en lugar de reemplazarlos</strong>
              Cada surrogate suelto se sustituye por el carácter <code>U+FFFD</code> (<code>""</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir toWellFormed() con isWellFormed()</strong>
              <code>toWellFormed()</code> devuelve un <code>String</code> saneado; <code>isWellFormed()</code> devuelve un <code>Boolean</code>.
            </div>
          </div>
        </div>

        <StringToWellFormedChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Codificación segura de URLs:</strong> sanear cadenas con <code>toWellFormed()</code> antes de llamar a <code>encodeURI()</code>.</li>
          <li><Briefcase size={14} /> <strong>Limpieza de datos de entrada:</strong> reemplazar secuencias UTF-16 incompletas por el símbolo estándar de reemplazo <code>U+FFFD</code>.</li>
          <li><Briefcase size={14} /> <strong>Procesamiento inmutable de texto:</strong> generar una copia válida sin alterar el string original.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringToWellFormedConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toWellFormed()</code> es como <strong>recorrer una fila de fichas y poner una ficha comodín de reemplazo () en cada pieza suelta sin par</strong>, devolviendo una fila nueva y dejando la original intacta.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/toWellFormed" target="_blank" rel="noreferrer">
              String.prototype.toWellFormed()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/isWellFormed" target="_blank" rel="noreferrer">
              String.prototype.isWellFormed()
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
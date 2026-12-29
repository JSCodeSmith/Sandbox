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
import "./StringToUpperCasePage.css";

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
function ToUpperFlowNode({ data }) {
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

function ToUpperConceptNode({ data }) {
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

const nodeTypes = { toUpperFlow: ToUpperFlowNode, toUpperConcept: ToUpperConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DEFAULT_INPUT = "código_pos_v1";

function computeToUpperCase(rawStr) {
  const base = String(rawStr);
  const upper = base.toUpperCase();
  const convertedSet = new Set();

  for (let i = 0; i < base.length; i++) {
    if (base[i] !== upper[i]) {
      convertedSet.add(i);
    }
  }

  return {
    base,
    upper,
    convertedCount: convertedSet.size,
    convertedSet,
    reason:
      convertedSet.size > 0
        ? `Se convirtieron ${convertedSet.size} carácter(es) a mayúscula (resaltados en morado); números, guiones y símbolos quedan igual.`
        : "Ningún carácter cambió (ya estaban en mayúscula o no tienen equivalente en mayúscula).",
  };
}

function ToUpperCaseSimulator() {
  const [textInput, setTextInput] = useState(DEFAULT_INPUT);

  const evalState = computeToUpperCase(textInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "código_pos_v1" ? "active" : ""}`}
            onClick={() => setTextInput("código_pos_v1")}
          >
            "código_pos_v1" (con tilde)
          </button>
          <button
            className={`fe-pill-btn ${textInput === "hola mundo 2026" ? "active" : ""}`}
            onClick={() => setTextInput("hola mundo 2026")}
          >
            "hola mundo 2026"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "SELECT * FROM users" ? "active" : ""}`}
            onClick={() => setTextInput("SELECT * FROM users")}
          >
            "SELECT * FROM users"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ABC-123" ? "active" : ""}`}
            onClick={() => setTextInput("ABC-123")}
          >
            "ABC-123" (sin cambios)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{evalState.base}"</code> (longitud {evalState.base.length}) · Convertidos: <code>{evalState.convertedCount}</code>
          </div>

          <div className="uc-chars-row">
            {evalState.upper.split("").map((ch, idx) => {
              const isConverted = evalState.convertedSet.has(idx);
              return (
                <div
                  key={idx}
                  className={`uc-char-cell ${isConverted ? "converted" : "same"}`}
                >
                  {isConverted && <span className="fe-step-badge">{evalState.base[idx]}→</span>}
                  <span className="uc-char-idx">{idx}</span>
                  <span className="uc-char-val">{ch === " " ? "␣" : ch}</span>
                </div>
              );
            })}
          </div>

          <div className="uc-controls-bar">
            <label className="muted" htmlFor="uc-input"><code>str</code> de entrada:</label>
            <input
              id="uc-input"
              type="text"
              className="uc-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.convertedCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por toUpperCase()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.upper.length > 22 ? 17 : undefined }}>
            "{evalState.upper}"
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> en mayúsculas; el string original nunca se muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setTextInput(DEFAULT_INPUT)}>
            <RotateCcw size={14} /> Restablecer
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">chars convertidos</span>
          <motion.span key={String(evalState.convertedCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.convertedCount}
          </motion.span>
          <span className="state-desc">Caracteres que cambiaron de minúscula a mayúscula.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">0</span>
          <span className="state-desc">No recibe argumentos; para reglas locales existe <code>toLocaleUpperCase()</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.upper.length}</span>
          <span className="state-desc">Misma cantidad de unidades de código en casos estándar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className={`state-value state-badge ${evalState.convertedCount > 0 ? "uc-changed" : "uc-unchanged"}`}>
            {evalState.convertedCount > 0 ? "🟣 NUEVO STRING" : "🟢 SIN CAMBIOS"}
          </span>
          <span className="state-desc">String original intacto.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir this a string", line: "const s = String(this); // asegura operar sobre un valor de cadena" },
  { tag: "paso 2 · transformar caracteres", line: "// Aplica el mapeo Unicode a mayúsculas sobre cada carácter" },
  { tag: "paso 3 · preservar resto de caracteres", line: "// Números, signos, espacios y símbolos permanecen sin alterarse" },
  { tag: "paso 4 · retornar nuevo string", line: "return upperStr; // nunca modifica la cadena original" },
];

function ToUpperCaseExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["u1", "u2", "u3", "u4"];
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
      id: "u1", type: "toUpperFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALOR RECEPTOR", title: "Leer string original", desc: "Convierte el receptor a string si aplica", color: "#c084fc", state: stateOf("u1") },
    },
    {
      id: "u2", type: "toUpperFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MAPEO UNICODE", title: "Transformar a mayúsculas", desc: "Aplica mayúsculas (incluye acentos)", color: "#38bdf8", state: stateOf("u2") },
    },
    {
      id: "u3", type: "toUpperFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · NO ALFABÉTICOS", title: "Mantener dígitos y símbolos", desc: "0-9, espacios y signos quedan igual", color: "#fbbf24", state: stateOf("u3") },
    },
    {
      id: "u4", type: "toUpperFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return newString", desc: "Nuevo string; original intacto", color: "#4ade80", state: stateOf("u4") },
    },
  ];

  const edges = [
    ["u1", "u2", "cadena base"],
    ["u2", "u3", "letras convertidas"],
    ["u3", "u4", "texto listo"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.toUpperCase()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de toUpperCase()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toUpperCase() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function ToUpperCaseMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "minemarket";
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
          <Play size={14} /> {phase === "running" ? "Convirtiendo…" : 'Ejecutar str.toUpperCase()'}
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
          <span className="mut-arrow-label">toUpperCase()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"MINEMARKET"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar str.toUpperCase() para ver la transformación inmutable.'}
        {phase === "running" && "⚙️ Generando versión en mayúsculas…"}
        {phase === "done" && '✅ El string original sigue siendo "minemarket" y toUpperCase() devolvió un nuevo string "MINEMARKET".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("hola".toUpperCase());',
    question: "¿Qué devuelve `\"hola\".toUpperCase()`?",
    hint: "Convierte todas las letras de la cadena a mayúsculas.",
    options: [
      { text: '"HOLA"', correct: true, feedback: "✅ Convierte todas las letras a mayúsculas → \"HOLA\"." },
      { text: '"Hola"', correct: false, feedback: "❌ toUpperCase() pone toda la cadena en mayúsculas, no solo la primera letra." },
      { text: '"hola"', correct: false, feedback: "❌ Sí transforma las letras a mayúsculas." },
      { text: "true", correct: false, feedback: "❌ Retorna un string, no un booleano." },
    ],
    explanation: "`toUpperCase()` devuelve una nueva cadena con los caracteres alfabéticos en mayúsculas.",
  },
  {
    code: 'let code = "abc";\ncode.toUpperCase();\nconsole.log(code);',
    question: "⚠️ Caso trampa: se llama `code.toUpperCase()` sin guardar el retorno. ¿Qué imprime `console.log(code)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"abc"', correct: true, feedback: "✅ Los strings son inmutables: code no cambia si no reasignás el resultado." },
      { text: '"ABC"', correct: false, feedback: "❌ code no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ code conserva su valor \"abc\"." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "Como los strings son inmutables, debés asignar o usar el nuevo string devuelto (`code = code.toUpperCase()`).",
  },
  {
    code: 'console.log("a1-b2".toUpperCase());',
    question: "¿Qué ocurre con los dígitos `1`, `2` y el guion `-` en `\"a1-b2\".toUpperCase()`?",
    hint: "Números y signos de puntuación no cambian al pasar a mayúsculas.",
    options: [
      { text: '"A1-B2"', correct: true, feedback: "✅ Solo cambian 'a' → 'A' y 'b' → 'B'; los números y el guion quedan intactos." },
      { text: '"A!-B@"', correct: false, feedback: "❌ No convierte números en símbolos del teclado." },
      { text: '"AB"', correct: false, feedback: "❌ Conserva todos los caracteres de la cadena." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "`toUpperCase()` transforma las letras correspondientes y deja números, espacios y símbolos sin alterar.",
  },
  {
    code: 'console.log("camión".toUpperCase());',
    question: "¿Qué devuelve `\"camión\".toUpperCase()` con la vocal acentuada `ó`?",
    hint: "Las vocales con tilde también tienen su equivalente en mayúscula.",
    options: [
      { text: '"CAMIÓN"', correct: true, feedback: "✅ La 'ó' pasa a 'Ó' conservando la tilde → \"CAMIÓN\"." },
      { text: '"CAMION"', correct: false, feedback: "❌ toUpperCase() no quita tildes; convierte 'ó' en 'Ó'." },
      { text: '"CAMIóN"', correct: false, feedback: "❌ Todas las letras pasan a mayúsculas." },
      { text: "TypeError", correct: false, feedback: "❌ Soporta caracteres acentuados de Unicode." },
    ],
    explanation: "`toUpperCase()` aplica la conversión Unicode de mayúsculas, incluyendo letras acentuadas como `ó` → `Ó`.",
  },
  {
    code: 'const input = "  Admin_01  ";\nconsole.log(input.trim().toUpperCase());',
    question: "¿Qué imprime el encadenamiento `input.trim().toUpperCase()`?",
    hint: "Primero trim() quita los espacios de los extremos y luego toUpperCase() pasa a mayúsculas.",
    options: [
      { text: '"ADMIN_01"', correct: true, feedback: "✅ Primero queda \"Admin_01\" sin espacios extremos y luego \"ADMIN_01\"." },
      { text: '"  ADMIN_01  "', correct: false, feedback: "❌ trim() eliminó los espacios exteriores." },
      { text: '"admin_01"', correct: false, feedback: "❌ toUpperCase() convierte a mayúsculas." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos retornan strings, por lo que se pueden encadenar." },
    ],
    explanation: "Encadenar `trim()` + `toUpperCase()` es habitual para normalizar entradas de usuario o códigos.",
  },
  {
    code: 'const x = null;\nconsole.log(x.toUpperCase());',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `null.toUpperCase()`?",
    hint: "null y undefined no tienen String.prototype en su cadena de prototipos.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Llamar toUpperCase() sobre null (o undefined) lanza TypeError." },
      { text: '"NULL"', correct: false, feedback: "❌ No convierte null automáticamente al invocar el método sobre él." },
      { text: "null", correct: false, feedback: "❌ Lanza TypeError." },
      { text: '""', correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Asegurate de tener un string (o usar `String(x)` / encadenamiento seguro si corresponde) antes de llamar a `.toUpperCase()`.",
  },
  {
    code: 'console.log("abc".toUpperCase() === "ABC");',
    question: "¿Qué devuelve `\"abc\".toUpperCase() === \"ABC\"`?",
    hint: "Compara el nuevo string devuelto con \"ABC\".",
    options: [
      { text: "true", correct: true, feedback: "✅ \"abc\".toUpperCase() produce \"ABC\", que es estrictamente igual a \"ABC\"." },
      { text: "false", correct: false, feedback: "❌ Ambos strings son \"ABC\"." },
      { text: '"ABC"', correct: false, feedback: "❌ El operador === devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación booleana válida." },
    ],
    explanation: "Normalizar ambos lados a mayúsculas (`toUpperCase()`) es una forma común de comparar textos sin importar mayúsculas/minúsculas.",
  },
  {
    code: 'const s = "hola";\nconsole.log(s.toUpperCase() === s);',
    question: "⚠️ Caso trampa: ¿qué devuelve `s.toUpperCase() === s` cuando `s` es `\"hola\"`?",
    hint: "\"HOLA\" es distinto de \"hola\".",
    options: [
      { text: "false", correct: true, feedback: "✅ \"HOLA\" !== \"hola\", por lo que devuelve false." },
      { text: "true", correct: false, feedback: "❌ No son iguales porque \"hola\" está en minúsculas." },
      { text: '"HOLA"', correct: false, feedback: "❌ === evalúa a boolean." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "El nuevo string `\"HOLA\"` es distinto del original `\"hola\"`.",
  },
  {
    code: 'const fn = String.prototype.toUpperCase;\nconsole.log(fn.call({ toString: () => "sql" }));',
    question: "⚠️ Caso trampa: se invoca `toUpperCase` con `.call()` sobre un objeto que define `toString()`. ¿Qué devuelve?",
    hint: "Al inicio del algoritmo, toUpperCase() convierte el valor this a string.",
    options: [
      { text: '"SQL"', correct: true, feedback: "✅ Convierte el objeto a string mediante toString() → \"sql\", y luego a \"SQL\"." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; convierte this a string." },
      { text: '"[object Object]"', correct: false, feedback: "❌ Usa el método toString() propio del objeto, que retorna \"sql\"." },
      { text: '"sql"', correct: false, feedback: "❌ Lo pasa a mayúsculas → \"SQL\"." },
    ],
    explanation: "`toUpperCase()` convierte su receptor `this` a string y devuelve su versión en mayúsculas.",
  },
  {
    code: 'console.log("".toUpperCase());',
    question: "¿Qué devuelve `\"\".toUpperCase()` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene letras que convertir y devuelve \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Sobre una cadena vacía devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío \"\", no null." },
      { text: "undefined", correct: false, feedback: "❌ Retorna \"\"." },
      { text: "-1", correct: false, feedback: "❌ -1 es para búsquedas como indexOf(), no para toUpperCase()." },
    ],
    explanation: "Llamar `toUpperCase()` sobre `\"\"` devuelve `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.toUpperCase(): mayúsculas, inmutabilidad, acentos, encadenamiento y casos límite." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que toUpperCase() no muta el string original y devuelve uno nuevo." };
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

function ToUpperCaseChallenge() {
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
  toUpperCase: {
    emoji: "🔠",
    title: "toUpperCase()",
    desc: "convierte texto a mayúsculas",
    color: "#c084fc",
    code: 'console.log("api_key".toUpperCase()); // "API_KEY"',
    role: "Centro de esta página: devuelve un nuevo string con los caracteres convertidos a mayúsculas sin mutar el original.",
    extremo: "MAYÚSCULAS EN STRING",
    accion: "TRANSFORMA A MAYÚSCULA",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  toLowerCase: {
    emoji: "🔡",
    title: "toLowerCase()",
    desc: "convierte texto a minúsculas",
    color: "#38bdf8",
    code: 'console.log("CORREO@MAIL.COM".toLowerCase()); // "correo@mail.com"',
    role: "Operación inversa: devuelve un nuevo string en minúsculas, muy usada para normalizar correos, etiquetas o búsquedas.",
    extremo: "MINÚSCULAS EN STRING",
    accion: "TRANSFORMA A MINÚSCULA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  toLocaleUpperCase: {
    emoji: "🌐",
    title: "toLocaleUpperCase()",
    desc: "mayúsculas según configuración regional",
    color: "#fbbf24",
    code: 'console.log("i".toLocaleUpperCase("tr")); // "İ"',
    role: "Reglas dependientes de idioma/locale: útil cuando una configuración regional aplica reglas específicas de mayúsculas.",
    extremo: "MAYÚSCULAS POR LOCALE",
    accion: "APLICA REGLA REGIONAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en los extremos",
    color: "#4ade80",
    code: 'console.log("  abc  ".trim().toUpperCase()); // "ABC"',
    role: "Compañero habitual en limpieza de entradas: elimina espacios iniciales y finales antes o después de cambiar mayúsculas/minúsculas.",
    extremo: "LIMPIEZA DE EXTREMOS",
    accion: "RECORTA ESPACIOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function ToUpperCaseConceptMap() {
  const [selected, setSelected] = useState("toUpperCase");

  const positions = {
    toUpperCase: { x: 330, y: 170 },
    toLowerCase: { x: 40, y: 20 },
    toLocaleUpperCase: { x: 620, y: 20 },
    trim: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toUpperConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tl", target: "toLowerCase", sh: "l", th: "b", label: "mayúsculas vs minúsculas", color: "#38bdf8", animated: true },
    { id: "e-loc", target: "toLocaleUpperCase", sh: "r", th: "b", label: "estándar vs reglas por locale", color: "#fbbf24" },
    { id: "e-tr", target: "trim", sh: "b", th: "t", label: "se encadena para normalizar", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toUpperCase",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toUpperCase" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-touppercase") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-touppercase", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.toUpperCase() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringToUpperCasePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔠</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.toUpperCase()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.toUpperCase()</code> es un método de cadenas de texto que devuelve un nuevo <code>String</code> con los caracteres del string convertidos a <strong>mayúsculas</strong>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una transformación inmutable de capitalización que convierte letras en minúscula a sus equivalentes en mayúscula, conservando dígitos, espacios y signos de puntuación tal como están.
        </p>
        <CodeBlock code={'const rol = "cajero";\nconsole.log(rol.toUpperCase()); // "CAJERO"\nconsole.log(rol); // "cajero"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Normalizar códigos, comandos, estados o identificadores antes de guardarlos o compararlos.</li>
          <li>Destacar títulos, etiquetas o mensajes en mayúsculas dentro de la interfaz o reportes.</li>
          <li>Realizar comparaciones de texto insensibles a mayúsculas/minúsculas de forma uniforme.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>toUpperCase()</code> toma la cadena (convirtiendo su valor receptor a string si fuese necesario) y produce una nueva cadena aplicando la conversión a mayúsculas sobre los caracteres que lo admiten, sin mutar el string original y sin recibir parámetros.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p className="param-note">
              No recibe parámetros. Si necesitás reglas dependientes de configuración regional (<code>locale</code>), usá <code>toLocaleUpperCase()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena en mayúsculas; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí cualquier texto o elegí un preset para ver qué caracteres cambian a mayúsculas y cuáles se mantienen igual.
        </p>
        <ToUpperCaseSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ToUpperCaseExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <ToUpperCaseMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Normalizar códigos de producto o estado</h4>
            <CodeBlock code={'const codigoIngresado = "sku-045";\nconst normalizado = codigoIngresado.toUpperCase();\nconsole.log(normalizado); // "SKU-045"'} />
          </div>
          <div className="example-item">
            <h4>2. Comparación sin distinguir mayúsculas y minúsculas</h4>
            <CodeBlock code={'function coincideTexto(a, b) {\n  return a.toUpperCase() === b.toUpperCase();\n}\nconsole.log(coincideTexto("Admin", "ADMIN")); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: olvidar guardar el resultado en una variable</h4>
            <CodeBlock code={'let nombre = "josué";\nnombre.toUpperCase(); // retorna "JOSUÉ", pero no modifica `nombre`\nnombre = nombre.toUpperCase();\nconsole.log(nombre); // "JOSUÉ"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que mute el string original</strong>
              <code>toUpperCase()</code> devuelve un nuevo string; si no asignás el retorno, el valor original permanece igual.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre null o undefined</strong>
              Invocar <code>.toUpperCase()</code> directamente sobre <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que quita tildes o acentos</strong>
              <code>toUpperCase()</code> convierte caracteres acentuados a su mayúscula correspondiente (por ejemplo, <code>á</code> → <code>Á</code>), no elimina signos diacríticos.
            </div>
          </div>
        </div>

        <ToUpperCaseChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación y estandarización de formularios/POS:</strong> homogeneizar códigos, patentes, siglas o nombres clave.</li>
          <li><Briefcase size={14} /> <strong>Filtros de búsqueda insensibles a mayúsculas:</strong> unificar criterios de búsqueda antes de comparar.</li>
          <li><Briefcase size={14} /> <strong>Presentación de encabezados o badges:</strong> dar formato consistente a etiquetas cortas.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ToUpperCaseConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toUpperCase()</code> es como <strong>pasar un texto por una imprenta que reimprime las letras en MAYÚSCULAS en una hoja nueva</strong>: la hoja original sigue intacta y vos te llevás la copia en mayúsculas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/toUpperCase" target="_blank" rel="noreferrer">
              String.prototype.toUpperCase()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/toLowerCase" target="_blank" rel="noreferrer">
              String.prototype.toLowerCase()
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
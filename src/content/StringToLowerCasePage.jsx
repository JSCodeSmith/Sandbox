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
import "./StringToLowerCasePage.css";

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
function ToLowerFlowNode({ data }) {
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

function ToLowerConceptNode({ data }) {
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

const nodeTypes = { toLowerFlow: ToLowerFlowNode, toLowerConcept: ToLowerConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const DEFAULT_INPUT = "JOSUÉ@CIBERTEC.EDU.PE";

function computeToLowerCase(rawStr) {
  const base = String(rawStr);
  const lower = base.toLowerCase();
  const convertedSet = new Set();

  for (let i = 0; i < base.length; i++) {
    if (base[i] !== lower[i]) {
      convertedSet.add(i);
    }
  }

  return {
    base,
    lower,
    convertedCount: convertedSet.size,
    convertedSet,
    reason:
      convertedSet.size > 0
        ? `Se convirtieron ${convertedSet.size} carácter(es) a minúscula (resaltados en celeste); números, arrobas, puntos y símbolos quedan igual.`
        : "Ningún carácter cambió (ya estaban en minúscula o no tienen equivalente en minúscula).",
  };
}

function ToLowerCaseSimulator() {
  const [textInput, setTextInput] = useState(DEFAULT_INPUT);

  const evalState = computeToLowerCase(textInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === DEFAULT_INPUT ? "active" : ""}`}
            onClick={() => setTextInput(DEFAULT_INPUT)}
          >
            "JOSUÉ@CIBERTEC.EDU.PE"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "MINEMARKET_POS_V1" ? "active" : ""}`}
            onClick={() => setTextInput("MINEMARKET_POS_V1")}
          >
            "MINEMARKET_POS_V1"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "SELECT * FROM Clientes" ? "active" : ""}`}
            onClick={() => setTextInput("SELECT * FROM Clientes")}
          >
            "SELECT * FROM Clientes"
          </button>
          <button
            className={`fe-pill-btn ${textInput === "sku-001" ? "active" : ""}`}
            onClick={() => setTextInput("sku-001")}
          >
            "sku-001" (sin cambios)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String original: <code>"{evalState.base}"</code> (longitud {evalState.base.length}) · Convertidos: <code>{evalState.convertedCount}</code>
          </div>

          <div className="lc-chars-row">
            {evalState.lower.split("").map((ch, idx) => {
              const isConverted = evalState.convertedSet.has(idx);
              return (
                <div
                  key={idx}
                  className={`lc-char-cell ${isConverted ? "converted" : "same"}`}
                >
                  {isConverted && <span className="fe-step-badge">{evalState.base[idx]}→</span>}
                  <span className="lc-char-idx">{idx}</span>
                  <span className="lc-char-val">{ch === " " ? "␣" : ch}</span>
                </div>
              );
            })}
          </div>

          <div className="lc-controls-bar">
            <label className="muted" htmlFor="lc-input"><code>str</code> de entrada:</label>
            <input
              id="lc-input"
              type="text"
              className="lc-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.convertedCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por toLowerCase()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.lower.length > 22 ? 17 : undefined }}>
            "{evalState.lower}"
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> en minúsculas; el string original nunca se muta.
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
          <span className="state-desc">Caracteres que cambiaron de mayúscula a minúscula.</span>
        </div>
        <div className="state-card">
          <span className="state-label">parámetros</span>
          <span className="state-value">0</span>
          <span className="state-desc">No recibe argumentos; para reglas locales existe <code>toLocaleLowerCase()</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.lower.length}</span>
          <span className="state-desc">Misma cantidad de caracteres en casos estándar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className={`state-value state-badge ${evalState.convertedCount > 0 ? "lc-changed" : "lc-unchanged"}`}>
            {evalState.convertedCount > 0 ? "🔵 NUEVO STRING" : "🟢 SIN CAMBIOS"}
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
  { tag: "paso 2 · transformar caracteres", line: "// Aplica el mapeo Unicode a minúsculas sobre cada carácter" },
  { tag: "paso 3 · preservar resto de caracteres", line: "// Números, signos, espacios y símbolos permanecen sin alterarse" },
  { tag: "paso 4 · retornar nuevo string", line: "return lowerStr; // nunca modifica la cadena original" },
];

function ToLowerCaseExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["l1", "l2", "l3", "l4"];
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
      id: "l1", type: "toLowerFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · VALOR RECEPTOR", title: "Leer string original", desc: "Convierte el receptor a string si aplica", color: "#38bdf8", state: stateOf("l1") },
    },
    {
      id: "l2", type: "toLowerFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MAPEO UNICODE", title: "Transformar a minúsculas", desc: "Aplica minúsculas (incluye acentos)", color: "#c084fc", state: stateOf("l2") },
    },
    {
      id: "l3", type: "toLowerFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · NO ALFABÉTICOS", title: "Mantener dígitos y símbolos", desc: "0-9, espacios y signos quedan igual", color: "#fbbf24", state: stateOf("l3") },
    },
    {
      id: "l4", type: "toLowerFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return newString", desc: "Nuevo string; original intacto", color: "#4ade80", state: stateOf("l4") },
    },
  ];

  const edges = [
    ["l1", "l2", "cadena base"],
    ["l2", "l3", "letras convertidas"],
    ["l3", "l4", "texto listo"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.toLowerCase()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de toLowerCase()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toLowerCase() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function ToLowerCaseMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "RESTAURANTEDB";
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
          <Play size={14} /> {phase === "running" ? "Convirtiendo…" : "Ejecutar str.toLowerCase()"}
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
          <span className="mut-arrow-label">toLowerCase()</span>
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
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"restaurantedb"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar str.toLowerCase() para ver la transformación inmutable."}
        {phase === "running" && "⚙️ Generando versión en minúsculas…"}
        {phase === "done" && '✅ El string original sigue siendo "RESTAURANTEDB" y toLowerCase() devolvió un nuevo string "restaurantedb".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("HOLA".toLowerCase());',
    question: "¿Qué devuelve `\"HOLA\".toLowerCase()`?",
    hint: "Convierte todas las letras de la cadena a minúsculas.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Convierte todas las letras a minúsculas → \"hola\"." },
      { text: '"Hola"', correct: false, feedback: "❌ toLowerCase() pone toda la cadena en minúsculas." },
      { text: '"HOLA"', correct: false, feedback: "❌ Sí transforma las letras a minúsculas." },
      { text: "true", correct: false, feedback: "❌ Retorna un string, no un booleano." },
    ],
    explanation: "`toLowerCase()` devuelve una nueva cadena con las letras en minúsculas.",
  },
  {
    code: 'let tag = "API_V1";\ntag.toLowerCase();\nconsole.log(tag);',
    question: "⚠️ Caso trampa: se invoca `tag.toLowerCase()` sin guardar el retorno. ¿Qué imprime `console.log(tag)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"API_V1"', correct: true, feedback: "✅ Los strings son inmutables: tag no cambia si no guardás el resultado." },
      { text: '"api_v1"', correct: false, feedback: "❌ tag no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ tag conserva su valor \"API_V1\"." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "Como los strings son inmutables, debés asignar o usar el nuevo string devuelto (`tag = tag.toLowerCase()`).",
  },
  {
    code: 'console.log("ID_99_OK".toLowerCase());',
    question: "¿Qué ocurre con los dígitos `99` y el guion bajo `_` en `\"ID_99_OK\".toLowerCase()`?",
    hint: "Números, guiones y signos no cambian al pasar a minúsculas.",
    options: [
      { text: '"id_99_ok"', correct: true, feedback: "✅ Solo cambian 'I'→'i', 'D'→'d', 'O'→'o', 'K'→'k'; números y guiones quedan igual." },
      { text: '"id(___ok"', correct: false, feedback: "❌ No convierte números en símbolos." },
      { text: '"idok"', correct: false, feedback: "❌ Conserva todos los caracteres de la cadena." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "`toLowerCase()` transforma las letras y mantiene números, espacios y símbolos sin alterar.",
  },
  {
    code: 'console.log("ÁRBOL".toLowerCase());',
    question: "¿Qué devuelve `\"ÁRBOL\".toLowerCase()` con la vocal acentuada `Á`?",
    hint: "Las vocales mayúsculas con tilde pasan a su minúscula acentuada.",
    options: [
      { text: '"árbol"', correct: true, feedback: "✅ La 'Á' pasa a 'á' conservando la tilde → \"árbol\"." },
      { text: '"arbol"', correct: false, feedback: "❌ toLowerCase() no elimina tildes; convierte 'Á' en 'á'." },
      { text: '"Árbol"', correct: false, feedback: "❌ Todas las letras pasan a minúsculas." },
      { text: "TypeError", correct: false, feedback: "❌ Soporta caracteres Unicode acentuados." },
    ],
    explanation: "`toLowerCase()` aplica la conversión Unicode a minúsculas, incluyendo letras acentuadas como `Á` → `á`.",
  },
  {
    code: 'const email = "  User@Ejemplo.COM  ";\nconsole.log(email.trim().toLowerCase());',
    question: "¿Qué imprime el encadenamiento `email.trim().toLowerCase()`?",
    hint: "Primero trim() quita espacios en los extremos y luego toLowerCase() pasa a minúsculas.",
    options: [
      { text: '"user@ejemplo.com"', correct: true, feedback: "✅ Quita espacios exteriores y convierte todo a minúsculas → \"user@ejemplo.com\"." },
      { text: '"  user@ejemplo.com  "', correct: false, feedback: "❌ trim() eliminó los espacios de los extremos." },
      { text: '"USER@EJEMPLO.COM"', correct: false, feedback: "❌ toLowerCase() convierte a minúsculas." },
      { text: "TypeError", correct: false, feedback: "❌ Ambos métodos retornan strings y se pueden encadenar." },
    ],
    explanation: "Encadenar `trim()` + `toLowerCase()` es un patrón clásico para normalizar correos o búsquedas.",
  },
  {
    code: 'const val = undefined;\nconsole.log(val.toLowerCase());',
    question: "⚠️ Caso trampa: ¿qué ocurre al llamar `undefined.toLowerCase()`?",
    hint: "undefined y null no tienen String.prototype en su cadena de prototipos.",
    options: [
      { text: "Lanza TypeError", correct: true, feedback: "✅ Llamar toLowerCase() sobre undefined (o null) lanza TypeError." },
      { text: '"undefined"', correct: false, feedback: "❌ No convierte undefined automáticamente al invocar el método sobre él." },
      { text: "undefined", correct: false, feedback: "❌ Lanza TypeError." },
      { text: '""', correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Asegurate de tener un string antes de invocar `.toLowerCase()`.",
  },
  {
    code: 'console.log("JavaScript".toLowerCase().includes("script"));',
    question: "¿Qué devuelve `\"JavaScript\".toLowerCase().includes(\"script\")`?",
    hint: "\"JavaScript\".toLowerCase() es \"javascript\", que sí incluye \"script\".",
    options: [
      { text: "true", correct: true, feedback: "✅ \"javascript\".includes(\"script\") devuelve true." },
      { text: "false", correct: false, feedback: "❌ Al pasar a minúsculas, \"script\" está contenido en \"javascript\"." },
      { text: "4", correct: false, feedback: "❌ includes() devuelve un boolean, no un índice." },
      { text: "TypeError", correct: false, feedback: "❌ toLowerCase() retorna un string, por lo que includes() funciona directo." },
    ],
    explanation: "Normalizar con `toLowerCase()` antes de `includes()` permite búsquedas insensibles a mayúsculas/minúsculas.",
  },
  {
    code: 'const s = "ABC";\nconsole.log(s.toLowerCase() === s);',
    question: "⚠️ Caso trampa: ¿qué devuelve `s.toLowerCase() === s` cuando `s` es `\"ABC\"`?",
    hint: "\"abc\" es distinto de \"ABC\".",
    options: [
      { text: "false", correct: true, feedback: "✅ \"abc\" !== \"ABC\", por lo que devuelve false." },
      { text: "true", correct: false, feedback: "❌ No son iguales porque \"ABC\" está en mayúsculas." },
      { text: '"abc"', correct: false, feedback: "❌ === devuelve un booleano." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve false." },
    ],
    explanation: "El nuevo string `\"abc\"` es distinto del original `\"ABC\"`.",
  },
  {
    code: 'const fn = String.prototype.toLowerCase;\nconsole.log(fn.call({ toString: () => "LIMA" }));',
    question: "⚠️ Caso trampa: se invoca `toLowerCase` con `.call()` sobre un objeto que define `toString()`. ¿Qué devuelve?",
    hint: "Al inicio, toLowerCase() convierte el valor this a string.",
    options: [
      { text: '"lima"', correct: true, feedback: "✅ Convierte el objeto mediante toString() → \"LIMA\", y luego a \"lima\"." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; convierte this a string." },
      { text: '"[object Object]"', correct: false, feedback: "❌ Usa el método toString() propio del objeto, que retorna \"LIMA\"." },
      { text: '"LIMA"', correct: false, feedback: "❌ Lo pasa a minúsculas → \"lima\"." },
    ],
    explanation: "`toLowerCase()` convierte su receptor `this` a string y devuelve su versión en minúsculas.",
  },
  {
    code: 'console.log("".toLowerCase());',
    question: "¿Qué devuelve `\"\".toLowerCase()` sobre una cadena vacía?",
    hint: "Una cadena vacía no tiene letras que convertir y devuelve \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Sobre una cadena vacía devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Retorna un string vacío \"\", no null." },
      { text: "undefined", correct: false, feedback: "❌ Retorna \"\"." },
      { text: "-1", correct: false, feedback: "❌ -1 es para búsquedas como indexOf(), no para toLowerCase()." },
    ],
    explanation: "Llamar `toLowerCase()` sobre `\"\"` devuelve `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.toLowerCase(): minúsculas, inmutabilidad, acentos, encadenamiento y casos límite." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que toLowerCase() no muta el string original y devuelve uno nuevo." };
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

function ToLowerCaseChallenge() {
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
  toLowerCase: {
    emoji: "🔡",
    title: "toLowerCase()",
    desc: "convierte texto a minúsculas",
    color: "#38bdf8",
    code: 'console.log("CORREO@MAIL.COM".toLowerCase()); // "correo@mail.com"',
    role: "Centro de esta página: devuelve un nuevo string con los caracteres convertidos a minúsculas sin mutar el original.",
    extremo: "MINÚSCULAS EN STRING",
    accion: "TRANSFORMA A MINÚSCULA",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  toUpperCase: {
    emoji: "🔠",
    title: "toUpperCase()",
    desc: "convierte texto a mayúsculas",
    color: "#c084fc",
    code: 'console.log("api_key".toUpperCase()); // "API_KEY"',
    role: "Operación inversa: devuelve un nuevo string en mayúsculas, útil para estandarizar códigos, comandos o etiquetas.",
    extremo: "MAYÚSCULAS EN STRING",
    accion: "TRANSFORMA A MAYÚSCULA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  toLocaleLowerCase: {
    emoji: "🌐",
    title: "toLocaleLowerCase()",
    desc: "minúsculas según configuración regional",
    color: "#fbbf24",
    code: 'console.log("İ".toLocaleLowerCase("tr")); // "i"',
    role: "Reglas dependientes de idioma/locale: útil cuando una configuración regional aplica reglas específicas de minúsculas.",
    extremo: "MINÚSCULAS POR LOCALE",
    accion: "APLICA REGLA REGIONAL",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  includes: {
    emoji: "🔍",
    title: "includes()",
    desc: "busca subcadena case-sensitive",
    color: "#4ade80",
    code: 'console.log("Hola".toLowerCase().includes("ho")); // true',
    role: "Combinación habitual: se normaliza a minúsculas antes de usar includes() para buscar sin distinguir mayúsculas.",
    extremo: "BÚSQUEDA EN STRING",
    accion: "VERIFICA PRESENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function ToLowerCaseConceptMap() {
  const [selected, setSelected] = useState("toLowerCase");

  const positions = {
    toLowerCase: { x: 330, y: 170 },
    toUpperCase: { x: 40, y: 20 },
    toLocaleLowerCase: { x: 620, y: 20 },
    includes: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toLowerConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tu", target: "toUpperCase", sh: "l", th: "b", label: "minúsculas vs mayúsculas", color: "#c084fc", animated: true },
    { id: "e-loc", target: "toLocaleLowerCase", sh: "r", th: "b", label: "estándar vs reglas por locale", color: "#fbbf24" },
    { id: "e-inc", target: "includes", sh: "b", th: "t", label: "normaliza para búsquedas", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toLowerCase",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toLowerCase" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-tolowercase") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-tolowercase", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.toLowerCase() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringToLowerCasePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔡</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.toLowerCase()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.toLowerCase()</code> es un método de cadenas de texto que devuelve un nuevo <code>String</code> con los caracteres del string convertidos a <strong>minúsculas</strong>, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una transformación inmutable de capitalización que convierte letras en mayúscula a sus equivalentes en minúscula, manteniendo números, espacios y signos de puntuación sin cambios.
        </p>
        <CodeBlock code={'const correo = "Usuario@Dominio.COM";\nconsole.log(correo.toLowerCase()); // "usuario@dominio.com"\nconsole.log(correo); // "Usuario@Dominio.COM"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Normalizar correos electrónicos, nombres de usuario, slugs o términos de búsqueda.</li>
          <li>Comparar cadenas de texto sin que fallen por diferencias entre mayúsculas y minúsculas.</li>
          <li>Estandarizar entradas antes de filtrar, indexar o almacenar valores normalizados.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>toLowerCase()</code> toma la cadena (convirtiendo su receptor a string si fuera necesario) y genera una nueva cadena aplicando la conversión a minúsculas sobre los caracteres que lo admiten, sin mutar el string original y sin recibir argumentos.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p className="param-note">
              No recibe parámetros. Si necesitás reglas dependientes de configuración regional (<code>locale</code>), usá <code>toLocaleLowerCase()</code>.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena en minúsculas; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Escribí cualquier texto o elegí un preset para ver qué caracteres pasan a minúsculas y cuáles se mantienen igual.
        </p>
        <ToLowerCaseSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <ToLowerCaseExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <ToLowerCaseMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Normalizar correos o entradas de texto</h4>
            <CodeBlock code={'const rawEmail = "  CLIENTE@MINEMARKET.PE  ";\nconst cleanEmail = rawEmail.trim().toLowerCase();\nconsole.log(cleanEmail); // "cliente@minemarket.pe"'} />
          </div>
          <div className="example-item">
            <h4>2. Búsqueda insensible a mayúsculas con includes()</h4>
            <CodeBlock code={'const nombreProducto = "Café Orgánico";\nconst consulta = "café";\nconsole.log(nombreProducto.toLowerCase().includes(consulta.toLowerCase())); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: olvidar guardar el resultado en una variable</h4>
            <CodeBlock code={'let slug = "CIBERTEC";\nslug.toLowerCase(); // retorna "cibertec", pero no modifica `slug`\nslug = slug.toLowerCase();\nconsole.log(slug); // "cibertec"'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que mute el string original</strong>
              <code>toLowerCase()</code> devuelve un nuevo string; si no asignás el retorno, la cadena original permanece igual.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Llamarlo sobre null o undefined</strong>
              Invocar <code>.toLowerCase()</code> directamente sobre <code>null</code> o <code>undefined</code> lanza <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que quita tildes o acentos</strong>
              <code>toLowerCase()</code> convierte caracteres acentuados a su minúscula correspondiente (por ejemplo, <code>É</code> → <code>é</code>), no elimina signos diacríticos.
            </div>
          </div>
        </div>

        <ToLowerCaseChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Formularios y autenticación:</strong> normalizar correos o nombres de usuario antes de comparar o guardar.</li>
          <li><Briefcase size={14} /> <strong>Buscadores y filtros en catálogos/POS:</strong> unificar texto y consulta en minúsculas para coincidencias flexibles.</li>
          <li><Briefcase size={14} /> <strong>Generación de slugs o identificadores:</strong> convertir títulos o etiquetas a minúsculas como primer paso.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ToLowerCaseConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toLowerCase()</code> es como <strong>bajar el volumen de un texto gritando en MAYÚSCULAS a minúsculas tranquilas en una hoja nueva</strong>: el original queda intacto y recibís la copia en minúsculas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/toLowerCase" target="_blank" rel="noreferrer">
              String.prototype.toLowerCase()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/toUpperCase" target="_blank" rel="noreferrer">
              String.prototype.toUpperCase()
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
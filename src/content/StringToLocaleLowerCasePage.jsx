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
import "./StringToLocaleLowerCasePage.css";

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
function ToLocaleLowerFlowNode({ data }) {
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

function ToLocaleLowerConceptNode({ data }) {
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

const nodeTypes = { toLocaleLowerFlow: ToLocaleLowerFlowNode, toLocaleLowerConcept: ToLocaleLowerConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeToLocaleLower(rawStr, rawLocale) {
  const base = String(rawStr);
  const locTrim = String(rawLocale ?? "").trim();

  let lower;
  let usedLocale = locTrim || "por defecto (entorno)";
  let error = null;

  try {
    lower = locTrim ? base.toLocaleLowerCase(locTrim) : base.toLocaleLowerCase();
  } catch (err) {
    lower = base.toLocaleLowerCase();
    error = err.message;
  }

  const changedCount = base.split("").reduce((acc, ch, i) => (ch !== lower[i] ? acc + 1 : acc), 0);

  return {
    base,
    lower,
    usedLocale,
    error,
    changedCount,
    reason: error
      ? `Locale "${locTrim}" inválido (${error}); se muestra el resultado por defecto.`
      : `Convertido a minúsculas según configuración regional (${usedLocale}) sin mutar el original (${changedCount} carácter(es) modificados).`,
  };
}

function StringToLocaleLowerCaseSimulator() {
  const [textInput, setTextInput] = useState("ESTANBUL İSTANBUL");
  const [localeInput, setLocaleInput] = useState("tr");

  const evalState = computeToLocaleLower(textInput, localeInput);

  const applyPreset = (txt, loc) => {
    setTextInput(txt);
    setLocaleInput(loc);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "ESTANBUL İSTANBUL" && localeInput === "tr" ? "active" : ""}`}
            onClick={() => applyPreset("ESTANBUL İSTANBUL", "tr")}
          >
            Turco ("tr") con İ
          </button>
          <button
            className={`fe-pill-btn ${textInput === "ESTANBUL İSTANBUL" && localeInput === "es-PE" ? "active" : ""}`}
            onClick={() => applyPreset("ESTANBUL İSTANBUL", "es-PE")}
          >
            Español ("es-PE")
          </button>
          <button
            className={`fe-pill-btn ${textInput === "RESTAURANTE_DB_2026" && localeInput === "es" ? "active" : ""}`}
            onClick={() => applyPreset("RESTAURANTE_DB_2026", "es")}
          >
            Mayúsculas + números
          </button>
          <button
            className={`fe-pill-btn ${textInput === "Hola Mundo" && localeInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("Hola Mundo", "")}
          >
            Locale omitido
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> · Locale: <code>{evalState.usedLocale}</code> · Cambiados: <code>{evalState.changedCount}</code>
          </div>

          <div className="tllc-chars-row">
            {evalState.lower.length > 0 ? (
              evalState.lower.split("").map((ch, idx) => {
                const origCh = evalState.base[idx];
                const isChanged = origCh !== ch;
                return (
                  <div
                    key={idx}
                    className={`tllc-char-cell ${isChanged ? "changed" : ""}`}
                  >
                    {isChanged && <span className="fe-step-badge">min</span>}
                    <span className="tllc-char-idx">{idx}</span>
                    <span className="tllc-char-val">{ch === " " ? "␣" : ch}</span>
                  </div>
                );
              })
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="tllc-controls-bar">
            <label className="muted" htmlFor="tllc-str"><code>str</code>:</label>
            <input
              id="tllc-str"
              type="text"
              className="tllc-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="tllc-loc"><code>locales</code>:</label>
            <input
              id="tllc-loc"
              type="text"
              placeholder="ej. tr, es-PE"
              className="tllc-text-input"
              style={{ maxWidth: 130 }}
              value={localeInput}
              onChange={(e) => setLocaleInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.changedCount > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Nuevo string retornado por toLocaleLowerCase()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.lower.length > 22 ? 16 : undefined }}>
            "{evalState.lower}"
          </div>
          <div className="pop-return-type">
            Aplica reglas de minúsculas según la configuración regional; el string original no muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("ESTANBUL İSTANBUL", "tr")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">cambiados</span>
          <motion.span key={String(evalState.changedCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.changedCount}
          </motion.span>
          <span className="state-desc">Caracteres convertidos.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{evalState.lower.length}</span>
          <span className="state-desc">Longitud del string resultante.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">configuración</span>
          <span className="state-value state-badge tllc-ok">🌐 LOCALE LOWER</span>
          <span className="state-desc">Respeta reglas culturales.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer locales solicitados", line: "// Acepta un string de locale o un array de locales (o usa el entorno por defecto)" },
  { tag: "paso 2 · aplicar reglas regionales", line: "// Transforma caracteres a minúscula según la sensibilidad cultural del locale" },
  { tag: "paso 3 · construir nuevo string", line: "// Genera una nueva cadena sin alterar la cadena de origen" },
  { tag: "paso 4 · retornar string en minúsculas", line: "return lowerLocaleStr; // original permanece intacto" },
];

function StringToLocaleLowerCaseExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["tl1", "tl2", "tl3", "tl4"];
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
      id: "tl1", type: "toLocaleLowerFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · RESOLVER LOCALE", title: "Determinar locales", desc: "Parámetro locales o entorno", color: "#38bdf8", state: stateOf("tl1") },
    },
    {
      id: "tl2", type: "toLocaleLowerFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · REGLAS CULTURALES", title: "Convertir a minúsculas", desc: "Aplica mapeos propios del idioma", color: "#fbbf24", state: stateOf("tl2") },
    },
    {
      id: "tl3", type: "toLocaleLowerFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CREAR CADENA", title: "Generar nuevo String", desc: "No muta el string original", color: "#4ade80", state: stateOf("tl3") },
    },
    {
      id: "tl4", type: "toLocaleLowerFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return lowerLocaleStr", desc: "Cadena en minúsculas locales", color: "#c084fc", state: stateOf("tl4") },
    },
  ];

  const edges = [
    ["tl1", "tl2", "configuración regional"],
    ["tl2", "tl3", "caracteres en minúscula"],
    ["tl3", "tl4", "nuevo string listo"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.toLocaleLowerCase()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera toLocaleLowerCase()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · toLocaleLowerCase() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringToLocaleLowerCaseMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "İSTANBUL";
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
          <Play size={14} /> {phase === "running" ? "Convirtiendo…" : 'Ejecutar "İSTANBUL".toLocaleLowerCase("tr")'}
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
          <span className="mut-arrow-label">toLocaleLowerCase("tr")</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔡 NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"istanbul"' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "İSTANBUL".toLocaleLowerCase("tr") para ver el resultado.'}
        {phase === "running" && '⚙️ Aplicando minúsculas con locale "tr"...'}
        {phase === "done" && '✅ El string original sigue siendo "İSTANBUL" y toLocaleLowerCase("tr") devolvió "istanbul".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("HOLA".toLocaleLowerCase("es"));',
    question: "¿Qué devuelve `\"HOLA\".toLocaleLowerCase(\"es\")`?",
    hint: "Convierte las mayúsculas a minúsculas respetando el idioma indicado.",
    options: [
      { text: '"hola"', correct: true, feedback: "✅ Convierte \"HOLA\" en \"hola\"." },
      { text: '"HOLA"', correct: false, feedback: "❌ Transforma las letras a minúsculas." },
      { text: '"Hola"', correct: false, feedback: "❌ Todas las letras pasan a minúscula: \"hola\"." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un nuevo string." },
    ],
    explanation: "`toLocaleLowerCase(\"es\")` devuelve `\"hola\"`.",
  },
  {
    code: 'console.log("İ".toLocaleLowerCase("tr"));',
    question: "⚠️ Caso trampa: en turco (`\"tr\"`), la letra `\"İ\"` (I mayúscula con punto) al pasar a minúscula ¿qué produce?",
    hint: "En turco, la minúscula de \"İ\" es \"i\" sin punto adicional.",
    options: [
      { text: '"i"', correct: true, feedback: "✅ En locale \"tr\", \"İ\".toLocaleLowerCase(\"tr\") produce \"i\"." },
      { text: '"ı"', correct: false, feedback: "❌ \"ı\" (sin punto) es la minúscula de \"I\" sin punto en turco." },
      { text: '"İ"', correct: false, feedback: "❌ Se convierte a minúscula \"i\"." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Las reglas de capitalización/minúsculas dependen del locale; en turco (`\"tr\"`), `\"İ\"` pasa a `\"i\"`.",
  },
  {
    code: 'let texto = "ABC";\ntexto.toLocaleLowerCase();\nconsole.log(texto);',
    question: "⚠️ Caso trampa: se llama `texto.toLocaleLowerCase()` sin reasignar. ¿Qué imprime `console.log(texto)`?",
    hint: "Los strings en JavaScript son inmutables.",
    options: [
      { text: '"ABC"', correct: true, feedback: "✅ texto no se muta; sigue siendo \"ABC\"." },
      { text: '"abc"', correct: false, feedback: "❌ \"abc\" es el valor retornado, no modifica texto." },
      { text: "undefined", correct: false, feedback: "❌ texto conserva su valor." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`toLocaleLowerCase()` retorna un nuevo string y no modifica la cadena original.",
  },
  {
    code: 'console.log("123!@#".toLocaleLowerCase("es"));',
    question: "¿Qué devuelve `\"123!@#\".toLocaleLowerCase(\"es\")` sobre números y símbolos?",
    hint: "Números y signos de puntuación no cambian al convertir a minúsculas.",
    options: [
      { text: '"123!@#"', correct: true, feedback: "✅ Los dígitos y símbolos permanecen sin cambios." },
      { text: '""', correct: false, feedback: "❌ No elimina caracteres no alfabéticos." },
      { text: "NaN", correct: false, feedback: "❌ Retorna el string \"123!@#\"." },
      { text: "null", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Caracteres sin variante de minúscula permanecen idénticos.",
  },
  {
    code: 'console.log("A-B".toLocaleLowerCase(["fr", "es"]));',
    question: "¿Qué devuelve `\"A-B\".toLocaleLowerCase([\"fr\", \"es\"])` pasando un array de locales?",
    hint: "locales puede ser un string o un array de strings con orden de preferencia.",
    options: [
      { text: '"a-b"', correct: true, feedback: "✅ Acepta un array de locales y devuelve \"a-b\"." },
      { text: "TypeError", correct: false, feedback: "❌ toLocaleLowerCase() acepta string o array de strings como locales." },
      { text: '["a-b"]', correct: false, feedback: "❌ Retorna un string, no un array." },
      { text: '"A-B"', correct: false, feedback: "❌ Convierte a minúsculas: \"a-b\"." },
    ],
    explanation: "`locales` admite un string o una lista de locales en orden de preferencia.",
  },
  {
    code: 'console.log("JavaScript".toLocaleLowerCase());',
    question: "¿Qué devuelve `\"JavaScript\".toLocaleLowerCase()` sin argumentos?",
    hint: "Sin argumentos usa la configuración regional del entorno.",
    options: [
      { text: '"javascript"', correct: true, feedback: "✅ Convierte toda la cadena a minúsculas: \"javascript\"." },
      { text: '"JAVASCRIPT"', correct: false, feedback: "❌ Convierte a minúsculas, no a mayúsculas." },
      { text: '"JavaScript"', correct: false, feedback: "❌ Las mayúsculas pasan a minúscula." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "Sin argumentos, aplica `toLocaleLowerCase()` con el locale del entorno y retorna `\"javascript\"`.",
  },
  {
    code: 'console.log(typeof "XYZ".toLocaleLowerCase("es"));',
    question: "¿Qué tipo devuelve `typeof \"XYZ\".toLocaleLowerCase(\"es\")`?",
    hint: "Siempre devuelve un string primitivo.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ El valor retornado es de tipo \"string\"." },
      { text: '"object"', correct: false, feedback: "❌ Retorna un string primitivo." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
      { text: '"boolean"', correct: false, feedback: "❌ No retorna booleano." },
    ],
    explanation: "`toLocaleLowerCase()` siempre retorna un `string`.",
  },
  {
    code: 'console.log("  Hola  ".toLocaleLowerCase("es").length);',
    question: "¿Cuál es la longitud de `\"  Hola  \".toLocaleLowerCase(\"es\")`?",
    hint: "Convertir a minúsculas no elimina espacios; \"  hola  \" sigue teniendo 8 caracteres.",
    options: [
      { text: "8", correct: true, feedback: "✅ \"  hola  \" conserva sus 2 espacios iniciales, 4 letras y 2 finales = 8." },
      { text: "4", correct: false, feedback: "❌ No quita los espacios en blanco." },
      { text: "6", correct: false, feedback: "❌ Mantiene todos los espacios." },
      { text: "0", correct: false, feedback: "❌ Tiene 8 caracteres." },
    ],
    explanation: "La longitud se mantiene en `8` (no recorta espacios).",
  },
  {
    code: 'console.log("MINÚSCULA".toLocaleLowerCase("es"));',
    question: "¿Qué devuelve `\"MINÚSCULA\".toLocaleLowerCase(\"es\")` con tilde?",
    hint: "Las vocales acentuadas también pasan a su versión en minúscula.",
    options: [
      { text: '"minúscula"', correct: true, feedback: "✅ Convierte \"Ú\" en \"ú\" → \"minúscula\"." },
      { text: '"minuscula"', correct: false, feedback: "❌ Conserva la tilde en la minúscula: \"ú\"." },
      { text: '"MINÚSCULA"', correct: false, feedback: "❌ Pasa a minúsculas." },
      { text: '"minÚscula"', correct: false, feedback: "❌ Todas las letras pasan a minúscula." },
    ],
    explanation: "El carácter `\"Ú\"` se convierte en `\"ú\"`.",
  },
  {
    code: 'console.log("".toLocaleLowerCase("es"));',
    question: "¿Qué devuelve `\"\".toLocaleLowerCase(\"es\")` sobre un string vacío?",
    hint: "Un string vacío devuelve un string vacío.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Sobre \"\" devuelve \"\"." },
      { text: "null", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"\"." },
      { text: "false", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "En una cadena vacía, `toLocaleLowerCase()` retorna `\"\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.toLocaleLowerCase(): locales, inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que toLocaleLowerCase() devuelve un nuevo string en minúsculas según la configuración regional." };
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

function StringToLocaleLowerCaseChallenge() {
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
  toLocaleLowerCase: {
    emoji: "🌐",
    title: "toLocaleLowerCase()",
    desc: "minúsculas según configuración regional (locales)",
    color: "#38bdf8",
    code: 'console.log("İSTANBUL".toLocaleLowerCase("tr")); // "istanbul"',
    role: "Centro de esta página: convierte el string a minúsculas respetando las reglas de la configuración regional (locales) sin mutar el original.",
    extremo: "MINÚSCULAS CON LOCALE",
    accion: "CONVIERTE A MINÚSCULA REGIONAL",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  toLowerCase: {
    emoji: "🔡",
    title: "toLowerCase()",
    desc: "minúsculas sin parámetro de configuración regional",
    color: "#4ade80",
    code: 'console.log("HOLA".toLowerCase()); // "hola"',
    role: "Conversión general a minúsculas: toLowerCase() no recibe locales; toLocaleLowerCase() permite especificar reglas culturales concretas.",
    extremo: "MINÚSCULAS ESTÁNDAR",
    accion: "CONVIERTE A MINÚSCULA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  toUpperCase: {
    emoji: "🔠",
    title: "toUpperCase()",
    desc: "convierte el string a mayúsculas",
    color: "#fbbf24",
    code: 'console.log("hola".toUpperCase()); // "HOLA"',
    role: "Dirección opuesta: toUpperCase() transforma a mayúsculas, mientras toLocaleLowerCase() transforma a minúsculas según locale.",
    extremo: "MAYÚSCULAS",
    accion: "CONVIERTE A MAYÚSCULA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "elimina espacios al inicio y al final",
    color: "#c084fc",
    code: 'console.log("  hola  ".trim()); // "hola"',
    role: "Limpieza de bordes vs cambio de caja: trim() quita espacios en blanco en los extremos; toLocaleLowerCase() cambia mayúsculas/minúsculas.",
    extremo: "RECORTE DE ESPACIOS",
    accion: "QUITA ESPACIOS EXTREMOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringToLocaleLowerCaseConceptMap() {
  const [selected, setSelected] = useState("toLocaleLowerCase");

  const positions = {
    toLocaleLowerCase: { x: 330, y: 170 },
    toLowerCase: { x: 40, y: 20 },
    toUpperCase: { x: 620, y: 20 },
    trim: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "toLocaleLowerConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tlc", target: "toLowerCase", sh: "l", th: "b", label: "con locale vs sin parámetro locale", color: "#4ade80", animated: true },
    { id: "e-tuc", target: "toUpperCase", sh: "r", th: "b", label: "minúsculas locales vs mayúsculas", color: "#fbbf24" },
    { id: "e-trm", target: "trim", sh: "b", th: "t", label: "caja tipográfica vs recorte espacios", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "toLocaleLowerCase",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "toLocaleLowerCase" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-tolocalelowercase") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-tolocalelowercase", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.toLocaleLowerCase() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringToLocaleLowerCasePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🌐</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.toLocaleLowerCase()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.toLocaleLowerCase()</code> es un método de cadenas de texto que devuelve una nueva cadena con los caracteres convertidos a minúsculas de acuerdo con las reglas de configuración regional (<code>locales</code>), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la versión sensible al idioma/región de la conversión a minúsculas: mientras la mayoría de caracteres convierten igual en todos lados, ciertos idiomas (como el turco <code>"tr"</code> o azerí <code>"az"</code>) tienen reglas particulares para letras como <code>"İ"</code> e <code>"I"</code>.
        </p>
        <CodeBlock code={'const ciudad = "İSTANBUL";\nconsole.log(ciudad.toLocaleLowerCase("tr")); // "istanbul"\nconsole.log(ciudad); // "İSTANBUL"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Normalizar texto a minúsculas respetando la configuración regional del usuario o del sistema.</li>
          <li>Evitar discrepancias tipográficas en idiomas con mapeos especiales de mayúsculas y minúsculas.</li>
          <li>Preparar textos para búsquedas o comparaciones sensibles al contexto cultural.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>toLocaleLowerCase(locales)</code> recibe un parámetro opcional <code>locales</code> (un string con etiqueta BCP 47 o un array de strings). Aplica las reglas de minúsculas correspondientes a la configuración regional determinada y retorna un nuevo <code>String</code>, sin mutar la cadena original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>locales</code> (opcional): string con etiqueta de configuración regional (ej. <code>"es-PE"</code>, <code>"tr"</code>) o un array de strings de locales.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena en minúsculas según el locale; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas y códigos de <code>locales</code> (como <code>"tr"</code> o <code>"es-PE"</code>) para ver cómo cambia cada carácter sin mutar el original.
        </p>
        <StringToLocaleLowerCaseSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringToLocaleLowerCaseExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringToLocaleLowerCaseMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Conversión con locale explícito</h4>
            <CodeBlock code={'console.log("CÓDIGO_2026".toLocaleLowerCase("es-PE")); // "código_2026"'} />
          </div>
          <div className="example-item">
            <h4>2. Lista de locales de respaldo</h4>
            <CodeBlock code={'console.log("HOLA".toLocaleLowerCase(["es-PE", "es"])); // "hola"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: asumir que todos los locales convierten igual la "İ"</h4>
            <CodeBlock code={'// "İ".toLocaleLowerCase("tr") → "i" (el comportamiento depende de la configuración regional)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que los strings son inmutables</strong>
              <code>str.toLocaleLowerCase()</code> devuelve un nuevo string; no modifica <code>str</code> en el lugar.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir reglas idénticas en todos los idiomas</strong>
              Locales específicos (como <code>"tr"</code> o <code>"az"</code>) tienen reglas propias de minúsculas.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que elimine espacios en blanco</strong>
              Solo convierte letras a minúsculas; los espacios iniciales, internos o finales se conservan.
            </div>
          </div>
        </div>

        <StringToLocaleLowerCaseChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Interfaces multiidioma:</strong> normalizar etiquetas o entradas de texto respetando la configuración regional del usuario.</li>
          <li><Briefcase size={14} /> <strong>Búsqueda y filtrado de texto:</strong> unificar mayúsculas y minúsculas antes de comparar cadenas.</li>
          <li><Briefcase size={14} /> <strong>Tratamiento de caracteres especiales:</strong> manejar correctamente letras con diacrécticos o reglas regionales particulares.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringToLocaleLowerCaseConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>toLocaleLowerCase(locale)</code> es como <strong>traducir un cartel a letra minúscula siguiendo las reglas ortográficas del país indicado</strong>, dejando intacto el cartel original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/toLocaleLowerCase" target="_blank" rel="noreferrer">
              String.prototype.toLocaleLowerCase()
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
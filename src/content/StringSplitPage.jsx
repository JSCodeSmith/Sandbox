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
import "./StringSplitPage.css";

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
function SplitFlowNode({ data }) {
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

function SplitConceptNode({ data }) {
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

const nodeTypes = { splitFlow: SplitFlowNode, splitConcept: SplitConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeSplit(rawStr, rawSep, rawLimit) {
  const base = String(rawStr);
  const hasSep = rawSep !== undefined;
  const sep = hasSep ? String(rawSep) : undefined;

  const limTrim = String(rawLimit ?? "").trim();
  const hasLimit = limTrim !== "";
  const limNum = hasLimit ? Number(limTrim) : undefined;
  const limit = hasLimit && !Number.isNaN(limNum) ? Math.max(0, Math.trunc(limNum)) : undefined;

  const parts = !hasSep
    ? (limit === undefined ? base.split(undefined) : base.split(undefined, limit))
    : (limit === undefined ? base.split(sep) : base.split(sep, limit));

  const formattedArr = `[${parts.map((p) => `"${p}"`).join(", ")}]`;

  return {
    base,
    hasSep,
    sep,
    hasLimit,
    limit,
    parts,
    formattedArr,
    reason: !hasSep
      ? `Sin separador (undefined): devuelve un array de 1 elemento con el string completo → ${formattedArr}.`
      : sep === ""
        ? `Separador "" (vacío): divide cada carácter UTF-16 en ${parts.length} elemento(s)${hasLimit ? ` (limitado a ${limit})` : ""}.`
        : `Dividido por "${sep}" en ${parts.length} elemento(s)${hasLimit ? ` (limitado a ${limit})` : ""}.`,
  };
}

function StringSplitSimulator() {
  const [textInput, setTextInput] = useState("react,vite,sql");
  const [sepInput, setSepInput] = useState(",");
  const [sepOmitted, setSepOmitted] = useState(false);
  const [limitInput, setLimitInput] = useState("");

  const evalState = computeSplit(textInput, sepOmitted ? undefined : sepInput, limitInput);

  const applyPreset = (txt, sep, omitted, lim) => {
    setTextInput(txt);
    setSepInput(sep);
    setSepOmitted(omitted);
    setLimitInput(lim === undefined ? "" : String(lim));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "react,vite,sql" && !sepOmitted && sepInput === "," && limitInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("react,vite,sql", ",", false, undefined)}
          >
            Separar por ","
          </button>
          <button
            className={`fe-pill-btn ${textInput === "a-b-c-d" && !sepOmitted && sepInput === "-" && limitInput === "2" ? "active" : ""}`}
            onClick={() => applyPreset("a-b-c-d", "-", false, 2)}
          >
            Con limit = 2
          </button>
          <button
            className={`fe-pill-btn ${textInput === "JS" && !sepOmitted && sepInput === "" && limitInput === "" ? "active" : ""}`}
            onClick={() => applyPreset("JS", "", false, undefined)}
          >
            Separador "" (letras)
          </button>
          <button
            className={`fe-pill-btn ${sepOmitted ? "active" : ""}`}
            onClick={() => applyPreset("hola mundo", ",", true, undefined)}
          >
            Sin separador
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> · Separador: <code>{evalState.hasSep ? `"${evalState.sep}"` : "omitido"}</code> · Limit: <code>{evalState.hasLimit ? evalState.limit : "sin límite"}</code>
          </div>

          <div className="sp-items-row">
            {evalState.parts.map((item, idx) => (
              <div key={idx} className="sp-item-cell">
                {idx === 0 && <span className="fe-step-badge">0</span>}
                <span className="sp-item-idx">[{idx}]</span>
                <span className="sp-item-val">"{item === " " ? "␣" : item}"</span>
              </div>
            ))}
          </div>

          <div className="sp-controls-bar">
            <label className="muted" htmlFor="sp-str"><code>str</code>:</label>
            <input
              id="sp-str"
              type="text"
              className="sp-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="sp-sep"><code>separator</code>:</label>
            <input
              id="sp-sep"
              type="text"
              disabled={sepOmitted}
              className="sp-text-input"
              style={{ maxWidth: 110, opacity: sepOmitted ? 0.5 : 1 }}
              value={sepInput}
              onChange={(e) => setSepInput(e.target.value)}
            />
            <button
              type="button"
              className={`fe-pill-btn ${sepOmitted ? "active" : ""}`}
              onClick={() => setSepOmitted((v) => !v)}
            >
              {sepOmitted ? "Usar separador" : "Omitir sep"}
            </button>
            <label className="muted" htmlFor="sp-lim"><code>limit</code>:</label>
            <input
              id="sp-lim"
              type="number"
              min="0"
              placeholder="opc."
              className="sp-num-input"
              value={limitInput}
              onChange={(e) => setLimitInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className="pop-return has">
          <div className="pop-return-label">📤 Array retornado por split()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.formattedArr.length > 24 ? 15 : undefined }}>
            {evalState.formattedArr}
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>Array</code> de strings; el string original no se muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("react,vite,sql", ",", false, undefined)}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">elementos</span>
          <motion.span key={String(evalState.parts.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.parts.length}
          </motion.span>
          <span className="state-desc">Cantidad de substrings en el array.</span>
        </div>
        <div className="state-card">
          <span className="state-label">tipo retorno</span>
          <span className="state-value">Array</span>
          <span className="state-desc">Nuevo arreglo de strings.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">salida</span>
          <span className="state-value state-badge sp-arr">🔹 ARRAY DIVIDIDO</span>
          <span className="state-desc">Separadores excluidos del texto.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · evaluar separador y límite", line: "// Si separator es undefined, retorna [str] (acotado por limit si existe)" },
  { tag: "paso 2 · localizar separadores", line: "// Busca cada ocurrencia de separator (string o RegExp) en el string" },
  { tag: "paso 3 · recolectar subcadenas", line: "// Extrae los fragmentos entre separadores sin incluir el separador" },
  { tag: "paso 4 · retornar array resultante", line: "return partes; // nuevo Array; el string original no cambia" },
];

function StringSplitExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sp1", "sp2", "sp3", "sp4"];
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
      id: "sp1", type: "splitFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PARÁMETROS", title: "Leer separator y limit", desc: "String, RegExp o undefined", color: "#38bdf8", state: stateOf("sp1") },
    },
    {
      id: "sp2", type: "splitFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · BÚSQUEDA DE CORTES", title: "Ubicar separadores", desc: "Divide en cada coincidencia", color: "#fbbf24", state: stateOf("sp2") },
    },
    {
      id: "sp3", type: "splitFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ARMAR FRAGMENTOS", title: "Generar subcadenas", desc: "Respeta limit si se indicó", color: "#4ade80", state: stateOf("sp3") },
    },
    {
      id: "sp4", type: "splitFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO ARRAY", title: "return string[]", desc: "Nuevo Array; string intacto", color: "#c084fc", state: stateOf("sp4") },
    },
  ];

  const edges = [
    ["sp1", "sp2", "criterio de corte"],
    ["sp2", "sp3", "tramos hallados"],
    ["sp3", "sp4", "lista de partes"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.split()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera split()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · split() retorna un Array sin mutar el string original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringSplitMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "uno,dos,tres";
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
          <Play size={14} /> {phase === "running" ? "Dividiendo…" : 'Ejecutar "uno,dos,tres".split(",")'}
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
          <span className="mut-arrow-label">split(",")</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📦 NUEVO ARRAY" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '["uno", "dos", "tres"]' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "uno,dos,tres".split(",") para ver el resultado.'}
        {phase === "running" && "⚙️ Dividiendo el string por cada coma..."}
        {phase === "done" && '✅ El string original sigue siendo "uno,dos,tres" y split(",") devolvió el array ["uno", "dos", "tres"].'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("a,b,c".split(","));',
    question: "¿Qué devuelve `\"a,b,c\".split(\",\")`?",
    hint: "Divide el string en cada coma y devuelve un array con las partes.",
    options: [
      { text: '["a", "b", "c"]', correct: true, feedback: "✅ Divide por \",\" en [\"a\", \"b\", \"c\"]." },
      { text: '"a b c"', correct: false, feedback: "❌ split() devuelve un Array, no un string." },
      { text: '["a,b,c"]', correct: false, feedback: "❌ Sí encontró comas y separó en 3 elementos." },
      { text: '["a", ",", "b", ",", "c"]', correct: false, feedback: "❌ El separador \",\" no se incluye como elemento." },
    ],
    explanation: "`split(\",\")` separa el string por cada coma y retorna `[\"a\", \"b\", \"c\"]`.",
  },
  {
    code: 'console.log("hola".split(""));',
    question: "¿Qué devuelve `\"hola\".split(\"\")`?",
    hint: "Con separador vacío \"\", divide el string en caracteres individuales.",
    options: [
      { text: '["h", "o", "l", "a"]', correct: true, feedback: "✅ Cada carácter se convierte en un elemento del array." },
      { text: '["hola"]', correct: false, feedback: "❌ Con \"\" separa carácter por carácter." },
      { text: "[]", correct: false, feedback: "❌ \"hola\" tiene 4 caracteres, así que produce 4 elementos." },
      { text: '"hola"', correct: false, feedback: "❌ split() devuelve un Array." },
    ],
    explanation: "`\"hola\".split(\"\")` devuelve `[\"h\", \"o\", \"l\", \"a\"]`.",
  },
  {
    code: 'console.log("hola mundo".split());',
    question: "⚠️ Caso trampa: se llama `\"hola mundo\".split()` sin argumentos. ¿Qué devuelve?",
    hint: "Sin separador (undefined), NO divide por espacios: devuelve un array de 1 elemento con el string completo.",
    options: [
      { text: '["hola mundo"]', correct: true, feedback: "✅ Sin separador devuelve [\"hola mundo\"] (1 elemento), no separa por espacios." },
      { text: '["hola", "mundo"]', correct: false, feedback: "❌ Para separar por espacio hay que pasar \" \" explícitamente." },
      { text: '["h", "o", ...]', correct: false, feedback: "❌ Eso ocurre al pasar \"\", no al omitir el argumento." },
      { text: "[]", correct: false, feedback: "❌ Devuelve un array con el string original." },
    ],
    explanation: "Si `separator` es `undefined`, `split()` retorna `[String(this)]` (limitado por `limit` si se indica).",
  },
  {
    code: 'console.log("1-2-3-4".split("-", 2));',
    question: "¿Qué devuelve `\"1-2-3-4\".split(\"-\", 2)` usando el segundo argumento `limit = 2`?",
    hint: "El parámetro limit restringe el array resultante a un máximo de 2 elementos.",
    options: [
      { text: '["1", "2"]', correct: true, feedback: "✅ Con limit = 2 se queda solo con los primeros 2 elementos: [\"1\", \"2\"]." },
      { text: '["1", "2", "3-4"]', correct: false, feedback: "❌ limit corta la cantidad de elementos a 2, no une el resto en el último." },
      { text: '["1", "2", "3", "4"]', correct: false, feedback: "❌ limit = 2 limita la longitud del array a 2." },
      { text: '["1-2"]', correct: false, feedback: "❌ Devuelve 2 elementos en el array." },
    ],
    explanation: "`limit` detiene la división cuando el array alcanza la cantidad indicada (`2`).",
  },
  {
    code: 'let s = "x/y";\ns.split("/");\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.split(\"/\")` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings son inmutables y split() devuelve un nuevo Array.",
    options: [
      { text: '"x/y"', correct: true, feedback: "✅ s sigue siendo \"x/y\"; split() no muta el string." },
      { text: '["x", "y"]', correct: false, feedback: "❌ [\"x\", \"y\"] es el array retornado, no el nuevo valor de s." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`split()` no modifica la cadena original; retorna un nuevo `Array`.",
  },
  {
    code: 'console.log("abc".split("z"));',
    question: "¿Qué devuelve `\"abc\".split(\"z\")` cuando el separador no aparece en el string?",
    hint: "Si no hay coincidencias del separador, devuelve un array de 1 elemento con el string original.",
    options: [
      { text: '["abc"]', correct: true, feedback: "✅ Al no encontrar \"z\", devuelve [\"abc\"]." },
      { text: "[]", correct: false, feedback: "❌ Devuelve un array con \"abc\", no un array vacío." },
      { text: "-1", correct: false, feedback: "❌ split() devuelve un Array, no -1." },
      { text: '["a", "b", "c"]', correct: false, feedback: "❌ Solo divide cuando encuentra el separador." },
    ],
    explanation: "Cuando el separador no está presente, el resultado es `[str]`.",
  },
  {
    code: 'console.log(",a,".split(","));',
    question: "⚠️ Caso trampa: la cadena empieza y termina con coma `\",a,\"`. ¿Qué devuelve `\",a,\".split(\",\")`?",
    hint: "Lo que está antes de la primera coma es \"\" y lo que está después de la última coma también es \"\".",
    options: [
      { text: '["", "a", ""]', correct: true, feedback: "✅ Antes de la 1.ª coma hay \"\" y tras la 2.ª coma hay \"\" → [\"\", \"a\", \"\"]." },
      { text: '["a"]', correct: false, feedback: "❌ Las comas en los extremos generan elementos vacíos \"\"." },
      { text: '["", "a"]', correct: false, feedback: "❌ También hay un string vacío tras la coma final." },
      { text: '["a", ""]', correct: false, feedback: "❌ También hay un string vacío antes de la coma inicial." },
    ],
    explanation: "Cada separador delimita una posición, generando `\"\"` cuando no hay caracteres entre el borde y el separador.",
  },
  {
    code: 'console.log("a  b   c".split(/\\s+/));',
    question: "¿Qué devuelve `\"a  b   c\".split(/\\s+/)` usando una regex para uno o más espacios?",
    hint: "/\\s+/ coincide con secuencias de uno o más espacios en blanco.",
    options: [
      { text: '["a", "b", "c"]', correct: true, feedback: "✅ /\\s+/ separa por bloques de espacios y devuelve [\"a\", \"b\", \"c\"]." },
      { text: '["a", "", "b", "", "", "c"]', correct: false, feedback: "❌ El cuantificador + agrupa espacios consecutivos en un solo separador." },
      { text: '["a  b   c"]', correct: false, feedback: "❌ Sí divide en cada bloque de espacios." },
      { text: '["a", " ", "b", " ", "c"]', correct: false, feedback: "❌ El separador no se incluye en el array." },
    ],
    explanation: "Una expresión regular como `/\\s+/` permite dividir por grupos variables de espacios.",
  },
  {
    code: 'console.log(Array.isArray("a,b".split(",")));',
    question: "¿Qué devuelve `Array.isArray(\"a,b\".split(\",\"))`?",
    hint: "split() siempre retorna una instancia de Array.",
    options: [
      { text: "true", correct: true, feedback: "✅ split() siempre retorna un Array." },
      { text: "false", correct: false, feedback: "❌ El retorno de split() es un Array." },
      { text: "undefined", correct: false, feedback: "❌ Array.isArray() devuelve un booleano." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`String.prototype.split()` siempre devuelve un `Array`.",
  },
  {
    code: 'console.log("".split(","));',
    question: "⚠️ Caso trampa: ¿qué devuelve `\"\".split(\",\")` sobre un string vacío con separador `\",\"`?",
    hint: "Un string vacío no contiene \",\", por lo que devuelve un array de 1 elemento: [\"\"] (a diferencia de \"\".split(\"\") que devuelve []).",
    options: [
      { text: '[""]', correct: true, feedback: "✅ Al no haber \",\" en \"\", devuelve [\"\"] (un array con 1 string vacío)." },
      { text: "[]", correct: false, feedback: "❌ \"\" es lo que devuelve \"\".split(\"\"), no \"\".split(\",\") que devuelve [\"\"]." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un array." },
      { text: "null", correct: false, feedback: "❌ Retorna un array." },
    ],
   explanation: '"".split(",") devuelve [""], mientras que "".split("") devuelve [].',
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.split(): separadores, limit, regex, bordes vacíos y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que split() siempre retorna un Array y no muta el string original." };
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

function StringSplitChallenge() {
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
  split: {
    emoji: "🪓",
    title: "split()",
    desc: "divide el string en un Array según separador",
    color: "#38bdf8",
    code: 'console.log("a,b,c".split(",")); // ["a", "b", "c"]',
    role: "Centro de esta página: divide una cadena en un nuevo Array de subcadenas usando un separador (string o RegExp) y un límite opcional, sin mutar el string original.",
    extremo: "DIVISIÓN EN ARRAY",
    accion: "SEPARA EN ELEMENTOS",
    retorno: "Array<string>",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  slice: {
    emoji: "🔪",
    title: "slice()",
    desc: "extrae una porción continua por índices",
    color: "#4ade80",
    code: 'console.log("a,b,c".slice(0, 3)); // "a,b"',
    role: "Tramo continuo vs lista separada: slice() devuelve un string con una porción por índices, mientras split() parte en múltiples elementos de un Array.",
    extremo: "CORTE POR ÍNDICES",
    accion: "EXTRAE SUBCADENA",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
  indexOf: {
    emoji: "🧭",
    title: "indexOf()",
    desc: "busca el índice de la 1.ª aparición",
    color: "#fbbf24",
    code: 'console.log("a,b,c".indexOf(",")); // 1',
    role: "Posición vs partición: indexOf() devuelve el primer índice numérico donde aparece un texto, mientras split() divide la cadena en un array.",
    extremo: "BÚSQUEDA DE ÍNDICE",
    accion: "DEVUELVE POSICIÓN",
    retorno: "number",
    muta: "NO",
    costo: "O(n * m)",
  },
  replace: {
    emoji: "🔄",
    title: "replace()",
    desc: "sustituye coincidencias y retorna string",
    color: "#c084fc",
    code: 'console.log("a,b,c".replace(",", ";")); // "a;b,c"',
    role: "Sustitución vs división: replace() devuelve un nuevo string cambiando coincidencias, mientras split() convierte el string en un array de partes.",
    extremo: "SUSTITUCIÓN DE TEXTO",
    accion: "REEMPLAZA COINCIDENCIA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringSplitConceptMap() {
  const [selected, setSelected] = useState("split");

  const positions = {
    split: { x: 330, y: 170 },
    slice: { x: 40, y: 20 },
    indexOf: { x: 620, y: 20 },
    replace: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "splitConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sl", target: "slice", sh: "l", th: "b", label: "array de partes vs corte string", color: "#4ade80", animated: true },
    { id: "e-io", target: "indexOf", sh: "r", th: "b", label: "dividir vs buscar índice", color: "#fbbf24" },
    { id: "e-rp", target: "replace", sh: "b", th: "t", label: "partir en array vs sustituir", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "split",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "split" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-split") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-split", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.split() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringSplitPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🪓</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.split()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.split()</code> es un método de cadenas de texto que divide un <code>String</code> en una lista ordenada de subcadenas buscando un patrón (<code>separator</code>), las coloca en un nuevo <code>Array</code> y devuelve ese array (con una cantidad máxima opcional dada por <code>limit</code>), sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el puente natural entre texto plano delimitado y colecciones manipulables con métodos de array: toma un string y lo fragmenta en elementos de un <code>Array</code> según el separador indicado.
        </p>
        <CodeBlock code={'const csv = "admin,cajero,inventario";\nconsole.log(csv.split(",")); // ["admin", "cajero", "inventario"]\nconsole.log(csv); // "admin,cajero,inventario"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Parsear listas separadas por comas, guiones, espacios, rutas o saltos de línea en un array.</li>
          <li>Separar un texto en caracteres individuales usando <code>""</code> o en bloques usando expresiones regulares.</li>
          <li>Limitar la cantidad de fragmentos extraídos mediante el parámetro <code>limit</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>split(separator, limit)</code> busca ocurrencias de <code>separator</code> (que puede ser un <code>String</code>, una <code>RegExp</code> o <code>undefined</code>) para cortar la cadena en subcadenas. Si <code>separator</code> es <code>""</code>, separa cada unidad de código; si se omite (<code>undefined</code>), devuelve un array de un elemento con el string completo. Nunca muta el string original.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>separator</code> (opcional): patrón (<code>String</code> o <code>RegExp</code>) donde se realizan los cortes.</li>
              <li><code>limit</code> (opcional): entero no negativo que limita la cantidad máxima de elementos en el array retornado.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Array</code> de <code>String</code></p>
            <p className="param-note">
              Devuelve un nuevo array con las subcadenas resultantes; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá distintos separadores (<code>","</code>, <code>""</code>, omitido) y valores de <code>limit</code> para ver cómo se arma el array resultante.
        </p>
        <StringSplitSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringSplitExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringSplitMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Dividir por un delimitador de texto</h4>
            <CodeBlock code={'console.log("2026-12-29".split("-")); // ["2026", "12", "29"]'} />
          </div>
          <div className="example-item">
            <h4>2. Dividir por expresión regular y aplicar limit</h4>
            <CodeBlock code={'console.log("uno dos tres cuatro".split(/\\s+/, 2)); // ["uno", "dos"]'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamar split() sin argumentos esperando separar por espacios</h4>
            <CodeBlock code={'// "hola mundo".split() → ["hola mundo"] (sin argumento no separa por espacio; usá split(" "))'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que split() sin argumentos separa por espacios</strong>
              <code>str.split()</code> devuelve <code>[str]</code>; para separar por espacio hay que pasar <code>" "</code> o una regex como <code>/\s+/</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar por alto cadenas vacías en bordes o repetidores</strong>
              Si el separador está al inicio, al final o consecutivo, aparecen elementos <code>""</code> en el array resultante.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir "".split(",") con "".split("")</strong>
              <code>"".split(",")</code> retorna <code>[""]</code>, mientras que <code>"".split("")</code> retorna <code>[]</code>.
            </div>
          </div>
        </div>

        <StringSplitChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Lectura de datos delimitados:</strong> convertir líneas CSV, parámetros o rutas en arreglos para iterar o filtrar.</li>
          <li><Briefcase size={14} /> <strong>Tokenización de texto:</strong> separar palabras, etiquetas o líneas antes de procesar cada elemento.</li>
          <li><Briefcase size={14} /> <strong>Extracción acotada con limit:</strong> obtener solo los primeros <code>N</code> segmentos de una cadena sin procesar el resto.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringSplitConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>split(separador)</code> es como <strong>cortar una cinta de papel cada vez que aparece una marca</strong> y guardar cada pedazo en las casillas de un estuche (<code>Array</code>), sin dañar la cinta original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/split" target="_blank" rel="noreferrer">
              String.prototype.split()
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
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
import "./StringRawPage.css";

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
function RawFlowNode({ data }) {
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

function RawConceptNode({ data }) {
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

const nodeTypes = { rawFlow: RawFlowNode, rawConcept: RawConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function computeRawTemplate(rawPattern, exprValue) {
  const pat = String(rawPattern);
  const val = String(exprValue);

  // Construye el resultado crudo simulando una plantilla etiquetada String.raw`...`
  // Reemplaza ${expr} por el valor interpolado y conserva escapes literales como \n, \t, \\
  const parts = [];
  let hasExpr = false;
  let hasBackslash = false;

  const tokenRegex = /(\$\{expr\}|\\[nrt\\])/g;
  let lastIndex = 0;
  let match;

  while ((match = tokenRegex.exec(pat)) !== null) {
    if (match.index > lastIndex) {
      const chunk = pat.slice(lastIndex, match.index);
      for (const ch of chunk) {
        parts.push({ ch, kind: "plain" });
      }
    }

    const tok = match[0];
    if (tok === "${expr}") {
      hasExpr = true;
      for (let i = 0; i < val.length; i++) {
        parts.push({ ch: val[i], kind: "interp", badge: i === 0 ? "${expr}" : undefined });
      }
    } else {
      hasBackslash = true;
      for (let i = 0; i < tok.length; i++) {
        parts.push({ ch: tok[i], kind: "raw-seq", badge: i === 0 ? "raw" : undefined });
      }
    }

    lastIndex = match.index + tok.length;
  }

  if (lastIndex < pat.length) {
    const tail = pat.slice(lastIndex);
    for (const ch of tail) {
      parts.push({ ch, kind: "plain" });
    }
  }

  const output = parts.map((p) => p.ch).join("");

  return {
    pat,
    val,
    parts,
    output,
    hasExpr,
    hasBackslash,
    reason: hasBackslash
      ? `Las secuencias como \\n, \\t o \\\\ se mantienen literales (dos caracteres), mientras ${hasExpr ? "${expr} sí se interpola" : "los textos literales pasan directos"}.`
      : "No hay secuencias de escape con barra invertida en esta plantilla; el resultado coincide con una plantilla normal.",
  };
}

function StringRawSimulator() {
  const [patternInput, setPatternInput] = useState("C:\\Users\\${expr}\\new\\nline");
  const [exprInput, setExprInput] = useState("Josue");

  const evalState = computeRawTemplate(patternInput, exprInput);

  const applyPreset = (pat, expr) => {
    setPatternInput(pat);
    setExprInput(expr);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${patternInput === "C:\\Users\\${expr}\\new\\nline" && exprInput === "Josue" ? "active" : ""}`}
            onClick={() => applyPreset("C:\\Users\\${expr}\\new\\nline", "Josue")}
          >
            Ruta Windows + \n
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "Línea 1\\nLínea 2\\tfin" ? "active" : ""}`}
            onClick={() => applyPreset("Línea 1\\nLínea 2\\tfin", exprInput)}
          >
            \\n y \\t literales
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "Hola ${expr}!" ? "active" : ""}`}
            onClick={() => applyPreset("Hola ${expr}!", "Cibertec")}
          >
            Interpolación ${"{expr}"}
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "\\\\server\\share\\${expr}" ? "active" : ""}`}
            onClick={() => applyPreset("\\\\server\\share\\${expr}", "pos")}
          >
            Ruta de red \\\\server
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Plantilla: <code>String.raw`{evalState.pat}`</code> · Longitud resultante: <code>{evalState.output.length}</code>
          </div>

          <div className="sr-chars-row">
            {evalState.parts.length > 0 ? (
              evalState.parts.map((item, idx) => (
                <div
                  key={idx}
                  className={`sr-char-cell ${item.kind}`}
                >
                  {item.badge && <span className="fe-step-badge">{item.badge}</span>}
                  <span className="sr-char-idx">{idx}</span>
                  <span className="sr-char-val">{item.ch === " " ? "␣" : item.ch}</span>
                </div>
              ))
            ) : (
              <span className="muted">Cadena vacía <code>""</code></span>
            )}
          </div>

          <div className="sr-controls-bar">
            <label className="muted" htmlFor="sr-pat">Plantilla:</label>
            <input
              id="sr-pat"
              type="text"
              className="sr-text-input"
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
            <label className="muted" htmlFor="sr-expr"><code>expr</code>:</label>
            <input
              id="sr-expr"
              type="text"
              className="sr-text-input"
              style={{ maxWidth: 150 }}
              value={exprInput}
              onChange={(e) => setExprInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.output.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 String retornado por String.raw`...`</div>
          <div className="pop-return-value" style={{ fontSize: evalState.output.length > 24 ? 15 : 17 }}>
            "{evalState.output}"
          </div>
          <div className="pop-return-type">
            Retorna un nuevo <code>string</code> con secuencias de escape sin interpretar y expresiones interpoladas.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("C:\\Users\\${expr}\\new\\nline", "Josue")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">longitud salida</span>
          <motion.span key={String(evalState.output.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.output.length}
          </motion.span>
          <span className="state-desc"><code>\n</code> crudo ocupa 2 chars (<code>\</code> y <code>n</code>).</span>
        </div>
        <div className="state-card">
          <span className="state-label">escapes literales</span>
          <span className="state-value">{evalState.hasBackslash ? "SÍ" : "NO"}</span>
          <span className="state-desc">No se convierten en salto real ni tab.</span>
        </div>
        <div className="state-card">
          <span className="state-label">interpolación</span>
          <span className="state-value">{evalState.hasExpr ? "SÍ" : "NO"}</span>
          <span className="state-desc"><code>${"{...}"}</code> sí evalúa expresiones.</span>
        </div>
        <div className="state-card">
          <span className="state-label">modo</span>
          <span className="state-value state-badge sr-raw">🟣 RAW STRING</span>
          <span className="state-desc">Método estático de <code>String</code>.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · recibir plantilla etiquetada", line: "// Recibe el objeto de cadenas (strings.raw) y las sustituciones (...values)" },
  { tag: "paso 2 · conservar secuencias crudas", line: "// Usa strings.raw[i] en vez de strings[i] para no interpretar \\n, \\t, etc." },
  { tag: "paso 3 · intercalar expresiones", line: "// Inserta cada valor interpolado values[i] entre fragmentos literales" },
  { tag: "paso 4 · concatenar y retornar", line: "return resultado; // nuevo string armado con todos los segmentos" },
];

function StringRawExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "s4"];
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
      id: "s1", type: "rawFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ETIQUETA DE PLANTILLA", title: "Leer strings.raw y valores", desc: "Recibe fragmentos crudos y expresiones", color: "#c084fc", state: stateOf("s1") },
    },
    {
      id: "s2", type: "rawFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · SIN ESCAPES", title: "Conservar barras y \\n", desc: "No convierte secuencias de escape", color: "#38bdf8", state: stateOf("s2") },
    },
    {
      id: "s3", type: "rawFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · INTERPOLACIÓN", title: "Insertar valores ${...}", desc: "Evalúa expresiones interpoladas", color: "#4ade80", state: stateOf("s3") },
    },
    {
      id: "s4", type: "rawFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO", title: "return rawString", desc: "Devuelve el string final concatenado", color: "#fbbf24", state: stateOf("s4") },
    },
  ];

  const edges = [
    ["s1", "s2", "fragmentos .raw"],
    ["s2", "s3", "texto literal"],
    ["s3", "s4", "unión completa"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.raw()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera String.raw()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · String.raw() devuelve el string sin interpretar escapes"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA COMPARATIVO: PLANTILLA NORMAL VS STRING.RAW
   ══════════════════════════════════════════════ */
function StringRawMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
          <Play size={14} /> {phase === "running" ? "Evaluando…" : 'Comparar `a\\nb` con String.raw'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📝 PLANTILLA NORMAL</span>
            <span className="mut-side-title">interpreta \n</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{"\"a\\nb\" (salto real)"}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">String.raw</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ STRING.RAW" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">mantiene \ y n</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '"a\\\\nb" (4 chars)' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Comparar `a\\nb` con String.raw para ver la diferencia.'}
        {phase === "running" && "⚙️ Evaluando secuencia literal..."}
        {phase === "done" && '✅ Con String.raw`a\\nb`, se conservan los caracteres \\ y n tal como fueron escritos (longitud 4).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const s = String.raw`hola\\nmundo`;\nconsole.log(s.includes("\\n"));',
    question: "⚠️ Caso trampa: en `String.raw`hola\\nmundo``, ¿contiene un salto de línea real (`\"\\n\"`)?",
    hint: "En String.raw, \\n se conserva como los dos caracteres '\\' y 'n', no como un salto de línea real.",
    options: [
      { text: "false", correct: true, feedback: "✅ En String.raw no se genera un salto de línea real; son los caracteres '\\' y 'n'." },
      { text: "true", correct: false, feedback: "❌ String.raw no interpreta \\n como salto de línea." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
      { text: "undefined", correct: false, feedback: "❌ includes() devuelve un booleano." },
    ],
    explanation: "`String.raw` preserva las secuencias de escape tal como aparecen en la plantilla sin interpretarlas.",
  },
  {
    code: 'const s = String.raw`a\\nb`;\nconsole.log(s.length);',
    question: "¿Cuál es la longitud (`s.length`) de `String.raw`a\\nb``?",
    hint: "Cuenta 'a', '\\', 'n' y 'b' → 4 caracteres.",
    options: [
      { text: "4", correct: true, feedback: "✅ Son 4 caracteres: 'a', '\\', 'n' y 'b'." },
      { text: "3", correct: false, feedback: "❌ Sería 3 si \\n fuera un solo carácter de salto de línea." },
      { text: "5", correct: false, feedback: "❌ Solo hay una barra invertida antes de 'n'." },
      { text: "2", correct: false, feedback: "❌ Tiene 4 caracteres en total." },
    ],
    explanation: "Cada carácter crudo de la secuencia cuenta por separado (`a`, `\\`, `n`, `b` = 4).",
  },
  {
    code: 'const user = "Ana";\nconsole.log(String.raw`Hola ${user}!`);',
    question: "⚠️ Caso trampa: ¿`String.raw` interpola expresiones `${user}`?",
    hint: "String.raw solo evita interpretar secuencias de escape; las expresiones ${...} sí se evalúan.",
    options: [
      { text: '"Hola Ana!"', correct: true, feedback: "✅ Las expresiones ${user} sí se interpolan → \"Hola Ana!\"." },
      { text: '"Hola ${user}!"', correct: false, feedback: "❌ ${user} sí se reemplaza por el valor de la variable user." },
      { text: "TypeError", correct: false, feedback: "❌ Es una plantilla etiquetada válida." },
      { text: '"Hola undefined!"', correct: false, feedback: "❌ user vale \"Ana\"." },
    ],
    explanation: "`String.raw` conserva secuencias de escape literales, pero sí evalúa e interpola `${...}`.",
  },
  {
    code: 'console.log(String.raw({ raw: ["x", "y"] }, "-"));',
    question: "¿Qué devuelve llamar a `String.raw({ raw: [\"x\", \"y\"] }, \"-\")` como función normal?",
    hint: "Toma el primer fragmento \"x\", intercala \"-\" y agrega el último fragmento \"y\".",
    options: [
      { text: '"x-y"', correct: true, feedback: "✅ Intercala \"-\" entre \"x\" y \"y\" → \"x-y\"." },
      { text: '"xy-"', correct: false, feedback: "❌ El separador se ubica entre los elementos de raw." },
      { text: "TypeError", correct: false, feedback: "❌ String.raw puede invocarse pasando un objeto con propiedad raw." },
      { text: '["x", "-", "y"]', correct: false, feedback: "❌ Devuelve un string, no un array." },
    ],
    explanation: "Al invocarse con `{ raw: [...] }`, `String.raw` intercala los argumentos siguientes entre los elementos de `raw`.",
  },
  {
    code: 'console.log(String.raw({ raw: ["A", "B", "C"] }, 1, 2));',
    question: "¿Qué devuelve `String.raw({ raw: [\"A\", \"B\", \"C\"] }, 1, 2)`?",
    hint: "Coloca 1 entre \"A\" y \"B\", y 2 entre \"B\" y \"C\".",
    options: [
      { text: '"A1B2C"', correct: true, feedback: "✅ \"A\" + 1 + \"B\" + 2 + \"C\" → \"A1B2C\"." },
      { text: '"ABC12"', correct: false, feedback: "❌ Cada sustitución va entre los fragmentos consecutivos de raw." },
      { text: '"A12BC"', correct: false, feedback: "❌ Hay dos sustituciones: 1 y 2." },
      { text: "TypeError", correct: false, feedback: "❌ Es una llamada válida." },
    ],
    explanation: "Cada valor adicional se inserta entre los segmentos consecutivos del arreglo `raw`.",
  },
  {
    code: 'console.log(String.raw({ raw: "ab" }));',
    question: "⚠️ Caso trampa: si `raw` es un string (`\"ab\"`), ¿qué devuelve `String.raw({ raw: \"ab\" })`?",
    hint: "Un string tiene índices 0 ('a') y 1 ('b') y longitud 2, por lo que se comporta como un array-like de 2 elementos.",
    options: [
      { text: '"ab"', correct: true, feedback: "✅ Al tener length 2 ('a' y 'b'), concatena \"a\" y \"b\" → \"ab\"." },
      { text: '""', correct: false, feedback: "❌ \"ab\" tiene longitud 2, no 0." },
      { text: "TypeError", correct: false, feedback: "❌ Es un objeto array-like válido." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve \"ab\"." },
    ],
    explanation: "Los strings son similares a arrays (array-like) con índices y `length`, por lo que `String.raw` lee sus caracteres.",
  },
  {
    code: 'console.log(String.raw({ raw: [] }));',
    question: "¿Qué devuelve `String.raw({ raw: [] })` cuando el arreglo `raw` está vacío?",
    hint: "Sin segmentos en raw, el resultado es una cadena vacía \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Con raw vacío devuelve \"\"." },
      { text: "undefined", correct: false, feedback: "❌ Retorna \"\", no undefined." },
      { text: "TypeError", correct: false, feedback: "❌ Un arreglo vacío es válido." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\"." },
    ],
    explanation: "Si `raw.length` es `0`, `String.raw` devuelve `\"\"`.",
  },
  {
    code: 'console.log(String.raw({ raw: ["inicio", "fin"] }));',
    question: "⚠️ Caso trampa: hay 2 segmentos en `raw` (`[\"inicio\", \"fin\"]`) pero no se pasa valor de sustitución. ¿Qué devuelve?",
    hint: "La sustitución faltante es undefined, que se convierte en el string \"undefined\".",
    options: [
      { text: '"inicioundefinedfin"', correct: true, feedback: "✅ El hueco entre \"inicio\" y \"fin\" recibe undefined → \"undefined\"." },
      { text: '"iniciofin"', correct: false, feedback: "❌ Al faltar el argumento, se interpola \"undefined\"." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; convierte undefined a \"undefined\"." },
      { text: '"inicio fin"', correct: false, feedback: "❌ No agrega un espacio; inserta \"undefined\"." },
    ],
    explanation: "Cuando faltan valores para intercalar entre segmentos, se usa `undefined` convertido a string.",
  },
  {
    code: 'console.log(String.raw`C:\\\\temp` === "C:\\\\temp");',
    question: "¿Qué devuelve `String.raw`C:\\\\\\\\temp` === \"C:\\\\\\\\temp\"`?",
    hint: "En String.raw`C:\\\\temp` hay 4 barras invertidas en el código fuente, que quedan como 4 barras en el string resultante.",
    options: [
      { text: "true", correct: true, feedback: "✅ Ambas expresiones producen el mismo string con cuatro barras invertidas." },
      { text: "false", correct: false, feedback: "❌ Producen exactamente el mismo string." },
      { text: "TypeError", correct: false, feedback: "❌ Es una comparación válida." },
      { text: "undefined", correct: false, feedback: "❌ === devuelve un booleano." },
    ],
    explanation: "La cadena resultante de `String.raw` es idéntica a la construida con las barras escapadas equivalentes.",
  },
  {
    code: 'console.log(typeof String.raw`abc`);',
    question: "¿Qué devuelve `typeof String.raw`abc``?",
    hint: "String.raw siempre retorna una cadena de texto primitiva.",
    options: [
      { text: '"string"', correct: true, feedback: "✅ String.raw siempre devuelve un valor de tipo \"string\"." },
      { text: '"object"', correct: false, feedback: "❌ Devuelve un string primitivo, no un objeto." },
      { text: '"function"', correct: false, feedback: "❌ String.raw es la función; su resultado es un string." },
      { text: '"undefined"', correct: false, feedback: "❌ Retorna un string." },
    ],
    explanation: "El resultado de `String.raw` es siempre un `string`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.raw(): secuencias crudas, longitud, interpolación y llamada con objeto raw." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que String.raw conserva escapes literales y sí interpola ${...}." };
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

function StringRawChallenge() {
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
  raw: {
    emoji: "🧬",
    title: "String.raw()",
    desc: "plantilla sin interpretar escapes",
    color: "#c084fc",
    code: 'console.log(String.raw`C:\\Users\\${"Josue"}\\n`); // "C:\\Users\\Josue\\n"',
    role: "Centro de esta página: método estático y etiqueta de plantilla que devuelve un string conservando secuencias de escape literales y evaluando ${...}.",
    extremo: "MÉTODO ESTÁTICO STRING",
    accion: "CONSERVA ESCAPES CRUDOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  templateLiterals: {
    emoji: "📝",
    title: "Template Literals",
    desc: "cadenas con `backticks` y ${expr}",
    color: "#4ade80",
    code: 'console.log(`Hola ${"Mundo"}\\n!`); // interpola y escapa \\n',
    role: "Base sintáctica: permiten interpolación y multilínea; sin String.raw, secuencias como \\n o \\t se interpretan como caracteres especiales.",
    extremo: "SINTAXIS DE CADENAS",
    accion: "INTERPOLA Y ESCAPA",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
  repeat: {
    emoji: "🔁",
    title: "repeat()",
    desc: "repite un string count veces",
    color: "#fbbf24",
    code: 'console.log("\\".repeat(2)); // "\\\\""',
    role: "Construcción repetitiva: duplica una cadena ya existente N veces, a diferencia de String.raw que lee fragmentos crudos de plantilla.",
    extremo: "REPETICIÓN DE STRING",
    accion: "DUPLICA COUNT VECES",
    retorno: "string",
    muta: "NO",
    costo: "O(n * count)",
  },
  padStart: {
    emoji: "⬅️",
    title: "padStart()",
    desc: "rellena al inicio hasta targetLength",
    color: "#38bdf8",
    code: 'console.log("7".padStart(3, "0")); // "007"',
    role: "Formateo de longitud: completa hasta un largo objetivo prefijando caracteres, mientras String.raw preserva la forma literal de la plantilla.",
    extremo: "FORMATO POR LONGITUD",
    accion: "PREFIJA CARACTERES",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
};

function StringRawConceptMap() {
  const [selected, setSelected] = useState("raw");

  const positions = {
    raw: { x: 330, y: 170 },
    templateLiterals: { x: 40, y: 20 },
    repeat: { x: 620, y: 20 },
    padStart: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "rawConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-tl", target: "templateLiterals", sh: "l", th: "b", label: "escapa vs deja crudo", color: "#4ade80", animated: true },
    { id: "e-rp", target: "repeat", sh: "r", th: "b", label: "plantilla cruda vs repetición", color: "#fbbf24" },
    { id: "e-ps", target: "padStart", sh: "b", th: "t", label: "literalidad vs relleno", color: "#38bdf8", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "raw",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "raw" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-raw") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-raw", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.raw() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringRawPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🧬</div>
        <div>
          <span className="push-hero-badge">📄 String (estático)</span>
          <h1 className="push-hero-title">String.raw()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.raw()</code> es un método estático de <code>String</code> diseñado como función etiqueta (<em>tag function</em>) para plantillas literales (<code>template literals</code>) que devuelve un <code>String</code> conservando las secuencias de escape (como <code>\n</code>, <code>\t</code> o <code>\\</code>) tal como fueron escritas, sin interpretarlas.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una etiqueta para plantillas que evita tener que duplicar barras invertidas (<code>\\</code>) cuando necesitás que aparezcan barras o secuencias literales en el texto resultante, manteniendo la interpolación de expresiones <code>${"{...}"}</code>.
        </p>
        <CodeBlock code={'const ruta = String.raw`C:\\Proyectos\\${"app"}\\nueva\\linea`;\nconsole.log(ruta); // "C:\\\\Proyectos\\\\app\\\\nueva\\\\linea"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Escribir rutas de archivos de Windows, expresiones regulares o ejemplos con barras invertidas sin escapar cada barra manualmente.</li>
          <li>Mostrar secuencias literales como <code>\n</code> o <code>\t</code> en documentación, pruebas o mensajes de texto.</li>
          <li>Combinar texto literal sin interpretar escapes junto con valores dinámicos interpolados.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al usarse como etiqueta en <code>String.raw`...`</code>, recibe el arreglo de fragmentos crudos (<code>strings.raw</code>) y los valores interpolados; une los fragmentos sin procesar secuencias de escape y coloca cada expresión evaluada en su posición correspondiente. También puede invocarse directamente pasando un objeto con una propiedad <code>raw</code> y las sustituciones.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>template</code>: objeto de plantilla bien formado (como el pasado automáticamente en una plantilla etiquetada) o un objeto con propiedad <code>raw</code>.</li>
              <li><code>...substitutions</code>: valores intercalados entre los fragmentos de la plantilla.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code></p>
            <p className="param-note">
              Devuelve una cadena con las secuencias literales sin interpretar y los valores interpolados insertados.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de plantilla + Simulador de estado</h3>
        <p className="muted">
          Probá plantillas con <code>\n</code>, <code>\t</code>, barras invertidas y <code>${"{expr}"}</code> para ver cómo se arma el resultado.
        </p>
        <StringRawSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringRawExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama comparativo: plantilla normal vs String.raw</h3>
        <StringRawMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Ruta con barras invertidas e interpolación</h4>
            <CodeBlock code={'const carpeta = "src";\nconsole.log(String.raw`C:\\dev\\${carpeta}\\index.js`); // "C:\\\\dev\\\\src\\\\index.js"'} />
          </div>
          <div className="example-item">
            <h4>2. Mostrar \n literal sin salto de línea</h4>
            <CodeBlock code={'console.log(String.raw`uno\\ndos`); // "uno\\\\ndos" (longitud 8)'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: creer que String.raw impide interpolar ${"{...}"}</h4>
            <CodeBlock code={'const lang = "JS";\nconsole.log(String.raw`Curso ${lang}\\n`); // "Curso JS\\\\n" (${lang} sí se interpoló)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que ${"{...}"} no se interpola</strong>
              <code>String.raw</code> conserva las secuencias de escape, pero las expresiones dentro de <code>${"{...}"}</code> sí se evalúan.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un salto de línea real con \n</strong>
              En <code>String.raw`a\nb`</code>, <code>\n</code> permanece como dos caracteres literales (<code>\</code> y <code>n</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir método estático con método de instancia</strong>
              <code>String.raw</code> se llama sobre <code>String</code> (no sobre un string ya creado como <code>"abc".raw</code>).
            </div>
          </div>
        </div>

        <StringRawChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Rutas y comandos con barras invertidas:</strong> escribir paths o patrones de texto sin saturar el código con dobles escapes.</li>
          <li><Briefcase size={14} /> <strong>Documentación, tutoriales o simuladores de código:</strong> mostrar secuencias de escape literales tal como las escribe el usuario.</li>
          <li><Briefcase size={14} /> <strong>Expresiones regulares o plantillas de texto:</strong> mantener barras literales legibles en cadenas con variables.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringRawConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>String.raw()</code> es como <strong>fotocopiar un borrador tal cual salió de la máquina de escribir</strong>: si decía <code>\n</code>, en la copia sigue diciendo <code>\n</code>, pero si había un espacio con el nombre de una variable, sí pone el valor correspondiente.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/raw" target="_blank" rel="noreferrer">
              String.raw()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Template_literals" target="_blank" rel="noreferrer">
              Plantillas literales (Template literals)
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
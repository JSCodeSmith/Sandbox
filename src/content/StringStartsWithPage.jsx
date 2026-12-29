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
import "./StringStartsWithPage.css";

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

const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function StartsWithFlowNode({ data }) {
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

function StartsWithConceptNode({ data }) {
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

const nodeTypes = { startsWithFlow: StartsWithFlowNode, startsWithConcept: StartsWithConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "JavaScript";

function computeStartsWith(source, searchStr, posRaw) {
  const len = source.length;
  const rawPos = posRaw === "" || posRaw === undefined ? 0 : Math.trunc(Number(posRaw) || 0);
  const startPos = Math.min(Math.max(rawPos, 0), len);
  const sub = String(searchStr);

  if (sub.length === 0) {
    return {
      startPos,
      result: true,
      matchedIndices: new Set(),
      mismatchIndex: -1,
      reason: `searchString es "" (longitud 0): siempre devuelve true (sin exceder la longitud del string).`,
    };
  }

  if (startPos + sub.length > len) {
    return {
      startPos,
      result: false,
      matchedIndices: new Set(),
      mismatchIndex: startPos < len ? startPos : -1,
      reason: `Desde el índice ${startPos} quedan ${len - startPos} caracteres, pero "${sub}" requiere ${sub.length}.`,
    };
  }

  const matched = new Set();
  for (let i = 0; i < sub.length; i++) {
    const idx = startPos + i;
    if (source[idx] === sub[i]) {
      matched.add(idx);
    } else {
      return {
        startPos,
        result: false,
        matchedIndices: matched,
        mismatchIndex: idx,
        reason: `Diferencia en índice ${idx}: esperado "${sub[i]}", encontrado "${source[idx]}" (sensible a mayúsculas/minúsculas).`,
      };
    }
  }

  return {
    startPos,
    result: true,
    matchedIndices: matched,
    mismatchIndex: -1,
    reason: `Coincidencia exacta de "${sub}" a partir del índice ${startPos}.`,
  };
}

function StartsWithSimulator() {
  const [searchInput, setSearchInput] = useState("Java");
  const [posInput, setPosInput] = useState("0");

  const evalState = computeStartsWith(SOURCE_STR, searchInput, posInput);

  const applyPreset = (s, p) => {
    setSearchInput(s);
    setPosInput(p);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button className={`fe-pill-btn ${searchInput === "Java" && posInput === "0" ? "active" : ""}`} onClick={() => applyPreset("Java", "0")}>
            startsWith("Java") → true
          </button>
          <button className={`fe-pill-btn ${searchInput === "Script" && posInput === "4" ? "active" : ""}`} onClick={() => applyPreset("Script", "4")}>
            startsWith("Script", 4) → true
          </button>
          <button className={`fe-pill-btn ${searchInput === "java" && posInput === "0" ? "active" : ""}`} onClick={() => applyPreset("java", "0")}>
            startsWith("java") → false (case)
          </button>
          <button className={`fe-pill-btn ${searchInput === "" && posInput === "0" ? "active" : ""}`} onClick={() => applyPreset("", "0")}>
            startsWith("") → true
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · posición de inicio efectiva: <code>{evalState.startPos}</code>
          </div>

          <div className="sw-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              const isMismatch = evalState.mismatchIndex === idx;
              const isStart = idx === evalState.startPos;
              return (
                <div
                  key={idx}
                  className={`sw-char-cell ${isMatched ? "matched" : ""} ${isMismatch ? "mismatch" : ""} ${isStart && !isMatched && !isMismatch ? "pos-marker" : ""}`}
                >
                  {isStart && <span className="fe-step-badge">pos={idx}</span>}
                  <span className="sw-char-idx">{idx}</span>
                  <span className="sw-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="sw-controls-bar">
            <label className="muted" htmlFor="sw-search"><code>searchString</code>:</label>
            <input
              id="sw-search"
              type="text"
              className="sw-text-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <label className="muted" htmlFor="sw-pos"><code>position</code> (opcional):</label>
            <input
              id="sw-pos"
              type="number"
              className="sw-num-input"
              value={posInput}
              onChange={(e) => setPosInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.result ? "has" : ""}`}>
          <div className="pop-return-label">📤 Valor booleano retornado por startsWith()</div>
          <div className="pop-return-value">{String(evalState.result)}</div>
          <div className="pop-return-type">
            Siempre retorna un <code>boolean</code> (<code>true</code> o <code>false</code>) y nunca modifica el string original.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("Java", "0")}>
            <RotateCcw size={14} /> Restablecer ("Java", 0)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span key={String(evalState.result)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {String(evalState.result)}
          </motion.span>
          <span className="state-desc">Booleano devuelto por la comprobación de prefijo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">position normalizada</span>
          <span className="state-value">{evalState.startPos}</span>
          <span className="state-desc">Valores negativos se tratan como <code>0</code>; mayores a length se acotan.</span>
        </div>
        <div className="state-card">
          <span className="state-label">largo buscado</span>
          <span className="state-value">{String(searchInput).length}</span>
          <span className="state-desc">Cantidad de caracteres a comparar desde <code>position</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">sensibilidad</span>
          <span className={`state-value state-badge ${evalState.result ? "sw-true" : "sw-false"}`}>
            {evalState.result ? "🟢 COINCIDE" : "🔴 NO COINCIDE"}
          </span>
          <span className="state-desc">Distingue mayúsculas y minúsculas.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar position", line: "const start = Math.min(Math.max(Number(position) || 0, 0), str.length);" },
  { tag: "paso 2 · validar longitud disponible", line: "const target = String(searchString);\nif (start + target.length > str.length) return false;" },
  { tag: "paso 3 · comparar carácter a carácter", line: "for (let i = 0; i < target.length; i++) {\n  if (str[start + i] !== target[i]) return false;\n}" },
  { tag: "paso 4 · retorno booleano", line: "return true; // todos los caracteres coincidieron (o target vacío)" },
];

function StartsWithExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sw1", "sw2", "sw3", "sw4"];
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
      id: "sw1", type: "startsWithFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · POSICIÓN INICIAL", title: "Normalizar position", desc: "Por defecto 0; negativos → 0", color: "#38bdf8", state: stateOf("sw1") },
    },
    {
      id: "sw2", type: "startsWithFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · CHEQUEO DE CAPACIDAD", title: "start + len <= str.length", desc: "Si no alcanza, retorna false", color: "#fbbf24", state: stateOf("sw2") },
    },
    {
      id: "sw3", type: "startsWithFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · COMPARACIÓN EXACTA", title: "str[start + i] === target[i]", desc: "Sensible a mayúsculas/minúsculas", color: "#4a9eff", state: stateOf("sw3") },
    },
    {
      id: "sw4", type: "startsWithFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO FINAL", title: "return true / false", desc: "Siempre devuelve un boolean", color: "#4ade80", state: stateOf("sw4") },
    },
  ];

  const edges = [
    ["sw1", "sw2", "start definido"],
    ["sw2", "sw3", "rango válido"],
    ["sw3", "sw4", "evaluación completa"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.startsWith()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa startsWith()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · startsWith() retorna true o false sin modificar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StartsWithMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "https://api.example.com";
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
          <Play size={14} /> {phase === "running" ? "Comprobando…" : 'Ejecutar url.startsWith("https://")'}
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
          <span className="mut-arrow-label">startsWith()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEANO RETORNADO" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado de la consulta</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "true" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar url.startsWith("https://") para ver la evaluación booleana.'}
        {phase === "running" && "⚙️ Verificando prefijo inicial…"}
        {phase === "done" && '✅ El string original sigue intacto y startsWith("https://") devolvió true.'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("Hola mundo".startsWith("Hola"));',
    question: "¿Qué devuelve `\"Hola mundo\".startsWith(\"Hola\")`?",
    hint: "La cadena empieza exactamente con los caracteres 'Hola'.",
    options: [
      { text: "true", correct: true, feedback: "✅ 'Hola mundo' comienza con 'Hola' → true." },
      { text: "false", correct: false, feedback: "❌ 'Hola' es el prefijo inicial exacto." },
      { text: "0", correct: false, feedback: "❌ startsWith() retorna un booleano, no un índice numérico." },
      { text: '"Hola"', correct: false, feedback: "❌ Retorna true o false, no la subcadena." },
    ],
    explanation: "`startsWith()` devuelve `true` si el string comienza con la subcadena buscada.",
  },
  {
    code: 'console.log("JavaScript".startsWith("java"));',
    question: "⚠️ Caso trampa: `\"java\"` está en minúscula y el string empieza con `\"Java\"`. ¿Qué devuelve?",
    hint: "startsWith() es sensible a mayúsculas y minúsculas (case-sensitive).",
    options: [
      { text: "false", correct: true, feedback: "✅ 'J' !== 'j': startsWith() distingue mayúsculas de minúsculas." },
      { text: "true", correct: false, feedback: "❌ No ignora mayúsculas/minúsculas automáticamente." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si necesitás comparar sin distinguir mayúsculas/minúsculas, podés normalizar ambos con `.toLowerCase()`.",
  },
  {
    code: 'console.log("Programación".startsWith("grama", 3));',
    question: "⚠️ Caso trampa: el segundo argumento `position = 3` indica desde qué índice empieza la búsqueda. ¿Qué devuelve?",
    hint: "En 'Programación': 0:'P', 1:'r', 2:'o', 3:'g', 4:'r', 5:'a', 6:'m', 7:'a'... Desde índice 3 empieza con 'grama'.",
    options: [
      { text: "true", correct: true, feedback: "✅ Desde el índice 3 ('g'), los siguientes 5 caracteres forman 'grama' → true." },
      { text: "false", correct: false, feedback: "❌ En el índice 3 comienza 'grama'." },
      { text: "3", correct: false, feedback: "❌ Retorna un booleano, no el índice." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "El segundo parámetro `position` define la posición inicial de búsqueda dentro del string (por defecto `0`).",
  },
  {
    code: 'console.log("abc".startsWith(""));',
    question: "⚠️ Caso trampa: ¿qué devuelve `\"abc\".startsWith(\"\")` con una cadena vacía como prefijo?",
    hint: "Cualquier string comienza con la cadena vacía de longitud 0.",
    options: [
      { text: "true", correct: true, feedback: "✅ Un searchString vacío siempre coincide en la posición inicial → true." },
      { text: "false", correct: false, feedback: "❌ Un string vacío como searchString devuelve true." },
      { text: "TypeError", correct: false, feedback: "❌ Es un argumento válido." },
      { text: "undefined", correct: false, feedback: "❌ Retorna true." },
    ],
    explanation: "Buscar `\"\"` con `startsWith(\"\")` siempre evalúa a `true` (dentro de los límites del string).",
  },
  {
    code: 'console.log("Hola".startsWith("Hola", -5));',
    question: "⚠️ Caso trampa: se pasa una `position` negativa (`-5`). ¿Cómo se interpreta?",
    hint: "A diferencia de slice(), en startsWith() una position negativa se trata como 0.",
    options: [
      { text: "true (position negativa se ajusta a 0)", correct: true, feedback: "✅ En startsWith(), position < 0 se normaliza a 0, y 'Hola' sí empieza con 'Hola'." },
      { text: "false (cuenta 5 posiciones desde el final)", correct: false, feedback: "❌ Ese comportamiento de contar desde el final es de slice(), no de startsWith()." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "En `startsWith()`, cualquier `position` negativa se clamp-ea a `0`.",
  },
  {
    code: 'console.log("Hola".startsWith("Hola", 99));',
    question: "¿Qué devuelve `\"Hola\".startsWith(\"Hola\", 99)` si `position` supera la longitud del string?",
    hint: "position se acota a str.length (4), donde ya no quedan caracteres suficientes.",
    options: [
      { text: "false", correct: true, feedback: "✅ Si position >= str.length y searchString no es vacío, retorna false." },
      { text: "true", correct: false, feedback: "❌ En el índice 4 ya no hay 'Hola'." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza error; devuelve false." },
      { text: "NaN", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Si `position` supera la longitud del string, el rango disponible está vacío y devuelve `false` (salvo que `searchString` sea `\"\"`).",
  },
  {
    code: 'const re = /^api/;\nconsole.log("/api/v1".startsWith(re));',
    question: "⚠️ Caso trampa: ¿qué ocurre si pasás una expresión regular (`RegExp`) a `startsWith()`?",
    hint: "startsWith() espera un string, no una RegExp.",
    options: [
      { text: "Lanza TypeError: First argument to String.prototype.startsWith must not be a regular expression", correct: true, feedback: "✅ Correcto: startsWith() rechaza explícitamente expresiones regulares con TypeError." },
      { text: "true", correct: false, feedback: "❌ No evalúa expresiones regulares." },
      { text: "false", correct: false, feedback: "❌ Lanza TypeError en lugar de devolver false." },
      { text: "La convierte a '/^api/' y devuelve false", correct: false, feedback: "❌ JavaScript prohíbe pasar una RegExp a startsWith() y lanza TypeError." },
    ],
    explanation: "`startsWith()` no acepta expresiones regulares; si le pasás una `RegExp`, lanza `TypeError`.",
  },
  {
    code: 'const s = "12345";\nconsole.log(s.startsWith(123));',
    question: "¿Qué sucede si `searchString` es el número `123` en `\"12345\".startsWith(123)`?",
    hint: "El argumento no-RegExp se convierte a string ('123'), y '12345' empieza con '123'.",
    options: [
      { text: "true (convierte 123 a '123')", correct: true, feedback: "✅ Convierte 123 a '123' y '12345' sí comienza con '123' → true." },
      { text: "false (tipos distintos)", correct: false, feedback: "❌ Convierte el argumento a string antes de comparar." },
      { text: "TypeError", correct: false, feedback: "❌ Solo lanza TypeError con RegExp, no con números." },
      { text: "undefined", correct: false, feedback: "❌ Retorna un booleano." },
    ],
    explanation: "Cuando `searchString` no es una `RegExp`, se convierte mediante `String(searchString)`.",
  },
  {
    code: 'const url = "https://cibertec.edu.pe";\nconsole.log(url.startsWith("https://"));',
    question: "¿Para qué se usa habitualmente este patrón en validación de URLs o rutas?",
    hint: "Verifica el protocolo o prefijo inicial de la cadena.",
    options: [
      { text: "Para comprobar de forma legible si la cadena comienza con el prefijo 'https://'", correct: true, feedback: "✅ Ideal para validar protocolos, prefijos de ruta o códigos iniciales." },
      { text: "Para reemplazar 'https://' por 'http://'", correct: false, feedback: "❌ startsWith() solo consulta; no reemplaza ni modifica el string." },
      { text: "Para extraer el dominio", correct: false, feedback: "❌ Solo devuelve true o false." },
      { text: "Para mutar la variable url", correct: false, feedback: "❌ Los strings son inmutables y startsWith() no altera url." },
    ],
    explanation: "`startsWith()` expresa con claridad la intención de verificar un prefijo inicial.",
  },
  {
    code: 'console.log("indexOf".indexOf("in") === 0, "indexOf".startsWith("in"));',
    question: "¿Por qué suele preferirse `str.startsWith(prefijo)` frente a `str.indexOf(prefijo) === 0`?",
    hint: "Pensá en legibilidad y claridad de intención en el código.",
    options: [
      { text: "Porque es más legible y expresa directamente la intención de comprobar un prefijo", correct: true, feedback: "✅ Ambos dan true acá, pero startsWith() es más claro y semántico." },
      { text: "Porque indexOf() lanza error cuando no encuentra coincidencia", correct: false, feedback: "❌ indexOf() devuelve -1 cuando no encuentra coincidencia." },
      { text: "Porque startsWith() muta el string y indexOf() no", correct: false, feedback: "❌ Ninguno muta el string." },
      { text: "Porque startsWith() soporta RegExp y indexOf() no", correct: false, feedback: "❌ Ninguno de los dos acepta RegExp." },
    ],
    explanation: "`startsWith()` comunica de inmediato que se busca un prefijo al inicio (o en `position`).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.startsWith(): prefijos, position, negativos, case-sensitivity y RegExp TypeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo actúa position y por qué distingue mayúsculas de minúsculas." };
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

function StartsWithChallenge() {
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
  startsWith: {
    emoji: "🚩",
    title: "startsWith()",
    desc: "comprueba prefijo desde position",
    color: "#38bdf8",
    code: 'console.log("SKU-901".startsWith("SKU-")); // true',
    role: "Centro de esta página: determina si una cadena comienza con los caracteres de searchString a partir de position (por defecto 0), devolviendo true o false.",
    extremo: "PREFIJO DE STRING",
    accion: "VERIFICA INICIO",
    retorno: "boolean",
    muta: "NO (strings inmutables)",
    costo: "O(m)",
  },
  endsWith: {
    emoji: "🏁",
    title: "endsWith()",
    desc: "comprueba sufijo hasta length",
    color: "#4ade80",
    code: 'console.log("reporte.csv".endsWith(".csv")); // true',
    role: "Contraparte final: comprueba si el string termina con los caracteres indicados hasta la longitud dada.",
    extremo: "SUFIJO DE STRING",
    accion: "VERIFICA FINAL",
    retorno: "boolean",
    muta: "NO",
    costo: "O(m)",
  },
  includes: {
    emoji: "🔍",
    title: "includes()",
    desc: "busca subcadena en cualquier lugar",
    color: "#fbbf24",
    code: 'console.log("factura-2026".includes("2026")); // true',
    role: "Búsqueda general: indica si una subcadena aparece en cualquier posición a partir de position.",
    extremo: "SUBCADENA EN STRING",
    accion: "BUSCA COINCIDENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n * m)",
  },
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "devuelve el índice o -1",
    color: "#c084fc",
    code: 'console.log("ab-cd".indexOf("-")); // 2',
    role: "Posición numérica: retorna el primer índice donde aparece la subcadena, o -1 si no existe.",
    extremo: "ÍNDICE EN STRING",
    accion: "LOCALIZA POSICIÓN",
    retorno: "number (>= 0 o -1)",
    muta: "NO",
    costo: "O(n * m)",
  },
};

function StartsWithConceptMap() {
  const [selected, setSelected] = useState("startsWith");

  const positions = {
    startsWith: { x: 330, y: 170 },
    endsWith: { x: 40, y: 20 },
    includes: { x: 620, y: 20 },
    indexOf: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "startsWithConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ew", target: "endsWith", sh: "l", th: "b", label: "inicio vs final", color: "#4ade80", animated: true },
    { id: "e-inc", target: "includes", sh: "r", th: "b", label: "prefijo vs cualquier posición", color: "#fbbf24" },
    { id: "e-idx", target: "indexOf", sh: "b", th: "t", label: "boolean vs índice numérico", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "startsWith",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "startsWith" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-startswith") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-startswith", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.startsWith() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringStartsWithPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🚩</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.startsWith()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.startsWith()</code> es un método de cadenas de texto que determina si un <code>String</code> comienza con los caracteres de una cadena especificada (<code>searchString</code>), a partir de un índice opcional (<code>position</code>), devolviendo <code>true</code> o <code>false</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una comprobación booleana de prefijo: verifica si los caracteres en la posición indicada coinciden exactamente con <code>searchString</code>, distinguiendo entre mayúsculas y minúsculas.
        </p>
        <CodeBlock code={'const codigo = "PROD-2026-01";\nconsole.log(codigo.startsWith("PROD-")); // true\nconsole.log(codigo.startsWith("prod-")); // false'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Validar protocolos o prefijos en URLs, rutas, identificadores o comandos (por ejemplo, <code>"https://"</code> o <code>"/api/"</code>).</li>
          <li>Filtrar cadenas por su comienzo sin recurrir a expresiones regulares ni comparaciones de índices manuales.</li>
          <li>Comprobar si una subcadena aparece justo en una posición específica usando <code>position</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>startsWith()</code> toma <code>position</code> (por defecto <code>0</code>; si es negativo se ajusta a <code>0</code> y si supera <code>str.length</code> se acota a <code>str.length</code>). Si <code>searchString</code> es una expresión regular, lanza <code>TypeError</code>; en caso contrario se convierte a string y se compara carácter a carácter desde <code>position</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>searchString</code>: cadena a buscar al inicio (no puede ser una <code>RegExp</code>).</li>
              <li><code>position</code> <em>(opcional)</em>: posición inicial dentro del string desde donde se comprueba. Por defecto <code>0</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Boolean</code> (<code>true</code> o <code>false</code>)</p>
            <p className="param-note">
              Devuelve <code>true</code> si los caracteres coinciden desde <code>position</code>; de lo contrario, <code>false</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Modificá <code>searchString</code> o <code>position</code> o probá los presets para ver qué índices se comparan y qué booleano retorna.
        </p>
        <StartsWithSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StartsWithExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StartsWithMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar prefijo de ruta o protocolo</h4>
            <CodeBlock code={'const endpoint = "/api/v1/orders";\nconsole.log(endpoint.startsWith("/api/v1")); // true'} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar a partir de un índice position</h4>
            <CodeBlock code={'const texto = "orden_compra_001";\nconsole.log(texto.startsWith("compra", 6)); // true'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar una RegExp o ignorar case-sensitivity</h4>
            <CodeBlock code={'// "Hola".startsWith(/Ho/); → TypeError\nconsole.log("Hola".toLowerCase().startsWith("ho")); // true'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar una expresión regular (RegExp) como searchString</strong>
              <code>startsWith()</code> no acepta expresiones regulares y lanza <code>TypeError</code> si recibe una.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que distingue mayúsculas y minúsculas</strong>
              <code>"Admin".startsWith("admin")</code> devuelve <code>false</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que position negativa cuenta desde el final</strong>
              En <code>startsWith()</code>, un valor negativo de <code>position</code> se trata como <code>0</code>.
            </div>
          </div>
        </div>

        <StartsWithChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Enrutamiento y guards de URLs:</strong> comprobar si una ruta o enlace comienza con un prefijo autorizado o seguro.</li>
          <li><Briefcase size={14} /> <strong>Clasificación de códigos o SKUs:</strong> identificar categorías o prefijos de serie en catálogos o comprobantes.</li>
          <li><Briefcase size={14} /> <strong>Filtrado de texto:</strong> buscar sugerencias o coincidencias iniciales de forma directa y legible.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StartsWithConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>startsWith()</code> es como <strong>mirar solo las primeras letras de una palabra en un índice alfabético</strong>: si arrancan igual que lo que buscás, te dice <code>true</code> al instante.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/startsWith" target="_blank" rel="noreferrer">
              String.prototype.startsWith()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>String.prototype.startsWith ( searchString [ , position ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
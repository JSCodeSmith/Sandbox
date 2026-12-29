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
import "./StringIndexOfPage.css";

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
function IndexOfFlowNode({ data }) {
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

function IndexOfConceptNode({ data }) {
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

const nodeTypes = { indexOfFlow: IndexOfFlowNode, indexOfConcept: IndexOfConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "MineMarket_POS_v1";

function computeIndexOf(source, searchStr, posRaw) {
  const len = source.length;
  const rawPos = posRaw === "" || posRaw === undefined ? 0 : Math.trunc(Number(posRaw) || 0);
  const startPos = Math.min(Math.max(rawPos, 0), len);
  const sub = String(searchStr);

  const foundIndex = source.indexOf(sub, startPos);
  if (foundIndex !== -1) {
    const matched = new Set();
    for (let i = 0; i < sub.length; i++) {
      matched.add(foundIndex + i);
    }
    return {
      startPos,
      result: foundIndex,
      matchedIndices: matched,
      reason:
        sub.length === 0
          ? `searchString es "" (longitud 0): devuelve la posición inicial normalizada ${foundIndex} (nunca supera str.length = ${len}).`
          : `Primera ocurrencia de "${sub}" desde position = ${startPos} encontrada en el índice ${foundIndex}.`,
    };
  }

  return {
    startPos,
    result: -1,
    matchedIndices: new Set(),
    reason: `"${sub}" no se encontró a partir del índice ${startPos} → retorna -1 (sensible a mayúsculas/minúsculas).`,
  };
}

function IndexOfSimulator() {
  const [searchInput, setSearchInput] = useState("POS");
  const [posInput, setPosInput] = useState("0");

  const evalState = computeIndexOf(SOURCE_STR, searchInput, posInput);

  const applyPreset = (s, p) => {
    setSearchInput(s);
    setPosInput(p);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${searchInput === "POS" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("POS", "0")}
          >
            indexOf("POS") → 11
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "POS" && posInput === "12" ? "active" : ""}`}
            onClick={() => applyPreset("POS", "12")}
          >
            indexOf("POS", 12) → -1
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "pos" && posInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("pos", "0")}
          >
            indexOf("pos") → -1 (case)
          </button>
          <button
            className={`fe-pill-btn ${searchInput === "" && posInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("", "4")}
          >
            indexOf("", 4) → 4
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · <code>position</code> efectiva: <code>{evalState.startPos}</code>
          </div>

          <div className="io-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              const isBeforePos = idx < evalState.startPos;
              const isPosMarker = idx === evalState.startPos && !isMatched;
              return (
                <div
                  key={idx}
                  className={`io-char-cell ${isMatched ? "matched" : ""} ${isBeforePos ? "before-pos" : ""} ${isPosMarker ? "pos-marker" : ""}`}
                >
                  {idx === evalState.startPos && <span className="fe-step-badge">pos={idx}</span>}
                  <span className="io-char-idx">{idx}</span>
                  <span className="io-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="io-controls-bar">
            <label className="muted" htmlFor="io-search"><code>searchValue</code>:</label>
            <input
              id="io-search"
              type="text"
              className="io-text-input"
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
            />
            <label className="muted" htmlFor="io-pos"><code>position</code> (opcional):</label>
            <input
              id="io-pos"
              type="number"
              className="io-num-input"
              value={posInput}
              onChange={(e) => setPosInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>
            <div className={`pop-return ${evalState.result >= 0 ? "has" : ""}`}>
            <div className="pop-return-label">📥 Índice retornado por indexOf()</div>
            <div className="pop-return-value">{evalState.result}</div>
            <div className="pop-return-type">
                Retorna el índice de la primera coincidencia (<code>&gt;= 0</code>) o <code>-1</code> si no existe; nunca muta el string.
            </div>
            </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("POS", "0")}>
            <RotateCcw size={14} /> Restablecer ("POS", 0)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice retornado</span>
          <motion.span key={String(evalState.result)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.result}
          </motion.span>
          <span className="state-desc">Primera posición encontrada o <code>-1</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">position normalizada</span>
          <span className="state-value">{evalState.startPos}</span>
          <span className="state-desc">Por defecto <code>0</code>; negativos se tratan como <code>0</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">largo buscado</span>
          <span className="state-value">{String(searchInput).length}</span>
          <span className="state-desc">Cantidad de caracteres que debe coincidir en secuencia.</span>
        </div>
        <div className="state-card">
          <span className="state-label">coincidencia</span>
          <span className={`state-value state-badge ${evalState.result >= 0 ? "io-found" : "io-not-found"}`}>
            {evalState.result >= 0 ? `🟣 ÍNDICE ${evalState.result}` : "🔴 NO ENCONTRADO (-1)"}
          </span>
          <span className="state-desc">Sensible a mayúsculas y minúsculas.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir searchValue a string", line: "const sub = String(searchValue); // no lanza error con RegExp (la convierte a texto)" },
  { tag: "paso 2 · normalizar position", line: "const start = Math.min(Math.max(Math.trunc(Number(position) || 0), 0), str.length);" },
  { tag: "paso 3 · escanear hacia adelante", line: "// Busca la primera coincidencia de sub con índice >= start" },
  { tag: "paso 4 · retornar índice o -1", line: "return foundIndex; // entero >= 0 si existe, o -1 si no aparece" },
];

function IndexOfExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["io1", "io2", "io3", "io4"];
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
      id: "io1", type: "indexOfFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CONVERSIÓN", title: "String(searchValue)", desc: "Convierte el valor buscado a string", color: "#c084fc", state: stateOf("io1") },
    },
    {
      id: "io2", type: "indexOfFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · OFFSET INICIAL", title: "Normalizar position", desc: "Por defecto 0; negativos → 0", color: "#38bdf8", state: stateOf("io2") },
    },
    {
      id: "io3", type: "indexOfFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · BÚSQUEDA ASCENDENTE", title: "Primer match >= start", desc: "Sensible a mayúsculas/minúsculas", color: "#fbbf24", state: stateOf("io3") },
    },
    {
      id: "io4", type: "indexOfFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO NUMÉRICO", title: "return index | -1", desc: "Nunca modifica el string", color: "#4ade80", state: stateOf("io4") },
    },
  ];

  const edges = [
    ["io1", "io2", "subcadena lista"],
    ["io2", "io3", "start definido"],
    ["io3", "io4", "índice o -1"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.indexOf()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa indexOf()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · indexOf() retorna el primer índice o -1 sin mutar el string"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function IndexOfMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "hola mundo hola";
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
          <Play size={14} /> {phase === "running" ? "Buscando…" : 'Ejecutar str.indexOf("hola")'}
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
          <span className="mut-arrow-label">indexOf()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📍 PRIMER ÍNDICE" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">índice retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "0" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar str.indexOf("hola") para ver el primer índice devuelto.'}
        {phase === "running" && "⚙️ Buscando primera ocurrencia…"}
        {phase === "done" && '✅ El string original sigue intacto y indexOf("hola") devolvió 0 (la primera aparición).'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("JavaScript".indexOf("Script"));',
    question: "¿Qué devuelve `\"JavaScript\".indexOf(\"Script\")`?",
    hint: "Contá los índices desde 0: J(0) a(1) v(2) a(3) S(4) c(5) r(6) i(7) p(8) t(9).",
    options: [
      { text: "4", correct: true, feedback: "✅ 'Script' comienza exactamente en el índice 4." },
      { text: "true", correct: false, feedback: "❌ indexOf() devuelve un índice numérico, no un booleano." },
      { text: "-1", correct: false, feedback: "❌ 'Script' sí está presente en la cadena." },
      { text: "6", correct: false, feedback: "❌ La 'S' de 'Script' está en el índice 4." },
    ],
    explanation: "`indexOf()` retorna el índice inicial (`>= 0`) de la primera coincidencia encontrada.",
  },
  {
    code: 'console.log("JavaScript".indexOf("Python"));',
    question: "¿Qué devuelve `\"JavaScript\".indexOf(\"Python\")` cuando la subcadena no existe?",
    hint: "Cuando no se encuentra la subcadena, indexOf() devuelve -1.",
    options: [
      { text: "-1", correct: true, feedback: "✅ 'Python' no aparece en 'JavaScript' → -1." },
      { text: "false", correct: false, feedback: "❌ indexOf() devuelve -1, no false." },
      { text: "undefined", correct: false, feedback: "❌ Retorna el número -1." },
      { text: "0", correct: false, feedback: "❌ 0 es un índice válido (el primer carácter)." },
    ],
    explanation: "Si no hay coincidencia, `indexOf()` siempre devuelve `-1`.",
  },
  {
    code: 'console.log("banana".indexOf("na"));',
    question: "⚠️ Caso trampa: `\"na\"` aparece dos veces en `\"banana\"` (en índices 2 y 4). ¿Cuál devuelve `indexOf()`?",
    hint: "indexOf() siempre devuelve el índice de la PRIMERA aparición.",
    options: [
      { text: "2", correct: true, feedback: "✅ indexOf() devuelve la primera ocurrencia ('na' en índices 2..3) → 2." },
      { text: "4", correct: false, feedback: "❌ 4 es la segunda aparición; indexOf() devuelve la primera (2)." },
      { text: "[2, 4]", correct: false, feedback: "❌ indexOf() devuelve un único número, no un arreglo." },
      { text: "-1", correct: false, feedback: "❌ 'na' sí está en 'banana'." },
    ],
    explanation: "`indexOf()` busca de izquierda a derecha y retorna solo el índice de la primera coincidencia.",
  },
  {
    code: 'console.log("banana".indexOf("na", 3));',
    question: "⚠️ Caso trampa: con `position = 3`, la búsqueda empieza desde el índice 3. ¿Qué devuelve?",
    hint: "En los índices 0..2 está la primera 'na'; desde el índice 3 la siguiente 'na' empieza en 4.",
    options: [
      { text: "4", correct: true, feedback: "✅ A partir del índice 3, la primera coincidencia de 'na' está en el índice 4." },
      { text: "2", correct: false, feedback: "❌ El índice 2 está antes de position = 3." },
      { text: "-1", correct: false, feedback: "❌ En el índice 4 hay otra ocurrencia de 'na'." },
      { text: "3", correct: false, feedback: "❌ En el índice 3 está la segunda 'a' de 'banana'." },
    ],
    explanation: "El segundo parámetro `position` indica el índice mínimo desde el cual comienza la búsqueda.",
  },
  {
    code: 'console.log("Hola".indexOf("hola"));',
    question: "⚠️ Caso trampa: `\"Hola\"` vs `\"hola\"`. ¿Qué devuelve?",
    hint: "indexOf() distingue mayúsculas de minúsculas (case-sensitive).",
    options: [
      { text: "-1", correct: true, feedback: "✅ 'H' !== 'h': indexOf() es sensible a mayúsculas/minúsculas y devuelve -1." },
      { text: "0", correct: false, feedback: "❌ No coincide por la diferencia entre 'H' y 'h'." },
      { text: "false", correct: false, feedback: "❌ Retorna -1, no false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "La comparación en `indexOf()` es sensible a mayúsculas y minúsculas.",
  },
  {
    code: 'console.log("Hola".indexOf("Ho", -5));',
    question: "⚠️ Caso trampa: se pasa `position = -5` (negativo). ¿Cómo actúa?",
    hint: "En indexOf(), un valor negativo de position se trata como 0.",
    options: [
      { text: "0 (position negativa se normaliza a 0)", correct: true, feedback: "✅ position negativa se ajusta a 0 y 'Ho' se encuentra en el índice 0." },
      { text: "-1", correct: false, feedback: "❌ No falla por position negativa; la trata como 0." },
      { text: "-5", correct: false, feedback: "❌ No devuelve un índice negativo como posición encontrada." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "Si `position` es negativo, se normaliza a `0`.",
  },
  {
    code: 'console.log("abc".indexOf("", 10));',
    question: "⚠️ Caso trampa: se busca `\"\"` (cadena vacía) con `position = 10` (mayor que `str.length = 3`). ¿Qué devuelve?",
    hint: "position se acota a str.length (3), y para searchValue vacío devuelve el position acotado.",
    options: [
      { text: "3 (se acota a str.length)", correct: true, feedback: "✅ position se limita a str.length (3) y indexOf('', 10) devuelve 3." },
      { text: "0", correct: false, feedback: "❌ Al haber position = 10 (acotada a 3), devuelve 3." },
      { text: "10", correct: false, feedback: "❌ Nunca devuelve un índice mayor que str.length." },
      { text: "-1", correct: false, feedback: "❌ Para searchValue vacío, si position >= str.length retorna str.length." },
    ],
    explanation: "Si `position >= str.length` y `searchValue` es `\"\"`, `indexOf()` devuelve `str.length`.",
  },
  {
    code: 'const txt = "A-B-C";\nif (txt.indexOf("A")) {\n  console.log("encontrado");\n}',
    question: "⚠️ Caso trampa: `\"A\"` está en el índice `0`. ¿Qué pasa con `if (txt.indexOf(\"A\"))`?",
    hint: "0 es un valor falsy en JavaScript.",
    options: [
      { text: "No entra al if porque indexOf('A') devuelve 0 (falsy); conviene usar !== -1", correct: true, feedback: "✅ Gran trampa: el índice 0 es válido, pero 0 evalúa como falsy en un if directo." },
      { text: "Imprime 'encontrado' porque 0 es truthy", correct: false, feedback: "❌ 0 es falsy en JavaScript." },
      { text: "Devuelve -1", correct: false, feedback: "❌ 'A' está en el índice 0." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "Siempre comprobá `indexOf(...) !== -1` (o usá `includes(...)` si solo necesitás un booleano).",
  },
  {
    code: 'const re = /\\d+/;\nconsole.log("ID-42".indexOf(re));',
    question: "¿Qué ocurre al pasar una `RegExp` a `String.prototype.indexOf()`?",
    hint: "A diferencia de includes()/startsWith()/endsWith(), indexOf() convierte su primer argumento a string.",
    options: [
      { text: "-1 (convierte la RegExp a '/\\d+/' y no la encuentra)", correct: true, feedback: "✅ indexOf() convierte la RegExp a su representación string '/\\d+/' y devuelve -1." },
      { text: "Lanza TypeError", correct: false, feedback: "❌ Ese TypeError ocurre en includes(), startsWith() y endsWith(), no en indexOf()." },
      { text: "3", correct: false, feedback: "❌ No evalúa la expresión regular." },
      { text: "true", correct: false, feedback: "❌ indexOf() devuelve un número." },
    ],
    explanation: "`indexOf()` convierte `searchValue` con `String(searchValue)` y no lanza `TypeError` con `RegExp`.",
  },
  {
    code: 'const s = "100-200-300";\nconsole.log(s.indexOf(200));',
    question: "¿Qué devuelve `\"100-200-300\".indexOf(200)` al pasar un número?",
    hint: "200 se convierte a '200', que empieza en el índice 4.",
    options: [
      { text: "4", correct: true, feedback: "✅ Convierte 200 a '200' y comienza en el índice 4 (1(0) 0(1) -(2) -(3) no; 1(0) 0(1) 0(2) -(3) 2(4))." },
      { text: "-1", correct: false, feedback: "❌ '200' sí aparece a partir del índice 4." },
      { text: "true", correct: false, feedback: "❌ indexOf() devuelve el índice numérico 4." },
      { text: "TypeError", correct: false, feedback: "❌ Convierte el número a string." },
    ],
    explanation: "`indexOf()` convierte `searchValue` a string y devuelve el índice de su primera aparición.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.indexOf(): índices, -1, primera ocurrencia, position, falsy 0 y RegExp." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo devuelve el primer índice o -1 y por qué 0 es falsy." };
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

function IndexOfChallenge() {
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
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "retorna primer índice o -1",
    color: "#c084fc",
    code: 'console.log("api/v1/users".indexOf("v1")); // 4',
    role: "Centro de esta página: devuelve el índice de la primera aparición de searchValue a partir de position (por defecto 0), o -1 si no se encuentra.",
    extremo: "ÍNDICE EN STRING",
    accion: "LOCALIZA POSICIÓN",
    retorno: "number (>= 0 o -1)",
    muta: "NO (strings inmutables)",
    costo: "O(n * m)",
  },
  lastIndexOf: {
    emoji: "⏪",
    title: "lastIndexOf()",
    desc: "busca hacia atrás desde position",
    color: "#38bdf8",
    code: 'console.log("a-b-a".lastIndexOf("a")); // 4',
    role: "Búsqueda inversa: retorna el índice de la última ocurrencia buscando hacia atrás desde position (por defecto +Infinity).",
    extremo: "ÚLTIMO ÍNDICE EN STRING",
    accion: "BUSCA HACIA ATRÁS",
    retorno: "number (>= 0 o -1)",
    muta: "NO",
    costo: "O(n * m)",
  },
  includes: {
    emoji: "🔍",
    title: "includes()",
    desc: "verifica existencia como boolean",
    color: "#fbbf24",
    code: 'console.log("api/v1/users".includes("v1")); // true',
    role: "Consulta booleana: indica si la subcadena existe desde position devolviendo true o false.",
    extremo: "SUBCADENA EN STRING",
    accion: "VERIFICA PRESENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n * m)",
  },
  slice: {
    emoji: "✂️",
    title: "slice()",
    desc: "extrae subcadena usando índices",
    color: "#4ade80",
    code: 'const s = "SKU:409";\nconsole.log(s.slice(s.indexOf(":") + 1)); // "409"',
    role: "Recorte de texto: suele combinarse con indexOf() para extraer porciones a partir de un separador.",
    extremo: "EXTRACCIÓN DE STRING",
    accion: "RECORTA RANGO",
    retorno: "string",
    muta: "NO",
    costo: "O(k)",
  },
};

function IndexOfConceptMap() {
  const [selected, setSelected] = useState("indexOf");

  const positions = {
    indexOf: { x: 330, y: 170 },
    lastIndexOf: { x: 40, y: 20 },
    includes: { x: 620, y: 20 },
    slice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "indexOfConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-lio", target: "lastIndexOf", sh: "l", th: "b", label: "primera vs última aparición", color: "#38bdf8", animated: true },
    { id: "e-inc", target: "includes", sh: "r", th: "b", label: "índice (-1) vs boolean", color: "#fbbf24" },
    { id: "e-slc", target: "slice", sh: "b", th: "t", label: "ubica corte para slice()", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "indexOf",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "indexOf" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-indexof") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-indexof", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.indexOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringIndexOfPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📍</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.indexOf()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.indexOf()</code> es un método de cadenas de texto que busca una subcadena (<code>searchValue</code>) dentro de un <code>String</code> a partir de un índice opcional (<code>position</code>) y devuelve el <strong>índice de la primera aparición</strong> (<code>&gt;= 0</code>), o <code>-1</code> si no se encuentra.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un localizador de posición hacia adelante: recorre desde <code>position</code> (por defecto <code>0</code>) y entrega la ubicación exacta donde comienza la primera coincidencia, distinguiendo entre mayúsculas y minúsculas.
        </p>
        <CodeBlock code={'const ruta = "/cibertec/independencia/sistemas";\nconsole.log(ruta.indexOf("independencia")); // 10\nconsole.log(ruta.indexOf("surco")); // -1'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener la posición exacta donde aparece un separador, etiqueta o palabra clave dentro de un texto.</li>
          <li>Calcular límites para extraer porciones con <code>slice()</code> o <code>substring()</code>.</li>
          <li>Encontrar ocurrencias posteriores a un punto dado usando el parámetro <code>position</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>indexOf()</code> convierte <code>searchValue</code> a string y normaliza <code>position</code> (por defecto <code>0</code>; si es negativo se ajusta a <code>0</code> y si supera <code>str.length</code> se acota a <code>str.length</code>). Luego busca la primera coincidencia en orden ascendente desde <code>position</code>: si la halla, retorna su índice inicial; si no, retorna <code>-1</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>searchValue</code>: subcadena a buscar (se convierte a string).</li>
              <li><code>position</code> <em>(opcional)</em>: índice desde donde comienza la búsqueda. Por defecto <code>0</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code> (índice <code>&gt;= 0</code> o <code>-1</code>)</p>
            <p className="param-note">
              Devuelve la primera posición encontrada o <code>-1</code> si no existe. Nunca muta el string.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Modificá <code>searchValue</code> o <code>position</code> o probá los presets para ver qué índice devuelve y dónde coincide.
        </p>
        <IndexOfSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <IndexOfExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <IndexOfMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Extraer texto después de un separador con indexOf() + slice()</h4>
            <CodeBlock code={'const registro = "ORDER_ID:84920";\nconst sep = registro.indexOf(":");\nconst id = sep !== -1 ? registro.slice(sep + 1) : "";\nconsole.log(id); // "84920"'} />
          </div>
          <div className="example-item">
            <h4>2. Buscar la siguiente aparición usando position</h4>
            <CodeBlock code={'const frase = "uno, dos, uno, tres";\nconst primera = frase.indexOf("uno");\nconst segunda = frase.indexOf("uno", primera + 1);\nconsole.log(primera, segunda); // 0 10'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: usar indexOf(x) directamente en un if sin !== -1</h4>
            <CodeBlock code={'const s = "abc";\n// Si "a" está en el índice 0, s.indexOf("a") es 0 (falsy)\nconsole.log(s.indexOf("a") !== -1); // true'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar el índice 0 como falsy en condicionales</strong>
              Cuando la coincidencia empieza en el índice <code>0</code>, <code>indexOf()</code> devuelve <code>0</code> (que es falsy). Usá <code>!== -1</code> o <code>includes()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que distingue mayúsculas y minúsculas</strong>
              <code>"SQL Server".indexOf("sql")</code> devuelve <code>-1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar todas las ocurrencias en lugar de la primera</strong>
              <code>indexOf()</code> devuelve solo el índice de la primera coincidencia a partir de <code>position</code>.
            </div>
          </div>
        </div>

        <IndexOfChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Parsing de cadenas delimitadas:</strong> ubicar caracteres clave (<code>:</code>, <code>=</code>, <code>/</code>, <code>?</code>) para recortar claves o valores.</li>
          <li><Briefcase size={14} /> <strong>Búsqueda de ocurrencias sucesivas:</strong> avanzar el cursor de búsqueda pasando <code>prevIndex + 1</code> como <code>position</code>.</li>
          <li><Briefcase size={14} /> <strong>Validación de posición de subcadenas:</strong> comprobar si un token aparece o en qué índice comienza.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <IndexOfConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>indexOf()</code> es como <strong>buscar en qué número de página o casillero aparece por primera vez una palabra</strong>: si está, te da su número exacto; si no aparece, te devuelve <code>-1</code>.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/indexOf" target="_blank" rel="noreferrer">
              String.prototype.indexOf()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>String.prototype.indexOf ( searchValue [ , position ] )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
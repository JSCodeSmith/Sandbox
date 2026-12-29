import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, StepForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";
import "./ArrayEntriesPage.css";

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
function EntriesFlowNode({ data }) {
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

function EntriesConceptNode({ data }) {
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

const nodeTypes = { entriesFlow: EntriesFlowNode, entriesConcept: EntriesConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const EN_PRESETS = {
  fruits: {
    label: 'Frutas ["manzana", "pera", "uva"]',
    cells: [
      { v: "manzana", isHole: false },
      { v: "pera", isHole: false },
      { v: "uva", isHole: false },
    ],
  },
  nums: {
    label: "Números [10, 20, 30, 40]",
    cells: [
      { v: 10, isHole: false },
      { v: 20, isHole: false },
      { v: 30, isHole: false },
      { v: 40, isHole: false },
    ],
  },
  sparse: {
    label: "Disperso ['a', <hueco>, 'c'] (entries visita huecos como undefined)",
    cells: [
      { v: "a", isHole: false },
      { v: undefined, isHole: true },
      { v: "c", isHole: false },
    ],
  },
};

function EntriesSimulator() {
  const [presetKey, setPresetKey] = useState("fruits");
  const [stepCount, setStepCount] = useState(1); // arranque inmediato en 1er .next()
  const [autoPlay, setAutoPlay] = useState(false);

  const preset = EN_PRESETS[presetKey];
  const total = preset.cells.length;
  const clamped = Math.max(0, Math.min(stepCount, total));
  const isDone = clamped >= total;

  useEffect(() => {
    if (!autoPlay) return;
    if (stepCount >= total) {
      setAutoPlay(false);
      return;
    }
    const t = setTimeout(() => setStepCount((s) => s + 1), 800);
    return () => clearTimeout(t);
  }, [autoPlay, stepCount, total]);

  const selectPreset = (key) => {
    setAutoPlay(false);
    setPresetKey(key);
    setStepCount(1);
  };

  const nextIter = () => {
    setAutoPlay(false);
    setStepCount((s) => (s < total ? s + 1 : 0));
  };

  const reset = () => {
    setAutoPlay(false);
    setStepCount(0);
  };

  const currentIdx = clamped > 0 ? clamped - 1 : null;
  const currentCell = currentIdx !== null ? preset.cells[currentIdx] : null;
  const currentPairLabel =
    currentIdx !== null ? `[${currentIdx}, ${fmt(currentCell.v)}]` : "ninguno aún";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {Object.entries(EN_PRESETS).map(([key, p]) => (
            <button
              key={key}
              className={`fe-pill-btn ${presetKey === key ? "active" : ""}`}
              onClick={() => selectPreset(key)}
            >
              {p.label}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo subyacente · iterador: <code>const it = arr.entries()</code> → llamadas a <code>it.next()</code>
          </div>
          <div className="sim-array en-array">
            {preset.cells.map((cell, idx) => {
              const isCurrent = currentIdx === idx;
              const isVisited = idx < clamped && !isCurrent;
              return (
                <div
                  key={idx}
                  className={`sim-cell ${cell.isHole ? "en-hole" : ""} ${isCurrent ? "en-current" : ""} ${isVisited ? "en-visited" : ""}`}
                >
                  {isCurrent && <span className="fe-step-badge">next()</span>}
                  <span className="sim-cell-index">{idx}</span>
                  <span className="sim-cell-value">{cell.isHole ? "<empty>" : fmt(cell.v)}</span>
                </div>
              );
            })}
          </div>

          <div className="en-pairs-box">
            <div className="en-pairs-title">
              Pares [index, value] emitidos hasta ahora ({clamped} de {total}):
            </div>
            <div>
              {Array.from({ length: clamped }).map((_, idx) => {
                const c = preset.cells[idx];
                return (
                  <span key={idx} className={`en-pair-chip ${currentIdx === idx ? "active" : ""}`}>
                    [{idx}, {fmt(c.v)}]
                  </span>
                );
              })}
              {clamped === 0 && <span className="muted">Todavía no se llamó a it.next().</span>}
            </div>
          </div>

          <div className="fe-args-line">
            <strong>Resultado de it.next():</strong>{" "}
            {isDone && stepCount === total
              ? `{ value: [${total - 1}, ${fmt(preset.cells[total - 1].v)}], done: false } · siguiente next() → { value: undefined, done: true }`
              : clamped > 0
                ? `{ value: [${currentIdx}, ${fmt(currentCell.v)}], done: false }`
                : "Esperando primera llamada a it.next()."}
          </div>
        </div>

        <div className={`pop-return ${isDone ? "has" : ""}`}>
          <div className="pop-return-label">📤 Tipo de retorno de arr.entries()</div>
          <div className="pop-return-value">Array Iterator</div>
          <div className="pop-return-type">
            Devuelve un objeto iterador que produce pares <code>[índice, elemento]</code> bajo demanda y cumple el protocolo iterable.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={nextIter}>
            <StepForward size={14} /> Llamar it.next()
          </button>
          <button className="sim-btn-ghost" onClick={() => setAutoPlay((a) => !a)}>
            <Play size={14} /> {autoPlay ? "Pausar" : "Auto-iterar"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">par actual [index, value]</span>
          <motion.span key={currentPairLabel} className="state-value accent" initial={{ scale: 1.2 }} animate={{ scale: 1 }}>
            {currentPairLabel}
          </motion.span>
          <span className="state-desc">Tupla de 2 elementos emitida en la última iteración.</span>
        </div>
        <div className="state-card">
          <span className="state-label">pares emitidos</span>
          <span className="state-value">{clamped} / {total}</span>
          <span className="state-desc">Cantidad de entradas entregadas por el iterador.</span>
        </div>
        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value">Intacto</span>
          <span className="state-desc"><code>entries()</code> no muta ni copia los datos del arreglo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado del iterador</span>
          <span className={`state-value state-badge ${autoPlay ? "en-iterating" : isDone ? "en-done" : "en-idle"}`}>
            {autoPlay ? "🟣 ITERANDO" : isDone ? "🟢 ÚLTIMO PAR EMITIDO" : "⚪ LISTO"}
          </span>
          <span className="state-desc">Conforme al protocolo de iteradores de JS.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · crear iterador", line: "const iterator = arr.entries(); // devuelve un Array Iterator" },
  { tag: "paso 2 · avanzar con next()", line: "const step = iterator.next(); // { value: [index, element], done: false }" },
  { tag: "paso 3 · desestructurar par", line: "for (const [index, element] of arr.entries()) {\n  // usa index y element directamente\n}" },
  { tag: "paso 4 · agotar iterador", line: "// Tras el último índice: { value: undefined, done: true }" },
];

function EntriesExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["n1", "n2", "n3", "n4"];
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
      id: "n1", type: "entriesFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CREAR ITERADOR", title: "arr.entries()", desc: "Retorna Array Iterator", color: "#c084fc", state: stateOf("n1") },
    },
    {
      id: "n2", type: "entriesFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EMITIR TUPLA", title: "next() → [index, value]", desc: "Lee el índice actual del arreglo", color: "#4a9eff", state: stateOf("n2") },
    },
    {
      id: "n3", type: "entriesFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CONSUMIR EN BUCLE", title: "for...of / destructuring", desc: "Extrae índice y valor limpios", color: "#fbbf24", state: stateOf("n3") },
    },
    {
      id: "n4", type: "entriesFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · FINALIZAR", title: "done: true", desc: "Sin más elementos por recorrer", color: "#4ade80", state: stateOf("n4") },
    },
  ];

  const edges = [
    ["n1", "n2", "iterador listo"],
    ["n2", "n3", "entrega [i, val]"],
    ["n3", "n4", "fin de índices"],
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
          <div className="exec-code-header">🖥️ Ciclo de vida del iterador entries()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo entries() produce pares [índice, valor]."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · el iterador produce [index, element] y termina con done: true"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE NO MUTACIÓN + PARES [index, value]
   ══════════════════════════════════════════════ */
function EntriesMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = ["x", "y"];
  const pairs = ["[0, \"x\"]", "[1, \"y\"]"];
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
          <Play size={14} /> {phase === "running" ? "Generando…" : "Ejecutar [...arr.entries()]"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ORIGINAL INTACTO</span>
            <span className="mut-side-title">arreglo fuente</span>
          </div>
          <div className="mut-array-row">
            {original.map((v, i) => (
              <div key={i} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{`"${v}"`}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">entries()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🗂️ PARES [idx, val]" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">entradas expandidas</span>
          </div>
          <div className="mut-array-row">
            {(done ? pairs : []).map((p, i) => (
              <div key={i} className="mut-cell mut-cell-added">
                <span className="mut-cell-index">par {i}</span>
                <span className="mut-cell-value">{p}</span>
              </div>
            ))}
            {!done && <span className="muted">Sin ejecutar aún</span>}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar [...arr.entries()] para ver los pares [índice, valor] sin mutar el arreglo original."}
        {phase === "running" && "⚙️ Extrayendo entradas [índice, elemento]…"}
        {phase === "done" && '✅ El arreglo original sigue siendo ["x", "y"] y sus entradas son [0, "x"] y [1, "y"].'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const it = ['a', 'b'].entries();\nconsole.log(it.next().value);",
    question: "¿Qué devuelve `it.next().value` en la primera llamada sobre `['a', 'b'].entries()`?",
    hint: "Cada entrada de un Array es una tupla [index, element], empezando en el índice 0.",
    options: [
      { text: "[0, 'a']", correct: true, feedback: "✅ La primera entrada es el índice 0 y el valor 'a' → [0, 'a']." },
      { text: "'a'", correct: false, feedback: "❌ entries() devuelve pares [índice, valor], no solo el valor." },
      { text: "0", correct: false, feedback: "❌ keys() devolvería 0; entries() devuelve [0, 'a']." },
      { text: "{ value: 'a', key: 0 }", correct: false, feedback: "❌ Es un arreglo de dos elementos [index, element], no un objeto." },
    ],
    explanation: "`entries()` emite arreglos de dos elementos `[index, element]`.",
  },
  {
    code: "const out = [];\nfor (const [idx, val] of ['uno', 'dos'].entries()) {\n  out.push(`${idx}:${val}`);\n}\nconsole.log(out);",
    question: "¿Qué imprime `out` al recorrer con `for...of` y desestructuración `[idx, val]`?",
    hint: "idx toma 0 y 1; val toma 'uno' y 'dos'.",
    options: [
      { text: "['0:uno', '1:dos']", correct: true, feedback: "✅ Desestructura cada par [idx, val] en orden ascendente de índice." },
      { text: "['uno:0', 'dos:1']", correct: false, feedback: "❌ El primer elemento del par es el índice (idx) y el segundo es el valor (val)." },
      { text: "['0', '1']", correct: false, feedback: "❌ Se combinan idx y val." },
      { text: "[]", correct: false, feedback: "❌ El arreglo tiene 2 elementos." },
    ],
    explanation: "La desestructuración `for (const [index, value] of arr.entries())` es una de las formas más limpias de leer índice y valor.",
  },
  {
    code: "const r = ['x', 'y'].entries();\nr.next();\nr.next();\nconsole.log(r.next());",
    question: "⚠️ Caso trampa: ya se consumieron los dos elementos y se llama a `r.next()` una tercera vez. ¿Qué retorna?",
    hint: "Cuando el iterador termina, `value` es undefined y `done` pasa a true.",
    options: [
      { text: "{ value: undefined, done: true }", correct: true, feedback: "✅ Una vez agotado el iterador, next() retorna { value: undefined, done: true }." },
      { text: "{ value: ['y', undefined], done: false }", correct: false, feedback: "❌ Ya se emitieron los índices 0 y 1." },
      { text: "undefined", correct: false, feedback: "❌ next() siempre devuelve un objeto iterador con propiedades value y done." },
      { text: "Lanza StopIteration", correct: false, feedback: "❌ En JS estándar no lanza excepción; retorna done: true." },
    ],
    explanation: "El protocolo de iteradores de JavaScript indica el fin con `{ value: undefined, done: true }`.",
  },
  {
    code: "const sparse = ['a', , 'c'];\nconst pairs = [...sparse.entries()];\nconsole.log(pairs[1]);",
    question: "⚠️ Caso trampa: a diferencia de `forEach()` o `map()`, `entries()` visita huecos vacíos como `undefined`. ¿Qué vale `pairs[1]`?",
    hint: "El índice 1 es un hueco vacío, pero entries() itera por índices 0..length-1 y lee undefined.",
    options: [
      { text: "[1, undefined]", correct: true, feedback: "✅ entries() no omite huecos vacíos: para el índice 1 emite [1, undefined]." },
      { text: "[2, 'c']", correct: false, feedback: "❌ El índice 1 corresponde a [1, undefined]; [2, 'c'] está en pairs[2]." },
      { text: "undefined", correct: false, feedback: "❌ Es el par [1, undefined]." },
      { text: "Se omite y pairs tiene longitud 2", correct: false, feedback: "❌ entries() sí visita los índices vacíos y pairs tiene longitud 3." },
    ],
    explanation: "`Array.prototype.entries()` itera desde `0` hasta `length - 1` accediendo a `arr[i]`, por lo que los huecos aparecen como `undefined`.",
  },
  {
    code: "¿Qué devuelve directamente `arr.entries()` sin llamarlo dentro de un bucle o `[...]`?",
    question: "Elegí la opción correcta:",
    hint: "Es un iterador perezoso (lazy), no un arreglo ya materializado.",
    options: [
      { text: "Un nuevo objeto Array Iterator", correct: true, feedback: "✅ Devuelve un Array Iterator que produce pares [index, value] al iterarse." },
      { text: "Un nuevo Array con todos los pares [[0, v0], [1, v1]]", correct: false, feedback: "❌ Devuelve un iterador; si querés un Array real podés usar [...arr.entries()] o Array.from(arr.entries())." },
      { text: "Un objeto plano { 0: v0, 1: v1 }", correct: false, feedback: "❌ No devuelve un objeto con claves numéricas." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve un iterador." },
    ],
    explanation: "`entries()` retorna un *Array Iterator*; para convertirlo a arreglo se suele usar `[...arr.entries()]`.",
  },
  {
    code: "const a = [10, 20, 30];\na.entries();\nconsole.log(a);",
    question: "¿Modifica `entries()` el arreglo original `a`?",
    hint: "Solo crea un iterador sobre el arreglo.",
    options: [
      { text: "No, a sigue siendo [10, 20, 30]", correct: true, feedback: "✅ entries() no muta el arreglo original." },
      { text: "Sí, lo convierte en pares [[0, 10], ...]", correct: false, feedback: "❌ El arreglo original a no se modifica." },
      { text: "Sí, lo vacía", correct: false, feedback: "❌ No modifica ni vacía a." },
      { text: "Devuelve 3", correct: false, feedback: "❌ Devuelve un Array Iterator." },
    ],
    explanation: "`entries()` no muta el arreglo sobre el que se invoca.",
  },
  {
    code: "¿Cuál es la diferencia entre `arr.keys()`, `arr.values()` y `arr.entries()`?",
    question: "Elegí la opción correcta:",
    hint: "Pensá en qué produce cada iterador.",
    options: [
      { text: "keys() produce índices; values() produce elementos; entries() produce pares [índice, elemento]", correct: true, feedback: "✅ Exacto: keys() -> index, values() -> element, entries() -> [index, element]." },
      { text: "entries() muta el arreglo y keys()/values() no", correct: false, feedback: "❌ Ninguno muta el arreglo." },
      { text: "keys() devuelve un Array y entries() devuelve un Set", correct: false, feedback: "❌ Todos devuelven iteradores de arreglo (Array Iterator)." },
      { text: "values() incluye el índice y entries() solo el valor", correct: false, feedback: "❌ Es al revés: entries() incluye ambos como [index, value]." },
    ],
    explanation: "Los tres devuelven iteradores, pero cambian lo que emiten en cada paso.",
  },
  {
    code: "const arr = ['p', 'q'];\nconst it = arr.entries();\narr.push('r');\nconsole.log([...it]);",
    question: "⚠️ Caso trampa: el iterador lee el arreglo dinámicamente al avanzar. Si se hace `arr.push('r')` antes de agotar `it`, ¿qué pasa?",
    hint: "El iterador consulta la longitud y los índices al ir avanzando.",
    options: [
      { text: "Incluye también [2, 'r'] porque el iterador consulta el arreglo al iterar", correct: true, feedback: "✅ El iterador lee los elementos dinámicamente mientras avanza, por lo que observa 'r' en el índice 2." },
      { text: "Solo emite ['p', 'q'] porque se congeló al crear entries()", correct: false, feedback: "❌ entries() no congela una instantánea del arreglo al crearse." },
      { text: "Lanza TypeError por mutar el arreglo", correct: false, feedback: "❌ No lanza error." },
      { text: "Emite solo ['r']", correct: false, feedback: "❌ Emite desde el índice 0 hasta el final actual." },
    ],
    explanation: "Los iteradores de arreglos consultan los índices de forma dinámica al ir avanzando.",
  },
  {
    code: "const list = ['alpha', 'beta', 'gamma'];\nlet maxIdx = -1;\nfor (const [i] of list.entries()) {\n  maxIdx = i;\n}\nconsole.log(maxIdx);",
    question: "¿Qué valor final queda en `maxIdx`?",
    hint: "El arreglo tiene 3 elementos (índices 0, 1 y 2).",
    options: [
      { text: "2", correct: true, feedback: "✅ Los índices van de 0 a 2, por lo que el último i asignado es 2." },
      { text: "3", correct: false, feedback: "❌ 3 es list.length, no el último índice." },
      { text: "0", correct: false, feedback: "❌ Continúa hasta el último elemento." },
      { text: "-1", correct: false, feedback: "❌ El bucle sí se ejecuta." },
    ],
    explanation: "Al desestructurar solo `[i]`, obtenés únicamente el índice de cada posición.",
  },
  {
    code: "const empty = [];\nconsole.log([...empty.entries()]);",
    question: "¿Qué devuelve `[...[].entries()]` sobre un arreglo vacío?",
    hint: "No hay elementos para iterar.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Un arreglo vacío no emite entradas, por lo que el spread produce []." },
      { text: "[[0, undefined]]", correct: false, feedback: "❌ Un arreglo vacío tiene length 0 y no emite pares." },
      { text: "TypeError", correct: false, feedback: "❌ entries() funciona sin error sobre arreglos vacíos." },
      { text: "[undefined]", correct: false, feedback: "❌ Devuelve un arreglo vacío []." },
    ],
    explanation: "En un arreglo vacío, el iterador termina inmediatamente (`done: true`) y no produce pares.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.entries(): iterador de pares [index, value], for...of, huecos y protocolo next()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo entries() entrega tuplas [index, value] paso a paso." };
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

function EntriesChallenge() {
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
  entries: {
    emoji: "🗂️",
    title: "entries()",
    desc: "iterador de pares [index, value]",
    color: "#c084fc",
    code: "for (const [idx, val] of ['a', 'b'].entries()) {\n  console.log(idx, val);\n}",
    role: "Centro de esta página: devuelve un nuevo objeto Array Iterator que emite pares [index, element] en orden ascendente de índice.",
    extremo: "ITERADOR DE ENTRADAS",
    accion: "EMITE [index, value]",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  keys: {
    emoji: "🔑",
    title: "keys()",
    desc: "iterador solo de índices",
    color: "#60a5fa",
    code: "console.log([...['a', 'b'].keys()]); // [0, 1]",
    role: "Iterador de claves: devuelve un Array Iterator con los índices numéricos (0 .. length - 1) del arreglo.",
    extremo: "ITERADOR DE CLAVES",
    accion: "EMITE index",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  values: {
    emoji: "💎",
    title: "values()",
    desc: "iterador solo de valores",
    color: "#4ade80",
    code: "console.log([...['a', 'b'].values()]); // ['a', 'b']",
    role: "Iterador de valores: devuelve un Array Iterator con cada elemento del arreglo (es también el iterador por defecto `[Symbol.iterator]` de Array).",
    extremo: "ITERADOR DE VALORES",
    accion: "EMITE element",
    retorno: "Array Iterator",
    muta: "NO",
    costo: "O(1) por paso",
  },
  forEach: {
    emoji: "🔁",
    title: "forEach()",
    desc: "callback con (val, idx, arr)",
    color: "#fbbf24",
    code: "['a', 'b'].forEach((val, idx) => console.log(idx, val));",
    role: "Iteración mediante callback: ejecuta una función por elemento pasando (element, index, array) y devuelve undefined.",
    extremo: "ITERACIÓN POR CALLBACK",
    accion: "INVOCA CALLBACK",
    retorno: "undefined",
    muta: "NO",
    costo: "O(n)",
  },
};

function EntriesConceptMap() {
  const [selected, setSelected] = useState("entries");

  const positions = {
    entries: { x: 330, y: 170 },
    keys: { x: 40, y: 20 },
    values: { x: 620, y: 20 },
    forEach: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "entriesConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-keys", target: "keys", sh: "l", th: "b", label: "[idx, val] vs idx", color: "#60a5fa", animated: true },
    { id: "e-vals", target: "values", sh: "r", th: "b", label: "[idx, val] vs val", color: "#4ade80" },
    { id: "e-fe", target: "forEach", sh: "b", th: "t", label: "iterador vs callback", color: "#fbbf24", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "entries",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "entries" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-entries") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-entries", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.entries() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayEntriesPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🗂️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.entries()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.entries()</code> es un método de arreglos que devuelve un <strong>nuevo objeto iterador de arreglos</strong> (<em>Array Iterator</em>) que contiene los pares <code>[index, element]</code> (clave/índice y valor) para cada índice del arreglo.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un generador de pares <code>[índice, elemento]</code> bajo demanda: en lugar de devolver un arreglo nuevo con todas las tuplas ya armadas, entrega un iterador compatible con <code>for...of</code>, desestructuración y el método <code>.next()</code>.
        </p>
        <CodeBlock code={'const roles = ["admin", "editor", "lector"];\nfor (const [indice, rol] of roles.entries()) {\n  console.log(indice, rol);\n}'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Recorrer un arreglo con <code>for...of</code> obteniendo simultáneamente el índice y el elemento mediante desestructuración.</li>
          <li>Construir pares clave-valor o mapas a partir de un arreglo indexado (por ejemplo, <code>new Map(arr.entries())</code>).</li>
          <li>Avanzar elemento por elemento de forma perezosa usando un iterador.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>entries()</code> devuelve un objeto <em>Array Iterator</em>. Cada vez que se solicita el siguiente valor (mediante <code>for...of</code>, <code>[...iter]</code> o <code>iter.next()</code>), emite un arreglo de dos elementos <code>[index, value]</code> en orden ascendente desde <code>0</code> hasta <code>arr.length - 1</code>. Al llegar al final, <code>next()</code> retorna <code>&#123; value: undefined, done: true &#125;</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p>No recibe parámetros obligatorios.</p>
            <p className="param-note">
              Opera directamente sobre el arreglo en el que se invoca (<code>this</code>).
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p>Nuevo <code>Array Iterator</code></p>
            <p className="param-note">
              Iterador que produce pares <code>[index, element]</code> en cada paso. No muta el arreglo original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Dispará llamadas a <code>it.next()</code> o cambiá de preset para observar qué par <code>[index, value]</code> emite el iterador en cada paso.
        </p>
        <EntriesSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <EntriesExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de no mutación y pares [index, value]</h3>
        <EntriesMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Recorrer con for...of y desestructuración [index, value]</h4>
            <CodeBlock code={'const tareas = ["Diseñar", "Codear", "Probar"];\nfor (const [i, tarea] of tareas.entries()) {\n  console.log(`#${i + 1}: ${tarea}`);\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Crear un Map indexado desde entries()</h4>
            <CodeBlock code={'const modulos = ["auth", "ventas", "reportes"];\nconst mapaPorIndice = new Map(modulos.entries());\nconsole.log(mapaPorIndice.get(1)); // "ventas"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar un Array en vez de un Array Iterator</h4>
            <CodeBlock code={'const it = ["a", "b"].entries();\n// it no es un Array (it.map no existe);\n// Para convertirlo a Array: const pares = [...it]; // [[0, "a"], [1, "b"]]'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Tratar el retorno de entries() como un Array directo</strong>
              <code>entries()</code> devuelve un iterador; usá <code>for...of</code>, <code>[...it]</code> o <code>Array.from(it)</code> para consumirlo o materializarlo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invertir el orden del par [index, value]</strong>
              El primer elemento siempre es el índice numérico (<code>index</code>) y el segundo es el valor (<code>element</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que omite huecos vacíos como forEach() o map()</strong>
              <code>entries()</code> recorre los índices de <code>0</code> a <code>length - 1</code> y lee los huecos vacíos como <code>undefined</code>.
            </div>
          </div>
        </div>

        <EntriesChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Bucles con índice y ruptura anticipada:</strong> usar <code>for (const [i, item] of arr.entries())</code> cuando necesitás el índice y además querés usar <code>break</code> o <code>continue</code>.</li>
          <li><Briefcase size={14} /> <strong>Inicialización de estructuras indexadas:</strong> poblar un <code>Map</code> asociando cada posición numérica con su elemento.</li>
          <li><Briefcase size={14} /> <strong>Consumo secuencial bajo demanda:</strong> avanzar por una colección paso a paso mediante su iterador.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <EntriesConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>entries()</code> es como <strong>leer una lista cantando en voz alta cada renglón con su número de línea</strong>: <code>[0, primerElemento]</code>, <code>[1, segundoElemento]</code>, y así sucesivamente hasta terminarla.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/entries" target="_blank" rel="noreferrer">
              Array.prototype.entries()
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — <code>Array.prototype.entries ( )</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
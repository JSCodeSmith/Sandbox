import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Plus, Link2, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayConcatPage.css";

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

const fmt = (v) =>
  v === undefined
    ? "undefined"
    : typeof v === "string"
      ? `"${v}"`
      : typeof v === "object" && v !== null
        ? JSON.stringify(v)
        : String(v);

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function ConcatFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div
          className="vflow-pulse"
          animate={{ opacity: [0.4, 0.9, 0.4] }}
          transition={{ duration: 1.2, repeat: Infinity }}
        />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function ConcatConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer" }}>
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
      {data.isSelected && <div className="concept-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { concatFlow: ConcatFlowNode, concatConcept: ConcatConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const INITIAL_BASE = ["🍎", "🍌"];
const INITIAL_ARGS = [
  { raw: '["🍇", "🍓"]', parsed: ["🍇", "🍓"], isArray: true },
  { raw: '"🥝"', parsed: "🥝", isArray: false },
  { raw: "[1, 2]", parsed: [1, 2], isArray: true },
];

function parseArgToken(token) {
  const trimmed = token.trim();
  if (!trimmed) return null;
  if (trimmed.startsWith("[") && trimmed.endsWith("]")) {
    try {
      const arr = JSON.parse(trimmed);
      if (Array.isArray(arr)) return { raw: trimmed, parsed: arr, isArray: true };
    } catch {
      // cae a lista separada por espacios si no es JSON válido
      const inner = trimmed.slice(1, -1).split(",").map((s) => s.trim()).filter(Boolean);
      return { raw: trimmed, parsed: inner, isArray: true };
    }
  }
  if ((trimmed.startsWith('"') && trimmed.endsWith('"')) || (trimmed.startsWith("'") && trimmed.endsWith("'"))) {
    return { raw: trimmed, parsed: trimmed.slice(1, -1), isArray: false };
  }
  const num = Number(trimmed);
  if (!Number.isNaN(num) && trimmed !== "") {
    return { raw: trimmed, parsed: num, isArray: false };
  }
  return { raw: trimmed, parsed: trimmed, isArray: false };
}

function ConcatSimulator() {
  const [baseArr, setBaseArr] = useState(INITIAL_BASE);
  const [argsList, setArgsList] = useState(INITIAL_ARGS);
  const [customInput, setCustomInput] = useState('["🍍", "🥥"], 99');
  const [mergedCells, setMergedCells] = useState([]); // [{ val, sourceTag, isNested }]
  const [phase, setPhase] = useState("idle"); // idle | merging | done
  const [activeChunk, setActiveChunk] = useState(-1);
  const timers = useRef([]);

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => {
    timers.current.push(setTimeout(fn, ms));
  };

  const clearTimers = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
  };

  const runConcat = () => {
    if (phase === "merging") return;
    clearTimers();
    setMergedCells([]);
    setActiveChunk(0);
    setPhase("merging");

    const chunks = [
      {
        label: "original",
        values: baseArr.map((v) => ({ val: v, sourceTag: "base", isNested: Array.isArray(v) })),
      },
      ...argsList.map((a, i) => ({
        label: `arg ${i + 1}`,
        values: a.isArray
          ? a.parsed.map((v) => ({ val: v, sourceTag: `arg[${i}]`, isNested: Array.isArray(v) }))
          : [{ val: a.parsed, sourceTag: `arg[${i}]`, isNested: Array.isArray(a.parsed) }],
      })),
    ];

    chunks.forEach((ch, idx) => {
      later(() => {
        setActiveChunk(idx);
        setMergedCells((prev) => [...prev, ...ch.values]);
      }, idx * 450);
    });

    later(() => {
      setActiveChunk(-1);
      setPhase("done");
    }, chunks.length * 450 + 200);
  };

  const handleAddArg = () => {
    if (phase === "merging") return;
    const parts = customInput.split(",").map((s) => s.trim()).filter(Boolean);
    if (!parts.length) return;
    const parsedItems = parts.map(parseArgToken).filter(Boolean);
    if (!parsedItems.length) return;
    setArgsList((prev) => [...prev, ...parsedItems]);
    setCustomInput("");
  };

  const reset = () => {
    clearTimers();
    setBaseArr(INITIAL_BASE);
    setArgsList(INITIAL_ARGS);
    setCustomInput('["🍍", "🥥"], 99');
    setMergedCells([]);
    setActiveChunk(-1);
    setPhase("idle");
  };

  const busy = phase === "merging";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Arreglo base + argumentos */}
        <div className="concat-sources-grid">
          <div className={`concat-box ${activeChunk === 0 ? "is-active" : ""}`}>
            <div className="concat-box-head">
              <span className="concat-pill base">base (intacto)</span>
              <span className="concat-len">length: {baseArr.length}</span>
            </div>
            <div className="concat-box-items">
              {baseArr.map((el, i) => (
                <span key={i} className="concat-chip">
                  <code>[{i}]</code> {fmt(el)}
                </span>
              ))}
            </div>
          </div>

          <div className={`concat-box ${activeChunk > 0 ? "is-active" : ""}`}>
            <div className="concat-box-head">
              <span className="concat-pill arg">...items ({argsList.length})</span>
              <span className="concat-len">arreglos se aplanan 1 nivel</span>
            </div>
            <div className="concat-box-items">
              {argsList.map((a, i) => (
                <span
                  key={i}
                  className={`concat-chip ${activeChunk === i + 1 ? "pulse-chip" : ""}`}
                >
                  <code>arg[{i}]</code> {a.raw} {a.isArray ? "(array → desempaqueta)" : "(valor directo)"}
                </span>
              ))}
            </div>
          </div>
        </div>

        {/* Nuevo arreglo resultante */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Nuevo arreglo retornado (copia superficial · length = {mergedCells.length})
          </div>
          <div className="sim-array concat-array">
            <AnimatePresence initial={false}>
              {mergedCells.map((cell, i) => (
                <motion.div
                  key={`${i}-${cell.sourceTag}-${fmt(cell.val)}`}
                  layout
                  className={`sim-cell concat-cell ${cell.isNested ? "nested" : "fresh"}`}
                  initial={{ opacity: 0, y: 16, scale: 0.7 }}
                  animate={{ opacity: 1, y: 0, scale: 1 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <span className="concat-cell-src">{cell.sourceTag}</span>
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value concat-cell-val">{fmt(cell.val)}</span>
                </motion.div>
              ))}
            </AnimatePresence>
            {mergedCells.length === 0 && (
              <span className="concat-placeholder">
                Presioná ▶ Ejecutar concat() para construir el nuevo arreglo
              </span>
            )}
          </div>

          <div className="concat-trace-line">
            {phase === "idle" && (
              <>
                <code>baseArr</code> ({baseArr.length} elementos) no se muta; <code>concat()</code> devuelve un{" "}
                <strong>nuevo arreglo</strong>.
              </>
            )}
            {phase === "merging" && (
              <>
                Copiando elementos en orden: <code>baseArr</code> seguido de cada argumento en <code>...items</code>…
              </>
            )}
            {phase === "done" && (
              <>
                Listo: nuevo arreglo de longitud <code>{mergedCells.length}</code>. <code>baseArr</code> sigue con{" "}
                <code>length = {baseArr.length}</code>.
              </>
            )}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runConcat} disabled={busy}>
            <Play size={14} /> {busy ? "Combinando…" : "Ejecutar concat()"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>

        <div className="sim-controls concat-add-row">
          <input
            className="sim-input"
            value={customInput}
            onChange={(e) => setCustomInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handleAddArg()}
            placeholder='Agregar argumento: ej. ["🍍"], "mango", 42'
          />
          <button className="sim-btn-ghost" onClick={handleAddArg} disabled={busy}>
            <Plus size={14} /> Añadir arg
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">nuevo length</span>
          <motion.span
            key={mergedCells.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4ade80" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {mergedCells.length}
          </motion.span>
          <span className="state-desc">
            Suma de elementos del arreglo base + argumentos desempaquetados.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value accent" style={{ color: "#4ade80" }}>
            INTACTO ({baseArr.length})
          </span>
          <span className="state-desc">
            <code>concat()</code> nunca modifica el arreglo receptor ni los arreglos pasados.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">tipo de copia</span>
          <span className="state-value" style={{ fontSize: 14, color: "#fbbf24" }}>
            SUPERFICIAL
          </span>
          <span className="state-desc">
            Objetos o subarreglos anidados comparten referencia con el original.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge concat-st-${phase}`}>
            {phase === "idle" && "⚪ LISTO"}
            {phase === "merging" && "🟡 COMBINANDO"}
            {phase === "done" && "🟢 NUEVO ARREGLO"}
          </span>
          <span className="state-desc">
            {phase === "idle" && "Arranque inmediato listo para combinar."}
            {phase === "merging" && "Copiando elementos en orden…"}
            {phase === "done" && "Nuevo arreglo entregado; original intacto."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + COMBINACIÓN
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · crear", line: "const result = []; // nuevo arreglo (no muta `this`)" },
  { tag: "paso 2 · base", line: "copyShallow(this, result); // copia elementos del original" },
  { tag: "paso 3 · ...items", line: "for (const item of items) Array.isArray(item) ? copyShallow(item, result) : result.push(item);" },
  { tag: "paso 4 · retornar", line: "return result; // referencia nueva con todos los elementos" },
];

function ConcatExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outs"];
  const lastStep = path.length - 1;
  const lineMap = [0, 1, 2, 3];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const run = () => {
    setStep(0);
    setRunning(true);
  };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) {
      setRunning(false);
      return;
    }
    const t = setTimeout(() => setStep((s) => s + 1), 1050);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const keyOf = (id) => (id === "outOrig" || id === "outNew" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "concatFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "Crear nuevo arreglo",
        desc: "no muta el arreglo receptor",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "concatFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · COPIAR BASE",
        title: "Elementos de arr",
        desc: "[1, 2] → copia superficial",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "concatFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · RECORRER ...ITEMS",
        title: "Arrays: 1 nivel · Valores: directo",
        desc: "[3, 4] se une · 5 se agrega",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outOrig",
      type: "concatFlow",
      position: { x: 45, y: 425 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "arr sigue [1, 2]",
        desc: "sin mutación · misma length",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outNew",
      type: "concatFlow",
      position: { x: 310, y: 425 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: "return [1, 2, 3, 4, 5]",
        desc: "nuevo arreglo (copia superficial)",
        color: "#4ade80",
        state: stateOf("outNew"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outOrig", ""],
    ["s3", "outNew", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const act = step === idx;
    const done = step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
      },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineMap[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <span className="concat-flow-expr">
          <code>[1, 2].concat([3, 4], 5)</code>
        </span>
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}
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
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Secuencia de combinación de concat()</div>
          {SEQ_CODE.map((l, i) => (
            <div
              key={i}
              className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}
            >
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code">{l.line}</span>
            </div>
          ))}

          {/* Diagrama visual de combinación */}
          <div className="concat-merge-strip">
            <div className="concat-merge-title">🔗 Esquema de combinación</div>
            <div className="concat-merge-row">
              <span className="concat-seg base">[1, 2]</span>
              <span className="concat-plus">+</span>
              <span className="concat-seg arr">[3, 4]</span>
              <span className="concat-plus">+</span>
              <span className="concat-seg val">5</span>
              <span className="concat-plus">→</span>
              <span className="concat-seg res">[1, 2, 3, 4, 5]</span>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver los pasos de combinación"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Doble salida: original [1, 2] intacto + nuevo [1, 2, 3, 4, 5]"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA (Casos trampa)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const a = [1, 2];\na.concat([3, 4]);\nconsole.log(a);`,
    question: "⚠️ Caso trampa: ¿qué imprime `a`?",
    hint: "concat() no muta el arreglo original: devuelve uno nuevo. Si ignorás el retorno, `a` no cambia.",
    options: [
      { text: "[1, 2]", correct: true, feedback: "✅ concat() no muta `a`; tenés que guardar o usar el arreglo que retorna." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ Eso ocurriría si asignaras `a = a.concat([3, 4])` o usaras push(...)." },
      { text: "4", correct: false, feedback: "❌ concat() retorna un arreglo, no un número de longitud." },
      { text: "undefined", correct: false, feedback: "❌ `a` sigue siendo el arreglo [1, 2]." },
    ],
    explanation: "Como concat() es no mutador, `a.concat(...)` sin asignar su retorno descarta el resultado.",
  },
  {
    code: `const obj = { count: 1 };\nconst arr1 = [obj];\nconst arr2 = arr1.concat();\narr2[0].count = 99;\nconsole.log(arr1[0].count);`,
    question: "⚠️ Caso trampa: ¿qué imprime `arr1[0].count`?",
    hint: "concat() crea una copia SUPERFICIAL (shallow copy): los objetos internos siguen compartiendo referencia.",
    options: [
      { text: "99", correct: true, feedback: "✅ arr2 es un arreglo distinto, pero `arr2[0]` y `arr1[0]` apuntan al mismo objeto `obj`." },
      { text: "1", correct: false, feedback: "❌ concat() no hace copia profunda (deep copy) de los objetos anidados." },
      { text: "undefined", correct: false, feedback: "❌ El objeto tiene la propiedad `count`." },
      { text: "TypeError", correct: false, feedback: "❌ Mutar una propiedad del objeto interno es válido." },
    ],
    explanation: "La copia de concat() es superficial: los primitivos se copian por valor y los objetos/arreglos por referencia.",
  },
  {
    code: `const r = [1, 2].concat([[3, 4]], 5);`,
    question: "¿Qué devuelve `r`?",
    hint: "concat() aplana solo UN nivel de los argumentos que son arreglos (`[3, 4]` es un arreglo dentro de otro arreglo).",
    options: [
      { text: "[1, 2, [3, 4], 5]", correct: true, feedback: "✅ Desempaqueta el arreglo externo `[[3, 4]]` un nivel, dejando `[3, 4]` como elemento anidado." },
      { text: "[1, 2, 3, 4, 5]", correct: false, feedback: "❌ concat() no aplana recursivamente múltiples niveles (para eso está flat(Infinity))." },
      { text: "[1, 2, [[3, 4]], 5]", correct: false, feedback: "❌ El argumento ya es un arreglo, así que su primer nivel sí se desempaqueta." },
      { text: "[[1, 2], [3, 4], 5]", correct: false, feedback: "❌ Los elementos de `[1, 2]` quedan en el nivel superior." },
    ],
    explanation: "concat() desempaqueta un solo nivel de cada argumento de tipo Array.",
  },
  {
    code: `const r = ["a", "b"].concat("c", ["d", "e"]);`,
    question: "¿Qué devuelve `r`?",
    hint: 'Un string como "c" no es un Array: se agrega como un único elemento, mientras que ["d", "e"] se desempaqueta.',
    options: [
      { text: '["a", "b", "c", "d", "e"]', correct: true, feedback: '✅ "c" entra como un elemento y "d", "e" se unen uno a uno.' },
      { text: '["a", "b", "c", "d", "e"]? No: ["a", "b", ["c"], "d", "e"]', correct: false, feedback: '❌ "c" es un string, no un arreglo.' },
      { text: '["a", "b", "cde"]', correct: false, feedback: "❌ concat() no concatena strings en uno solo; forma elementos del arreglo." },
      { text: '["a", "b", "d", "e"]', correct: false, feedback: "❌ No omite el argumento \"c\"." },
    ],
    explanation: "Los valores que no son Array se agregan tal cual; los argumentos Array se desempaquetan en el nuevo arreglo.",
  },
  {
    code: `const a = [1, 2];\nconst b = [3, 4];\nconst c = a.concat(b);\nconsole.log(c === a, c === b);`,
    question: "¿Qué imprime `c === a` y `c === b`?",
    hint: "concat() devuelve una referencia nueva en memoria.",
    options: [
      { text: "false false", correct: true, feedback: "✅ `c` es un arreglo nuevo distinto tanto de `a` como de `b`." },
      { text: "true false", correct: false, feedback: "❌ `c` no es la misma referencia que `a`." },
      { text: "false true", correct: false, feedback: "❌ `c` tampoco es la misma referencia que `b`." },
      { text: "true true", correct: false, feedback: "❌ Son tres arreglos distintos." },
    ],
    explanation: "El valor retornado por concat() siempre es una nueva instancia de Array.",
  },
  {
    code: `const vacio = [];\nconst r = vacio.concat();`,
    question: "¿Qué devuelve `vacio.concat()` sin argumentos?",
    hint: "Llamar a concat() sin argumentos crea una copia superficial del arreglo.",
    options: [
      { text: "Un nuevo arreglo [] (copia superficial, r !== vacio)", correct: true, feedback: "✅ Crea y devuelve un nuevo arreglo vacío distinto de `vacio`." },
      { text: "undefined", correct: false, feedback: "❌ Siempre devuelve un Array." },
      { text: "La misma referencia `vacio`", correct: false, feedback: "❌ Devuelve un nuevo arreglo." },
      { text: "0", correct: false, feedback: "❌ No devuelve un número." },
    ],
    explanation: "`arr.concat()` sin argumentos es una forma clásica de clonar superficialmente un arreglo.",
  },
  {
    code: `const a = [1, 2];\na.push([3, 4]);\nconsole.log(a);`,
    question: "¿En qué se diferencia `a.push([3, 4])` de `a.concat([3, 4])`?",
    hint: "push() muta y agrega el argumento como un único elemento; concat() no muta y desempaqueta un nivel del arreglo.",
    options: [
      { text: "push() muta `a` a [1, 2, [3, 4]]; concat() no muta y produce [1, 2, 3, 4]", correct: true, feedback: "✅ push() mete el subarreglo entero y muta; concat() desempaqueta y devuelve uno nuevo." },
      { text: "Ambos mutan el arreglo y producen [1, 2, 3, 4]", correct: false, feedback: "❌ Ni mutan igual ni aplanan igual." },
      { text: "push() devuelve el nuevo arreglo y concat() devuelve el length", correct: false, feedback: "❌ push() devuelve el nuevo length y concat() devuelve el nuevo arreglo." },
      { text: "No hay diferencia", correct: false, feedback: "❌ Cambian tanto la mutación como la estructura resultante." },
    ],
    explanation: "push() muta y agrega el argumento como ítem único; concat() no muta, desempaqueta un nivel de arrays y retorna uno nuevo.",
  },
  {
    code: `const base = ["x"];\nconst res = base.concat(10, 20, 30);`,
    question: "¿Qué devuelve `res`?",
    hint: "concat() acepta múltiples argumentos (...items) en orden.",
    options: [
      { text: '["x", 10, 20, 30]', correct: true, feedback: "✅ Agrega todos los argumentos en el orden recibido." },
      { text: '["x", [10, 20, 30]]', correct: false, feedback: "❌ Se pasaron tres argumentos separados, no un arreglo." },
      { text: '["x102030"]', correct: false, feedback: "❌ Es un arreglo con 4 elementos, no un string." },
      { text: "4", correct: false, feedback: "❌ Retorna el arreglo resultante, no su longitud." },
    ],
    explanation: "Podés pasar cero, uno o múltiples argumentos separados por coma a `concat(...items)`.",
  },
  {
    code: `const r = [1].concat(null, undefined, true);`,
    question: "¿Qué devuelve `r`?",
    hint: "null, undefined y true no son arreglos: se incluyen tal cual como elementos del nuevo arreglo.",
    options: [
      { text: "[1, null, undefined, true]", correct: true, feedback: "✅ Cada valor primitivo/especial se conserva como elemento en el nuevo arreglo." },
      { text: "[1, true]", correct: false, feedback: "❌ concat() no filtra null ni undefined." },
      { text: "[1]", correct: false, feedback: "❌ Los argumentos no se ignoran." },
      { text: "TypeError", correct: false, feedback: "❌ null y undefined son valores válidos dentro de un arreglo." },
    ],
    explanation: "concat() conserva `null`, `undefined` y booleanos como elementos del nuevo arreglo.",
  },
  {
    code: `const a = [1, 2];\nconst b = [3, 4];\nconst c = [...a, ...b];`,
    question: "¿Qué relación tiene `[...a, ...b]` con `a.concat(b)`?",
    hint: "El operador spread dentro de un literario de arreglo logra una combinación similar sin mutar `a` ni `b`.",
    options: [
      { text: "Ambos crean un nuevo arreglo [1, 2, 3, 4] sin mutar `a` ni `b`", correct: true, feedback: "✅ `[...a, ...b]` y `a.concat(b)` producen [1, 2, 3, 4] en un nuevo arreglo con copia superficial." },
      { text: "Spread muta `a` y `concat()` no", correct: false, feedback: "❌ Ninguno muta `a`." },
      { text: "Spread hace copia profunda y `concat()` no", correct: false, feedback: "❌ Ambos realizan copia superficial de elementos." },
      { text: "Spread solo funciona con strings", correct: false, feedback: "❌ El spread de arreglos funciona con cualquier iterable." },
    ],
    explanation: "Tanto `a.concat(b)` como `[...a, ...b]` devuelven un nuevo arreglo sin mutar los originales.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás concat() al 100%: inmutabilidad, copia superficial y desempaquetado." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia entre copia superficial y mutación, y reintentá." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador y volvé a intentarlo." };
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
        <div
          className="progress-bar-fill"
          style={{
            width: `${percentage}%`,
            background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171",
          }}
        />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯</div>
      )}

      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function ConcatChallenge() {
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
    if (current === CHALLENGES.length - 1) {
      setFinished(true);
      return;
    }
    setCurrent((c) => c + 1);
    setSelected(null);
    setAnswered(false);
    setShowHint(false);
  };

  const restart = () => {
    setCurrent(0);
    setSelected(null);
    setAnswered(false);
    setAnswers({});
    setShowHint(false);
    setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && (
            <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>
          )}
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
            <motion.div
              className="hint-box"
              initial={{ opacity: 0, height: 0 }}
              animate={{ opacity: 1, height: "auto" }}
              exit={{ opacity: 0, height: 0 }}
            >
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
  concat: {
    emoji: "🔗",
    title: "concat()",
    desc: "combina en un nuevo arreglo",
    code: `const a = [1, 2];\nconst b = [3, 4];\nconst res = a.concat(b, 5);\n// res = [1, 2, 3, 4, 5]\n// a sigue siendo [1, 2]`,
    role: "Núcleo de esta página: devuelve un nuevo arreglo con copia superficial combinando el arreglo base y los argumentos (desempaquetando 1 nivel de arrays).",
    muta: "NO (nuevo array)",
    copia: "Superficial",
    retorno: "Array nuevo",
    aplanado: "1 nivel (si es Array)",
  },
  push: {
    emoji: "➕",
    title: "push()",
    desc: "agrega al final mutando",
    code: `const a = [1, 2];\nconst len = a.push([3, 4]);\n// a = [1, 2, [3, 4]] (mutado)\n// len = 3`,
    role: "Mutación vs. inmutabilidad: push() modifica el arreglo original en sitio y agrega arreglos como un solo ítem; concat() no muta y desempaqueta.",
    muta: "SÍ (in-place)",
    copia: "Muta original",
    retorno: "nuevo length (number)",
    aplanado: "No desempaqueta",
  },
  spread: {
    emoji: "✨",
    title: "[...a, ...b]",
    desc: "sintaxis spread equivalente",
    code: `const a = [1, 2];\nconst b = [3, 4];\nconst res = [...a, ...b, 5];\n// res = [1, 2, 3, 4, 5]`,
    role: "Sintaxis spread equivalente: combina iterables en un nuevo arreglo sin mutar los originales, también con copia superficial.",
    muta: "NO (nuevo array)",
    copia: "Superficial",
    retorno: "Array nuevo",
    aplanado: "Desempaqueta iterables",
  },
  flat: {
    emoji: "🫓",
    title: "flat()",
    desc: "aplana niveles de anidación",
    code: `const anidado = [1, [2, [3]]];\nanidado.flat(1); // [1, 2, [3]]\nanidado.flat(2); // [1, 2, 3]`,
    role: "Aplanado de profundidad: concat() solo desempaqueta un nivel de argumentos Array; flat(depth) controla cuántos niveles aplanar.",
    muta: "NO (nuevo array)",
    copia: "Superficial",
    retorno: "Array aplanado",
    aplanado: "depth niveles (def. 1)",
  },
  slice: {
    emoji: "✂️",
    title: "slice()",
    desc: "copia superficial de porción",
    code: `const a = [10, 20, 30];\nconst copia = a.slice();\n// copia = [10, 20, 30] (nueva referencia)`,
    role: "Copia superficial: al igual que concat(), slice() devuelve una nueva referencia con copia superficial sin alterar el arreglo original.",
    muta: "NO (nuevo array)",
    copia: "Superficial",
    retorno: "Array nuevo",
    aplanado: "No aplana",
  },
};

function ConcatConceptMap() {
  const [selected, setSelected] = useState("concat");

  const base = [
    { id: "concat", position: { x: 330, y: 185 } },
    { id: "push", position: { x: 30, y: 20 } },
    { id: "spread", position: { x: 620, y: 20 } },
    { id: "flat", position: { x: 30, y: 350 } },
    { id: "slice", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "concatConcept",
    data: {
      emoji: CONCEPTS[n.id].emoji,
      title: CONCEPTS[n.id].title,
      desc: CONCEPTS[n.id].desc,
      isSelected: n.id === selected,
    },
  }));

  const lbl = (color) => ({
    labelStyle: { fill: color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  });

  const edges = [
    {
      id: "e-concat-push",
      source: "concat",
      sourceHandle: "l",
      target: "push",
      targetHandle: "b",
      label: "inmutable vs. mutador",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-concat-spread",
      source: "concat",
      sourceHandle: "r",
      target: "spread",
      targetHandle: "b",
      label: "combinar sin mutar",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-concat-flat",
      source: "concat",
      sourceHandle: "l",
      target: "flat",
      targetHandle: "t",
      label: "1 nivel vs. profundidad",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-concat-slice",
      source: "concat",
      sourceHandle: "r",
      target: "slice",
      targetHandle: "t",
      label: "copia superficial",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="concat-concept">
      <div className="concat-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="concat-detail">
        <div className="concat-detail-header">
          <span className="concat-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="concat-detail-title">{info.title}</h3>
            <p className="concat-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="concat-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="concat-meta-grid">
          {[
            ["Muta", info.muta],
            ["Copia", info.copia],
            ["Retorno", info.retorno],
            ["Aplanado", info.aplanado],
          ].map(([k, v]) => (
            <div key={k} className="concat-meta-item">
              <span className="concat-meta-label">{k}</span>
              <span className="concat-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="concat-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-concat") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-concat", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.concat() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayConcatPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔗</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">concat()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.concat()</code> es un método <strong>no mutador</strong> que se utiliza para fusionar
          dos o más arreglos y/o valores sueltos, devolviendo un <strong>nuevo arreglo</strong> sin modificar los
          arreglos existentes.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método clásico de JavaScript (ES1) orientado a la <strong>composición inmutable</strong> de listas.
          Toma los elementos del arreglo sobre el que se invoca y los combina en orden con los argumentos pasados:
          si un argumento es un arreglo, desempaqueta un nivel de sus elementos; si es cualquier otro valor, lo agrega
          directamente. La copia resultante es <strong>superficial</strong> (<em>shallow copy</em>).
        </p>
        <CodeBlock
          code={`const base = [1, 2];\nconst combinado = base.concat([3, 4], "fin");\n// combinado → [1, 2, 3, 4, "fin"]\n// base      → [1, 2] (intacto)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Unir varias listas (por ejemplo, resultados paginados o bloques de datos) sin alterar los arreglos originales.</li>
          <li>Generar una copia superficial de un arreglo (<code>arr.concat()</code>) o añadir elementos sin mutar el estado.</li>
          <li>Combinar arreglos y valores primitivos u objetos en una sola expresión legible.</li>
          <li>Mantener inmutabilidad en flujos reactivos donde mutar el arreglo original provocaría bugs de estado.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>concat()</code> crea un arreglo nuevo y copia primero los elementos del arreglo original (
          <code>this</code>). Luego recorre cada argumento en <code>...items</code>: si el argumento es un arreglo,
          copia sus elementos en orden (desempaquetando un nivel); si no lo es, añade el valor tal cual. Al copiar
          objetos o subarreglos, copia sus <strong>referencias</strong> (copia superficial) y nunca muta las fuentes.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="concat-param-list">
              <li>
                <code>...items</code> <strong>(opcional)</strong>: cero o más arreglos y/o valores que se concatenarán
                al final del arreglo actual en el orden en que se reciben. Si se omite, devuelve una copia superficial
                del arreglo original.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo)</p>
            <p className="param-note">
              Una nueva instancia de <code>Array</code> que contiene los elementos del arreglo original seguidos de los
              elementos de cada argumento (con copia superficial).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="concat-subblock">
          <h3 className="concat-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Visualizá cómo se combinan el arreglo base y los argumentos en un <strong>nuevo arreglo</strong>. Podés
            añadir tus propios argumentos y presionar <strong>Ejecutar concat()</strong> para ver la construcción paso a
            paso y el estado del arreglo original.
          </p>
          <ConcatSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de combinación */}
        <div className="concat-subblock">
          <h3 className="concat-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de combinación</h3>
          <p className="muted">
            Recorre los pasos internos de <code>concat()</code> y muestra la <strong>doble salida</strong>: el arreglo
            original intacto frente al nuevo arreglo combinado.
          </p>
          <ConcatExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Concatenar dos arreglos</h4>
            <CodeBlock code={`const front = ["HTML", "CSS"];\nconst back = ["Node", "SQL"];\nconst stack = front.concat(back);\n// → ["HTML", "CSS", "Node", "SQL"]`} />
          </div>
          <div className="example-item">
            <h4>2. Mezclar arreglos y valores individuales</h4>
            <CodeBlock code={`const nums = [10, 20];\nconst res = nums.concat(30, [40, 50], "fin");\n// → [10, 20, 30, 40, 50, "fin"]`} />
          </div>
          <div className="example-item">
            <h4>3. Sin mutar el arreglo original</h4>
            <CodeBlock code={`const orig = [1, 2];\nconst nuevo = orig.concat([3]);\n// orig  → [1, 2]\n// nuevo → [1, 2, 3]`} />
          </div>
          <div className="example-item">
            <h4>4. Desempaquetado de un nivel en arreglos anidados</h4>
            <CodeBlock code={`const res = [1].concat([[2, 3]], 4);\n// → [1, [2, 3], 4] (solo aplana 1 nivel de Array)`} />
          </div>
          <div className="example-item">
            <h4>5. Copia superficial sin argumentos</h4>
            <CodeBlock code={`const original = ["a", "b"];\nconst copia = original.concat();\n// copia !== original · copia → ["a", "b"]`} />
          </div>
          <div className="example-item">
            <h4>6. Concatenar múltiples listas en una llamada</h4>
            <CodeBlock code={`const all = [].concat([1, 2], [3, 4], [5]);\n// → [1, 2, 3, 4, 5]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que concat() muta el arreglo original</strong>
              <code>arr.concat(otro)</code> no modifica <code>arr</code>; devuelve un arreglo nuevo. Si no asignás o
              retornás el resultado, se pierde.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que la copia es profunda (deep copy)</strong>
              <code>concat()</code> hace una <strong>copia superficial</strong>: si el arreglo contiene objetos o
              subarreglos, mutar una propiedad interna afectará a la referencia compartida.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que aplane más de un nivel de profundidad</strong>
              Solo desempaqueta un nivel de cada argumento de tipo <code>Array</code>; si hay arreglos anidados
              adentro, permanecen anidados.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir su comportamiento con push()</strong>
              <code>push()</code> muta el arreglo original y agrega un arreglo completo como un solo elemento;{" "}
              <code>concat()</code> no muta, desempaqueta un nivel de arreglos y retorna uno nuevo.
            </div>
          </div>
        </div>

        <ConcatChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Paginación y carga incremental:</strong> anexar nuevos ítems recibidos de
            una API a la lista existente sin mutar el estado previo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Unión de colecciones o catálogos:</strong> combinar listas de productos,
            permisos o etiquetas provenientes de distintas fuentes.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Operaciones inmutables en React / Redux:</strong> generar una nueva lista
            con elementos agregados respetando la inmutabilidad del estado.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Clonado superficial rápido:</strong> obtener un nuevo arreglo a partir de
            uno existente o de valores sueltos.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Compará <code>concat()</code> con <code>push()</code> (mutación vs. inmutabilidad), el operador spread{" "}
          <code>[...a, ...b]</code>, <code>flat()</code> (aplanado por niveles) y <code>slice()</code> (copia
          superficial). <strong>Hacé clic en cualquier nodo</strong> para ver sus detalles.
        </p>

        <ConcatConceptMap />

        <div className="map-notes">
          <p>
            <strong>Mutación vs. inmutabilidad (push()):</strong> <code>push()</code> muta el arreglo original y
            agrega el argumento como un único ítem; <code>concat()</code> no muta y devuelve un nuevo arreglo.
          </p>
          <p>
            <strong>Sintaxis spread ([...a, ...b]):</strong> ofrece una forma moderna y concisa de combinar arreglos
            en uno nuevo sin mutar, también con copia superficial.
          </p>
          <p>
            <strong>Aplanado (flat()):</strong> <code>concat()</code> desempaqueta un nivel de arreglos pasados como
            argumento; <code>flat(depth)</code> aplana niveles de anidación dentro del arreglo.
          </p>
          <p>
            <strong>Copia superficial (slice()):</strong> ambos generan un nuevo arreglo con copia superficial sin
            alterar el arreglo original.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Link2 size={20} className="analogy-icon" />
          <p>
            <code>concat()</code> es como <strong>verter el contenido de varias cajas en una caja nueva</strong> sin
            vaciar ni romper las cajas originales: las cajas de origen quedan intactas en su lugar y vos obtenés una
            caja nueva con todo reunido en orden.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/concat"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.concat()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript — Array.prototype.concat (ES1)
          </li>
        </ul>
      </Section>

      {/* 📝 Notas personales */}
      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
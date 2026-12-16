import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, GitMerge, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayFlatMapPage.css";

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
      : JSON.stringify(v);

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function FlatMapFlowNode({ data }) {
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

function FlatMapConceptNode({ data }) {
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

const nodeTypes = { fmFlow: FlatMapFlowNode, fmConcept: FlatMapConceptNode };

/* ══════════════════════════════════════════════
   CÁLCULO PURO DE flatMap() (1 nivel)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "p1",
    label: "Duplicar en par [x, x*2]",
    expr: "[1, 2, 3].flatMap((x) => [x, x * 2])",
    items: [1, 2, 3],
    fnMode: "pair",
  },
  {
    id: "p2",
    label: "Filtrar + expandir ([] o [x])",
    expr: "[1, 2, 3, 4].flatMap((x) => (x % 2 === 0 ? [x * 10] : []))",
    items: [1, 2, 3, 4],
    fnMode: "filterExpand",
  },
  {
    id: "p3",
    label: "2 niveles anidados (solo 1 aplana)",
    expr: "[1, 2].flatMap((x) => [[x, x + 1]])",
    items: [1, 2],
    fnMode: "nestedTwo",
  },
  {
    id: "p4",
    label: "Palabras a letras",
    expr: '["hi", "ok"].flatMap((w) => w.split(""))',
    items: ["hi", "ok"],
    fnMode: "chars",
  },
];

function evalCallback(item, idx, mode) {
  if (mode === "pair") return [item, item * 2];
  if (mode === "filterExpand") return item % 2 === 0 ? [item * 10] : [];
  if (mode === "nestedTwo") return [[item, item + 1]];
  if (mode === "chars") return [...String(item)];
  return item;
}

function computeFlatMap(items, mode) {
  const mappedSteps = items.map((el, i) => ({
    index: i,
    input: el,
    mapped: evalCallback(el, i, mode),
  }));

  const flattened = [];
  let expandedCount = 0;
  let emptyCount = 0;

  for (const step of mappedSteps) {
    const m = step.mapped;
    if (Array.isArray(m)) {
      if (m.length === 0) emptyCount += 1;
      else expandedCount += 1;
      flattened.push(...m);
    } else {
      flattened.push(m);
    }
  }

  return { mappedSteps, flattened, expandedCount, emptyCount };
}

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function ArrayFlatMapSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [items, setItems] = useState(PRESETS[0].items);
  const [expr, setExpr] = useState(PRESETS[0].expr);
  const [fnMode, setFnMode] = useState(PRESETS[0].fnMode);

  const selectPreset = (p) => {
    setPresetId(p.id);
    setItems(p.items);
    setExpr(p.expr);
    setFnMode(p.fnMode);
  };

  const reset = () => {
    selectPreset(PRESETS[0]);
  };

  const { mappedSteps, flattened, expandedCount, emptyCount } = computeFlatMap(items, fnMode);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="fm-presets">
          <span className="fm-presets-label">Patrones:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fm-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Vista intermedia: qué devuelve callback antes de aplanar 1 nivel */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            1) Entrada (no se muta) → 2) Retorno de callback (antes de aplanar 1 nivel)
          </div>
          <div className="fm-steps-grid">
            {mappedSteps.map((s) => (
              <div key={s.index} className="fm-step-card">
                <div className="fm-step-in">
                  <span>[{s.index}]</span> <strong>{fmt(s.input)}</strong>
                </div>
                <div className="fm-step-arrow">↓ callback</div>
                <div className="fm-step-out">
                  <code>{fmt(s.mapped)}</code>
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Bloque de retorno: nuevo Array aplanado 1 nivel */}
        <div className="fm-return has">
          <div className="fm-return-label">
            📤 Nuevo Array retornado tras aplanar 1 nivel ({expr})
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${presetId}-${fnMode}-${flattened.map(fmt).join(",")}`}
              className="sim-array fm-array fm-result-array"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {flattened.map((el, i) => (
                <div key={i} className="sim-cell fm-cell fm-out-cell">
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value fm-out-val">
                    {Array.isArray(el) ? `[${el.map(fmt).join(", ")}]` : fmt(el)}
                  </span>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

          <div className="fm-return-type">
            Nuevo Array · length: {flattened.length} (entrada tenía {items.length})
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => selectPreset(PRESETS[1])}>
            <GitMerge size={14} /> Probar [] + [x]
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">profundidad aplanado</span>
          <span className="state-value accent" style={{ fontSize: 15 }}>
            1 NIVEL (FIJO)
          </span>
          <span className="state-desc">
            Equivale a <code>map(fn).flat(1)</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud salida</span>
          <motion.span
            key={flattened.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {flattened.length}
          </motion.span>
          <span className="state-desc">
            {expandedCount} expandido(s) · {emptyCount} vacío(s) `[]`.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud entrada</span>
          <span className="state-value" style={{ color: "#fbbf24", fontSize: 15 }}>
            {items.length} (INTACTO)
          </span>
          <span className="state-desc">
            No se modifica el arreglo original.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value state-badge fm-st-pure">
            🟢 NO MUTA (NUEVO)
          </span>
          <span className="state-desc">
            Retorna siempre una nueva instancia de <code>Array</code>.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + MAPEO + APLANADO
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · callback(el, i)", line: "// ejecuta la función sobre cada elemento del arreglo origen" },
  { tag: "paso 2 · resultado parcial", line: "// cada llamada puede retornar un Array (0, 1 o N ítems) o un valor" },
  { tag: "paso 3 · aplanar 1 nivel", line: "// concatena los resultados aplanando solo el primer nivel (`depth = 1`)" },
  { tag: "paso 4 · salida única", line: "// retorna el nuevo `Array` sin mutar el arreglo original" },
];

function ArrayFlatMapExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outFlatMap"];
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
    const t = setTimeout(() => setStep((s) => s + 1), 1000);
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
      id: "s1",
      type: "fmFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · CALLBACK",
        title: "[1, 2, 3].flatMap(fn)",
        desc: "fn: (x) => [x, x * 2]",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "fmFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · PARCIALES",
        title: "[1, 2], [2, 4], [3, 6]",
        desc: "como map() antes de aplanar",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "fmFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · FLAT(1)",
        title: "Aplana 1 nivel",
        desc: "une todos los elementos",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outFlatMap",
      type: "fmFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · NUEVO ARRAY",
        title: "[1, 2, 2, 4, 3, 6]",
        desc: "nuevo Array · length = 6",
        color: "#4ade80",
        state: stateOf("outFlatMap"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outFlatMap", "retorna nuevo Array"],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(t);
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
        <span className="fm-flow-expr">
          <code>[1, 2, 3].flatMap((x) =&gt; [x, x * 2])</code>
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
          <div className="exec-code-header">🖥️ Fusión map + flat(1) en flatMap()</div>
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

          {/* Esquema de mapeo + aplanado */}
          <div className="fm-pipe-strip">
            <div className="fm-pipe-title">🔀 Pipeline: (x) =&gt; [x, x * 2] + 1 nivel</div>
            <div className="fm-pipe-rows">
              <div className="fm-p-row"><code>1</code> → <code>[1, 2]</code> → <strong>1, 2</strong></div>
              <div className="fm-p-row"><code>2</code> → <code>[2, 4]</code> → <strong>2, 4</strong></div>
              <div className="fm-p-row"><code>3</code> → <code>[3, 6]</code> → <strong>3, 6</strong></div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo combina mapeo y aplanado"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Nuevo Array [1, 2, 2, 4, 3, 6] retornado"}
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
    code: `const arr = [1, 2, 3];\nconsole.log(arr.flatMap((x) => [x, x * 10]));`,
    question: "¿Qué devuelve `[1, 2, 3].flatMap((x) => [x, x * 10])`?",
    hint: "Cada elemento produce un par `[x, x * 10]` y luego se aplana 1 nivel.",
    options: [
      { text: "[1, 10, 2, 20, 3, 30]", correct: true, feedback: "✅ Mapea cada número a un par y aplana un nivel: [1, 10, 2, 20, 3, 30]." },
      { text: "[[1, 10], [2, 20], [3, 30]]", correct: false, feedback: "❌ Eso devolvería `.map()`; `flatMap()` aplana el nivel de los subarreglos devueltos." },
      { text: "[1, 2, 3, 10, 20, 30]", correct: false, feedback: "❌ Mantiene el orden intercalado por cada elemento de entrada." },
      { text: "[10, 20, 30]", correct: false, feedback: "❌ Cada callback devuelve dos elementos, no solo el multiplicado." },
    ],
    explanation: "`flatMap()` transforma cada elemento y aplana un nivel del resultado.",
  },
  {
    code: `const nums = [1, 2, 3, 4];\nconsole.log(nums.flatMap((n) => (n % 2 === 0 ? [n] : [])));`,
    question: "⚠️ Caso trampa: ¿qué devuelve cuando el callback retorna `[]` para impares y `[n]` para pares?",
    hint: "Retornar `[]` aporta 0 elementos al aplanarse; retornar `[n]` aporta 1 elemento.",
    options: [
      { text: "[2, 4]", correct: true, feedback: "✅ Los `[]` no aportan elementos y los `[n]` pares aportan 2 y 4." },
      { text: "[undefined, 2, undefined, 4]", correct: false, feedback: "❌ Retornar `[]` no inserta `undefined`." },
      { text: "[[], [2], [], [4]]", correct: false, feedback: "❌ `flatMap()` aplana el resultado de cada llamada." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ Filtra los impares al devolver `[]`." },
    ],
    explanation: "Devolver `[]` en `flatMap()` permite omitir elementos (0 ítems), mientras que `[val]` emite 1 ítem.",
  },
  {
    code: `console.log([1, 2].flatMap((x) => [[x, x + 1]]));`,
    question: "⚠️ Caso trampa: ¿cuántos niveles aplana `flatMap()` si el callback devuelve `[[x, x + 1]]`?",
    hint: "`flatMap()` aplana únicamente **1 nivel** (equivale a `map().flat(1)`).",
    options: [
      { text: "[[1, 2], [2, 3]] (solo aplana 1 nivel)", correct: true, feedback: "✅ `flatMap()` solo aplana 1 nivel, dejando `[1, 2]` y `[2, 3]` como elementos." },
      { text: "[1, 2, 2, 3]", correct: false, feedback: "❌ Para aplanar 2 niveles necesitás `.map(...).flat(2)`." },
      { text: "[[[1, 2]], [[2, 3]]]", correct: false, feedback: "❌ Sí aplana el primer nivel exterior." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ No elimina duplicados ni aplana un segundo nivel." },
    ],
    explanation: "`flatMap()` siempre aplana exactamente 1 nivel.",
  },
  {
    code: `const orig = [1, 2];\nconst res = orig.flatMap((x) => [x, x]);\nconsole.log(orig, res === orig);`,
    question: "¿Muta `flatMap()` al arreglo original y qué vale `res === orig`?",
    hint: "`flatMap()` no modifica el arreglo original; crea y retorna un nuevo arreglo.",
    options: [
      { text: "[1, 2]   ·   false", correct: true, feedback: "✅ `orig` permanece intacto como `[1, 2]` y `res` es un nuevo Array (`false`)." },
      { text: "[1, 1, 2, 2]   ·   true", correct: false, feedback: "❌ No muta `orig` ni devuelve su misma referencia." },
      { text: "[1, 2]   ·   true", correct: false, feedback: "❌ `flatMap()` crea una instancia nueva de Array (`false`)." },
      { text: "[1, 1, 2, 2]   ·   false", correct: false, feedback: "❌ `orig` no se modifica." },
    ],
    explanation: "`Array.prototype.flatMap()` es inmutable respecto al arreglo original y retorna un nuevo `Array`.",
  },
  {
    code: `console.log(["a b", "c d"].flatMap((s) => s.split(" ")));`,
    question: "¿Qué devuelve `[\"a b\", \"c d\"].flatMap((s) => s.split(\" \"))`?",
    hint: "Cada string se divide en `[\"a\", \"b\"]` y `[\"c\", \"d\"]`, y luego se aplana en un solo arreglo.",
    options: [
      { text: '["a", "b", "c", "d"]', correct: true, feedback: '✅ Une las palabras divididas en un único arreglo ["a", "b", "c", "d"].' },
      { text: '[["a", "b"], ["c", "d"]]', correct: false, feedback: "❌ Eso daría `.map()`, no `.flatMap()`." },
      { text: '["a b", "c d"]', correct: false, feedback: "❌ `split(\" \")` separa cada string por espacios." },
      { text: '["abcd"]', correct: false, feedback: "❌ Conserva cada palabra como elemento independiente." },
    ],
    explanation: "`flatMap()` es muy práctico cuando cada elemento produce una lista de ítems a unificar.",
  },
  {
    code: `console.log([2, 3].flatMap((x) => x * 2));`,
    question: "¿Qué pasa si el callback de `flatMap()` devuelve un valor primitivo (no un Array) como `x * 2`?",
    hint: "Si el callback no retorna un Array, ese valor se incluye directamente en el nuevo arreglo.",
    options: [
      { text: "[4, 6]", correct: true, feedback: "✅ Si el callback devuelve un valor simple, se agrega directamente al nuevo arreglo: [4, 6]." },
      { text: "TypeError", correct: false, feedback: "❌ El callback de `flatMap()` no está obligado a devolver un Array." },
      { text: "[]", correct: false, feedback: "❌ Incluye los valores devueltos: 4 y 6." },
      { text: "[undefined, undefined]", correct: false, feedback: "❌ Devuelve 4 y 6." },
    ],
    explanation: "`flatMap()` acepta que el callback retorne arreglos o valores simples.",
  },
  {
    code: `const arr = [1, 2];\nconsole.log(arr.flatMap((el, idx) => [idx, el]));`,
    question: "¿Qué argumentos recibe el callback de `flatMap()` en cada iteración?",
    hint: "Recibe `(element, index, array)`, igual que `map()`.",
    options: [
      { text: "[0, 1, 1, 2]", correct: true, feedback: "✅ En idx=0 emite [0, 1] y en idx=1 emite [1, 2] → [0, 1, 1, 2]." },
      { text: "[1, 0, 2, 1]", correct: false, feedback: "❌ El orden en el arreglo devuelto es `[idx, el]`, no `[el, idx]`." },
      { text: "[0, 1]", correct: false, feedback: "❌ Recorre ambos elementos del arreglo." },
      { text: "[1, 2]", correct: false, feedback: "❌ Incluye tanto el índice como el elemento." },
    ],
    explanation: "El callback recibe `(element, index, array)` en el mismo orden que `Array.prototype.map()`.",
  },
  {
    code: `console.log([].flatMap((x) => [x, x * 2]));`,
    question: "¿Qué devuelve `flatMap()` sobre un arreglo vacío `[]`?",
    hint: "No hay elementos para invocar el callback; retorna un nuevo arreglo vacío.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sobre `[]` devuelve un nuevo arreglo vacío []." },
      { text: "[undefined]", correct: false, feedback: "❌ No invoca el callback si el arreglo está vacío." },
      { text: "null", correct: false, feedback: "❌ Devuelve []." },
      { text: "0", correct: false, feedback: "❌ Devuelve []." },
    ],
    explanation: "Un arreglo vacío produce `[]` sin ejecutar el callback.",
  },
  {
    code: `console.log([1, 2].flatMap((x) => [x, x + 1]).length);`,
    question: "¿Cuál es la `.length` de `[1, 2].flatMap((x) => [x, x + 1])`?",
    hint: "Cada uno de los 2 elementos genera 2 elementos en el arreglo final.",
    options: [
      { text: "4", correct: true, feedback: "✅ Genera [1, 2, 2, 3], cuya longitud es 4." },
      { text: "2", correct: false, feedback: "❌ A diferencia de `map()`, `flatMap()` puede cambiar la longitud final." },
      { text: "3", correct: false, feedback: "❌ Son 2 pares = 4 elementos." },
      { text: "6", correct: false, feedback: "❌ La entrada tiene 2 elementos, no 3." },
    ],
    explanation: "La longitud resultante de `flatMap()` depende de cuántos elementos produzca cada llamada al callback.",
  },
  {
    code: `console.log([3].flatMap((x) => [x, x, x]));`,
    question: "¿Qué devuelve `[3].flatMap((x) => [x, x, x])`?",
    hint: "Expande `3` en `[3, 3, 3]` y aplana 1 nivel.",
    options: [
      { text: "[3, 3, 3]", correct: true, feedback: "✅ Expande el 3 en tres copias y aplana a [3, 3, 3]." },
      { text: "[[3, 3, 3]]", correct: false, feedback: "❌ Aplana el arreglo retornado por el callback." },
      { text: "[9]", correct: false, feedback: "❌ Repite el valor 3 tres veces, no multiplica." },
      { text: "[3]", correct: false, feedback: "❌ Incluye los tres elementos del arreglo devuelto." },
    ],
    explanation: "Cada arreglo devuelto por el callback se despliega en el arreglo resultante.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás flatMap() al 100%: mapeo + 1 nivel de aplanado, [] y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá que aplana solo 1 nivel y cómo actúa devolver `[]`, y reintentá." };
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

function ArrayFlatMapChallenge() {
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
  flatMapMethod: {
    emoji: "⚡",
    title: "flatMap(fn)",
    desc: "mapea + aplana 1 nivel en un paso",
    code: `[1, 2, 3].flatMap((x) => [x, x * 2]);\n// → [1, 2, 2, 4, 3, 6]`,
    role: "Núcleo de esta página: ejecuta callback(el, i, arr) sobre cada elemento y aplana el resultado en 1 nivel, devolviendo un nuevo Array sin mutar.",
    muta: "NO (nuevo Array)",
    profundidad: "1 nivel (fijo)",
    longitud: "Puede variar",
    retorno: "Nuevo Array",
  },
  mapMethod: {
    emoji: "🗺️",
    title: "map(fn)",
    desc: "transforma 1 a 1 SIN aplanar",
    code: `[1, 2, 3].map((x) => [x, x * 2]);\n// → [[1, 2], [2, 4], [3, 6]]`,
    role: "Mapeo sin aplanar: conserva cada valor retornado por el callback tal cual (por ejemplo, como subarreglo) y mantiene la misma length.",
    muta: "NO (nuevo Array)",
    profundidad: "0 (no aplana)",
    longitud: "Igual a origen",
    retorno: "Nuevo Array",
  },
  flatMethod: {
    emoji: "🥞",
    title: "flat(depth = 1)",
    desc: "aplana subarreglos SIN mapear",
    code: `[[1, 2], [3, [4]]].flat(1);\n// → [1, 2, 3, [4]]`,
    role: "Aplanado directo: aplana un arreglo ya anidado hasta la profundidad depth (por defecto 1) sin aplicar transformación previa.",
    muta: "NO (nuevo Array)",
    profundidad: "depth (default 1)",
    longitud: "Varía al aplanar",
    retorno: "Nuevo Array",
  },
  filterMethod: {
    emoji: "🔍",
    title: "filter(pred)",
    desc: "filtra elementos según condición",
    code: `[1, 2, 3, 4].filter((x) => x % 2 === 0);\n// → [2, 4]`,
    role: "Filtrado puro: selecciona o descarta elementos existentes; flatMap() puede omitir devolviendo [] o expandir devolviendo varios ítems.",
    muta: "NO (nuevo Array)",
    profundidad: "0 (no aplana)",
    longitud: "<= origen",
    retorno: "Nuevo Array",
  },
  arrayFromMap: {
    emoji: "🏗️",
    title: "Array.from(src, mapFn)",
    desc: "construye desde iterable/array-like",
    code: `Array.from("ab", (ch) => ch.toUpperCase());\n// → ["A", "B"]`,
    role: "Creación desde fuente iterable/array-like: crea un Array nuevo con mapFn; flatMap() se llama sobre un Array y aplana 1 nivel.",
    muta: "NO (nuevo Array)",
    profundidad: "0 (no aplana)",
    longitud: "Según fuente",
    retorno: "Nuevo Array",
  },
};

function ArrayFlatMapConceptMap() {
  const [selected, setSelected] = useState("flatMapMethod");

  const base = [
    { id: "flatMapMethod", position: { x: 330, y: 185 } },
    { id: "mapMethod", position: { x: 30, y: 20 } },
    { id: "flatMethod", position: { x: 620, y: 20 } },
    { id: "filterMethod", position: { x: 30, y: 350 } },
    { id: "arrayFromMap", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "fmConcept",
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
      id: "e-fm-mp",
      source: "flatMapMethod",
      sourceHandle: "l",
      target: "mapMethod",
      targetHandle: "b",
      label: "map() + flat(1) en 1 paso",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-fm-ft",
      source: "flatMapMethod",
      sourceHandle: "r",
      target: "flatMethod",
      targetHandle: "b",
      label: "aplana 1 nivel tras mapear",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-fm-fl",
      source: "flatMapMethod",
      sourceHandle: "l",
      target: "filterMethod",
      targetHandle: "t",
      label: "omitir con [] o expandir",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-fm-af",
      source: "flatMapMethod",
      sourceHandle: "r",
      target: "arrayFromMap",
      targetHandle: "t",
      label: "mapFn sin aplanar nivel",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="fm-concept">
      <div className="fm-concept-flow">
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

      <div className="fm-detail">
        <div className="fm-detail-header">
          <span className="fm-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="fm-detail-title">{info.title}</h3>
            <p className="fm-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="fm-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="fm-meta-grid">
          {[
            ["Muta", info.muta],
            ["Aplanado", info.profundidad],
            ["Longitud", info.longitud],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="fm-meta-item">
              <span className="fm-meta-label">{k}</span>
              <span className="fm-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="fm-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-flatmap") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-flatmap", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.flatMap() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFlatMapPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">⚡</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">flatMap()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.flatMap()</code> es un método <strong>no mutador</strong> que aplica una función de
          mapeo (<code>callbackFn</code>) a cada elemento del arreglo y luego <strong>aplana el resultado en un
          nivel</strong> (<code>depth = 1</code>), devolviendo un <strong>nuevo arreglo</strong> sin modificar el
          original.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES2019 (ECMAScript 2019), combina en un solo recorrido la lógica de{" "}
          <code>map()</code> seguida de <code>flat(1)</code>. Resulta útil cuando cada elemento de entrada puede
          transformarse en cero, uno o varios elementos en el arreglo resultante.
        </p>
        <CodeBlock
          code={`const arr = [1, 2, 3];\narr.flatMap((x) => [x, x * 2]);\n// → [1, 2, 2, 4, 3, 6] (equivale a arr.map(fn).flat(1))`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Transformar cada elemento en varios elementos y aplanar el resultado en un solo nivel.</li>
          <li>Mapear y omitir elementos en un mismo paso devolviendo <code>[]</code> cuando un elemento no debe emitir valores.</li>
          <li>Evitar encadenar <code>.map().flat(1)</code> cuando solo necesitás aplanar un nivel.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.flatMap(callbackFn, thisArg)</code>, se ejecuta{" "}
          <code>callbackFn(element, index, array)</code> por cada elemento de <code>arr</code>. Si el retorno es un
          arreglo, sus elementos (hasta <strong>1 nivel</strong> de profundidad) se incorporan al nuevo arreglo; si
          es un arreglo vacío <code>[]</code>, no agrega nada; si es otro valor, se agrega directamente. El
          arreglo original no se muta.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="fm-param-list">
              <li>
                <code>callbackFn</code> <strong>(obligatorio)</strong>: función{" "}
                <code>(element, index, array) =&gt; valorOArray</code> que produce el resultado para cada
                elemento.
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor de <code>this</code> al ejecutar{" "}
                <code>callbackFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo aplanado 1 nivel)</p>
            <p className="param-note">
              Un <strong>nuevo arreglo</strong> donde cada elemento es el resultado de <code>callbackFn</code>{" "}
              aplanado en <strong>1 nivel</strong>; <strong>no muta</strong> el arreglo original.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="fm-subblock">
          <h3 className="fm-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un patrón para ver qué devuelve el <code>callback</code> en cada posición y cómo queda el nuevo{" "}
            <code>Array</code> tras aplanar <strong>1 nivel</strong>.
          </p>
          <ArrayFlatMapSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de pipeline */}
        <div className="fm-subblock">
          <h3 className="fm-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de transformación</h3>
          <p className="muted">
            Seguí el recorrido de <code>flatMap()</code>: ejecución del callback, resultados parciales y aplanado
            de un nivel.
          </p>
          <ArrayFlatMapExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Expandir cada elemento en varios valores</h4>
            <CodeBlock code={`[1, 2, 3].flatMap((x) => [x, -x]);\n// → [1, -1, 2, -2, 3, -3]`} />
          </div>
          <div className="example-item">
            <h4>2. Omitir elementos devolviendo []</h4>
            <CodeBlock code={`[1, 2, 3, 4].flatMap((x) => (x > 2 ? [x * 10] : []));\n// → [30, 40]`} />
          </div>
          <div className="example-item">
            <h4>3. Dividir cadenas y unir en un arreglo</h4>
            <CodeBlock code={`["hola mundo", "js pro"].flatMap((f) => f.split(" "));\n// → ["hola", "mundo", "js", "pro"]`} />
          </div>
          <div className="example-item">
            <h4>4. Límite de 1 nivel de aplanado</h4>
            <CodeBlock code={`[1, 2].flatMap((x) => [[x]]);\n// → [[1], [2]] (solo aplana 1 nivel)`} />
          </div>
          <div className="example-item">
            <h4>5. Retorno de valores no-Array</h4>
            <CodeBlock code={`[2, 4].flatMap((x) => x + 1);\n// → [3, 5]`} />
          </div>
          <div className="example-item">
            <h4>6. Sin mutar el arreglo original</h4>
            <CodeBlock code={`const base = [1, 2];\nconst out = base.flatMap((x) => [x, x]);\n// base sigue siendo [1, 2]`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que flatMap() aplane más de 1 nivel</strong>
              <code>flatMap()</code> aplana únicamente <strong>1 nivel</strong>; para profundidades mayores necesitás{" "}
              <code>.map(fn).flat(depth)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que muta el arreglo original</strong>
              Al igual que <code>map()</code> y <code>flat()</code>, <code>flatMap()</code> devuelve un{" "}
              <strong>nuevo arreglo</strong> sin alterar el origen.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir devolver [] con generar undefined</strong>
              Devolver <code>[]</code> en el callback aporta <strong>cero</strong> elementos al arreglo final.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que la longitud final siempre iguala a arr.length</strong>
              Cada elemento puede emitir 0, 1 o más valores, por lo que <code>resultado.length</code> puede variar.
            </div>
          </div>
        </div>

        <ArrayFlatMapChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Expandir registros en múltiples ítems:</strong> generar filas, tokens
            o pares relacionados a partir de cada elemento de entrada.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Transformar y filtrar en una sola pasada:</strong> emitir valores solo
            cuando cumplen una condición (y <code>[]</code> cuando no).
          </li>
          <li>
            <Briefcase size={14} /> <strong>Aplanar colecciones derivadas:</strong> obtener listas internas de cada
            elemento ya unificadas en un solo arreglo.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>flatMap()</code> con <code>map()</code>, <code>flat()</code>, <code>filter()</code> y{" "}
          <code>Array.from()</code>. <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <ArrayFlatMapConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método map():</strong> transforma cada elemento sin aplanar el resultado y mantiene la misma
            longitud.
          </p>
          <p>
            <strong>Método flat():</strong> aplana subarreglos hasta <code>depth</code> sin ejecutar una función de
            mapeo previa.
          </p>
          <p>
            <strong>Método filter():</strong> filtra elementos existentes; <code>flatMap()</code> puede omitir con{" "}
            <code>[]</code> o expandir con varios ítems.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <GitMerge size={20} className="analogy-icon" />
          <p>
            <code>flatMap()</code> es como <strong>abrir cada paquete de una fila, sacar las piezas que trae adentro y ponerlas todas juntas en una sola bandeja</strong> de un solo nivel.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/flatMap"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.flatMap()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2019 (ES10) — Array.prototype.flatMap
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
import { Fragment, useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Layers, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayFlatPage.css";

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
function FlatFlowNode({ data }) {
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

function FlatConceptNode({ data }) {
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

const nodeTypes = { ftFlow: FlatFlowNode, ftConcept: FlatConceptNode };

/* ══════════════════════════════════════════════
   CÁLCULO PURO DE flat(depth) + DETECCIÓN DE HUECOS
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "p1",
    label: "[1, [2, [3, [4]]]]",
    expr: "[1, [2, [3, [4]]]]",
    maxNestedDepth: 3,
    hasHole: false,
    data: [1, [2, [3, [4]]]],
  },
  {
    id: "p2",
    label: "Con hueco [1, <empty>, [2, 3]]",
    expr: "[1, , [2, 3]]",
    maxNestedDepth: 1,
    hasHole: true,
    data: [1, { __hole: true }, [2, 3]],
  },
  {
    id: "p3",
    label: "Ramificado [[1, 2], [[3], 4]]",
    expr: "[[1, 2], [[3], 4]]",
    maxNestedDepth: 2,
    hasHole: false,
    data: [[1, 2], [[3], 4]],
  },
];

function isHole(item) {
  return Boolean(item && typeof item === "object" && item.__hole);
}

function measureMaxDepth(arr) {
  let max = 0;
  for (const el of arr) {
    if (isHole(el)) continue;
    if (Array.isArray(el)) {
      max = Math.max(max, 1 + measureMaxDepth(el));
    }
  }
  return max;
}

function flattenSimulated(arr, depth) {
  const safeDepth = Math.max(0, Math.trunc(Number(depth) || 0));
  const out = [];
  let removedHoles = 0;
  let flattenedSubarrays = 0;

  for (const el of arr) {
    if (isHole(el)) {
      removedHoles += 1;
      continue;
    }
    if (Array.isArray(el) && safeDepth > 0) {
      flattenedSubarrays += 1;
      const inner = flattenSimulated(el, safeDepth - 1);
      out.push(...inner.items);
      removedHoles += inner.removedHoles;
      flattenedSubarrays += inner.flattenedSubarrays;
    } else {
      out.push(el);
    }
  }

  return { items: out, removedHoles, flattenedSubarrays };
}

function formatNode(item) {
  if (isHole(item)) return "<empty>";
  if (Array.isArray(item)) return `[${item.map(formatNode).join(", ")}]`;
  return fmt(item);
}

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function ArrayFlatSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [sourceData, setSourceData] = useState(PRESETS[0].data);
  const [sourceExpr, setSourceExpr] = useState(PRESETS[0].expr);
  const [depth, setDepth] = useState(1);

  const selectPreset = (p) => {
    setPresetId(p.id);
    setSourceData(p.data);
    setSourceExpr(p.expr);
  };

  const reset = () => {
    selectPreset(PRESETS[0]);
    setDepth(1);
  };

  const maxDepth = measureMaxDepth(sourceData);
  const result = flattenSimulated(sourceData, depth);
  const remainingNested = measureMaxDepth(result.items);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="ft-presets">
          <span className="ft-presets-label">Arreglo origen:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`ft-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Selector de depth */}
        <div className="ft-depth-bar">
          <span className="ft-depth-label">depth (profundidad):</span>
          {[0, 1, 2, 3, "Infinity"].map((d) => {
            const val = d === "Infinity" ? 99 : d;
            const active = depth === val;
            return (
              <button
                key={String(d)}
                className={`ft-depth-btn ${active ? "active" : ""}`}
                onClick={() => setDepth(val)}
              >
                {String(d)}
              </button>
            );
          })}
          <span className="ft-depth-note">
            (profundidad máxima actual: <strong>{maxDepth}</strong>)
          </span>
        </div>

        {/* Arreglo anidado de entrada */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Entrada (no se muta): <code>{sourceExpr}</code> · nivel anidamiento: <strong>{maxDepth}</strong>
          </div>
          <div className="sim-array ft-array">
            {sourceData.map((el, i) => {
              const hole = isHole(el);
              const nested = Array.isArray(el);
              const willFlatten = nested && depth > 0;
              return (
                <div
                  key={i}
                  className={`sim-cell ft-cell ${hole ? "ft-hole" : ""} ${willFlatten ? "ft-will-flat" : ""}`}
                >
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value ft-val">
                    {hole ? "<1 empty>" : nested ? formatNode(el) : fmt(el)}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Bloque de retorno: nuevo Array aplanado */}
        <div className="ft-return has">
          <div className="ft-return-label">
            📤 Nuevo Array retornado por .flat({depth >= 99 ? "Infinity" : depth})
          </div>

          <AnimatePresence mode="wait">
            <motion.div
              key={`${presetId}-${depth}-${result.items.map(formatNode).join(",")}`}
              className="sim-array ft-array ft-result-array"
              initial={{ opacity: 0, y: 10, scale: 0.96 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {result.items.map((el, i) => (
                <div key={i} className="sim-cell ft-cell ft-out-cell">
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value ft-out-val">{formatNode(el)}</span>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>

          <div className="ft-return-type">
            Nuevo Array · length: {result.items.length} · anidamiento restante:{" "}
            {remainingNested === 0 ? "plano (0)" : `${remainingNested} nivel(es)`}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => setDepth(99)}>
            <Layers size={14} /> Aplanar todo (Infinity)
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
          <span className="state-label">depth aplicada</span>
          <span className="state-value accent" style={{ fontSize: 15 }}>
            {depth >= 99 ? "Infinity" : depth}
          </span>
          <span className="state-desc">
            Por defecto vale <code>1</code>; <code>0</code> no aplana.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud resultante</span>
          <motion.span
            key={result.items.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {result.items.length}
          </motion.span>
          <span className="state-desc">
            Suele cambiar al desplegar subarreglos o quitar huecos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">huecos eliminados</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            {result.removedHoles}
          </span>
          <span className="state-desc">
            <code>flat()</code> elimina ranuras vacías (<em>empty slots</em>).
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value state-badge ft-st-pure">
            🟢 NO MUTA (NUEVO)
          </span>
          <span className="state-desc">
            Crea y retorna un nuevo arreglo sin tocar el origen.
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + NIVELES DE ANIDAMIENTO
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · leer depth", line: "// depth por defecto es 1; si <= 0 retorna copia superficial" },
  { tag: "paso 2 · omitir huecos", line: "// ignora posiciones vacías (`empty slots`) del arreglo" },
  { tag: "paso 3 · desplegar nivel", line: "// si un elemento es Array y depth > 0, eleva sus ítems" },
  { tag: "paso 4 · salida única", line: "// retorna un nuevo `Array` sin mutar el original" },
];

function ArrayFlatExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outFlat"];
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
      type: "ftFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · ENTRADA",
        title: "[1, [2, [3]]].flat(1)",
        desc: "original intacto · depth = 1",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "ftFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · HUECOS",
        title: "Omite empty slots",
        desc: "no incluye huecos vacíos",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "ftFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · 1 NIVEL",
        title: "Despliega [2, [3]]",
        desc: "eleva 2 y deja [3] anidado",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outFlat",
      type: "ftFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · NUEVO ARRAY",
        title: "[1, 2, [3]]",
        desc: "nuevo Array · length = 3",
        color: "#4ade80",
        state: stateOf("outFlat"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outFlat", "retorna nuevo Array"],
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
        <span className="ft-flow-expr">
          <code>[1, [2, [3]]].flat(1)</code>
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
          <div className="exec-code-header">🖥️ Niveles de anidamiento en flat()</div>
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

          {/* Comparativa por depth en [1, [2, [3]]] */}
          <div className="ft-depth-strip">
            <div className="ft-depth-title">📐 Mismo arreglo [1, [2, [3]]] según depth</div>
            <div className="ft-depth-rows">
              <div className="ft-d-row"><code>.flat(0)</code> → <strong>[1, [2, [3]]]</strong></div>
              <div className="ft-d-row hit"><code>.flat(1)</code> → <strong>[1, 2, [3]]</strong></div>
              <div className="ft-d-row hit"><code>.flat(2)</code> → <strong>[1, 2, 3]</strong></div>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver cómo se aplana un nivel"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Nuevo Array [1, 2, [3]] retornado sin mutar el origen"}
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
    code: `const arr = [1, [2, 3], [4, [5]]];\nconsole.log(arr.flat());`,
    question: "⚠️ Caso trampa: ¿qué devuelve `arr.flat()` sin argumentos (`depth = 1`)?",
    hint: "Por defecto `depth` es `1`: aplana solo el primer nivel de anidamiento (`[2, 3]` y `[4, [5]]` → `4` y `[5]`).",
    options: [
      { text: "[1, 2, 3, 4, [5]]", correct: true, feedback: "✅ Con `depth = 1` por defecto, `[5]` sigue dentro de un subarreglo." },
      { text: "[1, 2, 3, 4, 5]", correct: false, feedback: "❌ Para aplanar dos niveles necesitás `.flat(2)` o `.flat(Infinity)`." },
      { text: "[1, [2, 3], [4, [5]]]", correct: false, feedback: "❌ Sí aplana un nivel de subarreglos." },
      { text: "15", correct: false, feedback: "❌ `flat()` devuelve un nuevo Array, no la suma." },
    ],
    explanation: "Sin argumentos, `flat()` usa `depth = 1` y solo desciende un nivel.",
  },
  {
    code: `const deep = [1, [2, [3, [4]]]];\nconsole.log(deep.flat(2));`,
    question: "¿Qué devuelve `[1, [2, [3, [4]]]].flat(2)`?",
    hint: "Aplana 2 niveles de profundidad: `[2, [3, [4]]]` se abre y `[3, [4]]` también se abre, dejando `[4]`.",
    options: [
      { text: "[1, 2, 3, [4]]", correct: true, feedback: "✅ Tras 2 niveles de aplanado queda `[1, 2, 3, [4]]`." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ El `4` está a profundidad 3; con `depth = 2` sigue en `[4]`." },
      { text: "[1, [2, 3], [4]]", correct: false, feedback: "❌ Aplana 2 niveles, no solo 1." },
      { text: "[1, 2, [3, [4]]]", correct: false, feedback: "❌ `depth = 2` aplana dos niveles." },
    ],
    explanation: "Cada nivel de `depth` desenreda una capa de corchetes anidados.",
  },
  {
    code: `const deep = [1, [2, [3, [4]]]];\nconsole.log(deep.flat(Infinity));`,
    question: "¿Qué devuelve `[1, [2, [3, [4]]]].flat(Infinity)`?",
    hint: "`Infinity` indica aplanar todos los niveles de anidamiento que existan.",
    options: [
      { text: "[1, 2, 3, 4]", correct: true, feedback: "✅ `flat(Infinity)` aplana por completo todos los niveles anidados." },
      { text: "[1, 2, 3, [4]]", correct: false, feedback: "❌ Con `Infinity` tampoco queda `[4]` anidado." },
      { text: "RangeError", correct: false, feedback: "❌ `Infinity` es el valor estándar para aplanar toda profundidad." },
      { text: "[]", correct: false, feedback: "❌ Conserva todos los elementos primitivos en un solo nivel." },
    ],
    explanation: "Pasar `Infinity` aplana recursivamente todos los subarreglos sin importar su profundidad.",
  },
  {
    code: `const orig = [1, [2, 3]];\nconst res = orig.flat();\nconsole.log(orig, res === orig);`,
    question: "¿Muta `flat()` al arreglo original y qué devuelve `res === orig`?",
    hint: "`flat()` no modifica `orig` en su lugar; crea y devuelve un nuevo arreglo.",
    options: [
      { text: "[1, [2, 3]]   ·   false", correct: true, feedback: "✅ `orig` conserva `[1, [2, 3]]` y `res === orig` es `false`." },
      { text: "[1, 2, 3]   ·   true", correct: false, feedback: "❌ `flat()` es inmutable respecto a `orig` y retorna un nuevo Array." },
      { text: "[1, [2, 3]]   ·   true", correct: false, feedback: "❌ `res` es una nueva instancia de Array (`false`)." },
      { text: "[1, 2, 3]   ·   false", correct: false, feedback: "❌ `orig` no se muta." },
    ],
    explanation: "`Array.prototype.flat()` no muta el arreglo original y siempre retorna un nuevo `Array`.",
  },
  {
    code: `const sparse = [1, , 2, [3, , 4]];\nconsole.log(sparse.flat());`,
    question: "⚠️ Caso trampa: ¿qué hace `flat()` con los huecos (`empty slots`) en `[1, , 2, [3, , 4]]`?",
    hint: "`flat()` elimina las posiciones vacías (`empty slots`) tanto en el nivel principal como en los subarreglos aplanados.",
    options: [
      { text: "[1, 2, 3, 4]", correct: true, feedback: "✅ `flat()` elimina los huecos vacíos y devuelve [1, 2, 3, 4]." },
      { text: "[1, undefined, 2, [3, undefined, 4]]", correct: false, feedback: "❌ `flat()` quita los huecos vacíos en vez de convertirlos en `undefined`." },
      { text: "[1, , 2, 3, , 4]", correct: false, feedback: "❌ Los huecos vacíos se eliminan al aplanar." },
      { text: "[1, 2, 3, 4, undefined]", correct: false, feedback: "❌ No agrega `undefined`." },
    ],
    explanation: "Una de las características de `flat()` es eliminar huecos (`empty slots`) del arreglo resultante.",
  },
  {
    code: `const arr = [1, [2, 3]];\nconsole.log(arr.flat(0));`,
    question: "⚠️ Caso trampa: ¿qué devuelve `[1, [2, 3]].flat(0)` con `depth = 0`?",
    hint: "Con `depth = 0` no se aplana ningún nivel, pero sí se devuelve una copia superficial (sin huecos).",
    options: [
      { text: "[1, [2, 3]] (copia superficial)", correct: true, feedback: "✅ `depth = 0` no aplana subarreglos y devuelve una copia superficial [1, [2, 3]]." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Con `depth = 0` no se despliega `[2, 3]`." },
      { text: "[]", correct: false, feedback: "❌ Conserva los elementos en el nuevo arreglo." },
      { text: "RangeError", correct: false, feedback: "❌ `0` es una profundidad válida." },
    ],
    explanation: "`flat(0)` no aplana subarreglos y retorna una copia superficial del arreglo.",
  },
  {
    code: `const arr = [1, [2, 3]];\nconsole.log(arr.flat(-2));`,
    question: "¿Qué devuelve `[1, [2, 3]].flat(-2)` si `depth` es negativo?",
    hint: "Las profundidades negativas se tratan como `0`.",
    options: [
      { text: "[1, [2, 3]] (igual que depth = 0)", correct: true, feedback: "✅ Un `depth` negativo equivale a `0`: no aplana ningún nivel." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ No aplana cuando `depth <= 0`." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError por `depth` negativo." },
      { text: "[undefined]", correct: false, feedback: "❌ Conserva los elementos." },
    ],
    explanation: "Si `depth` es negativo, se normaliza a `0` y no aplana subarreglos.",
  },
  {
    code: `const a = [{ n: 1 }];\nconst b = a.flat();\nb[0].n = 99;\nconsole.log(a[0].n);`,
    question: "⚠️ Caso trampa: ¿qué imprime `a[0].n` tras mutar `b[0].n = 99`?",
    hint: "`flat()` hace copia superficial: los objetos internos siguen compartiendo referencia.",
    options: [
      { text: "99 (copia superficial)", correct: true, feedback: "✅ `a[0]` y `b[0]` apuntan al mismo objeto `{ n: 1 }`, por lo que `a[0].n` vale 99." },
      { text: "1 (copia profunda)", correct: false, feedback: "❌ `flat()` no clona en profundidad los objetos dentro del arreglo." },
      { text: "undefined", correct: false, feedback: "❌ `.n` vale 99." },
      { text: "TypeError", correct: false, feedback: "❌ Modificación válida de propiedad." },
    ],
    explanation: "`flat()` copia referencias de objetos; mutar un objeto interno se refleja en ambos arreglos.",
  },
  {
    code: `console.log([].flat());`,
    question: "¿Qué devuelve `[].flat()` sobre un arreglo vacío?",
    hint: "Un arreglo vacío aplanado sigue siendo un arreglo vacío.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Aplanar `[]` devuelve un nuevo arreglo vacío []." },
      { text: "undefined", correct: false, feedback: "❌ Siempre devuelve un Array." },
      { text: "null", correct: false, feedback: "❌ Devuelve []." },
      { text: "0", correct: false, feedback: "❌ Devuelve []." },
    ],
    explanation: "[].flat() retorna un nuevo arreglo vacío [].",
  },
  {
    code: `console.log([[1, 2], "ab", [3]].flat());`,
    question: "⚠️ Caso trampa: ¿aplana `flat()` los caracteres de un string como `\"ab\"`?",
    hint: "`flat()` solo aplana instancias de `Array`, no strings ni otros iterables.",
    options: [
      { text: '[1, 2, "ab", 3]', correct: true, feedback: '✅ `"ab"` no es un Array, así que permanece intacto como `"ab"`.' },
      { text: '[1, 2, "a", "b", 3]', correct: false, feedback: '❌ `flat()` no separa strings en caracteres; solo aplana subarreglos.' },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Conserva el string \"ab\"." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
    ],
    explanation: "`flat()` únicamente despliega elementos que sean arreglos (`Array.isArray`), no strings.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás flat() al 100%: depth, Infinity, huecos, inmutabilidad y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá `depth` por defecto (1), `Infinity` y eliminación de huecos, y reintentá." };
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

function ArrayFlatChallenge() {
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
  flatMethod: {
    emoji: "🥞",
    title: "flat(depth = 1)",
    desc: "aplana subarreglos SIN mutar en nuevo Array",
    code: `[1, [2, [3]]].flat();    // [1, 2, [3]]\n[1, [2, [3]]].flat(2);   // [1, 2, 3]`,
    role: "Núcleo de esta página: crea un nuevo Array concatenando subarreglos hasta la profundidad depth (1 por defecto) y eliminando huecos vacíos.",
    muta: "NO (nuevo Array)",
    profundidad: "depth (default 1)",
    huecos: "Elimina empty slots",
    retorno: "Nuevo Array",
  },
  flatMapMethod: {
    emoji: "⚡",
    title: "flatMap(fn)",
    desc: "mapea + aplana 1 nivel en un paso",
    code: `[1, 2].flatMap((x) => [x, x * 2]);\n// → [1, 2, 2, 4]`,
    role: "Mapeo y aplanado de 1 nivel: equivale a map(fn).flat(1), pero es más directo y evita crear un arreglo intermedio completo.",
    muta: "NO (nuevo Array)",
    profundidad: "Fija en 1 nivel",
    huecos: "Elimina empty slots",
    retorno: "Nuevo Array",
  },
  concatMethod: {
    emoji: "🔗",
    title: "concat(...items)",
    desc: "une arreglos o valores sin mutar",
    code: `[1, 2].concat([3, 4], 5);\n// → [1, 2, 3, 4, 5]`,
    role: "Unión de un nivel: concat() une valores y elementos de primer nivel de arreglos pasados como argumento, pero no aplana anidamientos internos del arreglo base.",
    muta: "NO (nuevo Array)",
    profundidad: "Solo argumentos (1)",
    huecos: "Conserva huecos",
    retorno: "Nuevo Array",
  },
  reduceConcat: {
    emoji: "♻️",
    title: "reduce() + concat()",
    desc: "patrón clásico previo a flat()",
    code: `[[1, 2], [3, 4]].reduce((acc, el) => acc.concat(el), []);\n// → [1, 2, 3, 4]`,
    role: "Alternativa manual: antes de ES2019 se usaba reduce() con concat() para aplanar un nivel; flat() expresa la intención de forma directa y legible.",
    muta: "NO (nuevo Array)",
    profundidad: "Configurable manual",
    huecos: "Según lógica",
    retorno: "Acumulador",
  },
  spreadSyntax: {
    emoji: "✨",
    title: "[...arr]",
    desc: "copia superficial de 1 nivel",
    code: `const a = [1, [2, 3]];\nconst b = [...a]; // [1, [2, 3]]`,
    role: "Copia superficial: [...arr] clona el primer nivel sin aplanar subarreglos internos; flat() despliega subarreglos hasta depth.",
    muta: "NO (nuevo Array)",
    profundidad: "0 (no aplana)",
    huecos: "Convierte en undef.",
    retorno: "Nuevo Array",
  },
};

function ArrayFlatConceptMap() {
  const [selected, setSelected] = useState("flatMethod");

  const base = [
    { id: "flatMethod", position: { x: 330, y: 185 } },
    { id: "flatMapMethod", position: { x: 30, y: 20 } },
    { id: "concatMethod", position: { x: 620, y: 20 } },
    { id: "reduceConcat", position: { x: 30, y: 350 } },
    { id: "spreadSyntax", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "ftConcept",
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
      id: "e-ft-fm",
      source: "flatMethod",
      sourceHandle: "l",
      target: "flatMapMethod",
      targetHandle: "b",
      label: "map + flat(1) combinado",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-ft-cc",
      source: "flatMethod",
      sourceHandle: "r",
      target: "concatMethod",
      targetHandle: "b",
      label: "aplana interno vs. une args",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-ft-rc",
      source: "flatMethod",
      sourceHandle: "l",
      target: "reduceConcat",
      targetHandle: "t",
      label: "reemplaza reduce + concat",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-ft-sp",
      source: "flatMethod",
      sourceHandle: "r",
      target: "spreadSyntax",
      targetHandle: "t",
      label: "aplana depth vs. no aplana",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="ft-concept">
      <div className="ft-concept-flow">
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

      <div className="ft-detail">
        <div className="ft-detail-header">
          <span className="ft-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="ft-detail-title">{info.title}</h3>
            <p className="ft-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="ft-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="ft-meta-grid">
          {[
            ["Muta", info.muta],
            ["Profundidad", info.profundidad],
            ["Huecos", info.huecos],
            ["Retorno", info.retorno],
          ].map(([k, v]) => (
            <div key={k} className="ft-meta-item">
              <span className="ft-meta-label">{k}</span>
              <span className="ft-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="ft-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-flat") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-flat", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.flat() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFlatPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🥞</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">flat()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.flat()</code> es un método <strong>no mutador</strong> que crea y devuelve un{" "}
          <strong>nuevo arreglo</strong> con todos los elementos de subarreglos concatenados recursivamente hasta la{" "}
          <strong>profundidad</strong> especificada (<code>depth</code>, por defecto <code>1</code>), eliminando
          además las ranuras vacías (<em>empty slots</em>).
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES2019 (ECMAScript 2019), permite «aplanar» estructuras de arreglos anidados en un solo
          arreglo sin modificar el arreglo original. Podés controlar cuántos niveles se despliegan pasando un
          número como <code>depth</code> o aplanar todo el árbol con <code>Infinity</code>.
        </p>
        <CodeBlock
          code={`const anidado = [1, [2, [3, 4]]];\nanidado.flat();         // [1, 2, [3, 4]] (depth = 1)\nanidado.flat(Infinity); // [1, 2, 3, 4]`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Aplanar arreglos anidados hasta un nivel concreto (por defecto <code>1</code>) o por completo con <code>Infinity</code>.</li>
          <li>Unificar resultados de distintas fuentes que devuelven listas o subarreglos en un único arreglo.</li>
          <li>Limpiar huecos vacíos (<em>empty slots</em>) de arreglos dispersos al generar un nuevo arreglo.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.flat(depth)</code>, JavaScript crea un nuevo arreglo y recorre los elementos de{" "}
          <code>arr</code>. Si un elemento es un arreglo y <code>depth &gt; 0</code>, recorre sus elementos
          aplicando <code>depth - 1</code>; si no lo es (o si <code>depth &lt;= 0</code>), copia el elemento al
          nuevo arreglo. Las posiciones vacías (<em>empty slots</em>) se omiten. El arreglo original permanece
          intacto.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="ft-param-list">
              <li>
                <code>depth</code> <strong>(opcional, por defecto 1)</strong>: nivel de profundidad que determina
                cuántos niveles de subarreglos anidados se deben aplanar. Si vale <code>0</code> o menos, no aplana.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo aplanado)</p>
            <p className="param-note">
              Un <strong>nuevo arreglo</strong> con los subelementos desplegados hasta <code>depth</code>;{" "}
              <strong>no muta</strong> el arreglo original.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="ft-subblock">
          <h3 className="ft-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un arreglo origen (anidado o con huecos) y variá <code>depth</code> para ver cómo cambia el
            nuevo arreglo resultante y cuántos huecos se eliminan.
          </p>
          <ArrayFlatSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de niveles */}
        <div className="ft-subblock">
          <h3 className="ft-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de niveles de anidamiento</h3>
          <p className="muted">
            Seguí el recorrido de <code>.flat(1)</code> y compará cómo actúa cada valor de <code>depth</code> sobre
            los niveles de anidamiento.
          </p>
          <ArrayFlatExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Profundidad por defecto (1 nivel)</h4>
            <CodeBlock code={`const arr = [1, [2, 3], [4, [5]]];\narr.flat();\n// → [1, 2, 3, 4, [5]]`} />
          </div>
          <div className="example-item">
            <h4>2. Profundidad específica (depth = 2)</h4>
            <CodeBlock code={`const arr = [1, [2, [3, [4]]]];\narr.flat(2);\n// → [1, 2, 3, [4]]`} />
          </div>
          <div className="example-item">
            <h4>3. Aplanar toda la profundidad con Infinity</h4>
            <CodeBlock code={`const arr = [1, [2, [3, [4]]]];\narr.flat(Infinity);\n// → [1, 2, 3, 4]`} />
          </div>
          <div className="example-item">
            <h4>4. Eliminación de huecos (empty slots)</h4>
            <CodeBlock code={`const sparse = [1, , [2, , 3]];\nsparse.flat();\n// → [1, 2, 3]`} />
          </div>
          <div className="example-item">
            <h4>5. Con depth = 0</h4>
            <CodeBlock code={`const arr = [1, [2, 3]];\narr.flat(0);\n// → [1, [2, 3]] (copia superficial)`} />
          </div>
          <div className="example-item">
            <h4>6. Copia superficial de objetos internos</h4>
            <CodeBlock code={`const items = [[{ id: 1 }], [{ id: 2 }]];\nconst flatItems = items.flat();\nflatItems[0].id = 99; // afecta a items[0][0].id`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que flat() aplana todo sin pasar Infinity</strong>
              Por defecto <code>depth</code> es <code>1</code>; si hay 3 niveles y no pasás <code>depth</code> o{" "}
              <code>Infinity</code>, quedará anidamiento pendiente.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que muta el arreglo original</strong>
              <code>flat()</code> no muta el arreglo sobre el que se llama; retorna un <strong>nuevo arreglo</strong>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que elimina huecos (empty slots)</strong>
              Las ranuras vacías dentro del arreglo o de subarreglos aplanados se descartan en el resultado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar una copia profunda (deep copy) de objetos</strong>
              Los objetos dentro del arreglo mantienen su referencia original.
            </div>
          </div>
        </div>

        <ArrayFlatChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Consolidar listas anidadas:</strong> reunir grupos de resultados o
            colecciones en una única lista plana para recorrer o filtrar.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Normalizar estructuras con profundidad variable:</strong> usar{" "}
            <code>flat(Infinity)</code> cuando el anidamiento puede tener múltiples niveles.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Depurar arreglos con huecos:</strong> limpiar espacios vacíos al
            convertir un arreglo disperso en uno denso.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>flat()</code> con <code>flatMap()</code>, <code>concat()</code>,{" "}
          <code>reduce()</code> y la sintaxis spread <code>[...arr]</code>. <strong>Hacé clic en cualquier nodo</strong>{" "}
          para inspeccionar su ficha.
        </p>

        <ArrayFlatConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método flatMap():</strong> aplica una función de mapeo y luego aplana el resultado en{" "}
            <strong>1 nivel</strong>.
          </p>
          <p>
            <strong>Método concat():</strong> une arreglos o valores en un nuevo arreglo, sin aplanar subniveles
            internos del arreglo base.
          </p>
          <p>
            <strong>Sintaxis spread ([...arr]):</strong> crea una copia superficial sin aplanar subarreglos
            anidados.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Layers size={20} className="analogy-icon" />
          <p>
            <code>flat()</code> es como <strong>abrir cajas dentro de una caja grande y vaciar su contenido en una sola bandeja plana</strong> hasta la cantidad de niveles de cajas que indiques con <code>depth</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/flat"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.flat()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2019 (ES10) — Array.prototype.flat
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
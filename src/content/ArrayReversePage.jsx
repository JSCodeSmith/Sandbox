import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, ArrowLeftRight, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayReversePage.css";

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
function ReverseFlowNode({ data }) {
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

function ReverseConceptNode({ data }) {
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

const nodeTypes = { revFlow: ReverseFlowNode, revConcept: ReverseConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  { id: "p1", label: "[1, 2, 3, 4] (par)", items: [1, 2, 3, 4] },
  { id: "p2", label: '["A", "B", "C", "D", "E"] (impar)', items: ["A", "B", "C", "D", "E"] },
  { id: "p3", label: "[10, 20] (2 elems)", items: [10, 20] },
  { id: "p4", label: "[] (vacío)", items: [] },
];

function buildSwapSnapshots(source) {
  const arr = [...source];
  const snaps = [
    {
      arr: [...arr],
      left: 0,
      right: arr.length - 1,
      swapNum: 0,
      desc:
        arr.length <= 1
          ? "Con 0 o 1 elemento el orden ya es idéntico; se retorna el mismo arreglo."
          : `Listo para intercambiar simétricamente: [0] ↔ [${arr.length - 1}].`,
    },
  ];

  let l = 0;
  let r = arr.length - 1;
  let stepCount = 0;

  while (l < r) {
    stepCount += 1;
    const tmp = arr[l];
    arr[l] = arr[r];
    arr[r] = tmp;
    snaps.push({
      arr: [...arr],
      left: l,
      right: r,
      swapNum: stepCount,
      desc: `Intercambio #${stepCount}: se permutaron [${l}] (${fmt(tmp)}) y [${r}] (${fmt(arr[l])}).`,
    });
    l += 1;
    r -= 1;
  }

  return snaps;
}

function ReverseSimulator() {
  const [presetId, setPresetId] = useState("p1");
  const [baseItems, setBaseItems] = useState([1, 2, 3, 4]);
  const [snapIdx, setSnapIdx] = useState(0);
  const [status, setStatus] = useState("idle"); // idle | running | stepping | done
  const timerRef = useRef(null);

  const snaps = buildSwapSnapshots(baseItems);
  const totalSwaps = Math.max(0, snaps.length - 1);
  const currentSnap = snaps[Math.min(snapIdx, snaps.length - 1)];

  const stopTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const resetTo = (nextItems, nextId = presetId) => {
    stopTimer();
    setPresetId(nextId);
    setBaseItems(nextItems);
    setSnapIdx(0);
    setStatus("idle");
  };

  const stepOnce = () => {
    if (status === "done") return;
    stopTimer();
    if (totalSwaps === 0) {
      setSnapIdx(0);
      setStatus("done");
      return;
    }
    const nextIdx = snapIdx + 1;
    setSnapIdx(nextIdx);
    setStatus(nextIdx >= totalSwaps ? "done" : "stepping");
  };

  const runAuto = () => {
    if (status === "running") return;
    if (totalSwaps === 0) {
      setSnapIdx(0);
      setStatus("done");
      return;
    }
    let start = 1;
    if (status === "stepping" && snapIdx > 0 && snapIdx < totalSwaps) {
      start = snapIdx + 1;
    } else {
      setSnapIdx(0);
    }
    setStatus("running");

    const tick = (idx) => {
      setSnapIdx(idx);
      if (idx >= totalSwaps) {
        setStatus("done");
        return;
      }
      timerRef.current = setTimeout(() => tick(idx + 1), 650);
    };
    tick(start);
  };

  const finished = status === "done";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="rev-presets">
          <span className="rev-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`rev-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => resetTo(p.items, p.id)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Celdas con intercambio de extremos */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo mutado in-place ({currentSnap.arr.length} elementos · misma referencia)
          </div>

          <div className="sim-array rev-array">
            {currentSnap.arr.map((el, i) => {
              const isLeft = totalSwaps > 0 && snapIdx > 0 && i === currentSnap.left;
              const isRight = totalSwaps > 0 && snapIdx > 0 && i === currentSnap.right;
              const isSwapped = isLeft || isRight;

              return (
                <motion.div
                  key={`${presetId}-${i}-${fmt(el)}`}
                  className={`sim-cell rev-cell ${isSwapped ? "rev-swapped" : finished ? "rev-done" : ""}`}
                  animate={isSwapped ? { scale: [1, 1.1, 1.04], y: -4 } : { scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isLeft && <span className="rev-badge left">L [{i}]</span>}
                  {isRight && <span className="rev-badge right">R [{i}]</span>}
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value rev-cell-val">{el}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="rev-trace-line">{currentSnap.desc}</div>
        </div>

        {/* Bloque de retorno */}
        <div className={`rev-return ${finished ? "has" : ""}`}>
          <div className="rev-return-label">📤 Arreglo retornado por reverse() (misma referencia)</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${finished}-${currentSnap.arr.join(",")}`}
              className="rev-return-value"
              initial={{ opacity: 0, y: -10, scale: 0.92 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              [{currentSnap.arr.map(fmt).join(", ")}]
            </motion.div>
          </AnimatePresence>
          <div className="rev-return-type">
            res === arr → true · length: {currentSnap.arr.length} (sin cambios)
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Invirtiendo…" : "Ejecutar de corrido"}
          </button>
          <button
            className="sim-btn-ghost"
            onClick={stepOnce}
            disabled={status === "running" || finished}
          >
            <SkipForward size={14} /> Paso a paso
          </button>
          <button className="sim-btn-ghost" onClick={() => resetTo(baseItems, presetId)}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">intercambios</span>
          <motion.span
            key={currentSnap.swapNum}
            className="state-value accent"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {currentSnap.swapNum} / {totalSwaps}
          </motion.span>
          <span className="state-desc">
            Permuta extremos acercándose hacia el centro.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">longitud (length)</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            {currentSnap.arr.length} (FIJA)
          </span>
          <span className="state-desc">
            Nunca agrega ni elimina elementos.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">referencia</span>
          <span className="state-value" style={{ color: "#fbbf24", fontSize: 14 }}>
            MISMO ARRAY
          </span>
          <span className="state-desc">
            Muta <em>in-place</em> y retorna esa misma referencia.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge rev-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 INVIRTIENDO"}
            {status === "done" && "🟢 INVERTIDO"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo para invertir."}
            {(status === "running" || status === "stepping") && "Intercambiando elementos simétricos…"}
            {status === "done" && "Orden invertido in-place."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + INVERSIÓN
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · punteros", line: "let left = 0, right = arr.length - 1; // extremos del arreglo" },
  { tag: "paso 2 · permutar", line: "while (left < right) { swap(arr, left++, right--); }" },
  { tag: "paso 3 · mutar in-place", line: "// modifica `arr` directamente sin copiar el arreglo" },
  { tag: "paso 4 · salida única", line: "// retorna el mismo `arr` invertido (res === arr)" },
];

function ReverseExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "outSame"];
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
      type: "revFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · EXTREMOS",
        title: "left = 0 · right = 3",
        desc: "en ['a', 'b', 'c', 'd']",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "revFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · PERMUTAR",
        title: "[0]↔[3] y luego [1]↔[2]",
        desc: "avanza hacia el centro",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "revFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · IN-PLACE",
        title: "Muta el mismo Array",
        desc: "['d', 'c', 'b', 'a']",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outSame",
      type: "revFlow",
      position: { x: 165, y: 405 },
      data: {
        tag: "SALIDA · MISMA REF.",
        title: "return arr invertido",
        desc: "res === arr · length = 4",
        color: "#4ade80",
        state: stateOf("outSame"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3", ""],
    ["s3", "outSame", "retorna mismo arr"],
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
        <span className="rev-flow-expr">
          <code>[&quot;a&quot;, &quot;b&quot;, &quot;c&quot;, &quot;d&quot;].reverse()</code>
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
          <div className="exec-code-header">🖥️ Pasos de inversión in-place</div>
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

          {/* Esquema visual de inversión */}
          <div className="rev-swap-strip">
            <div className="rev-swap-title">↔️ Simetría de índices en [&quot;a&quot;, &quot;b&quot;, &quot;c&quot;, &quot;d&quot;]</div>
            <div className="rev-swap-pairs">
              <span className="rev-pair-pill">[0] &quot;a&quot; ↔ [3] &quot;d&quot;</span>
              <span className="rev-pair-pill">[1] &quot;b&quot; ↔ [2] &quot;c&quot;</span>
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver los pasos de inversión"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && '✅ arr mutado a ["d", "c", "b", "a"] y retornado (res === arr)'}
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
    code: `const orig = [1, 2, 3, 4];\nconst res = orig.reverse();\nconsole.log(orig, res === orig);`,
    question: "⚠️ Caso trampa: ¿qué imprime `orig` y `res === orig`?",
    hint: "`reverse()` muta el arreglo original in-place y devuelve esa misma referencia.",
    options: [
      { text: "[4, 3, 2, 1]   ·   true", correct: true, feedback: "✅ `orig` queda invertido ([4, 3, 2, 1]) y `res === orig` es `true`." },
      { text: "[4, 3, 2, 1]   ·   false", correct: false, feedback: "❌ No crea una copia nueva; devuelve el mismo arreglo mutado." },
      { text: "[1, 2, 3, 4]   ·   true", correct: false, feedback: "❌ `reverse()` sí modifica el orden de `orig`." },
      { text: "[1, 2, 3, 4]   ·   false", correct: false, feedback: "❌ Muta `orig` y retorna la misma referencia." },
    ],
    explanation: "`Array.prototype.reverse()` muta el arreglo original y retorna la misma referencia.",
  },
  {
    code: `const letras = ["x", "y", "z"];\nconsole.log(letras.reverse());`,
    question: "¿Qué devuelve `[\"x\", \"y\", \"z\"].reverse()`?",
    hint: "El último elemento pasa a ser el primero y el primero pasa a ser el último.",
    options: [
      { text: '["z", "y", "x"]', correct: true, feedback: '✅ Invierte el orden de los elementos: ["z", "y", "x"].' },
      { text: '["x", "y", "z"]', correct: false, feedback: "❌ Invierte los elementos del arreglo." },
      { text: '"zyx"', correct: false, feedback: "❌ `reverse()` sobre un Array devuelve un Array, no un string." },
      { text: '["z", "x", "y"]', correct: false, feedback: "❌ Invierte todo el arreglo, no solo el primer elemento." },
    ],
    explanation: "`reverse()` invierte el orden de todos los elementos del arreglo in-place.",
  },
  {
    code: `const nums = [10, 2, 1];\nconsole.log(nums.reverse());`,
    question: "⚠️ Caso trampa: ¿`reverse()` ordena numéricamente de menor a mayor o solo invierte el orden actual?",
    hint: "`reverse()` NO compara valores ni ordena; simplemente invierte las posiciones actuales del arreglo.",
    options: [
      { text: "[1, 2, 10] (solo invierte el orden actual)", correct: true, feedback: "✅ `reverse()` no ordena por valor: [10, 2, 1] invertido es [1, 2, 10]." },
      { text: "[1, 2, 10] (ordenado de menor a mayor)", correct: false, feedback: "❌ Coincide el resultado en este ejemplo, pero el motivo es invertir [10, 2, 1], no ordenar." },
      { text: "[10, 2, 1] (no hace nada)", correct: false, feedback: "❌ Sí invierte el orden de los elementos." },
      { text: "[2, 1, 10]", correct: false, feedback: "❌ El último elemento (1) pasa al índice 0." },
    ],
    explanation: "`reverse()` solo invierte el orden de los elementos; para ordenar se usa `sort()` o `toSorted()`.",
  },
  {
    code: `const vacio = [];\nconsole.log(vacio.reverse());`,
    question: "¿Qué devuelve `[].reverse()` sobre un arreglo vacío?",
    hint: "Un arreglo vacío no tiene elementos que permutar y devuelve [].",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sobre un arreglo vacío, devuelve el arreglo vacío [] ." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el arreglo [], no undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve []." },
      { text: "TypeError", correct: false, feedback: "❌ Es totalmente válido en arreglos vacíos." },
    ],
    explanation: "`[].reverse()` devuelve el mismo arreglo vacío `[]`.",
  },
  {
    code: `const uno = ["solo"];\nconsole.log(uno.reverse(), uno.length);`,
    question: "¿Qué devuelve `[\"solo\"].reverse()` y cuál es su `length`?",
    hint: "Con un solo elemento, el orden invertido es igual y `length` sigue siendo 1.",
    options: [
      { text: '["solo"]   ·   1', correct: true, feedback: '✅ Conserva ["solo"] y su longitud sigue siendo 1.' },
      { text: '["solo"]   ·   0', correct: false, feedback: "❌ La longitud sigue siendo 1." },
      { text: "[]   ·   0", correct: false, feedback: "❌ No vacía el arreglo." },
      { text: "undefined   ·   1", correct: false, feedback: "❌ Retorna el arreglo con el elemento." },
    ],
    explanation: "Con 0 o 1 elemento, `reverse()` no altera la longitud ni los elementos.",
  },
  {
    code: `const orig = [1, 2, 3];\nconst segura = [...orig].reverse();\nconsole.log(orig, segura);`,
    question: "¿Por qué suele escribirse `[...orig].reverse()` en código inmutable?",
    hint: "Clonar con `[...orig]` evita mutar `orig` al llamar a `reverse()`.",
    options: [
      { text: "Para invertir una copia sin mutar `orig` ([1, 2, 3] y [3, 2, 1])", correct: true, feedback: "✅ `[...orig]` crea un arreglo nuevo antes de `reverse()`, dejando `orig` intacto." },
      { text: "Porque `orig.reverse()` lanza error sin spread", correct: false, feedback: "❌ `orig.reverse()` funciona directo, pero muta `orig`." },
      { text: "Para convertir `orig` en un string", correct: false, feedback: "❌ Ambos siguen siendo Arrays." },
      { text: "Para eliminar el último elemento", correct: false, feedback: "❌ No elimina elementos." },
    ],
    explanation: "Clonar previamente (por ejemplo con `[...orig]`) o usar `toReversed()` evita mutar el arreglo original.",
  },
  {
    code: `const arr = ["a", "b", "c", "d"];\narr.reverse();\nconsole.log(arr.length);`,
    question: "¿Cambia `arr.length` al ejecutar `reverse()`?",
    hint: "`reverse()` permuta posiciones dentro del mismo arreglo sin agregar ni quitar elementos.",
    options: [
      { text: "No, sigue siendo 4", correct: true, feedback: "✅ `reverse()` no modifica la cantidad de elementos; `arr.length` sigue siendo 4." },
      { text: "Sí, pasa a 0", correct: false, feedback: "❌ No vacía el arreglo." },
      { text: "Sí, pasa a 8", correct: false, feedback: "❌ No duplica elementos." },
      { text: "Pasa a undefined", correct: false, feedback: "❌ Todo arreglo mantiene su `length` numérica." },
    ],
    explanation: "`reverse()` mantiene constante la propiedad `length` del arreglo.",
  },
  {
    code: `const orig = [1, 2, 3];\nconst revCopy = orig.toReversed();\nconsole.log(orig, revCopy);`,
    question: "⚠️ Caso trampa: ¿en qué se diferencia `orig.toReversed()` de `orig.reverse()`?",
    hint: "`toReversed()` (ES2023) devuelve un nuevo arreglo invertido sin mutar `orig`; `reverse()` muta `orig`.",
    options: [
      { text: "`orig` sigue [1, 2, 3] y `revCopy` es [3, 2, 1]", correct: true, feedback: "✅ `toReversed()` es la versión no mutadora de `reverse()`." },
      { text: "Muta `orig` igual que `reverse()`", correct: false, feedback: "❌ Precisamente `toReversed()` evita mutar `orig`." },
      { text: "Devuelve un booleano", correct: false, feedback: "❌ Devuelve un nuevo Array." },
      { text: "No existe en JavaScript", correct: false, feedback: "❌ Es un método estándar de ES2023 en Array.prototype." },
    ],
    explanation: "`toReversed()` devuelve un nuevo arreglo invertido sin mutar el original, mientras que `reverse()` muta *in-place*.",
  },
  {
    code: `const arr = ["hola", "mundo"];\nconst texto = arr.reverse().join(" ");\nconsole.log(texto);`,
    question: "¿Qué devuelve `[\"hola\", \"mundo\"].reverse().join(\" \")`?",
    hint: "`reverse()` invierte a `[\"mundo\", \"hola\"]` y luego `join(\" \")` une con un espacio.",
    options: [
      { text: '"mundo hola"', correct: true, feedback: '✅ Primero invierte a ["mundo", "hola"] y luego join(" ") produce "mundo hola".' },
      { text: '"hola mundo"', correct: false, feedback: "❌ Primero se invierte el orden antes de unir." },
      { text: '"odnum aloh"', correct: false, feedback: "❌ `reverse()` invierte elementos del arreglo, no caracteres dentro de cada string." },
      { text: '"mundo,hola"', correct: false, feedback: '❌ Se pasó " " (espacio) como separador a join().' },
    ],
    explanation: "`reverse()` reordena los elementos del arreglo y `join(\" \")` los concatena en una cadena.",
  },
  {
    code: `const nums = [5, 10, 15];\nconsole.log(nums.reverse()[0]);`,
    question: "¿Qué imprime `nums.reverse()[0]`?",
    hint: "`reverse()` devuelve el arreglo invertido `[15, 10, 5]`, y `[0]` lee su primer elemento.",
    options: [
      { text: "15", correct: true, feedback: "✅ Tras invertir queda [15, 10, 5], cuyo índice 0 es 15." },
      { text: "5", correct: false, feedback: "❌ 5 pasa al último índice (2)." },
      { text: "10", correct: false, feedback: "❌ 10 queda en el índice 1." },
      { text: "undefined", correct: false, feedback: "❌ El índice 0 contiene 15." },
    ],
    explanation: "Como `reverse()` devuelve el arreglo mutado, podés encadenar acceso por índice o métodos directamente.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás reverse() al 100%: mutación in-place, misma referencia y diferencia con toReversed()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá que `reverse()` muta el arreglo y no ordena por valor, y reintentá." };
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

function ReverseChallenge() {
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
  reverseMethod: {
    emoji: "🔄",
    title: "reverse()",
    desc: "invierte elementos MUTANDO in-place",
    code: `const arr = [1, 2, 3];\narr.reverse(); // muta arr → [3, 2, 1] y retorna arr`,
    role: "Núcleo de esta página: invierte el orden de los elementos de un arreglo in-place (sin copiar ni cambiar length) y devuelve la misma referencia.",
    muta: "SÍ (in-place)",
    retorno: "Mismo Array",
    cambiaLength: "NO",
    uso: "Invertir orden in-place",
  },
  toReversedMethod: {
    emoji: "🪞",
    title: "toReversed()",
    desc: "invierte SIN mutar en un NUEVO Array",
    code: `const arr = [1, 2, 3];\nconst copy = arr.toReversed();\n// copy → [3, 2, 1] · arr sigue [1, 2, 3]`,
    role: "Alternativa inmutable (ES2023): toReversed() devuelve un nuevo arreglo con los elementos invertidos sin mutar el arreglo original.",
    muta: "NO (nuevo Array)",
    retorno: "Nuevo Array",
    cambiaLength: "NO (en copia)",
    uso: "Invertir sin mutar",
  },
  sortMethod: {
    emoji: "↕️",
    title: "sort(compareFn)",
    desc: "ordena por criterio (no solo invierte)",
    code: `const nums = [10, 2, 1];\nnums.sort((a, b) => b - a); // [10, 2, 1]`,
    role: "Ordenamiento con criterio: sort() reordena según comparación (por defecto UTF-16); reverse() solo invierte el orden actual sin comparar.",
    muta: "SÍ (in-place)",
    retorno: "Mismo Array",
    cambiaLength: "NO",
    uso: "Ordenar según criterio",
  },
  spreadReverse: {
    emoji: "✨",
    title: "[...arr].reverse()",
    desc: "clona y luego invierte la copia",
    code: `const arr = ["a", "b", "c"];\nconst inv = [...arr].reverse();\n// inv → ["c", "b", "a"] · arr sigue intacto`,
    role: "Patrón de copia previa: crear un arreglo nuevo con spread y aplicar reverse() invierte solo la copia y protege el original.",
    muta: "NO en original",
    retorno: "Nuevo Array",
    cambiaLength: "NO",
    uso: "Copia manual + reverse()",
  },
  joinMethod: {
    emoji: "🧵",
    title: "join(separator)",
    desc: "une elementos en un string",
    code: `["c", "b", "a"].join("-"); // "c-b-a"`,
    role: "Unión textual: join() concatena los elementos de un arreglo en un string; suele encadenarse tras reverse() para formar texto inverso por elementos.",
    muta: "NO",
    retorno: "string",
    cambiaLength: "No aplica",
    uso: "Convertir a string unido",
  },
};

function ReverseConceptMap() {
  const [selected, setSelected] = useState("reverseMethod");

  const base = [
    { id: "reverseMethod", position: { x: 330, y: 185 } },
    { id: "toReversedMethod", position: { x: 30, y: 20 } },
    { id: "sortMethod", position: { x: 620, y: 20 } },
    { id: "spreadReverse", position: { x: 30, y: 350 } },
    { id: "joinMethod", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "revConcept",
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
      id: "e-rev-torev",
      source: "reverseMethod",
      sourceHandle: "l",
      target: "toReversedMethod",
      targetHandle: "b",
      label: "muta vs. copia inmutable",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-rev-sort",
      source: "reverseMethod",
      sourceHandle: "r",
      target: "sortMethod",
      targetHandle: "b",
      label: "invierte vs. ordena criterio",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-rev-spread",
      source: "reverseMethod",
      sourceHandle: "l",
      target: "spreadReverse",
      targetHandle: "t",
      label: "in-place vs. clonar primero",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-rev-join",
      source: "reverseMethod",
      sourceHandle: "r",
      target: "joinMethod",
      targetHandle: "t",
      label: "Array invertido → string",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="rev-concept">
      <div className="rev-concept-flow">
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

      <div className="rev-detail">
        <div className="rev-detail-header">
          <span className="rev-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="rev-detail-title">{info.title}</h3>
            <p className="rev-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="rev-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="rev-meta-grid">
          {[
            ["Muta", info.muta],
            ["Retorno", info.retorno],
            ["Cambia length", info.cambiaLength],
            ["Uso", info.uso],
          ].map(([k, v]) => (
            <div key={k} className="rev-meta-item">
              <span className="rev-meta-label">{k}</span>
              <span className="rev-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="rev-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-reverse") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-reverse", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.reverse() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayReversePage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔄</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">reverse()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.reverse()</code> es un método <strong>mutador</strong> que invierte el orden de los
          elementos de un arreglo <em>in-place</em> (el primer elemento pasa a ser el último y el último pasa a ser
          el primero) y devuelve una referencia al <strong>mismo arreglo</strong> ya invertido.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Presente desde ES1, es el método estándar de <code>Array.prototype</code> para invertir el orden de las
          posiciones de un arreglo directamente sobre la instancia original. No toma parámetros ni evalúa criterios
          de ordenación: simplemente permuta los elementos de un extremo al otro y retorna el mismo arreglo.
        </p>
        <CodeBlock
          code={`const pasos = ["paso 1", "paso 2", "paso 3"];\nconst ref = pasos.reverse();\n// pasos → ["paso 3", "paso 2", "paso 1"]\n// ref === pasos → true`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Invertir el orden de una secuencia de elementos (de más reciente a más antiguo, o viceversa) <em>in-place</em>.</li>
          <li>Preparar una lista antes de unirla o consumirla en orden inverso.</li>
          <li>Reordenar elementos directamente sobre un arreglo mutable sin crear copias intermedias.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.reverse()</code>, el motor intercambia pares de elementos simétricos desde los
          extremos hacia el centro (índice <code>0</code> con <code>length - 1</code>, <code>1</code> con{" "}
          <code>length - 2</code>, y así sucesivamente mientras el índice izquierdo sea menor que el derecho).
          Modifica el arreglo original <em>in-place</em> sin cambiar su <code>length</code> y devuelve esa misma
          referencia.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="rev-param-list">
              <li>
                No recibe parámetros. Invierte el orden de todos los elementos existentes en el arreglo{" "}
                <em>in-place</em>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (el mismo arreglo mutado)</p>
            <p className="param-note">
              Devuelve una referencia al <strong>mismo arreglo</strong> con sus elementos en orden inverso; su{" "}
              <code>length</code> no cambia.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="rev-subblock">
          <h3 className="rev-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un preset y ejecutá <strong>de corrido</strong> o <strong>paso a paso</strong> para ver cómo{" "}
            <code>reverse()</code> permuta los extremos hacia el centro mutando el arreglo <em>in-place</em> y
            conservando su <code>length</code>.
          </p>
          <ReverseSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de inversión */}
        <div className="rev-subblock">
          <h3 className="rev-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de inversión</h3>
          <p className="muted">
            Observá los pasos de permutación de extremos y cómo <code>reverse()</code> muta el arreglo y retorna su
            misma referencia.
          </p>
          <ReverseExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Inversión básica de un arreglo</h4>
            <CodeBlock code={`const nums = [1, 2, 3, 4];\nnums.reverse();\n// → [4, 3, 2, 1]`} />
          </div>
          <div className="example-item">
            <h4>2. Muta el original y devuelve la misma referencia</h4>
            <CodeBlock code={`const arr = ["a", "b", "c"];\nconst returned = arr.reverse();\n// arr      → ["c", "b", "a"]\n// returned → ["c", "b", "a"]\n// returned === arr → true`} />
          </div>
          <div className="example-item">
            <h4>3. Arreglo vacío y arreglo de un elemento</h4>
            <CodeBlock code={`[].reverse();       // []\n["uno"].reverse(); // ["uno"]`} />

          </div>
          <div className="example-item">
            <h4>4. Invertir sin mutar el original (copia previa)</h4>
            <CodeBlock code={`const orig = [10, 20, 30];\nconst copiaInvertida = [...orig].reverse();\n// orig           → [10, 20, 30]\n// copiaInvertida → [30, 20, 10]`} />
          </div>
          <div className="example-item">
            <h4>5. Encadenar con join()</h4>
            <CodeBlock code={`const palabras = ["JS", "es", "genial"];\nconst frase = palabras.reverse().join(" ");\n// frase → "genial es JS"`} />
          </div>
          <div className="example-item">
            <h4>6. No ordena valores numéricos</h4>
            <CodeBlock code={`const desorden = [10, 2, 1];\ndesorden.reverse(); // [1, 2, 10] (solo invierte posiciones)`} />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que reverse() devuelve un arreglo nuevo sin mutar</strong>
              <code>reverse()</code> modifica el arreglo original <em>in-place</em> y retorna esa misma referencia.
              Si necesitás conservar el original, usá <code>toReversed()</code> o cloná antes (
              <code>[...arr].reverse()</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir reverse() con ordenar (sort())</strong>
              <code>reverse()</code> no compara elementos ni ordena de mayor a menor o menor a mayor; solo invierte el
              orden actual de los índices.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que cambie length</strong>
              <code>reverse()</code> permuta elementos existentes sin agregar ni quitar posiciones;{" "}
              <code>length</code> permanece igual.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que invierte los caracteres dentro de cada string</strong>
              <code>reverse()</code> invierte el orden de los <strong>elementos del arreglo</strong>, no el texto
              interno de cada elemento.
            </div>
          </div>
        </div>

        <ReverseChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Mostrar cronología inversa:</strong> invertir una lista ordenada de
            forma ascendente para mostrar lo más reciente primero.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Reordenar colas o pilas locales:</strong> invertir el sentido de
            procesamiento de un arreglo mutable.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Inversión inmutable con copia previa:</strong> combinar{" "}
            <code>[...arr].reverse()</code> o <code>toReversed()</code> cuando el arreglo original no debe
            alterarse.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>reverse()</code> con <code>toReversed()</code>, <code>sort()</code>,{" "}
          <code>[...arr].reverse()</code> y <code>join()</code>. <strong>Hacé clic en cualquier nodo</strong> para
          inspeccionar su ficha.
        </p>

        <ReverseConceptMap />

        <div className="map-notes">
          <p>
            <strong>Método toReversed():</strong> invierte los elementos devolviendo un <strong>nuevo arreglo</strong>{" "}
            sin mutar el original; <code>reverse()</code> muta el arreglo <em>in-place</em>.
          </p>
          <p>
            <strong>Método sort():</strong> reordena elementos según un criterio de comparación;{" "}
            <code>reverse()</code> solo invierte el orden actual sin comparar valores.
          </p>
          <p>
            <strong>Copia previa ([...arr].reverse()):</strong> clona el arreglo antes de invertirlo para no mutar
            el original.
          </p>
          <p>
            <strong>Método join():</strong> une los elementos del arreglo en un <code>string</code>; suele usarse
            después de <code>reverse()</code>.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <ArrowLeftRight size={20} className="analogy-icon" />
          <p>
            <code>reverse()</code> es como <strong>dar vuelta de punta a punta una fila de fichas sobre la misma mesa</strong>: la primera ficha pasa al final y la última al principio, intercambiando simétricamente desde los extremos hacia el centro sobre la misma fila.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/reverse"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.reverse()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript — Array.prototype.reverse (ES1)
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
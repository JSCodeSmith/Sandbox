import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Filter, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Info,
} from "lucide-react";
import "./ArrayFilterPage.css";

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
function FilterFlowNode({ data }) {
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

function FilterConceptNode({ data }) {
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

const nodeTypes = { fltFlow: FilterFlowNode, fltConcept: FilterConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "gt10",
    label: "n > 10",
    expr: "n > 10",
    items: [4, 15, 8, 22, 3, 30],
    display: (x) => String(x),
  },
  {
    id: "activo",
    label: "item.activo === true",
    expr: "item.activo === true",
    items: [
      { id: 1, activo: true },
      { id: 2, activo: false },
      { id: 3, activo: true },
      { id: 4, activo: false },
    ],
    display: (x) => `{id:${x.id}, activo:${x.activo}}`,
  },
  {
    id: "pares",
    label: "n % 2 === 0",
    expr: "n % 2 === 0",
    items: [1, 2, 3, 4, 5, 6],
    display: (x) => String(x),
  },
  {
    id: "none",
    label: "n > 999 (ninguno → [])",
    expr: "n > 999",
    items: [10, 25, 50, 80],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, index, array) {
  const fn = new Function(
    "el",
    "item",
    "n",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  return fn(el, el, el, index, array);
}

function FilterSimulator() {
  const [presetId, setPresetId] = useState("gt10");
  const [customExpr, setCustomExpr] = useState("n > 10");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, passed, value }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | done
  const timerRef = useRef(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const items = preset.items;

  const stopTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const reset = (nextExpr = customExpr) => {
    stopTimer();
    setCursor(-1);
    setHistory([]);
    setStatus("idle");
    setExprError("");
    setCustomExpr(nextExpr);
  };

  const selectPreset = (p) => {
    stopTimer();
    setPresetId(p.id);
    setCustomExpr(p.expr);
    setCursor(-1);
    setHistory([]);
    setStatus("idle");
    setExprError("");
  };

  const evaluateAt = (idx) => {
    if (idx >= items.length) {
      setStatus("done");
      return "done";
    }

    let passed = false;
    try {
      passed = evalPredicate(customExpr, items[idx], idx, items);
      setExprError("");
    } catch (err) {
      setExprError(`Error en predicado: ${err.message}`);
      setStatus("idle");
      return "error";
    }

    setCursor(idx);
    setHistory((prev) => [...prev, { index: idx, passed, value: items[idx] }]);

    if (idx === items.length - 1) {
      setStatus("done");
      return "done";
    }
    return "continue";
  };

  const stepOnce = () => {
    if (status === "done" || items.length === 0) {
      if (items.length === 0) setStatus("done");
      return;
    }
    stopTimer();
    const nextIdx = history.length;
    const res = evaluateAt(nextIdx);
    if (res === "continue") {
      setStatus("stepping");
    }
  };

  const runAuto = () => {
    if (status === "running") return;
    if (items.length === 0) {
      setStatus("done");
      return;
    }
    let startIdx = history.length;
    if (status === "done") {
      setCursor(-1);
      setHistory([]);
      startIdx = 0;
    }
    setStatus("running");

    const tick = (idx) => {
      const res = evaluateAt(idx);
      if (res === "continue") {
        timerRef.current = setTimeout(() => tick(idx + 1), 550);
      }
    };
    tick(startIdx);
  };

  const accepted = history.filter((h) => h.passed).map((h) => h.value);
  const finished = status === "done";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="flt-presets">
          <span className="flt-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`flt-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Predicado editable */}
        <div className="flt-expr-bar">
          <span className="flt-expr-prefix">callbackFn = (el, index) =&gt;</span>
          <input
            className="sim-input flt-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder='Ej: n > 10, item.activo === true, n % 2 === 0'
          />
        </div>
        {exprError && <div className="flt-expr-error">⚠️ {exprError}</div>}

        {/* Arreglo original */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (intacto · length = {items.length})
          </div>
          <div className="sim-array flt-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i && !finished;
              const isPassed = visit?.passed === true;
              const isFilteredOut = visit?.passed === false;

              let cellCls = "sim-cell flt-cell";
              if (isCurrent) cellCls += " flt-evaluating";
              if (isPassed) cellCls += " flt-passed";
              if (isFilteredOut) cellCls += " flt-rejected";

              return (
                <motion.div
                  key={`${presetId}-${i}`}
                  className={cellCls}
                  animate={
                    isPassed
                      ? { scale: [1, 1.08, 1.02], y: -3 }
                      : isCurrent
                        ? { scale: 1.05 }
                        : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isPassed && <span className="flt-cell-badge pass">✓ PASA</span>}
                  {isFilteredOut && <span className="flt-cell-badge reject">✗ descartado</span>}
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value flt-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="flt-trace-line">
            {history.length === 0 && (
              <>
                <code>filter()</code> recorre <strong>todos</strong> los elementos de <code>[0]</code> a{" "}
                <code>[{Math.max(0, items.length - 1)}]</code> sin detenerse en la primera coincidencia.
              </>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> →{" "}
                {history[history.length - 1].passed ? (
                  <strong className="flt-txt-pass">truthy (se incluye en el nuevo arreglo)</strong>
                ) : (
                  <strong className="flt-txt-reject">falsy (se descarta)</strong>
                )}{" "}
                · continúa a <code>[{cursor + 1}]</code>.
              </>
            )}
            {finished && (
              <>
                Recorrido completo ({history.length} evaluaciones): nuevo arreglo con{" "}
                <strong className="flt-txt-pass">{accepted.length}</strong>{" "}
                {accepted.length === 1 ? "elemento" : "elementos"}. El arreglo original sigue intacto.
              </>
            )}
          </div>
        </div>

        {/* Nuevo arreglo filtrado */}
        <div className={`flt-result-box ${finished ? "ready" : ""}`}>
          <div className="flt-result-label">
            📤 Nuevo arreglo retornado (length = {accepted.length})
          </div>
          <div className="flt-result-chips">
            <AnimatePresence initial={false}>
              {accepted.map((val, idx) => (
                <motion.span
                  key={`${idx}-${fmt(val)}`}
                  className="flt-result-chip"
                  initial={{ opacity: 0, scale: 0.7, y: 8 }}
                  animate={{ opacity: 1, scale: 1, y: 0 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <code>[{idx}]</code> {preset.display(val)}
                </motion.span>
              ))}
            </AnimatePresence>
            {accepted.length === 0 && (
              <span className="flt-empty-arr">
                {finished ? "[ ] (nuevo arreglo vacío)" : "—"}
              </span>
            )}
          </div>
          <div className="flt-result-code">
            retorno → <code>[{accepted.map((v) => preset.display(v)).join(", ")}]</code>
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Filtrando…" : "Ejecutar completo"}
          </button>
          <button
            className="sim-btn-ghost"
            onClick={stepOnce}
            disabled={status === "running" || finished}
          >
            <SkipForward size={14} /> Paso a paso
          </button>
          <button className="sim-btn-ghost" onClick={() => reset()}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">evaluados / total</span>
          <motion.span
            key={history.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {history.length} / {items.length}
          </motion.span>
          <span className="state-desc">
            A diferencia de <code>find()</code>, no corta en la primera coincidencia.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">nuevo array.length</span>
          <span className="state-value accent" style={{ color: "#4ade80" }}>
            {accepted.length}
          </span>
          <span className="state-desc">
            Siempre es <code>&lt;= arr.length</code> (puede ser <code>0</code> si nada pasa).
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">arreglo original</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            INTACTO ({items.length})
          </span>
          <span className="state-desc">
            No muta el arreglo base; devuelve una nueva referencia.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge flt-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 FILTRANDO"}
            {status === "done" && "🟢 FILTRADO LISTO"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo para filtrar."}
            {(status === "running" || status === "stepping") && "Probando predicado en cada elemento…"}
            {status === "done" && "Nuevo arreglo generado sin tocar el original."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + FILTRADO
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · crear", line: "const result = []; // nuevo arreglo vacío" },
  { tag: "paso 2 · recorrer", line: "for (let i = 0; i < arr.length; i++) { // visita todos los índices" },
  { tag: "paso 3 · probar", line: "if (Boolean(callbackFn(arr[i], i, arr))) result.push(arr[i]);" },
  { tag: "paso 4 · salida", line: "return result; // original intacto + nuevo arreglo filtrado" },
];

function FilterExecutionFlow() {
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
      type: "fltFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "result = []",
        desc: "nuevo arreglo · arr original intacto",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "fltFlow",
      position: { x: 165, y: 135 },
      data: {
        tag: "2 · RECORRER TODO",
        title: "index: 0 → length - 1",
        desc: "sin cortocircuito · evalúa cada ítem",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3",
      type: "fltFlow",
      position: { x: 165, y: 270 },
      data: {
        tag: "3 · PREDICADO",
        title: "truthy → incluye · falsy → omite",
        desc: "copia superficial del elemento",
        color: "#fbbf24",
        state: stateOf("s3"),
      },
    },
    {
      id: "outOrig",
      type: "fltFlow",
      position: { x: 45, y: 425 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: "arr = [4, 15, 8, 22]",
        desc: "sin mutar · length = 4",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outNew",
      type: "fltFlow",
      position: { x: 310, y: 425 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: "return [15, 22]",
        desc: "nuevo arreglo con coincidencias",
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
        <span className="flt-flow-expr">
          <code>[4, 15, 8, 22].filter(n =&gt; n &gt; 10)</code>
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de filter()</div>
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

          {/* Diagrama visual de filtrado */}
          <div className="flt-filter-strip">
            <div className="flt-filter-strip-title">🧹 Criba de elementos en [4, 15, 8, 22] con n &gt; 10</div>
            <div className="flt-filter-cells">
              {[4, 15, 8, 22].map((val, idx) => {
                const ok = val > 10;
                const active = step >= 2;
                return (
                  <div
                    key={idx}
                    className={`flt-mini-cell ${active ? (ok ? "pass" : "reject") : "idle"}`}
                  >
                    <span className="flt-mini-idx">[{idx}]</span>
                    <span className="flt-mini-val">{val}</span>
                    <span className="flt-mini-tag">
                      {active ? (ok ? "✓ pasa" : "✗ fuera") : "pendiente"}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar para ver el recorrido completo"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Doble salida: original [4, 15, 8, 22] intacto + retorno [15, 22]"}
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
    code: `const nums = [1, 2, 3, 4, 5, 6];\nconst pares = nums.filter((n) => n % 2 === 0);\nconsole.log(pares, nums.length);`,
    question: "¿Qué imprime `pares` y `nums.length`?",
    hint: "filter() devuelve un nuevo arreglo con los elementos que cumplen; `nums` no se muta.",
    options: [
      { text: "[2, 4, 6]   ·   6", correct: true, feedback: "✅ `pares` tiene los 3 números pares y `nums.length` sigue siendo 6." },
      { text: "[2, 4, 6]   ·   3", correct: false, feedback: "❌ filter() no muta `nums`; su length sigue siendo 6." },
      { text: "2   ·   6", correct: false, feedback: "❌ filter() devuelve un arreglo con todas las coincidencias, no solo la primera." },
      { text: "[true, true, true]   ·   6", correct: false, feedback: "❌ filter() incluye los elementos originales, no los booleanos del predicado." },
    ],
    explanation: "filter() devuelve un nuevo arreglo con los elementos para los cuales callbackFn retorna truthy, sin mutar el original.",
  },
  {
    code: `const r = [1, 2, 3].filter((n) => n > 50);`,
    question: "¿Qué devuelve `r` cuando ningún elemento cumple?",
    hint: "A diferencia de find() (undefined) o findIndex() (-1), filter() devuelve un arreglo vacío.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sin coincidencias, filter() devuelve un nuevo arreglo vacío `[]`." },
      { text: "undefined", correct: false, feedback: "❌ undefined es lo que devuelve find() cuando no encuentra nada." },
      { text: "-1", correct: false, feedback: "❌ -1 es lo que devuelve indexOf() / findIndex()." },
      { text: "false", correct: false, feedback: "❌ filter() siempre devuelve un Array." },
    ],
    explanation: "Si ningún elemento pasa el filtro (o el arreglo está vacío), `filter()` devuelve `[]`.",
  },
  {
    code: `const nums = [1, 2, 3, 4];\nconst r = nums.filter((n) => {\n  n * 2;\n});`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: "La función tiene llaves `{}` sin `return` explícito, por lo que devuelve `undefined` (falsy) en cada iteración.",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sin `return`, el callback retorna `undefined` (falsy) para todos los elementos → `[]`." },
      { text: "[2, 4, 6, 8]", correct: false, feedback: "❌ Ni tiene `return n * 2` ni filter() transforma valores (eso es map())." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ Como cada llamada retorna undefined (falsy), ningún elemento pasa." },
      { text: "undefined", correct: false, feedback: "❌ filter() devuelve un arreglo vacío `[]`, no undefined." },
    ],
    explanation: "En un bloque con llaves `{}`, si olvidás `return`, la función devuelve `undefined` (falsy) y el filtro descarta todo.",
  },
  {
    code: `const nums = [1, 2, 3];\nconst r = nums.filter((n) => n * 10);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: "Un número distinto de 0 es truthy en JavaScript, pero ¿filter() devuelve el valor transformado o el elemento original?",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ `n * 10` es truthy para 1, 2 y 3, pero filter() conserva los elementos originales [1, 2, 3], no los multiplica." },
      { text: "[10, 20, 30]", correct: false, feedback: "❌ Transformar elementos en un nuevo arreglo es trabajo de `map()`, no de `filter()`." },
      { text: "[true, true, true]", correct: false, feedback: "❌ filter() no reemplaza los elementos por booleanos." },
      { text: "[]", correct: false, feedback: "❌ 10, 20 y 30 son valores truthy." },
    ],
    explanation: "filter() selecciona o descarta elementos según la truthiness del predicado; para transformar valores usá `map()`.",
  },
  {
    code: `const obj = { activo: true };\nconst a = [obj];\nconst b = a.filter((x) => x.activo);\nb[0].activo = false;\nconsole.log(a[0].activo);`,
    question: "⚠️ Caso trampa: ¿qué imprime `a[0].activo`?",
    hint: "filter() realiza una copia superficial: los objetos filtrados apuntan a la misma referencia en memoria.",
    options: [
      { text: "false", correct: true, feedback: "✅ `b[0]` y `a[0]` son el mismo objeto `obj`; cambiar `b[0].activo` muta el objeto compartido." },
      { text: "true", correct: false, feedback: "❌ filter() no clona profundamente los objetos; comparte su referencia." },
      { text: "undefined", correct: false, feedback: "❌ La propiedad `activo` existe en el objeto." },
      { text: "TypeError", correct: false, feedback: "❌ Asignar `false` a `b[0].activo` es válido." },
    ],
    explanation: "filter() crea un arreglo nuevo (copia superficial), por lo que los objetos dentro siguen compartiendo referencia.",
  },
  {
    code: `const nums = [10, 25, 8, 40];\nconst primero = nums.find((n) => n > 10);\nconst todos = nums.filter((n) => n > 10);`,
    question: "¿En qué se diferencian `primero` y `todos`?",
    hint: "find() corta en el primer match y devuelve el valor; filter() recorre todo y devuelve un arreglo.",
    options: [
      { text: "primero = 25 (number)   ·   todos = [25, 40] (Array)", correct: true, feedback: "✅ find() devuelve solo el primer elemento (25); filter() devuelve todos los que cumplen en un arreglo [25, 40]." },
      { text: "primero = [25]   ·   todos = [25, 40]", correct: false, feedback: "❌ find() devuelve 25 directamente, no dentro de un arreglo." },
      { text: "primero = 40   ·   todos = [25, 40]", correct: false, feedback: "❌ 25 aparece antes que 40." },
      { text: "Ambos devuelven [25, 40]", correct: false, feedback: "❌ find() se detiene en el primer elemento que cumple." },
    ],
    explanation: "Usá `find()` para una única coincidencia (devuelve elemento o `undefined`) y `filter()` para múltiples (devuelve nuevo `Array`).",
  },
  {
    code: `const arr = ["a", "b", "c", "d"];\nconst r = arr.filter((_, idx) => idx % 2 === 0);`,
    question: "¿Qué devuelve `r`?",
    hint: "Filtra los elementos cuyos índices `idx` son pares (0 y 2).",
    options: [
      { text: '["a", "c"]', correct: true, feedback: '✅ Índices 0 ("a") y 2 ("c") tienen `idx % 2 === 0`.' },
      { text: '["b", "d"]', correct: false, feedback: '❌ "b" está en índice 1 y "d" en índice 3 (impares).' },
      { text: "[0, 2]", correct: false, feedback: "❌ filter() devuelve los elementos del arreglo, no sus índices." },
      { text: '["a", "b", "c", "d"]', correct: false, feedback: "❌ Los índices 1 y 3 no cumplen `idx % 2 === 0`." },
    ],
    explanation: "El predicado de filter() recibe `(element, index, array)`, permitiendo filtrar también por posición.",
  },
  {
    code: `const disperso = [1, , 3, , 5]; // huecos en 1 y 3\nconst r = disperso.filter((x) => x === undefined);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r` sobre huecos en un arreglo disperso?",
    hint: "En arreglos dispersos, filter() omite los huecos vacíos (no invoca el callback en ellos).",
    options: [
      { text: "[]", correct: true, feedback: "✅ filter() salta los huecos vacíos en arreglos dispersos, por lo que no se evalúan como undefined." },
      { text: "[undefined, undefined]", correct: false, feedback: "❌ Los huecos vacíos son omitidos por filter()." },
      { text: "[1, 3, 5]", correct: false, feedback: "❌ 1, 3 y 5 no cumplen `x === undefined`." },
      { text: "TypeError", correct: false, feedback: "❌ Los arreglos dispersos no lanzan error en filter()." },
    ],
    explanation: "A diferencia de findIndex() o findLastIndex(), filter() omite los huecos vacíos en arreglos dispersos.",
  },
  {
    code: `const datos = [0, 1, "", "JS", null, undefined, false, true];\nconst truthies = datos.filter(Boolean);`,
    question: "¿Qué devuelve `truthies`?",
    hint: "Pasar `Boolean` como predicado conserva únicamente los valores truthy del arreglo.",
    options: [
      { text: '[1, "JS", true]', correct: true, feedback: '✅ 0, "", null, undefined y false son falsy; quedan 1, "JS" y true.' },
      { text: "[true, true, true]", correct: false, feedback: "❌ filter() devuelve los elementos originales, no el resultado de Boolean(x)." },
      { text: '[0, "", null, undefined, false]', correct: false, feedback: "❌ Esos son precisamente los valores falsy que quedan fuera." },
      { text: "[1, 0, true, false]", correct: false, feedback: '❌ "JS" también es truthy.' },
    ],
    explanation: "`arr.filter(Boolean)` es un patrón muy habitual para limpiar valores falsy de una lista.",
  },
  {
    code: `const filtro = { min: 18 };\nconst edades = [15, 18, 22, 16];\nconst mayores = edades.filter(function (e) {\n  return e >= this.min;\n}, filtro);`,
    question: "¿Qué devuelve `mayores`?",
    hint: "El segundo parámetro `thisArg` establece `this` en la función tradicional.",
    options: [
      { text: "[18, 22]", correct: true, feedback: "✅ 18 y 22 cumplen `e >= 18` y se devuelven en un nuevo arreglo." },
      { text: "18", correct: false, feedback: "❌ filter() devuelve todos los que cumplen en un arreglo, no solo el primero." },
      { text: "[15, 16]", correct: false, feedback: "❌ 15 y 16 son menores que 18." },
      { text: "[]", correct: false, feedback: "❌ 18 y 22 satisfacen la condición." },
    ],
    explanation: "`thisArg` permite pasar un contexto `this` cuando se usa una función tradicional como predicado.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás filter() al 100%: nuevo arreglo, sin mutación y sin trampas." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia entre filter(), find() y map(), y reintentá." };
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

function FilterChallenge() {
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
  filter: {
    emoji: "🧹",
    title: "filter()",
    desc: "nuevo array con TODAS las coincidencias",
    code: `const nums = [4, 15, 8, 22];\nconst res = nums.filter((n) => n > 10);\n// res = [15, 22] (o [] si no hay match)\n// nums sigue intacto`,
    role: "Núcleo de esta página: recorre todo el arreglo sin cortocircuito y devuelve un nuevo arreglo con todos los elementos que pasan el predicado (o [] si ninguno cumple).",
    corte: "NO (recorre todo)",
    retorno: "Array nuevo (0..n)",
    sinMatch: "[]",
    muta: "NO",
  },
  find: {
    emoji: "🔍",
    title: "find()",
    desc: "solo el PRIMER elemento (o undefined)",
    code: `const nums = [4, 15, 8, 22];\nconst uno = nums.find((n) => n > 10);\n// uno = 15 (corta en el primero)`,
    role: "Búsqueda única: se detiene en la primera coincidencia truthy y devuelve el elemento en sí (o undefined si no hay ninguna).",
    corte: "SÍ (1er match)",
    retorno: "elemento | undefined",
    sinMatch: "undefined",
    muta: "NO",
  },
  map: {
    emoji: "🔄",
    title: "map()",
    desc: "transforma cada elemento (misma longitud)",
    code: `const nums = [1, 2, 3];\nconst dobles = nums.map((n) => n * 2);\n// dobles = [2, 4, 6] (siempre length 3)`,
    role: "Transformación: devuelve un nuevo arreglo de la misma longitud aplicando callbackFn a cada elemento, en vez de seleccionar o descartar.",
    corte: "NO (recorre todo)",
    retorno: "Array nuevo (misma length)",
    sinMatch: "[] si origen es []",
    muta: "NO",
  },
  someEvery: {
    emoji: "✅",
    title: "some() / every()",
    desc: "comprobación booleana (true / false)",
    code: `const nums = [4, 15, 22];\nnums.some((n) => n > 10);  // true\nnums.every((n) => n > 10); // false`,
    role: "Predicado booleano: evalúan condiciones sobre elementos y retornan true o false, no un arreglo filtrado.",
    corte: "SÍ (cortocircuito)",
    retorno: "boolean",
    sinMatch: "false",
    muta: "NO",
  },
  reduce: {
    emoji: "📉",
    title: "reduce()",
    desc: "acumula hacia un único valor o estructura",
    code: `const nums = [4, 15, 8, 22];\nconst impares = nums.reduce((acc, n) => n % 2 ? [...acc, n] : acc, []);`,
    role: "Acumulación general: puede replicar comportamientos de filtrado o transformación, pero filter() es más directo y legible para seleccionar elementos.",
    corte: "NO (recorre todo)",
    retorno: "acumulador (cualquier tipo)",
    sinMatch: "initialValue",
    muta: "NO (si no mutás acc)",
  },
};

function FilterConceptMap() {
  const [selected, setSelected] = useState("filter");

  const base = [
    { id: "filter", position: { x: 330, y: 185 } },
    { id: "find", position: { x: 30, y: 20 } },
    { id: "map", position: { x: 620, y: 20 } },
    { id: "someEvery", position: { x: 30, y: 350 } },
    { id: "reduce", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "fltConcept",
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
      id: "e-flt-find",
      source: "filter",
      sourceHandle: "l",
      target: "find",
      targetHandle: "b",
      label: "todos [] vs. 1º (undef)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-flt-map",
      source: "filter",
      sourceHandle: "r",
      target: "map",
      targetHandle: "b",
      label: "selecciona vs. transforma",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-flt-some",
      source: "filter",
      sourceHandle: "l",
      target: "someEvery",
      targetHandle: "t",
      label: "array vs. boolean",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-flt-reduce",
      source: "filter",
      sourceHandle: "r",
      target: "reduce",
      targetHandle: "t",
      label: "filtro directo vs. acumular",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="flt-concept">
      <div className="flt-concept-flow">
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

      <div className="flt-detail">
        <div className="flt-detail-header">
          <span className="flt-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="flt-detail-title">{info.title}</h3>
            <p className="flt-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="flt-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="flt-meta-grid">
          {[
            ["Cortocircuito", info.corte],
            ["Retorno", info.retorno],
            ["Sin match", info.sinMatch],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="flt-meta-item">
              <span className="flt-meta-label">{k}</span>
              <span className="flt-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="flt-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-filter") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-filter", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.filter() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFilterPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🧹</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">filter()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.filter()</code> es un método iterativo <strong>no mutador</strong> que crea y devuelve
          una <strong>copia superficial</strong> (<em>shallow copy</em>) de una porción de un arreglo dada, filtrada
          únicamente a los elementos que pasan la prueba implementada por <code>callbackFn</code>. Si ningún elemento
          pasa la prueba, devuelve un <strong>arreglo vacío</strong> (<code>[]</code>).
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES5 (ECMAScript 5), es el método estándar de JavaScript para{" "}
          <strong>seleccionar subconjuntos</strong> de un arreglo según un criterio lógico sin alterar el arreglo
          original. A diferencia de <code>find()</code> (que se detiene en el primer resultado), <code>filter()</code>{" "}
          evalúa todos los elementos y reúne cada coincidencia en un nuevo arreglo.
        </p>
        <CodeBlock
          code={`const productos = [\n  { nombre: "Teclado", disponible: true },\n  { nombre: "Cable", disponible: false },\n  { nombre: "Mouse", disponible: true },\n];\n\nconst activos = productos.filter((p) => p.disponible);\n// activos   → [{ nombre: "Teclado", disponible: true }, { nombre: "Mouse", disponible: true }]\n// productos → sigue intacto con 3 elementos`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Filtrar listas de objetos o datos (por estado, categoría, rango o búsqueda) sin mutar el arreglo original.</li>
          <li>Eliminar elementos de forma inmutable quedándote con todos los que <em>no</em> coinciden con el criterio.</li>
          <li>Limpiar valores no deseados (como <code>null</code>, <code>undefined</code> o cadenas vacías).</li>
          <li>Preparar un subconjunto de datos antes de transformarlo con <code>map()</code> o reducirlo con <code>reduce()</code>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.filter(callbackFn, thisArg)</code>, JavaScript recorre el arreglo en orden ascendente
          desde <code>index = 0</code> hasta <code>length - 1</code>. Para cada elemento ejecuta{" "}
          <code>callbackFn(element, index, array)</code>: si el valor retornado es <strong>truthy</strong>, agrega el
          elemento al nuevo arreglo; si es <strong>falsy</strong>, lo omite. No muta el arreglo original y su
          complejidad es <code>O(n)</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="flt-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado que se
                ejecuta para cada elemento del arreglo:
                <ul>
                  <li><code>element</code>: elemento actual del arreglo.</li>
                  <li><code>index</code>: índice actual del elemento.</li>
                  <li><code>array</code>: arreglo completo sobre el que se llamó <code>filter()</code>.</li>
                </ul>
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor que se usará como <code>this</code> al ejecutar{" "}
                <code>callbackFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Array</code> (nuevo arreglo)</p>
            <p className="param-note">
              Una <strong>copia superficial</strong> con los elementos que devolvieron un valor <em>truthy</em>, o{" "}
              <code>[]</code> (un arreglo vacío) si ningún elemento cumplió la condición.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="flt-subblock">
          <h3 className="flt-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un preset o escribí tu predicado (usando <code>n</code>, <code>item</code> o <code>el</code>). Al
            ejecutar <strong>de corrido</strong> o <strong>paso a paso</strong>, verás qué elementos pasan (
            <em>truthy</em>) y cuáles se descartan (<em>falsy</em>) para armar el nuevo arreglo sin tocar el
            original.
          </p>
          <FilterSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de filtrado */}
        <div className="flt-subblock">
          <h3 className="flt-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de filtrado</h3>
          <p className="muted">
            Observá el recorrido completo de <code>0</code> a <code>length - 1</code> y la{" "}
            <strong>doble salida</strong>: el arreglo original intacto frente al nuevo arreglo con coincidencias.
          </p>
          <FilterExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Filtrar números por condición</h4>
            <CodeBlock code={`const nums = [4, 15, 8, 22, 3, 30];\nconst mayoresA10 = nums.filter((n) => n > 10);\n// → [15, 22, 30]`} />
          </div>
          <div className="example-item">
            <h4>2. Filtrar objetos por propiedad</h4>
            <CodeBlock
              code={`const tareas = [\n  { id: 1, completada: true },\n  { id: 2, completada: false },\n  { id: 3, completada: true },\n];\nconst hechas = tareas.filter((t) => t.completada);\n// → [{ id: 1, completada: true }, { id: 3, completada: true }]`}
            />
          </div>
          <div className="example-item">
            <h4>3. Cuando nada cumple → arreglo vacío []</h4>
            <CodeBlock code={`const scores = [10, 25, 40];\nconst altos = scores.filter((s) => s > 100);\n// → []`} />
          </div>
          <div className="example-item">
            <h4>4. Eliminar un elemento de forma inmutable</h4>
            <CodeBlock code={`const tags = ["react", "sql", "deprecated"];\nconst vigentes = tags.filter((t) => t !== "deprecated");\n// → ["react", "sql"] · tags sigue intacto`} />
          </div>
          <div className="example-item">
            <h4>5. Encadenar filter() con map()</h4>
            <CodeBlock
              code={`const pedidos = [\n  { cliente: "Ana", total: 120, pagado: true },\n  { cliente: "Luis", total: 80, pagado: false },\n  { cliente: "Mia", total: 200, pagado: true },\n];\nconst totalesPagados = pedidos.filter((p) => p.pagado).map((p) => p.total);\n// → [120, 200]`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const criterio = { minStock: 5 };\nconst inventario = [2, 8, 1, 12];\nconst suficiente = inventario.filter(function (cant) {\n  return cant >= this.minStock;\n}, criterio);\n// → [8, 12]`}
            />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo con retroalimentación */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que filter() muta el arreglo original</strong>
              <code>filter()</code> devuelve un <strong>nuevo arreglo</strong>; el arreglo original no cambia a menos
              que reasignes la variable (<code>arr = arr.filter(...)</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar el return en un callback con llaves {}</strong>
              Si usás llaves en la función flecha o tradicional y omitís <code>return</code>, el resultado es{" "}
              <code>undefined</code> (falsy) y el arreglo retornado quedará vacío.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir filter() con map()</strong>
              <code>filter()</code> selecciona o descarta elementos (puede devolver menos ítems), mientras que{" "}
              <code>map()</code> transforma cada elemento manteniendo la misma cantidad.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pensar que la copia es profunda (deep copy)</strong>
              La copia de <code>filter()</code> es <strong>superficial</strong>: si los elementos son objetos, mutar
              una propiedad interna afectará al objeto compartido.
            </div>
          </div>
        </div>

        <FilterChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Búsqueda y filtros en catálogos o tablas:</strong> mostrar solo los
            productos, alumnos o registros que coinciden con el filtro activo.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Eliminación inmutable en estado de React:</strong> quitar un elemento por
            su <code>id</code> mediante <code>items.filter((item) =&gt; item.id !== idToRemove)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Preprocesamiento de datos:</strong> descartar registros inválidos,
            inactivos o fuera de rango antes de calcular totales.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Separación de colecciones:</strong> obtener subconjuntos válidos y
            pendientes a partir de una misma fuente sin alterarla.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Conectá <code>filter()</code> con <code>find()</code> (primera coincidencia vs. todas), <code>map()</code>{" "}
          (transformación), <code>some()</code> / <code>every()</code> (booleanos) y <code>reduce()</code>{" "}
          (acumulación). <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <FilterConceptMap />

        <div className="map-notes">
          <p>
            <strong>Contraste con find():</strong> <code>find()</code> se detiene en el primer elemento que cumple y
            devuelve ese elemento (o <code>undefined</code>); <code>filter()</code> recorre todo y devuelve un nuevo
            arreglo con todas las coincidencias (o <code>[]</code>).
          </p>
          <p>
            <strong>Transformación (map()):</strong> <code>map()</code> devuelve un nuevo arreglo de igual longitud con
            los elementos transformados; <code>filter()</code> filtra elementos conservando sus valores originales.
          </p>
          <p>
            <strong>Comprobación booleana (some() / every()):</strong> retornan <code>true</code> o <code>false</code>{" "}
            según si alguno o todos cumplen la condición, sin devolver un arreglo filtrado.
          </p>
          <p>
            <strong>Reducción (reduce()):</strong> permite acumular cualquier estructura, aunque <code>filter()</code> es
            más expresivo y directo para filtrar listas.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Filter size={20} className="analogy-icon" />
          <p>
            <code>filter()</code> es como <strong>pasar un puñado de piedras por un tamiz</strong>: revisás cada
            piedra en orden, las que tienen el tamaño adecuado pasan a una bandeja nueva y las demás quedan fuera,
            mientras la bolsa original sigue ahí sin romperse.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/filter"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.filter()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript — Array.prototype.filter (ES5)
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
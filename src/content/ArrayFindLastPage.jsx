import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayFindLastPage.css";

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
function FindLastFlowNode({ data }) {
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

function FindLastConceptNode({ data }) {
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

const nodeTypes = { flastFlow: FindLastFlowNode, flastConcept: FindLastConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "gt10",
    label: "n > 10",
    expr: "n > 10",
    items: [18, 4, 25, 7, 12],
    display: (x) => String(x),
  },
  {
    id: "estadoOk",
    label: 'item.estado === "ok"',
    expr: 'item.estado === "ok"',
    items: [
      { id: 1, estado: "ok" },
      { id: 2, estado: "err" },
      { id: 3, estado: "ok" },
      { id: 4, estado: "pend" },
    ],
    display: (x) => `{#${x.id}, "${x.estado}"}`,
  },
  {
    id: "idxLt4",
    label: "idx < 4",
    expr: "idx < 4",
    items: ["A", "B", "C", "D", "E", "F"],
    display: (x) => `"${x}"`,
  },
  {
    id: "nomatch",
    label: "n > 200 (sin match)",
    expr: "n > 200",
    items: [10, 45, 90, 120],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, idx, array) {
  const fn = new Function(
    "el",
    "item",
    "n",
    "idx",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  return fn(el, el, el, idx, idx, array);
}

function FindLastSimulator() {
  const [presetId, setPresetId] = useState("gt10");
  const [customExpr, setCustomExpr] = useState("n > 10");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1); // retrocede de length - 1 hacia 0
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | found | not_found
  const [foundValue, setFoundValue] = useState(undefined);
  const [foundIndex, setFoundIndex] = useState(-1);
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
    setFoundValue(undefined);
    setFoundIndex(-1);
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
    setFoundValue(undefined);
    setFoundIndex(-1);
    setExprError("");
  };

  const nextIndexToCheck = () => {
    if (history.length === 0) return items.length - 1;
    const lastVisited = history[history.length - 1].index;
    return lastVisited - 1;
  };

  const evaluateAt = (idx) => {
    if (idx < 0 || items.length === 0) {
      setStatus("not_found");
      setFoundValue(undefined);
      setFoundIndex(-1);
      return "done";
    }

    let matched = false;
    try {
      matched = evalPredicate(customExpr, items[idx], idx, items);
      setExprError("");
    } catch (err) {
      setExprError(`Error en condición: ${err.message}`);
      setStatus("idle");
      return "error";
    }

    setCursor(idx);
    setHistory((prev) => [...prev, { index: idx, matched }]);

    if (matched) {
      setStatus("found");
      setFoundValue(items[idx]);
      setFoundIndex(idx);
      return "done";
    }

    if (idx === 0) {
      setStatus("not_found");
      setFoundValue(undefined);
      setFoundIndex(-1);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "found" || status === "not_found" || items.length === 0) {
      if (items.length === 0 && status === "idle") {
        setStatus("not_found");
        setFoundValue(undefined);
      }
      return;
    }
    stopTimer();
    const idx = nextIndexToCheck();
    const res = evaluateAt(idx);
    if (res === "continue") {
      setStatus("stepping");
    }
  };

  const runAuto = () => {
    if (status === "running") return;
    if (items.length === 0) {
      setStatus("not_found");
      setFoundValue(undefined);
      return;
    }
    let startIdx = items.length - 1;
    if (status === "stepping" && history.length > 0) {
      startIdx = nextIndexToCheck();
    } else {
      setCursor(-1);
      setHistory([]);
      setFoundValue(undefined);
      setFoundIndex(-1);
    }
    setStatus("running");

    const tick = (idx) => {
      const res = evaluateAt(idx);
      if (res === "continue") {
        timerRef.current = setTimeout(() => tick(idx - 1), 650);
      }
    };
    tick(startIdx);
  };

  const finished = status === "found" || status === "not_found";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="flast-presets">
          <span className="flast-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`flast-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Editor de predicado */}
        <div className="flast-expr-bar">
          <span className="flast-expr-prefix">callbackFn = (el, idx) =&gt;</span>
          <input
            className="sim-input flast-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder='Ej: n > 10, item.estado === "ok", idx < 4'
          />
        </div>
        {exprError && <div className="flast-expr-error">⚠️ {exprError}</div>}

        {/* Celdas [0]..[n-1] con inicio en n-1 */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original ([0] .. [{Math.max(0, items.length - 1)}] · inicio en [{items.length - 1}] → [0])
          </div>
          <div className="sim-array flast-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isUnvisitedLeft = status === "found" && i < foundIndex;

              let cellCls = "sim-cell flast-cell";
              if (isCurrent && !finished) cellCls += " flast-evaluating";
              if (isMatch) cellCls += " flast-match";
              if (isFalsy) cellCls += " flast-falsy";
              if (isUnvisitedLeft) cellCls += " flast-skipped";

              return (
                <motion.div
                  key={`${presetId}-${i}`}
                  className={cellCls}
                  animate={
                    isMatch
                      ? { scale: [1, 1.1, 1.04], y: -4 }
                      : isCurrent && !finished
                        ? { scale: 1.05 }
                        : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isMatch && <span className="flast-cell-badge match">✓ TRUTHY · CORTE</span>}
                  {isFalsy && <span className="flast-cell-badge falsy">✗ falsy</span>}
                  {isUnvisitedLeft && <span className="flast-cell-badge skipped">no visitado</span>}
                  <span className="sim-cell-index flast-idx-pill">[{i}]</span>
                  <span className="sim-cell-value flast-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="flast-trace-line">
            {history.length === 0 && (
              <>
                Arranca en el último índice <code>[{items.length - 1}]</code> y retrocede hacia <code>[0]</code>.
              </>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> retornó <strong className="flast-txt-falsy">falsy</strong> →
                retrocede a <code>[{cursor - 1}]</code>.
              </>
            )}
            {status === "found" && (
              <>
                Coincidencia en índice real <code>[{foundIndex}]</code> →{" "}
                <strong className="flast-txt-truthy">truthy</strong>. Corta hacia atrás y atenúa índices{" "}
                <code>[0..{foundIndex - 1}]</code> no visitados.
              </>
            )}
            {status === "not_found" && (
              <>
                Llegó hasta <code>[0]</code> sin coincidencias → devuelve{" "}
                <strong className="flast-txt-undef">undefined</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`flast-return ${
            status === "found" ? "has" : status === "not_found" ? "is-undef" : ""
          }`}
        >
          <div className="flast-return-label">📤 Valor de retorno de findLast()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${foundIndex}`}
              className="flast-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {status === "found"
                ? fmt(foundValue)
                : status === "not_found"
                  ? "undefined"
                  : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="flast-return-type">
            {status === "found" &&
              `Último elemento coincidente (en índice real [${foundIndex}]) · typeof → ${typeof foundValue}`}
            {status === "not_found" &&
              "Ningún elemento satisfizo la condición desde el final · retorna undefined"}
            {status === "idle" && "Presioná Ejecutar de corrido o Paso a paso"}
            {(status === "running" || status === "stepping") && "Retrocediendo desde length - 1 hacia 0…"}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Buscando…" : "Ejecutar de corrido"}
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
          <span className="state-label">cursor / índice real</span>
          <span className="state-value accent">
            {cursor >= 0 ? `[${cursor}]` : `inicio [${items.length - 1}]`}
          </span>
          <span className="state-desc">
            Retrocede <code>index - 1</code> hasta <code>0</code>; <code>index</code> siempre es el índice real.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">pasos inversos</span>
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
            Cortocircuito al primer <code>truthy</code> encontrado desde el final.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación del original</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · INTACTO
          </span>
          <span className="state-desc">
            No invierte ni copia el arreglo original.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge flast-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 RETROCEDIENDO"}
            {status === "found" && `🟢 HALLADO EN [${foundIndex}]`}
            {status === "not_found" && "🔴 UNDEFINED"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Listo para iniciar en length - 1."}
            {(status === "running" || status === "stepping") && "Evaluando en orden descendente…"}
            {status === "found" && "Cortó el recorrido inverso y retornó el elemento."}
            {status === "not_found" && "Llegó a 0 sin coincidencias y retornó undefined."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + BÚSQUEDA INVERSA
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · iniciar", line: "let index = arr.length - 1; // huecos dispersos = undefined" },
  { tag: "paso 2 · evaluar", line: "const ok = Boolean(callbackFn(arr[index], index, arr));" },
  { tag: "paso 3 · cortar/bajar", line: "if (ok) return arr[index]; // else index = index - 1" },
  { tag: "paso 4 · salida", line: "// doble salida: arr intacto + elemento hallado o undefined" },
];

function FindLastExecutionFlow() {
  const [scenario, setScenario] = useState("hit"); // hit | miss
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isHit = scenario === "hit";
  const path = isHit
    ? ["s1", "s2", "s3_yes", "outs"]
    : ["s1", "s2", "s3_no", "s4_zero", "outs"];
  const lastStep = path.length - 1;
  const lineMap = isHit ? [0, 1, 2, 3] : [0, 1, 2, 3, 3];

  const reset = () => {
    setStep(-1);
    setRunning(false);
  };

  const changeScenario = (sc) => {
    setScenario(sc);
    reset();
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

  const keyOf = (id) => (id === "outOrig" || id === "outRet" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (idx === -1) return "idle skipped";
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    {
      id: "s1",
      type: "flastFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "index = length - 1",
        desc: "arr original intacto · huecos = undef",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "flastFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isHit ? "en [2] (25 > 10) → truthy" : "todos retornan falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "flastFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUTHY (CORTE)",
        title: "Cortar recorrido inverso",
        desc: "devuelve arr[2] = 25",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "flastFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSY (BAJAR)",
        title: "index = index - 1",
        desc: "retrocede hasta llegar a 0",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_zero",
      type: "flastFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "FIN EN [0]",
        title: "Sin coincidencias",
        desc: "prepara retorno undefined",
        color: "#f87171",
        state: stateOf("s4_zero"),
      },
    },
    {
      id: "outOrig",
      type: "flastFlow",
      position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isHit ? "intacto · corte en [2]" : "intacto · [3]→[0]",
        desc: "sin mutar ni invertir",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "flastFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return 25" : "return undefined",
        desc: isHit ? "último coincidente" : "sin coincidencias",
        color: isHit ? "#4ade80" : "#f87171",
        state: stateOf("outRet"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3_yes", "truthy"],
    ["s2", "s3_no", "falsy"],
    ["s3_no", "s4_zero", "index < 0"],
    ["s3_yes", "outOrig", ""],
    ["s3_yes", "outRet", ""],
    ["s4_zero", "outOrig", ""],
    ["s4_zero", "outRet", ""],
  ];

  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const onPath = idx !== -1 && path.includes(keyOf(s));
    const act = onPath && step === idx;
    const done = onPath && step > idx;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label: label || undefined,
      animated: act,
      style: {
        stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a",
        strokeWidth: act ? 2 : 1.4,
        opacity: onPath ? 1 : 0.22,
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
        <div className="flast-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [18, 4, 25, 7].findLast(n =&gt; n &gt; 10)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [18, 4, 25, 7].findLast(n =&gt; n &gt; 99)
          </button>
        </div>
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de findLast()</div>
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

          {/* Diagrama visual de búsqueda inversa */}
          <div className="flast-search-strip">
            <div className="flast-search-strip-title">↩️ Búsqueda inversa en [18, 4, 25, 7] (de [3] a [0])</div>
            <div className="flast-search-cells">
              {[18, 4, 25, 7].map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx === 3) { tag = "← falsy [3]"; cls = "falsy"; }
                    else if (idx === 2) { tag = "truthy [2] ✓"; cls = "match"; }
                    else { tag = "no visitado"; cls = "skipped"; }
                  } else {
                    tag = `falsy [${idx}]`;
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`flast-mini-cell ${cls}`}>
                    <span className="flast-mini-idx">[{idx}]</span>
                    <span className="flast-mini-val">{val}</span>
                    <span className="flast-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: original intacto + retorno = 25"}
            {finished && !isHit && "✅ Doble salida: original intacto + retorno = undefined"}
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
    code: `const letras = ["a", "b", "c", "d"];\nconst indicesVistos = [];\nletras.findLast((el, index) => {\n  indicesVistos.push(index);\n  return el === "b";\n});\nconsole.log(indicesVistos);`,
    question: "⚠️ Caso trampa: ¿qué contiene `indicesVistos`?",
    hint: "findLast() empieza en length - 1 (3), pero `index` siempre es el índice real del elemento dentro del arreglo (0..n-1).",
    options: [
      { text: "[3, 2, 1]", correct: true, feedback: "✅ Empieza en index = 3 ('d'), baja a 2 ('c') y encuentra 'b' en su índice real 1." },
      { text: "[0, 1, 2]", correct: false, feedback: "❌ `index` no cuenta distancia desde el final; es el índice real de `letras`." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ El recorrido va de derecha a izquierda (3 → 2 → 1), no de izquierda a derecha." },
      { text: "[1]", correct: false, feedback: "❌ Antes de llegar a 'b' (índice 1) evalúa los índices 3 y 2." },
    ],
    explanation: "En findLast(), `index` va decreciendo (3, 2, 1...), pero siempre representa el índice real en el arreglo original.",
  },
  {
    code: `const logs = [\n  { tipo: "info", msg: "inicio" },\n  { tipo: "error", msg: "fallo 1" },\n  { tipo: "info", msg: "reintento" },\n  { tipo: "error", msg: "fallo 2" },\n];\nconst r1 = logs.findLast((l) => l.tipo === "error");\nconst r2 = logs.findLastIndex((l) => l.tipo === "error");`,
    question: "¿En qué se diferencian `r1` y `r2`?",
    hint: "findLast() devuelve el elemento (o undefined); findLastIndex() devuelve el índice (o -1).",
    options: [
      { text: 'r1 = { tipo: "error", msg: "fallo 2" }   ·   r2 = 3', correct: true, feedback: "✅ r1 es el último objeto con error; r2 es su índice real (3)." },
      { text: 'r1 = 3   ·   r2 = { tipo: "error", msg: "fallo 2" }', correct: false, feedback: "❌ Invertiste los retornos de findLast() y findLastIndex()." },
      { text: 'r1 = { tipo: "error", msg: "fallo 1" }   ·   r2 = 1', correct: false, feedback: "❌ Esos son los primeros desde el inicio, no los últimos desde el final." },
      { text: "Ambos devuelven 3", correct: false, feedback: "❌ findLast() devuelve el elemento, no su índice." },
    ],
    explanation: "findLast() retorna el valor del último elemento coincidente; findLastIndex() retorna su índice.",
  },
  {
    code: `const nums = [10, 25, 30, 5];\nconst a = nums.findLast((n) => n > 15);\nconst b = [...nums].reverse().find((n) => n > 15);`,
    question: "¿Qué devuelven `a` y `b`?",
    hint: "Tanto findLast() como [...nums].reverse().find(...) buscan la última coincidencia mayor a 15.",
    options: [
      { text: "a = 30   ·   b = 30", correct: true, feedback: "✅ Ambos devuelven 30, pero findLast() lo hace directamente sin crear ni invertir una copia." },
      { text: "a = 30   ·   b = 25", correct: false, feedback: "❌ El arreglo invertido empieza en 5, 30, 25, 10, así que el primero > 15 también es 30." },
      { text: "a = 25   ·   b = 30", correct: false, feedback: "❌ En nums, desde el final aparecen 5 (no) y luego 30 (sí)." },
      { text: "a = 30 y b muta `nums`", correct: false, feedback: "❌ `[...nums]` crea una copia superficial antes de llamar a reverse()." },
    ],
    explanation: "findLast() evita el patrón `[...arr].reverse().find(...)`, haciendo la búsqueda inversa más clara y directa.",
  },
  {
    code: `const edades = [14, 22, 35, 19, 41];\nconst res = edades.findLast((e) => e >= 20);`,
    question: "¿Qué devuelve `res`?",
    hint: "findLast() devuelve un único elemento (el último que cumple), no todos los que cumplen.",
    options: [
      { text: "41", correct: true, feedback: "✅ 41 es el último elemento >= 20; 22 y 35 también cumplen pero aparecen antes." },
      { text: "[22, 35, 41]", correct: false, feedback: "❌ findLast() devuelve un único elemento, no un arreglo de coincidencias." },
      { text: "22", correct: false, feedback: "❌ 22 sería el resultado de find() (de izquierda a derecha), no de findLast()." },
      { text: "4", correct: false, feedback: "❌ 4 es el índice de 41; findLast() devuelve el elemento 41." },
    ],
    explanation: "findLast() retorna un solo elemento (o undefined si no hay coincidencias), nunca un arreglo.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst r = arr.findLast((n) => n > 100);`,
    question: "¿Qué devuelve `r` cuando ningún elemento cumple?",
    hint: "Al igual que find(), si no hay coincidencias o el arreglo está vacío, retorna undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Sin coincidencias desde el final, findLast() devuelve undefined." },
      { text: "-1", correct: false, feedback: "❌ -1 lo devuelve findLastIndex(), no findLast()." },
      { text: "null", correct: false, feedback: "❌ Devuelve undefined, no null." },
      { text: "false", correct: false, feedback: "❌ No devuelve un booleano." },
    ],
    explanation: "Si ningún elemento retorna truthy en el recorrido inverso, findLast() devuelve `undefined`.",
  },
  {
    code: `const disperso = [10, , 20]; // hueco en índice 1\nconst r = disperso.findLast((v, i) => i === 1 && v === undefined);`,
    question: "¿Qué devuelve `r` en un arreglo disperso con hueco en el índice 1?",
    hint: "findLast() visita todos los índices de length - 1 hacia 0, evaluando los huecos como undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Evalúa el índice 1 donde hay un hueco como `undefined` (truthy) y devuelve ese `undefined`." },
      { text: "10", correct: false, feedback: "❌ En el índice 1 el predicado ya retornó truthy y cortó antes de llegar al índice 0." },
      { text: "20", correct: false, feedback: "❌ En el índice 2 `i === 1` es false." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error al visitar huecos." },
    ],
    explanation: "En arreglos dispersos, findLast() visita cada posición de `length - 1` a `0` y pasa `undefined` para los huecos.",
  },
  {
    code: `const original = ["x", "y", "z"];\nconst res = original.findLast((el) => el !== "z");\nconsole.log(original);`,
    question: "¿Cómo queda `original` tras ejecutar `findLast()`?",
    hint: "findLast() no muta el arreglo original.",
    options: [
      { text: '["x", "y", "z"]', correct: true, feedback: '✅ original permanece intacto; res vale "y".' },
      { text: '["z", "y", "x"]', correct: false, feedback: "❌ findLast() no invierte el arreglo original." },
      { text: '["x", "y"]', correct: false, feedback: "❌ No elimina elementos del arreglo." },
      { text: '["y"]', correct: false, feedback: "❌ El arreglo original no se reemplaza por el resultado." },
    ],
    explanation: "findLast() es estrictamente no mutador: lee en orden inverso sin alterar el arreglo.",
  },
  {
    code: `const vacio = [];\nconst r = vacio.findLast(() => true);`,
    question: "¿Qué devuelve `r` sobre un arreglo vacío?",
    hint: "Si `length === 0`, `length - 1` es `-1` y no hay elementos que evaluar.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Sobre `[]` no se ejecuta el callback y retorna `undefined`." },
      { text: "true", correct: false, feedback: "❌ El callback nunca llega a ejecutarse cuando length es 0." },
      { text: "-1", correct: false, feedback: "❌ -1 sería el retorno de findLastIndex(), no de findLast()." },
      { text: "[]", correct: false, feedback: "❌ No devuelve un arreglo vacío." },
    ],
    explanation: "Un arreglo vacío no tiene elementos que cumplan la condición, por lo que findLast() devuelve `undefined`.",
  },
  {
    code: `const ctx = { prefijo: "OK-" };\nconst codigos = ["OK-1", "ERR-2", "OK-3", "ERR-4"];\nconst ultimoOk = codigos.findLast(function (c) {\n  return c.startsWith(this.prefijo);\n}, ctx);`,
    question: "¿Qué devuelve `ultimoOk`?",
    hint: "Recorre desde el final ('ERR-4' → 'OK-3') usando `this.prefijo` ('OK-').",
    options: [
      { text: '"OK-3"', correct: true, feedback: '✅ Desde el final, "ERR-4" no empieza con "OK-" y "OK-3" sí.' },
      { text: '"OK-1"', correct: false, feedback: '❌ "OK-1" es el primero desde el inicio, no el último.' },
      { text: '"ERR-4"', correct: false, feedback: '❌ "ERR-4" no cumple `startsWith("OK-")`, aunque esté al final.' },
      { text: "undefined", correct: false, feedback: '❌ ctx se pasó como `thisArg` y "OK-3" cumple la condición.' },
    ],
    explanation: "El segundo argumento `thisArg` vincula `this` dentro de funciones tradicionales durante la búsqueda inversa.",
  },
  {
    code: `const valores = [0, false, "uno", "dos", ""];\nconst r = valores.findLast((v) => v);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: 'Recorre desde el final: "" (falsy), luego "dos" (truthy).',
    options: [
      { text: '"dos"', correct: true, feedback: '✅ "" en el último índice es falsy; el primer truthy desde el final es "dos".' },
      { text: '""', correct: false, feedback: '❌ "" es un string vacío, que es falsy en JavaScript.' },
      { text: '"uno"', correct: false, feedback: '❌ "dos" aparece más cerca del final y ya es truthy.' },
      { text: "true", correct: false, feedback: '❌ Devuelve el elemento del arreglo ("dos"), no true.' },
    ],
    explanation: "findLast() evalúa truthiness en cada paso inverso y devuelve el primer elemento truthy encontrado desde el final.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás findLast() al 100%: índices reales, cortocircuito inverso y sin mutación." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la lógica inversa. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia entre index real y posición desde el final, y reintentá." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador paso a paso y volvé a intentarlo." };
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

function FindLastChallenge() {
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
  findLast: {
    emoji: "🔎",
    title: "findLast()",
    desc: "último elemento que cumple (der→izq)",
    code: `const nums = [18, 4, 25, 7];\nconst r = nums.findLast((n) => n > 10);\n// r = 25 (recorre length - 1 → 0 y corta)`,
    role: "Núcleo de esta página: recorre de derecha a izquierda (length - 1 hacia 0) con cortocircuito y devuelve el último elemento que cumple (o undefined).",
    direccion: "length-1 → 0",
    corte: "SÍ (1er match inverso)",
    retorno: "elemento | undefined",
    muta: "NO",
  },
  find: {
    emoji: "🔍",
    title: "find()",
    desc: "par directo: 1er elemento (izq→der)",
    code: `const nums = [18, 4, 25, 7];\nconst r = nums.find((n) => n > 10);\n// r = 18 (recorre 0 → length - 1 y corta)`,
    role: "Par directo: misma lógica de coincidencia y cortocircuito, pero recorre de izquierda a derecha (0 → length - 1) y devuelve el primero que cumple.",
    direccion: "0 → length-1",
    corte: "SÍ (1er match directo)",
    retorno: "elemento | undefined",
    muta: "NO",
  },
  findLastIndex: {
    emoji: "📍",
    title: "findLastIndex()",
    desc: "par de índice inverso (índice | -1)",
    code: `const nums = [18, 4, 25, 7];\nconst idx = nums.findLastIndex((n) => n > 10);\n// idx = 2 (o -1 si no existe)`,
    role: "Par de índice inverso: recorre en el mismo sentido descendente, pero devuelve el índice real (0..n-1) o -1 en lugar del valor.",
    direccion: "length-1 → 0",
    corte: "SÍ (1er match inverso)",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  reverseFind: {
    emoji: "🔃",
    title: "[...arr].reverse().find()",
    desc: "alternativa previa con copia invertida",
    code: `// Antes de findLast():\nconst r = [...nums].reverse().find((n) => n > 10);\n// findLast() hace lo mismo sin invertir copia`,
    role: "Alternativa previa: logra el mismo resultado, pero findLast() busca desde el final de forma directa sin invertir una copia.",
    direccion: "copia invertida → 0",
    corte: "SÍ",
    retorno: "elemento | undefined",
    muta: "NO (sobre copia)",
  },
  filter: {
    emoji: "🧹",
    title: "filter()",
    desc: "filtrado completo (todos en nuevo array)",
    code: `const nums = [18, 4, 25, 7];\nconst todos = nums.filter((n) => n > 10);\n// todos = [18, 25] (no se detiene en el último)`,
    role: "Filtrado completo: devuelve todos los elementos que cumplen la condición en un nuevo arreglo, en vez de detenerse en el último.",
    direccion: "0 → length-1 (completo)",
    corte: "NO",
    retorno: "Array (todas las coincidencias)",
    muta: "NO",
  },
};

function FindLastConceptMap() {
  const [selected, setSelected] = useState("findLast");

  const base = [
    { id: "findLast", position: { x: 330, y: 185 } },
    { id: "find", position: { x: 30, y: 20 } },
    { id: "findLastIndex", position: { x: 620, y: 20 } },
    { id: "reverseFind", position: { x: 30, y: 350 } },
    { id: "filter", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "flastConcept",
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
      id: "e-flast-find",
      source: "findLast",
      sourceHandle: "l",
      target: "find",
      targetHandle: "b",
      label: "último (der→izq) vs. 1º (izq→der)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-flast-idx",
      source: "findLast",
      sourceHandle: "r",
      target: "findLastIndex",
      targetHandle: "b",
      label: "valor (undef) vs. índice (-1)",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-flast-rev",
      source: "findLast",
      sourceHandle: "l",
      target: "reverseFind",
      targetHandle: "t",
      label: "directo vs. [...arr].reverse()",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-flast-filter",
      source: "findLast",
      sourceHandle: "r",
      target: "filter",
      targetHandle: "t",
      label: "último match vs. todos []",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="flast-concept">
      <div className="flast-concept-flow">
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

      <div className="flast-detail">
        <div className="flast-detail-header">
          <span className="flast-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="flast-detail-title">{info.title}</h3>
            <p className="flast-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="flast-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="flast-meta-grid">
          {[
            ["Dirección", info.direccion],
            ["Cortocircuito", info.corte],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="flast-meta-item">
              <span className="flast-meta-label">{k}</span>
              <span className="flast-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="flast-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-findlast") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-findlast", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.findLast() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFindLastPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔎</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">findLast()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.findLast()</code> es un método de búsqueda inversa <strong>no mutador</strong> que
          itera un arreglo en orden descendente de índice y devuelve el valor del{" "}
          <strong>primer elemento encontrado desde el final</strong> (es decir, el último elemento del arreglo) que
          satisface la función de prueba (<code>callbackFn</code>). Si ningún elemento cumple la condición, devuelve{" "}
          <code>undefined</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Incorporado en ES2023 (ECMAScript 2023), es el gemelo inverso de <code>find()</code>. Permite localizar la{" "}
          <strong>última ocurrencia</strong> que cumple una condición recorriendo desde <code>length - 1</code> hacia{" "}
          <code>0</code> y deteniéndose de inmediato (cortocircuito) en cuanto halla una coincidencia, sin necesidad
          de copiar ni invertir el arreglo previamente.
        </p>
        <CodeBlock
          code={`const eventos = [\n  { step: 1, ok: true },\n  { step: 2, ok: false },\n  { step: 3, ok: true },\n  { step: 4, ok: false },\n];\n\nconst ultimoOk = eventos.findLast((e) => e.ok);\n// ultimoOk → { step: 3, ok: true } (busca desde el final y corta en el índice 2)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Obtener el último registro válido, último intento exitoso o última interacción que cumpla un criterio.</li>
          <li>Evitar recorrer toda la lista de principio a fin cuando el resultado más reciente suele estar cerca del final.</li>
          <li>Sustituir la expresión <code>[...arr].reverse().find(...)</code> con una intención más clara y directa.</li>
          <li>Inspeccionar el estado más reciente que satisface una regla sin mutar ni reordenar el arreglo.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.findLast(callbackFn, thisArg)</code>, JavaScript comienza en el índice{" "}
          <code>array.length - 1</code> y retrocede de uno en uno hasta <code>0</code> sobre el arreglo original sin
          mutarlo (los huecos en arreglos dispersos también se evalúan como <code>undefined</code>). En cada paso
          ejecuta <code>callbackFn(element, index, array)</code>; si devuelve <strong>truthy</strong>, corta el
          recorrido inverso y retorna ese elemento; si llega al inicio sin coincidencias, retorna{" "}
          <code>undefined</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="flast-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado
                invocada en orden descendente de índice (<code>length - 1</code> hasta <code>0</code>) hasta obtener un
                retorno <em>truthy</em>:
                <ul>
                  <li><code>element</code>: elemento actual evaluado.</li>
                  <li><code>index</code>: índice actual del elemento (sigue siendo su índice real dentro del arreglo, de <code>0</code> a <code>length - 1</code>).</li>
                  <li><code>array</code>: arreglo original sobre el que se invocó <code>findLast()</code>.</li>
                </ul>
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor asignado como <code>this</code> al ejecutar{" "}
                <code>callbackFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>Element | undefined</code></p>
            <p className="param-note">
              El valor del primer elemento encontrado en orden inverso (es decir, el{" "}
              <strong>último elemento del arreglo</strong> que cumple la condición), o <code>undefined</code> si ninguno
              cumple (o si el arreglo está vacío).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="flast-subblock">
          <h3 className="flast-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Mirá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, …, <code>[n-1]</code>). Al ejecutar{" "}
            <strong>de corrido</strong> o <strong>paso a paso</strong>, el cursor inicia en <code>length - 1</code> y
            retrocede hacia <code>[0]</code>: si es <em>falsy</em> continúa hacia atrás; si es{" "}
            <em>truthy</em> corta al instante, atenúa las celdas anteriores no visitadas y muestra el valor
            hallado o <code>undefined</code>.
          </p>
          <FindLastSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda inversa */}
        <div className="flast-subblock">
          <h3 className="flast-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda inversa</h3>
          <p className="muted">
            Sigue el recorrido inverso desde <code>array.length - 1</code> hasta <code>0</code> sin mutar el arreglo
            original, observando el corte ante <em>truthy</em> y la doble salida final.
          </p>
          <FindLastExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Último número mayor a un umbral</h4>
            <CodeBlock code={`const nums = [18, 4, 25, 7, 12];\nconst ultimoMayor10 = nums.findLast((n) => n > 10);\n// → 12 (evalúa 12 en [4] → truthy y corta)`} />
          </div>
          <div className="example-item">
            <h4>2. Último objeto con estado específico</h4>
            <CodeBlock
              code={`const tareas = [\n  { id: 1, estado: "ok" },\n  { id: 2, estado: "error" },\n  { id: 3, estado: "ok" },\n  { id: 4, estado: "error" },\n];\nconst ultimoOk = tareas.findLast((item) => item.estado === "ok");\n// → { id: 3, estado: "ok" }`}
            />
          </div>
          <div className="example-item">
            <h4>3. El parámetro index conserva su índice real</h4>
            <CodeBlock
              code={`const letras = ["a", "b", "c", "d"];\n// index vale 3, luego 2, luego 1...\nconst match = letras.findLast((el, idx) => idx < 4 && el === "c");\n// → "c" (su índice real es 2)`}
            />
          </div>
          <div className="example-item">
            <h4>4. Sin coincidencias → undefined</h4>
            <CodeBlock code={`const puntajes = [10, 45, 90, 120];\nconst r = puntajes.findLast((n) => n > 200);\n// → undefined`} />
          </div>
          <div className="example-item">
            <h4>5. Arreglo disperso (huecos evaluados como undefined)</h4>
            <CodeBlock
              code={`const disperso = ["inicio", , "fin"];\nconst hueco = disperso.findLast((el) => el === undefined);\n// → undefined (en el índice 1)`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const regla = { umbral: 50 };\nconst lecturas = [80, 20, 65, 30];\nconst ultimaAlta = lecturas.findLast(function (x) {\n  return x >= this.umbral;\n}, regla);\n// → 65`}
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
              <strong>Creer que index cuenta desde el final</strong>
              Aunque <code>findLast()</code> empiece en <code>length - 1</code>, el parámetro <code>index</code> dentro
              de <code>callbackFn</code> siempre es el <strong>índice real del elemento</strong> dentro del arreglo (
              <code>0</code> a <code>length - 1</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno de findLast() con el de findLastIndex()</strong>
              <code>findLast()</code> devuelve el <strong>valor del elemento</strong> encontrado (o{" "}
              <code>undefined</code>); <code>findLastIndex()</code> devuelve su <strong>índice</strong> (o{" "}
              <code>-1</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar [...arr].reverse().find(...) sin necesidad</strong>
              <code>findLast()</code> ya busca desde el final con cortocircuito sin tener que clonar ni invertir una
              copia del arreglo.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un arreglo con todas las coincidencias</strong>
              <code>findLast()</code> devuelve un <strong>único elemento</strong> (el último que cumple la condición) o{" "}
              <code>undefined</code>, no un arreglo con todas las coincidencias.
            </div>
          </div>
        </div>

        <FindLastChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Última transacción o commit válido:</strong> obtener el último evento
            confirmado en un historial cronológico ascendente.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Último checkpoint o punto de guardado:</strong> localizar la última marca
            superada antes de un fallo o retroceso.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Última notificación o mensaje que cumple un filtro:</strong> recuperar el
            ítem más reciente de un tipo dado sin invertir la lista en UI.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Lectura de cola o bitácora sin mutar:</strong> consultar la última entrada
            relevante conservando el orden original del arreglo.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          Relacioná <code>findLast()</code> con su par directo <code>find()</code>, su par de índice{" "}
          <code>findLastIndex()</code>, la alternativa previa <code>[...arr].reverse().find(...)</code> y el filtrado
          completo <code>filter()</code>. <strong>Hacé clic en cualquier nodo</strong> para inspeccionar su ficha.
        </p>

        <FindLastConceptMap />

        <div className="map-notes">
          <p>
            <strong>Par directo (find()):</strong> misma lógica de coincidencia y cortocircuito, pero{" "}
            <code>find()</code> recorre de izquierda a derecha (<code>0 → length - 1</code>) y devuelve el primer
            elemento que cumple; <code>findLast()</code> recorre de derecha a izquierda (
            <code>length - 1 → 0</code>) y devuelve el último que cumple.
          </p>
          <p>
            <strong>Par de índice inverso (findLastIndex()):</strong> devuelve el índice (<code>0..n-1</code> o{" "}
            <code>-1</code>) en lugar del valor del elemento encontrado.
          </p>
          <p>
            <strong>Alternativa previa ([...arr].reverse().find(...)):</strong> <code>findLast()</code> logra el mismo
            resultado de forma más directa y sin invertir el arreglo.
          </p>
          <p>
            <strong>Filtrado completo (filter()):</strong> devuelve todos los elementos que cumplen la condición en un
            nuevo arreglo, en vez de detenerse en el último.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>findLast()</code> es como <strong>revisar una pila de recibos desde el de arriba hacia abajo</strong>{" "}
            para encontrar el último recibo de un proveedor: empezás por el más reciente, anotás su número de folio
            real y, apenas ves el que coincide, te quedás con ese recibo y dejás de revisar los de más abajo. Si
            llegás al fondo sin hallarlo, devolvés <code>undefined</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/findLast"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.findLast()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2023 (ES14) — Array.prototype.findLast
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
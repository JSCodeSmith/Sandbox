import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayFindLastIndexPage.css";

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

/* ══════════════════════════════════════════════
   React Flow — nodos personalizados
   ══════════════════════════════════════════════ */
function FindLastIndexFlowNode({ data }) {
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

function FindLastIndexConceptNode({ data }) {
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

const nodeTypes = { flidxFlow: FindLastIndexFlowNode, flidxConcept: FindLastIndexConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "gt20",
    label: "n > 20",
    expr: "n > 20",
    items: [5, 12, 25, 8, 40, 3],
    display: (x) => String(x),
  },
  {
    id: "admin",
    label: 'item.rol === "admin"',
    expr: 'item.rol === "admin"',
    items: [
      { rol: "admin" },
      { rol: "user" },
      { rol: "admin" },
      { rol: "user" },
    ],
    display: (x) => `"${x.rol}"`,
  },
  {
    id: "idx3",
    label: "idx < 3",
    expr: "idx < 3",
    items: [10, 20, 30, 40, 50],
    display: (x) => String(x),
  },
  {
    id: "miss",
    label: "n > 500 (sin match → -1)",
    expr: "n > 500",
    items: [10, 45, 120, 300],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, index, array) {
  const fn = new Function(
    "el",
    "item",
    "n",
    "idx",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  return fn(el, el, el, index, index, array);
}

function FindLastIndexSimulator() {
  const [presetId, setPresetId] = useState("gt20");
  const [customExpr, setCustomExpr] = useState("n > 20");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | found | not_found
  const [resultIndex, setResultIndex] = useState(null); // number | null
  const timerRef = useRef(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const items = preset.items;
  const lastIdx = items.length - 1;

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
    setResultIndex(null);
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
    setResultIndex(null);
    setExprError("");
  };

  const evaluateAt = (idx) => {
    if (idx < 0) {
      setStatus("not_found");
      setResultIndex(-1);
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
      setResultIndex(idx);
      return "done";
    }

    if (idx === 0) {
      setStatus("not_found");
      setResultIndex(-1);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "found" || status === "not_found") return;
    stopTimer();
    const nextIdx = lastIdx - history.length;
    const res = evaluateAt(nextIdx);
    if (res === "continue") {
      setStatus("stepping");
    }
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = lastIdx - history.length;
    if (status === "found" || status === "not_found") {
      setCursor(-1);
      setHistory([]);
      setResultIndex(null);
      startIdx = lastIdx;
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
        <div className="flidx-presets">
          <span className="flidx-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`flidx-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Predicado editable */}
        <div className="flidx-expr-bar">
          <span className="flidx-expr-prefix">callbackFn = (el, idx) =&gt;</span>
          <input
            className="sim-input flidx-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder='Ej: n > 20, item.rol === "admin", idx < 3'
          />
        </div>
        {exprError && <div className="flidx-expr-error">⚠️ {exprError}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {items.length}) · recorrido ← de derecha a izquierda
          </div>
          <div className="sim-array flidx-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isSkipped = status === "found" && i < resultIndex;
              const isStart = status === "idle" && i === lastIdx;

              let cellCls = "sim-cell flidx-cell";
              if (isCurrent && !finished) cellCls += " flidx-evaluating";
              if (isMatch) cellCls += " flidx-match";
              if (isFalsy) cellCls += " flidx-falsy";
              if (isSkipped) cellCls += " flidx-skipped";
              if (isStart) cellCls += " flidx-start";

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
                  {isStart && <span className="flidx-cell-badge start">▶ inicio</span>}
                  {isMatch && <span className="flidx-cell-badge match">✓ TRUTHY · CORTE</span>}
                  {isFalsy && <span className="flidx-cell-badge falsy">✗ falsy</span>}
                  {isSkipped && <span className="flidx-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index flidx-idx-pill ${isMatch ? "win" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value flidx-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="flidx-trace-line">
            {history.length === 0 && (
              <>Listo para recorrer desde <code>index = length - 1 = {lastIdx}</code> hacia <code>0</code> hasta encontrar el primer <code>truthy</code>.</>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> evaluó <strong className="flidx-txt-falsy">falsy</strong> → retrocede a{" "}
                <code>[{cursor - 1}]</code>.
              </>
            )}
            {status === "found" && (
              <>
                Coincidencia en índice <code>[{resultIndex}]</code> →{" "}
                <strong className="flidx-txt-truthy">truthy</strong>. Cortocircuito: devuelve{" "}
                <code>{resultIndex}</code> y atenúa los índices anteriores no visitados.
              </>
            )}
            {status === "not_found" && (
              <>
                Se recorrieron los <code>{items.length}</code> índices sin coincidencias → devuelve{" "}
                <strong className="flidx-txt-miss">-1</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno (índice >= 0 o -1 en rojo/ámbar) */}
        <div
          className={`flidx-return ${
            status === "found" ? "has" : status === "not_found" ? "is-miss" : ""
          }`}
        >
          <div className="flidx-return-label">📤 Índice de retorno de findLastIndex()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${resultIndex}`}
              className="flidx-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultIndex !== null ? resultIndex : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="flidx-return-type">
            {status === "found" &&
              `Entero >= 0 (posición real, no contada desde el final) · typeof → "number"`}
            {status === "not_found" &&
              'Sin coincidencia → retorna -1 (nunca false ni undefined) · typeof → "number"'}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Evaluando índices en orden descendente…"}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Buscando…" : "Ejecutar completo"}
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
          <span className="state-label">índices evaluados</span>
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
            Orden descendente <code>length - 1 → 0</code> con corte inmediato al primer <code>truthy</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">valor devuelto (entero)</span>
          <span
            className="state-value accent"
            style={{
              color:
                status === "found"
                  ? "#4ade80"
                  : status === "not_found"
                    ? "#f87171"
                    : "#4a9eff",
            }}
          >
            {resultIndex !== null ? resultIndex : cursor >= 0 ? `evaluando [${cursor}]` : "—"}
          </span>
          <span className="state-desc">
            Siempre retorna un <code>number</code>: índice <code>0..n-1</code> o <code>-1</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación del original</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · INTACTO
          </span>
          <span className="state-desc">
            Solo lee posiciones; nunca modifica el arreglo ni cambia su <code>length</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge flidx-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 EVALUANDO"}
            {status === "found" && `🟢 ÍNDICE ${resultIndex}`}
            {status === "not_found" && "🔴 RETORNO -1"}
          </span>
          <span className="state-desc">
            {status === "idle" && `Arranque inmediato listo desde índice ${lastIdx}.`}
            {(status === "running" || status === "stepping") && "Ejecutando callbackFn(el, index, array)…"}
            {status === "found" && "Último índice truthy localizado; recorrido cortado."}
            {status === "not_found" && "Ningún índice cumplió; devolvió -1."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + BÚSQUEDA INVERSA
   ══════════════════════════════════════════════ */
const SEQ_ARRAY = [12, 34, 65, 20];

const SEQ_CODE = [
  { tag: "paso 1 · iniciar", line: "let index = arr.length - 1; // visita huecos dispersos como undefined" },
  { tag: "paso 2 · evaluar", line: "const ok = Boolean(callbackFn(arr[index], index, arr));" },
  { tag: "paso 3 · decidir", line: "if (ok) return index; // corta y devuelve la posición" },
  { tag: "paso 4 · agotar", line: "index--; // si index < 0 → return -1" },
];

function FindLastIndexExecutionFlow() {
  const [scenario, setScenario] = useState("hit"); // hit | miss
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isHit = scenario === "hit";
  const path = isHit
    ? ["s1", "s2", "s3_yes", "outs"]
    : ["s1", "s2", "s3_no", "s4_end", "outs"];
  const lastStep = path.length - 1;
  const lineMap = isHit ? [0, 1, 2, 2] : [0, 1, 3, 3, 3];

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
      type: "flidxFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "index = length - 1 (sin mutar)",
        desc: "huecos dispersos = undefined",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "flidxFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isHit ? "[3] (20) falsy → [2] (65 > 50) truthy" : "todos retornan falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "flidxFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUTHY (CORTE)",
        title: "Cortar recorrido en [2]",
        desc: "no evalúa índices [1] ni [0]",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "flidxFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSY (RETROCEDER)",
        title: "index - 1 hasta llegar a 0",
        desc: "sin coincidencias",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "flidxFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "index < 0",
        desc: "prepara retorno entero -1",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "flidxFlow",
      position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isHit ? "intacto · corte en [2]" : "intacto · 4 evals",
        desc: "arreglo sin cambios",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "flidxFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return 2" : "return -1",
        desc: isHit ? "índice hallado (0..n-1)" : "código de no encontrado",
        color: isHit ? "#4ade80" : "#f87171",
        state: stateOf("outRet"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3_yes", "truthy"],
    ["s2", "s3_no", "falsy"],
    ["s3_no", "s4_end", "fin"],
    ["s3_yes", "outOrig", ""],
    ["s3_yes", "outRet", ""],
    ["s4_end", "outOrig", ""],
    ["s4_end", "outRet", ""],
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
        <div className="flidx-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [12, 34, 65, 20].findLastIndex(n =&gt; n &gt; 50)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [12, 34, 65, 20].findLastIndex(n =&gt; n &gt; 500)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de findLastIndex()</div>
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

          {/* Diagrama de búsqueda inversa por índice */}
          <div className="flidx-search-strip">
            <div className="flidx-search-strip-title">🔎 Mapa de índices visitados en [12, 34, 65, 20] (←)</div>
            <div className="flidx-search-cells">
              {SEQ_ARRAY.map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx > 2) { tag = "← falsy"; cls = "falsy"; }
                    else if (idx === 2) { tag = "retorna 2"; cls = "match"; }
                    else { tag = "cortado"; cls = "skipped"; }
                  } else {
                    tag = "← falsy";
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`flidx-mini-cell ${cls}`}>
                    <span className="flidx-mini-idx">[{idx}]</span>
                    <span className="flidx-mini-val">{val}</span>
                    <span className="flidx-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: arreglo intacto + retorno = 2"}
            {finished && !isHit && "✅ Doble salida: arreglo intacto + retorno = -1"}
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
    code: `const arr = ["a", "b", "c"];\nconst idx = arr.findLastIndex((x) => x === "z");\nconsole.log(arr[idx]);`,
    question: "⚠️ Caso trampa: ¿qué imprime en consola?",
    hint: 'Cuando "z" no existe, findLastIndex() devuelve -1. En JavaScript, arr[-1] busca una propiedad llamada "-1".',
    options: [
      { text: "undefined", correct: true, feedback: "✅ idx es -1, y arr[-1] no existe en el arreglo (no es como .at(-1)), así que da undefined." },
      { text: '"c"', correct: false, feedback: "❌ Los corchetes arr[-1] no cuentan desde el final; eso solo ocurre con arr.at(-1)." },
      { text: "RangeError: Index out of bounds", correct: false, feedback: "❌ JavaScript no lanza excepción al leer un índice fuera de rango." },
      { text: "-1", correct: false, feedback: "❌ -1 es el valor de `idx`, pero se imprimió `arr[idx]`." },
    ],
    explanation: "Siempre validá `if (idx !== -1)` antes de indexar `arr[idx]` o pasarlo a `splice(idx, 1)`.",
  },
  {
    code: `const nums = [10, 20, 30];\nconst idx = nums.findLastIndex((n) => n === 10);\nif (idx) {\n  console.log("Encontrado");\n} else {\n  console.log("No encontrado");\n}`,
    question: "⚠️ Caso trampa: ¿qué imprime este código?",
    hint: "El 10 está en el índice 0. En JavaScript, el número 0 es falsy dentro de un `if (idx)`.",
    options: [
      { text: '"No encontrado"', correct: true, feedback: "✅ idx es 0, y 0 es falsy en un if(). Debiste escribir `if (idx !== -1)`." },
      { text: '"Encontrado"', correct: false, feedback: "❌ Aunque el elemento existe, su índice es 0 y `if (0)` evalúa a false." },
      { text: "undefined", correct: false, feedback: "❌ El if/else siempre ejecuta una de las dos ramas." },
      { text: "ReferenceError", correct: false, feedback: "❌ La sintaxis es válida, el error es lógico por evaluar `if (idx)`." },
    ],
    explanation: "El índice `0` es válido pero falsy. Nunca uses `if (idx)` con findLastIndex(); usá `if (idx !== -1)`.",
  },
  {
    code: `const tareas = [\n  { id: 101, ok: true },\n  { id: 102, ok: false },\n  { id: 103, ok: true },\n];\nconst res = tareas.findLastIndex((t) => t.ok);`,
    question: "¿Qué devuelve `res`?",
    hint: "No confundas findLastIndex() con findLast(). Uno devuelve la posición numérica y el otro el objeto.",
    options: [
      { text: "2", correct: true, feedback: "✅ La última tarea con `ok: true` está en la posición 2." },
      { text: "{ id: 103, ok: true }", correct: false, feedback: "❌ Ese es el retorno de findLast(), no de findLastIndex()." },
      { text: "0", correct: false, feedback: "❌ Ese sería el resultado de findIndex(), que busca desde el inicio." },
      { text: "103", correct: false, feedback: "❌ 103 es la propiedad `id` del objeto, no su índice en el arreglo." },
    ],
    explanation: "findLastIndex() retorna el índice entero (`2`), mientras que `tareas.findLast(...)` retornaría `{ id: 103, ok: true }`.",
  },
  {
    code: `const precios = [15, 25, 40];\nconst pos = precios.findLastIndex((p) => p > 100);`,
    question: "¿Qué valor recibe `pos` cuando ningún elemento cumple?",
    hint: "A diferencia de findLast() (undefined) o some() (false), findLastIndex() siempre retorna un entero.",
    options: [
      { text: "-1", correct: true, feedback: "✅ -1 es el valor estándar de “no encontrado” en findLastIndex(), findIndex() y lastIndexOf()." },
      { text: "undefined", correct: false, feedback: "❌ undefined lo devuelve findLast(), no findLastIndex()." },
      { text: "false", correct: false, feedback: "❌ findLastIndex() nunca devuelve booleanos." },
      { text: "null", correct: false, feedback: "❌ Nunca devuelve null." },
    ],
    explanation: "Cuando ningún elemento satisface callbackFn (o el arreglo está vacío), findLastIndex() devuelve `-1`.",
  },
  {
    code: `const users = [{ name: "Ana" }, { name: "Bob" }, { name: "Bob" }];\nconst a = users.lastIndexOf({ name: "Bob" });\nconst b = users.findLastIndex((u) => u.name === "Bob");`,
    question: "¿Cuánto valen `a` y `b`?",
    hint: "lastIndexOf() compara referencias con `===`. Dos literales `{ name: 'Bob' }` son objetos distintos en memoria.",
    options: [
      { text: "a = -1   ·   b = 2", correct: true, feedback: "✅ lastIndexOf falla con objetos nuevos por referencia; findLastIndex evalúa propiedades con predicado y halla el último Bob." },
      { text: "a = 2   ·   b = 2", correct: false, feedback: "❌ `{ name: 'Bob' } === { name: 'Bob' }` es false en JavaScript." },
      { text: "a = -1   ·   b = -1", correct: false, feedback: "❌ findLastIndex() sí lo encuentra porque compara `u.name === 'Bob'`." },
      { text: "a = 2   ·   b = 1", correct: false, feedback: "❌ lastIndexOf no halla el objeto literal, y findLastIndex devuelve el último Bob (índice 2), no el primero." },
    ],
    explanation: "Usá `lastIndexOf()` para primitivos o referencias idénticas, y `findLastIndex()` cuando necesites comparar propiedades o condiciones.",
  },
  {
    code: `const disperso = [10, , 30]; // hueco en índice 1\nconst visitados = [];\ndisperso.findLastIndex((v, i) => {\n  visitados.push([i, v]);\n  return v === 10;\n});\nconsole.log(visitados);`,
    question: "⚠️ Caso trampa: ¿qué pasa con el hueco en el índice 1?",
    hint: "A diferencia de forEach() o map() que saltan huecos, findLastIndex() visita TODOS los índices de length - 1 a 0.",
    options: [
      { text: "[[2, 30], [1, undefined], [0, 10]]", correct: true, feedback: "✅ findLastIndex() visita el hueco en [1] tratándolo como `undefined` antes de llegar al [0]." },
      { text: "[[2, 30], [0, 10]]", correct: false, feedback: "❌ findLastIndex() no salta huecos dispersos; los evalúa como undefined." },
      { text: "[[0, 10], [1, undefined], [2, 30]]", correct: false, feedback: "❌ Ese es el orden ascendente de findIndex(); findLastIndex() recorre al revés." },
      { text: "Lanza TypeError en el índice 1", correct: false, feedback: "❌ Lo evalúa sin error pasando `undefined` como `element`." },
    ],
    explanation: "En arreglos dispersos (`[10, , 30]`), `findLastIndex()` invoca el callback en cada índice, de atrás hacia adelante, pasando `undefined` en los huecos.",
  },
  {
    code: `const items = ["x", "y", "z"];\nconst idx = items.findLastIndex((el) => el === "no-existe");\nitems.splice(idx, 1);\nconsole.log(items);`,
    question: "⚠️ Caso trampa: ¿qué queda en `items`?",
    hint: "idx vale -1. ¿Qué hace `items.splice(-1, 1)` cuando recibe un índice negativo?",
    options: [
      { text: '["x", "y"] (eliminó el último por error)', correct: true, feedback: '✅ splice(-1, 1) interpreta -1 como el último elemento y borra "z".' },
      { text: '["x", "y", "z"]', correct: false, feedback: "❌ splice() acepta índices negativos desde el final, así que sí muta el arreglo." },
      { text: '["y", "z"]', correct: false, feedback: "❌ -1 apunta al último elemento, no al primero." },
      { text: "[]", correct: false, feedback: "❌ Solo elimina 1 elemento (`deleteCount = 1`)." },
    ],
    explanation: "Este es uno de los bugs más peligrosos en JS: pasar `-1` de findLastIndex() directo a `splice(idx, 1)` borra el último elemento.",
  },
  {
    code: `const nums = [5, 20, 30, 20, 50];\nconst i1 = nums.findIndex((n) => n === 20);\nconst i2 = nums.findLastIndex((n) => n === 20);`,
    question: "¿Cuánto valen `i1` e `i2`?",
    hint: "findIndex() empieza en 0; findLastIndex() empieza en length - 1 (4).",
    options: [
      { text: "i1 = 1   ·   i2 = 3", correct: true, feedback: "✅ El primer 20 está en el índice 1 y el último en el índice 3." },
      { text: "i1 = 1   ·   i2 = 1", correct: false, feedback: "❌ findLastIndex() recorre de derecha a izquierda, así que halla el del índice 3." },
      { text: "i1 = 20   ·   i2 = 20", correct: false, feedback: "❌ Ambos devuelven índices, no el valor 20." },
      { text: "i1 = 3   ·   i2 = 1", correct: false, feedback: "❌ Invertiste el orden de búsqueda de cada método." },
    ],
    explanation: "`findIndex()` busca de izquierda a derecha; `findLastIndex()` busca de derecha a izquierda.",
  },
  {
    code: `const nums = [3, 8, 8, 1];\nconst idx = nums.findLastIndex((n) => n === 8);`,
    question: "⚠️ Caso trampa: ¿qué vale `idx`?",
    hint: "Aunque la búsqueda empiece por el final, el índice devuelto es siempre la posición real dentro del arreglo.",
    options: [
      { text: "2", correct: true, feedback: "✅ El último 8 está en la posición real 2 (contando desde 0 a la izquierda)." },
      { text: "1", correct: false, feedback: "❌ Ese sería el 8 del medio (el primero), o un conteo relativo al final; findLastIndex() devuelve la posición real del último 8." },
      { text: "8", correct: false, feedback: "❌ 8 es el valor del elemento, no su posición." },
      { text: "-1", correct: false, feedback: "❌ Sí existe una coincidencia, así que no devuelve -1." },
    ],
    explanation: "findLastIndex() recorre desde atrás, pero devuelve el índice real (`0` a `length - 1`), nunca un índice relativo al final.",
  },
  {
    code: `const vacío = [];\nconst r = vacío.findLastIndex(() => true);`,
    question: "¿Qué devuelve `r` sobre un arreglo vacío?",
    hint: "Si `length === 0`, el bucle de length - 1 a 0 no ejecuta ni una sola iteración.",
    options: [
      { text: "-1", correct: true, feedback: "✅ Con length === 0 nunca entra al callback y devuelve directamente -1." },
      { text: "0", correct: false, feedback: "❌ El índice 0 no existe en un arreglo vacío." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve -1, no undefined." },
      { text: "true", correct: false, feedback: "❌ El callback nunca llega a ejecutarse." },
    ],
    explanation: "Sobre `[]`, `findLastIndex()` siempre retorna `-1` sin invocar `callbackFn`.",
  },
  {
    code: `const datos = [10, 20, 30];\nconst r = datos.findLastIndex((el, i) => {\n  if (i === 2) datos.push(40);\n  return el === 40;\n});`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: "findLastIndex() fija el punto de partida (`length - 1` inicial = 2) antes de empezar a iterar.",
    options: [
      { text: "-1", correct: true, feedback: "✅ El rango se fija con length = 3 al inicio; el elemento agregado en el índice 3 nunca se visita." },
      { text: "3", correct: false, feedback: "❌ Aunque el 40 se agrega al arreglo, findLastIndex() parte del índice 2 y no lo visita." },
      { text: "2", correct: false, feedback: "❌ En i === 2 el callback retorna `30 === 40` (false)." },
      { text: "Bucle infinito", correct: false, feedback: "❌ Nunca entra en bucle infinito porque el límite se captura al iniciar." },
    ],
    explanation: "La especificación ECMAScript fija la longitud al comienzo de `findLastIndex()`: los elementos agregados después no se visitan.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás findLastIndex() al 100%: recorrido inverso, -1 con splice e índices reales." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá los detalles de -1 e índice 0." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la lista de errores frecuentes y volvé a intentarlo." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Usá el simulador paso a paso y reintentá los retos." };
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

function FindLastIndexChallenge() {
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
  findLastIndex: {
    emoji: "🔎",
    title: "findLastIndex()",
    desc: "índice de la última coincidencia (o -1)",
    code: `const items = [{ id: 1 }, { id: 2 }, { id: 2 }];\nconst idx = items.findLastIndex((x) => x.id === 2);\n// idx = 2 (o -1 si no existe)`,
    role: "Núcleo de esta página: evalúa callbackFn de length - 1 a 0 con cortocircuito y devuelve la posición real entera (>= 0) de la última coincidencia o -1.",
    criterio: "predicado fn",
    direccion: "length-1 → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  findLast: {
    emoji: "🎯",
    title: "findLast()",
    desc: "par de valor inverso (elemento | undefined)",
    code: `const items = [{ id: 1 }, { id: 2, v: "a" }, { id: 2, v: "b" }];\nconst obj = items.findLast((x) => x.id === 2);\n// obj = { id: 2, v: "b" } (o undefined)`,
    role: "Par de valor inverso: mismo recorrido (length - 1 → 0) y cortocircuito, pero devuelve el elemento en sí en lugar de su índice.",
    criterio: "predicado fn",
    direccion: "length-1 → 0",
    retorno: "elemento | undefined",
    muta: "NO",
  },
  findIndex: {
    emoji: "🔍",
    title: "findIndex()",
    desc: "búsqueda directa (0 → length-1)",
    code: `const nums = [10, 20, 30, 20];\nnums.findIndex((n) => n === 20);     // 1\nnums.findLastIndex((n) => n === 20); // 3`,
    role: "Búsqueda directa por índice: misma lógica de predicado y retorno de índice o -1, pero recorre de izquierda a derecha y devuelve la primera coincidencia.",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  lastIndexOf: {
    emoji: "📍",
    title: "lastIndexOf()",
    desc: "valor exacto (===) desde el final",
    code: `const letras = ["a", "b", "a"];\nletras.lastIndexOf("a"); // 2\nletras.lastIndexOf("z"); // -1`,
    role: "Búsqueda por igualdad estricta (===) desde el final: no acepta función predicado; sirve para valores primitivos o referencias idénticas.",
    criterio: "valor exacto (===)",
    direccion: "length-1 → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  splice: {
    emoji: "✂️",
    title: "splice() / toSpliced()",
    desc: "edición posicional con idx",
    code: `const idx = arr.findLastIndex((x) => x.id === 2);\nif (idx !== -1) {\n  arr.splice(idx, 1); // o arr.toSpliced(idx, 1)\n}`,
    role: "Edición posicional: el índice devuelto por findLastIndex() se usa como argumento `start` tras validar `idx !== -1`.",
    criterio: "índice start",
    direccion: "posición exacta",
    retorno: "eliminados / nuevo array",
    muta: "splice SÍ / toSpliced NO",
  },
};

function FindLastIndexConceptMap() {
  const [selected, setSelected] = useState("findLastIndex");

  const base = [
    { id: "findLastIndex", position: { x: 330, y: 185 } },
    { id: "findLast", position: { x: 30, y: 20 } },
    { id: "findIndex", position: { x: 620, y: 20 } },
    { id: "lastIndexOf", position: { x: 30, y: 350 } },
    { id: "splice", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "flidxConcept",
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
      id: "e-flidx-findLast",
      source: "findLastIndex",
      sourceHandle: "l",
      target: "findLast",
      targetHandle: "b",
      label: "índice (-1) vs. valor (undefined)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-flidx-findIndex",
      source: "findLastIndex",
      sourceHandle: "r",
      target: "findIndex",
      targetHandle: "b",
      label: "n-1 → 0 vs. 0 → n-1",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-flidx-lastIndexOf",
      source: "findLastIndex",
      sourceHandle: "l",
      target: "lastIndexOf",
      targetHandle: "t",
      label: "predicado fn vs. === exacto",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-flidx-splice",
      source: "findLastIndex",
      sourceHandle: "r",
      target: "splice",
      targetHandle: "t",
      label: "idx !== -1 → start",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="flidx-concept">
      <div className="flidx-concept-flow">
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

      <div className="flidx-detail">
        <div className="flidx-detail-header">
          <span className="flidx-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="flidx-detail-title">{info.title}</h3>
            <p className="flidx-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="flidx-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="flidx-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="flidx-meta-item">
              <span className="flidx-meta-label">{k}</span>
              <span className="flidx-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="flidx-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-findlastindex") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-findlastindex", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.findLastIndex() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFindLastIndexPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔎</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">findLastIndex()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.findLastIndex()</code> es un método de búsqueda <strong>no mutador</strong> que
          recorre el arreglo de atrás hacia adelante y devuelve el <strong>índice</strong> del último elemento que
          satisface la función de prueba proporcionada (<code>callbackFn</code>). Si ningún elemento cumple la
          condición, devuelve <code>-1</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES2023, es el espejo inverso de <code>findIndex()</code> y el compañero posicional de{" "}
          <code>findLast()</code>. En lugar de entregar el elemento encontrado, entrega su{" "}
          <strong>coordenada numérica entera real</strong> (<code>0</code> hasta <code>length - 1</code>), aunque
          la búsqueda haya empezado desde el final. A diferencia de <code>lastIndexOf()</code>, permite buscar
          posiciones mediante condiciones complejas sobre objetos o rangos, y corta la ejecución apenas encuentra
          la primera coincidencia en el recorrido inverso.
        </p>
        <CodeBlock
          code={`const pedidos = [\n  { id: 1, estado: "pagado" },\n  { id: 2, estado: "pendiente" },\n  { id: 3, estado: "pendiente" },\n];\n\nconst idx = pedidos.findLastIndex((p) => p.estado === "pendiente");\n// idx → 2 (el último pendiente; findIndex() daría 1)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Localizar la posición de la <strong>última</strong> ocurrencia que cumple una condición, para eliminarla o reemplazarla con <code>splice()</code>, <code>toSpliced()</code> o <code>with()</code>.</li>
          <li>Determinar hasta dónde conservar un arreglo con <code>slice(0, idx + 1)</code> a partir de una condición dinámica.</li>
          <li>Encontrar el elemento más reciente de una lista cronológica (logs, mensajes, versiones) y conocer su posición.</li>
          <li>Reemplazar bucles <code>for</code> inversos manuales cuando necesitás el índice de la última coincidencia.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.findLastIndex(callbackFn, thisArg)</code>, JavaScript captura la longitud inicial
          del arreglo y recorre los índices de forma descendente desde <code>length - 1</code> hasta{" "}
          <code>0</code> (visitando también los huecos en arreglos dispersos como <code>undefined</code>). Si{" "}
          <code>callbackFn</code> devuelve un valor <strong>truthy</strong>, corta el bucle inmediatamente y retorna
          ese índice; si agota todos los elementos sin éxito, retorna <code>-1</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="flidx-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado
                invocada en orden descendente de índice (<code>length - 1</code> hacia <code>0</code>) hasta que
                devuelva un valor <em>truthy</em>:
                <ul>
                  <li><code>element</code>: elemento actual evaluado.</li>
                  <li><code>index</code>: índice real del elemento dentro del arreglo (<code>0</code> a <code>length - 1</code>).</li>
                  <li><code>array</code>: arreglo original sobre el que se invocó <code>findLastIndex()</code>.</li>
                </ul>
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor utilizado como <code>this</code> dentro de{" "}
                <code>callbackFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>number</code> (entero)</p>
            <p className="param-note">
              Un número entero: el índice (<code>&gt;= 0</code>) del último elemento del arreglo que cumple la
              condición, o <code>-1</code> si ningún elemento la satisface (o si el arreglo está vacío).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="flidx-subblock">
          <h3 className="flidx-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) junto a sus valores.
            Probá presets o escribí tu condición (usando <code>item</code>, <code>n</code>, <code>el</code>,{" "}
            <code>idx</code> o <code>index</code>). El cursor arranca en <code>length - 1</code> y retrocede: al
            encontrar <em>truthy</em> se activa el <strong>cortocircuito</strong> y atenúa las celdas anteriores sin
            visitar; si no hay coincidencias, verás el retorno <code>-1</code> resaltado.
          </p>
          <FindLastIndexSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda inversa */}
        <div className="flidx-subblock">
          <h3 className="flidx-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda inversa</h3>
          <p className="muted">
            Desglosa paso a paso el recorrido desde <code>index = length - 1</code> sin mutar el arreglo original,
            mostrando el corte ante <em>truthy</em> o el agotamiento hasta <code>0</code> con retorno{" "}
            <code>-1</code>.
          </p>
          <FindLastIndexExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Encontrar el índice del último objeto por rol</h4>
            <CodeBlock
              code={`const usuarios = [\n  { nombre: "Ana", rol: "admin" },\n  { nombre: "Luis", rol: "user" },\n  { nombre: "Mia", rol: "admin" },\n  { nombre: "Leo", rol: "user" },\n];\nconst idx = usuarios.findLastIndex((item) => item.rol === "admin");\n// → 2`}
            />
          </div>
          <div className="example-item">
            <h4>2. Buscar por condición numérica</h4>
            <CodeBlock
              code={`const puntajes = [12, 34, 65, 20];\nconst ultimoAlto = puntajes.findLastIndex((n) => n > 20);\n// → 2`}
            />
          </div>
          <div className="example-item">
            <h4>3. Resultado -1 cuando no hay coincidencia</h4>
            <CodeBlock
              code={`const colores = ["rojo", "verde", "azul"];\nconst idx = colores.findLastIndex((c) => c === "amarillo");\n// → -1`}
            />
          </div>
          <div className="example-item">
            <h4>4. Combinar con splice() o toSpliced() validando idx !== -1</h4>
            <CodeBlock
              code={`const tareas = [{ id: 1 }, { id: 2 }, { id: 2 }, { id: 3 }];\nconst idx = tareas.findLastIndex((t) => t.id === 2);\nif (idx !== -1) {\n  const sinUltima = tareas.toSpliced(idx, 1); // [{ id: 1 }, { id: 2 }, { id: 3 }]\n}`}
            />
          </div>
          <div className="example-item">
            <h4>5. Recorrido sobre arreglo disperso (visita huecos como undefined)</h4>
            <CodeBlock
              code={`const disperso = ["a", , "c"];\nconst huecoIdx = disperso.findLastIndex((el) => el === undefined);\n// → 1 (a diferencia de forEach/map, no salta el hueco)`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const umbral = { limite: 100 };\nconst gastos = [40, 130, 75, 200, 60];\nconst idx = gastos.findLastIndex(function (g) {\n  return g >= this.limite;\n}, umbral);\n// → 3`}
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
              <strong>Usar directamente el resultado sin comprobar idx !== -1</strong>
              Evaluar <code>arr[idx]</code> cuando <code>idx</code> es <code>-1</code> devuelve <code>undefined</code>,
              y pasarlo a <code>arr.splice(-1, 1)</code> elimina el último elemento por error. Además, si el elemento
              está en el índice <code>0</code>, <code>if (idx)</code> evalúa a <code>false</code> porque{" "}
              <code>0</code> es <em>falsy</em>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno de findLastIndex() con el de findLast()</strong>
              <code>findLastIndex()</code> devuelve un número entero (el índice o <code>-1</code>);{" "}
              <code>findLast()</code> devuelve el elemento en sí (o <code>undefined</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve undefined cuando no encuentra nada</strong>
              Si no hay coincidencias (o el arreglo está vacío), <code>findLastIndex()</code> siempre devuelve{" "}
              <code>-1</code>, nunca un booleano ni <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que el índice se cuenta desde el final</strong>
              Aunque el recorrido empieza por atrás, el <code>index</code> devuelto es siempre el índice real de{" "}
              <code>0</code> a <code>length - 1</code>; el último elemento es <code>length - 1</code>, no{" "}
              <code>0</code>.
            </div>
          </div>
        </div>

        <FindLastIndexChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Quitar la última ocurrencia de un ítem en estado:</strong> localizar{" "}
            <code>idx</code> con <code>findLastIndex()</code> y aplicar <code>toSpliced(idx, 1)</code> tras validar{" "}
            <code>idx !== -1</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Último mensaje o evento de cierto tipo:</strong> ubicar en un chat o log
            cronológico el índice del último mensaje de un usuario o del último error registrado.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Recortar hasta el último elemento válido:</strong> hallar el último
            índice que cumple una regla y conservar solo hasta ahí con <code>slice(0, idx + 1)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Insertar después de la última coincidencia:</strong> encontrar la
            última posición de una categoría y usar <code>toSpliced(idx + 1, 0, nuevo)</code> para agrupar
            elementos nuevos junto a sus pares.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>findLastIndex()</code> se conecta directamente con <code>findLast()</code>, <code>findIndex()</code>,{" "}
          <code>lastIndexOf()</code> y las operaciones posicionales <code>splice()</code> / <code>toSpliced()</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <FindLastIndexConceptMap />

        <div className="map-notes">
          <p>
            <strong>Par de valor inverso (findLast()):</strong> mismo recorrido inverso (<code>length - 1</code> →{" "}
            <code>0</code>) y cortocircuito, pero <code>findLast()</code> devuelve el elemento (o{" "}
            <code>undefined</code>) y <code>findLastIndex()</code> devuelve el índice (o <code>-1</code>).
          </p>
          <p>
            <strong>Búsqueda directa por índice (findIndex()):</strong> misma lógica de predicado y retorno de
            índice o <code>-1</code>, pero recorre de izquierda a derecha (<code>0</code> →{" "}
            <code>length - 1</code>) y devuelve la primera coincidencia.
          </p>
          <p>
            <strong>Búsqueda de valor exacto desde el final (lastIndexOf()):</strong> busca igualdad estricta (
            <code>===</code>) directamente por valor desde el final, sin función predicado, y devuelve el índice o{" "}
            <code>-1</code>.
          </p>
          <p>
            <strong>Edición posicional (splice() / toSpliced()):</strong> el índice devuelto permite operar sobre la
            posición hallada, previa validación de <code>idx !== -1</code>.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>findLastIndex()</code> es como <strong>revisar los casilleros de un pasillo empezando por el
            último</strong> y caminando hacia la entrada: cuando ves el paquete que cumple la descripción, no te lo
            llevás, simplemente anotás el <strong>número de puerta</strong> (<code>idx</code>), que es el mismo
            número que tiene escrito el casillero, sin importar desde dónde empezaste, y dejás de revisar el
            resto. Si llegás a la entrada sin verlo, anotás <code>-1</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/findLastIndex"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.findLastIndex()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2023 (ES14) — Array.prototype.findLastIndex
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
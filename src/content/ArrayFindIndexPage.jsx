import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayFindIndexPage.css";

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
function FindIndexFlowNode({ data }) {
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

function FindIndexConceptNode({ data }) {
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

const nodeTypes = { fidxFlow: FindIndexFlowNode, fidxConcept: FindIndexConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "id2",
    label: "item.id === 2",
    expr: "item.id === 2",
    items: [
      { id: 1, tag: "A" },
      { id: 2, tag: "B" },
      { id: 3, tag: "C" },
      { id: 2, tag: "D" },
    ],
    display: (x) => `{id:${x.id}, "${x.tag}"}`,
  },
  {
    id: "gt50",
    label: "n > 50",
    expr: "n > 50",
    items: [12, 34, 65, 88, 91],
    display: (x) => String(x),
  },
  {
    id: "pendiente",
    label: 'estado === "pendiente"',
    expr: 'item.estado === "pendiente"',
    items: [
      { estado: "pagado" },
      { estado: "enviado" },
      { estado: "pendiente" },
      { estado: "pendiente" },
    ],
    display: (x) => `"${x.estado}"`,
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
    "estado",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  const estadoVal = typeof el === "object" && el !== null ? el.estado : undefined;
  return fn(el, el, el, estadoVal, index, array);
}

function FindIndexSimulator() {
  const [presetId, setPresetId] = useState("id2");
  const [customExpr, setCustomExpr] = useState("item.id === 2");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | found | not_found
  const [resultIndex, setResultIndex] = useState(null); // number | null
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
    if (idx >= items.length) {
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

    if (idx === items.length - 1) {
      setStatus("not_found");
      setResultIndex(-1);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "found" || status === "not_found") return;
    stopTimer();
    const nextIdx = history.length;
    const res = evaluateAt(nextIdx);
    if (res === "continue") {
      setStatus("stepping");
    }
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = history.length;
    if (status === "found" || status === "not_found") {
      setCursor(-1);
      setHistory([]);
      setResultIndex(null);
      startIdx = 0;
    }
    setStatus("running");

    const tick = (idx) => {
      const res = evaluateAt(idx);
      if (res === "continue") {
        timerRef.current = setTimeout(() => tick(idx + 1), 650);
      }
    };
    tick(startIdx);
  };

  const finished = status === "found" || status === "not_found";

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="fidx-presets">
          <span className="fidx-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`fidx-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Predicado editable */}
        <div className="fidx-expr-bar">
          <span className="fidx-expr-prefix">callbackFn = (el, index) =&gt;</span>
          <input
            className="sim-input fidx-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder='Ej: item.id === 2, n > 50, estado === "pendiente"'
          />
        </div>
        {exprError && <div className="fidx-expr-error">⚠️ {exprError}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {items.length})
          </div>
          <div className="sim-array fidx-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isSkipped = status === "found" && i > resultIndex;

              let cellCls = "sim-cell fidx-cell";
              if (isCurrent && !finished) cellCls += " fidx-evaluating";
              if (isMatch) cellCls += " fidx-match";
              if (isFalsy) cellCls += " fidx-falsy";
              if (isSkipped) cellCls += " fidx-skipped";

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
                  {isMatch && <span className="fidx-cell-badge match">✓ TRUTHY · CORTE</span>}
                  {isFalsy && <span className="fidx-cell-badge falsy">✗ falsy</span>}
                  {isSkipped && <span className="fidx-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index fidx-idx-pill ${isMatch ? "win" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value fidx-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="fidx-trace-line">
            {history.length === 0 && (
              <>Listo para recorrer desde <code>index = 0</code> hasta encontrar el primer <code>truthy</code>.</>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> evaluó <strong className="fidx-txt-falsy">falsy</strong> → avanza a{" "}
                <code>[{cursor + 1}]</code>.
              </>
            )}
            {status === "found" && (
              <>
                Coincidencia en índice <code>[{resultIndex}]</code> →{" "}
                <strong className="fidx-txt-truthy">truthy</strong>. Cortocircuito: devuelve{" "}
                <code>{resultIndex}</code> y atenúa índices posteriores.
              </>
            )}
            {status === "not_found" && (
              <>
                Se recorrieron los <code>{items.length}</code> índices sin coincidencias → devuelve{" "}
                <strong className="fidx-txt-miss">-1</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno (índice >= 0 o -1 en rojo/ámbar) */}
        <div
          className={`fidx-return ${
            status === "found" ? "has" : status === "not_found" ? "is-miss" : ""
          }`}
        >
          <div className="fidx-return-label">📤 Índice de retorno de findIndex()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${resultIndex}`}
              className="fidx-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultIndex !== null ? resultIndex : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="fidx-return-type">
            {status === "found" &&
              `Entero >= 0 (posición hallada) · typeof → "number"`}
            {status === "not_found" &&
              'Sin coincidencia → retorna -1 (nunca false ni undefined) · typeof → "number"'}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Evaluando índices en orden ascendente…"}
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
            Orden ascendente <code>0 → length - 1</code> con corte inmediato al primer <code>truthy</code>.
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
          <span className={`state-value state-badge fidx-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 EVALUANDO"}
            {status === "found" && `🟢 ÍNDICE ${resultIndex}`}
            {status === "not_found" && "🔴 RETORNO -1"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo desde índice 0."}
            {(status === "running" || status === "stepping") && "Ejecutando callbackFn(el, index, array)…"}
            {status === "found" && "Primer índice truthy localizado; recorrido cortado."}
            {status === "not_found" && "Ningún índice cumplió; devolvió -1."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + BÚSQUEDA
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · iniciar", line: "let index = 0; // visita incluso huecos dispersos como undefined" },
  { tag: "paso 2 · evaluar", line: "const ok = Boolean(callbackFn(arr[index], index, arr));" },
  { tag: "paso 3 · decidir", line: "if (ok) return index; // corta y devuelve la posición" },
  { tag: "paso 4 · agotar", line: "index++; // si index === arr.length → return -1" },
];

function FindIndexExecutionFlow() {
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
      type: "fidxFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "index = 0 (sin mutar)",
        desc: "huecos dispersos = undefined",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "fidxFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isHit ? "en [2] (65 > 50) → truthy" : "todos retornan falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "fidxFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUTHY (CORTE)",
        title: "Cortar recorrido en [2]",
        desc: "no evalúa índices [3..n-1]",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "fidxFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSY (AVANZAR)",
        title: "index + 1 hasta length - 1",
        desc: "sin coincidencias",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "fidxFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "index === length",
        desc: "prepara retorno entero -1",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "fidxFlow",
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
      type: "fidxFlow",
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
        <div className="fidx-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [12, 34, 65, 88].findIndex(n =&gt; n &gt; 50)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [12, 34, 65, 88].findIndex(n =&gt; n &gt; 500)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de findIndex()</div>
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

          {/* Diagrama de búsqueda por índice */}
          <div className="fidx-search-strip">
            <div className="fidx-search-strip-title">🔎 Mapa de índices visitados en [12, 34, 65, 88]</div>
            <div className="fidx-search-cells">
              {[12, 34, 65, 88].map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx < 2) { tag = "falsy →"; cls = "falsy"; }
                    else if (idx === 2) { tag = "retorna 2"; cls = "match"; }
                    else { tag = "cortado"; cls = "skipped"; }
                  } else {
                    tag = "falsy →";
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`fidx-mini-cell ${cls}`}>
                    <span className="fidx-mini-idx">[{idx}]</span>
                    <span className="fidx-mini-val">{val}</span>
                    <span className="fidx-mini-tag">{tag}</span>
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
    code: `const arr = ["a", "b", "c"];\nconst idx = arr.findIndex((x) => x === "z");\nconsole.log(arr[idx]);`,
    question: "⚠️ Caso trampa: ¿qué imprime en consola?",
    hint: 'Cuando "z" no existe, findIndex() devuelve -1. En JavaScript, arr[-1] busca una propiedad llamada "-1".',
    options: [
      { text: "undefined", correct: true, feedback: '✅ idx es -1, y arr[-1] no existe en el arreglo (no es como .at(-1)), así que da undefined.' },
      { text: '"c"', correct: false, feedback: '❌ Los corchetes arr[-1] no cuentan desde el final; eso solo ocurre con arr.at(-1).' },
      { text: "RangeError: Index out of bounds", correct: false, feedback: "❌ JavaScript no lanza excepción al leer un índice fuera de rango." },
      { text: "-1", correct: false, feedback: "❌ -1 es el valor de `idx`, pero se imprimió `arr[idx]`." },
    ],
    explanation: "Siempre validá `if (idx !== -1)` antes de indexar `arr[idx]` o pasarlo a `splice(idx, 1)`.",
  },
  {
    code: `const nums = [10, 20, 30];\nconst idx = nums.findIndex((n) => n === 10);\nif (idx) {\n  console.log("Encontrado");\n} else {\n  console.log("No encontrado");\n}`,
    question: "⚠️ Caso trampa: ¿qué imprime este código?",
    hint: "El 10 está en el índice 0. En JavaScript, el número 0 es falsy dentro de un `if (idx)`.",
    options: [
      { text: '"No encontrado"', correct: true, feedback: "✅ idx es 0, y 0 es falsy en un if(). Debiste escribir `if (idx !== -1)`." },
      { text: '"Encontrado"', correct: false, feedback: "❌ Aunque el elemento existe, su índice es 0 y `if (0)` evalúa a false." },
      { text: "undefined", correct: false, feedback: "❌ El if/else siempre ejecuta una de las dos ramas." },
      { text: "ReferenceError", correct: false, feedback: "❌ La sintaxis es válida, el error es lógico por evaluar `if (idx)`." },
    ],
    explanation: "El índice `0` es válido pero falsy. Nunca uses `if (idx)` con findIndex(); usá `if (idx !== -1)`.",
  },
  {
    code: `const tareas = [\n  { id: 101, ok: false },\n  { id: 102, ok: true },\n];\nconst res = tareas.findIndex((t) => t.ok);`,
    question: "¿Qué devuelve `res`?",
    hint: "No confundas findIndex() con find(). Uno devuelve la posición numérica y el otro el objeto.",
    options: [
      { text: "1", correct: true, feedback: "✅ El objeto con `ok: true` está en la posición 1." },
      { text: "{ id: 102, ok: true }", correct: false, feedback: "❌ Ese es el retorno de find(), no de findIndex()." },
      { text: "true", correct: false, feedback: "❌ true lo devuelve some()." },
      { text: "102", correct: false, feedback: "❌ 102 es la propiedad `id` del objeto, no su índice en el arreglo." },
    ],
    explanation: "findIndex() retorna el índice entero (`1`), mientras que `tareas.find(...)` retornaría `{ id: 102, ok: true }`.",
  },
  {
    code: `const precios = [15, 25, 40];\nconst pos = precios.findIndex((p) => p > 100);`,
    question: "¿Qué valor recibe `pos` cuando ningún elemento cumple?",
    hint: "A diferencia de find() (undefined) o some() (false), findIndex() siempre retorna un entero.",
    options: [
      { text: "-1", correct: true, feedback: "✅ -1 es el valor estándar de “no encontrado” en findIndex() e indexOf()." },
      { text: "undefined", correct: false, feedback: "❌ undefined lo devuelve find(), no findIndex()." },
      { text: "false", correct: false, feedback: "❌ findIndex() nunca devuelve booleanos." },
      { text: "null", correct: false, feedback: "❌ Nunca devuelve null." },
    ],
    explanation: "Cuando ningún elemento satisface callbackFn (o el arreglo está vacío), findIndex() devuelve `-1`.",
  },
  {
    code: `const users = [{ name: "Ana" }, { name: "Bob" }];\nconst a = users.indexOf({ name: "Bob" });\nconst b = users.findIndex((u) => u.name === "Bob");`,
    question: "¿Cuánto valen `a` y `b`?",
    hint: "indexOf() compara referencias con `===`. Dos literales `{ name: 'Bob' }` son objetos distintos en memoria.",
    options: [
      { text: "a = -1   ·   b = 1", correct: true, feedback: "✅ indexOf falla con objetos nuevos por referencia; findIndex evalúa propiedades con predicado." },
      { text: "a = 1   ·   b = 1", correct: false, feedback: "❌ `{ name: 'Bob' } === { name: 'Bob' }` es false en JavaScript." },
      { text: "a = -1   ·   b = -1", correct: false, feedback: "✅ findIndex() sí lo encuentra porque compara `u.name === 'Bob'`." },
      { text: "a = 1   ·   b = -1", correct: false, feedback: "❌ Es exactamente al revés." },
    ],
    explanation: "Usá `indexOf()` para primitivos o referencias idénticas, y `findIndex()` cuando necesites comparar propiedades o condiciones.",
  },
  {
    code: `const disperso = [10, , 30]; // hueco en índice 1\nconst visitados = [];\ndisperso.findIndex((v, i) => {\n  visitados.push([i, v]);\n  return v === 30;\n});\nconsole.log(visitados);`,
    question: "⚠️ Caso trampa: ¿qué pasa con el hueco en el índice 1?",
    hint: "A diferencia de forEach() o map() que saltan huecos, findIndex() visita TODOS los índices de 0 a length - 1.",
    options: [
      { text: "[[0, 10], [1, undefined], [2, 30]]", correct: true, feedback: "✅ findIndex() visita el hueco en [1] tratándolo como `undefined` antes de llegar al [2]." },
      { text: "[[0, 10], [2, 30]]", correct: false, feedback: "❌ findIndex() no salta huecos dispersos; los evalúa como undefined." },
      { text: "[[0, 10]]", correct: false, feedback: "❌ No se detiene en el hueco salvo que tu predicado acepte undefined." },
      { text: "Lanza TypeError en el índice 1", correct: false, feedback: "❌ Lo evalúa sin error pasando `undefined` como `element`." },
    ],
    explanation: "En arreglos dispersos (`[10, , 30]`), `findIndex()` invoca el callback en cada índice pasando `undefined` en los huecos.",
  },
  {
    code: `const items = ["x", "y", "z"];\nconst idx = items.findIndex((el) => el === "no-existe");\nitems.splice(idx, 1);\nconsole.log(items);`,
    question: "⚠️ Caso trampa: ¿qué queda en `items`?",
    hint: 'idx vale -1. ¿Qué hace `items.splice(-1, 1)` cuando recibe un índice negativo?',
    options: [
      { text: '["x", "y"] (eliminó el último por error)', correct: true, feedback: '✅ splice(-1, 1) interpreta -1 como el último elemento y borra "z".' },
      { text: '["x", "y", "z"]', correct: false, feedback: "❌ splice() acepta índices negativos desde el final, así que sí muta el arreglo." },
      { text: '["y", "z"]', correct: false, feedback: "❌ -1 apunta al último elemento, no al primero." },
      { text: "[]", correct: false, feedback: "❌ Solo elimina 1 elemento (`deleteCount = 1`)." },
    ],
    explanation: "Este es uno de los bugs más peligrosos en JS: pasar `-1` de findIndex() directo a `splice(idx, 1)` borra el último elemento.",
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
    code: `const vacío = [];\nconst r = vacío.findIndex(() => true);`,
    question: "¿Qué devuelve `r` sobre un arreglo vacío?",
    hint: "Si `length === 0`, el bucle de 0 a `length - 1` no ejecuta ni una sola iteración.",
    options: [
      { text: "-1", correct: true, feedback: "✅ Con length === 0 nunca entra al callback y devuelve directamente -1." },
      { text: "0", correct: false, feedback: "❌ El índice 0 no existe en un arreglo vacío." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve -1, no undefined." },
      { text: "true", correct: false, feedback: "❌ El callback nunca llega a ejecutarse." },
    ],
    explanation: "Sobre `[]`, `findIndex()` siempre retorna `-1` sin invocar `callbackFn`.",
  },
  {
    code: `const datos = [10, 20, 30];\nconst r = datos.findIndex((el, i) => {\n  if (i === 0) datos.push(40);\n  return el === 40;\n});`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: "findIndex() fija el límite del recorrido (`length` inicial = 3) antes de empezar a iterar.",
    options: [
      { text: "-1", correct: true, feedback: "✅ El rango de búsqueda se fija en length = 3 al inicio; el elemento agregado en índice 3 no se visita." },
      { text: "3", correct: false, feedback: "❌ Aunque el 40 se agrega al arreglo, findIndex() solo visita hasta el length original (3)." },
      { text: "0", correct: false, feedback: "❌ En i === 0 el callback retorna `10 === 40` (false)." },
      { text: "Bucle infinito", correct: false, feedback: "❌ Nunca entra en bucle infinito porque el límite se captura al iniciar." },
    ],
    explanation: "La especificación ECMAScript fija la longitud al comienzo de `findIndex()`: los elementos agregados después no se visitan.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás findIndex() al 100%: índices 0, -1 con splice y arreglos dispersos." };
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

function FindIndexChallenge() {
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
  findIndex: {
    emoji: "🔍",
    title: "findIndex()",
    desc: "índice del 1er match (o -1)",
    code: `const items = [{ id: 1 }, { id: 2 }, { id: 3 }];\nconst idx = items.findIndex((x) => x.id === 2);\n// idx = 1 (o -1 si no existe)`,
    role: "Núcleo de esta página: evalúa callbackFn de 0 a length - 1 con cortocircuito y devuelve la posición entera (>= 0) o -1.",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  find: {
    emoji: "🎯",
    title: "find()",
    desc: "par de valor (elemento | undefined)",
    code: `const items = [{ id: 1 }, { id: 2 }];\nconst obj = items.find((x) => x.id === 2);\n// obj = { id: 2 } (o undefined)`,
    role: "Par de valor: usa exactamente la misma condición y cortocircuito, pero devuelve el elemento en sí en lugar de su índice.",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "elemento | undefined",
    muta: "NO",
  },
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "búsqueda por valor exacto (===)",
    code: `const letras = ["a", "b", "c"];\nletras.indexOf("b"); // 1\nletras.indexOf("z"); // -1`,
    role: "Búsqueda por igualdad estricta (===): no acepta función predicado; sirve para valores primitivos o referencias idénticas.",
    criterio: "valor exacto (===)",
    direccion: "0 → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  findLastIndex: {
    emoji: "🔎",
    title: "findLastIndex()",
    desc: "búsqueda inversa (length-1 → 0)",
    code: `const nums = [10, 20, 30, 20];\nnums.findLastIndex((n) => n === 20);\n// 3 (última coincidencia)`,
    role: "Búsqueda inversa: recorre desde el final hacia el inicio (length - 1 a 0) y devuelve el índice de la última coincidencia o -1.",
    criterio: "predicado fn",
    direccion: "length-1 → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  splice: {
    emoji: "✂️",
    title: "splice() / toSpliced()",
    desc: "modificación posicional con idx",
    code: `const idx = arr.findIndex((x) => x.id === 2);\nif (idx !== -1) {\n  arr.splice(idx, 1); // o arr.toSpliced(idx, 1)\n}`,
    role: "Modificación posicional: el índice devuelto por findIndex() se usa como argumento `start` tras validar `idx !== -1`.",
    criterio: "índice start",
    direccion: "posición exacta",
    retorno: "eliminados / nuevo array",
    muta: "splice SÍ / toSpliced NO",
  },
};

function FindIndexConceptMap() {
  const [selected, setSelected] = useState("findIndex");

  const base = [
    { id: "findIndex", position: { x: 330, y: 185 } },
    { id: "find", position: { x: 30, y: 20 } },
    { id: "indexOf", position: { x: 620, y: 20 } },
    { id: "findLastIndex", position: { x: 30, y: 350 } },
    { id: "splice", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "fidxConcept",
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
      id: "e-fidx-find",
      source: "findIndex",
      sourceHandle: "l",
      target: "find",
      targetHandle: "b",
      label: "índice (-1) vs. valor (undefined)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-fidx-indexOf",
      source: "findIndex",
      sourceHandle: "r",
      target: "indexOf",
      targetHandle: "b",
      label: "predicado fn vs. === exacto",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-fidx-findLastIndex",
      source: "findIndex",
      sourceHandle: "l",
      target: "findLastIndex",
      targetHandle: "t",
      label: "0 → n-1 vs. n-1 → 0",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-fidx-splice",
      source: "findIndex",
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
    <div className="fidx-concept">
      <div className="fidx-concept-flow">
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

      <div className="fidx-detail">
        <div className="fidx-detail-header">
          <span className="fidx-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="fidx-detail-title">{info.title}</h3>
            <p className="fidx-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="fidx-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="fidx-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="fidx-meta-item">
              <span className="fidx-meta-label">{k}</span>
              <span className="fidx-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="fidx-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-findindex") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-findindex", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.findIndex() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFindIndexPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔍</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">findIndex()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.findIndex()</code> es un método de búsqueda <strong>no mutador</strong> que devuelve el{" "}
          <strong>índice</strong> del primer elemento de un arreglo que satisface la función de prueba proporcionada (
          <code>callbackFn</code>). Si ningún elemento cumple la condición, devuelve <code>-1</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES6 (ECMAScript 2015), es el compañero posicional de <code>find()</code>. En lugar de entregar
          el elemento encontrado, entrega su <strong>coordenada numérica entera</strong> (<code>0</code> hasta{" "}
          <code>length - 1</code>). A diferencia de <code>indexOf()</code>, permite buscar posiciones mediante
          condiciones complejas sobre objetos o rangos, y corta la ejecución apenas encuentra la primera coincidencia.
        </p>
        <CodeBlock
          code={`const pedidos = [\n  { id: 1, estado: "pagado" },\n  { id: 2, estado: "pendiente" },\n  { id: 3, estado: "pendiente" },\n];\n\nconst idx = pedidos.findIndex((p) => p.estado === "pendiente");\n// idx → 1 (se detiene en la primera coincidencia)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Localizar la posición exacta de un objeto para eliminarlo o reemplazarlo con <code>splice()</code>, <code>toSpliced()</code> o <code>with()</code>.</li>
          <li>Determinar dónde dividir o rebanar un arreglo con <code>slice()</code> a partir de una condición dinámica.</li>
          <li>Verificar si un elemento cumple una regla y al mismo tiempo conocer su orden o ranking dentro de la lista.</li>
          <li>Reemplazar bucles <code>for</code> manuales cuando necesitás el índice de la primera coincidencia.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.findIndex(callbackFn, thisArg)</code>, JavaScript captura la longitud inicial del
          arreglo y recorre los índices de forma ascendente desde <code>0</code> hasta <code>length - 1</code> (visitando
          también los huecos en arreglos dispersos como <code>undefined</code>). Si <code>callbackFn</code> devuelve un
          valor <strong>truthy</strong>, corta el bucle inmediatamente y retorna ese índice; si agota todos los
          elementos sin éxito, retorna <code>-1</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="fidx-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado
                invocada por cada índice en orden ascendente hasta obtener un resultado <em>truthy</em>:
                <ul>
                  <li><code>element</code>: elemento actual en evaluación.</li>
                  <li><code>index</code>: índice actual del elemento.</li>
                  <li><code>array</code>: arreglo completo sobre el que se invocó <code>findIndex()</code>.</li>
                </ul>
              </li>
              <li>
                <code>thisArg</code> <strong>(opcional)</strong>: valor asignado como <code>this</code> dentro de{" "}
                <code>callbackFn</code>.
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>number</code> (entero)</p>
            <p className="param-note">
              Un número entero: el índice (<code>&gt;= 0</code>) del primer elemento que devuelve <em>truthy</em>, o{" "}
              <code>-1</code> si ningún elemento satisface la condición (o si el arreglo está vacío).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="fidx-subblock">
          <h3 className="fidx-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) junto a sus valores.
            Probá presets o escribí tu condición (usando <code>item</code>, <code>n</code>, <code>estado</code> o{" "}
            <code>el</code>). Al encontrar <em>truthy</em> se activa el <strong>cortocircuito</strong> y atenúa las
            celdas posteriores; si no hay coincidencias, verás el retorno <code>-1</code> resaltado.
          </p>
          <FindIndexSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda */}
        <div className="fidx-subblock">
          <h3 className="fidx-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda</h3>
          <p className="muted">
            Desglosa paso a paso el recorrido desde <code>index = 0</code> sin mutar el arreglo original, mostrando el
            corte ante <em>truthy</em> o el agotamiento hasta <code>length - 1</code> con retorno <code>-1</code>.
          </p>
          <FindIndexExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Encontrar el índice de un objeto por ID</h4>
            <CodeBlock
              code={`const usuarios = [\n  { id: 1, nombre: "Ana" },\n  { id: 2, nombre: "Luis" },\n  { id: 3, nombre: "Mia" },\n];\nconst idx = usuarios.findIndex((item) => item.id === 2);\n// → 1`}
            />
          </div>
          <div className="example-item">
            <h4>2. Buscar por condición numérica</h4>
            <CodeBlock
              code={`const puntajes = [12, 34, 65, 88];\nconst primerAlto = puntajes.findIndex((n) => n > 50);\n// → 2`}
            />
          </div>
          <div className="example-item">
            <h4>3. Resultado -1 cuando no hay coincidencia</h4>
            <CodeBlock
              code={`const colores = ["rojo", "verde", "azul"];\nconst idx = colores.findIndex((c) => c === "amarillo");\n// → -1`}
            />
          </div>
          <div className="example-item">
            <h4>4. Combinar con splice() o toSpliced() validando idx !== -1</h4>
            <CodeBlock
              code={`const tareas = [{ id: 1 }, { id: 2 }, { id: 3 }];\nconst idx = tareas.findIndex((t) => t.id === 2);\nif (idx !== -1) {\n  const sinTarea = tareas.toSpliced(idx, 1); // [{ id: 1 }, { id: 3 }]\n}`}
            />
          </div>
          <div className="example-item">
            <h4>5. Recorrido sobre arreglo disperso (visita huecos como undefined)</h4>
            <CodeBlock
              code={`const disperso = ["a", , "c"];\nconst huecoIdx = disperso.findIndex((el) => el === undefined);\n// → 1 (a diferencia de forEach/map, no salta el hueco)`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const umbral = { limite: 100 };\nconst gastos = [40, 75, 130, 200];\nconst idx = gastos.findIndex(function (g) {\n  return g >= this.limite;\n}, umbral);\n// → 2`}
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
              <strong>Confundir el retorno de findIndex() con el de find()</strong>
              <code>findIndex()</code> devuelve un número entero (el índice o <code>-1</code>); <code>find()</code>{" "}
              devuelve el elemento en sí (o <code>undefined</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que devuelve false o undefined cuando no encuentra nada</strong>
              Si no hay coincidencias (o el arreglo está vacío), <code>findIndex()</code> siempre devuelve{" "}
              <code>-1</code>, nunca un booleano ni <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir findIndex() con indexOf()</strong>
              <code>findIndex()</code> recibe una <strong>función predicado</strong> para evaluar propiedades o
              condiciones; <code>indexOf()</code> busca un <strong>valor exacto</strong> mediante igualdad estricta (
              <code>===</code>).
            </div>
          </div>
        </div>

        <FindIndexChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Actualizar o eliminar un ítem por ID en estado:</strong> localizar{" "}
            <code>idx</code> con <code>findIndex()</code> y aplicar <code>with(idx, nuevo)</code> o{" "}
            <code>toSpliced(idx, 1)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Enfocar el primer campo con error en formularios:</strong> detectar el
            índice del primer input inválido para hacer scroll o asignar <code>focus()</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Particionar listas ordenadas:</strong> hallar el primer índice que supera
            un umbral de fecha o precio para dividir en dos secciones con <code>slice(0, idx)</code> y{" "}
            <code>slice(idx)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Calcular posición en un ranking o cola:</strong> obtener el puesto (
            <code>idx + 1</code>) de un jugador o ticket dentro de un arreglo ordenado.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>findIndex()</code> se conecta directamente con <code>find()</code>, <code>indexOf()</code>,{" "}
          <code>findLastIndex()</code> y las operaciones posicionales <code>splice()</code> / <code>toSpliced()</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <FindIndexConceptMap />

        <div className="map-notes">
          <p>
            <strong>Par de valor (find()):</strong> misma condición y cortocircuito, pero <code>find()</code> devuelve
            el elemento (o <code>undefined</code>) y <code>findIndex()</code> devuelve el índice (o <code>-1</code>).
          </p>
          <p>
            <strong>Búsqueda por valor exacto (indexOf()):</strong> busca igualdad estricta (<code>===</code>)
            directamente por valor sin función predicado y también devuelve el índice o <code>-1</code>.
          </p>
          <p>
            <strong>Búsqueda inversa (findLastIndex()):</strong> recorre desde el final hacia el inicio (
            <code>length - 1</code> a <code>0</code>) y devuelve el índice de la última coincidencia o <code>-1</code>.
          </p>
          <p>
            <strong>Modificación posicional (splice() / toSpliced()):</strong> el índice devuelto suele servir como
            argumento <code>start</code> tras validar <code>idx !== -1</code>.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>findIndex()</code> es como <strong>buscar en qué número de casillero está guardado un paquete</strong>{" "}
            revisando puerta por puerta desde el casillero <code>0</code>: cuando ves el paquete que cumple la
            descripción, no te lo llevás, simplemente anotás el <strong>número de puerta</strong> (<code>idx</code>) y
            dejás de revisar el resto. Si llegás al final sin verlo, anotás <code>-1</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/findIndex"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.findIndex()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.prototype.findIndex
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
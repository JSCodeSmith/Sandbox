import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArraySomePage.css";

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
function SomeFlowNode({ data }) {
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

function SomeConceptNode({ data }) {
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

const nodeTypes = { someFlow: SomeFlowNode, someConcept: SomeConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "gt10",
    label: "n > 10 (hay coincidencia)",
    expr: "n > 10",
    items: [3, 8, 12, 5, 20],
    display: (x) => String(x),
  },
  {
    id: "none",
    label: "n > 10 (ninguno cumple)",
    expr: "n > 10",
    items: [3, 8, 5, 9],
    display: (x) => String(x),
  },
  {
    id: "urgente",
    label: "item.urgente === true",
    expr: "item.urgente === true",
    items: [
      { id: 1, urgente: false },
      { id: 2, urgente: false },
      { id: 3, urgente: true },
      { id: 4, urgente: false },
    ],
    display: (x) => `{id:${x.id}, urgente:${x.urgente}}`,
  },
  {
    id: "stock",
    label: "stock === 0",
    expr: "stock === 0",
    items: [
      { producto: "Mouse", stock: 14 },
      { producto: "Teclado", stock: 6 },
      { producto: "Monitor", stock: 3 },
    ],
    display: (x) => `${x.producto} · ${x.stock}`,
  },
  {
    id: "vacio",
    label: "n > 10 sobre [] (vacío)",
    expr: "n > 10",
    items: [],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, index, array) {
  const fn = new Function(
    "el",
    "item",
    "n",
    "stock",
    "urgente",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  const isObj = typeof el === "object" && el !== null;
  return fn(el, el, el, isObj ? el.stock : undefined, isObj ? el.urgente : undefined, index, array);
}

function SomeSimulator() {
  const [presetId, setPresetId] = useState("gt10");
  const [customExpr, setCustomExpr] = useState("n > 10");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | hit | none
  const [resultBool, setResultBool] = useState(null); // true | false | null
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
    setResultBool(null);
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
    setResultBool(null);
    setExprError("");
  };

  const evaluateAt = (idx) => {
    // Arreglo vacío o recorrido agotado sin truthy → false
    if (idx >= items.length) {
      setStatus("none");
      setResultBool(false);
      return "done";
    }

    let ok = false;
    try {
      ok = evalPredicate(customExpr, items[idx], idx, items);
      setExprError("");
    } catch (err) {
      setExprError(`Error en condición: ${err.message}`);
      setStatus("idle");
      return "error";
    }

    setCursor(idx);
    setHistory((prev) => [...prev, { index: idx, matched: ok }]);

    if (ok) {
      setStatus("hit");
      setResultBool(true);
      return "done";
    }

    if (idx === items.length - 1) {
      setStatus("none");
      setResultBool(false);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "hit" || status === "none") return;
    stopTimer();
    const res = evaluateAt(history.length);
    if (res === "continue") setStatus("stepping");
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = history.length;
    if (status === "hit" || status === "none") {
      setCursor(-1);
      setHistory([]);
      setResultBool(null);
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

  const finished = status === "hit" || status === "none";
  const hitIndex = status === "hit" && history.length > 0 ? history[history.length - 1].index : null;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="some-presets">
          <span className="some-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`some-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Predicado editable */}
        <div className="some-expr-bar">
          <span className="some-expr-prefix">callbackFn = (el, index) =&gt;</span>
          <input
            className="sim-input some-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder="Ej: n > 10, item.urgente === true, stock === 0"
          />
        </div>
        {exprError && <div className="some-expr-error">⚠️ {exprError}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {items.length})
          </div>
          <div className="sim-array some-array">
            {items.length === 0 && (
              <div className="some-empty">[ ] arreglo vacío · no hay elementos que puedan cumplir</div>
            )}
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isHit = visit?.matched === true;
              const isMiss = visit?.matched === false;
              const isSkipped = hitIndex !== null && i > hitIndex;

              let cellCls = "sim-cell some-cell";
              if (isCurrent && !finished) cellCls += " some-evaluating";
              if (isHit) cellCls += " some-hit";
              if (isMiss) cellCls += " some-miss";
              if (isSkipped) cellCls += " some-skipped";

              return (
                <motion.div
                  key={`${presetId}-${i}`}
                  className={cellCls}
                  animate={
                    isHit
                      ? { scale: [1, 1.1, 1.04], y: -4 }
                      : isCurrent && !finished
                        ? { scale: 1.05 }
                        : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isHit && <span className="some-cell-badge hit">✓ TRUTHY · CORTE</span>}
                  {isMiss && <span className="some-cell-badge miss">✗ falsy</span>}
                  {isSkipped && <span className="some-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index some-idx-pill ${isHit ? "win" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value some-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="some-trace-line">
            {history.length === 0 && !finished && (
              <>
                Listo para recorrer desde <code>index = 0</code> mientras cada resultado sea <code>falsy</code>.
              </>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> evaluó <strong className="some-txt-miss">falsy</strong> → avanza a{" "}
                <code>[{cursor + 1}]</code>.
              </>
            )}
            {status === "hit" && (
              <>
                Índice <code>[{hitIndex}]</code> evaluó <strong className="some-txt-hit">truthy</strong>.
                Cortocircuito: devuelve <code>true</code> y atenúa los índices posteriores.
              </>
            )}
            {status === "none" && items.length > 0 && (
              <>
                Se recorrieron los <code>{items.length}</code> índices y todos fueron{" "}
                <strong className="some-txt-miss">falsy</strong> → devuelve <code>false</code>.
              </>
            )}
            {status === "none" && items.length === 0 && (
              <>
                No hay ningún elemento que pueda cumplir la condición → devuelve{" "}
                <strong className="some-txt-miss">false</strong> (el callback nunca se ejecuta).
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`some-return ${
            resultBool === true ? "is-true" : resultBool === false ? "is-false" : ""
          }`}
        >
          <div className="some-return-label">📤 Valor de retorno de some()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${String(resultBool)}`}
              className="some-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultBool === null ? "—" : String(resultBool)}
            </motion.div>
          </AnimatePresence>
          <div className="some-return-type">
            {status === "hit" && 'Al menos un truthy · corta y retorna true · typeof → "boolean"'}
            {status === "none" && 'Todos falsy (o arreglo vacío) · retorna false · typeof → "boolean"'}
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
          <span className="state-label">elementos evaluados</span>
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
          <span className="state-label">valor devuelto (boolean)</span>
          <span
            className="state-value accent"
            style={{
              color:
                resultBool === true ? "#4ade80" : resultBool === false ? "#f87171" : "#4a9eff",
            }}
          >
            {resultBool !== null ? String(resultBool) : cursor >= 0 ? `evaluando [${cursor}]` : "—"}
          </span>
          <span className="state-desc">
            Siempre retorna un <code>boolean</code>; nunca el elemento ni los elementos que cumplen.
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
          <span className={`state-value state-badge some-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 BUSCANDO"}
            {status === "hit" && `🟢 CUMPLE EN [${hitIndex}]`}
            {status === "none" && "🔴 NADIE CUMPLE"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo desde índice 0."}
            {(status === "running" || status === "stepping") && "Ejecutando callbackFn(el, index, array)…"}
            {status === "hit" && "Primer truthy localizado; recorrido cortado y devolvió true."}
            {status === "none" && "Ningún elemento cumplió; devolvió false."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + VALIDACIÓN
   ══════════════════════════════════════════════ */
const SEQ_CODE = [
  { tag: "paso 1 · iniciar", line: "let index = 0; // los huecos de arreglos dispersos se omiten" },
  { tag: "paso 2 · evaluar", line: "const ok = Boolean(callbackFn(arr[index], index, arr));" },
  { tag: "paso 3 · decidir", line: "if (ok) return true; // corta en el primer truthy" },
  { tag: "paso 4 · avanzar", line: "index++; // si index === arr.length → return false" },
];

function SomeExecutionFlow() {
  const [scenario, setScenario] = useState("hit"); // hit | miss
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isHit = scenario === "hit";
  const values = isHit ? [3, 8, 12, 5] : [3, 8, 5, 9];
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
      type: "someFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "index = 0 (sin mutar)",
        desc: "huecos dispersos se omiten",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "someFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isHit ? "en [2] (12 > 10) → truthy" : "todos retornan falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "someFlow",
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
      type: "someFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSY (AVANZAR)",
        title: "index + 1 hasta length - 1",
        desc: "sin coincidencias hasta ahora",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "someFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "index === length",
        desc: "ningún truthy → retorna false",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "someFlow",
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
      type: "someFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return true" : "return false",
        desc: isHit ? "al menos uno cumple" : "nadie cumple",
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
        <div className="some-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [3, 8, 12, 5].some(n =&gt; n &gt; 10)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [3, 8, 5, 9].some(n =&gt; n &gt; 10)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de some()</div>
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

          {/* Diagrama de validación por índice */}
          <div className="some-search-strip">
            <div className="some-search-strip-title">
              🔎 Mapa de validación en [{values.join(", ")}]
            </div>
            <div className="some-search-cells">
              {values.map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx < 2) { tag = "falsy →"; cls = "miss"; }
                    else if (idx === 2) { tag = "truthy → true"; cls = "hit"; }
                    else { tag = "cortado"; cls = "skipped"; }
                  } else {
                    tag = "falsy →";
                    cls = "miss";
                  }
                }
                return (
                  <div key={idx} className={`some-mini-cell ${cls}`}>
                    <span className="some-mini-idx">[{idx}]</span>
                    <span className="some-mini-val">{val}</span>
                    <span className="some-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: arreglo intacto + retorno = true"}
            {finished && !isHit && "✅ Doble salida: arreglo intacto + retorno = false"}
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
    code: `const nums = [1, 2, 3];\nconst a = nums.some((n) => n > 2);\nconst b = nums.every((n) => n > 2);`,
    question: "¿Cuánto valen `a` y `b`?",
    hint: "some() pide que AL MENOS UNO cumpla; every() pide que TODOS cumplan.",
    options: [
      { text: "a = true   ·   b = false", correct: true, feedback: "✅ Solo el 3 cumple: some() acierta en el último y every() falla en el primero." },
      { text: "a = false   ·   b = true", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "a = true   ·   b = true", correct: false, feedback: "❌ El 1 y el 2 no cumplen `n > 2`, así que every() devuelve false." },
      { text: "a = false   ·   b = false", correct: false, feedback: "❌ El 3 sí cumple, por lo que some() devuelve true." },
    ],
    explanation: "some() ≈ `||` entre los elementos; every() ≈ `&&`. Basta uno para some(), pero every() exige todos.",
  },
  {
    code: `const r = [4, 9, 16].some((n) => n > 5);\nconsole.log(r);`,
    question: "¿Qué imprime? (no confundir con find o filter)",
    hint: "some() no entrega elementos: solo responde sí o no.",
    options: [
      { text: "9", correct: false, feedback: "❌ Devolver el primer elemento que cumple es el trabajo de find()." },
      { text: "[9, 16]", correct: false, feedback: "❌ Eso lo devolvería filter(), con todos los elementos que cumplen." },
      { text: "true", correct: true, feedback: "✅ Existe al menos un elemento mayor que 5 (el 9) y el retorno es un único boolean." },
      { text: "1", correct: false, feedback: "❌ some() no devuelve cantidades ni índices." },
    ],
    explanation: "Si necesitas el elemento usá `find()`, si necesitas el índice `findIndex()`, y si solo quieres saber si existe, `some()`.",
  },
  {
    code: `const r = [].some(() => true);\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué devuelve some() sobre un arreglo vacío?",
    hint: "Para devolver true necesita encontrar al menos un elemento que cumpla. ¿Hay alguno?",
    options: [
      { text: "true", correct: false, feedback: "❌ Eso lo devuelve every() en un arreglo vacío (verdad vacua), no some()." },
      { text: "false", correct: true, feedback: "✅ No existe ningún elemento que cumpla, y el callback ni siquiera se ejecuta." },
      { text: "undefined", correct: false, feedback: "❌ some() siempre retorna un boolean." },
      { text: "TypeError", correct: false, feedback: "❌ Un arreglo vacío es perfectamente válido." },
    ],
    explanation: "`[].some(...)` es siempre `false` y `[].every(...)` es siempre `true`, sin importar la condición.",
  },
  {
    code: `const visitados = [];\n[1, 3, 4, 5, 7].some((n) => {\n  visitados.push(n);\n  return n % 2 === 0;\n});\nconsole.log(visitados);`,
    question: "⚠️ Caso trampa: ¿qué contiene `visitados`?",
    hint: "some() corta en el primer truthy. ¿Cuál es el primer número par?",
    options: [
      { text: "[1, 3, 4, 5, 7]", correct: false, feedback: "❌ some() no sigue recorriendo después del primer truthy." },
      { text: "[4]", correct: false, feedback: "❌ Empieza en el índice 0, así que también se visitan 1 y 3." },
      { text: "[1, 3]", correct: false, feedback: "❌ El 4 sí se visita: el push ocurre antes del return." },
      { text: "[1, 3, 4]", correct: true, feedback: "✅ El 4 retorna truthy, se agrega a `visitados` y el recorrido se corta; el 5 y el 7 nunca se evalúan." },
    ],
    explanation: "Con efectos secundarios en el callback, el cortocircuito hace que no se ejecuten para todos los elementos.",
  },
  {
    code: `const disperso = [1, , 3]; // hueco en índice 1\nconst r = disperso.some((x) => x === undefined);\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué pasa con el hueco?",
    hint: "A diferencia de findIndex(), some() NO visita los huecos de arreglos dispersos.",
    options: [
      { text: "false", correct: true, feedback: "✅ some() omite el hueco; solo evalúa 1 y 3, y ninguno es undefined." },
      { text: "true", correct: false, feedback: "❌ Eso ocurriría si el hueco se visitara como undefined (como hace findIndex())." },
      { text: "undefined", correct: false, feedback: "❌ Siempre retorna un boolean." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error: simplemente salta la posición vacía." },
    ],
    explanation: "some(), every(), forEach() y map() omiten huecos; find() y findIndex() los visitan como `undefined`.",
  },
  {
    code: `const r = [1, 2, 3].some((x) => {\n  x > 2;\n});\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué imprime en consola?",
    hint: "Una función flecha con llaves necesita `return` explícito. Sin él, ¿qué devuelve el callback?",
    options: [
      { text: "true", correct: false, feedback: "❌ Aunque el 3 cumpla la condición, el callback nunca retorna ese resultado." },
      { text: "false", correct: true, feedback: "✅ El callback devuelve `undefined` (falsy) siempre, así que ningún elemento cuenta y some() retorna false." },
      { text: "undefined", correct: false, feedback: "❌ some() siempre retorna un boolean." },
      { text: "SyntaxError", correct: false, feedback: "❌ La sintaxis es válida; el error es lógico por olvidar el `return`." },
    ],
    explanation: "Con llaves, escribí `return x > 2` o usá la forma corta `(x) => x > 2`.",
  },
  {
    code: `const r = ["", 0, null, "ok"].some((x) => x);\nconsole.log(r);`,
    question: "¿Qué devuelve? (el callback no retorna booleanos)",
    hint: "some() convierte el resultado a truthy/falsy y siempre responde con un boolean.",
    options: [
      { text: '"ok"', correct: false, feedback: "❌ some() no devuelve el elemento que cumplió." },
      { text: "false", correct: false, feedback: '❌ El último elemento, `"ok"`, es truthy.' },
      { text: "true", correct: true, feedback: '✅ Los tres primeros son falsy, pero `"ok"` es truthy y alcanza para devolver true.' },
      { text: "undefined", correct: false, feedback: "❌ Retorna un boolean, no undefined." },
    ],
    explanation: "Valores falsy: `false`, `0`, `\"\"`, `null`, `undefined`, `NaN`. `arr.some(Boolean)` comprueba si hay algún valor útil.",
  },
  {
    code: `const datos = [1, 2, 3];\nconst r = datos.some((n, i, arr) => {\n  if (i === 0) arr.push(10);\n  return n > 5;\n});\nconsole.log(r, datos.length);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "some() fija el rango de índices (length inicial = 3) antes de empezar a iterar.",
    options: [
      { text: "true · 4", correct: false, feedback: "❌ El 10 agregado en el índice 3 queda fuera del rango y no se evalúa." },
      { text: "true · 3", correct: false, feedback: "❌ push() sí modifica el arreglo original y además el 10 no se visita." },
      { text: "false · 3", correct: false, feedback: "❌ El push sí agrega un elemento, por lo que length será 4." },
      { text: "false · 4", correct: true, feedback: "✅ Se evalúan solo los 3 índices originales (ninguno > 5); el 10 existe, pero nunca se visita." },
    ],
    explanation: "Los elementos agregados durante el recorrido no se visitan. Evitá mutar el arreglo dentro del callback de some().",
  },
  {
    code: `const arr = [3, 5, 8];\nconst a = arr.some((n) => n < 0);\nconst b = !arr.every((n) => n >= 0);\nconsole.log(a === b);`,
    question: "¿Qué imprime? (equivalencia lógica)",
    hint: "\"Algún elemento es < 0\" es lo mismo que \"no todos son >= 0\" (leyes de De Morgan).",
    options: [
      { text: "false", correct: false, feedback: "❌ Ambas expresiones son lógicamente equivalentes." },
      { text: "true", correct: true, feedback: "✅ some(cond) equivale a !every(!cond); ambos dan false aquí, por lo que son iguales." },
      { text: "undefined", correct: false, feedback: "❌ La comparación `===` entre booleanos siempre da true o false." },
      { text: "TypeError", correct: false, feedback: "❌ El código es válido." },
    ],
    explanation: "`arr.some(p)` ≡ `!arr.every((x) => !p(x))`. Es útil para razonar qué método conviene usar.",
  },
  {
    code: `const us = [{ id: 1 }, { id: 2 }];\nconst a = us.includes({ id: 2 });\nconst b = us.some((u) => u.id === 2);`,
    question: "⚠️ Caso trampa: ¿cuánto valen `a` y `b`?",
    hint: "includes() compara con igualdad estricta; dos literales `{ id: 2 }` son objetos distintos en memoria.",
    options: [
      { text: "a = true   ·   b = true", correct: false, feedback: "❌ `{ id: 2 } === { id: 2 }` es false: son referencias distintas." },
      { text: "a = true   ·   b = false", correct: false, feedback: "❌ Es exactamente al revés." },
      { text: "a = false   ·   b = true", correct: true, feedback: "✅ includes() falla con objetos nuevos por referencia; some() evalúa propiedades con un predicado." },
      { text: "a = false   ·   b = false", correct: false, feedback: "❌ some() sí encuentra el objeto porque compara `u.id === 2`." },
    ],
    explanation: "Usá `includes()` para primitivos o referencias idénticas, y `some()` cuando necesites comparar propiedades o condiciones.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás some(): corte en truthy, arreglos vacíos, huecos y arrow sin return." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá el arreglo vacío y el cortocircuito." };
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

function SomeChallenge() {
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
  some: {
    emoji: "🎯",
    title: "some()",
    desc: "¿AL MENOS UNO cumple? → boolean",
    code: `const stocks = [14, 6, 0, 3];\nstocks.some((s) => s === 0); // true (corta en [2])\nstocks.some((s) => s > 100); // false (recorre todo)`,
    role: "Núcleo de esta página: evalúa callbackFn de 0 a length - 1, corta en el primer truthy y devuelve true; si ninguno cumple (o el arreglo está vacío) devuelve false.",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  every: {
    emoji: "✅",
    title: "every()",
    desc: "par universal: ¿TODOS cumplen?",
    code: `const nums = [1, 2, 3];\nnums.some((n) => n > 2);  // true\nnums.every((n) => n > 2); // false\n\n[].some(() => true);  // false\n[].every(() => false); // true`,
    role: "Par universal: some() pide que al menos uno cumpla (corta en el primer true y devuelve false en []); every() pide que todos cumplan (corta en el primer false y devuelve true en []).",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  busqueda: {
    emoji: "🔍",
    title: "find() / findIndex() / includes()",
    desc: "elemento, índice o pertenencia",
    code: `const items = [{ id: 1 }, { id: 2 }];\nitems.some((x) => x.id === 2);      // true\nitems.find((x) => x.id === 2);      // { id: 2 }\nitems.findIndex((x) => x.id === 2); // 1\n[1, 2].includes(2);                 // true`,
    role: "Búsqueda de valor o índice: some() solo responde true o false, mientras find() devuelve el elemento, findIndex() devuelve el índice e includes() comprueba pertenencia con valor exacto (sin predicado).",
    criterio: "predicado fn / valor exacto",
    direccion: "0 → length-1",
    retorno: "boolean | elemento | índice",
    muta: "NO",
  },
  logic: {
    emoji: "🧮",
    title: "|| vs. &&",
    desc: "disyunción vs. conjunción lógica",
    code: `// some() ≈ A || B || C\n[a, b, c].some(Boolean);\n\n// every() ≈ A && B && C\n[a, b, c].every(Boolean);`,
    role: "Lógica proposicional: some() modela la disyunción lógica (A || B || C), mientras every() modela la conjunción (A && B && C).",
    criterio: "al menos un truthy",
    direccion: "izquierda → derecha",
    retorno: "boolean",
    muta: "NO",
  },
  vacio: {
    emoji: "🕳️",
    title: "Arreglo vacío",
    desc: "[].some(...) → false",
    code: `[].some(() => true);   // false\n[].every(() => false); // true`,
    role: "En un arreglo vacío no existe ningún elemento que cumpla, por lo que some() devuelve false sin ejecutar el callback. Es el elemento neutro de la disyunción.",
    criterio: "sin elementos",
    direccion: "no itera",
    retorno: "false",
    muta: "NO",
  },
};

function SomeConceptMap() {
  const [selected, setSelected] = useState("some");

  const base = [
    { id: "some", position: { x: 330, y: 185 } },
    { id: "every", position: { x: 30, y: 20 } },
    { id: "busqueda", position: { x: 620, y: 20 } },
    { id: "logic", position: { x: 30, y: 350 } },
    { id: "vacio", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "someConcept",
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
      id: "e-some-every",
      source: "some",
      sourceHandle: "l",
      target: "every",
      targetHandle: "b",
      label: "alguno (corta en true) vs. todos (corta en false)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-some-busqueda",
      source: "some",
      sourceHandle: "r",
      target: "busqueda",
      targetHandle: "b",
      label: "boolean vs. elemento / índice",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-some-logic",
      source: "some",
      sourceHandle: "l",
      target: "logic",
      targetHandle: "t",
      label: "A || B || C",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-some-vacio",
      source: "some",
      sourceHandle: "r",
      target: "vacio",
      targetHandle: "t",
      label: "[] → false",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="some-concept">
      <div className="some-concept-flow">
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

      <div className="some-detail">
        <div className="some-detail-header">
          <span className="some-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="some-detail-title">{info.title}</h3>
            <p className="some-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="some-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="some-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="some-meta-item">
              <span className="some-meta-label">{k}</span>
              <span className="some-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="some-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const KEY = "note:array-some";
  const [note, setNote] = useState(() => {
    try {
      return localStorage.getItem(KEY) || "";
    } catch {
      return "";
    }
  });
  const save = (v) => {
    setNote(v);
    try {
      localStorage.setItem(KEY, v);
    } catch {
      /* almacenamiento no disponible */
    }
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.some() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArraySomePage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🎯</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">some()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.some()</code> es un método de verificación <strong>no mutador</strong> que comprueba si{" "}
          <strong>al menos un elemento</strong> de un arreglo satisface la función de prueba proporcionada (
          <code>callbackFn</code>). Devuelve un <code>boolean</code>: <code>true</code> en cuanto uno cumple, y{" "}
          <code>false</code> si ninguno cumple (o si el arreglo está vacío).
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES5 (ECMAScript 5.1), es el <strong>cuantificador existencial</strong> de los arreglos: responde
          a la pregunta «¿existe al menos uno que cumpla esta regla?». No entrega el elemento ni su posición, solo un
          veredicto <code>true</code> / <code>false</code>, y corta la ejecución apenas encuentra la primera
          coincidencia.
        </p>
        <CodeBlock
          code={`const pedidos = [\n  { id: 1, urgente: false },\n  { id: 2, urgente: true },\n  { id: 3, urgente: false },\n];\n\nconst hayUrgentes = pedidos.some((p) => p.urgente);\n// hayUrgentes → true (se detiene en el índice 1)\n\nconst hayCancelados = pedidos.some((p) => p.estado === "cancelado");\n// hayCancelados → false (recorre todos)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Detectar si <strong>existe al menos un</strong> elemento que cumpla una condición (alertas, errores, duplicados, productos agotados).</li>
          <li>Reemplazar bucles <code>for</code> con una bandera manual (<code>let hay = false; ... hay = true; break;</code>).</li>
          <li>Comprobar pertenencia por propiedades de objetos, algo que <code>includes()</code> no permite al comparar por referencia.</li>
          <li>Expresar condiciones de tipo «no todos cumplen» como <code>arr.some(!cond)</code> en lugar de <code>!arr.every(cond)</code>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.some(callbackFn, thisArg)</code>, JavaScript captura la longitud inicial del arreglo y
          recorre los índices de forma ascendente desde <code>0</code> hasta <code>length - 1</code> (omitiendo los
          huecos de arreglos dispersos). Si <code>callbackFn</code> devuelve un valor <strong>truthy</strong>, corta el
          bucle inmediatamente y retorna <code>true</code>; si agota todos los elementos con resultados{" "}
          <em>falsy</em>, retorna <code>false</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="some-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado
                invocada en orden ascendente de índice (<code>0</code> a <code>length - 1</code>) mientras los
                resultados sean <em>falsy</em>:
                <ul>
                  <li><code>element</code>: elemento actual evaluado.</li>
                  <li><code>index</code>: índice actual del elemento.</li>
                  <li><code>array</code>: arreglo original sobre el que se invocó <code>some()</code>.</li>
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
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> en cuanto <code>callbackFn</code> retorne un valor <em>truthy</em> para al menos un
              elemento, y <code>false</code> si todos retornan <em>falsy</em> (o si el arreglo está vacío).
            </p>
          </div>
        </div>

        {/* Simulador visual + estado */}
        <div className="some-subblock">
          <h3 className="some-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) junto a sus valores.
            Probá presets, escribí tu condición (usando <code>item</code>, <code>n</code>, <code>stock</code>,{" "}
            <code>urgente</code> o <code>el</code>) o prueba con un arreglo vacío <code>[]</code>. Cada{" "}
            <em>falsy</em> avanza al siguiente índice; el primer <em>truthy</em> activa el{" "}
            <strong>cortocircuito</strong> y atenúa las celdas posteriores no evaluadas.
          </p>
          <SomeSimulator />
        </div>

        {/* Diagrama de secuencia + validación */}
        <div className="some-subblock">
          <h3 className="some-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de validación</h3>
          <p className="muted">
            Desglosa paso a paso el recorrido desde <code>index = 0</code> sin mutar el arreglo original, mostrando el
            corte ante el primer <em>truthy</em> (<code>true</code>) o el agotamiento de todos los índices con retorno{" "}
            <code>false</code>.
          </p>
          <SomeExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Detectar si algún número supera un umbral</h4>
            <CodeBlock
              code={`const nums = [3, 8, 12, 5, 20];\nconst hayMayor = nums.some((n) => n > 10);\n// → true (corta en el índice 2)`}
            />
          </div>
          <div className="example-item">
            <h4>2. Buscar una propiedad en un arreglo de objetos</h4>
            <CodeBlock
              code={`const tareas = [\n  { id: 1, urgente: false },\n  { id: 2, urgente: true },\n  { id: 3, urgente: false },\n];\nconst hayUrgente = tareas.some((t) => t.urgente === true);\n// → true`}
            />
          </div>
          <div className="example-item">
            <h4>3. Detectar productos agotados</h4>
            <CodeBlock
              code={`const inventario = [{ stock: 14 }, { stock: 0 }, { stock: 3 }];\nconst hayAgotados = inventario.some(({ stock }) => stock === 0);\n// → true`}
            />
          </div>
          <div className="example-item">
            <h4>4. Arreglo vacío o sin coincidencias → false</h4>
            <CodeBlock
              code={`console.log([].some((x) => x > 100));        // → false (callback no se ejecuta)\nconsole.log([1, 2, 3].some((x) => x > 100)); // → false (recorre todo)`}
            />
          </div>
          <div className="example-item">
            <h4>5. Detectar duplicados usando index y array</h4>
            <CodeBlock
              code={`const hayDuplicados = [4, 7, 9, 7].some((n, i, arr) => arr.indexOf(n) !== i);\n// → true (el segundo 7 ya apareció antes)`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const regla = { limite: 100 };\nconst gastos = [40, 75, 130, 20];\nconst superaLimite = gastos.some(function (g) {\n  return g > this.limite;\n}, regla);\n// → true`}
            />
          </div>
        </div>
      </Section>

      {/* ⚠️ Errores comunes + Reto progresivo */}
      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir some() (al menos uno cumple) con every() (todos cumplen)</strong>
              <code>some()</code> basta con que <strong>uno</strong> pase; <code>every()</code> exige que{" "}
              <strong>todos</strong> pasen.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar el elemento o los elementos que cumplen en lugar de un boolean</strong>
              <code>some()</code> solo retorna <code>true</code> o <code>false</code>. Para obtener el elemento usá{" "}
              <code>find()</code> y para todos los que cumplen, <code>filter()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que [].some(...) devuelve true</strong>
              En un arreglo vacío no existe ningún elemento que cumpla, así que el resultado es <code>false</code>{" "}
              (al contrario de <code>[].every(...)</code>, que devuelve <code>true</code>).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que some() evalúa todos los elementos siempre</strong>
              En cuanto la primera coincidencia devuelve <em>truthy</em>, el recorrido se corta: los elementos
              posteriores no se evalúan y los efectos secundarios del callback no se ejecutan para ellos.
            </div>
          </div>
        </div>

        <SomeChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Alertas y notificaciones:</strong> mostrar un aviso si{" "}
            <code>pedidos.some((p) =&gt; p.urgente)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Validación de formularios:</strong> detectar si algún campo tiene error
            para bloquear el envío: <code>campos.some((c) =&gt; c.error)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Inventario:</strong> avisar si algún producto está agotado antes de
            confirmar una compra o un lote.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Permisos y roles:</strong> permitir el acceso si el usuario tiene al menos
            uno de los roles autorizados: <code>autorizados.some((r) =&gt; roles.includes(r))</code>.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>some()</code> se conecta directamente con <code>every()</code>, con la búsqueda de valor o índice (
          <code>find()</code> / <code>findIndex()</code> / <code>includes()</code>), con la lógica proposicional (
          <code>||</code> vs. <code>&amp;&amp;</code>) y con el comportamiento en arreglos vacíos.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <SomeConceptMap />

        <div className="map-notes">
          <p>
            <strong>Par universal (every()):</strong> <code>some()</code> pide que al menos uno cumpla (corta en el
            primer <code>true</code> y devuelve <code>false</code> en <code>[]</code>); <code>every()</code> pide que
            todos cumplan (corta en el primer <code>false</code> y devuelve <code>true</code> en <code>[]</code>).
          </p>
          <p>
            <strong>Búsqueda de valor o índice (find() / findIndex() / includes()):</strong> <code>some()</code> solo
            responde <code>true</code> o <code>false</code>, mientras <code>find()</code> devuelve el elemento,{" "}
            <code>findIndex()</code> devuelve el índice e <code>includes()</code> comprueba pertenencia con valor
            exacto.
          </p>
          <p>
            <strong>Lógica proposicional (|| vs. &amp;&amp;):</strong> <code>some()</code> modela la disyunción lógica (
            <code>A || B || C</code>), mientras <code>every()</code> modela la conjunción (
            <code>A &amp;&amp; B &amp;&amp; C</code>).
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>some()</code> es como <strong>un guardia que recorre un pasillo buscando alguna luz encendida</strong>{" "}
            puerta por puerta: apenas ve <strong>una sola</strong> luz encendida, deja de revisar y reporta «sí, hay
            alguien» (<code>true</code>). Si llega al final sin ver ninguna, reporta «nadie» (<code>false</code>). En un
            pasillo sin puertas tampoco hay luces, así que el reporte es <code>false</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/some"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.some()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 5.1 — Array.prototype.some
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
import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayEveryPage.css";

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
function EveryFlowNode({ data }) {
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

function EveryConceptNode({ data }) {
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

const nodeTypes = { evryFlow: EveryFlowNode, evryConcept: EveryConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "pos",
    label: "n > 0 (todos pasan)",
    expr: "n > 0",
    items: [4, 8, 15, 16, 23],
    display: (x) => String(x),
  },
  {
    id: "neg",
    label: "n > 0 (con una falla)",
    expr: "n > 0",
    items: [3, 7, -2, 9, 12],
    display: (x) => String(x),
  },
  {
    id: "edad",
    label: "edad >= 18",
    expr: "edad >= 18",
    items: [
      { nombre: "Ana", edad: 21 },
      { nombre: "Luis", edad: 34 },
      { nombre: "Mia", edad: 17 },
      { nombre: "Rob", edad: 40 },
    ],
    display: (x) => `${x.nombre} · ${x.edad}`,
  },
  {
    id: "valido",
    label: "item.valido === true",
    expr: "item.valido === true",
    items: [
      { id: 1, valido: true },
      { id: 2, valido: true },
      { id: 3, valido: true },
    ],
    display: (x) => `{id:${x.id}, valido:${x.valido}}`,
  },
  {
    id: "vacio",
    label: "n > 0 sobre [] (vacío)",
    expr: "n > 0",
    items: [],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, index, array) {
  const fn = new Function(
    "el",
    "item",
    "n",
    "edad",
    "valido",
    "index",
    "array",
    `return Boolean(${expr});`
  );
  const isObj = typeof el === "object" && el !== null;
  return fn(el, el, el, isObj ? el.edad : undefined, isObj ? el.valido : undefined, index, array);
}

function EverySimulator() {
  const [presetId, setPresetId] = useState("pos");
  const [customExpr, setCustomExpr] = useState("n > 0");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | stepping | all_pass | short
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
    // Arreglo vacío o recorrido agotado sin falsy → true
    if (idx >= items.length) {
      setStatus("all_pass");
      setResultBool(true);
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

    if (!ok) {
      setStatus("short");
      setResultBool(false);
      return "done";
    }

    if (idx === items.length - 1) {
      setStatus("all_pass");
      setResultBool(true);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "all_pass" || status === "short") return;
    stopTimer();
    const res = evaluateAt(history.length);
    if (res === "continue") setStatus("stepping");
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = history.length;
    if (status === "all_pass" || status === "short") {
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

  const finished = status === "all_pass" || status === "short";
  const cutIndex = status === "short" && history.length > 0 ? history[history.length - 1].index : null;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="evry-presets">
          <span className="evry-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`evry-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Predicado editable */}
        <div className="evry-expr-bar">
          <span className="evry-expr-prefix">callbackFn = (el, index) =&gt;</span>
          <input
            className="sim-input evry-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder="Ej: n > 0, item.valido === true, edad >= 18"
          />
        </div>
        {exprError && <div className="evry-expr-error">⚠️ {exprError}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {items.length})
          </div>
          <div className="sim-array evry-array">
            {items.length === 0 && (
              <div className="evry-empty">[ ] arreglo vacío · no hay elementos que evaluar</div>
            )}
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isPass = visit?.matched === true;
              const isFail = visit?.matched === false;
              const isSkipped = cutIndex !== null && i > cutIndex;

              let cellCls = "sim-cell evry-cell";
              if (isCurrent && !finished) cellCls += " evry-evaluating";
              if (isPass) cellCls += " evry-pass";
              if (isFail) cellCls += " evry-fail";
              if (isSkipped) cellCls += " evry-skipped";

              return (
                <motion.div
                  key={`${presetId}-${i}`}
                  className={cellCls}
                  animate={
                    isFail
                      ? { scale: [1, 1.1, 1.04], y: -4 }
                      : isCurrent && !finished
                        ? { scale: 1.05 }
                        : { scale: 1, y: 0 }
                  }
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  {isPass && <span className="evry-cell-badge pass">✓ truthy</span>}
                  {isFail && <span className="evry-cell-badge fail">✗ FALSY · CORTE</span>}
                  {isSkipped && <span className="evry-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index evry-idx-pill ${isFail ? "lose" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value evry-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="evry-trace-line">
            {history.length === 0 && !finished && (
              <>
                Listo para recorrer desde <code>index = 0</code> mientras cada resultado sea{" "}
                <code>truthy</code>.
              </>
            )}
            {history.length > 0 && !finished && (
              <>
                Índice <code>[{cursor}]</code> evaluó <strong className="evry-txt-pass">truthy</strong> → avanza a{" "}
                <code>[{cursor + 1}]</code>.
              </>
            )}
            {status === "short" && (
              <>
                Índice <code>[{cutIndex}]</code> evaluó <strong className="evry-txt-fail">falsy</strong>. Cortocircuito:
                devuelve <code>false</code> y atenúa los índices posteriores.
              </>
            )}
            {status === "all_pass" && items.length > 0 && (
              <>
                Los <code>{items.length}</code> elementos fueron <strong className="evry-txt-pass">truthy</strong> →
                devuelve <code>true</code>.
              </>
            )}
            {status === "all_pass" && items.length === 0 && (
              <>
                No hay ningún elemento que contradiga la condición → <strong className="evry-txt-pass">verdad
                vacua</strong>: devuelve <code>true</code>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`evry-return ${
            resultBool === true ? "is-true" : resultBool === false ? "is-false" : ""
          }`}
        >
          <div className="evry-return-label">📤 Valor de retorno de every()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${String(resultBool)}`}
              className="evry-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultBool === null ? "—" : String(resultBool)}
            </motion.div>
          </AnimatePresence>
          <div className="evry-return-type">
            {status === "all_pass" && 'Todos truthy (o arreglo vacío) · typeof → "boolean"'}
            {status === "short" && 'Un falsy basta para cortar · typeof → "boolean"'}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Evaluando índices en orden ascendente…"}
          </div>
        </div>

        {/* Controles */}
        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runAuto} disabled={status === "running"}>
            <Play size={14} /> {status === "running" ? "Validando…" : "Ejecutar completo"}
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
            Orden ascendente <code>0 → length - 1</code> con corte inmediato al primer <code>falsy</code>.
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
            Siempre retorna un <code>boolean</code>; nunca los elementos que pasaron o fallaron.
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
          <span className={`state-value state-badge evry-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 VALIDANDO"}
            {status === "all_pass" && "🟢 TODOS CUMPLEN"}
            {status === "short" && `🔴 FALLÓ EN [${cutIndex}]`}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo desde índice 0."}
            {(status === "running" || status === "stepping") && "Ejecutando callbackFn(el, index, array)…"}
            {status === "all_pass" && "Ningún elemento contradijo la condición; devolvió true."}
            {status === "short" && "Primer falsy localizado; recorrido cortado y devolvió false."}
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
  { tag: "paso 3 · decidir", line: "if (!ok) return false; // corta en el primer falsy" },
  { tag: "paso 4 · avanzar", line: "index++; // si index === arr.length → return true" },
];

const SEQ_VALUES = [2, 4, 7, 8];

function EveryExecutionFlow() {
  const [scenario, setScenario] = useState("pass"); // pass | fail
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const isPass = scenario === "pass";
  const values = isPass ? [2, 4, 6, 8] : SEQ_VALUES;
  const path = isPass
    ? ["s1", "s2", "s3_yes", "s4_end", "outs"]
    : ["s1", "s2", "s3_no", "outs"];
  const lastStep = path.length - 1;
  const lineMap = isPass ? [0, 1, 3, 3, 3] : [0, 1, 2, 2];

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
      type: "evryFlow",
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
      type: "evryFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isPass ? "n % 2 === 0 → truthy en cada índice" : "en [2] (7 % 2 === 0) → falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_no",
      type: "evryFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · FALSY (CORTE)",
        title: "Cortar recorrido en [2]",
        desc: "no evalúa índices [3..n-1]",
        color: "#f87171",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s3_yes",
      type: "evryFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · TRUTHY (AVANZAR)",
        title: "index + 1 hasta length - 1",
        desc: "todos cumplen hasta ahora",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s4_end",
      type: "evryFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "index === length",
        desc: "ningún falsy → retorna true",
        color: "#fbbf24",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "evryFlow",
      position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isPass ? "intacto · 4 evals" : "intacto · corte en [2]",
        desc: "arreglo sin cambios",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "evryFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isPass ? "return true" : "return false",
        desc: isPass ? "todos los elementos cumplen" : "al menos uno no cumple",
        color: isPass ? "#4ade80" : "#f87171",
        state: stateOf("outRet"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3_no", "falsy"],
    ["s2", "s3_yes", "truthy"],
    ["s3_yes", "s4_end", "fin"],
    ["s3_no", "outOrig", ""],
    ["s3_no", "outRet", ""],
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
        <div className="evry-toggle">
          <button
            className={isPass ? "on" : ""}
            onClick={() => changeScenario("pass")}
            disabled={running}
          >
            [2, 4, 6, 8].every(n =&gt; n % 2 === 0)
          </button>
          <button
            className={!isPass ? "on" : ""}
            onClick={() => changeScenario("fail")}
            disabled={running}
          >
            [2, 4, 7, 8].every(n =&gt; n % 2 === 0)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de every()</div>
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
          <div className="evry-search-strip">
            <div className="evry-search-strip-title">
              ✅ Mapa de validación en [{values.join(", ")}]
            </div>
            <div className="evry-search-cells">
              {values.map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isPass) {
                    tag = "truthy ✓";
                    cls = "pass";
                  } else if (idx < 2) {
                    tag = "truthy ✓";
                    cls = "pass";
                  } else if (idx === 2) {
                    tag = "falsy → false";
                    cls = "fail";
                  } else {
                    tag = "cortado";
                    cls = "skipped";
                  }
                }
                return (
                  <div key={idx} className={`evry-mini-cell ${cls}`}>
                    <span className="evry-mini-idx">[{idx}]</span>
                    <span className="evry-mini-val">{val}</span>
                    <span className="evry-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isPass && "✅ Doble salida: arreglo intacto + retorno = true"}
            {finished && !isPass && "✅ Doble salida: arreglo intacto + retorno = false"}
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
    code: `const r = [1, 2, 3].every((x) => {\n  x > 0;\n});\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué imprime en consola?",
    hint: "Una función flecha con llaves necesita `return` explícito. Sin él, ¿qué devuelve el callback?",
    options: [
      { text: "true", correct: false, feedback: "❌ Todos los números son positivos, pero el callback nunca devuelve ese resultado." },
      { text: "false", correct: true, feedback: "✅ El callback devuelve `undefined` (falsy) en el primer elemento, así que every() corta y retorna false." },
      { text: "undefined", correct: false, feedback: "❌ every() siempre retorna un boolean, nunca undefined." },
      { text: "SyntaxError", correct: false, feedback: "❌ La sintaxis es válida; el error es lógico por olvidar el `return`." },
    ],
    explanation: "Con llaves, escribí `return x > 0` o usá la forma corta `(x) => x > 0` sin llaves.",
  },
  {
    code: `const r = [].every((x) => x > 100);\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué devuelve every() sobre un arreglo vacío?",
    hint: "No existe ningún elemento que contradiga la condición. Piensa en la verdad vacua.",
    options: [
      { text: "false", correct: false, feedback: "❌ Eso lo devolvería some() sobre un arreglo vacío, no every()." },
      { text: "undefined", correct: false, feedback: "❌ Siempre retorna un boolean." },
      { text: "true", correct: true, feedback: "✅ Sin elementos no hay ningún falsy que corte el recorrido, por lo tanto retorna true." },
      { text: "TypeError", correct: false, feedback: "❌ Un arreglo vacío es válido; simplemente no invoca el callback." },
    ],
    explanation: "`[].every(...)` es `true` siempre, y `callbackFn` nunca se ejecuta. Valida `arr.length > 0` si necesitas evitarlo.",
  },
  {
    code: `const nums = [1, 2, 3];\nconst a = nums.every((n) => n > 2);\nconst b = nums.some((n) => n > 2);`,
    question: "¿Cuánto valen `a` y `b`?",
    hint: "every() exige que TODOS cumplan; some() solo que AL MENOS UNO cumpla.",
    options: [
      { text: "a = false   ·   b = true", correct: true, feedback: "✅ Solo el 3 cumple: every() falla en el primer elemento y some() acierta en el último." },
      { text: "a = true   ·   b = true", correct: false, feedback: "❌ El 1 y el 2 no cumplen `n > 2`, así que every() devuelve false." },
      { text: "a = false   ·   b = false", correct: false, feedback: "❌ El 3 sí cumple, por lo que some() devuelve true." },
      { text: "a = true   ·   b = false", correct: false, feedback: "❌ Es exactamente al revés." },
    ],
    explanation: "every() ≈ `&&` entre todos los elementos; some() ≈ `||`. Un solo cumplidor basta para some(), pero todos deben cumplir en every().",
  },
  {
    code: `const r = [5, 10, 15].every((n) => n > 3);\nconsole.log(r);`,
    question: "¿Qué imprime? (no confundir con filter)",
    hint: "every() no entrega elementos: responde una sola pregunta global sobre todo el arreglo.",
    options: [
      { text: "[5, 10, 15]", correct: false, feedback: "❌ Eso lo devolvería filter(), con los elementos que pasan." },
      { text: "3", correct: false, feedback: "❌ every() no cuenta elementos." },
      { text: "5", correct: false, feedback: "❌ every() no devuelve el primer elemento (eso es find())." },
      { text: "true", correct: true, feedback: "✅ Todos son mayores que 3, y el retorno es un único boolean." },
    ],
    explanation: "Usá `filter()` si necesitas los elementos y `every()` si solo quieres saber si todos cumplen.",
  },
  {
    code: `const visitados = [];\n[2, 4, 5, 6].every((n) => {\n  visitados.push(n);\n  return n % 2 === 0;\n});\nconsole.log(visitados);`,
    question: "⚠️ Caso trampa: ¿qué contiene `visitados`?",
    hint: "every() corta en el primer falsy. ¿Cuál es el primer impar?",
    options: [
      { text: "[2, 4, 5, 6]", correct: false, feedback: "❌ every() no sigue recorriendo después del primer falsy." },
      { text: "[2, 4, 5]", correct: true, feedback: "✅ El 5 devuelve falsy, se agrega a `visitados` y el recorrido se corta; el 6 nunca se evalúa." },
      { text: "[2, 4]", correct: false, feedback: "❌ El 5 sí se visita (el push ocurre antes del return)." },
      { text: "[5]", correct: false, feedback: "❌ every() empieza siempre en el índice 0." },
    ],
    explanation: "Cuidado con los efectos secundarios en el callback: el cortocircuito hace que no se ejecuten para todos los elementos.",
  },
  {
    code: `const disperso = [1, , 3]; // hueco en índice 1\nconst r = disperso.every((x) => x !== undefined);\nconsole.log(r);`,
    question: "⚠️ Caso trampa: ¿qué pasa con el hueco?",
    hint: "A diferencia de findIndex(), every() NO visita los huecos de arreglos dispersos.",
    options: [
      { text: "true", correct: true, feedback: "✅ every() omite el hueco; solo evalúa 1 y 3, que cumplen la condición." },
      { text: "false", correct: false, feedback: "❌ Eso ocurriría si el hueco se evaluara como undefined (como hace findIndex())." },
      { text: "undefined", correct: false, feedback: "❌ Siempre retorna un boolean." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error: simplemente salta la posición vacía." },
    ],
    explanation: "every(), some(), forEach() y map() omiten huecos; findIndex() y find() los visitan como `undefined`.",
  },
  {
    code: `const r = [1, "hola", 0, 5].every((x) => x);\nconsole.log(r);`,
    question: "¿Qué devuelve? (el callback no retorna booleanos)",
    hint: "every() convierte el resultado a truthy/falsy. ¿Qué valores son falsy?",
    options: [
      { text: "true", correct: false, feedback: "❌ El `0` es falsy, así que corta en el índice 2." },
      { text: "5", correct: false, feedback: "❌ every() no devuelve el último valor evaluado, sino un boolean." },
      { text: "false", correct: true, feedback: "✅ El 0 es falsy: every() corta en [2] y retorna false, sin evaluar el 5." },
      { text: "0", correct: false, feedback: "❌ Nunca retorna el elemento fallido, solo un boolean." },
    ],
    explanation: "Valores falsy: `false`, `0`, `\"\"`, `null`, `undefined`, `NaN`. every(Boolean) es un atajo para validar que ninguno lo sea.",
  },
  {
    code: `const datos = [1, 2, 3];\nconst r = datos.every((n, i, arr) => {\n  if (i === 0) arr.push(-1);\n  return n > 0;\n});\nconsole.log(r, datos.length);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "every() fija el rango de índices (length inicial = 3) antes de empezar a iterar.",
    options: [
      { text: "false · 4", correct: false, feedback: "❌ El -1 agregado en el índice 3 queda fuera del rango y no se evalúa." },
      { text: "false · 3", correct: false, feedback: "❌ El push sí agrega un elemento, por lo que length será 4." },
      { text: "true · 3", correct: false, feedback: "❌ push() sí modifica el arreglo original, quedando con 4 elementos." },
      { text: "true · 4", correct: true, feedback: "✅ Se evalúan solo los 3 índices originales (todos truthy); el -1 existe pero nunca se visita." },
    ],
    explanation: "Los elementos agregados durante el recorrido no se visitan. Evitá mutar el arreglo dentro del callback de every().",
  },
  {
    code: `const arr = [3, 5, 8];\nconst a = arr.every((n) => n >= 0);\nconst b = !arr.some((n) => n < 0);\nconsole.log(a === b);`,
    question: "¿Qué imprime? (equivalencia lógica)",
    hint: "\"Todos son >= 0\" es lo mismo que \"ninguno es < 0\" (leyes de De Morgan).",
    options: [
      { text: "false", correct: false, feedback: "❌ Ambas expresiones son lógicamente equivalentes." },
      { text: "true", correct: true, feedback: "✅ every(cond) equivale a !some(!cond); ambos dan true aquí." },
      { text: "undefined", correct: false, feedback: "❌ La comparación `===` entre booleanos siempre da true o false." },
      { text: "TypeError", correct: false, feedback: "❌ El código es válido." },
    ],
    explanation: "`arr.every(p)` ≡ `!arr.some((x) => !p(x))`. Es útil para razonar qué método conviene usar.",
  },
  {
    code: `const regla = { min: 10 };\nconst r = [12, 15, 20].every((n) => n >= this.min, regla);`,
    question: "⚠️ Caso trampa: en un módulo ES, ¿qué ocurre con thisArg?",
    hint: "Las funciones flecha NO tienen su propio `this`: ignoran `thisArg` y heredan el del ámbito exterior.",
    options: [
      { text: "true", correct: false, feedback: "❌ thisArg no se aplica a funciones flecha, así que `this` no es `regla`." },
      { text: "false", correct: false, feedback: "❌ El callback ni siquiera llega a retornar un valor." },
      { text: "TypeError: Cannot read properties of undefined", correct: true, feedback: "✅ En un módulo ES el `this` exterior es undefined, y `this.min` lanza TypeError." },
      { text: "NaN", correct: false, feedback: "❌ every() retorna booleanos, y aquí ni siquiera llega a comparar." },
    ],
    explanation: "Para usar `thisArg` escribí una `function` tradicional, o mejor aún, captura `regla.min` directamente en el callback.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás every(): corte en falsy, arreglos vacíos, huecos y arrow sin return." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá la vacuidad y el cortocircuito." };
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

function EveryChallenge() {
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
  every: {
    emoji: "✅",
    title: "every()",
    desc: "¿TODOS cumplen? → boolean",
    code: `const edades = [21, 34, 40];\nedades.every((e) => e >= 18); // true\nedades.every((e) => e >= 30); // false (corta en [0])`,
    role: "Núcleo de esta página: evalúa callbackFn de 0 a length - 1, corta en el primer falsy y devuelve true solo si todos cumplen (o si el arreglo está vacío).",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  some: {
    emoji: "🎯",
    title: "some()",
    desc: "par existencial: ¿AL MENOS UNO?",
    code: `const nums = [1, 2, 3];\nnums.every((n) => n > 2); // false\nnums.some((n) => n > 2);  // true`,
    role: "Par existencial: every() exige que todos cumplan (corta en el primer false y devuelve true si todos pasan); some() exige que al menos uno cumpla (corta en el primer true y devuelve false si ninguno pasa).",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  filter: {
    emoji: "🧹",
    title: "filter()",
    desc: "elementos que pasan vs. boolean global",
    code: `const nums = [5, 10, 15];\nnums.filter((n) => n > 7);   // [10, 15]\nnums.every((n) => n > 7);    // false`,
    role: "Filtrado: filter() devuelve un nuevo arreglo con los elementos que pasan el filtro y recorre todo el arreglo; every() devuelve un booleano global y puede cortar antes.",
    criterio: "predicado fn",
    direccion: "0 → length-1 (completo)",
    retorno: "array nuevo",
    muta: "NO",
  },
  logic: {
    emoji: "🧮",
    title: "&& vs. ||",
    desc: "conjunción vs. disyunción lógica",
    code: `// every() ≈ A && B && C\n[a, b, c].every(Boolean);\n\n// some() ≈ A || B || C\n[a, b, c].some(Boolean);`,
    role: "Lógica proposicional: every() modela la conjunción lógica (A && B && C), mientras some() modela la disyunción (A || B || C).",
    criterio: "todos truthy",
    direccion: "izquierda → derecha",
    retorno: "boolean",
    muta: "NO",
  },
  vacio: {
    emoji: "🕳️",
    title: "Vacuidad",
    desc: "[].every(...) → true",
    code: `[].every(() => false); // true\n[].some(() => true);   // false`,
    role: "Vacuidad en arreglos vacíos: [].every(...) retorna true porque no existe ningún elemento que contradiga la condición (falsy). Es el elemento neutro de la conjunción.",
    criterio: "sin elementos",
    direccion: "no itera",
    retorno: "true",
    muta: "NO",
  },
};

function EveryConceptMap() {
  const [selected, setSelected] = useState("every");

  const base = [
    { id: "every", position: { x: 330, y: 185 } },
    { id: "some", position: { x: 30, y: 20 } },
    { id: "filter", position: { x: 620, y: 20 } },
    { id: "logic", position: { x: 30, y: 350 } },
    { id: "vacio", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "evryConcept",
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
      id: "e-every-some",
      source: "every",
      sourceHandle: "l",
      target: "some",
      targetHandle: "b",
      label: "todos (corta en false) vs. alguno (corta en true)",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-every-filter",
      source: "every",
      sourceHandle: "r",
      target: "filter",
      targetHandle: "b",
      label: "boolean vs. array de elementos",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-every-logic",
      source: "every",
      sourceHandle: "l",
      target: "logic",
      targetHandle: "t",
      label: "A && B && C",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-every-vacio",
      source: "every",
      sourceHandle: "r",
      target: "vacio",
      targetHandle: "t",
      label: "[] → true",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="evry-concept">
      <div className="evry-concept-flow">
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

      <div className="evry-detail">
        <div className="evry-detail-header">
          <span className="evry-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="evry-detail-title">{info.title}</h3>
            <p className="evry-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="evry-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="evry-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="evry-meta-item">
              <span className="evry-meta-label">{k}</span>
              <span className="evry-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="evry-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const KEY = "note:array-every";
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
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.every() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayEveryPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">✅</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">every()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.every()</code> es un método de verificación <strong>no mutador</strong> que comprueba si{" "}
          <strong>todos los elementos</strong> de un arreglo satisfacen la función de prueba proporcionada (
          <code>callbackFn</code>). Devuelve un <code>boolean</code>: <code>true</code> si todos cumplen (o si el
          arreglo está vacío) y <code>false</code> en cuanto uno falla.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Introducido en ES5 (ECMAScript 5.1), es el <strong>cuantificador universal</strong> de los arreglos: responde
          a la pregunta «¿todos cumplen esta regla?». No entrega elementos ni posiciones, solo un veredicto{" "}
          <code>true</code> / <code>false</code>, y corta la ejecución apenas encuentra el primer elemento que no
          cumple.
        </p>
        <CodeBlock
          code={`const edades = [21, 34, 40];\n\nconst todosMayores = edades.every((e) => e >= 18);\n// todosMayores → true (los 3 cumplen)\n\nconst todosTreintaños = edades.every((e) => e >= 30);\n// todosTreintaños → false (se detiene en el índice 0)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Validar que <strong>todos</strong> los elementos de una lista cumplan una regla antes de continuar (formularios, permisos, lotes de datos).</li>
          <li>Comprobar propiedades globales de un arreglo: si está ordenado, si no tiene valores nulos o si todos los objetos tienen cierto campo.</li>
          <li>Reemplazar bucles <code>for</code> con una bandera manual (<code>let ok = true; ... ok = false; break;</code>).</li>
          <li>Expresar condiciones de tipo «ninguno falla» como <code>arr.every(cond)</code> en lugar de <code>!arr.some(!cond)</code>.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.every(callbackFn, thisArg)</code>, JavaScript captura la longitud inicial del arreglo y
          recorre los índices de forma ascendente desde <code>0</code> hasta <code>length - 1</code> (omitiendo los
          huecos de arreglos dispersos). Si <code>callbackFn</code> devuelve un valor <strong>falsy</strong>, corta el
          bucle inmediatamente y retorna <code>false</code>; si todos los elementos son <em>truthy</em>, retorna{" "}
          <code>true</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="evry-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado
                invocada en orden ascendente de índice (<code>0</code> a <code>length - 1</code>) mientras los
                resultados sean <em>truthy</em>:
                <ul>
                  <li><code>element</code>: elemento actual evaluado.</li>
                  <li><code>index</code>: índice actual del elemento.</li>
                  <li><code>array</code>: arreglo original sobre el que se invocó <code>every()</code>.</li>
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
            <p><code>boolean</code></p>
            <p className="param-note">
              <code>true</code> si <code>callbackFn</code> devuelve un valor <em>truthy</em> para todos los elementos (o
              si el arreglo está vacío), y <code>false</code> en cuanto un solo elemento retorne un valor{" "}
              <em>falsy</em>.
            </p>
          </div>
        </div>

        {/* Simulador visual + estado */}
        <div className="evry-subblock">
          <h3 className="evry-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) junto a sus valores.
            Probá presets, escribí tu condición (usando <code>item</code>, <code>n</code>, <code>edad</code>,{" "}
            <code>valido</code> o <code>el</code>) o prueba con un arreglo vacío <code>[]</code>. Cada{" "}
            <em>truthy</em> avanza al siguiente índice; el primer <em>falsy</em> activa el{" "}
            <strong>cortocircuito</strong> y atenúa las celdas posteriores no evaluadas.
          </p>
          <EverySimulator />
        </div>

        {/* Diagrama de secuencia + validación */}
        <div className="evry-subblock">
          <h3 className="evry-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de validación</h3>
          <p className="muted">
            Desglosa paso a paso el recorrido desde <code>index = 0</code> sin mutar el arreglo original, mostrando el
            corte ante el primer <em>falsy</em> (<code>false</code>) o el agotamiento de todos los índices con retorno{" "}
            <code>true</code>.
          </p>
          <EveryExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar que todos los números cumplan una condición</h4>
            <CodeBlock
              code={`const nums = [4, 8, 15, 16, 23];\nconst todosPositivos = nums.every((n) => n > 0);\n// → true`}
            />
          </div>
          <div className="example-item">
            <h4>2. Validar una propiedad en un arreglo de objetos</h4>
            <CodeBlock
              code={`const campos = [\n  { id: 1, valido: true },\n  { id: 2, valido: true },\n  { id: 3, valido: false },\n];\nconst formularioOk = campos.every((c) => c.valido === true);\n// → false`}
            />
          </div>
          <div className="example-item">
            <h4>3. Verificar mayoría de edad en un grupo</h4>
            <CodeBlock
              code={`const asistentes = [{ edad: 21 }, { edad: 34 }, { edad: 17 }];\nconst todosAdultos = asistentes.every(({ edad }) => edad >= 18);\n// → false (corta en el índice 2)`}
            />
          </div>
          <div className="example-item">
            <h4>4. Arreglo vacío: verdad vacua</h4>
            <CodeBlock
              code={`const vacio = [];\nconsole.log(vacio.every((x) => x > 100)); // → true\n// callbackFn nunca se ejecuta`}
            />
          </div>
          <div className="example-item">
            <h4>5. Usar index y array: comprobar si está ordenado</h4>
            <CodeBlock
              code={`const ordenado = [1, 3, 5, 8].every((n, i, arr) => i === 0 || arr[i - 1] <= n);\n// → true`}
            />
          </div>
          <div className="example-item">
            <h4>6. Uso de thisArg con función tradicional</h4>
            <CodeBlock
              code={`const regla = { min: 10 };\nconst todosAprueban = [12, 15, 20].every(function (n) {\n  return n >= this.min;\n}, regla);\n// → true`}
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
              <strong>Olvidar return en una función flecha con llaves</strong>
              En <code>arr.every(x =&gt; {"{"} x &gt; 0 {"}"})</code> el callback devuelve <code>undefined</code>{" "}
              (<em>falsy</em>) en el primer elemento, por lo que <code>every()</code> retorna <code>false</code>{" "}
              siempre.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir every() (todos cumplen) con some() (al menos uno cumple)</strong>
              <code>every()</code> exige que <strong>todos</strong> pasen; <code>some()</code> basta con que{" "}
              <strong>uno</strong> pase.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Sorprenderse de que [].every(...) devuelva true en vez de false</strong>
              Sin elementos no hay ninguno que contradiga la condición (verdad vacua), así que el resultado es{" "}
              <code>true</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar que devuelva los elementos que cumplieron (o no) en lugar de un boolean</strong>
              <code>every()</code> solo retorna <code>true</code> o <code>false</code>. Para obtener elementos usá{" "}
              <code>filter()</code> o <code>find()</code>.
            </div>
          </div>
        </div>

        <EveryChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Validación de formularios:</strong> habilitar el botón «Enviar» solo si{" "}
            <code>campos.every((c) =&gt; c.valido)</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Permisos y roles:</strong> verificar que el usuario posea todos los
            permisos requeridos: <code>requeridos.every((p) =&gt; permisos.includes(p))</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Carrito o pedidos:</strong> confirmar que todos los productos tienen stock
            antes de procesar el pago.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Validar datos importados:</strong> comprobar que todas las filas de un CSV
            tengan los campos obligatorios antes de guardarlas.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>every()</code> se conecta directamente con <code>some()</code>, <code>filter()</code>, la lógica
          proposicional (<code>&amp;&amp;</code> vs. <code>||</code>) y el comportamiento en arreglos vacíos.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <EveryConceptMap />

        <div className="map-notes">
          <p>
            <strong>Par existencial (some()):</strong> <code>every()</code> exige que todos cumplan (corta en el primer{" "}
            <code>false</code> y devuelve <code>true</code> si todos pasan); <code>some()</code> exige que al menos uno
            cumpla (corta en el primer <code>true</code> y devuelve <code>false</code> si ninguno pasa).
          </p>
          <p>
            <strong>Filtrado (filter()):</strong> <code>filter()</code> devuelve un nuevo arreglo con los elementos que
            pasan el filtro; <code>every()</code> devuelve un booleano global sobre todo el arreglo.
          </p>
          <p>
            <strong>Lógica proposicional (&amp;&amp; vs. ||):</strong> <code>every()</code> modela la conjunción lógica (
            <code>A &amp;&amp; B &amp;&amp; C</code>), mientras <code>some()</code> modela la disyunción (
            <code>A || B || C</code>).
          </p>
          <p>
            <strong>Vacuidad en arreglos vacíos:</strong> <code>[].every(...)</code> retorna <code>true</code> porque no
            existe ningún elemento que contradiga la condición (<em>falsy</em>).
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>every()</code> es como un <strong>inspector de calidad en una línea de producción</strong> que revisa
            pieza por pieza desde la primera: si <strong>todas</strong> pasan la prueba, aprueba el lote (
            <code>true</code>); apenas encuentra <strong>una sola defectuosa</strong>, detiene la línea y rechaza todo
            el lote (<code>false</code>) sin revisar las que faltan. Un lote vacío no tiene piezas defectuosas, así que
            también se aprueba.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/every"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.every()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 5.1 — Array.prototype.every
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
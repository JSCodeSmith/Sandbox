import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayFindPage.css";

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
function FindFlowNode({ data }) {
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

function FindConceptNode({ data }) {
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

const nodeTypes = { findFlow: FindFlowNode, findConcept: FindConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "gt10",
    label: "n > 10",
    expr: "n > 10",
    items: [4, 9, 15, 22, 30],
    display: (x) => String(x),
  },
  {
    id: "activo",
    label: "item.activo === true",
    expr: "item.activo === true",
    items: [
      { id: 1, activo: false },
      { id: 2, activo: true },
      { id: 3, activo: true },
    ],
    display: (x) => `{id:${x.id}, activo:${x.activo}}`,
  },
  {
    id: "uid3",
    label: "u.id === 3",
    expr: "u.id === 3",
    items: [
      { id: 1, nombre: "Ana" },
      { id: 2, nombre: "Luis" },
      { id: 3, nombre: "Mia" },
      { id: 4, nombre: "Leo" },
    ],
    display: (x) => `{id:${x.id}, "${x.nombre}"}`,
  },
  {
    id: "nomatch",
    label: "n > 100 (sin match)",
    expr: "n > 100",
    items: [5, 12, 48, 99],
    display: (x) => String(x),
  },
];

function evalPredicate(expr, el, index, array) {
  // Soporta item, u, n, el como alias del elemento actual
  const fn = new Function("el", "item", "u", "n", "index", "array", `return Boolean(${expr});`);
  return fn(el, el, el, el, index, array);
}

function FindSimulator() {
  const [presetId, setPresetId] = useState("gt10");
  const [customExpr, setCustomExpr] = useState("n > 10");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1); // índice siendo evaluado o último evaluado
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [status, setStatus] = useState("idle"); // idle | running | found | not_found
  const [foundItem, setFoundItem] = useState(undefined);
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
    setFoundItem(undefined);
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
    setFoundItem(undefined);
    setFoundIndex(-1);
    setExprError("");
  };

  const evaluateAt = (idx) => {
    if (idx >= items.length) {
      setStatus("not_found");
      setFoundItem(undefined);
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
      setFoundItem(items[idx]);
      setFoundIndex(idx);
      return "done";
    }

    if (idx === items.length - 1) {
      setStatus("not_found");
      setFoundItem(undefined);
      setFoundIndex(-1);
      return "done";
    }

    return "continue";
  };

  const stepOnce = () => {
    if (status === "found" || status === "not_found") return;
    stopTimer();
    setStatus("running");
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
      setFoundItem(undefined);
      setFoundIndex(-1);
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
        {/* Presets rápidos */}
        <div className="find-presets">
          <span className="find-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`find-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* Editor de predicado */}
        <div className="find-expr-bar">
          <span className="find-expr-prefix">callbackFn = (el, index) =&gt;</span>
          <input
            className="sim-input find-expr-input"
            value={customExpr}
            onChange={(e) => reset(e.target.value)}
            placeholder="Ej: n > 10, item.activo === true, u.id === 3"
          />
        </div>
        {exprError && <div className="find-expr-error">⚠️ {exprError}</div>}

        {/* Arreglo indexado */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Arreglo original (intacto · length = {items.length})
          </div>
          <div className="sim-array find-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isSkipped = status === "found" && i > foundIndex;

              let cellCls = "sim-cell find-cell";
              if (isCurrent && !finished) cellCls += " find-evaluating";
              if (isMatch) cellCls += " find-match";
              if (isFalsy) cellCls += " find-falsy";
              if (isSkipped) cellCls += " find-skipped";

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
                  {isMatch && <span className="find-cell-badge match">✓ TRUTHY · CORTE</span>}
                  {isFalsy && <span className="find-cell-badge falsy">✗ falsy</span>}
                  {isSkipped && <span className="find-cell-badge skipped">omitido</span>}
                  <span className="sim-cell-index">[{i}]</span>
                  <span className="sim-cell-value find-cell-val">{preset.display(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="find-trace-line">
            {history.length === 0 && (
              <>Listo para recorrer desde <code>index = 0</code> hasta encontrar el primer <code>truthy</code>.</>
            )}
            {history.length > 0 && !finished && (
              <>
                Evaluando <code>[{cursor}]</code> → <code>{preset.display(items[cursor])}</code> dio{" "}
                <strong className="find-txt-falsy">falsy</strong>, avanza a <code>[{cursor + 1}]</code>.
              </>
            )}
            {status === "found" && (
              <>
                Coincidencia en <code>[{foundIndex}]</code> →{" "}
                <strong className="find-txt-truthy">truthy</strong>.{" "}
                <strong>Cortocircuito inmediato:</strong> celdas posteriores no se visitan.
              </>
            )}
            {status === "not_found" && (
              <>
                Se evaluaron los <code>{items.length}</code> elementos sin coincidencias → retorna{" "}
                <strong className="find-txt-undef">undefined</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`find-return ${
            status === "found" ? "has" : status === "not_found" ? "is-undef" : ""
          }`}
        >
          <div className="find-return-label">📤 Valor de retorno de find()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${foundIndex}`}
              className="find-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {status === "found"
                ? fmt(foundItem)
                : status === "not_found"
                  ? "undefined"
                  : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="find-return-type">
            {status === "found" && `Primer elemento en index [${foundIndex}] · typeof → ${typeof foundItem}`}
            {status === "not_found" && "Ningún elemento cumplió el predicado · typeof → undefined"}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Buscando primera coincidencia…"}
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
          <span className="state-label">iteraciones evaluadas</span>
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
            Se detiene apenas encuentra el primer <code>truthy</code> (cortocircuito).
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">índice actual / hallado</span>
          <span className="state-value accent">
            {cursor >= 0 ? `[${cursor}]` : "—"}
          </span>
          <span className="state-desc">
            {status === "found"
              ? `Detenido en [${foundIndex}]; [${foundIndex + 1}..${items.length - 1}] omitidos.`
              : "Recorre en orden ascendente: 0 → length - 1."}
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">mutación del original</span>
          <span className="state-value" style={{ color: "#4ade80", fontSize: 15 }}>
            0% · INTACTO
          </span>
          <span className="state-desc">
            <code>find()</code> nunca agrega, elimina ni reordena elementos del arreglo.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge find-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 EVALUANDO"}
            {status === "found" && "🟢 ENCONTRADO"}
            {status === "not_found" && "🔴 SIN COINCIDENCIA"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Condición lista para evaluar desde índice 0."}
            {(status === "running" || status === "stepping") && "Invocando callbackFn(el, index, array)…"}
            {status === "found" && "Retornó el elemento hallado y cortó el bucle."}
            {status === "not_found" && "Recorrió todo el arreglo y retornó undefined."}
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
  { tag: "paso 1 · iniciar", line: "let index = 0; // arreglo original intacto" },
  { tag: "paso 2 · evaluar", line: "const ok = Boolean(callbackFn(arr[index], index, arr));" },
  { tag: "paso 3 · decidir", line: "if (ok) return arr[index]; // cortocircuito" },
  { tag: "paso 4 · avanzar", line: "index++; // si index === arr.length → return undefined" },
];

function FindExecutionFlow() {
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
      type: "findFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · INICIAR",
        title: "index = 0",
        desc: "sin mutar ni reindexar",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "findFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · EVALUAR",
        title: "callbackFn(arr[i], i, arr)",
        desc: isHit ? "en [2] (15 > 10) → truthy" : "todos devuelven falsy",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "findFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUTHY (CORTE)",
        title: "Cortocircuito en [2]",
        desc: "detiene el recorrido al instante",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "findFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSY (AVANZAR)",
        title: "index + 1 hasta length - 1",
        desc: "ningún elemento cumplió",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "findFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "FIN SIN MATCH",
        title: "index === length",
        desc: "prepara retorno undefined",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "findFlow",
      position: { x: 50, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isHit ? "intacto · 3 iteraciones" : "intacto · 4 iteraciones",
        desc: "arr no sufrió cambios",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "findFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return 15" : "return undefined",
        desc: isHit ? "primer elemento hallado" : "sin coincidencias",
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
        <div className="find-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [4, 9, 15, 22].find(n =&gt; n &gt; 10)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [4, 9, 15, 22].find(n =&gt; n &gt; 99)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de find()</div>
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

          {/* Diagrama visual de búsqueda por celda */}
          <div className="find-search-strip">
            <div className="find-search-strip-title">🔎 Traza de búsqueda en [4, 9, 15, 22]</div>
            <div className="find-search-cells">
              {[4, 9, 15, 22].map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx < 2) { tag = "falsy →"; cls = "falsy"; }
                    else if (idx === 2) { tag = "truthy ✓"; cls = "match"; }
                    else { tag = "no visitado"; cls = "skipped"; }
                  } else {
                    tag = "falsy →";
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`find-mini-cell ${cls}`}>
                    <span className="find-mini-idx">[{idx}]</span>
                    <span className="find-mini-val">{val}</span>
                    <span className="find-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un escenario y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: original intacto (3 evals) + retorno = 15"}
            {finished && !isHit && "✅ Doble salida: original intacto (4 evals) + retorno = undefined"}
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
    code: `const nums = [5, 12, 8, 130, 44];\nconst res = nums.find((n) => n > 10);`,
    question: "¿Qué valor guarda `res`?",
    hint: "find() aplica cortocircuito: se detiene en la PRIMERA coincidencia, no devuelve un arreglo con todas.",
    options: [
      { text: "12", correct: true, feedback: "✅ 12 es el primer elemento mayor a 10; 130 y 44 ni se evalúan." },
      { text: "[12, 130, 44]", correct: false, feedback: "❌ Eso lo devuelve filter(), no find()." },
      { text: "1", correct: false, feedback: "❌ 1 es el índice (eso lo devuelve findIndex()), no el elemento." },
      { text: "44", correct: false, feedback: "❌ 44 sería el último (findLast()), pero find() empieza desde el índice 0." },
    ],
    explanation: "find() recorre desde el índice 0 y devuelve el valor del primer elemento que hace que callbackFn retorne truthy.",
  },
  {
    code: `const users = [{ id: 10 }, { id: 20 }, { id: 30 }];\nconst r = users.find((u) => u.id === 20);`,
    question: "¿Qué devuelve `r`?",
    hint: "No confundas find() con findIndex(). Uno devuelve el objeto/valor y el otro su posición.",
    options: [
      { text: "{ id: 20 }", correct: true, feedback: "✅ Devuelve el elemento completo que cumplió la condición." },
      { text: "1", correct: false, feedback: "❌ 1 es el índice (findIndex()). find() devuelve el elemento." },
      { text: "true", correct: false, feedback: "❌ true lo devuelve some(), no find()." },
      { text: "[{ id: 20 }]", correct: false, feedback: "❌ No lo envuelve en un arreglo; eso hace filter()." },
    ],
    explanation: "find() retorna el elemento tal cual está almacenado en el arreglo; para obtener su posición usá findIndex().",
  },
  {
    code: `const lista = [undefined, "hola", "mundo"];\nconst hallado = lista.find((x) => x === undefined);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `hallado` y cómo sabés si realmente existía en el arreglo?",
    hint: "find() devuelve el elemento encontrado. Si ese elemento ES undefined, el retorno también será undefined.",
    options: [
      { text: "undefined (y no basta comparar hallado === undefined para saber si falló)", correct: true, feedback: "✅ Devuelve el elemento undefined; para distinguir ausencia usá findIndex() !== -1 o some()." },
      { text: "null", correct: false, feedback: "❌ find() nunca convierte undefined en null." },
      { text: "0", correct: false, feedback: "❌ 0 sería el índice con findIndex(), no el valor." },
      { text: "Lanza un TypeError", correct: false, feedback: "❌ Es completamente válido tener undefined dentro de un arreglo." },
    ],
    explanation: "Cuando un arreglo puede contener `undefined` como valor válido, usá `findIndex(fn) !== -1` para distinguir si existía.",
  },
  {
    code: `const productos = [\n  { nombre: "Pan", precio: 10 },\n  { nombre: "Leche", precio: 20 },\n];\nconst item = productos.find((p) => p.nombre === "Pan");\nitem.precio = 99;\nconsole.log(productos[0].precio);`,
    question: "⚠️ Caso trampa: ¿qué imprime en consola?",
    hint: "find() no clona objetos: devuelve la referencia directa al objeto que vive dentro del arreglo.",
    options: [
      { text: "99", correct: true, feedback: "✅ item apunta al mismo objeto en memoria que productos[0], así que mutarlo cambia el original." },
      { text: "10", correct: false, feedback: "❌ find() no crea una copia profunda; retorna la misma referencia." },
      { text: "undefined", correct: false, feedback: "❌ El objeto sí fue encontrado en el índice 0." },
      { text: "TypeError: Assignment to constant variable", correct: false, feedback: "❌ const protege la referencia de `item`, no sus propiedades internas." },
    ],
    explanation: "Si necesitás modificar un objeto hallado con find() sin mutar el arreglo original, clonalo antes: `{ ...item, precio: 99 }`.",
  },
  {
    code: `let llamadas = 0;\nconst arr = [1, 2, 3, 4, 5];\narr.find((n) => {\n  llamadas++;\n  return n === 2;\n});\nconsole.log(llamadas);`,
    question: "¿Cuántas veces se ejecuta el callback?",
    hint: "Cuando el callback devuelve truthy, ¿find() sigue recorriendo el resto del arreglo?",
    options: [
      { text: "2", correct: true, feedback: "✅ Evalúa índice 0 (1 → false) e índice 1 (2 → true) y corta inmediatamente." },
      { text: "5", correct: false, feedback: "❌ No recorre los 5 elementos; hace cortocircuito en el segundo." },
      { text: "1", correct: false, feedback: "❌ Primero tiene que evaluar el índice 0 antes de llegar al 2." },
      { text: "3", correct: false, feedback: "❌ Apenas encuentra el 2 en el índice 1 se detiene." },
    ],
    explanation: "El cortocircuito hace que find() sea más eficiente que filter() cuando solo te interesa la primera coincidencia.",
  },
  {
    code: `const tareas = [\n  { id: 1, done: false },\n  { id: 2, done: false },\n];\nconst r = tareas.find((t) => t.done);`,
    question: "¿Qué devuelve `r` cuando ningún elemento cumple?",
    hint: "A diferencia de filter() (que devuelve []) o findIndex() (que devuelve -1), ¿qué devuelve find()?",
    options: [
      { text: "undefined", correct: true, feedback: "✅ Sin coincidencias, find() siempre devuelve undefined." },
      { text: "null", correct: false, feedback: "❌ Devuelve undefined, nunca null." },
      { text: "[]", correct: false, feedback: "❌ [] es lo que devuelve filter() cuando no encuentra nada." },
      { text: "-1", correct: false, feedback: "❌ -1 es lo que devuelve findIndex() / indexOf()." },
    ],
    explanation: "Si ningún elemento retorna truthy (o si el arreglo está vacío), find() retorna undefined.",
  },
  {
    code: `const arr = [0, "", false, "JS", 42];\nconst r = arr.find((x) => x);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `r`?",
    hint: "callbackFn evalúa la truthiness de su valor de retorno. 0, \"\" y false son falsy en JavaScript.",
    options: [
      { text: '"JS"', correct: true, feedback: '✅ 0, "" y false son falsy; "JS" es el primer valor truthy.' },
      { text: "0", correct: false, feedback: "❌ 0 es falsy, así que find() sigue avanzando." },
      { text: "42", correct: false, feedback: "❌ Antes de 42 está \"JS\", que ya es truthy." },
      { text: "true", correct: false, feedback: "❌ Devuelve el elemento del arreglo (\"JS\"), no el booleano del predicado." },
    ],
    explanation: "find() convierte el retorno de callbackFn a booleano (truthy/falsy), pero siempre devuelve el elemento original del arreglo.",
  },
  {
    code: `const items = ["a", "b", "c", "d"];\nconst r = items.find((el, idx) => idx === 2);`,
    question: "¿Qué devuelve `r`?",
    hint: "El segundo parámetro de callbackFn es el índice actual (`index`).",
    options: [
      { text: '"c"', correct: true, feedback: '✅ En idx === 2 el elemento es "c".' },
      { text: "2", correct: false, feedback: "❌ 2 es el índice; find() devuelve el elemento en esa posición." },
      { text: '"b"', correct: false, feedback: '❌ "b" está en el índice 1 (los índices empiezan en 0).' },
      { text: "undefined", correct: false, feedback: "❌ El índice 2 sí existe en un arreglo de 4 elementos." },
    ],
    explanation: "callbackFn recibe `(element, index, array)`, lo que permite filtrar también por posición.",
  },
  {
    code: `const filtro = { min: 18 };\nconst edades = [12, 16, 21, 25];\nconst mayor = edades.find(function (edad) {\n  return edad >= this.min;\n}, filtro);`,
    question: "¿Qué devuelve `mayor`?",
    hint: "El segundo argumento de find() (`thisArg`) define el valor de `this` dentro de una función tradicional.",
    options: [
      { text: "21", correct: true, feedback: "✅ `this` apunta a `filtro`, por lo que `this.min` es 18 y el primero >= 18 es 21." },
      { text: "TypeError: Cannot read properties of undefined", correct: false, feedback: "❌ Se pasó `filtro` como segundo argumento (`thisArg`) y se usó `function` normal." },
      { text: "25", correct: false, feedback: "❌ 21 aparece antes que 25." },
      { text: "undefined", correct: false, feedback: "❌ 21 y 25 son mayores o iguales a 18." },
    ],
    explanation: "Nota: `thisArg` funciona con funciones tradicionales (`function`), pero las arrow functions ignoran `thisArg` porque heredan el `this` léxico.",
  },
  {
    code: `const nums = [10, 20, 30, 20];\nconst a = nums.find((n) => n === 20);\nconst b = nums.findLast((n) => n === 20);`,
    question: "¿En qué se diferencian `a` y `b`?",
    hint: "find() busca de izquierda a derecha; findLast() busca de derecha a izquierda.",
    options: [
      { text: "Ambos valen 20, pero `a` salió del índice 1 y `b` del índice 3", correct: true, feedback: "✅ Si fueran objetos distintos con misma clave, findLast() devolvería el último." },
      { text: "`a` vale 1 y `b` vale 3", correct: false, feedback: "❌ Eso ocurriría con findIndex() y findLastIndex()." },
      { text: "`a` vale 20 y `b` vale undefined", correct: false, feedback: "❌ findLast() sí encuentra el 20 empezando desde el final." },
      { text: "findLast() muta el arreglo invirtiéndolo", correct: false, feedback: "❌ Ni find() ni findLast() mutan el arreglo." },
    ],
    explanation: "Cuando buscás objetos (por ejemplo el último mensaje leído o la última orden activa), `find()` y `findLast()` devuelven objetos distintos.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás find() al 100%: cortocircuito, referencias y casos trampa sin fallas." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy sólido. Repasá los detalles que se escaparon." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés clara la base. Revisá los casos trampa marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Repasá la diferencia entre find(), filter() y findIndex() y volvé a probar." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Probá el simulador paso a paso y reintentá el reto." };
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

function FindChallenge() {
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
  find: {
    emoji: "🔍",
    title: "find()",
    desc: "1er elemento que cumple",
    code: `const nums = [4, 15, 22];\nconst x = nums.find((n) => n > 10);\n// x = 15 (se detiene en la primera coincidencia)\n// nums sigue intacto`,
    role: "Núcleo de esta página: recorre de izquierda a derecha, corta en la primera coincidencia truthy y devuelve el elemento (o undefined).",
    direccion: "0 → length-1",
    corte: "SÍ (1er match)",
    retorno: "elemento | undefined",
    sinMatch: "undefined",
    muta: "NO",
  },
  filter: {
    emoji: "🧹",
    title: "filter()",
    desc: "TODOS los que cumplen",
    code: `const nums = [4, 15, 22];\nconst todos = nums.filter((n) => n > 10);\n// todos = [15, 22]\n// si no hay match → []`,
    role: "Recorre TODO el arreglo sin detenerse y devuelve un nuevo arreglo con todas las coincidencias (o [] vacío si no hay ninguna).",
    direccion: "0 → length-1",
    corte: "NO (recorre todo)",
    retorno: "Array (nuevo)",
    sinMatch: "[]",
    muta: "NO",
  },
  findIndex: {
    emoji: "📍",
    title: "findIndex() / findLastIndex()",
    desc: "devuelve el ÍNDICE",
    code: `const nums = [4, 15, 22];\nnums.findIndex((n) => n > 10);     // 1\nnums.findLastIndex((n) => n > 10); // 2\nnums.findIndex((n) => n > 99);     // -1`,
    role: "Gemelos de índice: usan la misma lógica de predicado y cortocircuito, pero retornan la posición (0..n-1) o -1 si no existe.",
    direccion: "izq→der / der→izq",
    corte: "SÍ (1er match)",
    retorno: "number (índice | -1)",
    sinMatch: "-1",
    muta: "NO",
  },
  findLast: {
    emoji: "🔎",
    title: "findLast()",
    desc: "busca desde el FINAL",
    code: `const nums = [4, 15, 22];\nconst ultimo = nums.findLast((n) => n > 10);\n// ultimo = 22 (recorre length-1 → 0)`,
    role: "Par desde el final: recorre de derecha a izquierda (length - 1 hacia 0) y devuelve el último elemento que cumple la condición.",
    direccion: "length-1 → 0",
    corte: "SÍ (desde final)",
    retorno: "elemento | undefined",
    sinMatch: "undefined",
    muta: "NO",
  },
  some: {
    emoji: "❓",
    title: "some()",
    desc: "comprobación booleana",
    code: `const nums = [4, 15, 22];\nconst existe = nums.some((n) => n > 10);\n// existe = true (no devuelve el 15)`,
    role: "Comprobación booleana: también hace cortocircuito en el primer match, pero devuelve true o false sin entregar el elemento.",
    direccion: "0 → length-1",
    corte: "SÍ (1er match)",
    retorno: "boolean",
    sinMatch: "false",
    muta: "NO",
  },
};

function FindConceptMap() {
  const [selected, setSelected] = useState("find");

  const base = [
    { id: "find", position: { x: 330, y: 185 } },
    { id: "filter", position: { x: 30, y: 20 } },
    { id: "findIndex", position: { x: 620, y: 20 } },
    { id: "findLast", position: { x: 30, y: 350 } },
    { id: "some", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "findConcept",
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
      id: "e-find-filter",
      source: "find",
      sourceHandle: "l",
      target: "filter",
      targetHandle: "b",
      label: "1er elemento vs. todos []",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-find-findIndex",
      source: "find",
      sourceHandle: "r",
      target: "findIndex",
      targetHandle: "b",
      label: "valor vs. índice (-1)",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-find-findLast",
      source: "find",
      sourceHandle: "l",
      target: "findLast",
      targetHandle: "t",
      label: "inicio→fin vs. fin→inicio",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-find-some",
      source: "find",
      sourceHandle: "r",
      target: "some",
      targetHandle: "t",
      label: "elemento vs. boolean",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="find-concept">
      <div className="find-concept-flow">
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

      <div className="find-detail">
        <div className="find-detail-header">
          <span className="find-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="find-detail-title">{info.title}</h3>
            <p className="find-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="find-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="find-meta-grid">
          {[
            ["Dirección", info.direccion],
            ["Cortocircuito", info.corte],
            ["Retorno", info.retorno],
            ["Sin match", info.sinMatch],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="find-meta-item">
              <span className="find-meta-label">{k}</span>
              <span className="find-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="find-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-find") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-find", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.find() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayFindPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">🔍</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">find()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.find()</code> es un método de búsqueda <strong>no mutador</strong> que devuelve el{" "}
          <strong>primer elemento</strong> de un arreglo que satisface la función de prueba proporcionada (
          <code>callbackFn</code>). Si ningún elemento cumple la condición, devuelve <code>undefined</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método iterativo introducido en ES6 (ECMAScript 2015) diseñado para localizar{" "}
          <strong>una única coincidencia</strong> mediante un predicado dinámico. A diferencia de{" "}
          <code>indexOf()</code> (que solo compara igualdad estricta de valores primitivos), <code>find()</code>{" "}
          permite evaluar condiciones arbitrarias, como propiedades dentro de objetos, y aplica{" "}
          <strong>cortocircuito</strong> apenas halla el primer resultado.
        </p>
        <CodeBlock
          code={`const usuarios = [\n  { id: 1, rol: "user" },\n  { id: 2, rol: "admin" },\n  { id: 3, rol: "admin" },\n];\n\nconst primerAdmin = usuarios.find((u) => u.rol === "admin");\n// primerAdmin → { id: 2, rol: "admin" } (se detiene en el índice 1)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Buscar un objeto específico dentro de una colección por su <code>id</code>, slug o clave única.</li>
          <li>Obtener el primer elemento que cumpla una regla de negocio sin recorrer innecesariamente el resto del arreglo.</li>
          <li>Evaluar condiciones complejas que <code>indexOf()</code> o <code>includes()</code> no pueden expresar.</li>
          <li>Recuperar un registro completo para leerlo o mostrarlo en pantalla sin alterar la lista original.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocar <code>arr.find(callbackFn, thisArg)</code>, JavaScript recorre el arreglo en orden ascendente
          desde <code>index = 0</code> hasta <code>length - 1</code>. En cada iteración ejecuta{" "}
          <code>callbackFn(element, index, array)</code>: si el retorno es <strong>truthy</strong>, detiene el bucle
          de inmediato y devuelve ese elemento; si recorre todo sin éxito, retorna <code>undefined</code>. Su complejidad
          temporal es <code>O(n)</code> en el peor caso y <code>O(1)</code> si coincide al inicio.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="find-param-list">
              <li>
                <code>callbackFn(element, index, array)</code> <strong>(obligatorio)</strong>: función predicado que se
                ejecuta por cada elemento en orden ascendente hasta encontrar un retorno <em>truthy</em>:
                <ul>
                  <li><code>element</code>: elemento actual del arreglo.</li>
                  <li><code>index</code>: índice actual del elemento.</li>
                  <li><code>array</code>: arreglo completo sobre el que se llamó <code>find()</code>.</li>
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
            <p><code>Element | undefined</code></p>
            <p className="param-note">
              El valor del <strong>primer elemento</strong> que satisfaga la condición (<em>truthy</em>), o{" "}
              <code>undefined</code> si ningún elemento la cumple (o si el arreglo está vacío).
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="find-subblock">
          <h3 className="find-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Elegí un preset o escribí tu propia condición (usando <code>n</code>, <code>item</code>, <code>u</code> o{" "}
            <code>el</code>). Al ejecutar <strong>de corrido</strong> o <strong>paso a paso</strong>, vas a ver
            cómo cada celda evalúa <em>falsy</em> o <em>truthy</em> y cómo <code>find()</code> aplica{" "}
            <strong>cortocircuito inmediato</strong> bloqueando las celdas posteriores.
          </p>
          <FindSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda */}
        <div className="find-subblock">
          <h3 className="find-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda</h3>
          <p className="muted">
            Compará un caso con coincidencia (cortocircuito) frente a uno sin coincidencias (retorno{" "}
            <code>undefined</code>). Presioná <strong>▶ Ejecutar</strong> para seguir cada paso y observar la{" "}
            <strong>doble salida</strong>.
          </p>
          <FindExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Buscar el primer número mayor a un umbral</h4>
            <CodeBlock code={`const numeros = [4, 9, 15, 22, 30];\nconst mayorA10 = numeros.find((n) => n > 10);\n// → 15`} />
          </div>
          <div className="example-item">
            <h4>2. Buscar un objeto por ID</h4>
            <CodeBlock
              code={`const usuarios = [\n  { id: 1, nombre: "Ana" },\n  { id: 2, nombre: "Luis" },\n  { id: 3, nombre: "Mia" },\n];\nconst usuario = usuarios.find((u) => u.id === 3);\n// → { id: 3, nombre: "Mia" }`}
            />
          </div>
          <div className="example-item">
            <h4>3. Cuando ningún elemento cumple la condición</h4>
            <CodeBlock code={`const precios = [10, 20, 30];\nconst caro = precios.find((p) => p > 500);\n// → undefined`} />
          </div>
          <div className="example-item">
            <h4>4. Uso de los parámetros index y array</h4>
            <CodeBlock
              code={`const temperaturas = [20, 21, 29, 30];\n// Primer salto brusco respecto al elemento anterior\nconst pico = temperaturas.find((temp, i, arr) => i > 0 && temp - arr[i - 1] >= 5);\n// → 29`}
            />
          </div>
          <div className="example-item">
            <h4>5. Uso del parámetro opcional thisArg</h4>
            <CodeBlock
              code={`const config = { minimo: 100 };\nconst ventas = [45, 80, 120, 200];\nconst primeraValida = ventas.find(function (v) {\n  return v >= this.minimo;\n}, config);\n// → 120`}
            />
          </div>
          <div className="example-item">
            <h4>6. Desestructuración directa del elemento hallado</h4>
            <CodeBlock
              code={`const items = [\n  { codigo: "A1", stock: 0 },\n  { codigo: "B2", stock: 7 },\n];\nconst { stock = 0 } = items.find((i) => i.codigo === "B2") ?? {};\n// stock → 7`}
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
              <strong>Esperar todos los elementos que cumplen la condición</strong>
              <code>find()</code> devuelve solo el <strong>primero</strong> y corta el bucle. Si necesitás todas las
              coincidencias en un arreglo nuevo, usá <code>filter()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el retorno de find() con el índice del elemento</strong>
              <code>find()</code> devuelve el <strong>valor del elemento</strong> (o <code>undefined</code>). Para
              obtener su posición numérica (o <code>-1</code>), usá <code>findIndex()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que undefined siempre significa “no encontrado”</strong>
              Si el arreglo contiene explícitamente <code>undefined</code> como primer elemento que cumple la condición,{" "}
              <code>find()</code> devolverá ese <code>undefined</code>. Para comprobar existencia sin ambigüedad usá{" "}
              <code>findIndex(fn) !== -1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Mutar accidentalmente un objeto devuelto por find()</strong>
              <code>find()</code> devuelve la <strong>referencia al objeto original</strong> dentro del arreglo, no
              una copia. Modificar sus propiedades altera el arreglo original.
            </div>
          </div>
        </div>

        <FindChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Detalle de entidad por ID o slug:</strong> obtener el producto, usuario o
            post seleccionado desde una lista en memoria o estado de React.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Búsqueda en catálogos o diccionarios de configuración:</strong> resolver el
            primer plan, rol o regla activa que coincida con el perfil del usuario.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Validación con diagnóstico inmediato:</strong> localizar el primer campo o
            ítem inválido en un formulario para mostrar su mensaje de error específico.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Cola de prioridad simple:</strong> encontrar la primera tarea pendiente
            con urgencia alta sin reordenar ni mutar la lista original.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>find()</code> forma parte de la familia de búsqueda en arreglos junto a <code>filter()</code>,{" "}
          <code>findIndex()</code> / <code>findLastIndex()</code>, <code>findLast()</code> y <code>some()</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar dirección, cortocircuito y retorno.
        </p>

        <FindConceptMap />

        <div className="map-notes">
          <p>
            <strong>Contraste con filter():</strong> <code>filter()</code> recorre todo el arreglo y devuelve un nuevo
            arreglo con todas las coincidencias (<code>[]</code> si no hay); <code>find()</code> se detiene en la
            primera coincidencia y devuelve el elemento (o <code>undefined</code>).
          </p>
          <p>
            <strong>Par de índice (findIndex() / findLastIndex()):</strong> devuelven el índice (<code>0..n-1</code> o{" "}
            <code>-1</code> si no existe) en lugar del valor del elemento.
          </p>
          <p>
            <strong>Par desde el final (findLast()):</strong> busca de derecha a izquierda (<code>length - 1</code>{" "}
            hacia <code>0</code>) y devuelve el último elemento que cumple la condición.
          </p>
          <p>
            <strong>Comprobación booleana (some()):</strong> devuelve <code>true</code> / <code>false</code> si existe
            al menos un elemento que cumple, sin devolver el elemento en sí.
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>find()</code> es como <strong>buscar un libro específico recorriendo un estante de izquierda a derecha</strong>:
            revisás libro por libro y, apenas ves el título que buscás, lo tomás en la mano y dejás de revisar el
            resto del estante. Si llegás al final sin verlo, volvés con las manos vacías (<code>undefined</code>).
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/find"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.find()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 2015 (ES6) — Array.prototype.find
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
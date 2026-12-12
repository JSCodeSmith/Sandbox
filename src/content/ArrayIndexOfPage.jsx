import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayIndexOfPage.css";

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
function IndexOfFlowNode({ data }) {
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

function IndexOfConceptNode({ data }) {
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

const nodeTypes = { iofFlow: IndexOfFlowNode, iofConcept: IndexOfConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "tipo",
    label: '10 vs "10"',
    make: () => [5, "10", 10, 20, 10],
    search: "10",
    from: "0",
  },
  {
    id: "nan",
    label: "NaN → -1",
    make: () => [1, NaN, 3],
    search: "NaN",
    from: "0",
  },
  {
    id: "cero",
    label: "0 y -0",
    make: () => [5, -0, 7],
    search: "0",
    from: "0",
  },
  {
    id: "neg",
    label: "fromIndex = -2",
    make: () => [10, 20, 30, 20, 40],
    search: "20",
    from: "-2",
  },
  {
    id: "objlit",
    label: "objeto literal → -1",
    make: () => [{ id: 1 }, { id: 2 }],
    search: "{ id: 2 }",
    from: "0",
  },
  {
    id: "objref",
    label: "misma referencia",
    make: () => [{ id: 1 }, { id: 2 }],
    search: "arr[1]",
    from: "0",
  },
  {
    id: "exceso",
    label: "fromIndex ≥ length",
    make: () => [1, 2, 3],
    search: "1",
    from: "5",
  },
  {
    id: "miss",
    label: "no existe → -1",
    make: () => [10, 45, 120, 300],
    search: "999",
    from: "0",
  },
];

function fmt(v) {
  if (typeof v === "string") return `"${v}"`;
  if (Object.is(v, -0)) return "-0";
  if (v !== null && typeof v === "object") return JSON.stringify(v).replace(/"([a-zA-Z_]+)":/g, "$1: ").replace(/,/g, ", ");
  return String(v);
}

function typeOf(v) {
  return v === null ? "null" : typeof v;
}

function parseValue(text, arr) {
  const src = text.trim() === "" ? "undefined" : text;
  // eslint-disable-next-line no-new-func
  return new Function("arr", `return (${src});`)(arr);
}

function normalizeFrom(text, len, arr) {
  try {
    const v = parseValue(text, arr);
    let n = Number(v);
    n = Number.isNaN(n) ? 0 : Math.trunc(n);
    const start = n >= len ? len : n < 0 ? Math.max(len + n, 0) : n;
    return { ok: true, raw: n, start };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function IndexOfSimulator() {
  const [presetId, setPresetId] = useState("tipo");
  const [searchText, setSearchText] = useState("10");
  const [fromText, setFromText] = useState("0");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [lastCmp, setLastCmp] = useState(null); // { left, right, matched }
  const [status, setStatus] = useState("idle"); // idle | running | stepping | found | not_found
  const [resultIndex, setResultIndex] = useState(null);
  const timerRef = useRef(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const items = useMemo(() => preset.make(), [presetId]); // eslint-disable-line react-hooks/exhaustive-deps
  const len = items.length;
  const fromInfo = normalizeFrom(fromText, len, items);
  const start = fromInfo.ok ? fromInfo.start : 0;
  const allExcluded = fromInfo.ok && start >= len;

  const stopTimer = () => {
    if (timerRef.current) {
      clearTimeout(timerRef.current);
      timerRef.current = null;
    }
  };

  useEffect(() => () => stopTimer(), []);

  const clearRun = () => {
    stopTimer();
    setCursor(-1);
    setHistory([]);
    setLastCmp(null);
    setStatus("idle");
    setResultIndex(null);
    setExprError("");
  };

  const changeSearch = (v) => {
    clearRun();
    setSearchText(v);
  };

  const changeFrom = (v) => {
    clearRun();
    setFromText(v);
  };

  const selectPreset = (p) => {
    clearRun();
    setPresetId(p.id);
    setSearchText(p.search);
    setFromText(p.from);
  };

  const evaluateAt = (idx) => {
    if (idx >= len) {
      setStatus("not_found");
      setResultIndex(-1);
      return "done";
    }

    let needle;
    try {
      needle = parseValue(searchText, items);
      setExprError("");
    } catch (err) {
      setExprError(`Error en searchElement: ${err.message}`);
      setStatus("idle");
      return "error";
    }

    const matched = items[idx] === needle;
    setCursor(idx);
    setHistory((prev) => [...prev, { index: idx, matched }]);
    setLastCmp({ idx, left: fmt(items[idx]), right: fmt(needle), matched });

    if (matched) {
      setStatus("found");
      setResultIndex(idx);
      return "done";
    }
    if (idx === len - 1) {
      setStatus("not_found");
      setResultIndex(-1);
      return "done";
    }
    return "continue";
  };

  const guardFrom = () => {
    if (!fromInfo.ok) {
      setExprError(`Error en fromIndex: ${fromInfo.error}`);
      return false;
    }
    if (allExcluded) {
      setExprError("");
      setStatus("not_found");
      setResultIndex(-1);
      return false;
    }
    return true;
  };

  const stepOnce = () => {
    if (status === "found" || status === "not_found") return;
    stopTimer();
    if (history.length === 0 && !guardFrom()) return;
    const res = evaluateAt(start + history.length);
    if (res === "continue") setStatus("stepping");
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = start + history.length;
    if (status === "found" || status === "not_found") {
      setCursor(-1);
      setHistory([]);
      setLastCmp(null);
      setResultIndex(null);
      startIdx = start;
    }
    if (startIdx === start && !guardFrom()) return;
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
        <div className="iof-presets">
          <span className="iof-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`iof-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* searchElement + fromIndex */}
        <div className="iof-expr-bar">
          <span className="iof-expr-prefix">arr.indexOf(</span>
          <input
            className="sim-input iof-search-input"
            value={searchText}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder='searchElement: 10, "10", NaN, arr[1]'
            aria-label="searchElement"
          />
          <span className="iof-expr-prefix">,</span>
          <input
            className="sim-input iof-from-input"
            value={fromText}
            onChange={(e) => changeFrom(e.target.value)}
            placeholder="fromIndex"
            aria-label="fromIndex"
          />
          <span className="iof-expr-prefix">)</span>
        </div>
        <div className="iof-expr-hint">
          Podés escribir cualquier valor JS: <code>10</code>, <code>"10"</code>, <code>NaN</code>, <code>-0</code>,{" "}
          <code>{"{ id: 2 }"}</code> o <code>arr[1]</code> (misma referencia que la celda <code>[1]</code>).
        </div>
        {exprError && <div className="iof-expr-error">⚠️ {exprError}</div>}
        {!fromInfo.ok && !exprError && <div className="iof-expr-error">⚠️ Error en fromIndex: {fromInfo.error}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {len}) · tipo visible bajo cada valor
          </div>
          <div className="sim-array iof-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isExcluded = fromInfo.ok && i < start;
              const isStart = fromInfo.ok && status === "idle" && !allExcluded && i === start;
              const isSkipped = status === "found" && i > resultIndex;

              let cellCls = "sim-cell iof-cell";
              if (isCurrent && !finished) cellCls += " iof-evaluating";
              if (isMatch) cellCls += " iof-match";
              if (isFalsy) cellCls += " iof-falsy";
              if (isExcluded) cellCls += " iof-excluded";
              if (isSkipped) cellCls += " iof-skipped";
              if (isStart) cellCls += " iof-start";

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
                  {isStart && <span className="iof-cell-badge start">▶ fromIndex</span>}
                  {isMatch && <span className="iof-cell-badge match">=== true · CORTE</span>}
                  {isFalsy && <span className="iof-cell-badge falsy">=== false</span>}
                  {isExcluded && !isFalsy && !isMatch && <span className="iof-cell-badge excluded">excluida</span>}
                  {isSkipped && <span className="iof-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index iof-idx-pill ${isMatch ? "win" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value iof-cell-val">{fmt(el)}</span>
                  <span className="iof-cell-type">{typeOf(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="iof-trace-line">
            {fromInfo.ok && status === "idle" && allExcluded && (
              <>
                <code>fromIndex</code> ({fromInfo.raw}) ≥ <code>length</code> ({len}) → devuelve{" "}
                <strong className="iof-txt-miss">-1</strong> sin comparar nada.
              </>
            )}
            {fromInfo.ok && status === "idle" && !allExcluded && (
              <>
                {fromInfo.raw < 0 ? (
                  <>
                    <code>fromIndex = {fromInfo.raw}</code> → <code>{len} + ({fromInfo.raw}) = {len + fromInfo.raw}</code>
                    {len + fromInfo.raw < 0 && <> (menor que 0 → se usa <code>0</code>)</>}.{" "}
                  </>
                ) : null}
                Comparará con <code>===</code> desde <code>[{start}]</code> hacia la derecha.
              </>
            )}
            {status !== "idle" && lastCmp && !finished && (
              <>
                <code>{lastCmp.left} === {lastCmp.right}</code> →{" "}
                <strong className="iof-txt-falsy">false</strong> → avanza a <code>[{cursor + 1}]</code>.
              </>
            )}
            {status === "found" && lastCmp && (
              <>
                <code>{lastCmp.left} === {lastCmp.right}</code> →{" "}
                <strong className="iof-txt-truthy">true</strong>. Cortocircuito: devuelve <code>{resultIndex}</code> y
                deja sin evaluar los índices siguientes.
              </>
            )}
            {status === "not_found" && history.length > 0 && (
              <>
                Se compararon <code>{history.length}</code> celdas sin ningún <code>===</code> verdadero → devuelve{" "}
                <strong className="iof-txt-miss">-1</strong>.
              </>
            )}
            {status === "not_found" && history.length === 0 && allExcluded && (
              <>
                Ninguna celda fue comparada: <code>fromIndex ≥ length</code> → devuelve{" "}
                <strong className="iof-txt-miss">-1</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`iof-return ${
            status === "found" ? "has" : status === "not_found" ? "is-miss" : ""
          }`}
        >
          <div className="iof-return-label">📤 Índice de retorno de indexOf()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${resultIndex}`}
              className="iof-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultIndex !== null ? resultIndex : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="iof-return-type">
            {status === "found" && `Entero >= 0 (primera coincidencia desde fromIndex) · typeof → "number"`}
            {status === "not_found" &&
              'Sin coincidencia → retorna -1 (nunca false ni undefined) · typeof → "number"'}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Comparando con === de izquierda a derecha…"}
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
          <button className="sim-btn-ghost" onClick={clearRun}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO EN VIVO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>

        <div className="state-card">
          <span className="state-label">fromIndex efectivo</span>
          <span className="state-value" style={{ fontSize: 15 }}>
            {fromInfo.ok ? (allExcluded ? `${fromInfo.raw} → sin búsqueda` : `${fromInfo.raw} → ${start}`) : "inválido"}
          </span>
          <span className="state-desc">
            Negativo: <code>length + fromIndex</code> (mínimo <code>0</code>). Si es <code>≥ length</code>: <code>-1</code>.
          </span>
        </div>

        <div className="state-card">
          <span className="state-label">comparaciones ===</span>
          <motion.span
            key={history.length}
            className="state-value"
            initial={{ scale: 1.35, color: "#4a9eff" }}
            animate={{ scale: 1, color: "#ffffff" }}
            transition={{ duration: 0.35 }}
          >
            {history.length} / {Math.max(len - start, 0)}
          </motion.span>
          <span className="state-desc">
            Orden ascendente <code>fromIndex → length - 1</code> con corte inmediato al primer <code>true</code>.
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
            {resultIndex !== null ? resultIndex : cursor >= 0 ? `comparando [${cursor}]` : "—"}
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
          <span className={`state-value state-badge iof-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 COMPARANDO"}
            {status === "found" && `🟢 ÍNDICE ${resultIndex}`}
            {status === "not_found" && "🔴 RETORNO -1"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo desde el índice fromIndex."}
            {(status === "running" || status === "stepping") && "Evaluando array[i] === searchElement…"}
            {status === "found" && "Primera coincidencia estricta localizada; búsqueda cortada."}
            {status === "not_found" && "Ninguna celda fue estrictamente igual; devolvió -1."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + BÚSQUEDA
   ══════════════════════════════════════════════ */
const SEQ_ARRAY = [10, 20, 30, 20];

const SEQ_CODE = [
  { tag: "paso 1 · normalizar", line: "let i = toInteger(fromIndex); if (i >= len) return -1; if (i < 0) i = Math.max(len + i, 0);" },
  { tag: "paso 2 · comparar", line: "const hit = i in arr && arr[i] === searchElement; // omite huecos" },
  { tag: "paso 3 · decidir", line: "if (hit) return i; // corta y devuelve la posición" },
  { tag: "paso 4 · agotar", line: "i++; // si i === arr.length → return -1" },
];

function IndexOfExecutionFlow() {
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
      type: "iofFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · NORMALIZAR",
        title: isHit ? "fromIndex -2 → 4 + (-2) = 2" : "fromIndex omitido → 0",
        desc: "resuelve negativos y revisa si excede length",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "iofFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · COMPARAR",
        title: "arr[i] === searchElement",
        desc: isHit ? "[2] 30 ✗ → [3] 20 ✓" : "ninguna celda da true",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "iofFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUE (CORTE)",
        title: "Cortar búsqueda en [3]",
        desc: "no sigue comparando",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "iofFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSE (AVANZAR)",
        title: "i + 1 hasta length - 1",
        desc: "sin coincidencias",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "iofFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "i === length",
        desc: "prepara retorno entero -1",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "iofFlow",
      position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isHit ? "intacto · corte en [3]" : "intacto · 4 comparaciones",
        desc: "arreglo sin cambios",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "iofFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return 3" : "return -1",
        desc: isHit ? "índice hallado (0..n-1)" : "código de no encontrado",
        color: isHit ? "#4ade80" : "#f87171",
        state: stateOf("outRet"),
      },
    },
  ];

  const edgeDefs = [
    ["s1", "s2", ""],
    ["s2", "s3_yes", "true"],
    ["s2", "s3_no", "false"],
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
        <div className="iof-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [10, 20, 30, 20].indexOf(20, -2)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [10, 20, 30, 20].indexOf(99)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de indexOf()</div>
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
          <div className="iof-search-strip">
            <div className="iof-search-strip-title">🔎 Mapa de índices comparados en [10, 20, 30, 20]</div>
            <div className="iof-search-cells">
              {SEQ_ARRAY.map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx < 2) { tag = "excluida"; cls = "excluded"; }
                    else if (idx === 2) { tag = "=== false"; cls = "falsy"; }
                    else { tag = "retorna 3"; cls = "match"; }
                  } else {
                    tag = "=== false";
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`iof-mini-cell ${cls}`}>
                    <span className="iof-mini-idx">[{idx}]</span>
                    <span className="iof-mini-val">{val}</span>
                    <span className="iof-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: arreglo intacto + retorno = 3"}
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
    code: `const letras = ["a", "b", "c"];\nif (letras.indexOf("a")) {\n  console.log("Existe");\n} else {\n  console.log("No existe");\n}`,
    question: "⚠️ Caso trampa: ¿qué imprime este código?",
    hint: '"a" está en el índice 0. En JavaScript, el número 0 es falsy dentro de un `if`.',
    options: [
      { text: '"No existe"', correct: true, feedback: "✅ indexOf devuelve 0, y 0 es falsy en un if(). Debiste escribir `indexOf(x) !== -1`." },
      { text: '"Existe"', correct: false, feedback: "❌ El elemento existe, pero su índice es 0 y `if (0)` evalúa a false." },
      { text: "undefined", correct: false, feedback: "❌ El if/else siempre ejecuta una de las dos ramas." },
      { text: "ReferenceError", correct: false, feedback: "❌ La sintaxis es válida; el error es lógico." },
    ],
    explanation: "El índice `0` es válido pero falsy, y `-1` es truthy. Usá siempre `indexOf(x) !== -1` (o `includes()`) para comprobar existencia.",
  },
  {
    code: `const datos = [1, NaN, 3];\nconst a = datos.indexOf(NaN);\nconst b = datos.includes(NaN);`,
    question: "⚠️ Caso trampa: ¿cuánto valen `a` y `b`?",
    hint: "indexOf() usa igualdad estricta (`===`) y `NaN === NaN` es false. includes() usa otro algoritmo (SameValueZero).",
    options: [
      { text: "a = -1   ·   b = true", correct: true, feedback: "✅ indexOf nunca halla NaN; includes() sí lo reconoce." },
      { text: "a = 1   ·   b = true", correct: false, feedback: "❌ `NaN === NaN` es false, así que indexOf no lo encuentra en el índice 1." },
      { text: "a = 1   ·   b = 1", correct: false, feedback: "❌ includes() devuelve un booleano, no un índice." },
      { text: "a = -1   ·   b = false", correct: false, feedback: "❌ includes() sí detecta NaN." },
    ],
    explanation: "Para buscar `NaN` usá `includes(NaN)` o `findIndex(Number.isNaN)`; `indexOf(NaN)` siempre retorna `-1`.",
  },
  {
    code: `const users = [{ id: 1 }, { id: 2 }];\nconst pos = users.indexOf({ id: 2 });`,
    question: "⚠️ Caso trampa: ¿qué vale `pos`?",
    hint: "indexOf() compara referencias para objetos. El literal `{ id: 2 }` crea un objeto nuevo en memoria.",
    options: [
      { text: "-1", correct: true, feedback: "✅ Son dos objetos distintos en memoria, así que `===` da false." },
      { text: "1", correct: false, feedback: "❌ Tienen las mismas propiedades, pero indexOf no compara contenido." },
      { text: "true", correct: false, feedback: "❌ indexOf nunca devuelve booleanos." },
      { text: "undefined", correct: false, feedback: "❌ Cuando no encuentra nada, devuelve -1." },
    ],
    explanation: "Para buscar por propiedades usá `findIndex((u) => u.id === 2)`. `indexOf` solo funciona con primitivos o con la misma referencia.",
  },
  {
    code: `const nums = [1, "2", 3];\nconst pos = nums.indexOf(2);`,
    question: "¿Qué valor recibe `pos`?",
    hint: 'La igualdad estricta exige mismo tipo y valor: `2 === "2"` es false.',
    options: [
      { text: "-1", correct: true, feedback: '✅ El número `2` no es estrictamente igual al string `"2"`.' },
      { text: "1", correct: false, feedback: "❌ Eso ocurriría con igualdad laxa (`==`), que indexOf no usa." },
      { text: "2", correct: false, feedback: "❌ 2 es el valor buscado, no una posición." },
      { text: "TypeError", correct: false, feedback: "❌ Comparar tipos distintos no lanza error; simplemente da false." },
    ],
    explanation: 'indexOf() no convierte tipos: `indexOf(2)` no encuentra `"2"`. Normalizá los datos antes de buscar.',
  },
  {
    code: `const arr = [10, 20, 30, 20, 40];\nconst pos = arr.indexOf(20, -2);`,
    question: "¿Qué devuelve `pos`?",
    hint: "Con fromIndex negativo, la búsqueda empieza en `length + fromIndex` = 5 + (-2).",
    options: [
      { text: "3", correct: true, feedback: "✅ Empieza en el índice 3 y allí encuentra el segundo 20." },
      { text: "1", correct: false, feedback: "❌ Ese es el primer 20, pero el índice 1 queda excluido por fromIndex." },
      { text: "-1", correct: false, feedback: "❌ Sí hay un 20 desde el índice 3 en adelante." },
      { text: "4", correct: false, feedback: "❌ En el índice 4 está el 40, no el 20." },
    ],
    explanation: "Un `fromIndex` negativo se traduce a `length + fromIndex`. La búsqueda sigue yendo hacia adelante, no hacia atrás.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst pos = arr.indexOf(1, 3);`,
    question: "¿Qué devuelve `pos` si el 1 está en el índice 0?",
    hint: "Si fromIndex >= length, la búsqueda ni siquiera comienza.",
    options: [
      { text: "-1", correct: true, feedback: "✅ fromIndex (3) es igual a length (3): devuelve -1 sin comparar nada." },
      { text: "0", correct: false, feedback: "❌ El índice 0 queda excluido porque la búsqueda empieza en fromIndex." },
      { text: "undefined", correct: false, feedback: "❌ indexOf siempre devuelve un número." },
      { text: "RangeError", correct: false, feedback: "❌ Un fromIndex fuera de rango no lanza error." },
    ],
    explanation: "`fromIndex >= length` devuelve `-1` de inmediato. Un `fromIndex` muy negativo, en cambio, se limita a `0`.",
  },
  {
    code: `const arr = [5, -0, 7];\nconst pos = arr.indexOf(0);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `pos`?",
    hint: "Con `===`, `0` y `-0` se consideran iguales (a diferencia de Object.is).",
    options: [
      { text: "1", correct: true, feedback: "✅ `-0 === 0` es true, así que encuentra el -0 en el índice 1." },
      { text: "-1", correct: false, feedback: "❌ indexOf no distingue entre 0 y -0." },
      { text: "0", correct: false, feedback: "❌ En el índice 0 está el 5, no el 0." },
      { text: "-0", correct: false, feedback: "❌ Lo que se devuelve es la posición (1), no el valor encontrado." },
    ],
    explanation: "indexOf usa `===`: trata `0` y `-0` como iguales. Si necesitás distinguirlos, usá `findIndex((x) => Object.is(x, 0))`.",
  },
  {
    code: `const disperso = [1, , 3];\nconst pos = disperso.indexOf(undefined);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `pos`?",
    hint: "A diferencia de findIndex(), indexOf() omite los huecos de arreglos dispersos.",
    options: [
      { text: "-1", correct: true, feedback: "✅ indexOf salta el hueco: no lo trata como `undefined`." },
      { text: "1", correct: false, feedback: "❌ Eso lo devolvería `findIndex((x) => x === undefined)`, que sí visita huecos." },
      { text: "undefined", correct: false, feedback: "❌ indexOf siempre devuelve un número." },
      { text: "0", correct: false, feedback: "❌ En el índice 0 está el 1." },
    ],
    explanation: "indexOf() omite los huecos de arreglos dispersos. Un `undefined` real almacenado sí se encontraría, pero un hueco no.",
  },
  {
    code: `const arr = ["x", "y"];\n\n// ¿Qué expresión comprueba bien si "x" existe?`,
    question: "¿Cuál de estas condiciones es la correcta?",
    hint: "El índice 0 es válido y -1 significa “no encontrado”.",
    options: [
      { text: 'arr.indexOf("x") !== -1', correct: true, feedback: "✅ Es la comprobación correcta: cubre el índice 0 y descarta solo el -1." },
      { text: 'arr.indexOf("x") > 0', correct: false, feedback: "❌ Falla cuando el elemento está en el índice 0." },
      { text: 'arr.indexOf("x")', correct: false, feedback: "❌ 0 es falsy y -1 es truthy: invierte el resultado en ambos extremos." },
      { text: 'arr.indexOf("x") === true', correct: false, feedback: "❌ indexOf devuelve un número, nunca true." },
    ],
    explanation: "Si solo necesitás saber si existe, `includes()` devuelve un booleano directo. Si necesitás la posición, usá `indexOf(x) !== -1`.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst pos = arr.indexOf(1, -10);`,
    question: "¿Qué devuelve `pos` con un fromIndex muy negativo?",
    hint: "Si `length + fromIndex` es menor que 0, la búsqueda empieza en 0.",
    options: [
      { text: "0", correct: true, feedback: "✅ 3 + (-10) = -7 < 0, así que busca desde el índice 0 y halla el 1 allí." },
      { text: "-1", correct: false, feedback: "❌ Un fromIndex negativo muy grande no descarta la búsqueda: se limita a 0." },
      { text: "1", correct: false, feedback: "❌ El 1 está en el índice 0, no en el 1." },
      { text: "RangeError", correct: false, feedback: "❌ Nunca lanza error por un fromIndex fuera de rango." },
    ],
    explanation: "Un `fromIndex` menor que `-length` equivale a empezar desde `0`; uno `>= length` devuelve `-1` directamente.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás indexOf() al 100%: igualdad estricta, NaN, referencias y fromIndex." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá los detalles de NaN, referencias y fromIndex." };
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

function IndexOfChallenge() {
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
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "índice de la 1ª coincidencia con === (o -1)",
    code: `const letras = ["a", "b", "c", "b"];\nletras.indexOf("b");    // 1\nletras.indexOf("b", 2); // 3\nletras.indexOf("z");    // -1`,
    role: "Núcleo de esta página: compara cada celda con searchElement usando igualdad estricta (===), desde fromIndex hacia la derecha, y devuelve la posición entera (>= 0) o -1.",
    criterio: "valor exacto (===)",
    direccion: "fromIndex → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  includes: {
    emoji: "✅",
    title: "includes()",
    desc: "comprobación booleana (true / false)",
    code: `const datos = [1, NaN, 3];\ndatos.includes(NaN); // true\ndatos.indexOf(NaN);  // -1`,
    role: "Comprobación booleana: devuelve true/false en vez de índice/-1, y sí reconoce NaN (a diferencia de indexOf, por no usar ===).",
    criterio: "valor (SameValueZero)",
    direccion: "fromIndex → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  findIndex: {
    emoji: "🔎",
    title: "findIndex()",
    desc: "búsqueda por condición (predicado fn)",
    code: `const users = [{ id: 1 }, { id: 2 }];\nusers.findIndex((u) => u.id === 2); // 1\nusers.indexOf({ id: 2 });           // -1`,
    role: "Búsqueda por condición: acepta una función predicado para buscar por propiedad o regla compleja; indexOf() busca un valor exacto con ===.",
    criterio: "predicado fn",
    direccion: "0 → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  lastIndexOf: {
    emoji: "↩️",
    title: "lastIndexOf()",
    desc: "búsqueda desde el final (← derecha a izquierda)",
    code: `const letras = ["a", "b", "a"];\nletras.indexOf("a");     // 0\nletras.lastIndexOf("a"); // 2`,
    role: "Búsqueda desde el final: recorre de derecha a izquierda (fromIndex por defecto length - 1 hacia 0) y devuelve el índice de la última coincidencia o -1.",
    criterio: "valor exacto (===)",
    direccion: "length-1 → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  strict: {
    emoji: "🟰",
    title: "=== (igualdad estricta)",
    desc: "mismo tipo, mismo valor, misma referencia",
    code: `2 === "2";            // false (tipos distintos)\nNaN === NaN;          // false\n0 === -0;             // true\n({ a: 1 }) === ({ a: 1 }); // false (referencias)`,
    role: "Regla de comparación: exige mismo tipo y valor (y misma referencia de objeto). Explica por qué indexOf falla con NaN y con objetos literales nuevos.",
    criterio: "tipo + valor / referencia",
    direccion: "—",
    retorno: "boolean",
    muta: "NO",
  },
};

function IndexOfConceptMap() {
  const [selected, setSelected] = useState("indexOf");

  const base = [
    { id: "indexOf", position: { x: 330, y: 185 } },
    { id: "includes", position: { x: 30, y: 20 } },
    { id: "findIndex", position: { x: 620, y: 20 } },
    { id: "lastIndexOf", position: { x: 30, y: 350 } },
    { id: "strict", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "iofConcept",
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
      id: "e-iof-includes",
      source: "indexOf",
      sourceHandle: "l",
      target: "includes",
      targetHandle: "b",
      label: "índice / -1 vs. true / false",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-iof-findIndex",
      source: "indexOf",
      sourceHandle: "r",
      target: "findIndex",
      targetHandle: "b",
      label: "valor exacto vs. predicado fn",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-iof-lastIndexOf",
      source: "indexOf",
      sourceHandle: "l",
      target: "lastIndexOf",
      targetHandle: "t",
      label: "0 → n-1 vs. n-1 → 0",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-iof-strict",
      source: "indexOf",
      sourceHandle: "r",
      target: "strict",
      targetHandle: "t",
      label: "compara con ===",
      style: { stroke: "#4a9eff", strokeWidth: 1.6, strokeDasharray: "6 4" },
      ...lbl("#4a9eff"),
    },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="iof-concept">
      <div className="iof-concept-flow">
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

      <div className="iof-detail">
        <div className="iof-detail-header">
          <span className="iof-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="iof-detail-title">{info.title}</h3>
            <p className="iof-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="iof-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="iof-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="iof-meta-item">
              <span className="iof-meta-label">{k}</span>
              <span className="iof-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="iof-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-indexof") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-indexof", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.indexOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayIndexOfPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">📍</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">indexOf()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.indexOf()</code> es un método de búsqueda <strong>no mutador</strong> que devuelve el{" "}
          <strong>primer índice</strong> en el que se encuentra un valor dado dentro de un arreglo, comparando con
          igualdad estricta (<code>===</code>). Si el valor no está presente, devuelve <code>-1</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Disponible desde ES5 (ECMAScript 5), es el método clásico para localizar un <strong>valor exacto</strong>{" "}
          en una lista. En lugar de recibir una función, recibe el valor a buscar (<code>searchElement</code>) y un
          punto de partida opcional (<code>fromIndex</code>). Recorre el arreglo de izquierda a derecha y se
          detiene en la primera coincidencia. Como usa <code>===</code>, funciona muy bien con primitivos
          (<code>number</code>, <code>string</code>, <code>boolean</code>), pero no encuentra <code>NaN</code> y solo
          halla objetos si es la <strong>misma referencia</strong> en memoria.
        </p>
        <CodeBlock
          code={`const frutas = ["manzana", "pera", "uva", "pera"];\n\nfrutas.indexOf("pera");    // 1 (primera coincidencia)\nfrutas.indexOf("pera", 2); // 3 (empieza a buscar en el índice 2)\nfrutas.indexOf("kiwi");    // -1 (no existe)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar si un valor primitivo existe en un arreglo y, a la vez, conocer su posición.</li>
          <li>Localizar la posición exacta de un valor para eliminarlo o reemplazarlo con <code>splice()</code>, <code>toSpliced()</code> o <code>with()</code>.</li>
          <li>Encontrar ocurrencias sucesivas de un mismo valor avanzando <code>fromIndex</code>.</li>
          <li>Reemplazar bucles <code>for</code> manuales cuando solo necesitás el índice de un valor exacto.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.indexOf(searchElement, fromIndex)</code>, JavaScript normaliza{" "}
          <code>fromIndex</code> y luego recorre los índices de forma ascendente hasta <code>length - 1</code>,{" "}
          <strong>omitiendo los huecos</strong> de arreglos dispersos. Compara cada elemento con{" "}
          <code>searchElement</code> usando <code>===</code>: en cuanto el resultado es <code>true</code>, corta el
          bucle y retorna ese índice; si agota todos los elementos sin éxito, retorna <code>-1</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="iof-param-list">
              <li>
                <code>searchElement</code> <strong>(obligatorio)</strong>: valor a localizar en el arreglo, evaluado
                con igualdad estricta (<code>===</code>).
              </li>
              <li>
                <code>fromIndex</code> <strong>(opcional)</strong>: índice inicial desde donde empieza la búsqueda
                (<code>0</code> por defecto):
                <ul>
                  <li>Si es mayor o igual que <code>array.length</code>, devuelve <code>-1</code> sin buscar.</li>
                  <li>Si es negativo, se calcula como <code>array.length + fromIndex</code> y busca hacia adelante desde ahí.</li>
                  <li>Si ese resultado es menor que <code>0</code>, busca desde <code>0</code>.</li>
                </ul>
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>number</code> (entero)</p>
            <p className="param-note">
              Un número entero: el índice (<code>&gt;= 0</code>) de la primera coincidencia encontrada desde{" "}
              <code>fromIndex</code> hacia el final, o <code>-1</code> si no se encuentra.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="iof-subblock">
          <h3 className="iof-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) con su valor y su
            tipo (<code>"10"</code> vs. <code>10</code>, <code>0</code> vs. <code>-0</code>, <code>NaN</code>,
            objetos). Escribí <code>searchElement</code> y <code>fromIndex</code> (incluso negativos): las celdas
            anteriores al punto de partida quedan <strong>excluidas</strong>, cada comparación <code>===</code> se
            muestra celda por celda y al primer <code>true</code> se activa el <strong>cortocircuito</strong>.
          </p>
          <IndexOfSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda */}
        <div className="iof-subblock">
          <h3 className="iof-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda</h3>
          <p className="muted">
            Desglosa paso a paso la normalización de <code>fromIndex</code> y el recorrido hacia la derecha sin
            mutar el arreglo original, mostrando el corte ante <code>true</code> o el agotamiento con retorno{" "}
            <code>-1</code>.
          </p>
          <IndexOfExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Encontrar la posición de un valor primitivo</h4>
            <CodeBlock
              code={`const colores = ["rojo", "verde", "azul"];\nconst idx = colores.indexOf("verde");\n// → 1`}
            />
          </div>
          <div className="example-item">
            <h4>2. Resultado -1 cuando no hay coincidencia</h4>
            <CodeBlock
              code={`const colores = ["rojo", "verde", "azul"];\nconst idx = colores.indexOf("amarillo");\n// → -1`}
            />
          </div>
          <div className="example-item">
            <h4>3. Empezar a buscar desde un índice con fromIndex</h4>
            <CodeBlock
              code={`const nums = [10, 20, 30, 20, 40];\nnums.indexOf(20);    // → 1\nnums.indexOf(20, 2); // → 3 (ignora el 20 del índice 1)`}
            />
          </div>
          <div className="example-item">
            <h4>4. fromIndex negativo (cuenta desde el final, busca hacia adelante)</h4>
            <CodeBlock
              code={`const nums = [10, 20, 30, 20, 40];\nnums.indexOf(20, -2);  // → 3 (empieza en 5 + (-2) = 3)\nnums.indexOf(10, -10); // → 0 (se limita a empezar en 0)`}
            />
          </div>
          <div className="example-item">
            <h4>5. Comprobar existencia validando !== -1 y quitar con toSpliced()</h4>
            <CodeBlock
              code={`const tags = ["js", "css", "html"];\nconst idx = tags.indexOf("css");\nif (idx !== -1) {\n  const sinCss = tags.toSpliced(idx, 1); // ["js", "html"]\n}`}
            />
          </div>
          <div className="example-item">
            <h4>6. Encontrar todas las ocurrencias avanzando fromIndex</h4>
            <CodeBlock
              code={`const letras = ["a", "b", "a", "c", "a"];\nconst posiciones = [];\nlet i = letras.indexOf("a");\nwhile (i !== -1) {\n  posiciones.push(i);\n  i = letras.indexOf("a", i + 1);\n}\n// posiciones → [0, 2, 4]`}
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
              <strong>Usar if (arr.indexOf(x)) como condición booleana</strong>
              Falla cuando el elemento está en el índice <code>0</code> (<code>0</code> es <em>falsy</em>), y además{" "}
              <code>-1</code> es <em>truthy</em>. La forma correcta es <code>arr.indexOf(x) !== -1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Buscar NaN con indexOf(NaN)</strong>
              Siempre devuelve <code>-1</code> porque <code>NaN === NaN</code> es <code>false</code>. Usá{" "}
              <code>includes(NaN)</code> o <code>findIndex(Number.isNaN)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un objeto literal nuevo esperando una coincidencia</strong>
              <code>indexOf({"{ id: 1 }"})</code> compara referencias, no contenido: un literal nuevo es un objeto
              distinto en memoria y devuelve <code>-1</code>. Usá <code>findIndex()</code> con un predicado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir el índice devuelto con un booleano (includes())</strong>
              <code>indexOf()</code> devuelve un número (índice o <code>-1</code>), nunca <code>true</code> o{" "}
              <code>false</code>. Si solo necesitás saber si existe, <code>includes()</code> es más directo.
            </div>
          </div>
        </div>

        <IndexOfChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Evitar duplicados al agregar:</strong> comprobar con{" "}
            <code>lista.indexOf(valor) === -1</code> antes de hacer <code>push()</code> de un id, etiqueta o email.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Quitar un valor primitivo del estado:</strong> localizar{" "}
            <code>idx</code> y aplicar <code>toSpliced(idx, 1)</code> tras validar <code>idx !== -1</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Recorrer ocurrencias sucesivas:</strong> avanzar con{" "}
            <code>indexOf(valor, i + 1)</code> para contar o resaltar todas las apariciones de un valor.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Obtener la posición de una opción en una lista fija:</strong> convertir
            un valor de un <em>enum</em> o de un orden predefinido (<code>["bajo", "medio", "alto"]</code>) en un
            número para comparar o ordenar.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>indexOf()</code> se conecta directamente con <code>includes()</code>, <code>findIndex()</code>,{" "}
          <code>lastIndexOf()</code> y la regla de igualdad estricta <code>===</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <IndexOfConceptMap />

        <div className="map-notes">
          <p>
            <strong>Comprobación booleana (includes()):</strong> devuelve <code>true</code>/<code>false</code> en vez
            de índice/<code>-1</code>, y sí reconoce <code>NaN</code> (a diferencia de <code>indexOf()</code> por
            usar <code>===</code>).
          </p>
          <p>
            <strong>Búsqueda por condición (findIndex()):</strong> acepta una función predicado para buscar por
            propiedad o regla compleja; <code>indexOf()</code> busca un valor exacto con <code>===</code>.
          </p>
          <p>
            <strong>Búsqueda desde el final (lastIndexOf()):</strong> busca de derecha a izquierda (
            <code>fromIndex</code> por defecto <code>length - 1</code> hacia <code>0</code>) y devuelve el índice de
            la última coincidencia o <code>-1</code>.
          </p>
          <p>
            <strong>Igualdad estricta (===):</strong> regla de comparación que exige mismo tipo y valor (y misma
            referencia de objeto).
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>indexOf()</code> es como <strong>buscar una ficha idéntica en un fichero ordenado por números de
            cajón</strong>: vas cajón por cajón desde el que indicaste (<code>fromIndex</code>) y solo aceptás una
            ficha <strong>exactamente igual</strong> a la que traés (<code>===</code>): no una parecida, ni una
            copia, ni una de otro tipo. Cuando aparece, anotás el <strong>número de cajón</strong> y dejás de
            buscar. Si llegás al último cajón sin encontrarla, anotás <code>-1</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/indexOf"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.indexOf()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 5.1 (ES5) — Array.prototype.indexOf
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
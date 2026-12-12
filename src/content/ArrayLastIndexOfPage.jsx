import { Fragment, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, SkipForward, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, Compass, Info,
} from "lucide-react";
import "./ArrayLastIndexOfPage.css";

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
function LastIndexOfFlowNode({ data }) {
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

function LastIndexOfConceptNode({ data }) {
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

const nodeTypes = { lioFlow: LastIndexOfFlowNode, lioConcept: LastIndexOfConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const PRESETS = [
  {
    id: "tipo",
    label: '10 vs "10"',
    make: () => [10, "10", 20, 5],
    search: "10",
    from: "",
  },
  {
    id: "nan",
    label: "NaN → -1",
    make: () => [1, NaN, 3],
    search: "NaN",
    from: "",
  },
  {
    id: "from3",
    label: "fromIndex = 3",
    make: () => ["a", "b", "a", "c", "a"],
    search: '"a"',
    from: "3",
  },
  {
    id: "neg",
    label: "fromIndex = -3",
    make: () => [10, 20, 30, 20, 40],
    search: "20",
    from: "-3",
  },
  {
    id: "exceso",
    label: "fromIndex ≥ length",
    make: () => [1, 2, 3, 1],
    search: "1",
    from: "10",
  },
  {
    id: "negbig",
    label: "fromIndex < -length → -1",
    make: () => [1, 2, 3],
    search: "1",
    from: "-10",
  },
  {
    id: "objlit",
    label: "objeto literal → -1",
    make: () => [{ id: 1 }, { id: 2 }],
    search: "{ id: 2 }",
    from: "",
  },
  {
    id: "objref",
    label: "misma referencia",
    make: () => [{ id: 1 }, { id: 2 }],
    search: "arr[1]",
    from: "",
  },
  {
    id: "miss",
    label: "no existe → -1",
    make: () => [10, 45, 120, 300],
    search: "999",
    from: "",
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

// start = índice desde donde arranca el recorrido hacia atrás (< 0 → no busca)
function normalizeFrom(text, len, arr) {
  if (text.trim() === "") {
    return { ok: true, omitted: true, raw: null, start: len - 1 };
  }
  try {
    const v = parseValue(text, arr);
    let n = Number(v);
    n = Number.isNaN(n) ? 0 : Math.trunc(n);
    const start = n >= 0 ? Math.min(n, len - 1) : len + n;
    return { ok: true, omitted: false, raw: n, start };
  } catch (err) {
    return { ok: false, error: err.message };
  }
}

function LastIndexOfSimulator() {
  const [presetId, setPresetId] = useState("tipo");
  const [searchText, setSearchText] = useState("10");
  const [fromText, setFromText] = useState("");
  const [exprError, setExprError] = useState("");
  const [cursor, setCursor] = useState(-1);
  const [history, setHistory] = useState([]); // [{ index, matched }]
  const [lastCmp, setLastCmp] = useState(null); // { idx, left, right, matched }
  const [status, setStatus] = useState("idle"); // idle | running | stepping | found | not_found
  const [resultIndex, setResultIndex] = useState(null);
  const timerRef = useRef(null);

  const preset = PRESETS.find((p) => p.id === presetId) || PRESETS[0];
  const items = useMemo(() => preset.make(), [presetId]); // eslint-disable-line react-hooks/exhaustive-deps
  const len = items.length;
  const fromInfo = normalizeFrom(fromText, len, items);
  const start = fromInfo.ok ? fromInfo.start : len - 1;
  const noSearch = fromInfo.ok && start < 0;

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
    if (idx < 0) {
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
    if (idx === 0) {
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
    if (noSearch) {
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
    const res = evaluateAt(start - history.length);
    if (res === "continue") setStatus("stepping");
  };

  const runAuto = () => {
    if (status === "running") return;
    let startIdx = start - history.length;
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
        timerRef.current = setTimeout(() => tick(idx - 1), 650);
      }
    };
    tick(startIdx);
  };

  const finished = status === "found" || status === "not_found";
  const maxCompare = Math.max(start + 1, 0);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        {/* Presets */}
        <div className="lio-presets">
          <span className="lio-presets-label">Presets:</span>
          {PRESETS.map((p) => (
            <button
              key={p.id}
              className={`lio-preset-btn ${presetId === p.id ? "active" : ""}`}
              onClick={() => selectPreset(p)}
            >
              {p.label}
            </button>
          ))}
        </div>

        {/* searchElement + fromIndex */}
        <div className="lio-expr-bar">
          <span className="lio-expr-prefix">arr.lastIndexOf(</span>
          <input
            className="sim-input lio-search-input"
            value={searchText}
            onChange={(e) => changeSearch(e.target.value)}
            placeholder='searchElement: 10, "10", NaN, arr[1]'
            aria-label="searchElement"
          />
          <span className="lio-expr-prefix">,</span>
          <input
            className="sim-input lio-from-input"
            value={fromText}
            onChange={(e) => changeFrom(e.target.value)}
            placeholder="omitido"
            aria-label="fromIndex"
          />
          <span className="lio-expr-prefix">)</span>
        </div>
        <div className="lio-expr-hint">
          Podés escribir cualquier valor JS: <code>10</code>, <code>"10"</code>, <code>NaN</code>,{" "}
          <code>{"{ id: 2 }"}</code> o <code>arr[1]</code> (misma referencia que la celda <code>[1]</code>). Dejar{" "}
          <code>fromIndex</code> vacío equivale a omitirlo (<code>length - 1</code>); en cambio, pasar{" "}
          <code>undefined</code> explícito se convierte en <code>0</code>.
        </div>
        {exprError && <div className="lio-expr-error">⚠️ {exprError}</div>}
        {!fromInfo.ok && !exprError && <div className="lio-expr-error">⚠️ Error en fromIndex: {fromInfo.error}</div>}

        {/* Celdas numeradas [0], [1], [2]... */}
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Celdas indexadas del arreglo original (intacto · length = {len}) · recorrido ← de derecha a izquierda
          </div>
          <div className="sim-array lio-array">
            {items.map((el, i) => {
              const visit = history.find((h) => h.index === i);
              const isCurrent = cursor === i;
              const isMatch = visit?.matched === true;
              const isFalsy = visit?.matched === false;
              const isExcluded = fromInfo.ok && i > start;
              const isStart = fromInfo.ok && status === "idle" && !noSearch && i === start;
              const isSkipped = status === "found" && i < resultIndex;

              let cellCls = "sim-cell lio-cell";
              if (isCurrent && !finished) cellCls += " lio-evaluating";
              if (isMatch) cellCls += " lio-match";
              if (isFalsy) cellCls += " lio-falsy";
              if (isExcluded) cellCls += " lio-excluded";
              if (isSkipped) cellCls += " lio-skipped";
              if (isStart) cellCls += " lio-start";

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
                  {isStart && <span className="lio-cell-badge start">▶ inicio</span>}
                  {isMatch && <span className="lio-cell-badge match">=== true · CORTE</span>}
                  {isFalsy && <span className="lio-cell-badge falsy">=== false</span>}
                  {isExcluded && !isFalsy && !isMatch && <span className="lio-cell-badge excluded">no considerada</span>}
                  {isSkipped && <span className="lio-cell-badge skipped">no evaluado</span>}
                  <span className={`sim-cell-index lio-idx-pill ${isMatch ? "win" : ""}`}>[{i}]</span>
                  <span className="sim-cell-value lio-cell-val">{fmt(el)}</span>
                  <span className="lio-cell-type">{typeOf(el)}</span>
                </motion.div>
              );
            })}
          </div>

          <div className="lio-trace-line">
            {fromInfo.ok && status === "idle" && noSearch && (
              <>
                <code>length + fromIndex = {len} + ({fromInfo.raw}) = {start}</code> (menor que <code>0</code>) →
                devuelve <strong className="lio-txt-miss">-1</strong> sin buscar.
              </>
            )}
            {fromInfo.ok && status === "idle" && !noSearch && (
              <>
                {fromInfo.omitted && (
                  <>
                    <code>fromIndex</code> omitido → parte de <code>length - 1 = {start}</code>.{" "}
                  </>
                )}
                {!fromInfo.omitted && fromInfo.raw >= len && (
                  <>
                    <code>fromIndex</code> ({fromInfo.raw}) ≥ <code>length</code> ({len}) → se limita a{" "}
                    <code>length - 1 = {start}</code> y busca en todo el arreglo.{" "}
                  </>
                )}
                {!fromInfo.omitted && fromInfo.raw < 0 && (
                  <>
                    <code>fromIndex = {fromInfo.raw}</code> → <code>{len} + ({fromInfo.raw}) = {start}</code>.{" "}
                  </>
                )}
                {!fromInfo.omitted && fromInfo.raw >= 0 && fromInfo.raw < len && (
                  <>
                    <code>fromIndex = {fromInfo.raw}</code>: parte de <code>[{start}]</code>.{" "}
                  </>
                )}
                Comparará con <code>===</code> retrocediendo hasta <code>[0]</code>.
              </>
            )}
            {status !== "idle" && lastCmp && !finished && (
              <>
                <code>{lastCmp.left} === {lastCmp.right}</code> →{" "}
                <strong className="lio-txt-falsy">false</strong> → retrocede a <code>[{cursor - 1}]</code>.
              </>
            )}
            {status === "found" && lastCmp && (
              <>
                <code>{lastCmp.left} === {lastCmp.right}</code> →{" "}
                <strong className="lio-txt-truthy">true</strong>. Cortocircuito: devuelve <code>{resultIndex}</code>{" "}
                (índice real) y deja sin evaluar los índices anteriores.
              </>
            )}
            {status === "not_found" && history.length > 0 && (
              <>
                Se compararon <code>{history.length}</code> celdas sin ningún <code>===</code> verdadero → devuelve{" "}
                <strong className="lio-txt-miss">-1</strong>.
              </>
            )}
            {status === "not_found" && history.length === 0 && noSearch && (
              <>
                Ninguna celda fue comparada: <code>length + fromIndex &lt; 0</code> → devuelve{" "}
                <strong className="lio-txt-miss">-1</strong>.
              </>
            )}
          </div>
        </div>

        {/* Bloque de retorno */}
        <div
          className={`lio-return ${
            status === "found" ? "has" : status === "not_found" ? "is-miss" : ""
          }`}
        >
          <div className="lio-return-label">📤 Índice de retorno de lastIndexOf()</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={`${status}-${resultIndex}`}
              className="lio-return-value"
              initial={{ opacity: 0, y: -12, scale: 0.85 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {resultIndex !== null ? resultIndex : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="lio-return-type">
            {status === "found" && `Entero >= 0 (posición real, no contada desde el final) · typeof → "number"`}
            {status === "not_found" &&
              'Sin coincidencia → retorna -1 (nunca false ni undefined) · typeof → "number"'}
            {status === "idle" && "Presioná Ejecutar o Paso a paso para iniciar"}
            {(status === "running" || status === "stepping") && "Comparando con === de derecha a izquierda…"}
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
          <span className="state-label">punto de partida efectivo</span>
          <span className="state-value" style={{ fontSize: 15 }}>
            {!fromInfo.ok
              ? "inválido"
              : noSearch
                ? `${fromInfo.raw} → sin búsqueda`
                : fromInfo.omitted
                  ? `omitido → ${start}`
                  : `${fromInfo.raw} → ${start}`}
          </span>
          <span className="state-desc">
            Omitido: <code>length - 1</code>. Negativo: <code>length + fromIndex</code> (si es <code>&lt; 0</code>:{" "}
            <code>-1</code>). <code>≥ length</code>: <code>length - 1</code>.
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
            {history.length} / {maxCompare}
          </motion.span>
          <span className="state-desc">
            Orden descendente <code>inicio → 0</code> con corte inmediato al primer <code>true</code>.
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
          <span className={`state-value state-badge lio-st-${status}`}>
            {status === "idle" && "⚪ LISTO"}
            {(status === "running" || status === "stepping") && "🟡 COMPARANDO"}
            {status === "found" && `🟢 ÍNDICE ${resultIndex}`}
            {status === "not_found" && "🔴 RETORNO -1"}
          </span>
          <span className="state-desc">
            {status === "idle" && "Arranque inmediato listo desde el punto de partida inverso."}
            {(status === "running" || status === "stepping") && "Evaluando array[i] === searchElement…"}
            {status === "found" && "Coincidencia más cercana al final localizada; búsqueda cortada."}
            {status === "not_found" && "Ninguna celda fue estrictamente igual; devolvió -1."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) + BÚSQUEDA INVERSA
   ══════════════════════════════════════════════ */
const SEQ_ARRAY = [10, 20, 30, 20];

const SEQ_CODE = [
  { tag: "paso 1 · resolver", line: "let i = omitido ? len - 1 : toInteger(fromIndex); i = i >= 0 ? Math.min(i, len - 1) : len + i; // i < 0 → -1" },
  { tag: "paso 2 · comparar", line: "const hit = i in arr && arr[i] === searchElement; // omite huecos" },
  { tag: "paso 3 · decidir", line: "if (hit) return i; // corta y devuelve la posición real" },
  { tag: "paso 4 · agotar", line: "i--; // si i < 0 → return -1" },
];

function LastIndexOfExecutionFlow() {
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
      type: "lioFlow",
      position: { x: 165, y: 0 },
      data: {
        tag: "1 · RESOLVER fromIndex",
        title: isHit ? "-2 → 4 + (-2) = 2" : "omitido → length - 1 = 3",
        desc: "si length + fromIndex < 0 → -1 directo",
        color: "#4a9eff",
        state: stateOf("s1"),
      },
    },
    {
      id: "s2",
      type: "lioFlow",
      position: { x: 165, y: 130 },
      data: {
        tag: "2 · COMPARAR",
        title: "arr[i] === searchElement",
        desc: isHit ? "[2] 30 ✗ → [1] 20 ✓" : "ninguna celda da true",
        color: "#a78bfa",
        state: stateOf("s2"),
      },
    },
    {
      id: "s3_yes",
      type: "lioFlow",
      position: { x: 15, y: 270 },
      data: {
        tag: "3A · TRUE (CORTE)",
        title: "Cortar recorrido en [1]",
        desc: "no evalúa el índice [0]",
        color: "#4ade80",
        state: stateOf("s3_yes"),
      },
    },
    {
      id: "s3_no",
      type: "lioFlow",
      position: { x: 315, y: 270 },
      data: {
        tag: "3B · FALSE (RETROCEDER)",
        title: "i - 1 hasta llegar a 0",
        desc: "sin coincidencias",
        color: "#fbbf24",
        state: stateOf("s3_no"),
      },
    },
    {
      id: "s4_end",
      type: "lioFlow",
      position: { x: 315, y: 405 },
      data: {
        tag: "4 · AGOTADO",
        title: "i < 0",
        desc: "prepara retorno entero -1",
        color: "#f87171",
        state: stateOf("s4_end"),
      },
    },
    {
      id: "outOrig",
      type: "lioFlow",
      position: { x: 45, y: 545 },
      data: {
        tag: "SALIDA A · ORIGINAL",
        title: isHit ? "intacto · corte en [1]" : "intacto · 4 comparaciones",
        desc: "arreglo sin cambios",
        color: "#4a9eff",
        state: stateOf("outOrig"),
      },
    },
    {
      id: "outRet",
      type: "lioFlow",
      position: { x: 310, y: 545 },
      data: {
        tag: "SALIDA B · RETORNO",
        title: isHit ? "return 1" : "return -1",
        desc: isHit ? "índice real (0..n-1)" : "código de no encontrado",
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
        <div className="lio-toggle">
          <button
            className={isHit ? "on" : ""}
            onClick={() => changeScenario("hit")}
            disabled={running}
          >
            [10, 20, 30, 20].lastIndexOf(20, -2)
          </button>
          <button
            className={!isHit ? "on" : ""}
            onClick={() => changeScenario("miss")}
            disabled={running}
          >
            [10, 20, 30, 20].lastIndexOf(99)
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de lastIndexOf()</div>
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
          <div className="lio-search-strip">
            <div className="lio-search-strip-title">🔎 Mapa de índices comparados en [10, 20, 30, 20] (←)</div>
            <div className="lio-search-cells">
              {SEQ_ARRAY.map((val, idx) => {
                let tag = "pendiente";
                let cls = "idle";
                if (step >= 1) {
                  if (isHit) {
                    if (idx > 2) { tag = "no considerada"; cls = "excluded"; }
                    else if (idx === 2) { tag = "← false"; cls = "falsy"; }
                    else if (idx === 1) { tag = "retorna 1"; cls = "match"; }
                    else { tag = "cortado"; cls = "skipped"; }
                  } else {
                    tag = "← false";
                    cls = "falsy";
                  }
                }
                return (
                  <div key={idx} className={`lio-mini-cell ${cls}`}>
                    <span className="lio-mini-idx">[{idx}]</span>
                    <span className="lio-mini-val">{val}</span>
                    <span className="lio-mini-tag">{tag}</span>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && isHit && "✅ Doble salida: arreglo intacto + retorno = 1"}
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
    code: `const nums = [3, 8, 8, 1];\nconst idx = nums.lastIndexOf(8);`,
    question: "⚠️ Caso trampa: ¿qué vale `idx`?",
    hint: "Aunque la búsqueda empiece por el final, el índice devuelto es siempre la posición real dentro del arreglo.",
    options: [
      { text: "2", correct: true, feedback: "✅ El último 8 está en la posición real 2 (contando desde 0 a la izquierda)." },
      { text: "1", correct: false, feedback: "❌ Ese es el 8 del medio (el primero); lastIndexOf devuelve el más cercano al final." },
      { text: "0", correct: false, feedback: "❌ Eso sería contar desde atrás (0 = último), pero lastIndexOf no cuenta así." },
      { text: "-1", correct: false, feedback: "❌ Sí existe una coincidencia, así que no devuelve -1." },
    ],
    explanation: "lastIndexOf() recorre desde atrás, pero devuelve el índice real (`0` a `length - 1`), nunca un índice relativo al final.",
  },
  {
    code: `const letras = ["a", "b", "c"];\nif (letras.lastIndexOf("a")) {\n  console.log("Existe");\n} else {\n  console.log("No existe");\n}`,
    question: "⚠️ Caso trampa: ¿qué imprime este código?",
    hint: '"a" está en el índice 0. En JavaScript, el número 0 es falsy dentro de un `if`.',
    options: [
      { text: '"No existe"', correct: true, feedback: "✅ lastIndexOf devuelve 0, y 0 es falsy en un if(). Debiste escribir `lastIndexOf(x) !== -1`." },
      { text: '"Existe"', correct: false, feedback: "❌ El elemento existe, pero su índice es 0 y `if (0)` evalúa a false." },
      { text: "undefined", correct: false, feedback: "❌ El if/else siempre ejecuta una de las dos ramas." },
      { text: "ReferenceError", correct: false, feedback: "❌ La sintaxis es válida; el error es lógico." },
    ],
    explanation: "El índice `0` es válido pero falsy, y `-1` es truthy. Usá siempre `lastIndexOf(x) !== -1` (o `includes()`) para comprobar existencia.",
  },
  {
    code: `const datos = [1, NaN, 3];\nconst a = datos.lastIndexOf(NaN);\nconst b = datos.includes(NaN);`,
    question: "⚠️ Caso trampa: ¿cuánto valen `a` y `b`?",
    hint: "lastIndexOf() usa igualdad estricta (`===`) y `NaN === NaN` es false. includes() usa otro algoritmo (SameValueZero).",
    options: [
      { text: "a = -1   ·   b = true", correct: true, feedback: "✅ lastIndexOf nunca halla NaN; includes() sí lo reconoce." },
      { text: "a = 1   ·   b = true", correct: false, feedback: "❌ `NaN === NaN` es false, así que lastIndexOf no lo encuentra en el índice 1." },
      { text: "a = 1   ·   b = 1", correct: false, feedback: "❌ includes() devuelve un booleano, no un índice." },
      { text: "a = -1   ·   b = false", correct: false, feedback: "❌ includes() sí detecta NaN." },
    ],
    explanation: "Para buscar `NaN` usá `includes(NaN)` o `findLastIndex(Number.isNaN)`; `lastIndexOf(NaN)` siempre retorna `-1`.",
  },
  {
    code: `const arr = [1, 2, 3, 1];\nconst pos = arr.lastIndexOf(1, 10);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `pos`?",
    hint: "A diferencia de indexOf(), aquí un fromIndex >= length se limita a length - 1: busca en todo el arreglo.",
    options: [
      { text: "3", correct: true, feedback: "✅ fromIndex (10) se limita a length - 1 = 3 y allí mismo está el último 1." },
      { text: "-1", correct: false, feedback: "❌ Eso lo devolvería indexOf(1, 10); lastIndexOf no se rinde por un fromIndex grande." },
      { text: "0", correct: false, feedback: "❌ El 1 del índice 0 no es el más cercano al final." },
      { text: "RangeError", correct: false, feedback: "❌ Un fromIndex fuera de rango nunca lanza error." },
    ],
    explanation: "En `lastIndexOf()`, `fromIndex >= length` equivale a `length - 1`. En `indexOf()`, en cambio, devuelve `-1` sin buscar.",
  },
  {
    code: `const arr = [10, 20, 30, 20, 40];\nconst pos = arr.lastIndexOf(20, -3);`,
    question: "¿Qué devuelve `pos`?",
    hint: "Con fromIndex negativo, el recorrido parte de `length + fromIndex` = 5 + (-3) y retrocede hacia 0.",
    options: [
      { text: "1", correct: true, feedback: "✅ Parte del índice 2 (30), retrocede y halla el 20 en el índice 1. El 20 del índice 3 queda fuera del rango." },
      { text: "3", correct: false, feedback: "❌ El índice 3 queda después del punto de partida (2): no se considera." },
      { text: "2", correct: false, feedback: "❌ El índice 2 contiene el 30, no el 20." },
      { text: "-1", correct: false, feedback: "❌ Sí hay un 20 en el rango [0..2]." },
    ],
    explanation: "Un `fromIndex` negativo se traduce a `length + fromIndex`; la búsqueda retrocede desde ese punto y descarta todo lo que queda a su derecha.",
  },
  {
    code: `const arr = [1, 2, 3];\nconst pos = arr.lastIndexOf(1, -10);`,
    question: "¿Qué devuelve `pos` con un fromIndex muy negativo?",
    hint: "length + fromIndex = 3 + (-10) = -7. ¿Qué rango queda para retroceder desde -7 hasta 0?",
    options: [
      { text: "-1", correct: true, feedback: "✅ Si length + fromIndex es menor que 0, devuelve -1 sin buscar." },
      { text: "0", correct: false, feedback: "❌ Eso lo devolvería indexOf(1, -10), que se limita a empezar en 0." },
      { text: "2", correct: false, feedback: "❌ El punto de partida no se limita a length - 1 cuando es negativo." },
      { text: "RangeError", correct: false, feedback: "❌ Nunca lanza error por un fromIndex fuera de rango." },
    ],
    explanation: "Un `fromIndex` menor que `-length` hace que lastIndexOf devuelva `-1` de inmediato; indexOf, en cambio, empezaría desde `0`.",
  },
  {
    code: `const users = [{ id: 1 }, { id: 2 }];\nconst pos = users.lastIndexOf({ id: 2 });`,
    question: "⚠️ Caso trampa: ¿qué vale `pos`?",
    hint: "lastIndexOf() compara referencias para objetos. El literal `{ id: 2 }` crea un objeto nuevo en memoria.",
    options: [
      { text: "-1", correct: true, feedback: "✅ Son dos objetos distintos en memoria, así que `===` da false." },
      { text: "1", correct: false, feedback: "❌ Tienen las mismas propiedades, pero lastIndexOf no compara contenido." },
      { text: "true", correct: false, feedback: "❌ lastIndexOf nunca devuelve booleanos." },
      { text: "undefined", correct: false, feedback: "❌ Cuando no encuentra nada, devuelve -1." },
    ],
    explanation: "Para buscar por propiedades usá `findLastIndex((u) => u.id === 2)`. `lastIndexOf` solo funciona con primitivos o con la misma referencia.",
  },
  {
    code: `const arr = [2, "2", 2, "2"];\nconst pos = arr.lastIndexOf(2);`,
    question: "¿Qué valor recibe `pos`?",
    hint: 'La igualdad estricta exige mismo tipo y valor: `2 === "2"` es false.',
    options: [
      { text: "2", correct: true, feedback: '✅ El último número 2 está en el índice 2; el "2" del índice 3 es un string y se ignora.' },
      { text: "3", correct: false, feedback: '❌ En el índice 3 hay un string "2", que no es estrictamente igual al número 2.' },
      { text: "0", correct: false, feedback: "❌ Ese es el primer 2, no el más cercano al final." },
      { text: "-1", correct: false, feedback: "❌ Sí hay números 2 en el arreglo." },
    ],
    explanation: 'lastIndexOf() no convierte tipos: `lastIndexOf(2)` ignora los `"2"` aunque estén más cerca del final.',
  },
  {
    code: `const disperso = [1, , 3];\nconst pos = disperso.lastIndexOf(undefined);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `pos`?",
    hint: "A diferencia de findLastIndex(), lastIndexOf() omite los huecos de arreglos dispersos.",
    options: [
      { text: "-1", correct: true, feedback: "✅ lastIndexOf salta el hueco: no lo trata como `undefined`." },
      { text: "1", correct: false, feedback: "❌ Eso lo devolvería `findLastIndex((x) => x === undefined)`, que sí visita huecos." },
      { text: "undefined", correct: false, feedback: "❌ lastIndexOf siempre devuelve un número." },
      { text: "2", correct: false, feedback: "❌ En el índice 2 está el 3." },
    ],
    explanation: "lastIndexOf() omite los huecos de arreglos dispersos. Un `undefined` real almacenado sí se encontraría, pero un hueco no.",
  },
  {
    code: `const arr = ["a", "b", "a"];\nconst pos = arr.lastIndexOf("a", 0);`,
    question: "⚠️ Caso trampa: ¿qué devuelve `pos`?",
    hint: "fromIndex = 0 significa que el recorrido hacia atrás parte del índice 0 y solo puede mirar esa celda.",
    options: [
      { text: "0", correct: true, feedback: "✅ Solo se considera el índice 0, donde está la primera 'a'." },
      { text: "2", correct: false, feedback: "❌ El índice 2 queda después del punto de partida (0): no se considera." },
      { text: "-1", correct: false, feedback: "❌ En el índice 0 sí hay una 'a'." },
      { text: "1", correct: false, feedback: "❌ En el índice 1 está la 'b'." },
    ],
    explanation: "`fromIndex` marca dónde empieza el recorrido inverso: todo lo que queda a su derecha se ignora. Con `fromIndex = 0` solo se revisa el índice 0.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás lastIndexOf() al 100%: recorrido inverso, índices reales, NaN y fromIndex." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy buen dominio. Repasá los pocos casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Tenés la base clara. Revisá los detalles de fromIndex, NaN y referencias." };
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

function LastIndexOfChallenge() {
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
  lastIndexOf: {
    emoji: "↩️",
    title: "lastIndexOf()",
    desc: "índice de la última coincidencia con === (o -1)",
    code: `const letras = ["a", "b", "a", "c"];\nletras.lastIndexOf("a");    // 2\nletras.lastIndexOf("a", 1); // 0\nletras.lastIndexOf("z");    // -1`,
    role: "Núcleo de esta página: compara cada celda con searchElement usando igualdad estricta (===), retrocediendo desde fromIndex (por defecto length - 1) hacia 0, y devuelve la posición real (>= 0) o -1.",
    criterio: "valor exacto (===)",
    direccion: "fromIndex → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "búsqueda directa de valor exacto",
    code: `const letras = ["a", "b", "a"];\nletras.indexOf("a");     // 0\nletras.lastIndexOf("a"); // 2`,
    role: "Búsqueda directa de valor exacto: misma igualdad estricta (===) y retorno de índice o -1, pero recorre de izquierda a derecha (0 → length - 1) y devuelve la primera aparición.",
    criterio: "valor exacto (===)",
    direccion: "fromIndex → length-1",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  findLastIndex: {
    emoji: "🔎",
    title: "findLastIndex()",
    desc: "búsqueda inversa por condición",
    code: `const users = [{ id: 1 }, { id: 2 }, { id: 2 }];\nusers.findLastIndex((u) => u.id === 2); // 2\nusers.lastIndexOf({ id: 2 });           // -1`,
    role: "Búsqueda inversa por condición: recorre de derecha a izquierda con cortocircuito, pero usa una función predicado (callbackFn) en vez de igualdad estricta por valor.",
    criterio: "predicado fn",
    direccion: "length-1 → 0",
    retorno: "number (0..n-1 | -1)",
    muta: "NO",
  },
  includes: {
    emoji: "✅",
    title: "includes()",
    desc: "comprobación booleana (true / false)",
    code: `const datos = [1, NaN, 3];\ndatos.includes(NaN);    // true\ndatos.lastIndexOf(NaN); // -1`,
    role: "Comprobación booleana: devuelve true/false en vez de índice/-1 y sí detecta NaN, a diferencia de lastIndexOf().",
    criterio: "valor (SameValueZero)",
    direccion: "fromIndex → length-1",
    retorno: "boolean",
    muta: "NO",
  },
  strict: {
    emoji: "🟰",
    title: "=== (igualdad estricta)",
    desc: "mismo tipo, mismo valor, misma referencia",
    code: `2 === "2";                 // false (tipos distintos)\nNaN === NaN;               // false\n0 === -0;                  // true\n({ a: 1 }) === ({ a: 1 }); // false (referencias)`,
    role: "Regla de comparación: exige mismo tipo y valor (o misma referencia si es objeto). Explica por qué lastIndexOf falla con NaN y con objetos literales nuevos.",
    criterio: "tipo + valor / referencia",
    direccion: "—",
    retorno: "boolean",
    muta: "NO",
  },
};

function LastIndexOfConceptMap() {
  const [selected, setSelected] = useState("lastIndexOf");

  const base = [
    { id: "lastIndexOf", position: { x: 330, y: 185 } },
    { id: "indexOf", position: { x: 30, y: 20 } },
    { id: "findLastIndex", position: { x: 620, y: 20 } },
    { id: "includes", position: { x: 30, y: 350 } },
    { id: "strict", position: { x: 620, y: 350 } },
  ];

  const nodes = base.map((n) => ({
    ...n,
    type: "lioConcept",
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
      id: "e-lio-indexOf",
      source: "lastIndexOf",
      sourceHandle: "l",
      target: "indexOf",
      targetHandle: "b",
      label: "n-1 → 0 vs. 0 → n-1",
      animated: true,
      style: { stroke: "#fbbf24", strokeWidth: 1.8 },
      ...lbl("#fbbf24"),
    },
    {
      id: "e-lio-findLastIndex",
      source: "lastIndexOf",
      sourceHandle: "r",
      target: "findLastIndex",
      targetHandle: "b",
      label: "valor exacto vs. predicado fn",
      style: { stroke: "#a78bfa", strokeWidth: 1.6 },
      ...lbl("#a78bfa"),
    },
    {
      id: "e-lio-includes",
      source: "lastIndexOf",
      sourceHandle: "l",
      target: "includes",
      targetHandle: "t",
      label: "índice / -1 vs. true / false",
      style: { stroke: "#4ade80", strokeWidth: 1.6 },
      ...lbl("#4ade80"),
    },
    {
      id: "e-lio-strict",
      source: "lastIndexOf",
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
    <div className="lio-concept">
      <div className="lio-concept-flow">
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

      <div className="lio-detail">
        <div className="lio-detail-header">
          <span className="lio-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="lio-detail-title">{info.title}</h3>
            <p className="lio-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="lio-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="lio-meta-grid">
          {[
            ["Criterio", info.criterio],
            ["Dirección", info.direccion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
          ].map(([k, v]) => (
            <div key={k} className="lio-meta-item">
              <span className="lio-meta-label">{k}</span>
              <span className="lio-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="lio-detail-hint">👆 Hacé clic en cualquier nodo del mapa para comparar su comportamiento.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-lastindexof") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:array-lastindexof", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.lastIndexOf() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayLastIndexOfPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">↩️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">lastIndexOf()</h1>
        </div>
      </div>

      {/* 📝 Definición */}
      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.lastIndexOf()</code> es un método de búsqueda <strong>no mutador</strong> que
          devuelve el <strong>último índice</strong> en el que se encuentra un valor dado dentro de un arreglo,
          buscando hacia atrás y comparando con igualdad estricta (<code>===</code>). Si el valor no está presente,
          devuelve <code>-1</code>.
        </p>
      </Section>

      {/* 🧠 ¿Qué es? */}
      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Disponible desde ES5 (ECMAScript 5), es el espejo inverso de <code>indexOf()</code>. Recibe el valor a
          buscar (<code>searchElement</code>) y un punto de partida opcional (<code>fromIndex</code>), y recorre el
          arreglo de <strong>derecha a izquierda</strong> hasta hallar la primera coincidencia desde ese punto, es
          decir, la más cercana al final. Aunque la búsqueda empiece por atrás, el índice devuelto es siempre el{" "}
          <strong>índice real</strong> (<code>0</code> a <code>length - 1</code>). Como usa <code>===</code>, no
          encuentra <code>NaN</code> y solo halla objetos si es la <strong>misma referencia</strong> en memoria.
        </p>
        <CodeBlock
          code={`const frutas = ["manzana", "pera", "uva", "pera"];\n\nfrutas.lastIndexOf("pera");    // 3 (última aparición)\nfrutas.lastIndexOf("pera", 2); // 1 (retrocede desde el índice 2)\nfrutas.lastIndexOf("kiwi");    // -1 (no existe)`}
        />
      </Section>

      {/* 🎯 ¿Para qué sirve? */}
      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Localizar la <strong>última aparición</strong> de un valor primitivo y conocer su posición real.</li>
          <li>Eliminar o reemplazar esa última aparición con <code>splice()</code>, <code>toSpliced()</code> o <code>with()</code>, tras validar <code>!== -1</code>.</li>
          <li>Encontrar la ocurrencia <strong>anterior</strong> a una posición dada retrocediendo con <code>fromIndex</code>.</li>
          <li>Detectar duplicados y conservar solo la última aparición de cada valor.</li>
        </ul>
      </Section>

      {/* ⚙️ ¿Cómo funciona? + Parámetros y Retorno + Simuladores + Diagramas */}
      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al llamar a <code>arr.lastIndexOf(searchElement, fromIndex)</code>, JavaScript resuelve{" "}
          <code>fromIndex</code> y luego recorre los índices de forma descendente hasta <code>0</code>,{" "}
          <strong>omitiendo los huecos</strong> de arreglos dispersos. Compara cada elemento con{" "}
          <code>searchElement</code> usando <code>===</code>: en cuanto el resultado es <code>true</code>, corta el
          bucle y retorna ese índice; si agota todas las posiciones sin éxito, retorna <code>-1</code>.
        </p>

        {/* Parámetros y retorno */}
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="lio-param-list">
              <li>
                <code>searchElement</code> <strong>(obligatorio)</strong>: valor a localizar mediante igualdad
                estricta (<code>===</code>).
              </li>
              <li>
                <code>fromIndex</code> <strong>(opcional)</strong>: índice inicial desde donde comienza el
                recorrido hacia atrás (<code>array.length - 1</code> por defecto):
                <ul>
                  <li>Si es mayor o igual que <code>array.length</code>, empieza a buscar en todo el arreglo desde <code>array.length - 1</code>.</li>
                  <li>Si es negativo, se calcula como <code>array.length + fromIndex</code> y retrocede hacia <code>0</code>.</li>
                  <li>Si ese resultado es menor que <code>0</code>, devuelve <code>-1</code> sin buscar.</li>
                </ul>
              </li>
            </ul>
          </div>

          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>number</code> (entero)</p>
            <p className="param-note">
              Un número entero: el índice (<code>&gt;= 0</code>) de la coincidencia hallada más cercana al final
              (dentro del rango evaluado hacia <code>0</code>), o <code>-1</code> si no hay coincidencia.
            </p>
          </div>
        </div>

        {/* Simulador visual de arreglo + Simulador de estado (Arranque inmediato) */}
        <div className="lio-subblock">
          <h3 className="lio-subtitle">🧪 Simulador visual de arreglo + Simulador de estado</h3>
          <p className="muted">
            Observá las celdas numeradas (<code>[0]</code>, <code>[1]</code>, <code>[2]</code>…) con su valor y su
            tipo (<code>"10"</code> vs. <code>10</code>, <code>NaN</code>, objetos). Escribí{" "}
            <code>searchElement</code> y <code>fromIndex</code> (negativo o incluso mayor que <code>length</code>):
            las celdas posteriores al punto de partida quedan <strong>no consideradas</strong>, cada comparación{" "}
            <code>===</code> se muestra retrocediendo hacia <code>0</code> y al primer <code>true</code> se activa
            el <strong>cortocircuito</strong>.
          </p>
          <LastIndexOfSimulator />
        </div>

        {/* Diagrama de secuencia de pasos de ejecución (E/S y retorno) + Diagrama de búsqueda inversa */}
        <div className="lio-subblock">
          <h3 className="lio-subtitle">🎬 Diagrama de secuencia (E/S y retorno) + Diagrama de búsqueda inversa</h3>
          <p className="muted">
            Desglosa paso a paso la resolución de <code>fromIndex</code> y el recorrido hacia <code>0</code> sin
            mutar el arreglo original, mostrando el corte ante <code>true</code> o el agotamiento con retorno{" "}
            <code>-1</code>.
          </p>
          <LastIndexOfExecutionFlow />
        </div>
      </Section>

      {/* 💡 Ejemplos de sintaxis */}
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Encontrar la última aparición de un valor</h4>
            <CodeBlock
              code={`const letras = ["a", "b", "a", "c", "a"];\nconst idx = letras.lastIndexOf("a");\n// → 4`}
            />
          </div>
          <div className="example-item">
            <h4>2. Resultado -1 cuando no hay coincidencia</h4>
            <CodeBlock
              code={`const colores = ["rojo", "verde", "azul"];\nconst idx = colores.lastIndexOf("amarillo");\n// → -1`}
            />
          </div>
          <div className="example-item">
            <h4>3. Retroceder desde un índice con fromIndex</h4>
            <CodeBlock
              code={`const nums = [10, 20, 30, 20, 40];\nnums.lastIndexOf(20);    // → 3\nnums.lastIndexOf(20, 2); // → 1 (ignora el 20 del índice 3)`}
            />
          </div>
          <div className="example-item">
            <h4>4. fromIndex negativo y fromIndex mayor que length</h4>
            <CodeBlock
              code={`const nums = [1, 2, 3, 1];\nnums.lastIndexOf(1, -2);  // → 0 (parte de 4 + (-2) = 2)\nnums.lastIndexOf(1, 10);  // → 3 (se limita a length - 1)\nnums.lastIndexOf(1, -10); // → -1 (4 + (-10) < 0: no busca)`}
            />
          </div>
          <div className="example-item">
            <h4>5. Quitar la última aparición validando !== -1</h4>
            <CodeBlock
              code={`const tags = ["js", "css", "js", "html"];\nconst idx = tags.lastIndexOf("js");\nif (idx !== -1) {\n  const sinUltimo = tags.toSpliced(idx, 1); // ["js", "css", "html"]\n}`}
            />
          </div>
          <div className="example-item">
            <h4>6. Recorrer todas las ocurrencias hacia atrás (con guarda en 0)</h4>
            <CodeBlock
              code={`const letras = ["a", "b", "a", "c", "a"];\nconst posiciones = [];\nlet i = letras.lastIndexOf("a");\nwhile (i !== -1) {\n  posiciones.push(i);\n  // ¡Cuidado!: lastIndexOf("a", -1) parte de length - 1 y generaría un bucle infinito\n  i = i > 0 ? letras.lastIndexOf("a", i - 1) : -1;\n}\n// posiciones → [4, 2, 0]`}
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
              <strong>Creer que el índice devuelto cuenta desde el final</strong>
              Aunque el recorrido empieza por atrás, el índice devuelto es siempre el índice real de{" "}
              <code>0</code> a <code>length - 1</code>; el último elemento es <code>length - 1</code>, no{" "}
              <code>0</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar if (arr.lastIndexOf(x)) sin !== -1</strong>
              Falla cuando la última aparición está en el índice <code>0</code> (<code>0</code> es{" "}
              <em>falsy</em>), y además <code>-1</code> es <em>truthy</em>. La forma correcta es{" "}
              <code>arr.lastIndexOf(x) !== -1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Buscar NaN con lastIndexOf(NaN)</strong>
              Siempre devuelve <code>-1</code> porque <code>NaN === NaN</code> es <code>false</code>. Usá{" "}
              <code>includes(NaN)</code> o <code>findLastIndex(Number.isNaN)</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Asumir que un fromIndex ≥ length devuelve -1</strong>
              A diferencia de <code>indexOf()</code>, en <code>lastIndexOf()</code> un <code>fromIndex</code> mayor o
              igual que <code>array.length</code> se limita a <code>length - 1</code> y busca en todo el arreglo
              desde el final. Lo que sí devuelve <code>-1</code> es un <code>fromIndex</code> menor que{" "}
              <code>-length</code>.
            </div>
          </div>
        </div>

        <LastIndexOfChallenge />
      </Section>

      {/* 💼 Casos de uso */}
      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li>
            <Briefcase size={14} /> <strong>Quitar la última aparición de un valor en el estado:</strong> localizar{" "}
            <code>idx</code> con <code>lastIndexOf()</code> y aplicar <code>toSpliced(idx, 1)</code> tras validar{" "}
            <code>idx !== -1</code>.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Conservar solo la última aparición de cada valor:</strong>{" "}
            <code>arr.filter((x, i) =&gt; arr.lastIndexOf(x) === i)</code> elimina duplicados quedándose con el más
            reciente.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Posición más reciente en un historial:</strong> saber cuándo fue la
            última vez que apareció un valor (una página visitada, un estado, una acción) en una lista cronológica.
          </li>
          <li>
            <Briefcase size={14} /> <strong>Navegar a la coincidencia anterior:</strong> usar{" "}
            <code>lastIndexOf(valor, posicionActual - 1)</code> para saltar a la ocurrencia previa de un valor, como
            un “buscar anterior”.
          </li>
        </ul>
      </Section>

      {/* 🧩 Relación con otros conceptos + Mapa conceptual interactivo */}
      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>lastIndexOf()</code> se conecta directamente con <code>indexOf()</code>,{" "}
          <code>findLastIndex()</code>, <code>includes()</code> y la regla de igualdad estricta <code>===</code>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para comparar sus detalles.
        </p>

        <LastIndexOfConceptMap />

        <div className="map-notes">
          <p>
            <strong>Búsqueda directa de valor exacto (indexOf()):</strong> misma igualdad estricta (
            <code>===</code>) y retorno de índice o <code>-1</code>, pero recorre de izquierda a derecha (
            <code>0</code> → <code>length - 1</code>) y devuelve la primera aparición.
          </p>
          <p>
            <strong>Búsqueda inversa por condición (findLastIndex()):</strong> recorre de derecha a izquierda con
            cortocircuito, pero usa una función predicado (<code>callbackFn</code>) en vez de igualdad estricta por
            valor.
          </p>
          <p>
            <strong>Comprobación booleana (includes()):</strong> devuelve <code>true</code>/<code>false</code> y sí
            detecta <code>NaN</code>, a diferencia de <code>lastIndexOf()</code>.
          </p>
          <p>
            <strong>Igualdad estricta (===):</strong> exige mismo tipo y valor (o misma referencia si es objeto).
          </p>
        </div>
      </Section>

      {/* 🧠 Analogía */}
      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <Compass size={20} className="analogy-icon" />
          <p>
            <code>lastIndexOf()</code> es como <strong>revisar un fichero de cajones empezando por uno que vos
            indicás (o por el último) y caminando hacia el primero</strong>: solo aceptás una ficha{" "}
            <strong>exactamente igual</strong> a la que traés (<code>===</code>), no una parecida ni una copia.
            Cuando aparece, anotás el <strong>número de cajón</strong> que tiene escrito (el índice real, sin
            importar desde dónde empezaste) y dejás de buscar. Si llegás al primer cajón sin verla, anotás{" "}
            <code>-1</code>.
          </p>
        </div>
      </Section>

      {/* 📚 Fuente */}
      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a
              href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/lastIndexOf"
              target="_blank"
              rel="noreferrer"
            >
              Array.prototype.lastIndexOf()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> ECMAScript 5.1 (ES5) — Array.prototype.lastIndexOf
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
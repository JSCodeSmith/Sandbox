import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";
import "../components/ArrayPushExtras";
import "./ArrayForEachPage.css";
import "./StringRepeatPage.css";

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

const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function RepeatFlowNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && (
        <motion.div className="vflow-pulse" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function RepeatConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer", "--c": data.color, width: 190 }}>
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
      {data.isSelected && <div className="px-selected-badge">👆 seleccionado</div>}
    </div>
  );
}

const nodeTypes = { repeatFlow: RepeatFlowNode, repeatConcept: RepeatConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function formatVisualChar(ch) {
  if (ch === " ") return "␣";
  if (ch === "\t") return "⇥";
  return ch;
}

function computeRepeat(baseRaw, countRaw) {
  const base = String(baseRaw);
  const trimmedCount = String(countRaw).trim();
  const num = trimmedCount === "" ? 0 : Number(trimmedCount);

  if (Number.isNaN(num)) {
    return {
      ok: true,
      base,
      effectiveCount: 0,
      result: "",
      reason: "count es NaN (se convierte a entero 0), por lo que devuelve \"\" (cadena vacía).",
    };
  }

  const intCount = Math.trunc(num);
  if (intCount < 0 || !Number.isFinite(intCount)) {
    return {
      ok: false,
      base,
      effectiveCount: intCount,
      result: "",
      errorMsg: `RangeError: Invalid count value (${intCount}). count no puede ser negativo ni Infinity.`,
      reason: "count es negativo o infinito: repeat() lanza RangeError.",
    };
  }

  const safeCount = Math.min(intCount, 60);
  const result = base.repeat(safeCount);
  const unitLen = Math.max(1, base.length);

  return {
    ok: true,
    base,
    effectiveCount: intCount,
    visualCount: safeCount,
    unitLen,
    result,
    wasTruncatedPreview: intCount > 60,
    reason:
      intCount === 0
        ? `count truncado a 0: devuelve "" sin repetir "${base}".`
        : `Se concatena "${base}" ${intCount} vez/veces (${intCount > 60 ? "vista previa limitada a 60 repeticiones" : "completo"}) → longitud ${base.length * intCount}.`,
  };
}

function RepeatSimulator() {
  const [baseInput, setBaseInput] = useState("ha");
  const [countInput, setCountInput] = useState("3");

  const evalState = computeRepeat(baseInput, countInput);

  const applyPreset = (txt, cnt) => {
    setBaseInput(txt);
    setCountInput(String(cnt));
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${baseInput === "ha" && countInput === "3" ? "active" : ""}`}
            onClick={() => applyPreset("ha", 3)}
          >
            "ha".repeat(3) → "hahaha"
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "0" && countInput === "4" ? "active" : ""}`}
            onClick={() => applyPreset("0", 4)}
          >
            "0".repeat(4) → "0000"
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "abc" && countInput === "0" ? "active" : ""}`}
            onClick={() => applyPreset("abc", 0)}
          >
            "abc".repeat(0) → ""
          </button>
          <button
            className={`fe-pill-btn ${baseInput === "x" && countInput === "-1" ? "active" : ""}`}
            onClick={() => applyPreset("x", -1)}
          >
            "x".repeat(-1) → RangeError
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{evalState.base}"</code> (longitud {evalState.base.length}) · Repeticiones: <code>{evalState.effectiveCount}</code>
          </div>

          {evalState.ok ? (
            <div className="rp-chars-row">
              {evalState.result.length > 0 ? (
                evalState.result.split("").map((ch, idx) => {
                  const repIdx = Math.floor(idx / evalState.unitLen) % 4;
                  const isStartOfRep = idx % evalState.unitLen === 0;
                  return (
                    <div
                      key={idx}
                      className={`rp-char-cell rep-${repIdx}`}
                    >
                      {isStartOfRep && (
                        <span className="fe-step-badge">#{Math.floor(idx / evalState.unitLen) + 1}</span>
                      )}
                      <span className="rp-char-idx">{idx}</span>
                      <span className="rp-char-val">{formatVisualChar(ch)}</span>
                    </div>
                  );
                })
              ) : (
                <span className="muted">Cadena vacía <code>""</code> (0 caracteres)</span>
              )}
            </div>
          ) : (
            <div className="fe-args-line" style={{ color: "#f87171", marginTop: 12 }}>
              ⚠️ {evalState.errorMsg}
            </div>
          )}

          <div className="rp-controls-bar">
            <label className="muted" htmlFor="rp-base"><code>str</code>:</label>
            <input
              id="rp-base"
              type="text"
              className="rp-text-input"
              value={baseInput}
              onChange={(e) => setBaseInput(e.target.value)}
            />
            <label className="muted" htmlFor="rp-count"><code>count</code>:</label>
            <input
              id="rp-count"
              type="number"
              className="rp-num-input"
              value={countInput}
              onChange={(e) => setCountInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.ok && evalState.result.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Resultado de repeat()</div>
          <div className="pop-return-value" style={{ fontSize: evalState.result.length > 20 ? 16 : undefined }}>
            {evalState.ok ? `"${evalState.result}"` : "RangeError"}
          </div>
          <div className="pop-return-type">
            {evalState.ok
              ? `Retorna un nuevo string de longitud ${evalState.base.length * Math.max(0, evalState.effectiveCount)}; el string original no se muta.`
              : "Si count es negativo o Infinity, repeat() lanza RangeError."}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("ha", 3)}>
            <RotateCcw size={14} /> Restablecer ("ha", 3)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">count entero</span>
          <motion.span key={String(evalState.effectiveCount)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.effectiveCount}
          </motion.span>
          <span className="state-desc">Se trunca hacia cero (<code>Math.trunc</code>).</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud final</span>
          <span className="state-value">
            {evalState.ok ? evalState.base.length * Math.max(0, evalState.effectiveCount) : "ERR"}
          </span>
          <span className="state-desc">Igual a <code>str.length * count</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Retorna un string nuevo.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.ok ? "rp-ok" : "rp-err"}`}>
            {evalState.ok ? "🟢 VÁLIDO" : "🔴 ERROR"}
          </span>
          <span className="state-desc">{evalState.ok ? "Sin excepciones." : "Lanza RangeError."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · convertir y truncar count", line: "const n = Math.trunc(Number(count)); // si es NaN, equivale a 0" },
  { tag: "paso 2 · validar rango de count", line: "if (n < 0 || n === Infinity) throw new RangeError('Invalid count value');" },
  { tag: "paso 3 · caso cero o cadena vacía", line: "if (n === 0 || str.length === 0) return '';" },
  { tag: "paso 4 · concatenar y retornar", line: "return repeatedString; // nuevo string con str repetido n veces" },
];

function RepeatExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["r1", "r2", "r3", "r4"];
  const lastStep = path.length - 1;

  const reset = () => { setStep(-1); setRunning(false); };
  const run = () => { setStep(0); setRunning(true); };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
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
      id: "r1", type: "repeatFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PARÁMETRO COUNT", title: "Truncar count a entero", desc: "Convierte a número y corta decimales", color: "#fbbf24", state: stateOf("r1") },
    },
    {
      id: "r2", type: "repeatFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · VALIDACIÓN", title: "Comprobar n >= 0 y finito", desc: "Si n < 0 o Infinity, lanza RangeError", color: "#f87171", state: stateOf("r2") },
    },
    {
      id: "r3", type: "repeatFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · GENERACIÓN", title: "Repetir str n veces", desc: "Si n === 0 o str vacío, retorna ''", color: "#38bdf8", state: stateOf("r3") },
    },
    {
      id: "r4", type: "repeatFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO INMUTABLE", title: "return repeatedStr", desc: "Nuevo string; original intacto", color: "#4ade80", state: stateOf("r4") },
    },
  ];

  const edges = [
    ["r1", "r2", "entero n"],
    ["r2", "r3", "n válido"],
    ["r3", "r4", "cadena armada"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#fbbf24" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 },
      labelBgStyle: { fill: "#191919" },
    };
  });

  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar secuencia"}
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
            onInit={refit}
            colorMode="dark"
            nodesDraggable={false}
            nodesConnectable={false}
            zoomOnScroll={false}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <div className="exec-code-panel">
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.repeat()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo repeat() valida y arma la cadena."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · repeat() retorna un nuevo string sin mutar el original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function RepeatMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "="*3 ? "-" : "-";
  const baseText = "=-";
  const done = phase === "done";

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1000));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Repitiendo…" : 'Ejecutar "=-".repeat(3)'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 STRING INMUTABLE</span>
            <span className="mut-side-title">cadena original</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${baseText}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">repeat(3)</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✨ NUEVO STRING" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 16 }}>{done ? '"=-=-=-"' : original ? "—" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar "=-".repeat(3) para ver el nuevo string generado.'}
        {phase === "running" && "⚙️ Concatenando repeticiones…"}
        {phase === "done" && '✅ El string original sigue siendo "=-" y repeat(3) devolvió un nuevo string "=-=-=-".'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("ab".repeat(3));',
    question: "¿Qué devuelve `\"ab\".repeat(3)`?",
    hint: "Concatena \"ab\" tres veces seguidas.",
    options: [
      { text: '"ababab"', correct: true, feedback: "✅ \"ab\" repetido 3 veces es \"ababab\"." },
      { text: '"ab3"', correct: false, feedback: "❌ No concatena el número; repite la cadena." },
      { text: '"aabbcc"', correct: false, feedback: "❌ No duplica letras sueltas; repite la cadena completa \"ab\"." },
      { text: "6", correct: false, feedback: "❌ 6 es la longitud del resultado, no el valor retornado." },
    ],
    explanation: "`repeat(3)` devuelve una nueva cadena formada por 3 copias de `\"ab\"`.",
  },
  {
    code: 'console.log("hola".repeat(0));',
    question: "¿Qué devuelve `\"hola\".repeat(0)` cuando `count` es `0`?",
    hint: "Repetir 0 veces produce una cadena vacía.",
    options: [
      { text: '"" (string vacío)', correct: true, feedback: "✅ Repetir 0 veces devuelve \"\"." },
      { text: '"hola"', correct: false, feedback: "❌ 0 repeticiones da cadena vacía, no el string original." },
      { text: "null", correct: false, feedback: "❌ Retorna \"\", no null." },
      { text: "RangeError", correct: false, feedback: "❌ 0 es un valor válido de count." },
    ],
    explanation: "Con `count = 0`, `repeat()` retorna `\"\"`.",
  },
  {
    code: 'console.log("x".repeat(-2));',
    question: "⚠️ Caso trampa: ¿qué sucede al llamar `\"x\".repeat(-2)` con un `count` negativo?",
    hint: "repeat() no admite cantidades negativas.",
    options: [
      { text: "Lanza RangeError", correct: true, feedback: "✅ Un count negativo lanza RangeError." },
      { text: '""', correct: false, feedback: "❌ A diferencia de slice(), repeat() lanza RangeError si count < 0." },
      { text: '"x"', correct: false, feedback: "❌ Lanza RangeError." },
      { text: "NaN", correct: false, feedback: "❌ Lanza RangeError." },
    ],
    explanation: "Si `count` es negativo (o `Infinity`), `repeat()` lanza `RangeError`.",
  },
  {
    code: 'console.log("na".repeat(2.9));',
    question: "⚠️ Caso trampa: `count` es un decimal (`2.9`). ¿Qué devuelve `\"na\".repeat(2.9)`?",
    hint: "repeat() convierte count a entero truncando la parte decimal (hacia 2, no redondea a 3).",
    options: [
      { text: '"nana"', correct: true, feedback: "✅ Se trunca 2.9 a 2 y repite \"na\" 2 veces → \"nana\"." },
      { text: '"nanana"', correct: false, feedback: "❌ No redondea a 3; trunca a 2." },
      { text: "RangeError", correct: false, feedback: "❌ Los decimales positivos se truncan a entero." },
      { text: '"na2.9"', correct: false, feedback: "❌ Repite la cadena 2 veces." },
    ],
    explanation: "`repeat()` trunca los números decimales positivos a su parte entera (`2.9` → `2`).",
  },
  {
    code: 'console.log("abc".repeat());',
    question: "⚠️ Caso trampa: se llama `\"abc\".repeat()` sin argumentos (`count` es `undefined`). ¿Qué devuelve?",
    hint: "undefined convertido a número es NaN, que en repeat() actúa como 0.",
    options: [
      { text: '""', correct: true, feedback: "✅ count undefined se convierte en NaN → 0 repeticiones → \"\"." },
      { text: '"abc"', correct: false, feedback: "❌ El valor por defecto no es 1; equivale a 0 repeticiones." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza TypeError; devuelve \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ No lanza RangeError." },
    ],
    explanation: "Si se omite `count` (`undefined`), `repeat()` devuelve `\"\"`.",
  },
  {
    code: 'let s = "*";\ns.repeat(4);\nconsole.log(s);',
    question: "⚠️ Caso trampa: se llama `s.repeat(4)` sin reasignar `s`. ¿Qué imprime `console.log(s)`?",
    hint: "Los strings son inmutables.",
    options: [
      { text: '"*"', correct: true, feedback: "✅ Los strings son inmutables: s sigue siendo \"*\"." },
      { text: '"****"', correct: false, feedback: "❌ s no fue reasignado." },
      { text: "undefined", correct: false, feedback: "❌ s conserva su valor \"*\"." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`repeat()` retorna un nuevo string y no muta el original.",
  },
  {
    code: 'console.log("".repeat(100));',
    question: "¿Qué devuelve `\"\".repeat(100)` al repetir una cadena vacía 100 veces?",
    hint: "Repetir un string vacío cualquier cantidad válida de veces sigue dando \"\".",
    options: [
      { text: '""', correct: true, feedback: "✅ Repetir \"\" 100 veces devuelve \"\"." },
      { text: '" ".repeat(100)', correct: false, feedback: "❌ Una cadena vacía no tiene espacios." },
      { text: "RangeError", correct: false, feedback: "❌ 100 es un entero no negativo válido." },
      { text: "100", correct: false, feedback: "❌ Retorna un string vacío." },
    ],
    explanation: "Si el string original está vacío, `repeat()` devuelve `\"\"` para cualquier `count` válido.",
  },
  {
    code: 'console.log("-".repeat(5).length);',
    question: "¿Qué imprime `\"-\".repeat(5).length`?",
    hint: "\"-\".repeat(5) tiene 5 caracteres (\"-----\").",
    options: [
      { text: "5", correct: true, feedback: "✅ \"-----\" tiene longitud 5." },
      { text: "1", correct: false, feedback: "❌ Tiene 5 guiones, no 1." },
      { text: "6", correct: false, feedback: "❌ Cada guion mide 1 carácter." },
      { text: "TypeError", correct: false, feedback: "❌ repeat() retorna un string, que tiene propiedad length." },
    ],
    explanation: "La longitud resultante es `str.length * count` (`1 * 5 = 5`).",
  },
  {
    code: 'console.log("a".repeat(-0.5));',
    question: "⚠️ Caso trampa: `count` es `-0.5`. ¿Qué ocurre?",
    hint: "Al truncar -0.5 hacia cero queda -0 (que en JavaScript es igual a 0).",
    options: [
      { text: '""', correct: true, feedback: "✅ Math.trunc(-0.5) es -0, equivalente a 0 repeticiones, por lo que devuelve \"\"." },
      { text: "RangeError", correct: false, feedback: "❌ -0 no es menor que 0 en comparación numérica (-0 < 0 es false)." },
      { text: '"a"', correct: false, feedback: "❌ 0 repeticiones retornan \"\"." },
      { text: "NaN", correct: false, feedback: "❌ Devuelve \"\"." },
    ],
    explanation: "Como `Math.trunc(-0.5)` da `-0` (no `< 0`), `repeat()` devuelve `\"\"`.",
  },
  {
    code: 'console.log("0".repeat(3) + "7");',
    question: "¿Qué imprime `\"0\".repeat(3) + \"7\"`?",
    hint: "\"0\".repeat(3) produce \"000\", y al concatenar \"7\" queda \"0007\".",
    options: [
      { text: '"0007"', correct: true, feedback: "✅ \"000\" + \"7\" → \"0007\"." },
      { text: '"00007"', correct: false, feedback: "❌ Son tres '0' seguidos de '7'." },
      { text: "7", correct: false, feedback: "❌ Concatena strings, por lo que devuelve \"0007\"." },
      { text: '"7000"', correct: false, feedback: "❌ \"7\" va al final." },
    ],
    explanation: "`\"0\".repeat(3)` genera tres ceros que luego se concatenan con `\"7\"`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.repeat(): repeticiones, count = 0, truncado decimal, inmutabilidad y RangeError." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo se valida count y recordá que repeat() no muta el string original." };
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
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : "#f87171" }} />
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
        <div className="perfect-banner"><Trophy size={24} /> ¡Perfecto! Sin errores. 🎯</div>
      )}
      <button className="game-over-restart" onClick={onRestart}><RotateCcw size={16} /> Volver a jugar</button>
    </motion.div>
  );
}

function RepeatChallenge() {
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
    if (current === CHALLENGES.length - 1) { setFinished(true); return; }
    setCurrent((c) => c + 1); setSelected(null); setAnswered(false); setShowHint(false);
  };
  const restart = () => {
    setCurrent(0); setSelected(null); setAnswered(false); setAnswers({}); setShowHint(false); setFinished(false);
  };

  if (finished) return <GameOverScreen answers={answers} onRestart={restart} />;

  const correctCount = Object.values(answers).filter((a) => a.correct).length;

  return (
    <div className="challenge">
      <div className="challenge-header">
        <span className="challenge-counter">Reto {current + 1} / {CHALLENGES.length}</span>
        <div className="challenge-progress">
          {Object.keys(answers).length > 0 && <span className="challenge-score">✓ {correctCount} / {Object.keys(answers).length}</span>}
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
            <motion.div className="hint-box" initial={{ opacity: 0, height: 0 }} animate={{ opacity: 1, height: "auto" }} exit={{ opacity: 0, height: 0 }}>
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
  repeat: {
    emoji: "🔁",
    title: "repeat()",
    desc: "repite la cadena count veces",
    color: "#fbbf24",
    code: 'console.log("ha".repeat(3)); // "hahaha"',
    role: "Centro de esta página: construye y devuelve un nuevo string repitiendo el string original count veces, sin mutarlo.",
    extremo: "REPETICIÓN DE STRING",
    accion: "DUPLICA COUNT VECES",
    retorno: "string",
    muta: "NO (strings inmutables)",
    costo: "O(n * count)",
  },
  padStart: {
    emoji: "⬅️",
    title: "padStart()",
    desc: "rellena al inicio hasta targetLength",
    color: "#4ade80",
    code: 'console.log("5".padStart(3, "0")); // "005"',
    role: "Relleno por longitud objetivo al comienzo: calcula cuántos caracteres faltan y repite padString al inicio.",
    extremo: "RELLENO INICIAL",
    accion: "PREFIJA HASTA TARGET",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
  padEnd: {
    emoji: "➡️",
    title: "padEnd()",
    desc: "rellena al final hasta targetLength",
    color: "#38bdf8",
    code: 'console.log("ID".padEnd(5, ".")); // "ID..."',
    role: "Relleno por longitud objetivo al final: completa hasta targetLength agregando padString al final.",
    extremo: "RELLENO FINAL",
    accion: "SUFIJA HASTA TARGET",
    retorno: "string",
    muta: "NO",
    costo: "O(targetLength)",
  },
  trim: {
    emoji: "✂️",
    title: "trim()",
    desc: "quita espacios en ambos extremos",
    color: "#c084fc",
    code: 'console.log("  texto  ".trim()); // "texto"',
    role: "Operación opuesta en longitud: recorta espacios en blanco de los extremos en vez de añadir caracteres.",
    extremo: "LIMPIEZA DE BORDES",
    accion: "RECORTA EXTREMOS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function RepeatConceptMap() {
  const [selected, setSelected] = useState("repeat");

  const positions = {
    repeat: { x: 330, y: 170 },
    padStart: { x: 40, y: 20 },
    padEnd: { x: 620, y: 20 },
    trim: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "repeatConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ps", target: "padStart", sh: "l", th: "b", label: "conteo fijo vs longitud objetivo", color: "#4ade80", animated: true },
    { id: "e-pe", target: "padEnd", sh: "r", th: "b", label: "conteo fijo vs longitud objetivo", color: "#38bdf8" },
    { id: "e-tr", target: "trim", sh: "b", th: "t", label: "agrega copias vs quita bordes", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "repeat",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "repeat" || selected === e.target ? 2.2 : 1.2,
      strokeDasharray: e.dashed ? "6 4" : undefined,
    },
    labelStyle: { fill: e.color, fontSize: 11 },
    labelBgStyle: { fill: "#191919" },
  }));

  const info = CONCEPTS[selected];

  return (
    <div className="pop-concept">
      <div className="px-picker">
        <span className="px-picker-label">Elegí un concepto:</span>
        {Object.entries(CONCEPTS).map(([id, c]) => (
          <button
            key={id}
            className={`px-pick ${selected === id ? "on" : ""}`}
            style={{ "--c": c.color }}
            onClick={() => setSelected(id)}
          >
            {c.emoji} {c.title}
          </button>
        ))}
      </div>

      <div className="pop-concept-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.15 }}
          onInit={refit}
          colorMode="dark"
          nodesDraggable={false}
          nodesConnectable={false}
          zoomOnScroll={false}
          onNodeClick={(_, node) => setSelected(node.id)}
          proOptions={{ hideAttribution: true }}
        >
          <Background color="#2f2f2f" gap={20} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      <div className="pop-detail">
        <div className="pop-detail-header">
          <span className="pop-detail-emoji">{info.emoji}</span>
          <div>
            <h3 className="pop-detail-title">{info.title}</h3>
            <p className="pop-detail-sub">{info.desc}</p>
          </div>
        </div>
        <p className="pop-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />
        <div className="pop-meta-grid">
          {[
            ["Ámbito", info.extremo],
            ["Acción", info.accion],
            ["Retorno", info.retorno],
            ["Muta", info.muta],
            ["Costo", info.costo],
          ].map(([k, v]) => (
            <div key={k} className="pop-meta-item">
              <span className="pop-meta-label">{k}</span>
              <span className="pop-meta-value">{v}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:string-repeat") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-repeat", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.repeat() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringRepeatPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.repeat()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.repeat()</code> es un método de cadenas de texto que construye y devuelve un nuevo <code>String</code> que contiene el número especificado de copias de la cadena en la que se llamó, concatenadas entre sí, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es una operación de repetición inmutable: toma un texto base y un conteo (<code>count</code>), genera un nuevo string con ese patrón repetido y deja intacta la cadena original.
        </p>
        <CodeBlock code={'const separador = "-".repeat(10);\nconsole.log(separador); // "----------"\nconsole.log("-".repeat(0));  // ""'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Generar separadores visuales, líneas, indentaciones o bloques repetitivos en texto o consola.</li>
          <li>Construir patrones o máscaras de longitud proporcional a un conteo conocido.</li>
          <li>Crear cadenas repetidas de forma legible sin escribir bucles manuales de concatenación.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>repeat(count)</code> convierte <code>count</code> a número y lo trunca hacia cero. Si <code>count</code> es negativo o <code>Infinity</code>, lanza <code>RangeError</code>. Si es <code>0</code> (o <code>NaN</code> / <code>undefined</code>) o el string está vacío, devuelve <code>""</code>; en caso contrario, concatena el string <code>count</code> veces y retorna un nuevo string.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>count</code>: número entero que indica cuántas veces repetir la cadena. Si es decimal se trunca; si es negativo o <code>Infinity</code> lanza <code>RangeError</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>String</code> (nuevo string)</p>
            <p className="param-note">
              Devuelve una nueva cadena con las repeticiones concatenadas; nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Cambiá el string base o <code>count</code> (incluyendo <code>0</code>, decimales o negativos) para ver el resultado y los posibles errores.
        </p>
        <RepeatSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <RepeatExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <RepeatMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Crear líneas divisorias o sangrías rápidas</h4>
            <CodeBlock code={'const sangria = "  ".repeat(2);\nconsole.log(`${sangria}Item`); // "    Item"'} />
          </div>
          <div className="example-item">
            <h4>2. Repetir un patrón de caracteres</h4>
            <CodeBlock code={'console.log("ab".repeat(3)); // "ababab"'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar un count negativo</h4>
            <CodeBlock code={'// "a".repeat(-1); → RangeError: Invalid count value'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar count negativo o Infinity</strong>
              Valores menores que <code>0</code> o <code>Infinity</code> provocan un <code>RangeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que redondea decimales en vez de truncarlos</strong>
              <code>repeat(2.8)</code> trunca a <code>2</code> repeticiones, no redondea a <code>3</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que retorna un nuevo string</strong>
              El string original no se modifica; debés asignar o usar el valor retornado.
            </div>
          </div>
        </div>

        <RepeatChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Formateo de salidas en consola o tickets:</strong> generar bordes o separadores repetidos de ancho fijo.</li>
          <li><Briefcase size={14} /> <strong>Indentación o niveles jerárquicos:</strong> repetir espacios o prefijos según un nivel de profundidad.</li>
          <li><Briefcase size={14} /> <strong>Pruebas y datos de ejemplo:</strong> construir cadenas repetidas rápidamente para validar longitudes.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <RepeatConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>repeat()</code> es como <strong>usar un sello con una palabra o símbolo y estamparlo N veces seguidas en una hoja nueva</strong>: el sello original queda intacto.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/repeat" target="_blank" rel="noreferrer">
              String.prototype.repeat()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/padStart" target="_blank" rel="noreferrer">
              String.prototype.padStart()
            </a>
          </li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
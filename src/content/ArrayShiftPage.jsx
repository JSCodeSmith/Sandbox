import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Trash2, Plus, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css"; // reutiliza pop-return, pop-toggle, pop-detail, pop-meta, etc.
import "../components/ArrayPushExtras"; // px-picker, px-pick, px-selected-badge
import "./ArrayShiftPage.css";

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

const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   Nodos de React Flow
   ══════════════════════════════════════════════ */
function ShiftFlowNode({ data }) {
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

function ShiftConceptNode({ data }) {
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

const nodeTypes = { shiftFlow: ShiftFlowNode, shiftConcept: ShiftConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const START = ["🍎", "🍌", "🍇"];

function ShiftSimulator() {
  const nextId = useRef(START.length);
  const timers = useRef([]);
  const makeStart = () => START.map((v, i) => ({ id: i, v }));

  const [arr, setArr] = useState(makeStart);
  const [ret, setRet] = useState(null);
  const [retSeq, setRetSeq] = useState(0);
  const [calls, setCalls] = useState(0);
  const [moved, setMoved] = useState(null); // elementos desplazados en la última llamada
  const [phase, setPhase] = useState("idle"); // idle | extracting | mutated | empty
  const [input, setInput] = useState("🍓");

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "extracting";
  const first = arr.length ? arr[0] : null;

  const handleShift = () => {
    if (busy) return;

    if (arr.length === 0) {
      setRet({ value: undefined });
      setRetSeq((s) => s + 1);
      setCalls((c) => c + 1);
      setMoved(0);
      setPhase("empty");
      later(() => setPhase("idle"), 1500);
      return;
    }

    setPhase("extracting");
    later(() => {
      const removed = arr[0];
      setArr((prev) => prev.slice(1));
      setRet({ value: removed.v });
      setRetSeq((s) => s + 1);
      setCalls((c) => c + 1);
      setMoved(arr.length - 1);
      setPhase("mutated");
      later(() => setPhase("idle"), 900);
    }, 800);
  };

  const handlePush = () => {
    if (busy) return;
    const values = input.split(",").map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;
    setArr((prev) => [...prev, ...values.map((v) => ({ id: nextId.current++, v }))]);
    setInput("");
  };

  const emptyIt = () => { if (!busy) { setArr([]); setPhase("idle"); } };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    nextId.current = START.length;
    setArr(makeStart());
    setRet(null);
    setCalls(0);
    setMoved(null);
    setPhase("idle");
    setInput("🍓");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">Arreglo actual</div>
          <div className="sim-array pop-array">
            <AnimatePresence initial={false} mode="popLayout">
              {arr.map((item, i) => {
                const isFirst = i === 0;
                const leaving = isFirst && busy;
                const sliding = !isFirst && busy;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={`sim-cell ${isFirst ? "pop-candidate" : ""} ${leaving ? "pop-leaving" : ""} ${sliding ? "sh-sliding" : ""}`}
                    initial={{ opacity: 0, scale: 0.6, y: -12 }}
                    animate={
                      leaving ? { opacity: 0.9, y: -26, scale: 1.12, x: 0 }
                      : sliding ? { opacity: 1, y: 0, scale: 1, x: -10 }
                      : { opacity: 1, y: 0, scale: 1, x: 0 }
                    }
                    exit={{ opacity: 0, y: -64, scale: 0.7 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  >
                    {isFirst ? (
                      <span className="pop-candidate-tag">candidata a salir</span>
                    ) : (
                      <span className={`sh-move-tag ${busy ? "live" : ""}`}>← [{i}]→[{i - 1}]</span>
                    )}
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{item.v}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {arr.length === 0 && <span className="pop-empty-note">[ ] arreglo vacío</span>}
          </div>
          <div className="pop-candidate-line">
            {first ? (
              <>candidata: <code>arr[0]</code> → <strong>{first.v}</strong>
                {arr.length > 1 && <> · los otros {arr.length - 1} se desplazan una posición a la izquierda</>}</>
            ) : (
              <>No hay candidata: <code>shift()</code> retornará <code>undefined</code> y no mutará nada.</>
            )}
          </div>
        </div>

        <div className={`pop-return ${ret ? "has" : ""} ${phase === "empty" ? "is-empty" : ""}`}>
          <div className="pop-return-label">📤 Valor de retorno</div>
          <AnimatePresence mode="wait">
            <motion.div
              key={retSeq}
              className="pop-return-value"
              initial={{ opacity: 0, y: -18, scale: 0.6 }}
              animate={{ opacity: 1, y: 0, scale: 1 }}
              transition={{ type: "spring", stiffness: 320, damping: 22 }}
            >
              {ret ? fmt(ret.value) : "—"}
            </motion.div>
          </AnimatePresence>
          <div className="pop-return-type">{ret ? `typeof → ${typeof ret.value}` : "todavía no ejecutaste shift()"}</div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={handleShift} disabled={busy}><Play size={14} /> Ejecutar shift()</button>
          <button className="sim-btn-ghost" onClick={emptyIt} disabled={busy}><Trash2 size={14} /> Vaciar arreglo</button>
          <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
        </div>
        <div className="sim-controls pop-refill">
          <input
            className="sim-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePush()}
            placeholder="Rellenar con push(): valores separados por coma…"
          />
          <button className="sim-btn-ghost" onClick={handlePush} disabled={busy}><Plus size={14} /> push()</button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">arr.length</span>
          <motion.span key={arr.length} className="state-value" initial={{ scale: 1.4, color: "#f87171" }} animate={{ scale: 1, color: "#ffffff" }} transition={{ duration: 0.4 }}>
            {arr.length}
          </motion.span>
          <span className="state-desc">Disminuye en 1 con cada shift() (salvo si ya está vacío).</span>
        </div>
        <div className="state-card">
          <span className="state-label">último retorno</span>
          <span className="state-value accent">{ret ? fmt(ret.value) : "—"}</span>
          <span className="state-desc">Es el <strong>elemento</strong> que estaba en el índice 0.</span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas shift()</span>
          <span className="state-value">{calls}</span>
          <span className="state-desc">Incluye las llamadas sobre arreglo vacío.</span>
        </div>
        <div className="state-card">
          <span className="state-label">elementos desplazados</span>
          <span className="state-value">{moved === null ? "—" : moved}</span>
          <span className="state-desc">Cuántos elementos cambiaron de índice en la última llamada (length - 1).</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge pop-${phase}`}>
            {phase === "extracting" && "🟡 DESPLAZANDO"}
            {phase === "mutated" && "🟢 MUTADO"}
            {phase === "empty" && "🔴 VACÍO · sin mutación"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "extracting" && "Sale arr[0] y el resto se corre a la izquierda."}
            {phase === "mutated" && "Los índices quedaron reajustados."}
            {phase === "empty" && "No había nada que quitar: retorna undefined."}
            {phase === "idle" && "Sin cambios recientes."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar", line: "if (this.length === 0) return undefined;" },
  { tag: "paso 2 · capturar", line: "const first = this[0];" },
  { tag: "paso 3 · desplazar", line: "for (let i = 1; i < len; i++) this[i - 1] = this[i];\nthis.length = this.length - 1;" },
  { tag: "paso 4 · entregar", line: "return first;" },
];

function ShiftExecutionFlow() {
  const [mode, setMode] = useState("full");
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const full = mode === "full";
  const path = full ? ["s1", "s2", "s3", "s4", "outs"] : ["s1", "empty"];
  const lastStep = path.length - 1;
  const lineFor = full ? [0, 1, 2, 3, 3] : [0, 0];

  const reset = () => { setStep(-1); setRunning(false); };
  const changeMode = (m) => { setMode(m); reset(); };
  const run = () => { setStep(0); setRunning(true); };

  useEffect(() => {
    if (!running) return;
    if (step >= lastStep) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(t);
  }, [step, running, lastStep]);

  const keyOf = (id) => (id === "outArr" || id === "outVal" ? "outs" : id);
  const stateOf = (id) => {
    const idx = path.indexOf(keyOf(id));
    if (idx === -1) return "idle skipped";
    if (step === -1) return "idle";
    if (step === idx) return "active";
    if (step > idx) return "done";
    return "idle";
  };

  const nodes = [
    { id: "s1", type: "shiftFlow", position: { x: 140, y: 0 }, data: { tag: "1 · VERIFICAR", title: "length === 0 ?", desc: full ? "length = 3 → NO es vacío" : "length = 0 → SÍ es vacío", color: "#4a9eff", state: stateOf("s1") } },
    { id: "empty", type: "shiftFlow", position: { x: 0, y: 150 }, data: { tag: "SÍ · CASO BORDE", title: "return undefined", desc: "no muta · length sigue en 0", color: "#f87171", state: stateOf("empty") } },
    { id: "s2", type: "shiftFlow", position: { x: 270, y: 150 }, data: { tag: "2 · CAPTURAR", title: "first = a[0]", desc: 'first = "🍎" (guardado temporal)', color: "#a78bfa", state: stateOf("s2") } },
    { id: "s3", type: "shiftFlow", position: { x: 270, y: 290 }, data: { tag: "3 · DESPLAZAR", title: "a[i-1] = a[i]", desc: "[1]→[0], [2]→[1] · length 3 → 2", color: "#fbbf24", state: stateOf("s3") } },
    { id: "s4", type: "shiftFlow", position: { x: 270, y: 430 }, data: { tag: "4 · ENTREGAR", title: "doble salida", desc: "mutación + retorno", color: "#4ade80", state: stateOf("s4") } },
    { id: "outArr", type: "shiftFlow", position: { x: 110, y: 575 }, data: { tag: "SALIDA A · MUTACIÓN", title: "a = [🍌, 🍇]", desc: "índices reajustados", color: "#fbbf24", state: stateOf("outArr") } },
    { id: "outVal", type: "shiftFlow", position: { x: 380, y: 575 }, data: { tag: "SALIDA B · RETORNO", title: 'return "🍎"', desc: "el elemento extraído", color: "#4ade80", state: stateOf("outVal") } },
  ];

  const edgeDefs = [["s1", "empty", "sí"], ["s1", "s2", "no"], ["s2", "s3"], ["s3", "s4"], ["s4", "outArr"], ["s4", "outVal"]];
  const edges = edgeDefs.map(([s, t, label]) => {
    const idx = path.indexOf(keyOf(t));
    const onPath = idx !== -1;
    const act = onPath && step === idx;
    const done = onPath && step > idx;
    return {
      id: `e-${s}-${t}`, source: s, target: t, label, animated: act,
      style: { stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4, opacity: onPath ? 1 : 0.3 },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 }, labelBgStyle: { fill: "#191919" },
    };
  });

  const activeLine = step >= 0 ? lineFor[step] : -1;
  const finished = step === lastStep && !running;

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <div className="pop-toggle">
          <button className={full ? "on" : ""} onClick={() => changeMode("full")} disabled={running}>arr = [🍎, 🍌, 🍇]</button>
          <button className={!full ? "on" : ""} onClick={() => changeMode("empty")} disabled={running}>arr = [ ] (vacío)</button>
        </div>
        <button className="sim-btn-primary" onClick={run} disabled={running}><Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}</button>
        <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de shift()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && full && '✅ retorno = "🍎" · arr = [🍌, 🍇] · length 3 → 2'}
            {finished && !full && "✅ retorno = undefined · arr sigue en [ ] · sin mutación"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN
   ══════════════════════════════════════════════ */
function ShiftMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = ["🍎", "🍌", "🍇"];
  const after = ["🍌", "🍇"];
  const done = phase === "done";
  const shown = done ? after : before;

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1300));
  };
  const reset = () => { timers.current.forEach(clearTimeout); setPhase("idle"); };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Mutando…" : "Mutar con shift()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo original</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className={`mut-cell mut-cell-frozen ${i === 0 ? "pop-mut-candidate" : ""}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item}</span>
              </div>
            ))}
          </div>
          <div className="mut-meta"><span className="mut-meta-label">length</span><span className="mut-meta-value">3</span></div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">shift()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>{done ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}</span>
            <span className="mut-side-title">salida A · arreglo mutado (índices reajustados)</span>
          </div>
          <div className="mut-array-row">
            <AnimatePresence initial={false} mode="popLayout">
              {shown.map((item, i) => (
                <motion.div
                  key={item}
                  layout
                  className="mut-cell mut-cell-frozen"
                  initial={false}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.3, y: -30 }}
                  transition={{ type: "spring", stiffness: 320, damping: 22 }}
                >
                  <span className="mut-cell-index">{i}</span>
                  <span className="mut-cell-value">{item}</span>
                  {done && <span className="sh-was">antes [{i + 1}]</span>}
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span key={shown.length} className="mut-meta-value green" initial={{ scale: 1.5 }} animate={{ scale: 1 }}>{shown.length}</motion.span>
          </div>

          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · elemento extraído (retorno)</span>
            <motion.span key={phase} className="pop-extracted-value" initial={{ opacity: 0, scale: 0.4 }} animate={{ opacity: done ? 1 : 0.3, scale: 1 }}>
              {done ? '"🍎"' : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">↔️</span>
          <div>
            <strong>Reindexado: [1]→[0] y [2]→[1]</strong>
            <p>Al salir arr[0], cada elemento restante cambia de índice. Por eso <code>shift()</code> cuesta más que <code>pop()</code> en arreglos grandes.</p>
          </div>
        </div>
        <div className={`mut-annotation ${done ? "visible" : ""}`}>
          <span className="mut-annotation-icon">↩️</span>
          <div>
            <strong>Retorno: el elemento, no el arreglo</strong>
            <p>Quien llama recibe <code>"🍎"</code>. El arreglo sigue en la misma variable, ahora con length 2.</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Mutar con shift() para ver las dos salidas."}
        {phase === "running" && "⚙️ Quitando arr[0] y corriendo el resto a la izquierda…"}
        {phase === "done" && '✅ Mutación completa · length 3 → 2 · retorno = "🍎"'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const a = [1, 2, 3];\nconst r = a.shift();`,
    question: "¿Cuál es el estado final de a y r?",
    hint: "shift() muta el arreglo quitando el elemento del índice 0 y retorna ese elemento.",
    options: [
      { text: "a = [2, 3]   ·   r = 1", correct: true, feedback: "✅ Sale el primero y se retorna." },
      { text: "a = [1, 2]   ·   r = 3", correct: false, feedback: "❌ Eso sería pop(), que trabaja al final." },
      { text: "a = [2, 3]   ·   r = [2, 3]", correct: false, feedback: "❌ r no es el arreglo; es el elemento eliminado." },
      { text: "a = [1, 2, 3]   ·   r = 1", correct: false, feedback: "❌ shift() SÍ muta el arreglo." },
    ],
    explanation: "shift() elimina arr[0], lo devuelve y reduce length en 1.",
  },
  {
    code: `const a = [1, 2, 3];\nconst nuevo = a.shift();`,
    question: "¿Qué contiene `nuevo`?",
    hint: "¿Retorna el arreglo sin el primero, o solo el elemento que salió?",
    options: [
      { text: "1", correct: true, feedback: "✅ nuevo guarda solo el elemento eliminado." },
      { text: "[2, 3]", correct: false, feedback: "❌ Ese es el arreglo mutado, pero shift() no lo retorna." },
      { text: "2", correct: false, feedback: "❌ 2 es el nuevo primer elemento, no el que salió." },
      { text: "undefined", correct: false, feedback: "❌ Solo retorna undefined si el arreglo estaba vacío." },
    ],
    explanation: "shift() retorna el elemento eliminado. El arreglo mutado sigue en `a`.",
  },
  {
    code: `const a = [1, 2, 3, 4];\na.shift(2);`,
    question: "¿Cómo queda a?",
    hint: "shift() no recibe parámetros: cualquier argumento se ignora.",
    options: [
      { text: "[2, 3, 4]", correct: true, feedback: "✅ El 2 se ignora y siempre se elimina el índice 0." },
      { text: "[1, 2, 4]", correct: false, feedback: "❌ shift() no elimina por índice. Para eso existe splice(2, 1)." },
      { text: "Se lanza un TypeError", correct: false, feedback: "❌ Los argumentos sobrantes se ignoran sin error." },
      { text: "[3, 4]", correct: false, feedback: "❌ Solo se elimina un elemento por llamada." },
    ],
    explanation: "Para quitar un índice arbitrario usá `splice(indice, 1)`.",
  },
  {
    code: `const a = [];\nconst r = a.shift();\nconsole.log(r, a.length);`,
    question: "¿Qué imprime?",
    hint: "Con length === 0 no hay elemento en el índice 0. ¿Error o valor especial?",
    options: [
      { text: "undefined 0", correct: true, feedback: "✅ Sobre un arreglo vacío retorna undefined y no muta." },
      { text: "TypeError", correct: false, feedback: "❌ No lanza error." },
      { text: "null 0", correct: false, feedback: "❌ Retorna undefined, no null." },
      { text: "undefined -1", correct: false, feedback: "❌ length nunca baja de 0." },
    ],
    explanation: "Caso borde: `[].shift()` → undefined y length se mantiene en 0.",
  },
  {
    code: `const a = ["A", "B", "C"];\nconst i = a.indexOf("C");\na.shift();\nconsole.log(a[i]);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "i vale 2. Después de shift(), ¿cuántos elementos tiene a y qué hay en el índice 2?",
    options: [
      { text: "undefined", correct: true, feedback: "✅ a = [\"B\", \"C\"]: el índice 2 ya no existe. \"C\" ahora está en el 1." },
      { text: '"C"', correct: false, feedback: "❌ Los índices se reajustaron: \"C\" pasó del 2 al 1." },
      { text: '"B"', correct: false, feedback: "❌ \"B\" está en el índice 0 tras el shift." },
      { text: "TypeError", correct: false, feedback: "❌ Leer un índice inexistente retorna undefined." },
    ],
    explanation: "Tras shift() todos los índices bajan en 1. No reutilices índices guardados antes.",
  },
  {
    code: `const a = [2, 3];\nconst n = a.unshift(1);\nconst m = a.shift();`,
    question: "¿Cuánto valen n, m y a?",
    hint: "unshift() retorna el nuevo length; shift() retorna el elemento eliminado. Seguí el arreglo paso a paso.",
    options: [
      { text: "n = 3   ·   m = 1   ·   a = [2, 3]", correct: true, feedback: "✅ unshift → length (3); shift → elemento (1)." },
      { text: "n = 1   ·   m = 3   ·   a = [2, 3]", correct: false, feedback: "❌ Invertiste los retornos." },
      { text: "n = 3   ·   m = 3   ·   a = [1, 2]", correct: false, feedback: "❌ shift() quita el primero (1), no el último." },
      { text: "n = 3   ·   m = 1   ·   a = [1, 2, 3]", correct: false, feedback: "❌ shift() mutó: el 1 ya no está." },
    ],
    explanation: "unshift y shift son opuestos: uno agrega y retorna length; el otro quita y retorna el elemento.",
  },
  {
    code: `const a = [1, 2, 3];\nconst b = a.slice(1);`,
    question: "¿Cómo quedan a y b?",
    hint: "slice() no muta: devuelve una copia desde el índice indicado.",
    options: [
      { text: "a = [1, 2, 3]   ·   b = [2, 3]", correct: true, feedback: "✅ slice(1) es la alternativa inmutable a shift()." },
      { text: "a = [2, 3]   ·   b = [2, 3]", correct: false, feedback: "❌ slice() nunca modifica el original." },
      { text: "a = [2, 3]   ·   b = 1", correct: false, feedback: "❌ Eso describe shift(), no slice()." },
      { text: "a = [1, 2, 3]   ·   b = [1]", correct: false, feedback: "❌ slice(1) empieza en el índice 1." },
    ],
    explanation: "`arr.slice(1)` obtiene una copia sin el primer elemento, sin tocar arr.",
  },
  {
    code: `let a = [1, 2, 3];\na = a.shift();\nconsole.log(a);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "shift() retorna el elemento eliminado. Si lo reasignás a `a`, el arreglo se pierde.",
    options: [
      { text: "1", correct: true, feedback: "✅ a ahora es el número 1; perdiste el arreglo." },
      { text: "[2, 3]", correct: false, feedback: "❌ Ese era el arreglo mutado, pero lo sobrescribiste." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ shift() mutó antes de la reasignación." },
      { text: "undefined", correct: false, feedback: "❌ El arreglo no estaba vacío." },
    ],
    explanation: "Usá `a.shift()` sin reasignar, o `const primero = a.shift()`.",
  },
  {
    code: `const a = [1, 2, 3];\nfor (let i = 0; i < a.length; i++) {\n  a.shift();\n}\nconsole.log(a);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "a.length cambia en cada vuelta mientras i sube. Simulá: i=0 → ¿cuánto vale length? i=1 → ¿y ahora?",
    options: [
      { text: "[3]", correct: true, feedback: "✅ i=0: [2,3]; i=1: [3]; i=2: 2 < 1 es falso y el loop termina." },
      { text: "[]", correct: false, feedback: "❌ El loop se corta antes de vaciar el arreglo." },
      { text: "[2, 3]", correct: false, feedback: "❌ Hay dos vueltas, no una." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Cada shift() muta el arreglo." },
    ],
    explanation: "Para vaciar usá `while (a.length) { a.shift(); }`: no mezcles un índice fijo con un length que cambia.",
  },
  {
    code: `const q = [];\nq.push("A"); q.push("B"); q.push("C");\nconst x = q.shift();\nconst y = q.pop();`,
    question: "¿Cuánto valen x, y y q? (cola vs. pila)",
    hint: "shift() saca el primero que entró (FIFO); pop() saca el último (LIFO).",
    options: [
      { text: 'x = "A"   ·   y = "C"   ·   q = ["B"]', correct: true, feedback: "✅ shift saca A (el primero), pop saca C (el último)." },
      { text: 'x = "C"   ·   y = "A"   ·   q = ["B"]', correct: false, feedback: "❌ Invertiste shift y pop." },
      { text: 'x = "A"   ·   y = "B"   ·   q = ["C"]', correct: false, feedback: "❌ pop() saca el último, que es C." },
      { text: 'x = "A"   ·   y = "C"   ·   q = ["A", "B", "C"]', correct: false, feedback: "❌ Ambos métodos mutan q." },
    ],
    explanation: "push + shift = cola (FIFO). push + pop = pila (LIFO).",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás shift(): retorno, reindexado y casos borde sin una falla." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos detalles que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Entendés lo esencial. Repasá los errores marcados." };
  if (p >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Tenés la base. Releé los errores comunes y volvé al simulador." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Releé la definición, jugá con el simulador y reintentá." };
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
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171" }} />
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

function ShiftChallenge() {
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
            <button key={i} className={`challenge-option ${selected === i ? "selected" : ""} ${isCorrect ? "correct" : ""} ${isWrongPick ? "wrong" : ""}`} onClick={() => handleAnswer(i)} disabled={answered}>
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
            <div className={`feedback-badge ${picked.correct ? "ok" : "bad"}`}>{picked.correct ? "✅ ¡Correcto!" : "❌ No exactamente"}</div>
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
  shift: {
    emoji: "⬅️", title: "shift()", desc: "quita del INICIO", color: "#4ade80",
    code: `const a = [1, 2, 3];\nconst r = a.shift();\n// a = [2, 3]\n// r = 1`,
    role: "Es el centro de esta página: elimina el elemento del índice 0, lo retorna y reindexa el resto.",
    extremo: "INICIO", accion: "QUITA", retorno: "elemento removido", muta: "SÍ", costo: "O(n)",
  },
  unshift: {
    emoji: "➡️", title: "unshift()", desc: "agrega al INICIO", color: "#a78bfa",
    code: `const a = [2, 3];\nconst r = a.unshift(1);\n// a = [1, 2, 3]\n// r = 3  (nuevo length)`,
    role: "Par opuesto: unshift() agrega al inicio y desplaza a la derecha; shift() quita del inicio y desplaza a la izquierda.",
    extremo: "INICIO", accion: "AGREGA", retorno: "nuevo length (number)", muta: "SÍ", costo: "O(n)",
  },
  pop: {
    emoji: "➖", title: "pop()", desc: "quita del FINAL", color: "#fbbf24",
    code: `const a = [1, 2, 3];\nconst r = a.pop();\n// a = [1, 2]\n// r = 3`,
    role: "Contraste: ambos retornan el elemento eliminado, pero pop() actúa al final sin reindexar, mientras shift() actúa al inicio y reindexa todo el arreglo (mayor costo en arreglos grandes).",
    extremo: "FINAL", accion: "QUITA", retorno: "elemento removido", muta: "SÍ", costo: "O(1)",
  },
  slice: {
    emoji: "🧊", title: "slice(1)", desc: "copia sin el primero", color: "#4a9eff",
    code: `const a = [1, 2, 3];\nconst b = a.slice(1);\n// a = [1, 2, 3]  (intacto)\n// b = [2, 3]`,
    role: "Alternativa inmutable: devuelve un nuevo arreglo sin el primer elemento, sin mutar arr. Útil con estado de React/Redux.",
    extremo: "INICIO", accion: "COPIA", retorno: "nuevo arreglo", muta: "NO", costo: "O(n)",
  },
  queue: {
    emoji: "🚶", title: "Cola (FIFO)", desc: "push() + shift()", color: "#f472b6",
    code: `const cola = [];\ncola.push("A");\ncola.push("B");\ncola.shift(); // "A"  (el primero en entrar, el primero en salir)`,
    role: "Combinar push() (al final) con shift() (al inicio) convierte un arreglo en una cola: el primero en entrar es el primero en salir.",
    extremo: "FINAL + INICIO", accion: "AGREGA + QUITA", retorno: "length / elemento", muta: "SÍ", costo: "O(n) por shift",
  },
};

function ShiftConceptMap() {
  const [selected, setSelected] = useState("shift");

  const positions = {
    shift: { x: 330, y: 170 },
    unshift: { x: 30, y: 10 },
    pop: { x: 630, y: 10 },
    slice: { x: 30, y: 330 },
    queue: { x: 630, y: 330 },
  };
  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id, type: "shiftConcept", position: positions[id], width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const defs = [
    { id: "e-unshift", target: "unshift", sh: "l", th: "b", label: "par opuesto · desplaza a la derecha", color: "#a78bfa", animated: true },
    { id: "e-pop", target: "pop", sh: "r", th: "b", label: "contraste · sin reindexar", color: "#fbbf24" },
    { id: "e-slice", target: "slice", sh: "l", th: "t", label: "inmutable · sin mutar", color: "#4ade80", dashed: true },
    { id: "e-queue", target: "queue", sh: "r", th: "t", label: "push + shift = FIFO", color: "#f472b6" },
  ];
  const edges = defs.map((e) => {
    const related = selected === "shift" || selected === e.target;
    return {
      id: e.id, source: "shift", target: e.target, sourceHandle: e.sh, targetHandle: e.th,
      label: e.label, animated: !!e.animated,
      style: { stroke: e.color, strokeWidth: related ? 2.2 : 1.2, opacity: related ? 1 : 0.4, strokeDasharray: e.dashed ? "6 4" : undefined },
      ...lbl(e.color),
    };
  });

  const info = CONCEPTS[selected];

  return (
    <div className="pop-concept">
      <div className="px-picker">
        <span className="px-picker-label">Elegí un concepto:</span>
        {Object.entries(CONCEPTS).map(([id, c]) => (
          <button key={id} className={`px-pick ${selected === id ? "on" : ""}`} style={{ "--c": c.color }} onClick={() => setSelected(id)}>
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
          {[["Extremo", info.extremo], ["Acción", info.accion], ["Retorno", info.retorno], ["Muta", info.muta], ["Costo", info.costo]].map(([k, v]) => (
            <div key={k} className="pop-meta-item">
              <span className="pop-meta-label">{k}</span>
              <span className="pop-meta-value">{v}</span>
            </div>
          ))}
        </div>
        <p className="pop-detail-hint">👆 Elegí un concepto con los botones o haciendo clic en un nodo del mapa.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-shift") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-shift", v); };
  return <textarea className="notes-area" value={note} onChange={(e) => save(e.target.value)} placeholder="Escribe tus notas, dudas o ideas aquí…" rows={6} />;
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayShiftPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">⬅️</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">shift()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p><code>Array.prototype.shift()</code> es un método <strong>mutador</strong> que elimina el <strong>primer</strong> elemento (índice 0) de un arreglo y lo devuelve. Los elementos restantes se desplazan una posición hacia la izquierda y el <code>length</code> disminuye en 1. Si el arreglo está vacío, retorna <code>undefined</code>.</p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>Es el opuesto de <code>unshift()</code> y el equivalente de <code>pop()</code> pero en el inicio. Modifica el arreglo <em>en sitio</em> (in-place) y su valor de retorno no es el arreglo, sino <strong>el elemento que acaba de salir</strong>, de cualquier tipo.</p>
        <CodeBlock code={`const arr = [1, 2, 3];\nconst result = arr.shift();\n// arr    → [2, 3]\n// result → 1`} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Quitar y obtener el primer elemento de una lista en una sola operación.</li>
          <li>Implementar estructuras tipo <strong>cola</strong> (FIFO) junto a <code>push()</code>.</li>
          <li>Procesar elementos en el orden en que llegaron.</li>
          <li>Descartar un encabezado o el primer valor de una secuencia.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>JavaScript verifica si <code>length</code> es 0. Si no lo es, guarda el valor de <code>arr[0]</code>, mueve cada elemento del índice <code>i</code> al <code>i - 1</code>, reduce <code>length</code> en 1 y devuelve el valor guardado. Como <strong>reindexa todos los elementos restantes</strong>, es más costoso que <code>pop()</code> en arreglos grandes (conceptualmente <code>O(n)</code>).</p>
        <CodeBlock code={`const a = ["🍎", "🍌", "🍇"];\nconst r = a.shift();\n// first = a[0] = "🍎"\n// a[0] = a[1], a[1] = a[2]\n// a.length = 2\n// return "🍎"`} />
      </Section>

      <Section emoji="🎛️" title="Parámetros y retorno">
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>Ninguno</code> — <code>arr.shift()</code></p>
            <p className="param-note">Cualquier argumento pasado se <strong>ignora</strong> sin lanzar error.</p>
          </div>
          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>any | undefined</code></p>
            <p className="param-note">El elemento eliminado del índice 0 (cualquier tipo de dato) o <code>undefined</code> si <code>arr.length === 0</code>.</p>
          </div>
        </div>
      </Section>

      <Section emoji="🧪" title="Simulador visual de arreglo + Simulador de estado">
        <p className="muted">La celda <code>[0]</code> aparece como <strong>candidata a salir</strong> y las demás muestran su desplazamiento hacia la izquierda (<code>[1]→[0]</code>, <code>[2]→[1]</code>). Presioná <strong>Ejecutar shift()</strong> para ver la salida, el reajuste de índices y el valor en el contenedor de retorno. Usá <strong>Vaciar arreglo</strong> para probar <code>[] → undefined</code>.</p>
        <ShiftSimulator />
      </Section>

      <Section emoji="🎬" title="Diagrama de secuencia — pasos de ejecución, entrada/salida y retorno">
        <p className="muted">Elegí un caso y presioná <strong>▶ Ejecutar</strong>. Se ilumina el camino real: verificar si está vacío, capturar <code>arr[0]</code>, desplazar cada elemento de <code>i</code> a <code>i - 1</code> y entregar la <strong>doble salida</strong>.</p>
        <ShiftExecutionFlow />
      </Section>

      <Section emoji="🎞️" title="Diagrama de mutación — arreglo reindexado vs. elemento extraído">
        <p className="muted">Comparación <strong>ANTES</strong> y <strong>DESPUÉS</strong>. Fijate cómo cada elemento restante recibe un índice nuevo (<em>antes [1] → ahora [0]</em>).</p>
        <ShiftMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item"><h4>1. Quitar el primer elemento</h4><CodeBlock code={`const a = [1, 2, 3];\na.shift();        // → 1,  a = [2, 3]`} /></div>
          <div className="example-item"><h4>2. Guardar el elemento eliminado</h4><CodeBlock code={`const a = ["x", "y"];\nconst primero = a.shift(); // primero = "x"`} /></div>
          <div className="example-item"><h4>3. Sobre un arreglo vacío</h4><CodeBlock code={`const a = [];\nconst r = a.shift(); // r = undefined, a.length = 0`} /></div>
          <div className="example-item"><h4>4. Los argumentos se ignoran</h4><CodeBlock code={`const a = [1, 2, 3];\na.shift(2);       // → 1 (no elimina el índice 2)\n// a = [2, 3]`} /></div>
          <div className="example-item"><h4>5. Los índices se reajustan</h4><CodeBlock code={`const a = ["A", "B", "C"];\na.shift();\nconsole.log(a[0]); // "B"  (antes era a[1])\nconsole.log(a[2]); // undefined`} /></div>
          <div className="example-item"><h4>6. Vaciar con un loop seguro</h4><CodeBlock code={`const a = [1, 2, 3];\nwhile (a.length) {\n  const x = a.shift();\n  console.log(x); // 1, 2, 3\n}`} /></div>
          <div className="example-item"><h4>7. Cola (FIFO)</h4><CodeBlock code={`const cola = [];\ncola.push("A");\ncola.push("B");\ncola.shift(); // "A"\ncola.shift(); // "B"`} /></div>
          <div className="example-item"><h4>8. Validar antes de usar el resultado</h4><CodeBlock code={`const tareas = [];\nconst t = tareas.shift();\nif (t !== undefined) {\n  console.log(t.nombre);\n}`} /></div>
          <div className="example-item"><h4>9. Alternativa inmutable</h4><CodeBlock code={`const a = [1, 2, 3];\nconst sinPrimero = a.slice(1); // [2, 3]\n// a sigue siendo [1, 2, 3]`} /></div>
          <div className="example-item"><h4>⚠️ 10. Error clásico: reasignar</h4><CodeBlock code={`let a = [1, 2, 3];\na = a.shift(); // ❌ a ahora es 1\n// correcto:\na = [1, 2, 3];\na.shift();     // ✅ a = [2, 3]`} /></div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Guardar índices antiguos y asumir que siguen válidos</strong>Después de <code>shift()</code> todo se corre una posición: lo que estaba en <code>arr[2]</code> ahora está en <code>arr[1]</code>.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Creer que shift() devuelve el arreglo sin el primer elemento</strong><code>const nuevo = arr.shift()</code> guarda solo el elemento eliminado, no el arreglo.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Pasar un índice creyendo que borra esa posición</strong><code>arr.shift(2)</code> ignora el 2 y siempre elimina el índice 0. Para índices arbitrarios usá <code>splice()</code>.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>No validar arreglos vacíos</strong>Un <code>shift()</code> sobre <code>[]</code> retorna <code>undefined</code> y puede propagarse a operaciones posteriores: validá <code>arr.length</code> primero.</div></div>
        </div>
        <ShiftChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Cola (FIFO):</strong> turnos de atención, cola de impresión, mensajes pendientes.</li>
          <li><Briefcase size={14} /> <strong>Recorrido en anchura (BFS):</strong> sacar el siguiente nodo a visitar.</li>
          <li><Briefcase size={14} /> <strong>Procesar tareas en orden de llegada:</strong> consumir una lista desde el principio.</li>
          <li><Briefcase size={14} /> <strong>Quitar el encabezado:</strong> descartar la primera fila de un CSV o el primer argumento.</li>
          <li><Briefcase size={14} /> <strong>Parsers y tokens:</strong> consumir un token a la vez desde el inicio.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>shift()</code> se conecta con <code>unshift()</code> (par opuesto), <code>pop()</code> (contraste),
          <code>slice(1)</code> (versión inmutable) y la estructura <strong>cola FIFO</strong>.{" "}
          <strong>Elegí un concepto</strong> para ver sus detalles.
        </p>
        <ShiftConceptMap />
        <div className="map-notes">
          <p><strong>Par opuesto (unshift):</strong> unshift() agrega al inicio y desplaza a la derecha; shift() quita del inicio y desplaza a la izquierda.</p>
          <p><strong>Contraste con pop():</strong> ambos retornan el elemento eliminado, pero pop() actúa al final sin reindexar, mientras shift() actúa al inicio y reindexa todo el arreglo (mayor costo en arreglos grandes).</p>
          <p><strong>Alternativa inmutable:</strong> <code>arr.slice(1)</code> devuelve un nuevo arreglo sin el primer elemento sin mutar arr.</p>
          <p><strong>Cola (FIFO):</strong> la combinación <code>push()</code> (al final) + <code>shift()</code> (al inicio) implementa una cola.</p>
        </div>
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p><code>shift()</code> es como <strong>atender a la primera persona de una fila</strong>. Esa persona se va con su turno (el valor de retorno) y todas las demás avanzan un puesto (el reindexado). Si la fila está vacía, no sale nadie: <code>undefined</code>.</p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li><BookOpen size={14} /> MDN — <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/shift" target="_blank" rel="noreferrer">Array.prototype.shift()</a></li>
          <li><BookOpen size={14} /> ECMAScript — Array.prototype.shift (ES1)</li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
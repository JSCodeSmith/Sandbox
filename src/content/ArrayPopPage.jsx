import { Fragment, useEffect, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Trash2, Plus, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import "./ArrayPopPage.css";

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

// Formatea un valor para mostrarlo como lo haría la consola
const fmt = (v) => (v === undefined ? "undefined" : typeof v === "string" ? `"${v}"` : String(v));

/* ══════════════════════════════════════════════
   React Flow — nodos
   ══════════════════════════════════════════════ */
function PopFlowNode({ data }) {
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

function PopConceptNode({ data }) {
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
const nodeTypes = { popFlow: PopFlowNode, popConcept: PopConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const START = ["🍎", "🍌", "🍇"];

function PopSimulator() {
  const nextId = useRef(START.length);
  const timers = useRef([]);
  const makeStart = () => START.map((v, i) => ({ id: i, v }));

  const [arr, setArr] = useState(makeStart);
  const [ret, setRet] = useState(null); // { value }
  const [retSeq, setRetSeq] = useState(0);
  const [pops, setPops] = useState(0);
  const [phase, setPhase] = useState("idle"); // idle | extracting | mutated | empty
  const [input, setInput] = useState("🍓");

  useEffect(() => () => timers.current.forEach(clearTimeout), []);
  const later = (fn, ms) => { timers.current.push(setTimeout(fn, ms)); };

  const busy = phase === "extracting";
  const lastItem = arr.length ? arr[arr.length - 1] : null;

  const handlePop = () => {
    if (busy) return;

    // Caso borde: arreglo vacío → undefined, sin mutación
    if (arr.length === 0) {
      setRet({ value: undefined });
      setRetSeq((s) => s + 1);
      setPops((p) => p + 1);
      setPhase("empty");
      later(() => setPhase("idle"), 1500);
      return;
    }

    // 1) el último elemento "se levanta" (candidato a salir)
    setPhase("extracting");
    // 2) tras la animación: sale la celda, length -1, y se entrega el retorno
    later(() => {
      const removed = arr[arr.length - 1];
      setArr((prev) => prev.slice(0, -1));
      setRet({ value: removed.v });
      setRetSeq((s) => s + 1);
      setPops((p) => p + 1);
      setPhase("mutated");
      later(() => setPhase("idle"), 900);
    }, 700);
  };

  const handlePush = () => {
    if (busy) return;
    const values = input.split(",").map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;
    setArr((prev) => [...prev, ...values.map((v) => ({ id: nextId.current++, v }))]);
    setInput("");
  };

  const emptyIt = () => {
    if (busy) return;
    setArr([]);
    setPhase("idle");
  };

  const reset = () => {
    timers.current.forEach(clearTimeout);
    timers.current = [];
    nextId.current = START.length;
    setArr(makeStart());
    setRet(null);
    setPops(0);
    setPhase("idle");
    setInput("🍓");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">Arreglo actual</div>
          <div className="sim-array pop-array">
            <AnimatePresence initial={false}>
              {arr.map((item, i) => {
                const isLast = i === arr.length - 1;
                const leaving = isLast && busy;
                return (
                  <motion.div
                    key={item.id}
                    layout
                    className={`sim-cell ${isLast ? "pop-candidate" : ""} ${leaving ? "pop-leaving" : ""}`}
                    initial={{ opacity: 0, scale: 0.6, y: -12 }}
                    animate={leaving ? { opacity: 0.9, y: -26, scale: 1.12 } : { opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, y: -64, scale: 0.7 }}
                    transition={{ type: "spring", stiffness: 320, damping: 24 }}
                  >
                    {isLast && <span className="pop-candidate-tag">candidato a salir</span>}
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{item.v}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
            {arr.length === 0 && <span className="pop-empty-note">[ ] arreglo vacío</span>}
          </div>
          <div className="pop-candidate-line">
            {lastItem ? (
              <>candidato: <code>arr[arr.length - 1]</code> = <code>arr[{arr.length - 1}]</code> → <strong>{lastItem.v}</strong></>
            ) : (
              <>No hay candidato: <code>pop()</code> retornará <code>undefined</code> y no mutará nada.</>
            )}
          </div>
        </div>

        {/* Contenedor independiente: valor de retorno */}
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
          <div className="pop-return-type">
            {ret ? `typeof → ${typeof ret.value}` : "todavía no ejecutaste pop()"}
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={handlePop} disabled={busy}>
            <Play size={14} /> Ejecutar pop()
          </button>
          <button className="sim-btn-ghost" onClick={emptyIt} disabled={busy}>
            <Trash2 size={14} /> Vaciar arreglo
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reset
          </button>
        </div>
        <div className="sim-controls pop-refill">
          <input
            className="sim-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePush()}
            placeholder="Rellenar con push(): valores separados por coma…"
          />
          <button className="sim-btn-ghost" onClick={handlePush} disabled={busy}>
            <Plus size={14} /> push()
          </button>
        </div>
      </div>

      {/* PANEL DE ESTADO */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">arr.length</span>
          <motion.span key={arr.length} className="state-value" initial={{ scale: 1.4, color: "#f87171" }} animate={{ scale: 1, color: "#ffffff" }} transition={{ duration: 0.4 }}>
            {arr.length}
          </motion.span>
          <span className="state-desc">Disminuye en 1 con cada pop() (salvo si ya está vacío).</span>
        </div>
        <div className="state-card">
          <span className="state-label">último retorno</span>
          <span className="state-value accent">{ret ? fmt(ret.value) : "—"}</span>
          <span className="state-desc">Es el <strong>elemento</strong> eliminado, no el arreglo ni el length.</span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas pop()</span>
          <span className="state-value">{pops}</span>
          <span className="state-desc">Incluye las llamadas sobre arreglo vacío.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge pop-${phase}`}>
            {phase === "extracting" && "🟡 EXTRAYENDO"}
            {phase === "mutated" && "🟢 MUTADO"}
            {phase === "empty" && "🔴 VACÍO · sin mutación"}
            {phase === "idle" && "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "extracting" && "La última celda está saliendo del arreglo."}
            {phase === "mutated" && "El arreglo quedó una posición más corto."}
            {phase === "empty" && "No había nada que quitar: retorna undefined."}
            {phase === "idle" && "Sin cambios recientes."}
          </span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (E/S y retorno) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · verificar", line: "if (this.length === 0) return undefined;" },
  { tag: "paso 2 · leer", line: "const last = this[this.length - 1];" },
  { tag: "paso 3 · eliminar", line: "this.length = this.length - 1; // quita la posición" },
  { tag: "paso 4 · entregar", line: "return last;" },
];

function PopExecutionFlow() {
  const [mode, setMode] = useState("full"); // full | empty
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
    { id: "s1", type: "popFlow", position: { x: 140, y: 0 }, data: { tag: "1 · VERIFICAR", title: "length === 0 ?", desc: full ? "length = 3 → NO es vacío" : "length = 0 → SÍ es vacío", color: "#4a9eff", state: stateOf("s1") } },
    { id: "empty", type: "popFlow", position: { x: 0, y: 150 }, data: { tag: "SÍ · CASO BORDE", title: "return undefined", desc: "no muta · length sigue en 0", color: "#f87171", state: stateOf("empty") } },
    { id: "s2", type: "popFlow", position: { x: 270, y: 150 }, data: { tag: "2 · LEER", title: "last = a[length - 1]", desc: 'last = "🍇" (guardado temporal)', color: "#a78bfa", state: stateOf("s2") } },
    { id: "s3", type: "popFlow", position: { x: 270, y: 290 }, data: { tag: "3 · ELIMINAR", title: "length = length - 1", desc: "length: 3 → 2", color: "#fbbf24", state: stateOf("s3") } },
    { id: "s4", type: "popFlow", position: { x: 270, y: 430 }, data: { tag: "4 · ENTREGAR", title: "doble salida", desc: "mutación + retorno", color: "#4ade80", state: stateOf("s4") } },
    { id: "outArr", type: "popFlow", position: { x: 110, y: 575 }, data: { tag: "SALIDA A · MUTACIÓN", title: "a = [🍎, 🍌]", desc: "arreglo más corto", color: "#fbbf24", state: stateOf("outArr") } },
    { id: "outVal", type: "popFlow", position: { x: 380, y: 575 }, data: { tag: "SALIDA B · RETORNO", title: 'return "🍇"', desc: "el elemento extraído", color: "#4ade80", state: stateOf("outVal") } },
  ];

  const edgeDefs = [
    ["s1", "empty", "sí"], ["s1", "s2", "no"], ["s2", "s3"], ["s3", "s4"], ["s4", "outArr"], ["s4", "outVal"],
  ];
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
        <button className="sim-btn-primary" onClick={run} disabled={running}>
          <Play size={14} /> {running ? "Ejecutando…" : "Ejecutar"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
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
          <div className="exec-code-header">🖥️ Pseudocódigo interno de pop()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${activeLine === i ? "active" : ""} ${activeLine > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code">{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Elegí un caso y presioná ▶ Ejecutar"}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && full && '✅ retorno = "🍇" · arr = [🍎, 🍌] · length 3 → 2'}
            {finished && !full && "✅ retorno = undefined · arr sigue en [ ] · sin mutación"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN (antes / después + doble salida)
   ══════════════════════════════════════════════ */
function PopMutationDiagram() {
  const [phase, setPhase] = useState("idle"); // idle | running | done
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = ["🍎", "🍌", "🍇"];
  const after = phase === "done" ? ["🍎", "🍌"] : before;

  const run = () => {
    setPhase("running");
    timers.current.push(setTimeout(() => setPhase("done"), 1200));
  };
  const reset = () => {
    timers.current.forEach(clearTimeout);
    setPhase("idle");
  };

  return (
    <div className="mutation-playground">
      <div className="interactive-controls">
        <button className="sim-btn-primary" onClick={run} disabled={phase !== "idle"}>
          <Play size={14} /> {phase === "running" ? "Mutando…" : "Mutar con pop()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
      </div>

      <div className="mutation-compare">
        {/* ANTES */}
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">arreglo original</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={i} className={`mut-cell mut-cell-frozen ${i === 2 ? "pop-mut-candidate" : ""}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item}</span>
              </div>
            ))}
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value">3</span>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">pop()</span>
        </div>

        {/* DESPUÉS: doble salida */}
        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${phase === "done" ? "mut-badge-after" : "mut-badge-pending"}`}>
              {phase === "done" ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">salida A · arreglo mutado</span>
          </div>
          <div className="mut-array-row">
            <AnimatePresence initial={false}>
              {after.map((item, i) => (
                <motion.div
                  key={`a-${i}-${item}`}
                  className="mut-cell mut-cell-frozen"
                  initial={false}
                  animate={{ opacity: 1, scale: 1 }}
                  exit={{ opacity: 0, scale: 0.3, y: -30 }}
                  transition={{ type: "spring", stiffness: 320, damping: 20 }}
                >
                  <span className="mut-cell-index">{i}</span>
                  <span className="mut-cell-value">{item}</span>
                </motion.div>
              ))}
            </AnimatePresence>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span key={after.length} className="mut-meta-value green" initial={{ scale: 1.5 }} animate={{ scale: 1 }}>
              {after.length}
            </motion.span>
          </div>

          <div className={`pop-extracted ${phase === "done" ? "show" : ""}`}>
            <span className="pop-extracted-label">salida B · elemento extraído (retorno)</span>
            <motion.span
              key={phase}
              className="pop-extracted-value"
              initial={{ opacity: 0, scale: 0.4 }}
              animate={{ opacity: phase === "done" ? 1 : 0.3, scale: 1 }}
            >
              {phase === "done" ? '"🍇"' : "—"}
            </motion.span>
          </div>
        </div>
      </div>

      <div className="mutation-annotations">
        <div className={`mut-annotation ${phase === "done" ? "visible" : ""}`}>
          <span className="mut-annotation-icon">📍</span>
          <div>
            <strong>Posición eliminada: arr[2] (length - 1)</strong>
            <p>Es el último índice, así que ningún otro elemento cambia de posición: no hay reindexado.</p>
          </div>
        </div>
        <div className={`mut-annotation ${phase === "done" ? "visible" : ""}`}>
          <span className="mut-annotation-icon">↩️</span>
          <div>
            <strong>Retorno: el elemento, no el arreglo</strong>
            <p>Quien llama recibe <code>"🍇"</code>. El arreglo mutado sigue en la misma variable, ahora con length 2.</p>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Mutar con pop() para ver las dos salidas."}
        {phase === "running" && "⚙️ Quitando el último elemento in-place…"}
        {phase === "done" && '✅ Mutación completa · length 3 → 2 · retorno = "🍇"'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS CON PISTA (casos trampa)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const a = [1, 2, 3];\nconst r = a.pop();`,
    question: "¿Cuál es el estado final de a y r?",
    hint: "pop() hace DOS cosas: muta el arreglo (le quita el último) y retorna ese elemento eliminado.",
    options: [
      { text: "a = [1, 2]   ·   r = 3", correct: true, feedback: "✅ pop() quita el último y lo retorna." },
      { text: "a = [1, 2, 3]   ·   r = 3", correct: false, feedback: "❌ pop() SÍ muta: a pierde su último elemento." },
      { text: "a = [1, 2]   ·   r = [1, 2]", correct: false, feedback: "❌ r no es el arreglo; es el elemento eliminado." },
      { text: "a = [2, 3]   ·   r = 1", correct: false, feedback: "❌ Eso sería shift(), que trabaja en el inicio." },
    ],
    explanation: "pop() elimina el último elemento, lo devuelve y reduce length en 1.",
  },
  {
    code: `const a = [1, 2, 3];\nconst nuevo = a.pop();`,
    question: "¿Qué contiene `nuevo`?",
    hint: "Pensá en el valor de retorno de pop(): ¿devuelve el arreglo actualizado o algo más pequeño?",
    options: [
      { text: "3", correct: true, feedback: "✅ nuevo guarda solo el elemento eliminado." },
      { text: "[1, 2]", correct: false, feedback: "❌ Ese es el arreglo mutado, pero pop() no lo retorna." },
      { text: "2", correct: false, feedback: "❌ 2 es el nuevo length, y eso lo devuelve push(), no pop()." },
      { text: "undefined", correct: false, feedback: "❌ Solo retorna undefined si el arreglo estaba vacío." },
    ],
    explanation: "pop() retorna el elemento eliminado. El arreglo mutado sigue en `a`.",
  },
  {
    code: `const a = [1, 2, 3, 4];\na.pop(0);`,
    question: "¿Cómo queda a?",
    hint: "pop() no recibe parámetros. Si le pasás uno, JavaScript lo ignora sin error.",
    options: [
      { text: "[1, 2, 3]", correct: true, feedback: "✅ El 0 se ignora y se elimina siempre el último." },
      { text: "[2, 3, 4]", correct: false, feedback: "❌ pop() no elimina por índice. Eso se logra con splice(0, 1)." },
      { text: "Se lanza un TypeError", correct: false, feedback: "❌ Los argumentos sobrantes se ignoran sin error." },
      { text: "[1, 2, 3, 4]", correct: false, feedback: "❌ Sí muta: elimina el último." },
    ],
    explanation: "Para quitar en un índice arbitrario usá `splice(indice, 1)`.",
  },
  {
    code: `const a = [];\nconst r = a.pop();\nconsole.log(r, a.length);`,
    question: "¿Qué imprime?",
    hint: "Si length === 0 no hay nada que eliminar. ¿Se lanza error o se retorna un valor especial?",
    options: [
      { text: "undefined 0", correct: true, feedback: "✅ Sobre un arreglo vacío retorna undefined y no muta." },
      { text: "TypeError", correct: false, feedback: "❌ pop() sobre un arreglo vacío no lanza error." },
      { text: "null 0", correct: false, feedback: "❌ Retorna undefined, no null." },
      { text: "undefined -1", correct: false, feedback: "❌ length nunca baja de 0." },
    ],
    explanation: "Caso borde: `[].pop()` → undefined y length se mantiene en 0.",
  },
  {
    code: `const a = [10, 20];\nconst n = a.push(30);\nconst m = a.pop();`,
    question: "⚠️ Caso trampa: ¿cuánto valen n, m y a?",
    hint: "push() retorna un NÚMERO (el nuevo length). pop() retorna el ELEMENTO eliminado. Seguí el arreglo paso a paso.",
    options: [
      { text: "n = 3   ·   m = 30   ·   a = [10, 20]", correct: true, feedback: "✅ push retorna length (3); pop retorna el elemento (30)." },
      { text: "n = 30   ·   m = 3   ·   a = [10, 20]", correct: false, feedback: "❌ Invertiste los retornos de push() y pop()." },
      { text: "n = 3   ·   m = 3   ·   a = [10, 20, 30]", correct: false, feedback: "❌ pop() eliminó el 30, y retorna 30, no 3." },
      { text: "n = 3   ·   m = 30   ·   a = [10, 20, 30]", correct: false, feedback: "❌ pop() mutó el arreglo: el 30 ya no está." },
    ],
    explanation: "push → length (number). pop → elemento eliminado. Son retornos distintos.",
  },
  {
    code: `const a = [1, 2, 3];\nconst b = a.slice(0, -1);`,
    question: "¿Cómo quedan a y b?",
    hint: "slice() no muta: devuelve una copia. Con -1 como fin, excluye el último elemento.",
    options: [
      { text: "a = [1, 2, 3]   ·   b = [1, 2]", correct: true, feedback: "✅ slice(0, -1) es la alternativa inmutable a pop()." },
      { text: "a = [1, 2]   ·   b = [1, 2]", correct: false, feedback: "❌ slice() nunca modifica el original." },
      { text: "a = [1, 2]   ·   b = 3", correct: false, feedback: "❌ Eso describe pop(), no slice()." },
      { text: "a = [1, 2, 3]   ·   b = [3]", correct: false, feedback: "❌ slice(0, -1) deja fuera el último, no se queda con él." },
    ],
    explanation: "`arr.slice(0, -1)` obtiene una copia sin el último elemento, sin tocar arr.",
  },
  {
    code: `let a = [1, 2, 3];\na = a.pop();\nconsole.log(a);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "pop() retorna el elemento eliminado. Si lo reasignás a `a`, el arreglo se pierde.",
    options: [
      { text: "3", correct: true, feedback: "✅ a ahora es el número 3; perdiste el arreglo." },
      { text: "[1, 2]", correct: false, feedback: "❌ Ese era el arreglo mutado, pero lo sobrescribiste." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ pop() mutó el arreglo antes de la reasignación." },
      { text: "undefined", correct: false, feedback: "❌ El arreglo no estaba vacío." },
    ],
    explanation: "Usá `a.pop()` sin reasignar, o `const ultimo = a.pop()`.",
  },
  {
    code: `const a = [[1, 2], [3, 4]];\nconst r = a.pop();\nconsole.log(r.length);`,
    question: "¿Qué imprime?",
    hint: "pop() puede retornar cualquier tipo, incluso otro arreglo. ¿Qué elemento salió?",
    options: [
      { text: "2", correct: true, feedback: "✅ r = [3, 4], y su length es 2." },
      { text: "1", correct: false, feedback: "❌ a quedó con 1 elemento, pero r es el subarreglo extraído." },
      { text: "4", correct: false, feedback: "❌ 4 es un elemento de r, no su length." },
      { text: "undefined", correct: false, feedback: "❌ El arreglo no estaba vacío." },
    ],
    explanation: "El elemento extraído es `[3, 4]`; se retorna tal cual, sin aplanar.",
  },
  {
    code: `const a = [0, 1, 2];\nlet c = 0;\nwhile (a.pop()) { c++; }\nconsole.log(c, a);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "while evalúa la TRUTHINESS del retorno. Los pop() dan 2, 1 y 0. ¿Cuál valor es falsy? Y ojo: ese pop() igual ya eliminó el elemento.",
    options: [
      { text: "2 []", correct: true, feedback: "✅ pop() → 2 (c=1), 1 (c=2), 0 (falsy: corta, pero ya lo eliminó)." },
      { text: "3 []", correct: false, feedback: "❌ El 0 es falsy, así que no cuenta." },
      { text: "2 [0]", correct: false, feedback: "❌ El tercer pop() sí eliminó el 0 antes de evaluar la condición." },
      { text: "0 [0, 1, 2]", correct: false, feedback: "❌ Cada pop() muta el arreglo." },
    ],
    explanation: "Para vaciar con seguridad usá `while (a.length) { a.pop(); }` y no dependas de la truthiness.",
  },
  {
    code: `const a = [1, 2, 3];\na.pop().pop();`,
    question: "¿Qué ocurre?",
    hint: "¿Qué retorna el primer pop()? ¿Ese valor tiene un método .pop()?",
    options: [
      { text: "TypeError: a.pop(...).pop is not a function", correct: true, feedback: "✅ El primer pop() retorna 3 (number) y los números no tienen pop()." },
      { text: "a queda como []", correct: false, feedback: "❌ Falla en el segundo pop(): no se puede encadenar." },
      { text: "a queda como [1]", correct: false, feedback: "❌ pop() no retorna el arreglo, así que no hay encadenamiento." },
      { text: "undefined", correct: false, feedback: "❌ Se lanza una excepción antes de retornar nada." },
    ],
    explanation: "pop() no retorna el arreglo: no se puede encadenar como `a.pop().pop()`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás pop() al 100%. Retorno, mutación y casos borde sin una falla." };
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

function PopChallenge() {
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
    setCurrent((c) => c + 1);
    setSelected(null);
    setAnswered(false);
    setShowHint(false);
  };

  const restart = () => {
    setCurrent(0); setSelected(null); setAnswered(false);
    setAnswers({}); setShowHint(false); setFinished(false);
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
  pop: {
    emoji: "➖", title: "pop()", desc: "quita del FINAL",
    code: `const a = [1, 2, 3];\nconst r = a.pop();\n// a = [1, 2]\n// r = 3`,
    role: "Es el centro de esta página: elimina el último elemento, lo retorna y reduce length en 1.",
    extremo: "FINAL", accion: "QUITA", retorno: "elemento removido", muta: "SÍ", costo: "O(1)",
  },
  push: {
    emoji: "➕", title: "push()", desc: "agrega al FINAL",
    code: `const a = [1, 2];\nconst r = a.push(3);\n// a = [1, 2, 3]\n// r = 3  (nuevo length)`,
    role: "Par opuesto: trabaja en el mismo extremo. push() agrega y retorna el length; pop() quita y retorna el elemento.",
    extremo: "FINAL", accion: "AGREGA", retorno: "nuevo length (number)", muta: "SÍ", costo: "O(1)",
  },
  shift: {
    emoji: "⬅️", title: "shift()", desc: "quita del INICIO",
    code: `const a = [1, 2, 3];\nconst r = a.shift();\n// a = [2, 3]\n// r = 1`,
    role: "Extremo opuesto: elimina el índice 0 y obliga a reindexar todos los elementos restantes. pop() no reindexa nada, por eso es O(1) frente al O(n) conceptual de shift().",
    extremo: "INICIO", accion: "QUITA", retorno: "elemento removido", muta: "SÍ", costo: "O(n)",
  },
  slice: {
    emoji: "🧊", title: "slice(0, -1)", desc: "copia sin el último",
    code: `const a = [1, 2, 3];\nconst b = a.slice(0, -1);\n// a = [1, 2, 3]  (intacto)\n// b = [1, 2]`,
    role: "Alternativa inmutable: obtiene una copia sin el último elemento sin modificar arr. Útil con estado de React/Redux.",
    extremo: "FINAL", accion: "COPIA", retorno: "nuevo arreglo", muta: "NO", costo: "O(n)",
  },
  stack: {
    emoji: "🥞", title: "Pila (LIFO)", desc: "push() + pop()",
    code: `const pila = [];\npila.push("A");\npila.push("B");\npila.pop(); // "B"  (el último en entrar, el primero en salir)`,
    role: "Combinar push() y pop() convierte un arreglo en una pila: el último elemento en entrar es el primero en salir.",
    extremo: "FINAL", accion: "AGREGA + QUITA", retorno: "length / elemento", muta: "SÍ", costo: "O(1)",
  },
};

function PopConceptMap() {
  const [selected, setSelected] = useState("pop");

  const base = [
    { id: "pop", position: { x: 330, y: 180 } },
    { id: "push", position: { x: 40, y: 20 } },
    { id: "shift", position: { x: 620, y: 20 } },
    { id: "slice", position: { x: 40, y: 340 } },
    { id: "stack", position: { x: 620, y: 340 } },
  ];
  const nodes = base.map((n) => ({
    ...n, type: "popConcept",
    data: { emoji: CONCEPTS[n.id].emoji, title: CONCEPTS[n.id].title, desc: CONCEPTS[n.id].desc, isSelected: n.id === selected },
  }));

  const lbl = (color) => ({ labelStyle: { fill: color, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const edges = [
    { id: "e-pop-push", source: "pop", sourceHandle: "l", target: "push", targetHandle: "b", label: "par opuesto · mismo extremo", animated: true, style: { stroke: "#fbbf24", strokeWidth: 1.8 }, ...lbl("#fbbf24") },
    { id: "e-pop-shift", source: "pop", sourceHandle: "r", target: "shift", targetHandle: "b", label: "extremo opuesto · O(1) vs O(n)", style: { stroke: "#a78bfa", strokeWidth: 1.6 }, ...lbl("#a78bfa") },
    { id: "e-pop-slice", source: "pop", sourceHandle: "l", target: "slice", targetHandle: "t", label: "inmutable · sin mutar", style: { stroke: "#4ade80", strokeWidth: 1.5, strokeDasharray: "6 4" }, ...lbl("#4ade80") },
    { id: "e-pop-stack", source: "pop", sourceHandle: "r", target: "stack", targetHandle: "t", label: "push + pop = LIFO", style: { stroke: "#4a9eff", strokeWidth: 1.6 }, ...lbl("#4a9eff") },
  ];

  const info = CONCEPTS[selected];

  return (
    <div className="pop-concept">
      <div className="pop-concept-flow">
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
        <p className="pop-detail-hint">👆 Hacé clic en cualquier nodo del mapa para ver sus detalles.</p>
      </div>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-pop") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-pop", v); };
  return <textarea className="notes-area" value={note} onChange={(e) => save(e.target.value)} placeholder="Escribe tus notas, dudas o ideas aquí…" rows={6} />;
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayPopPage() {
  return (
    <article className="push-page">
      {/* 📄 Título */}
      <div className="push-hero">
        <div className="push-hero-emoji">➖</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">pop()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p><code>Array.prototype.pop()</code> es un método <strong>mutador</strong> que elimina el <strong>último</strong> elemento de un arreglo y lo devuelve. Reduce el <code>length</code> en 1. Si el arreglo está vacío, retorna <code>undefined</code>.</p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>Es el método opuesto de <code>push()</code> y uno de los más antiguos de JavaScript (ES1). Modifica el arreglo <em>en sitio</em> (in-place) y su valor de retorno no es el arreglo, sino <strong>el elemento que acaba de salir</strong>, de cualquier tipo.</p>
        <CodeBlock code={`const arr = [1, 2, 3];\nconst result = arr.pop();\n// arr    → [1, 2]\n// result → 3`} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Quitar y obtener el último elemento de una lista en una sola operación.</li>
          <li>Implementar estructuras tipo <strong>pila</strong> (LIFO) junto a <code>push()</code>.</li>
          <li>Vaciar un arreglo procesando sus elementos desde el final.</li>
          <li>Deshacer la última acción (undo) o retroceder en un historial.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>JavaScript verifica si <code>length</code> es 0. Si no lo es, lee el elemento en el índice <code>length - 1</code>, lo guarda temporalmente, elimina esa posición, actualiza <code>length = length - 1</code> y devuelve el elemento guardado. Como solo toca la última posición, <strong>no reindexa</strong> nada: es <code>O(1)</code>.</p>
        <CodeBlock code={`const a = ["🍎", "🍌", "🍇"];\nconst r = a.pop();\n// last = a[2] = "🍇"\n// a.length = 2\n// return "🍇"`} />
      </Section>

      <Section emoji="🎛️" title="Parámetros y retorno">
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>Ninguno</code> — <code>arr.pop()</code></p>
            <p className="param-note">Si se le pasan argumentos, JavaScript los <strong>ignora</strong> sin lanzar error.</p>
          </div>
          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>any | undefined</code></p>
            <p className="param-note">El elemento eliminado del final (string, number, object, boolean…) o <code>undefined</code> si <code>arr.length === 0</code>.</p>
          </div>
        </div>
      </Section>

      <Section emoji="🧪" title="Simulador visual de arreglo + Simulador de estado">
        <p className="muted">Mirá cómo el último elemento se marca como <strong>candidato a salir</strong> (<code>arr[arr.length - 1]</code>). Presioná <strong>Ejecutar pop()</strong> para animar su salida, ver bajar el <code>length</code> y recibir el valor en el contenedor de retorno. Usá <strong>Vaciar arreglo</strong> para probar el caso borde <code>[] → undefined</code>.</p>
        <PopSimulator />
      </Section>

      <Section emoji="🎬" title="Diagrama de secuencia — pasos de ejecución, entrada/salida y retorno">
        <p className="muted">Elegí un caso y presioná <strong>▶ Ejecutar</strong>. Se ilumina el camino real que sigue <code>pop()</code>: verificar si está vacío, leer <code>arr[length - 1]</code>, eliminar y entregar la <strong>doble salida</strong>.</p>
        <PopExecutionFlow />
      </Section>

      <Section emoji="🎞️" title="Diagrama de mutación — arreglo más corto vs. elemento extraído">
        <p className="muted">Comparación <strong>ANTES</strong> y <strong>DESPUÉS</strong>. Una sola llamada produce dos resultados distintos: el <strong>arreglo mutado</strong> y el <strong>elemento extraído</strong>.</p>
        <PopMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item"><h4>1. Quitar el último elemento</h4><CodeBlock code={`const a = [1, 2, 3];\na.pop();          // → 3,  a = [1, 2]`} /></div>
          <div className="example-item"><h4>2. Guardar el elemento eliminado</h4><CodeBlock code={`const a = ["x", "y"];\nconst ultimo = a.pop(); // ultimo = "y"`} /></div>
          <div className="example-item"><h4>3. Sobre un arreglo vacío</h4><CodeBlock code={`const a = [];\nconst r = a.pop(); // r = undefined, a.length = 0`} /></div>
          <div className="example-item"><h4>4. Los argumentos se ignoran</h4><CodeBlock code={`const a = [1, 2, 3];\na.pop(0);         // → 3 (no elimina el índice 0)\n// a = [1, 2]`} /></div>
          <div className="example-item"><h4>5. Pop de objetos</h4><CodeBlock code={`const users = [{ id: 1 }, { id: 2 }];\nconst u = users.pop(); // { id: 2 }`} /></div>
          <div className="example-item"><h4>6. Vaciar con un loop seguro</h4><CodeBlock code={`const a = [1, 2, 3];\nwhile (a.length) {\n  const x = a.pop();\n  console.log(x); // 3, 2, 1\n}`} /></div>
          <div className="example-item"><h4>7. Pila (LIFO)</h4><CodeBlock code={`const pila = [];\npila.push("A");\npila.push("B");\npila.pop(); // "B"\npila.pop(); // "A"`} /></div>
          <div className="example-item"><h4>8. Ambigüedad con undefined</h4><CodeBlock code={`const a = [undefined];\na.pop(); // undefined, pero SÍ había un elemento\n// revisá a.length antes para distinguir`} /></div>
          <div className="example-item"><h4>9. Alternativa inmutable</h4><CodeBlock code={`const a = [1, 2, 3];\nconst sinUltimo = a.slice(0, -1); // [1, 2]\n// a sigue siendo [1, 2, 3]`} /></div>
          <div className="example-item"><h4>⚠️ 10. Error clásico: reasignar</h4><CodeBlock code={`let a = [1, 2, 3];\na = a.pop(); // ❌ a ahora es 3\n// correcto:\na = [1, 2, 3];\na.pop();     // ✅ a = [1, 2]`} /></div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (10 preguntas)">
        <div className="errors-list">
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Creer que pop() devuelve el arreglo actualizado</strong><code>const nuevo = arr.pop()</code> guarda solo el último ítem, no el arreglo.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Confundir el retorno de push() con el de pop()</strong><code>push()</code> retorna un <code>number</code> (el length); <code>pop()</code> retorna el valor del elemento.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Pasar un índice creyendo que elimina esa posición</strong><code>arr.pop(0)</code> ignora el 0 y sigue borrando el último. Para índices arbitrarios usá <code>splice()</code>.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>No contemplar undefined en un arreglo vacío</strong>Un <code>pop()</code> sobre <code>[]</code> retorna <code>undefined</code> sin error: validá <code>arr.length</code> antes de usar el resultado.</div></div>
        </div>
        <PopChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Pila (LIFO):</strong> push + pop para historial, undo/redo y navegación hacia atrás.</li>
          <li><Briefcase size={14} /> <strong>Backtracking y DFS iterativo:</strong> apilar caminos y retroceder con pop().</li>
          <li><Briefcase size={14} /> <strong>Validar paréntesis o etiquetas:</strong> apilar aperturas y desapilar al encontrar el cierre.</li>
          <li><Briefcase size={14} /> <strong>Quitar el último ítem:</strong> el último producto del carrito o la última notificación.</li>
          <li><Briefcase size={14} /> <strong>Procesar desde el final:</strong> consumir una lista de tareas en orden inverso.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
        <p className="muted">
          <code>pop()</code> se conecta con <code>push()</code> (par opuesto), <code>shift()</code> (extremo opuesto),
          <code>slice(0, -1)</code> (versión inmutable) y la estructura <strong>pila LIFO</strong>.{" "}
          <strong>Hacé clic en cualquier nodo</strong> para ver sus detalles.
        </p>
        <PopConceptMap />
        <div className="map-notes">
          <p><strong>Par opuesto (push):</strong> push() agrega al final y retorna el <em>length</em>; pop() quita del final y retorna el <em>elemento</em>.</p>
          <p><strong>Mutación directa vs. inmutabilidad:</strong> <code>arr.pop()</code> modifica arr; <code>arr.slice(0, -1)</code> obtiene una copia sin el último elemento sin modificar arr.</p>
          <p><strong>Extremo opuesto (shift):</strong> shift() elimina el índice 0 y obliga a reindexar los restantes; pop() no reindexa nada, por eso es más rápido (<code>O(1)</code>).</p>
          <p><strong>Pila (LIFO):</strong> la combinación <code>push()</code> + <code>pop()</code> implementa una pila.</p>
        </div>
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p><code>pop()</code> es como <strong>sacar el último plato de una pila</strong>. Te llevás ese plato en la mano (el valor de retorno) y la pila queda con uno menos (el arreglo mutado). Si la pila está vacía, tu mano queda vacía: <code>undefined</code>.</p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li><BookOpen size={14} /> MDN — <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/pop" target="_blank" rel="noreferrer">Array.prototype.pop()</a></li>
          <li><BookOpen size={14} /> ECMAScript — Array.prototype.pop (ES1)</li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
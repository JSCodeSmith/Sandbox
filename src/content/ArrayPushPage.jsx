import { Fragment, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import {
  ArrowRight, Check, X, RotateCcw, Play, Terminal, Trash2, Lightbulb as HintIcon,
  AlertTriangle, Target, Briefcase, BookOpen, Trophy, TrendingUp, Info,
} from "lucide-react";
import { MutationVsImmutableSim, ConceptMapSelector  } from "../components/ArrayPushExtras.jsx";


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
   React Flow — Nodos
   ══════════════════════════════════════════════ */
function VFlowNode({ data }) {
  return (
    <div className="flow-node" style={{ borderColor: data.color || "#2f2f2f" }}>
      <Handle type="target" position={Position.Top} style={{ background: data.color || "#4a9eff" }} />
      <div className="flow-node-tag" style={{ color: data.color || "#8a8a8a" }}>{data.tag}</div>
      <div className="flow-node-title">{data.title}</div>
      {data.desc && <div className="flow-node-desc">{data.desc}</div>}
      <Handle type="source" position={Position.Bottom} style={{ background: data.color || "#4a9eff" }} />
    </div>
  );
}

function VFlowInteractNode({ data }) {
  return (
    <div className={`vflow-interact ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="vflow-tag">{data.tag}</div>
      <div className="vflow-title">{data.title}</div>
      {data.desc && <div className="vflow-desc">{data.desc}</div>}
      {data.state === "active" && <motion.div className="vflow-pulse" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />}
      {data.state === "done" && <div className="vflow-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function LiveArrayNode({ data }) {
  return (
    <div className="live-array-node">
      <Handle type="target" position={Position.Left} />
      <div className="live-array-header">
        <span>🎬</span>
        <span>array en vivo</span>
      </div>
      <div className="live-array-cells">
        <AnimatePresence initial={false}>
          {data.array.map((item, i) => {
            const isNew = i >= (data.prevLength ?? 0);
            return (
              <motion.div
                key={`cell-${i}-${item}`}
                className={`live-cell ${isNew ? "is-new" : ""}`}
                initial={isNew ? { opacity: 0, scale: 0.4, y: -14 } : false}
                animate={{ opacity: 1, scale: 1, y: 0 }}
                exit={{ opacity: 0, scale: 0.4 }}
                transition={{ type: "spring", stiffness: 340, damping: 22 }}
              >
                <span className="live-cell-index">{i}</span>
                <span className="live-cell-value">{item}</span>
              </motion.div>
            );
          })}
        </AnimatePresence>
      </div>
      <div className="live-array-length">
        <span className="live-array-length-label">length</span>
        <span className="live-array-length-value">{data.array.length}</span>
      </div>
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

function ConceptNode({ data }) {
  return (
    <div
      className={`concept-node ${data.isSelected ? "highlight" : ""}`}
      style={{ cursor: "pointer" }}
    >
      <Handle type="target" position={Position.Top} id="t" />
      <Handle type="source" position={Position.Bottom} id="b" />
      <Handle type="target" position={Position.Left} id="l" />
      <Handle type="source" position={Position.Right} id="r" />
      <div className="concept-emoji">{data.emoji}</div>
      <div className="concept-title">{data.title}</div>
      <div className="concept-desc">{data.desc}</div>
      {data.isSelected && <div className="concept-selected-badge">👆 seleccionado</div>}
    </div>
  );
}
function ImmutableNode({ data }) {
  return (
    <div className={`imm-node ${data.tone}`}>
      <Handle type="target" position={Position.Left} />
      <div className="imm-node-tag">{data.tag}</div>
      <div className="imm-node-title">{data.title}</div>
      {data.desc && <div className="imm-node-desc">{data.desc}</div>}
      <Handle type="source" position={Position.Right} />
    </div>
  );
}

const nodeTypes = {
  vflow: VFlowNode,
  vflowInteract: VFlowInteractNode,
  liveArray: LiveArrayNode,
  concept: ConceptNode,
  imm: ImmutableNode,
};

/* ══════════════════════════════════════════════
   SUBSECCIÓN B — Simulador + Consola + Panel de estado
   ══════════════════════════════════════════════ */
function ArraySimulator() {
  const [array, setArray] = useState(["🍎", "🍌"]);
  const [input, setInput] = useState("🍇");
  const [lastReturn, setLastReturn] = useState(null);
  const [pushCount, setPushCount] = useState(0);
  const [flashIndices, setFlashIndices] = useState([]);
  const [logs, setLogs] = useState([]);
  const [phase, setPhase] = useState("idle");
  const consoleRef = useRef(null);

  const log = useCallback((level, msg, explanation) => {
    setLogs((prev) => [
      ...prev,
      { id: Date.now() + Math.random(), time: new Date().toLocaleTimeString("es-AR", { hour12: false }), level, msg, explanation },
    ]);
  }, []);

  useEffect(() => {
    setLogs([{
      id: Date.now(),
      time: new Date().toLocaleTimeString("es-AR", { hour12: false }),
      level: "init",
      msg: "🔧 array inicializado = [🍎, 🍌]",
      explanation: "Estado inicial del simulador. Todo listo para empezar.",
    }]);
  }, []);

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [logs]);

  const handlePush = () => {
    const values = input.split(",").map((s) => s.trim()).filter(Boolean);
    if (!values.length) return;

    log("call", `📞 Llamando push(${values.map((v) => `"${v}"`).join(", ")})`, "push() recibe uno o más argumentos para agregar al final del array.");
    log("step", `📖 Leyendo array.length → ${array.length}`, "push() necesita saber en qué índice empezar a escribir. Usa el length actual como punto de partida.");
    
    const next = [...array];
    const newIndices = [];
    values.forEach((v) => {
      const idx = next.length;
      next.push(v);
      newIndices.push(idx);
      log("mut", `✏️  arr[${idx}] = "${v}"`, `Se escribe en el índice ${idx} (que antes estaba vacío). Ahora el array tiene ${next.length} elemento${next.length === 1 ? "" : "s"}.`);
    });

    log("step", `📊 array.length actualizado → ${next.length}`, "El length se incrementa automáticamente por cada elemento agregado.");
    log("ret", `✅ push() retorna ${next.length}`, "Ojo: el valor de retorno es un NÚMERO (el nuevo length), NO el array mutado.");

    setFlashIndices(newIndices);
    setArray(next);
    setLastReturn(next.length);
    setPushCount((c) => c + 1);
    setPhase("mutated");
    setInput("");
    setTimeout(() => setFlashIndices([]), 1600);
    setTimeout(() => setPhase("idle"), 900);
  };

  const reset = () => {
    setArray(["🍎", "🍌"]);
    setLastReturn(null);
    setPushCount(0);
    setFlashIndices([]);
    setPhase("idle");
    setInput("🍇");
    log("reset", "🔄 array restaurado a [🍎, 🍌]", "El array vuelve a su estado inicial. Todos los contadores se reinician.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">Array actual</div>
          <div className="sim-array">
            <AnimatePresence initial={false}>
              {array.map((item, i) => {
                const isNew = flashIndices.includes(i);
                return (
                  <motion.div
                    key={`cell-${i}`}
                    layout
                    className={`sim-cell ${isNew ? "is-new" : ""}`}
                    initial={isNew ? { opacity: 0, y: -16, scale: 0.6 } : false}
                    animate={{ opacity: 1, y: 0, scale: 1 }}
                    exit={{ opacity: 0, scale: 0.6 }}
                    transition={{ type: "spring", stiffness: 340, damping: 24 }}
                  >
                    <span className="sim-cell-index">{i}</span>
                    <span className="sim-cell-value">{item}</span>
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
        </div>

        <div className="sim-controls">
          <input
            className="sim-input"
            value={input}
            onChange={(e) => setInput(e.target.value)}
            onKeyDown={(e) => e.key === "Enter" && handlePush()}
            placeholder="Valor(es) separados por coma…"
          />
          <button className="sim-btn-primary" onClick={handlePush}><Play size={14} /> push()</button>
          <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reset</button>
        </div>
      </div>

      {/* PANEL DE ESTADO CON EXPLICATIVOS */}
      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">array.length</span>
          <motion.span key={array.length} className="state-value" initial={{ scale: 1.4, color: "#4a9eff" }} animate={{ scale: 1, color: "#ffffff" }} transition={{ duration: 0.4 }}>
            {array.length}
          </motion.span>
          <span className="state-desc">Cantidad actual de elementos dentro del array.</span>
        </div>
        <div className="state-card">
          <span className="state-label">último retorno</span>
          <motion.span key={`r-${lastReturn}-${pushCount}`} className="state-value accent" initial={{ scale: 1.4 }} animate={{ scale: 1 }}>
            {lastReturn ?? "—"}
          </motion.span>
          <span className="state-desc">El número que devolvió el último push(). <strong>No</strong> es el array.</span>
        </div>
        <div className="state-card">
          <span className="state-label">llamadas push()</span>
          <span className="state-value">{pushCount}</span>
          <span className="state-desc">Cuántas veces ejecutaste push() en esta sesión.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${phase}`}>
            {phase === "mutated" ? "🟢 MUTADO" : "⚪ IDLE"}
          </span>
          <span className="state-desc">
            {phase === "mutated" ? "El array acaba de ser modificado." : "Sin cambios recientes. El array está estable."}
          </span>
        </div>
      </div>

      {/* CONSOLA DE DEPURACIÓN MEJORADA */}
      <div className="debug-console">
        <div className="console-header">
          <Terminal size={14} />
          <span>Debug Console</span>
          <span className="console-count">{logs.length} eventos</span>
          <button className="console-clear" onClick={() => setLogs([])} title="Limpiar consola"><Trash2 size={13} /></button>
        </div>
        <div className="console-body" ref={consoleRef}>
          {logs.length === 0 && <div className="log-empty">— consola vacía —</div>}
          <AnimatePresence initial={false}>
            {logs.map((l) => (
              <motion.div
                key={l.id}
                initial={{ opacity: 0, x: -8 }}
                animate={{ opacity: 1, x: 0 }}
                className={`log-entry log-${l.level}`}
              >
                <span className="log-time">[{l.time}]</span>
                <span className={`log-level level-${l.level}`}>{l.level.toUpperCase()}</span>
                <div className="log-content">
                  <span className="log-msg">{l.msg}</span>
                  {l.explanation && <span className="log-explanation">↳ {l.explanation}</span>}
                </div>
              </motion.div>
            ))}
          </AnimatePresence>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   SUBSECCIÓN C — Diagrama INTERACTIVO en vivo
   ══════════════════════════════════════════════ */
const CODE_LINES = [
  { line: `a.push("🍇")`, tag: "código del usuario" },
  { line: `let n = a.length      // n = 2`, tag: "interno · paso 1" },
  { line: `a[n] = "🍇"           // a[2] = 🍇`, tag: "interno · paso 2" },
  { line: `a.length = n + 1      // 3`, tag: "interno · paso 3" },
  { line: `return a.length        // 3`, tag: "interno · paso 4" },
];

function InteractiveExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  const [input, setInput] = useState("🍇");
  const [liveArray, setLiveArray] = useState(["🍎", "🍌"]);
  const [prevLength, setPrevLength] = useState(2);

  const reset = () => { setStep(-1); setRunning(false); setLiveArray(["🍎", "🍌"]); setPrevLength(2); };

  const run = () => {
    if (!input.trim()) return;
    reset();
    setRunning(true);
    setStep(0);
  };

  useEffect(() => {
    if (!running) return;
    if (step >= 4) { setRunning(false); return; }
    const timer = setTimeout(() => setStep((s) => s + 1), 1100);
    return () => clearTimeout(timer);
  }, [step, running]);

  // Actualizar array vivo según el paso
  useEffect(() => {
    const v = input.trim();
    if (!v) return;
    setPrevLength(liveArray.length);
    switch (step) {
      case -1: setLiveArray(["🍎", "🍌"]); break;
      case 0: setLiveArray(["🍎", "🍌"]); break;
      case 1: setLiveArray(["🍎", "🍌"]); break;
      case 2:
      case 3:
      case 4: setLiveArray((prev) => prev.includes(v) ? prev : [...prev, v]); break;
      default: break;
    }
  }, [step, input]); // eslint-disable-line react-hooks/exhaustive-deps

  const nodeState = (i) => step === -1 ? "idle" : step === i ? "active" : step > i ? "done" : "idle";

  const nodes = [
    { id: "s1", type: "vflowInteract", position: { x: 40, y: 0 },   data: { tag: "1 · ENTRADA", title: `push("${input}")`, desc: "JS recibe el argumento", color: "#4a9eff", state: nodeState(0) } },
    { id: "s2", type: "vflowInteract", position: { x: 40, y: 130 }, data: { tag: "2 · LEER", title: "n = a.length", desc: `n = ${liveArray.length === 3 ? 2 : liveArray.length}`, color: "#a78bfa", state: nodeState(1) } },
    { id: "s3", type: "vflowInteract", position: { x: 40, y: 260 }, data: { tag: "3 · MUTAR", title: `a[n] = "${input}"`, desc: `escribe en índice ${liveArray.length - 1 < 0 ? 2 : liveArray.length - 1}`, color: "#fbbf24", state: nodeState(2) } },
    { id: "s4", type: "vflowInteract", position: { x: 40, y: 390 }, data: { tag: "4 · ACTUALIZAR", title: "a.length = n + 1", desc: `length pasa a ${liveArray.length}`, color: "#a78bfa", state: nodeState(3) } },
    { id: "s5", type: "vflowInteract", position: { x: 40, y: 520 }, data: { tag: "5 · RETURN", title: `return ${liveArray.length}`, desc: "número, NO el array", color: "#4ade80", state: nodeState(4) } },
    { id: "live", type: "liveArray", position: { x: 380, y: 200 }, data: { array: liveArray, prevLength } },
  ];

  const edges = ["s1-s2", "s2-s3", "s3-s4", "s4-s5"].map((e, i) => {
    const [s, t] = e.split("-");
    const isActive = step === i || step === i + 1;
    return { id: `e-${e}`, source: s, target: t, animated: isActive, style: { stroke: isActive ? "#4a9eff" : "#3a3a3a", strokeWidth: isActive ? 2 : 1.4 } };
  });

  return (
    <div className="interactive-wrap">
      <div className="interactive-controls">
        <input
          className="sim-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
          placeholder="Valor a insertar…"
        />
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
          <div className="exec-code-header">🖥️ Código en ejecución</div>
          {CODE_LINES.map((l, i) => {
            const isActive = step === i;
            const isDone = step > i;
            return (
              <div key={i} className={`exec-line ${isActive ? "active" : ""} ${isDone ? "done" : ""}`}>
                <span className="exec-line-num">{i + 1}</span>
                <span className="exec-line-tag">{l.tag}</span>
                <span className="exec-line-code">{l.line}</span>
              </div>
            );
          })}
          <div className="exec-status">
            {step === -1 && "⏸️  Presioná ▶ Ejecutar para iniciar"}
            {step >= 0 && step < 4 && `⏳ Ejecutando paso ${step + 1} de 5…`}
            {step === 4 && "✅ Ejecución completada · retorno = " + liveArray.length}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   Diagrama de mutación (before / after)
   ══════════════════════════════════════════════ */
function MutationPlayground() {
  const [input, setInput] = useState("🍇");
  const [before, setBefore] = useState(["🍎", "🍌"]);
  const [after, setAfter] = useState(["🍎", "🍌"]);
  const [phase, setPhase] = useState("idle"); // idle | running | done
  const [returnValue, setReturnValue] = useState(null);
  const [insertedIdx, setInsertedIdx] = useState(null);

  const run = () => {
    if (!input.trim()) return;
    const v = input.trim();

    // Reset al estado inicial
    setBefore(["🍎", "🍌"]);
    setAfter(["🍎", "🍌"]);
    setReturnValue(null);
    setInsertedIdx(null);
    setPhase("running");

    // Secuencia animada
    setTimeout(() => {
      // Paso 1: destacar que vamos a mutar
      setAfter(["🍎", "🍌"]);
    }, 400);

    setTimeout(() => {
      // Paso 2: aparecer nueva celda + registrar índice y retorno
      const nextArray = ["🍎", "🍌", v];
      setAfter(nextArray);
      setInsertedIdx(2);
      setReturnValue(3);
    }, 1100);

    setTimeout(() => {
      setPhase("done");
    }, 2000);
  };

  const reset = () => {
    setBefore(["🍎", "🍌"]);
    setAfter(["🍎", "🍌"]);
    setPhase("idle");
    setReturnValue(null);
    setInsertedIdx(null);
    setInput("🍇");
  };

  return (
    <div className="mutation-playground">
      {/* Controles */}
      <div className="interactive-controls">
        <input
          className="sim-input"
          value={input}
          onChange={(e) => setInput(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && run()}
          placeholder="Valor a insertar al final…"
        />
        <button
          className="sim-btn-primary"
          onClick={run}
          disabled={phase === "running"}
        >
          <Play size={14} /> {phase === "running" ? "Muriendo…" : "Mutar con push()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      {/* Comparación ANTES / DESPUÉS */}
      <div className="mutation-compare">
        {/* ANTES */}
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">🧊 ANTES</span>
            <span className="mut-side-title">array original</span>
          </div>
          <div className="mut-array-row">
            {before.map((item, i) => (
              <div key={`b-${i}`} className="mut-cell mut-cell-frozen">
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{item}</span>
              </div>
            ))}
            {/* Slots vacíos indicando espacio disponible */}
            <div className="mut-cell mut-cell-empty">
              <span className="mut-cell-index">2</span>
              <span className="mut-cell-value">—</span>
            </div>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <span className="mut-meta-value">{before.length}</span>
          </div>
        </div>

        {/* Flecha central */}
        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div
            animate={phase === "running" ? { x: [0, 10, 0] } : {}}
            transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}
          >
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">push()</span>
        </div>

        {/* DESPUÉS */}
        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${phase === "done" ? "mut-badge-after" : "mut-badge-pending"}`}>
              {phase === "done" ? "🔥 DESPUÉS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">array mutado</span>
          </div>
          <div className="mut-array-row">
            <AnimatePresence initial={false}>
              {after.map((item, i) => {
                const isNew = i === insertedIdx;
                return (
                  <motion.div
                    key={`a-${i}-${item}`}
                    className={`mut-cell ${isNew ? "mut-cell-new" : "mut-cell-frozen"}`}
                    initial={isNew ? { opacity: 0, scale: 0.3, y: -20 } : false}
                    animate={{ opacity: 1, scale: 1, y: 0 }}
                    exit={{ opacity: 0, scale: 0.3 }}
                    transition={{ type: "spring", stiffness: 320, damping: 20 }}
                  >
                    <span className="mut-cell-index">{i}</span>
                    <span className="mut-cell-value">{item}</span>
                    {isNew && <span className="mut-cell-newtag">NUEVO</span>}
                  </motion.div>
                );
              })}
            </AnimatePresence>
          </div>
          <div className="mut-meta">
            <span className="mut-meta-label">length</span>
            <motion.span
              key={after.length}
              className="mut-meta-value green"
              initial={{ scale: 1.5, color: "#4ade80" }}
              animate={{ scale: 1, color: "#4ade80" }}
            >
              {after.length}
            </motion.span>
          </div>
        </div>
      </div>

      {/* Anotaciones explicativas */}
      <div className="mutation-annotations">
        <div className={`mut-annotation ${insertedIdx !== null ? "visible" : ""}`}>
          <span className="mut-annotation-icon">📍</span>
          <div>
            <strong>Índice de inserción: {insertedIdx ?? "—"}</strong>
            <p>
              {insertedIdx !== null
                ? `El nuevo elemento se colocó en arr[${insertedIdx}], justo después del último existente.`
                : "El nuevo elemento irá en la posición arr[length] (el final)."}
            </p>
          </div>
        </div>

        <div className={`mut-annotation ${returnValue !== null ? "visible" : ""}`}>
          <span className="mut-annotation-icon">↩️</span>
          <div>
            <strong>Valor de retorno: {returnValue ?? "—"}</strong>
            <p>
              {returnValue !== null
                ? `push() devolvió el número ${returnValue} (el nuevo length). NO devolvió el array.`
                : "Cuando ejecutes, push() devolverá el nuevo length como número."}
            </p>
          </div>
        </div>

        <div className={`mut-annotation ${phase === "done" ? "visible" : ""}`}>
          <span className="mut-annotation-icon">🔗</span>
          <div>
            <strong>Misma referencia</strong>
            <p>
              El array <code>after</code> es <em>el mismo objeto</em> que <code>before</code>{" "}
              — solo mutó su contenido. Por eso push() es un método <strong>mutador</strong>.
            </p>
          </div>
        </div>
      </div>

      {/* Estado general */}
      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️  Presioná ▶ Mutar con push() para ver la transformación."}
        {phase === "running" && "⚙️  Mutando el array in-place… observá la nueva celda."}
        {phase === "done" && `✅ Mutación completa · length ${before.length} → ${after.length} · retorno = ${returnValue}`}
      </div>
    </div>
  );
}
/* ══════════════════════════════════════════════
   11 RETOS CON PISTA DETALLADA
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: `const a = [1, 2, 3];\nconst r = a.push(4);`,
    question: "¿Cuál es el estado final de a y r?",
    hint: "Prestá atención a DOS cosas: 1) push() MUTA el array original. 2) Su valor de retorno NO es el array, es un número (el nuevo length).",
    options: [
      { text: "a = [1, 2, 3, 4]   ·   r = 4", correct: true, feedback: "✅ push() muta el array y retorna el NUEVO length." },
      { text: "a = [1, 2, 3]   ·   r = 4", correct: false, feedback: "❌ push() SÍ muta el array. a pasa a tener 4 elementos." },
      { text: "a = 4   ·   r = [1, 2, 3, 4]", correct: false, feedback: "❌ Al revés. push() retorna el length (número), no el array." },
      { text: "a = [1, 2, 3, 4]   ·   r = [1, 2, 3, 4]", correct: false, feedback: "❌ r es un número (el length), no el array." },
    ],
    explanation: "push() agrega al final y retorna el nuevo length. El array original muta.",
  },
  {
    code: `const a = [];\na.push(1).push(2);`,
    question: "¿Qué ocurre al ejecutar este código?",
    hint: "Pensá: ¿qué devuelve push(1)? Si devuelve un número (no el array), entonces ese número NO tiene método .push(). ¿Qué pasa cuando llamás un método que no existe?",
    options: [
      { text: "Se lanza un TypeError", correct: true, feedback: "✅ push(1) retorna el número 1, y 1.push() no existe → TypeError." },
      { text: "a queda como [1, 2]", correct: false, feedback: "❌ push(1) devuelve el length (número 1). No podés encadenar push." },
      { text: "a queda como [2]", correct: false, feedback: "❌ Falla ANTES de agregar el 2. El primer push ya retorna un número." },
      { text: "a queda como [1, undefined]", correct: false, feedback: "❌ No, se lanza una excepción antes de cualquier segunda operación." },
    ],
    explanation: "push() no retorna el array → no se puede encadenar. Para chain usá `a.push(1); a.push(2);`",
  },
  {
    code: `const a = [1, 2];\na.push([3, 4]);`,
    question: "¿Cómo queda el array a?",
    hint: "push() agrega UN elemento por cada argumento. Si le pasás un array como argumento... ese array completo cuenta como UN solo elemento. No se 'abre' ni se aplana.",
    options: [
      { text: "a = [1, 2, [3, 4]]   ·   length 3", correct: true, feedback: "✅ push agrega UN elemento por argumento. El array [3, 4] es un único elemento (anidado)." },
      { text: "a = [1, 2, 3, 4]", correct: false, feedback: "❌ push NO aplana. El subarray se agrega completo como un solo elemento." },
      { text: "Se lanza un TypeError", correct: false, feedback: "❌ No hay error: los arrays pueden contener otros arrays." },
      { text: "a = [1, 2, 3]", correct: false, feedback: "❌ Se agrega el array completo, no solo el primer elemento." },
    ],
    explanation: "push() NO aplana. Para fusionar usá `a.push(...[3, 4])` o `a = a.concat([3, 4])`.",
  },
  {
    code: `const a = [10, 20];\nconst len = a.push(...[30, 40]);`,
    question: "¿Cuánto valen a y len?",
    hint: "El operador spread (...) EXPANDE los elementos de un array ANTES de pasarlos. Entonces push(...[30, 40]) equivale a push(30, 40), no a push([30, 40]).",
    options: [
      { text: "a = [10, 20, 30, 40]   ·   len = 4", correct: true, feedback: "✅ El spread expande el array ANTES de pasarlo a push: push(30, 40)." },
      { text: "a = [10, 20, [30, 40]]   ·   len = 3", correct: false, feedback: "❌ Sin spread sería así. Con spread (...), los elementos se expanden." },
      { text: "a = [10, 20]   ·   len = 2", correct: false, feedback: "❌ push SÍ agrega los elementos expandidos." },
      { text: "a = [30, 40]   ·   len = 2", correct: false, feedback: "❌ push AGREGA al final, no reemplaza." },
    ],
    explanation: "Spread en los argumentos: `a.push(...[30, 40])` equivale a `a.push(30, 40)`.",
  },
  {
    code: `const a = [1];\na.push(2);\na.push(3);`,
    question: "¿Qué ocurre con `const`?",
    hint: "const protege la REFERENCIA (es decir, no podés hacer `a = ...`), pero NO congela el CONTENIDO del objeto/array. Los métodos mutadores como push() funcionan perfectamente.",
    options: [
      { text: "Funciona: a = [1, 2, 3]", correct: true, feedback: "✅ const protege la REFERENCIA, no el contenido. Mutar el array está permitido." },
      { text: "Error: no se puede modificar una const", correct: false, feedback: "❌ const bloquea reasignaciones, pero los métodos mutadores funcionan." },
      { text: "a = [1, 2]", correct: false, feedback: "❌ Ambos push funcionan sin problema." },
      { text: "a = [1]", correct: false, feedback: "❌ push muta el contenido aunque la variable sea const." },
    ],
    explanation: "const impide `a = ...` pero NO `a.push()`. Para congelar contenido usá Object.freeze(a).",
  },
  {
    code: `const a = [1, 2, 3];\nconst r = a.push();`,
    question: "¿Qué pasa cuando push() se llama sin argumentos?",
    hint: "push() es variádico: acepta 0 o más argumentos. Si no le pasás nada, no hay elementos que agregar, pero el método SIEMPRE retorna el length actual.",
    options: [
      { text: "a = [1, 2, 3]   ·   r = 3", correct: true, feedback: "✅ Sin argumentos no hay mutación. Retorna el length actual." },
      { text: "a = [1, 2, 3]   ·   r = undefined", correct: false, feedback: "❌ push() siempre retorna el length. En este caso sigue siendo 3." },
      { text: "a = [undefined]   ·   r = 1", correct: false, feedback: "❌ push() sin args NO agrega undefined." },
      { text: "Se lanza un TypeError", correct: false, feedback: "❌ Sin args es válido, simplemente no hace nada." },
    ],
    explanation: "push() es variádico: cero argumentos → sin cambios, retorna length.",
  },
  {
    code: `const a = [];\nconst r = a.push("x", "y", "z");`,
    question: "¿Cuál es el resultado?",
    hint: "push() acepta MÚLTIPLES argumentos, y cada uno se agrega como un elemento individual. No se empaqueta en un subarray.",
    options: [
      { text: 'a = ["x","y","z"]   ·   r = 3', correct: true, feedback: "✅ Cada argumento se agrega como elemento individual. length = 3." },
      { text: 'a = [["x","y","z"]]   ·   r = 1', correct: false, feedback: "❌ push() acepta múltiples argumentos y los agrega por separado." },
      { text: 'a = ["x"]   ·   r = 1', correct: false, feedback: "❌ TODOS los argumentos se agregan, no solo el primero." },
      { text: 'a = ["x","y","z"]   ·   r = "z"', correct: false, feedback: '❌ r es el LENGTH (número 3), no el último elemento ("z").' },
    ],
    explanation: "push(a, b, c) agrega los 3 elementos y retorna 3 (el nuevo length).",
  },
  {
    code: `const a = [1, 2];\nconst b = a.push(3);\nconsole.log(a === b);`,
    question: "¿Qué imprime por consola?",
    hint: "a es un array (objeto). b es un número (el length). ¿Son el mismo tipo de dato? === compara tipo y valor. Arrays y números nunca son iguales.",
    options: [
      { text: "false", correct: true, feedback: "✅ b es un número (3), a es un array. Son tipos distintos → false." },
      { text: "true", correct: false, feedback: "❌ a es [1,2,3] y b es el número 3. No son iguales." },
      { text: "TypeError", correct: false, feedback: "❌ === entre tipos distintos NO lanza error, retorna false." },
      { text: "undefined", correct: false, feedback: "❌ console.log(a === b) imprime el resultado booleano, no undefined." },
    ],
    explanation: "a === b compara un array contra un número → false. Este es el error más común con push.",
  },
  {
    code: `const a = [1, 2];\nconst len = a.push(3);\nconsole.log(a[len - 1]);`,
    question: "¿Qué se imprime?",
    hint: "Recordá: push() retorna el length. Después del push, len es el nuevo length. Los índices van de 0 a length-1. Entonces len-1 es el índice del ÚLTIMO elemento.",
    options: [
      { text: "3", correct: true, feedback: "✅ a = [1,2,3] y len = 3. a[3-1] = a[2] = 3 (el último elemento)." },
      { text: "undefined", correct: false, feedback: "❌ a[2] existe porque a tiene 3 elementos. Sí retorna 3." },
      { text: "2", correct: false, feedback: "❌ a[2] es el TERCER elemento (índice 2), no el segundo." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ a[len-1] devuelve un elemento individual, no el array." },
    ],
    explanation: "El retorno de push (length) sirve para indexar el último elemento: a[len-1].",
  },
  {
    code: `const a = [1, 2, 3];\nconst r = a.push(undefined);`,
    question: "¿Cómo queda el array?",
    hint: "undefined es un valor válido en JavaScript. push() no distingue 'argumento válido' de 'argumento undefined'. Si lo pasás, se agrega.",
    options: [
      { text: "a = [1, 2, 3, undefined]   ·   r = 4", correct: true, feedback: "✅ undefined es un valor válido: se agrega como cuarto elemento." },
      { text: "a = [1, 2, 3]   ·   r = 3", correct: false, feedback: "❌ undefined es un argumento → push lo agrega." },
      { text: "a = [1, 2, 3, null]   ·   r = 4", correct: false, feedback: "❌ undefined no es null. Se agrega tal cual como undefined." },
      { text: "TypeError", correct: false, feedback: "❌ push acepta cualquier valor, incluyendo undefined." },
    ],
    explanation: "undefined es un valor JS válido, así que push(undefined) lo agrega al array.",
  },
  {
    code: `let a = [1, 2];\na = a.push(3);\nconsole.log(a);`,
    question: "⚠️ Caso trampa: ¿qué imprime?",
    hint: "push() retorna el NUEVO LENGTH (un número), NO el array. Si reasignás `a = a.push(3)`, estás asignando ese número a `a`. El array original sigue existiendo, pero perdés la referencia.",
    options: [
      { text: "3", correct: true, feedback: "✅ a.push(3) retorna 3 (length) y lo asigna a a. Ahora a = 3, NO el array." },
      { text: "[1, 2, 3]", correct: false, feedback: "❌ Error clásico: push retorna length, no el array. Al reasignar, perdés el array." },
      { text: "undefined", correct: false, feedback: "❌ push nunca retorna undefined. Retorna el número 3." },
      { text: "TypeError", correct: false, feedback: "❌ No hay error. a termina siendo el número 3 silenciosamente." },
    ],
    explanation: "⚠️ Error crítico: `a = a.push(x)` sobrescribe el array con un número. Usá `a.push(x)` sin reasignar.",
  },
];

/* ══════════════════════════════════════════════
   GAME OVER SCREEN
   ══════════════════════════════════════════════ */
function getCongrats(percentage) {
  if (percentage === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás push() al 100%. Sos oficialmente un experto en mutación de arrays." };
  if (percentage >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Casi perfecto. Repasá los pocos detalles que fallaron y serás imparable." };
  if (percentage >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Entendés lo esencial. Repasá los errores marcados para solidificar los conceptos." };
  if (percentage >= 40) return { emoji: "📚", title: "Vas bien, pero…", msg: "Tenés la base. Releé las secciones de errores comunes y el simulador antes de reintentar." };
  return { emoji: "🔁", title: "Sigue practicando", msg: "Los métodos de mutación tienen trampas. Releé la definición y volvé a jugar con el simulador." };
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
        <div className="stat-card">
          <span className="stat-label">Aciertos</span>
          <span className="stat-value green">{correctCount} / {total}</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Porcentaje</span>
          <span className="stat-value">{percentage}%</span>
        </div>
        <div className="stat-card">
          <span className="stat-label">Errores</span>
          <span className="stat-value red">{total - correctCount}</span>
        </div>
      </div>

      <div className="progress-bar-wrap">
        <div className="progress-bar-fill" style={{ width: `${percentage}%`, background: percentage >= 60 ? "#4ade80" : percentage >= 40 ? "#fbbf24" : "#f87171" }} />
      </div>

      {wrongOnes.length > 0 && (
        <div className="game-over-wrong">
          <h3>🔍 Repaso de errores</h3>
          {wrongOnes.map(({ ch, i, ans }) => {
            const wrongPick = ch.options[ans.selected];
            const correctOpt = ch.options.find((o) => o.correct);
            return (
              <div key={i} className="review-card">
                <div className="review-header">
                  <span className="review-num">#{i + 1}</span>
                  <span className="review-question">{ch.question}</span>
                </div>
                <div className="review-line wrong">
                  <X size={14} /> <strong>Tu respuesta:</strong> <code>{wrongPick.text}</code>
                </div>
                <div className="review-line correct">
                  <Check size={14} /> <strong>Correcta:</strong> <code>{correctOpt.text}</code>
                </div>
                <div className="review-feedback">
                  <Info size={14} /> {wrongPick.feedback}
                </div>
                <div className="review-explain">
                  <strong>Explicación:</strong> {ch.explanation}
                </div>
              </div>
            );
          })}
        </div>
      )}

      {wrongOnes.length === 0 && (
        <div className="perfect-banner">
          <Trophy size={24} /> ¡Perfecto! No hay errores que repasar. 🎯
        </div>
      )}

      <button className="game-over-restart" onClick={onRestart}>
        <RotateCcw size={16} /> Volver a jugar
      </button>
    </motion.div>
  );
}

/* ══════════════════════════════════════════════
   CHALLENGE PRINCIPAL
   ══════════════════════════════════════════════ */
function PushChallenge() {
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

  if (finished) {
    return <GameOverScreen answers={answers} onRestart={restart} />;
  }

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

      {/* Botón de pista */}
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
   Mapa conceptual + Mutación vs Inmutable + Tabla
   ══════════════════════════════════════════════ */
const CONCEPT_DETAILS = {
  push: {
    emoji: "➕", title: "push()", desc: "agrega al FINAL",
    code: `const a = [1, 2];\nconst r = a.push(3);\n// a = [1, 2, 3]\n// r = 3`,
    role: "Es el método CENTRAL de esta página. Agrega uno o más elementos al final del array y retorna el nuevo length.",
    extreme: "final", action: "agrega", returnType: "nuevo length (number)", mutates: true,
  },
  pop: {
    emoji: "➖", title: "pop()", desc: "quita del FINAL",
    code: `const a = [1, 2, 3];\nconst r = a.pop();\n// a = [1, 2]\n// r = 3`,
    role: "Es el OPUESTO directo de push(). Trabaja sobre el mismo extremo pero REMUEVE en lugar de agregar.",
    extreme: "final", action: "quita", returnType: "elemento removido", mutates: true,
  },
  unshift: {
    emoji: "➡️", title: "unshift()", desc: "agrega al INICIO",
    code: `const a = [2, 3];\nconst r = a.unshift(1);\n// a = [1, 2, 3]\n// r = 3`,
    role: "Hace lo MISMO que push() pero en el extremo opuesto (el inicio). Retorna el nuevo length.",
    extreme: "inicio", action: "agrega", returnType: "nuevo length (number)", mutates: true,
  },
  shift: {
    emoji: "⬅️", title: "shift()", desc: "quita del INICIO",
    code: `const a = [1, 2, 3];\nconst r = a.shift();\n// a = [2, 3]\n// r = 1`,
    role: "Es el OPUESTO de unshift(), y a la vez el equivalente de pop() en el extremo del inicio.",
    extreme: "inicio", action: "quita", returnType: "elemento removido", mutates: true,
  },
};



function MutationVsImmutableInteractive() {
  const [mutationRun, setMutationRun] = useState(false);
  const [immutableRun, setImmutableRun] = useState(false);

  const reset = () => {
    setMutationRun(false);
    setImmutableRun(false);
  };

  return (
    <div className="mvi-wrap">
      <div className="mvi-grid">
        {/* ═════ MUTACIÓN (push) ═════ */}
        <div className="mvi-card mut">
          <div className="mvi-card-header">
            <span className="mvi-badge mut">🔥 MUTACIÓN</span>
            <code className="mvi-card-code">arr.push(3)</code>
          </div>

          <div className="mvi-state-block">
            <span className="mvi-state-label">arr (inicial)</span>
            <div className="mvi-cells">
              {[1, 2].map((v, i) => <div key={i} className="mvi-cell">{v}</div>)}
            </div>
            <span className="mvi-length">length: 2</span>
          </div>

          <button className="mvi-run-btn mut" onClick={() => setMutationRun(true)} disabled={mutationRun}>
            <Play size={14} /> {mutationRun ? "Ya ejecutado" : "Ejecutar arr.push(3)"}
          </button>

          {mutationRun && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mvi-state-block after">
                <span className="mvi-state-label">arr (mutado · MISMA referencia)</span>
                <div className="mvi-cells">
                  {[1, 2, 3].map((v, i) => (
                    <div key={i} className={`mvi-cell ${i === 2 ? "new mut" : ""}`}>{v}</div>
                  ))}
                </div>
                <span className="mvi-length accent">length: 3</span>
              </div>

              <div className="mvi-verdict mut">
                <div className="mvi-verdict-row">
                  <strong>arr === arrAntes</strong>
                  <span className="mvi-bool true">✅ true</span>
                </div>
                <p>La referencia es la MISMA. El array original fue modificado in-place.</p>
              </div>
            </motion.div>
          )}
        </div>

        {/* ═════ INMUTABILIDAD (spread) ═════ */}
        <div className="mvi-card imm">
          <div className="mvi-card-header">
            <span className="mvi-badge imm">🧊 INMUTABILIDAD</span>
            <code className="mvi-card-code">const arr2 = [...arr, 3]</code>
          </div>

          <div className="mvi-state-block">
            <span className="mvi-state-label">arr (inicial)</span>
            <div className="mvi-cells">
              {[1, 2].map((v, i) => <div key={i} className="mvi-cell">{v}</div>)}
            </div>
            <span className="mvi-length">length: 2</span>
          </div>

          <button className="mvi-run-btn imm" onClick={() => setImmutableRun(true)} disabled={immutableRun}>
            <Play size={14} /> {immutableRun ? "Ya ejecutado" : "Ejecutar spread"}
          </button>

          {immutableRun && (
            <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }}>
              <div className="mvi-state-block unchanged">
                <span className="mvi-state-label">arr (original · intacto)</span>
                <div className="mvi-cells">
                  {[1, 2].map((v, i) => <div key={i} className="mvi-cell frozen">{v}</div>)}
                </div>
                <span className="mvi-length">length: 2 · no cambió</span>
                <span className="mvi-note">✦ el original NO se tocó</span>
              </div>

              <div className="mvi-state-block after">
                <span className="mvi-state-label">arr2 (nuevo array)</span>
                <div className="mvi-cells">
                  {[1, 2, 3].map((v, i) => (
                    <div key={i} className={`mvi-cell ${i === 2 ? "new imm" : ""}`}>{v}</div>
                  ))}
                </div>
                <span className="mvi-length accent">length: 3</span>
              </div>

              <div className="mvi-verdict imm">
                <div className="mvi-verdict-row">
                  <strong>arr === arr2</strong>
                  <span className="mvi-bool false">❌ false</span>
                </div>
                <p>Son objetos DIFERENTES. El original quedó intacto y arr2 es una copia nueva.</p>
              </div>
            </motion.div>
          )}
        </div>
      </div>

      <button className="mvi-reset" onClick={reset}>
        <RotateCcw size={14} /> Resetear ambos
      </button>
    </div>
  );
}

function ComparisonTable() {
  const rows = [
    { method: "push()", end: "FINAL", action: "AGREGA", returns: "nuevo length (number)", example: "[1,2].push(3)   → 3", color: "#4a9eff" },
    { method: "pop()", end: "FINAL", action: "QUITA", returns: "elemento removido", example: "[1,2].pop()    → 2", color: "#fbbf24" },
    { method: "unshift()", end: "INICIO", action: "AGREGA", returns: "nuevo length (number)", example: "[1,2].unshift(0) → 3", color: "#a78bfa" },
    { method: "shift()", end: "INICIO", action: "QUITA", returns: "elemento removido", example: "[1,2].shift()  → 1", color: "#4ade80" },
  ];
  return (
    <div className="comparison-table-wrap">
      <table className="comparison-table">
        <thead><tr><th>Método</th><th>Extremo</th><th>Acción</th><th>Retorno</th><th>Ejemplo</th></tr></thead>
        <tbody>
          {rows.map((r) => (
            <tr key={r.method}>
              <td><code style={{ color: r.color }}>{r.method}</code></td>
              <td><span className="extremo-badge" style={{ background: `${r.color}20`, color: r.color, borderColor: `${r.color}50` }}>{r.end}</span></td>
              <td><span className={`action-badge ${r.action === "AGREGA" ? "add" : "remove"}`}>{r.action}</span></td>
              <td className="td-return">{r.returns}</td>
              <td><code className="td-example">{r.example}</code></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:array-push") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-push", v); };
  return <textarea className="notes-area" value={note} onChange={(e) => save(e.target.value)} placeholder="Escribe tus notas, dudas o ideas aquí…" rows={6} />;
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayPushPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">➕</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">push()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p><code>Array.prototype.push()</code> es un método <strong>mutador</strong> que añade uno o más elementos al final de un array y devuelve el nuevo <code>length</code>.</p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>Es uno de los métodos más antiguos de JavaScript (ES1). Modifica el array <em>en sitio</em> (in-place) y su valor de retorno no es el array, sino un <strong>número</strong> que representa la nueva longitud.</p>
        <CodeBlock code={`const arr = [1, 2];\nconst result = arr.push(3);\n// arr    → [1, 2, 3]\n// result → 3`} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Agregar elementos dinámicamente al final de una lista.</li>
          <li>Construir arrays dentro de loops.</li>
          <li>Implementar estructuras tipo <strong>stack</strong> (LIFO) junto a <code>pop()</code>.</li>
          <li>Acumular resultados sin crear un nuevo array cada vez.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>JS lee el <code>length</code> actual, coloca cada argumento en la posición <code>length + i</code>, y actualiza <code>length</code>. La referencia del array se conserva.</p>
        <CodeBlock code={`const a = ["🍎"];\na.push("🍌");\n// a[0] = "🍎"\n// a[1] = "🍌"\n// a.length = 2`} />
      </Section>

      <Section emoji="🎛️" title="Parámetros y retorno">
        <div className="param-grid">
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>element1, element2, …, elementN</code></p>
            <p className="param-note">Uno o más elementos a añadir. Acepta <strong>cualquier tipo</strong>.</p>
          </div>
          <div className="param-card">
            <h4>Valor de retorno</h4>
            <p><code>number</code></p>
            <p className="param-note">El nuevo <code>length</code>. <strong>No</strong> es el array.</p>
          </div>
        </div>
      </Section>

      <Section emoji="🧪" title="Subsección B — Simulador + Panel de estado + Debug Console">
        <p className="muted">Ingresá valores, ejecutá <code>push()</code> y observá en tiempo real: celdas nuevas, <strong>length</strong>, <strong>valor retornado</strong> y la consola de depuración con explicaciones de cada paso interno.</p>
        <ArraySimulator />
      </Section>

      <Section emoji="🎬" title="Subsección C — Diagrama interactivo de ejecución (en vivo)">
        <p className="muted">Presioná <strong>▶ Ejecutar</strong> y mirá cómo cada paso del flujo interno se ilumina mientras el array muta en tiempo real junto al código de ejecución.</p>
        <InteractiveExecutionFlow />
      </Section>

        <Section emoji="🎞️" title="Diagrama de mutación — cómo se agrega al final">
          <p className="muted">
            Comparación visual del estado <strong>ANTES</strong> y <strong>DESPUÉS</strong> de{" "}
            <code>push()</code>. Presioná <strong>▶ Mutar</strong> y observá cómo la celda nueva
            aparece en el índice <code>length</code>, cómo el <code>length</code> se incrementa y
            qué valor retorna el método.
          </p>
          <MutationPlayground />
        </Section>
      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item"><h4>1. Un solo elemento</h4><CodeBlock code={`const a = [1, 2];\na.push(3);        // → 3,  a = [1, 2, 3]`} /></div>
          <div className="example-item"><h4>2. Varios elementos</h4><CodeBlock code={`const a = [1];\na.push(2, 3, 4);  // → 4,  a = [1, 2, 3, 4]`} /></div>
          <div className="example-item"><h4>3. Con spread (aplanar)</h4><CodeBlock code={`const a = [1];\na.push(...[2, 3]); // → 3,  a = [1, 2, 3]`} /></div>
          <div className="example-item"><h4>4. Guardar el length retornado</h4><CodeBlock code={`const a = [];\nconst len = a.push("x"); // len = 1`} /></div>
          <div className="example-item"><h4>5. push retorna NÚMERO, no el array</h4><CodeBlock code={`const a = [1, 2];\nconst result = a.push(3);\nconsole.log(typeof result); // "number"`} /></div>
          <div className="example-item"><h4>6. Push de objetos</h4><CodeBlock code={`const users = [];\nusers.push({ id: 1, name: "Ana" });\nusers.push({ id: 2, name: "Luis" });`} /></div>
          <div className="example-item"><h4>7. Push de funciones</h4><CodeBlock code={`const handlers = [];\nhandlers.push(() => console.log("a"));\nhandlers.push(() => console.log("b"));\nhandlers[0](); // "a"`} /></div>
          <div className="example-item"><h4>8. Push dentro de un loop</h4><CodeBlock code={`const squares = [];\nfor (let i = 1; i <= 4; i++) {\n  squares.push(i * i);\n}\n// [1, 4, 9, 16]`} /></div>
          <div className="example-item"><h4>9. Push de undefined / null</h4><CodeBlock code={`const a = [1];\na.push(undefined); // [1, undefined]\na.push(null);      // [1, undefined, null]`} /></div>
          <div className="example-item"><h4>⚠️ 10. Error clásico: reasignar</h4><CodeBlock code={`let a = [1, 2];\na = a.push(3); // ❌ a ahora es 3\n// correcto:\na = [1, 2];\na.push(3);     // ✅ a = [1, 2, 3]`} /></div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (11 preguntas)">
        <div className="errors-list">
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Reasignar creyendo que devuelve el array</strong><code>arr = arr.push(x)</code> → <code>arr</code> queda como un número.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Encadenar push()</strong><code>arr.push(1).push(2)</code> → <code>push(1)</code> devuelve un número, no el array.</div></div>
          <div className="error-item"><AlertTriangle size={18} className="err-icon" /><div><strong>Pensar que aplana</strong><code>arr.push([4, 5])</code> inserta un subarreglo. Usá <code>arr.push(...[4, 5])</code> o <code>concat()</code>.</div></div>
        </div>
        <PushChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Stack (LIFO):</strong> push + pop para historial / undo.</li>
          <li><Briefcase size={14} /> <strong>Acumuladores:</strong> llenar un array dentro de un loop.</li>
          <li><Briefcase size={14} /> <strong>Listas dinámicas:</strong> carrito, comentarios, notificaciones.</li>
          <li><Briefcase size={14} /> <strong>Queue (FIFO):</strong> push al final + shift al inicio.</li>
        </ul>
      </Section>
<Section emoji="🧩" title="Relación con otros conceptos — mapa conceptual interactivo">
  <p className="muted">
    <code>push()</code> es uno de los 4 métodos de extremos.{" "}
    <strong>Hacé clic en cualquier nodo</strong> del mapa para ver sus detalles,
    código de ejemplo y relación con <code>push()</code>.
  </p>
  <ConceptMapSelector  />
</Section>

<Section emoji="🔀" title="Mutación vs Inmutabilidad — comparación interactiva">
  <p className="muted">
    Ejecutá <strong>ambos enfoques</strong> por separado y observá cómo{" "}
    <code>push()</code> muta el array original mientras que{" "}
    <code>[...arr, x]</code> crea una copia nueva sin tocarlo.
  </p>
  <MutationVsImmutableSim  />
  <div className="map-notes">
    <p><strong>Mutación (push):</strong> misma referencia · efectos secundarios si el array es compartido · más rápido · usado en estados locales.</p>
    <p><strong>Inmutabilidad (spread / concat):</strong> nueva referencia · seguro para React / Redux · más memoria · ideal para estados compartidos.</p>
    <p><strong>const no congela:</strong> <code>const arr = []</code> permite <code>arr.push()</code>. Para congelar: <code>Object.freeze(arr)</code>.</p>
  </div>
</Section>

      <Section emoji="📊" title="Tabla comparativa: los 4 métodos de extremos">
        <ComparisonTable />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p><code>push()</code> es como <strong>agregar libros al final de una pila</strong>. El libro nuevo va arriba y, cuando alguien pregunta “¿cuántos hay?”, respondés con un número — no con la pila. Ese número es exactamente lo que retorna <code>push()</code>.</p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li><BookOpen size={14} /> MDN — <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/push" target="_blank" rel="noreferrer">Array.prototype.push()</a></li>
          <li><BookOpen size={14} /> ECMAScript — Array.prototype.push (ES1)</li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
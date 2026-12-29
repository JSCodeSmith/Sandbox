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
import "./ArrayLengthPage.css";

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
function LengthFlowNode({ data }) {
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

function LengthConceptNode({ data }) {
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

const nodeTypes = { lengthFlow: LengthFlowNode, lengthConcept: LengthConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const INITIAL_SLOTS = [
  { v: "A", isHole: false },
  { v: "B", isHole: false },
  { v: "C", isHole: false },
];

function LengthSimulator() {
  const [slots, setSlots] = useState(INITIAL_SLOTS);
  const [targetLen, setTargetLen] = useState(3);
  const [lastAction, setLastAction] = useState("Estado inicial: 3 elementos (índices 0..2), arr.length === 3.");
  const [statusType, setStatusType] = useState("ok");

  const applyLength = (nextLenRaw) => {
    const nextLen = Math.max(0, Math.min(12, Math.floor(Number(nextLenRaw) || 0)));
    setTargetLen(nextLen);

    if (nextLen < slots.length) {
      const removed = slots.length - nextLen;
      setSlots(slots.slice(0, nextLen));
      setLastAction(`arr.length = ${nextLen}: se truncaron ${removed} elemento(s) desde el índice ${nextLen}.`);
      setStatusType("warn");
    } else if (nextLen > slots.length) {
      const extra = Array.from({ length: nextLen - slots.length }, () => ({ v: undefined, isHole: true }));
      setSlots([...slots, ...extra]);
      setLastAction(`arr.length = ${nextLen}: se agregaron ${extra.length} hueco(s) vacío(s) (<empty>) hasta el índice ${nextLen - 1}.`);
      setStatusType("warn");
    } else {
      setLastAction(`arr.length ya vale ${nextLen}.`);
      setStatusType("ok");
    }
  };

  const pushItem = () => {
    const next = [...slots, { v: `N${slots.length + 1}`, isHole: false }];
    setSlots(next);
    setTargetLen(next.length);
    setLastAction(`push() añadió un elemento → arr.length sube automáticamente a ${next.length}.`);
    setStatusType("ok");
  };

  const popItem = () => {
    if (slots.length === 0) return;
    const next = slots.slice(0, -1);
    setSlots(next);
    setTargetLen(next.length);
    setLastAction(`pop() eliminó el último slot → arr.length baja a ${next.length}.`);
    setStatusType("ok");
  };

  const reset = () => {
    setSlots(INITIAL_SLOTS);
    setTargetLen(3);
    setLastAction("Reiniciado a ['A', 'B', 'C'] con arr.length === 3.");
    setStatusType("ok");
  };

  const holeCount = slots.filter((s) => s.isHole).length;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Slots del arreglo (índices <code>0</code> a <code>{Math.max(0, slots.length - 1)}</code>) · <code>arr.length === {slots.length}</code>
          </div>
          <div className="sim-array len-array">
            {slots.map((slot, idx) => (
              <div key={idx} className={`sim-cell ${slot.isHole ? "len-hole" : ""}`}>
                <span className="sim-cell-index">{idx}</span>
                <span className="sim-cell-value">{slot.isHole ? "<empty>" : fmt(slot.v)}</span>
              </div>
            ))}
            {slots.length === 0 && <span className="muted">Arreglo vacío ([]) · length === 0</span>}
          </div>

          <div className="fe-args-line">{lastAction}</div>

          <div className="len-controls-row">
            <label className="muted" htmlFor="len-set-input">Asignar <code>arr.length =</code></label>
            <input
              id="len-set-input"
              type="number"
              min="0"
              max="12"
              className="len-num-input"
              value={targetLen}
              onChange={(e) => setTargetLen(e.target.value)}
            />
            <button className="sim-btn-primary" onClick={() => applyLength(targetLen)}>
              Aplicar length
            </button>
            <button className="sim-btn-ghost" onClick={() => applyLength(0)}>
              Vaciar (length = 0)
            </button>
          </div>
        </div>

        <div className="pop-return has">
          <div className="pop-return-label">📏 Propiedad arr.length (entero sin signo de 32 bits)</div>
          <div className="pop-return-value">{slots.length}</div>
          <div className="pop-return-type">
            Siempre es <code>(mayor índice existente + 1)</code>, no necesariamente la cantidad de valores definidos.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={pushItem}>+ push() (+1 length)</button>
          <button className="sim-btn-ghost" onClick={popItem} disabled={slots.length === 0}>- pop() (-1 length)</button>
          <button className="sim-btn-ghost" onClick={reset}><RotateCcw size={14} /> Reiniciar</button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">arr.length</span>
          <motion.span key={slots.length} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {slots.length}
          </motion.span>
          <span className="state-desc">Límite superior del arreglo (último índice + 1).</span>
        </div>
        <div className="state-card">
          <span className="state-label">huecos (&lt;empty&gt;)</span>
          <span className="state-value">{holeCount}</span>
          <span className="state-desc">Aumentar length crea huecos vacíos sin asignar valores.</span>
        </div>
        <div className="state-card">
          <span className="state-label">último índice</span>
          <span className="state-value">{slots.length > 0 ? slots.length - 1 : "ninguno"}</span>
          <span className="state-desc">Cuando length es 0, no hay índices ocupados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">comportamiento</span>
          <span className={`state-value state-badge ${statusType === "warn" ? "len-warn" : "len-ok"}`}>
            {statusType === "warn" ? "🟡 AJUSTADO POR LENGTH" : "🟢 SINCRONIZADO"}
          </span>
          <span className="state-desc">Reducir length trunca elementos; subirla agrega huecos.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · leer propiedad", line: "const n = arr.length; // entero >= 0 (mayor índice + 1)" },
  { tag: "paso 2 · mutación por métodos", line: "arr.push('x'); // length aumenta automáticamente en 1" },
  { tag: "paso 3 · truncar asignando length", line: "arr.length = 2; // elimina elementos desde el índice 2 en adelante" },
  { tag: "paso 4 · ampliar asignando length", line: "arr.length = 5; // añade huecos vacíos hasta el índice 4" },
];

function LengthExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["l1", "l2", "l3", "l4"];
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
      id: "l1", type: "lengthFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · LECTURA", title: "arr.length → entero", desc: "Mayor índice + 1", color: "#fbbf24", state: stateOf("l1") },
    },
    {
      id: "l2", type: "lengthFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · MÉTODOS MUTANTES", title: "push / pop / splice", desc: "Actualizan length solos", color: "#4a9eff", state: stateOf("l2") },
    },
    {
      id: "l3", type: "lengthFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ESCRITURA MENOR", title: "arr.length = k (< actual)", desc: "Trunca elementos sobrantes", color: "#f87171", state: stateOf("l3") },
    },
    {
      id: "l4", type: "lengthFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · ESCRITURA MAYOR", title: "arr.length = m (> actual)", desc: "Crea huecos vacíos", color: "#4ade80", state: stateOf("l4") },
    },
  ];

  const edges = [
    ["l1", "l2", "lectura de longitud"],
    ["l2", "l3", "o asignación directa"],
    ["l3", "l4", "si se aumenta length"],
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
          <div className="exec-code-header">🖥️ Comportamiento de la propiedad length</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para recorrer lectura y escritura de length."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · length es una propiedad de lectura/escritura"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE MUTACIÓN AL TRUNCAR CON length
   ══════════════════════════════════════════════ */
function LengthMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const before = [10, 20, 30, 40];
  const after = [10, 20];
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
          <Play size={14} /> {phase === "running" ? "Truncando…" : "Ejecutar arr.length = 2"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📦 ANTES (length = 4)</span>
            <span className="mut-side-title">arreglo inicial</span>
          </div>
          <div className="mut-array-row">
            {before.map((v, i) => (
              <div key={i} className={`mut-cell ${i >= 2 && phase !== "idle" ? "mut-cell-removed" : "mut-cell-frozen"}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">length = 2</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✂️ TRUNCADO (length = 2)" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">arreglo mutado</span>
          </div>
          <div className="mut-array-row">
            {(done ? after : before).map((v, i) => (
              <div key={i} className={`mut-cell ${done ? "mut-cell-added" : "mut-cell-frozen"}`}>
                <span className="mut-cell-index">{i}</span>
                <span className="mut-cell-value">{v}</span>
              </div>
            ))}
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar arr.length = 2 para ver cómo se eliminan los elementos desde el índice 2."}
        {phase === "running" && "⚙️ Truncando índices >= 2…"}
        {phase === "done" && "✅ Asignar un length menor muta el arreglo original y descarta permanentemente los elementos sobrantes."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const arr = ['a', 'b', 'c'];\nconsole.log(arr.length);",
    question: "¿Qué imprime `arr.length` para un arreglo con 3 elementos en los índices 0, 1 y 2?",
    hint: "length es la cantidad de slots / último índice + 1 (2 + 1 = 3).",
    options: [
      { text: "3", correct: true, feedback: "✅ Tiene índices 0, 1 y 2 → length vale 3." },
      { text: "2", correct: false, feedback: "❌ 2 es el último índice, no la longitud." },
      { text: "4", correct: false, feedback: "❌ Solo hay 3 elementos." },
      { text: "undefined", correct: false, feedback: "❌ length es un número entero." },
    ],
    explanation: "Los índices empiezan en `0`, por lo que `length` es `mayor índice + 1`.",
  },
  {
    code: "const sparse = [];\nsparse[5] = 'final';\nconsole.log(sparse.length);",
    question: "⚠️ Caso trampa: se crea un arreglo y solo se asigna `sparse[5] = 'final'`. ¿Cuánto vale `sparse.length`?",
    hint: "length se calcula como el mayor índice existente + 1, aunque los índices 0..4 estén vacíos.",
    options: [
      { text: "6", correct: true, feedback: "✅ El índice más alto es 5, así que length vale 5 + 1 = 6 (con 5 huecos vacíos antes)." },
      { text: "1", correct: false, feedback: "❌ length no cuenta solo los elementos asignados; refleja el límite de índices (0..5)." },
      { text: "5", correct: false, feedback: "❌ Como el índice es base 0, hasta el índice 5 hay 6 posiciones." },
      { text: "0", correct: false, feedback: "❌ Ya se asignó el índice 5." },
    ],
    explanation: "En arreglos dispersos, `length` puede ser mayor que la cantidad de elementos reales.",
  },
  {
    code: "const nums = [10, 20, 30, 40];\nnums.length = 2;\nconsole.log(nums);",
    question: "⚠️ Caso trampa: se asigna `nums.length = 2`. ¿Qué queda en `nums`?",
    hint: "Reducir length trunca el arreglo a los primeros 2 elementos.",
    options: [
      { text: "[10, 20]", correct: true, feedback: "✅ Asignar length = 2 elimina los elementos de los índices 2 y 3." },
      { text: "[10, 20, 30, 40]", correct: false, feedback: "❌ Asignar length menor sí muta y recorta el arreglo." },
      { text: "[30, 40]", correct: false, feedback: "❌ Se conservan los primeros elementos (índices 0 y 1), no los últimos." },
      { text: "[]", correct: false, feedback: "❌ Solo se vaciaría si asignaras length = 0." },
    ],
    explanation: "Escribir un `length` menor al actual elimina elementos desde ese índice hasta el final.",
  },
  {
    code: "const a = [1, 2];\na.length = 4;\nconsole.log(a.length, a[3]);",
    question: "⚠️ Caso trampa: se amplía `a.length = 4`. ¿Qué imprime `a.length` y `a[3]`?",
    hint: "La longitud pasa a ser 4 y los nuevos slots son huecos vacíos que leen como undefined.",
    options: [
      { text: "4 y undefined", correct: true, feedback: "✅ a.length es 4 y acceder a un hueco vacío en el índice 3 evalúa a undefined." },
      { text: "4 y 2", correct: false, feedback: "❌ El índice 3 es un hueco nuevo, no copia el valor 2." },
      { text: "2 y undefined", correct: false, feedback: "❌ a.length ahora es 4." },
      { text: "RangeError", correct: false, feedback: "❌ Ampliar length dentro del rango válido de array no lanza error." },
    ],
    explanation: "Aumentar `length` crea huecos vacíos (*empty slots*) al final del arreglo.",
  },
  {
    code: "const items = ['x', 'y', 'z'];\nitems.length = 0;\nconsole.log(items, items.length);",
    question: "¿Qué efecto rápido tiene asignar `items.length = 0`?",
    hint: "Trunca todos los elementos desde el índice 0 en adelante.",
    options: [
      { text: "Vacía el arreglo in-place ([] y length 0)", correct: true, feedback: "✅ Asignar length = 0 vacía el arreglo existente sin crear una nueva referencia." },
      { text: "Lanza TypeError porque length es de solo lectura", correct: false, feedback: "❌ length es escribible en los arreglos mutables." },
      { text: "Deja solo el último elemento 'z'", correct: false, feedback: "❌ Elimina todos los elementos." },
      { text: "No cambia nada", correct: false, feedback: "❌ Sí vacía el arreglo." },
    ],
    explanation: "`arr.length = 0` es una forma directa de vaciar un arreglo en su lugar.",
  },
  {
    code: "const arr = [1, 2, 3];\nconsole.log(arr.length());",
    question: "⚠️ Caso trampa: ¿qué ocurre al escribir `arr.length()` con paréntesis?",
    hint: "length es una propiedad numérica, no una función/método.",
    options: [
      { text: "Lanza TypeError: arr.length is not a function", correct: true, feedback: "✅ Exacto: length es una propiedad, no un método invocable." },
      { text: "Devuelve 3", correct: false, feedback: "❌ Intentar invocar un número como función lanza TypeError." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError en tiempo de ejecución." },
      { text: "Devuelve [1, 2, 3]", correct: false, feedback: "❌ No devuelve el arreglo." },
    ],
    explanation: "Se accede como propiedad (`arr.length`), sin paréntesis.",
  },
  {
    code: "const vacio = new Array(4);\nconsole.log(vacio.length);",
    question: "¿Cuánto vale `vacio.length` al crear `new Array(4)`?",
    hint: "El constructor Array(4) crea un arreglo con 4 huecos vacíos y length = 4.",
    options: [
      { text: "4", correct: true, feedback: "✅ new Array(4) inicializa un arreglo de longitud 4 con 4 slots vacíos." },
      { text: "0", correct: false, feedback: "❌ Pasar un único entero positivo N define length = N." },
      { text: "1", correct: false, feedback: "❌ No crea un arreglo de un solo elemento 4; eso sería [4]." },
      { text: "undefined", correct: false, feedback: "❌ length es 4." },
    ],
    explanation: "`new Array(4)` crea 4 huecos vacíos con `length === 4`.",
  },
  {
    code: "const arr = [10, 20, 30];\nconsole.log(arr[arr.length - 1]);",
    question: "¿Qué devuelve la expresión idiomática `arr[arr.length - 1]`?",
    hint: "Si length es 3, length - 1 es el índice 2.",
    options: [
      { text: "El último elemento del arreglo (30)", correct: true, feedback: "✅ arr[arr.length - 1] accede al último índice válido (length - 1)." },
      { text: "undefined siempre", correct: false, feedback: "❌ Solo sería undefined si el arreglo está vacío (length - 1 === -1)." },
      { text: "El primer elemento (10)", correct: false, feedback: "❌ El primer elemento está en el índice 0." },
      { text: "La longitud 3", correct: false, feedback: "❌ Accede al valor almacenado en ese índice, no a length." },
    ],
    explanation: "`arr[arr.length - 1]` es el patrón clásico para leer el último elemento.",
  },
  {
    code: "const letras = ['a', 'b'];\nletras.push('c', 'd');\nconsole.log(letras.length);",
    question: "¿Cómo se actualiza `letras.length` tras hacer `push('c', 'd')`?",
    hint: "Se agregan 2 elementos a un arreglo de longitud 2.",
    options: [
      { text: "4", correct: true, feedback: "✅ Pasa de 2 a 4 elementos automáticamente." },
      { text: "3", correct: false, feedback: "❌ Se agregaron dos elementos ('c' y 'd')." },
      { text: "2", correct: false, feedback: "❌ push() actualiza length." },
      { text: "6", correct: false, feedback: "❌ 2 + 2 = 4." },
    ],
    explanation: "Los métodos mutantes como `push()`, `pop()`, `shift()`, `unshift()` y `splice()` mantienen `length` sincronizada.",
  },
  {
    code: "const x = [];\nx.length = -1;\nconsole.log(x.length);",
    question: "⚠️ Caso trampa: ¿qué pasa si intentás asignar un número negativo como `x.length = -1`?",
    hint: "length debe ser un entero sin signo de 32 bits (>= 0).",
    options: [
      { text: "Lanza RangeError: Invalid array length", correct: true, feedback: "✅ Asignar un valor negativo (o no entero válido) a length lanza RangeError." },
      { text: "Queda en 0 sin error", correct: false, feedback: "❌ Lanza RangeError." },
      { text: "Queda en -1", correct: false, feedback: "❌ Un arreglo nunca puede tener longitud negativa." },
      { text: "Devuelve NaN", correct: false, feedback: "❌ Lanza una excepción RangeError." },
    ],
    explanation: "Una longitud de arreglo negativa no es válida y dispara `RangeError`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás Array.prototype.length: índices base 0, arreglos dispersos, truncado, huecos y errores típicos." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá modificar length en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo cambia length al asignar valores menores, mayores o vacíos." };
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

function LengthChallenge() {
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
  length: {
    emoji: "📏",
    title: "length",
    desc: "longitud / mayor índice + 1",
    color: "#fbbf24",
    code: "const items = ['uno', 'dos'];\nconsole.log(items.length); // 2",
    role: "Centro de esta página: propiedad de instancia de Array que representa la longitud del arreglo (mayor índice + 1) y permite truncar o ampliar slots.",
    extremo: "PROPIEDAD DE ARRAY",
    accion: "INDICA / AJUSTA TAMAÑO",
    retorno: "entero >= 0",
    muta: "MUTA AL ASIGNAR < ACTUAL",
    costo: "O(1) lectura",
  },
  push: {
    emoji: "➕",
    title: "push()",
    desc: "agrega al final y sube length",
    color: "#4ade80",
    code: "const a = [1];\na.push(2); // a es [1, 2], a.length es 2",
    role: "Método mutante al final: inserta elementos al final y actualiza automáticamente `length` a la nueva longitud.",
    extremo: "INSERCIÓN FINAL",
    accion: "AÑADE Y AUMENTA LENGTH",
    retorno: "nueva length",
    muta: "SÍ",
    costo: "O(1) amortizado",
  },
  pop: {
    emoji: "➖",
    title: "pop()",
    desc: "quita el último y baja length",
    color: "#60a5fa",
    code: "const a = [1, 2, 3];\nconst last = a.pop(); // 3; a.length es 2",
    role: "Método mutante al final: elimina el último elemento y reduce `length` en 1 (si no está vacío).",
    extremo: "EXTRACCIÓN FINAL",
    accion: "QUITA Y REDUCE LENGTH",
    retorno: "elemento quitado",
    muta: "SÍ",
    costo: "O(1)",
  },
  splice: {
    emoji: "✂️",
    title: "splice()",
    desc: "inserta/borra en cualquier índice",
    color: "#a78bfa",
    code: "const a = ['a', 'b', 'c'];\na.splice(1, 1); // borra 'b'; a.length pasa a 2",
    role: "Edición en posición arbitraria: al insertar o borrar elementos, ajusta `length` según el balance neto de elementos.",
    extremo: "EDICIÓN INTERMEDIA",
    accion: "MODIFICA Y RECALCULA LENGTH",
    retorno: "eliminados",
    muta: "SÍ",
    costo: "O(n)",
  },
};

function LengthConceptMap() {
  const [selected, setSelected] = useState("length");

  const positions = {
    length: { x: 330, y: 170 },
    push: { x: 40, y: 20 },
    pop: { x: 620, y: 20 },
    splice: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "lengthConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-push", target: "push", sh: "l", th: "b", label: "incrementa length", color: "#4ade80", animated: true },
    { id: "e-pop", target: "pop", sh: "r", th: "b", label: "decrementa length", color: "#60a5fa" },
    { id: "e-splice", target: "splice", sh: "b", th: "t", label: "ajusta length según cambios", color: "#a78bfa", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "length",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "length" || selected === e.target ? 2.2 : 1.2,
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
            ["Retorno / Tipo", info.retorno],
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
  const [note, setNote] = useState(() => localStorage.getItem("note:array-length") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:array-length", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre Array.prototype.length aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ArrayLengthPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">📏</div>
        <div>
          <span className="push-hero-badge">📄 Array.prototype</span>
          <h1 className="push-hero-title">Array.prototype.length</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>Array.prototype.length</code> es una <strong>propiedad</strong> (no un método) de las instancias de <code>Array</code> cuyo valor es un entero sin signo de 32 bits que representa el número de elementos del arreglo, definido técnicamente como <code>mayor índice existente + 1</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el indicador de tamaño y límite superior de índices de un arreglo. Además de leerse (<code>arr.length</code>), en arreglos mutables puede asignarse (<code>arr.length = n</code>) para truncar o ampliar el arreglo.
        </p>
        <CodeBlock code={'const colores = ["rojo", "verde", "azul"];\nconsole.log(colores.length); // 3\nconsole.log(colores[colores.length - 1]); // "azul"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Conocer cuántos elementos o slots abarca un arreglo antes o durante un recorrido.</li>
          <li>Acceder al último elemento mediante <code>arr[arr.length - 1]</code> o comprobar si está vacío (<code>arr.length === 0</code>).</li>
          <li>Truncar un arreglo asignando una longitud menor o vaciarlo asignando <code>arr.length = 0</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          El valor de <code>length</code> siempre es mayor que cualquier índice válido del arreglo (por ejemplo, si el último índice es <code>4</code>, <code>length</code> es <code>5</code>). Si asignás un valor menor que el actual, se eliminan los elementos de ese índice en adelante; si asignás un valor mayor, se crean huecos vacíos (*empty slots*) hasta el nuevo límite.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Tipo y acceso</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li>Se accede como propiedad: <code>arr.length</code> (sin paréntesis).</li>
              <li>Su valor es un número entero <code>&gt;= 0</code> y menor que <code>2^32</code>.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Asignación directa</h4>
            <p><code>arr.length = nuevoValor</code></p>
            <p className="param-note">
              Si <code>nuevoValor &lt; arr.length</code>, trunca el arreglo; si es mayor, agrega huecos vacíos. Valores negativos lanzan <code>RangeError</code>.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de arreglo + Simulador de estado</h3>
        <p className="muted">
          Probá asignar distintos valores a <code>arr.length</code> o usar <code>push()</code> / <code>pop()</code> para ver cómo se truncan elementos o se crean huecos.
        </p>
        <LengthSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <LengthExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de mutación al truncar con length</h3>
        <LengthMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Verificar arreglo vacío y leer último elemento</h4>
            <CodeBlock code={'const cola = ["ticket-1", "ticket-2"];\nif (cola.length > 0) {\n  console.log("Último:", cola[cola.length - 1]); // "ticket-2"\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Truncar elementos sobrantes asignando length</h4>
            <CodeBlock code={"const top3 = [10, 20, 30, 40, 50];\ntop3.length = 3;\nconsole.log(top3); // [10, 20, 30]"} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: llamarla como función arr.length() o asignar negativo</h4>
            <CodeBlock code={"const nums = [1, 2, 3];\n// nums.length(); → TypeError: nums.length is not a function\n// nums.length = -1; → RangeError: Invalid array length"} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar arr.length() con paréntesis</strong>
              <code>length</code> es una propiedad, no un método; poner <code>()</code> provoca <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Creer que length siempre coincide con la cantidad de elementos definidos</strong>
              En un arreglo disperso como <code>const a = []; a[4] = 9;</code>, <code>a.length</code> es <code>5</code> aunque solo haya 1 elemento asignado.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar que asignar un length menor muta el arreglo</strong>
              Hacer <code>arr.length = 0</code> vacía el arreglo original en su lugar.
            </div>
          </div>
        </div>

        <LengthChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Condiciones de borde y bucles:</strong> controlar límites de índices para evitar accesos fuera de rango.</li>
          <li><Briefcase size={14} /> <strong>Validación de colecciones vacías:</strong> comprobar si hay ítems antes de procesar o mostrar una lista.</li>
          <li><Briefcase size={14} /> <strong>Recorte rápido de buffers o colas:</strong> limitar un arreglo a sus primeros <code>N</code> elementos o vaciarlo con <code>length = 0</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <LengthConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>length</code> es como <strong>la cantidad de casilleros numerados de 0 a N-1 en un estante</strong>: si acortás el estante de 4 a 2 casilleros, los de los extremos se van; si lo alargás a 5, quedan casilleros vacíos hasta que pongas algo en ellos.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/Array/length" target="_blank" rel="noreferrer">
              Array: length
            </a>
          </li>
          <li><BookOpen size={14} /> Especificación ECMAScript — Propiedad <code>length</code> de instancias de <code>Array</code></li>
        </ul>
      </Section>

      <Section emoji="📝" title="Notas personales">
        <PersonalNotes />
      </Section>
    </article>
  );
}
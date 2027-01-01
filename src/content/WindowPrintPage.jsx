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
import "./WindowPrintPage.css";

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
function PrintFlowNode({ data }) {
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

function PrintConceptNode({ data }) {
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

const nodeTypes = { wpFlow: PrintFlowNode, wpConcept: PrintConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRINT_CASES = [
  {
    id: "BASIC_PRINT",
    tag: "DIÁLOGO ESTÁNDAR",
    title: "const ret = window.print();",
    code: 'const boton = document.querySelector("#btn-imprimir");\nboton.addEventListener("click", () => {\n  const ret = window.print();\n  console.log(ret); // undefined\n});',
    run: () => ({
      trap: false,
      value: "undefined",
      mode: "Diálogo de impresión",
    }),
    note: "Abre el diálogo del sistema para imprimir el documento actual y devuelve undefined.",
  },
  {
    id: "PRINT_EVENTS",
    tag: "BEFOREPRINT / AFTERPRINT",
    title: 'window.addEventListener("beforeprint", ...)',
    code: 'window.addEventListener("beforeprint", () => prepararVistaImpresion());\nwindow.addEventListener("afterprint", () => restaurarVista());\nwindow.print();',
    run: () => ({
      trap: false,
      value: "beforeprint -> print() -> afterprint",
      mode: "Ciclo de impresión",
    }),
    note: "Los eventos beforeprint y afterprint permiten ajustar o restaurar el estado de la página al imprimir.",
  },
  {
    id: "MEDIA_PRINT",
    tag: "ESTILOS @MEDIA PRINT",
    title: "@media print { .no-print { display: none; } }",
    code: "/* En hoja de estilos */\n@media print {\n  nav, .no-print { display: none; }\n}",
    run: () => ({
      trap: false,
      value: "CSS @media print aplicado",
      mode: "Estilos de impresión",
    }),
    note: "Combinar window.print() con @media print controla qué se oculta o adapta al imprimir.",
  },
  {
    id: "IFRAME_MODAL_TRAP",
    tag: "IFRAME SANDBOX",
    title: '<iframe sandbox="allow-scripts"> -> window.print()',
    code: '// Si un <iframe> tiene sandbox sin allow-modal,\n// window.print() puede estar bloqueado por el contenedor.',
    run: () => ({
      trap: true,
      value: "Bloqueado sin allow-modal",
      mode: "Caso trampa · sandbox",
    }),
    note: "Caso trampa: dentro de un iframe sandboxed, se requiere allow-modal para permitir el diálogo de impresión.",
  },
];

function WindowPrintSimulator() {
  const [selectedId, setSelectedId] = useState("BASIC_PRINT");
  const [simResult, setSimResult] = useState(() => PRINT_CASES[0].run());

  const current = PRINT_CASES.find((c) => c.id === selectedId) || PRINT_CASES[0];

  const pickCase = (id) => {
    const found = PRINT_CASES.find((c) => c.id === id) || PRINT_CASES[0];
    setSelectedId(found.id);
    setSimResult(found.run());
  };

  const reset = () => {
    pickCase("BASIC_PRINT");
  };

  const isTrap = !!simResult.trap;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRINT_CASES.map((c) => (
            <button
              key={c.id}
              className={`fe-pill-btn ${selectedId === c.id ? "active" : ""}`}
              onClick={() => pickCase(c.id)}
            >
              {c.tag}
            </button>
          ))}
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Elegí un escenario para analizar el comportamiento de <code>window.print()</code>:
          </div>

          <div className="wp-cases-grid">
            {PRINT_CASES.map((c) => {
              const preview = c.run();
              const trap = !!preview.trap;
              return (
                <button
                  key={c.id}
                  type="button"
                  className={`wp-case-card ${selectedId === c.id ? "active" : ""} ${trap ? "trap" : "valid"}`}
                  onClick={() => pickCase(c.id)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="wp-case-top">
                    <span>{c.tag}</span>
                    <span>{trap ? "TRAMPA" : "WEB API"}</span>
                  </div>
                  <div className="wp-case-key">{c.title}</div>
                  <div className="wp-case-val">{preview.value}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={current.code} />
          </div>

          <div className="wp-log-box">{current.note}</div>
        </div>

        <div className={`pop-return ${!isTrap ? "has" : ""}`}>
          <div className="pop-return-label">📤 Comportamiento / Retorno de window.print()</div>
          <div className="pop-return-value" style={{ fontSize: 15 }}>
            {simResult.value}
          </div>
          <div className="pop-return-type">
            <code>window.print()</code> abre el diálogo de impresión del documento actual y devuelve <code>undefined</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => pickCase(selectedId)}>
            <Play size={14} /> Simular escenario
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>undefined</span>
          <span className="state-desc">No indica éxito/cancelación.</span>
        </div>
        <div className="state-card">
          <span className="state-label">args</span>
          <span className="state-value" style={{ fontSize: 11 }}>ninguno</span>
          <span className="state-desc">Sin parámetros.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={String(isTrap)}
            className={`state-value state-badge ${isTrap ? "wp-trap" : "wp-ok"}`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {isTrap ? "Restricción" : "Diálogo"}
          </motion.span>
          <span className="state-desc">{simResult.mode}</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta dom</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Usa @media print / eventos.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · preparar vista o escuchar beforeprint", line: 'window.addEventListener("beforeprint", () => console.log("Preparando impresión"));' },
  { tag: "paso 2 · invocar window.print()", line: "window.print();" },
  { tag: "paso 3 · abrir diálogo de impresión del documento", line: "// Abre el diálogo del navegador para imprimir o guardar como PDF" },
  { tag: "paso 4 · cerrar diálogo y disparar afterprint", line: 'window.addEventListener("afterprint", () => console.log("Diálogo cerrado"));' },
];

function WindowPrintExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["wp1", "wp2", "wp3", "wp4"];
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
      id: "wp1", type: "wpFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · EVENTO PREVIO", title: "beforeprint", desc: "Se dispara antes de imprimir o previsualizar", color: "#38bdf8", state: stateOf("wp1") },
    },
    {
      id: "wp2", type: "wpFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LLAMADA AL MÉTODO", title: "window.print()", desc: "Solicita imprimir el documento actual", color: "#fbbf24", state: stateOf("wp2") },
    },
    {
      id: "wp3", type: "wpFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · DIÁLOGO DEL NAVEGADOR", title: "Diálogo de impresión", desc: "Permite imprimir o guardar como PDF", color: "#4ade80", state: stateOf("wp3") },
    },
    {
      id: "wp4", type: "wpFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · EVENTO POSTERIOR", title: "afterprint", desc: "Se dispara al cerrar el diálogo o terminar", color: "#c084fc", state: stateOf("wp4") },
    },
  ];

  const edges = [
    ["wp1", "wp2", "invoca método"],
    ["wp2", "wp3", "abre diálogo"],
    ["wp3", "wp4", "al cerrar o finalizar"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#38bdf8" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Flujo de window.print()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de window.print()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · window.print() abre el diálogo del documento y devuelve undefined"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INVOCACIÓN SIN MUTAR EL DOM
   ══════════════════════════════════════════════ */
function WindowPrintDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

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
          <Play size={14} /> {phase === "running" ? "Abriendo diálogo…" : "Simular window.print()"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📄 DOCUMENTO</span>
            <span className="mut-side-title">DOM actual (intacto)</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>
                Documento actual sin mutar
              </span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">window.print()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🖨️ DIÁLOGO + UNDEFINED" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">resultado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorna</span>
            <span className="pop-extracted-value" style={{ fontSize: 12, color: done ? "#4ade80" : undefined }}>
              {done ? "undefined" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular window.print() para ver cómo abre el diálogo y devuelve undefined."}
        {phase === "running" && "⚙️ Solicitando al navegador abrir el diálogo de impresión…"}
        {phase === "done" && "✅ Listo: se invoca el diálogo de impresión del documento actual y el método devuelve undefined."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const res = window.print();\nconsole.log(res);",
    question: "⚠️ Caso trampa: ¿qué devuelve `window.print()`?",
    hint: "Devuelve undefined.",
    options: [
      { text: "undefined", correct: true, feedback: "✅ window.print() siempre devuelve undefined." },
      { text: "true si el usuario imprimió y false si canceló", correct: false, feedback: "❌ window.print() no informa si el usuario imprimió o canceló; devuelve undefined." },
      { text: "Una Promise que resuelve al cerrar el diálogo", correct: false, feedback: "❌ No devuelve una Promise; devuelve undefined." },
      { text: "El contenido HTML impreso", correct: false, feedback: "❌ Devuelve undefined." },
    ],
    explanation: "`window.print()` abre el diálogo de impresión del documento actual y devuelve `undefined`.",
  },
  {
    code: "// ¿Qué hace window.print()?",
    question: "¿Cuál es el propósito principal de `window.print()`?",
    hint: "Abre el diálogo para imprimir el documento actual.",
    options: [
      { text: "Abre el diálogo para imprimir el documento actual", correct: true, feedback: "✅ window.print() abre el diálogo de impresión del navegador para el documento actual." },
      { text: "Envía texto directamente a la consola del navegador", correct: false, feedback: "❌ Eso corresponde a console.log()." },
      { text: "Descarga automáticamente un archivo PDF sin diálogo", correct: false, feedback: "❌ Abre el diálogo de impresión del navegador (donde el usuario puede elegir imprimir o guardar como PDF si el entorno lo ofrece)." },
      { text: "Cierra la ventana actual", correct: false, feedback: "❌ Para cerrar una ventana existe window.close()." },
    ],
    explanation: "`window.print()` abre el diálogo para imprimir el documento actual.",
  },
  {
    code: "// ¿Qué parámetros acepta window.print()?",
    question: "¿Qué argumentos recibe `window.print()`?",
    hint: "No recibe parámetros.",
    options: [
      { text: "Ninguno (sin parámetros)", correct: true, feedback: "✅ window.print() no recibe argumentos." },
      { text: "Un selector CSS del elemento a imprimir", correct: false, feedback: "❌ No recibe un selector CSS; se suele usar CSS @media print para controlar qué se imprime." },
      { text: "Un objeto de configuración de márgenes y papel", correct: false, feedback: "❌ No acepta opciones de configuración de página." },
      { text: "Un callback obligatorio", correct: false, feedback: "❌ No recibe callbacks; existen los eventos beforeprint y afterprint." },
    ],
    explanation: "`window.print()` se invoca sin parámetros.",
  },
  {
    code: 'window.addEventListener("beforeprint", () => {\n  console.log("Por imprimir");\n});',
    question: "¿Cuándo se dispara el evento `beforeprint` en `window`?",
    hint: "Cuando el documento está por imprimirse o previsualizarse para impresión.",
    options: [
      { text: "Cuando el documento está por imprimirse o previsualizarse para impresión", correct: true, feedback: "✅ beforeprint se dispara cuando el documento está a punto de imprimirse o mostrarse en vista previa de impresión." },
      { text: "Solo después de que el papel sale de la impresora física", correct: false, feedback: "❌ No garantiza impresión física; se asocia al ciclo de impresión/previsualización del documento." },
      { text: "Cada vez que cambia el tamaño de la ventana", correct: false, feedback: "❌ Ese es el evento resize." },
      { text: "Al cargar el DOM por primera vez", correct: false, feedback: "❌ Ese es DOMContentLoaded." },
    ],
    explanation: "El evento `beforeprint` se dispara cuando el documento está por imprimirse o previsualizarse.",
  },
  {
    code: 'window.addEventListener("afterprint", () => {\n  console.log("Fin del ciclo de impresión");\n});',
    question: "⚠️ Caso trampa: ¿cuándo se dispara el evento `afterprint`?",
    hint: "Cuando el documento termina de imprimirse o se descarta/cierra el diálogo de impresión.",
    options: [
      { text: "Cuando termina la impresión o se cierra/cancela el diálogo de impresión", correct: true, feedback: "✅ afterprint se dispara cuando se completa la impresión o se cierra/cancela el diálogo." },
      { text: "Solo si el usuario confirma la impresión (nunca si cancela)", correct: false, feedback: "❌ También puede dispararse al cancelar o cerrar el diálogo de impresión." },
      { text: "Antes de abrir el diálogo", correct: false, feedback: "❌ Antes se dispara beforeprint; después, afterprint." },
      { text: "Solo en dispositivos móviles", correct: false, feedback: "❌ Es un evento estándar de Window en navegadores web." },
    ],
    explanation: "`afterprint` se dispara tras finalizar la impresión o cerrar/descartar el diálogo de impresión.",
  },
  {
    code: "/* Regla CSS para adaptar el diseño al imprimir */\n@media print {\n  .no-imprimir { display: none; }\n}",
    question: "¿Qué regla CSS permite definir estilos específicos al imprimir un documento?",
    hint: "@media print.",
    options: [
      { text: "@media print", correct: true, feedback: "✅ @media print aplica estilos específicos para medios de impresión." },
      { text: "@media screen", correct: false, feedback: "❌ @media screen aplica a pantallas, no a impresión." },
      { text: "@print-only", correct: false, feedback: "❌ No es una regla CSS estándar." },
      { text: "@page-break", correct: false, feedback: "❌ La media query para impresión es @media print." },
    ],
    explanation: "`@media print` permite ocultar elementos o ajustar tipografías y márgenes al imprimir.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿podés detectar con certeza si el usuario imprimió o canceló desde window.print()?",
    question: "¿Permite `window.print()` saber de forma confiable si el usuario imprimió o canceló?",
    hint: "No: devuelve undefined y el navegador controla el diálogo.",
    options: [
      { text: "No, devuelve undefined y no garantiza confirmación de impresión", correct: true, feedback: "✅ window.print() devuelve undefined y no ofrece un indicador fiable de si el trabajo se imprimió o canceló." },
      { text: "Sí, el valor de retorno es un booleano", correct: false, feedback: "❌ Siempre devuelve undefined." },
      { text: "Sí, lanza una excepción si se cancela", correct: false, feedback: "❌ Cancelar el diálogo no lanza una excepción." },
      { text: "Sí, se lee en navigator.printed", correct: false, feedback: "❌ Esa propiedad no existe." },
    ],
    explanation: "`window.print()` devuelve `undefined` y no informa si el usuario completó o canceló la impresión.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿qué atributo suele requerir un <iframe> con sandbox para permitir window.print()?",
    question: "En un `<iframe>` con `sandbox`, ¿qué valor permite abrir modales/diálogos como `window.print()`?",
    hint: "allow-modal.",
    options: [
      { text: "allow-modal", correct: true, feedback: "✅ En iframes sandboxed, allow-modal habilita el uso de diálogos modales como window.print()." },
      { text: "allow-print-only", correct: false, feedback: "❌ Ese valor no existe en el atributo sandbox." },
      { text: "allow-popups-only", correct: false, feedback: "❌ Para diálogos modales en un iframe sandboxed se usa allow-modal." },
      { text: "Ninguno, siempre está prohibido en iframes", correct: false, feedback: "❌ Con allow-modal puede permitirse según la configuración del sandbox." },
    ],
    explanation: "El valor `allow-modal` en `sandbox` permite abrir diálogos modales desde el `<iframe>`.",
  },
  {
    code: "// ¿Qué ocurre si se llama window.print() mientras el documento aún está cargando?",
    question: "¿Cómo se comporta `window.print()` si se invoca mientras el documento todavía se está cargando?",
    hint: "Espera a que termine de cargar el documento antes de abrir el diálogo.",
    options: [
      { text: "Espera a que el documento termine de cargarse antes de abrir el diálogo", correct: true, feedback: "✅ Si el documento aún está cargando, se completa la carga antes de abrir el diálogo de impresión." },
      { text: "Cancela la carga de la página", correct: false, feedback: "❌ No cancela la carga del documento." },
      { text: "Lanza un SyntaxError", correct: false, feedback: "❌ Es una llamada válida." },
      { text: "Imprime una página en blanco de inmediato", correct: false, feedback: "❌ Espera a que termine de cargar el documento." },
    ],
    explanation: "Si el documento todavía está cargando al invocar `window.print()`, se aguarda a que finalice la carga antes de abrir el diálogo.",
  },
  {
    code: "// ⚠️ Caso trampa: ¿es buena práctica llamar a window.print() automáticamente al entrar a una página sin acción del usuario?",
    question: "¿Por qué conviene disparar `window.print()` tras una acción del usuario (como un clic en 'Imprimir')?",
    hint: "Evita interrupciones inesperadas y bloqueos del navegador ante llamadas automáticas o repetidas.",
    options: [
      { text: "Evita interrumpir al usuario de golpe y reduce bloqueos o molestias del navegador", correct: true, feedback: "✅ Asociarlo a una acción explícita del usuario mejora la experiencia y evita interrupciones no deseadas." },
      { text: "Porque window.print() falla si no ocurre dentro de un click", correct: false, feedback: "❌ Puede llamarse desde código, pero hacerlo sin intención del usuario molesta y puede verse restringido." },
      { text: "Porque no funciona en aplicaciones web modernas", correct: false, feedback: "❌ Funciona en aplicaciones web modernas; la clave es la UX y el manejo de estilos." },
      { text: "Porque reemplaza a @media print", correct: false, feedback: "❌ @media print sigue siendo clave para los estilos de impresión." },
    ],
    explanation: "Disparar `window.print()` tras una acción explícita del usuario evita interrupciones inesperadas y mejora la experiencia.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás window.print(): retorno undefined, eventos beforeprint/afterprint, @media print y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de retorno undefined, allow-modal o ciclo de eventos que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: window.print() abre el diálogo de impresión del documento actual y devuelve undefined." };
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

function WindowPrintChallenge() {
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
  windowPrint: {
    emoji: "🖨️",
    title: "window.print()",
    desc: "abre el diálogo de impresión del documento actual y devuelve undefined",
    color: "#38bdf8",
    code: "window.print(); // devuelve undefined",
    role: "Centro de esta página: solicita imprimir el documento actual mediante el diálogo del navegador.",
    extremo: "WEB API · WINDOW",
    accion: "ABRE DIÁLOGO IMPRIMIR",
    retorno: "undefined",
    muta: "NO",
    costo: "Síncrono / UI",
  },
  beforeAfterPrint: {
    emoji: "🔁",
    title: "beforeprint / afterprint",
    desc: "eventos de Window antes y después del ciclo de impresión",
    color: "#4ade80",
    code: 'window.addEventListener("afterprint", () => { /* limpiar */ });',
    role: "Permiten preparar o restaurar estados o vistas alrededor del proceso de impresión.",
    extremo: "EVENTOS WINDOW",
    accion: "GANCHOS DE IMPRESIÓN",
    retorno: "Evento",
    muta: "Según handler",
    costo: "Por evento",
  },
  mediaPrint: {
    emoji: "🎨",
    title: "@media print",
    desc: "regla CSS para adaptar el diseño al imprimir",
    color: "#fbbf24",
    code: "@media print { .no-print { display: none; } }",
    role: "Controla visibilidad, tipografía, saltos de página y márgenes exclusivamente al imprimir.",
    extremo: "ESTILOS CSS",
    accion: "ADAPTA DISEÑO IMPRESO",
    retorno: "Regla CSS",
    muta: "NO",
    costo: "Render CSS",
  },
  windowClose: {
    emoji: "❎",
    title: "window.close()",
    desc: "otro método de instancia de Window sobre la ventana actual",
    color: "#c084fc",
    code: "window.close();",
    role: "Método de Window enfocado en cerrar la ventana o pestaña cuando aplica, a diferencia de imprimir el documento.",
    extremo: "CICLO DE VENTANA",
    accion: "CIERRA VENTANA",
    retorno: "undefined",
    muta: "Cierra ventana",
    costo: "UI",
  },
};

function WindowPrintConceptMap() {
  const [selected, setSelected] = useState("windowPrint");

  const positions = {
    windowPrint: { x: 330, y: 170 },
    beforeAfterPrint: { x: 40, y: 20 },
    mediaPrint: { x: 620, y: 20 },
    windowClose: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "wpConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-ba", target: "beforeAfterPrint", sh: "l", th: "b", label: "eventos del ciclo", color: "#4ade80", animated: true },
    { id: "e-mp", target: "mediaPrint", sh: "r", th: "b", label: "estilos al imprimir", color: "#fbbf24" },
    { id: "e-wc", target: "windowClose", sh: "b", th: "t", label: "otra API de Window", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "windowPrint",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "windowPrint" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:window-print") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:window-print", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre window.print() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function WindowPrintPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🖨️</div>
        <div>
          <span className="push-hero-badge">📄 Window API</span>
          <h1 className="push-hero-title">window.print()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>window.print()</code> abre el diálogo de impresión para imprimir el documento actual del navegador. No recibe parámetros y devuelve <code>undefined</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de instancia de <code>Window</code> que solicita al navegador mostrar la interfaz de impresión (o guardar como PDF según el entorno) para el documento cargado.
        </p>
        <CodeBlock code={'document.querySelector("#imprimir").addEventListener("click", () => {\n  window.print();\n});'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Permitir al usuario imprimir o exportar a PDF la vista actual desde un botón o acción explícita</li>
          <li>Integrarse con <code>@media print</code> para ocultar navegación, botones o elementos innecesarios en papel</li>
          <li>Coordinar preparación y limpieza visual mediante los eventos <code>beforeprint</code> y <code>afterprint</code></li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Al invocarse, abre el diálogo de impresión del documento actual (si el documento aún está cargando, aguarda a que termine de cargar antes de abrirlo). En la mayoría de navegadores bloquea la ejecución mientras el diálogo permanece abierto, aunque en ciertos casos o versiones de Safari puede retornar de inmediato.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>ninguno</code></p>
            <p className="param-note">
              No acepta argumentos; el formato de impresión se adapta con CSS (<code>@media print</code>) y el diálogo del navegador.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>undefined</code></p>
            <p className="param-note">
              No devuelve un estado de éxito o cancelación; usá <code>beforeprint</code> y <code>afterprint</code> si necesitás reaccionar al ciclo.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Explorá escenarios habituales y casos trampa de <code>window.print()</code>, eventos de impresión y restricciones en <code>&lt;iframe&gt;</code>.
        </p>
        <WindowPrintSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <WindowPrintExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de invocación sin mutar el DOM</h3>
        <WindowPrintDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Disparar impresión desde un botón</h4>
            <CodeBlock code={'const btn = document.getElementById("btn-print");\nbtn.addEventListener("click", () => {\n  window.print();\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Reaccionar con beforeprint y afterprint</h4>
            <CodeBlock code={'window.addEventListener("beforeprint", () => {\n  console.log("Preparando documento para imprimir");\n});\nwindow.addEventListener("afterprint", () => {\n  console.log("Diálogo de impresión cerrado");\n});'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: esperar un booleano de confirmación en el retorno</h4>
            <CodeBlock code={'const resultado = window.print();\nconsole.log(resultado); // undefined (no indica si imprimió o canceló)'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Suponer que el retorno indica si se imprimió</strong>
              <code>window.print()</code> devuelve <code>undefined</code>; no confirma si el usuario imprimió o canceló.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Olvidar @media print en el diseño</strong>
              Sin reglas <code>@media print</code>, barras de navegación o botones interactivos pueden aparecer tal cual en la impresión.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Ignorar restricciones de sandbox o llamadas automáticas molestas</strong>
              Dentro de un <code>&lt;iframe&gt;</code> sandboxed se requiere <code>allow-modal</code>, y conviene llamar a <code>window.print()</code> tras una acción explícita del usuario.
            </div>
          </div>
        </div>

        <WindowPrintChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Comprobantes, reportes o resúmenes en pantalla:</strong> ofrecer impresión directa o guardado en PDF con diseño limpio mediante <code>@media print</code>.</li>
          <li><Briefcase size={14} /> <strong>Vistas de lectura o artículos:</strong> ocultar menús laterales y controles al imprimir el documento actual.</li>
          <li><Briefcase size={14} /> <strong>Ajustes temporales de interfaz:</strong> usar <code>beforeprint</code> y <code>afterprint</code> para adaptar elementos durante el proceso de impresión.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <WindowPrintConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>window.print()</code> es como <strong>presionar el botón para abrir la ventana de impresión de tu hoja actual</strong>: el navegador abre su diálogo para imprimir o guardar como PDF sin devolver un comprobante de si el usuario completó o canceló el paso.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/print" target="_blank" rel="noreferrer">
              Window: print() method
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Window/beforeprint_event" target="_blank" rel="noreferrer">
              Window: beforeprint event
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
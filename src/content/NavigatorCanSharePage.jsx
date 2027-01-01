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
import "./NavigatorCanSharePage.css";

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
function CanShareFlowNode({ data }) {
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

function CanShareConceptNode({ data }) {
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

const nodeTypes = { ncsFlow: CanShareFlowNode, ncsConcept: CanShareConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INITIAL_PROPS = [
  { key: "title", label: "title", sample: '"Resumen"', active: true, unsupportedFile: false },
  { key: "text", label: "text", sample: '"Archivo listo para compartir"', active: false, unsupportedFile: false },
  { key: "url", label: "url", sample: '"https://ejemplo.dev/recurso"', active: false, unsupportedFile: false },
  { key: "files", label: "files", sample: "[File('reporte.txt')]", active: true, unsupportedFile: false },
];

function NavigatorCanShareSimulator() {
  const [propsList, setPropsList] = useState(INITIAL_PROPS);
  const [status, setStatus] = useState("IDLE"); // IDLE | CHECKED
  const [canResult, setCanResult] = useState(true);
  const [logText, setLogText] = useState(
    'Activá o desactivá propiedades (title, text, url, files), probá "Archivo no admitido" o "Objeto vacío", y ejecutá navigator.canShare(data).'
  );

  const toggleProp = (key) => {
    setStatus("IDLE");
    setPropsList((prev) =>
      prev.map((p) => (p.key === key ? { ...p, active: !p.active } : p))
    );
  };

  const evaluateCanShare = (customList = propsList) => {
    const active = customList.filter((p) => p.active);
    const filesItem = active.find((p) => p.key === "files");

    if (active.length === 0) {
      setCanResult(false);
      setStatus("CHECKED");
      setLogText(
        "navigator.canShare({}) → false: el objeto data no contiene propiedades conocidas compartibles."
      );
      return;
    }

    if (filesItem && filesItem.unsupportedFile) {
      setCanResult(false);
      setStatus("CHECKED");
      setLogText(
        "navigator.canShare({ files }) → false: el tipo o conjunto de archivos especificado no es admitido para compartir."
      );
      return;
    }

    setCanResult(true);
    setStatus("CHECKED");
    setLogText(
      `navigator.canShare(data) → true: los datos (${active.map((a) => a.label).join(", ")}) son válidos para navigator.share(data).`
    );
  };

  const setUnsupportedFileScenario = () => {
    const next = [
      { key: "title", label: "title", sample: '"Binario"', active: false, unsupportedFile: false },
      { key: "text", label: "text", sample: '"Texto"', active: false, unsupportedFile: false },
      { key: "url", label: "url", sample: '"https://ejemplo.dev"', active: false, unsupportedFile: false },
      { key: "files", label: "files", sample: "[File('bloqueado.exe', { type: 'application/x-msdownload' })]", active: true, unsupportedFile: true },
    ];
    setPropsList(next);
    evaluateCanShare(next);
  };

  const setEmptyObjectScenario = () => {
    const next = propsList.map((p) => ({ ...p, active: false, unsupportedFile: false }));
    setPropsList(next);
    evaluateCanShare(next);
  };

  const reset = () => {
    setPropsList(INITIAL_PROPS);
    setCanResult(true);
    setStatus("IDLE");
    setLogText("Simulador restablecido.");
  };

  const activeProps = propsList.filter((p) => p.active);
  const builtDataCode =
    activeProps.length === 0
      ? "{}"
      : `{\n${activeProps.map((p) => `  ${p.label}: ${p.sample}`).join(",\n")}\n}`;

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className="fe-pill-btn active"
            onClick={() => {
              setPropsList(INITIAL_PROPS);
              evaluateCanShare(INITIAL_PROPS);
            }}
          >
            Título + archivo válido (true)
          </button>
          <button className="fe-pill-btn" onClick={setUnsupportedFileScenario}>
            Archivo no admitido (false)
          </button>
          <button className="fe-pill-btn" onClick={setEmptyObjectScenario}>
            Objeto vacío {} (false)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Objeto <code>data</code> evaluado · clic en cada tarjeta para alternar su inclusión
          </div>

          <div className="ncs-fields-grid">
            {propsList.map((p) => {
              const cardCls =
                status === "CHECKED" && p.active
                  ? canResult
                    ? "can-yes"
                    : "can-no"
                  : p.active
                  ? "active"
                  : "";

              return (
                <button
                  key={p.key}
                  type="button"
                  className={`ncs-field-card ${cardCls}`}
                  onClick={() => toggleProp(p.key)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ncs-field-top">
                    <span>campo</span>
                    <span>{p.active ? "INCLUIDO" : "OMITIDO"}</span>
                  </div>
                  <div className="ncs-field-key">{p.label}</div>
                  <div className="ncs-field-val">{p.active ? p.sample : "(no incluido)"}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`const ok = navigator.canShare(${builtDataCode});`} />
          </div>

          <div className="ncs-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "CHECKED" && canResult ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno síncrono de navigator.canShare(data)</div>
          <div className="pop-return-value">
            {status === "CHECKED" ? String(canResult) : "boolean (true | false)"}
          </div>
          <div className="pop-return-type">
            Devuelve un <code>boolean</code> de forma síncrona (no una <code>Promise</code>) indicando si los datos pueden compartirse con <code>navigator.share()</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={() => evaluateCanShare()}>
            <Play size={14} /> Evaluar navigator.canShare(data)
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
          <span className="state-value accent" style={{ fontSize: 11 }}>boolean</span>
          <span className="state-desc">Valor booleano síncrono.</span>
        </div>
        <div className="state-card">
          <span className="state-label">campos</span>
          <span className="state-value">{activeProps.length}</span>
          <span className="state-desc">Propiedades presentes.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <motion.span
            key={`${status}-${canResult}`}
            className={`state-value state-badge ${
              status !== "CHECKED" ? "ncs-wait" : canResult ? "ncs-true" : "ncs-false"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 12 }}
          >
            {status === "CHECKED" ? String(canResult) : "PENDIENTE"}
          </motion.span>
          <span className="state-desc">¿Compartible?</span>
        </div>
        <div className="state-card">
          <span className="state-label">muta</span>
          <span className="state-value" style={{ fontSize: 12 }}>NO</span>
          <span className="state-desc">Solo consulta/valida.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · construir objeto data (title, text, url, files)", line: "const data = { files: [archivo], title: 'Documento' };" },
  { tag: "paso 2 · comprobar con navigator.canShare(data)", line: "const puedeCompartir = navigator.canShare(data); // devuelve boolean" },
  { tag: "paso 3 · ramificar según el booleano devuelto", line: "if (puedeCompartir) { await navigator.share(data); }" },
  { tag: "paso 4 · ofrecer alternativa si devuelve false", line: "else { /* mostrar descarga o mensaje alternativo */ }" },
];

function NavigatorCanShareExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["cs1", "cs2", "cs3", "cs4"];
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
      id: "cs1", type: "ncsFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · DATOS CANDIDATOS", title: "Preparar objeto data", desc: "title, text, url, files", color: "#38bdf8", state: stateOf("cs1") },
    },
    {
      id: "cs2", type: "ncsFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · COMPROBACIÓN", title: "navigator.canShare(data)", desc: "Evalúa si los datos son compartibles", color: "#fbbf24", state: stateOf("cs2") },
    },
    {
      id: "cs3", type: "ncsFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · SI ES true", title: "Invocar navigator.share(data)", desc: "Abre el selector nativo del sistema", color: "#4ade80", state: stateOf("cs3") },
    },
    {
      id: "cs4", type: "ncsFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · SI ES false", title: "Usar ruta alternativa / fallback", desc: "Evita intentar compartir datos no admitidos", color: "#f87171", state: stateOf("cs4") },
    },
  ];

  const edges = [
    ["cs1", "cs2", "pasa data"],
    ["cs2", "cs3", "si devuelve true"],
    ["cs3", "cs4", "o fallback si false"],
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
          <div className="exec-code-header">🖥️ Lógica de navigator.canShare()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se usa navigator.canShare()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve un booleano para validar antes de navigator.share()"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE VERIFICACIÓN DE DATOS
   ══════════════════════════════════════════════ */
function NavigatorCanShareDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Verificando…" : "Simular navigator.canShare({ files })"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 DATA</span>
            <span className="mut-side-title">{'{ files }'}</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 12 }}>{"{ title, text, url, files }"}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">canShare()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "✔️ BOOLEAN" : "⏳ CONSULTA"}
            </span>
            <span className="mut-side-title">retorno</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">devuelve</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "true / false" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular navigator.canShare({ files }) para ver cómo verifica los datos."}
        {phase === "running" && "⚙️ Comprobando si los datos son compartibles…"}
        {phase === "done" && "✅ Verificado: navigator.canShare() devuelve un booleano indicando si los datos pueden compartirse con navigator.share()."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "const archivo = new File(['contenido'], 'nota.txt', { type: 'text/plain' });\nconst puede = navigator.canShare({ files: [archivo] });",
    question: "¿Qué devuelve `navigator.canShare(data)` y qué evalúa?",
    hint: "Devuelve un booleano que indica si los datos especificados pueden compartirse con navigator.share().",
    options: [
      { text: "Un booleano que indica si los datos especificados son compartibles mediante navigator.share()", correct: true, feedback: "✅ navigator.canShare(data) devuelve un booleano indicando si los datos pueden compartirse." },
      { text: "Una Promise que abre el menú nativo de compartir", correct: false, feedback: "❌ navigator.canShare() devuelve un booleano síncrono, no abre el menú de compartir." },
      { text: "El archivo comprimido en base64", correct: false, feedback: "❌ Devuelve un valor booleano." },
      { text: "La cantidad de aplicaciones instaladas en el dispositivo", correct: false, feedback: "❌ Indica si el objeto de datos puede compartirse." },
    ],
    explanation: "`navigator.canShare(data)` devuelve un booleano indicando si el conjunto de datos puede compartirse.",
  },
  {
    code: "const r = navigator.canShare({ url: 'https://ejemplo.dev' });\nconsole.log(typeof r);",
    question: "⚠️ Caso trampa: a diferencia de `navigator.share()`, ¿qué tipo devuelve `navigator.canShare()`?",
    hint: "Devuelve un boolean directamente, no una Promise.",
    options: [
      { text: '"boolean" (devuelve un booleano directamente, no una Promise)', correct: true, feedback: "✅ navigator.canShare() devuelve un boolean directamente." },
      { text: '"object" (una Promise)', correct: false, feedback: "❌ navigator.canShare() devuelve un boolean, a diferencia de navigator.share() que devuelve una Promise." },
      { text: '"undefined"', correct: false, feedback: "❌ Devuelve un booleano." },
      { text: '"string"', correct: false, feedback: "❌ Devuelve un booleano." },
    ],
    explanation: "`navigator.canShare()` devuelve un `boolean` de forma síncrona.",
  },
  {
    code: "const ok = navigator.canShare({});",
    question: "¿Qué devuelve `navigator.canShare({})` cuando se le pasa un objeto sin propiedades conocidas compartibles?",
    hint: "Devuelve false.",
    options: [
      { text: "false", correct: true, feedback: "✅ Sin propiedades compartibles conocidas, navigator.canShare({}) devuelve false." },
      { text: "true", correct: false, feedback: "❌ Un objeto vacío sin datos compartibles devuelve false." },
      { text: "Lanza excepción siempre", correct: false, feedback: "❌ Devuelve false." },
      { text: "undefined", correct: false, feedback: "❌ Devuelve el booleano false." },
    ],
    explanation: "`navigator.canShare({})` devuelve `false` porque no especifica datos compartibles válidos.",
  },
  {
    code: "if (navigator.canShare && navigator.canShare({ files: misArchivos })) {\n  await navigator.share({ files: misArchivos, title: 'Archivos' });\n}",
    question: "¿Por qué suele usarse `navigator.canShare()` antes de `navigator.share()` al trabajar con `files`?",
    hint: "Para comprobar si el navegador/dispositivo admite compartir esos archivos antes de intentar compartirlos.",
    options: [
      { text: "Para verificar si los archivos o datos especificados son admitidos para compartir antes de llamar a navigator.share()", correct: true, feedback: "✅ Comprobar con navigator.canShare() permite saber si los archivos son compartibles y mostrar una alternativa si devuelve false." },
      { text: "Porque navigator.share() no acepta la propiedad files si no se llama antes a canShare()", correct: false, feedback: "❌ navigator.share() acepta files, pero canShare() permite comprobar previamente si pueden compartirse." },
      { text: "Porque canShare() sube los archivos a un servidor", correct: false, feedback: "❌ No sube archivos a ningún servidor." },
      { text: "Porque borra la propiedad files del objeto", correct: false, feedback: "❌ No modifica el objeto de entrada." },
    ],
    explanation: "`navigator.canShare()` permite comprobar si los datos (como `files`) pueden compartirse antes de invocar `navigator.share()`.",
  },
  {
    code: "const data = { title: 'Nota', text: 'Hola', extraProp: 123 };\nconst res = navigator.canShare(data);",
    question: "¿Qué sucede con una propiedad desconocida como `extraProp` dentro del objeto pasado a `navigator.canShare()`?",
    hint: "Las propiedades desconocidas se ignoran.",
    options: [
      { text: "Es ignorada al evaluar si los datos pueden compartirse", correct: true, feedback: "✅ Las propiedades desconocidas se ignoran." },
      { text: "Hace que canShare() devuelva siempre false", correct: false, feedback: "❌ Las propiedades desconocidas se ignoran." },
      { text: "Se convierte automáticamente en url", correct: false, feedback: "❌ No modifica ni convierte propiedades desconocidas." },
      { text: "Lanza SyntaxError", correct: false, feedback: "❌ No lanza SyntaxError." },
    ],
    explanation: "Las propiedades desconocidas para la API se ignoran.",
  },
  {
    code: "// ¿Qué relación existe entre navigator.canShare(data) y navigator.share(data)?",
    question: "⚠️ Caso trampa: si `navigator.canShare(data)` devuelve `false`, ¿qué significa respecto a `navigator.share(data)`?",
    hint: "Que esos datos no pueden compartirse con navigator.share() en ese contexto/dispositivo.",
    options: [
      { text: "Que esos datos no pueden compartirse mediante navigator.share() (llamarlo con esos datos fallará o no será compatible)", correct: true, feedback: "✅ Si navigator.canShare(data) devuelve false, los datos no son compartibles con navigator.share()." },
      { text: "Que navigator.share(data) se ejecutará de forma síncrona", correct: false, feedback: "❌ navigator.share() siempre devuelve una Promise." },
      { text: "Que el usuario ya compartió el contenido", correct: false, feedback: "❌ No realiza ninguna acción de compartir." },
      { text: "Que la página está en modo offline permanente", correct: false, feedback: "❌ Refiere a la compatibilidad/validez de los datos para compartir." },
    ],
    explanation: "Si `navigator.canShare(data)` devuelve `false`, el conjunto de datos no puede compartirse con `navigator.share()`.",
  },
  {
    code: "// Comprobación segura de existencia del método antes de invocarlo:\nif (typeof navigator.canShare === 'function') { /* ... */ }",
    question: "¿Por qué conviene verificar que `navigator.canShare` exista antes de llamarlo?",
    hint: "Para evitar errores en navegadores o entornos donde el método no esté disponible.",
    options: [
      { text: "Para evitar llamar a undefined en entornos o navegadores que no implementen navigator.canShare()", correct: true, feedback: "✅ Verificar su existencia evita errores en navegadores o contextos donde aún no esté disponible." },
      { text: "Porque canShare() es una palabra reservada de JavaScript", correct: false, feedback: "❌ No es una palabra reservada; es un método de navigator." },
      { text: "Porque solo funciona dentro de bucles for", correct: false, feedback: "❌ No requiere un bucle for." },
      { text: "Porque cambia el valor de navigator.share", correct: false, feedback: "❌ No altera navigator.share." },
    ],
    explanation: "Comprobar la existencia de `navigator.canShare` evita errores de tipo en entornos sin soporte.",
  },
  {
    code: "const puede = navigator.canShare({ url: '' });",
    question: "¿Cómo trata `navigator.canShare()` una propiedad `url: ''` (cadena vacía)?",
    hint: "En Web Share API, una cadena vacía en url hace referencia a la URL actual.",
    options: [
      { text: "La trata como referencia a la URL de la página actual", correct: true, feedback: "✅ Una cadena vacía en url hace referencia a la URL de la página actual." },
      { text: "La trata como un número", correct: false, feedback: "❌ No la convierte en número." },
      { text: "Elimina navigator del objeto global", correct: false, feedback: "❌ No modifica navigator." },
      { text: "Devuelve una Promise", correct: false, feedback: "❌ navigator.canShare() devuelve un booleano." },
    ],
    explanation: "Una cadena vacía `\"\"` en `url` hace referencia a la URL de la página actual.",
  },
  {
    code: "// ¿Dónde se encuentra disponible navigator.canShare()?",
    question: "¿En qué objeto y contexto está disponible `navigator.canShare()`?",
    hint: "En la interfaz Navigator dentro de contextos seguros.",
    options: [
      { text: "En navigator (interfaz Navigator) en contextos seguros", correct: true, feedback: "✅ Está disponible en navigator en contextos seguros." },
      { text: "En el objeto Math", correct: false, feedback: "❌ Pertenece a Navigator, no a Math." },
      { text: "En el objeto JSON", correct: false, feedback: "❌ Pertenece a Navigator." },
      { text: "Solo en el servidor Node.js", correct: false, feedback: "❌ Es una API del navegador." },
    ],
    explanation: "`navigator.canShare()` forma parte de la interfaz `Navigator` en contextos seguros del navegador.",
  },
  {
    code: "// ¿Qué método abre realmente el menú nativo para compartir los datos una vez validados?",
    question: "¿Qué método se invoca después de validar con `navigator.canShare(data)` para efectuar la compartición?",
    hint: "navigator.share(data).",
    options: [
      { text: "navigator.share(data)", correct: true, feedback: "✅ navigator.share(data) es el método que invoca el mecanismo nativo para compartir los datos." },
      { text: "navigator.canShare(data)", correct: false, feedback: "❌ canShare() solo comprueba si puede compartirse; share() realiza la compartición." },
      { text: "window.print()", correct: false, feedback: "❌ window.print() abre el diálogo de impresión." },
      { text: "history.pushState()", correct: false, feedback: "❌ history.pushState() manipula el historial de navegación." },
    ],
    explanation: "`navigator.canShare(data)` valida/comprueba y `navigator.share(data)` invoca la compartición.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás navigator.canShare(): retorno booleano síncrono, validación de datos/archivos y uso junto a navigator.share()." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de retorno booleano o validación que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los distintos escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: navigator.canShare(data) devuelve un boolean indicando si los datos pueden compartirse." };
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

function NavigatorCanShareChallenge() {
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
  canShare: {
    emoji: "✔️",
    title: "navigator.canShare()",
    desc: "comprueba si los datos especificados pueden compartirse con navigator.share()",
    color: "#38bdf8",
    code: "const ok = navigator.canShare({ files: [archivo] }); // boolean",
    role: "Centro de esta página: método de Navigator que devuelve un booleano indicando si el objeto de datos puede compartirse.",
    extremo: "VERIFICACIÓN PREVIA",
    accion: "VALIDA DATOS",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1) / comprobación",
  },
  shareMethod: {
    emoji: "🚀",
    title: "navigator.share()",
    desc: "invoca el mecanismo nativo de compartir y devuelve una Promise",
    color: "#4ade80",
    code: "if (navigator.canShare(data)) {\n  await navigator.share(data);\n}",
    role: "Ejecuta la acción de compartir tras comprobar que los datos son compatibles.",
    extremo: "ACCIÓN NATIVA",
    accion: "ABRE MENÚ COMPARTIR",
    retorno: "Promise<undefined>",
    muta: "NO",
    costo: "Asíncrono / UI nativa",
  },
  filesProp: {
    emoji: "📎",
    title: "Propiedad files",
    desc: "arreglo de archivos a compartir, habitual motivo de verificación con canShare()",
    color: "#fbbf24",
    code: "const file = new File(['datos'], 'ejemplo.txt', { type: 'text/plain' });",
    role: "Permite validar si el conjunto de archivos es admitido para compartir en el entorno actual.",
    extremo: "ARCHIVOS",
    accion: "COMPRUEBA ADMISIÓN",
    retorno: "Array<File>",
    muta: "NO",
    costo: "O(n) archivos",
  },
  fallbackUi: {
    emoji: "🛟",
    title: "Ruta alternativa",
    desc: "plan de respaldo cuando navigator.canShare(data) devuelve false",
    color: "#c084fc",
    code: "if (!navigator.canShare?.(data)) {\n  mostrarDescargaDirecta();\n}",
    role: "Permite adaptar la interfaz si el navegador o dispositivo no admite compartir esos datos.",
    extremo: "DEGRADACIÓN ELEGANTE",
    accion: "ALTERNATIVA EN UI",
    retorno: "Flujo condicional",
    muta: "NO",
    costo: "O(1)",
  },
};

function NavigatorCanShareConceptMap() {
  const [selected, setSelected] = useState("canShare");

  const positions = {
    canShare: { x: 330, y: 170 },
    shareMethod: { x: 40, y: 20 },
    filesProp: { x: 620, y: 20 },
    fallbackUi: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "ncsConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-sm", target: "shareMethod", sh: "l", th: "b", label: "antecede a share()", color: "#4ade80", animated: true },
    { id: "e-fp", target: "filesProp", sh: "r", th: "b", label: "valida files y data", color: "#fbbf24" },
    { id: "e-fu", target: "fallbackUi", sh: "b", th: "t", label: "si devuelve false", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "canShare",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "canShare" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:navigator-can-share") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:navigator-can-share", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre navigator.canShare() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NavigatorCanSharePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✔️</div>
        <div>
          <span className="push-hero-badge">📄 Web Share API</span>
          <h1 className="push-hero-title">navigator.canShare()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>navigator.canShare(data)</code> de la interfaz <code>Navigator</code> devuelve un valor booleano que indica si el objeto de datos especificado (como texto, URL o archivos) puede compartirse de forma válida mediante <code>navigator.share()</code>.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un método de consulta y validación de la <strong>Web Share API</strong> pensado para comprobar previamente si un conjunto de datos —especialmente cuando incluye archivos— es compartible antes de intentar abrir el menú nativo con <code>navigator.share()</code>.
        </p>
        <CodeBlock code={'const archivo = new File(["Hola"], "nota.txt", { type: "text/plain" });\nconst puedeCompartir = navigator.canShare({ files: [archivo] });\nconsole.log(puedeCompartir); // boolean'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Comprobar si los archivos o datos seleccionados son admitidos para compartir antes de invocar <code>navigator.share()</code></li>
          <li>Decidir si mostrar u ocultar un botón de compartir o ofrecer una opción alternativa cuando devuelve <code>false</code></li>
          <li>Evitar intentos innecesarios de compartir datos o tipos de archivo no compatibles</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe un parámetro opcional <code>data</code> con propiedades como <code>title</code>, <code>text</code>, <code>url</code> o <code>files</code> (las propiedades desconocidas se ignoran). Evalúa si el conjunto de datos es compartible en el contexto actual y devuelve un <code>boolean</code> de forma síncrona (<code>true</code> si puede compartirse con <code>navigator.share()</code> o <code>false</code> en caso contrario).
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>data</code> (opcional)</p>
            <p className="param-note">
              Objeto con datos a validar, como <code>title</code>, <code>text</code>, <code>url</code> y <code>files</code>. Las propiedades desconocidas se ignoran.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>boolean</code></p>
            <p className="param-note">
              Devuelve <code>true</code> si los datos especificados pueden compartirse mediante <code>navigator.share()</code>, o <code>false</code> si no.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Alterná campos de <code>data</code> o probá casos como un archivo no admitido o un objeto vacío para ver el booleano devuelto por <code>navigator.canShare()</code>.
        </p>
        <NavigatorCanShareSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NavigatorCanShareExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de verificación de datos</h3>
        <NavigatorCanShareDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Validar archivos antes de llamar a navigator.share()</h4>
            <CodeBlock code={'const payload = { files: [miArchivo], title: "Reporte" };\n\nif (navigator.canShare && navigator.canShare(payload)) {\n  await navigator.share(payload);\n} else {\n  console.log("No se puede compartir este contenido con Web Share API");\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Comprobar un objeto sin datos compartibles</h4>
            <CodeBlock code={'console.log(navigator.canShare({})); // false'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: tratar el retorno de canShare() como una Promise</h4>
            <CodeBlock code={'// navigator.canShare() devuelve un booleano directamente, no una Promise:\nconst esValido = navigator.canShare({ url: "https://ejemplo.dev" });\nif (esValido) {\n  await navigator.share({ url: "https://ejemplo.dev" });\n}'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Hacer await sobre navigator.canShare()</strong>
              <code>navigator.canShare()</code> devuelve un <code>boolean</code> de forma síncrona; <code>navigator.share()</code> es quien devuelve una <code>Promise</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No prever el caso en que devuelve false</strong>
              Si devuelve <code>false</code>, conviene contar con un plan alternativo (como descarga directa o deshabilitar el botón).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No comprobar si navigator.canShare existe</strong>
              Verificar su presencia antes de invocarlo previene errores en entornos que no lo exponen.
            </div>
          </div>
        </div>

        <NavigatorCanShareChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Compartir archivos generados o adjuntos:</strong> verificar si los archivos son compartibles antes de abrir el menú de compartir.</li>
          <li><Briefcase size={14} /> <strong>Control dinámico de botones en la interfaz:</strong> adaptar la acción disponible según lo que soporte el entorno para esos datos.</li>
          <li><Briefcase size={14} /> <strong>Respaldo ante datos no compartibles:</strong> redirigir a una alternativa cuando <code>navigator.canShare()</code> retorna <code>false</code>.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NavigatorCanShareConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>navigator.canShare(data)</code> es como <strong>revisar las medidas y reglas de equipaje en el mostrador antes de despachar la maleta</strong>: te dice al instante (<code>true</code> o <code>false</code>) si ese paquete puede pasar con <code>navigator.share()</code> sin tener que abrir el trámite a ciegas.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Navigator/canShare" target="_blank" rel="noreferrer">
              Navigator: canShare() method
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Web_Share_API" target="_blank" rel="noreferrer">
              Web Share API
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
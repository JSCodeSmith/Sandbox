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
import "./NavigatorSharePage.css";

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
function ShareFlowNode({ data }) {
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

function ShareConceptNode({ data }) {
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

const nodeTypes = { nsFlow: ShareFlowNode, nsConcept: ShareConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const INITIAL_FIELDS = [
  { key: "title", label: "title", sample: '"Guía Web Share"', active: true },
  { key: "text", label: "text", sample: '"Compartido desde el navegador"', active: true },
  { key: "url", label: "url", sample: '"https://ejemplo.dev/articulo"', active: true },
  { key: "files", label: "files", sample: "[File('nota.txt')]", active: false },
];

function NavigatorShareSimulator() {
  const [fields, setFields] = useState(INITIAL_FIELDS);
  const [scenario, setScenario] = useState("USER_CLICK_OK"); // USER_CLICK_OK | USER_CANCEL | NO_ACTIVATION
  const [status, setStatus] = useState("IDLE"); // IDLE | OPENING | RESOLVED | REJECTED
  const [outcome, setOutcome] = useState("Promise<undefined>");
  const [logText, setLogText] = useState(
    'Marcá o desmarcá campos (title, text, url, files), elegí un escenario y presioná "Llamar navigator.share(data)".'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const toggleField = (key) => {
    if (status === "OPENING") return;
    setFields((prev) => prev.map((f) => (f.key === key ? { ...f, active: !f.active } : f)));
  };

  const activeFields = fields.filter((f) => f.active);

  const builtObjectCode =
    activeFields.length === 0
      ? "{}"
      : `{\n${activeFields.map((f) => `  ${f.label}: ${f.sample}`).join(",\n")}\n}`;

  const runShare = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("OPENING");
    setOutcome("Promise <pending>");
    setLogText("Verificando contexto seguro (HTTPS), activación de usuario y datos...");

    timerRef.current = setTimeout(() => {
      if (scenario === "NO_ACTIVATION") {
        setStatus("REJECTED");
        setOutcome("NotAllowedError");
        setLogText(
          "Rechazada (NotAllowedError): navigator.share() requiere activación transitoria del usuario (por ejemplo, un clic) y un contexto seguro."
        );
        return;
      }

      if (activeFields.length === 0) {
        setStatus("REJECTED");
        setOutcome("TypeError: No known share data");
        setLogText(
          "Rechazada: el objeto data debe incluir al menos una propiedad conocida (title, text, url o files)."
        );
        return;
      }

      if (scenario === "USER_CANCEL") {
        setStatus("REJECTED");
        setOutcome("AbortError");
        setLogText(
          "Rechazada (AbortError): el usuario cerró o canceló el diálogo nativo de compartir."
        );
        return;
      }

      setStatus("RESOLVED");
      setOutcome("Promise resuelve en undefined");
      setLogText(
        `Resuelta (undefined): se enviaron ${activeFields.map((f) => f.label).join(", ")} al destino seleccionado.`
      );
    }, 550);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setFields(INITIAL_FIELDS);
    setScenario("USER_CLICK_OK");
    setStatus("IDLE");
    setOutcome("Promise<undefined>");
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${scenario === "USER_CLICK_OK" ? "active" : ""}`}
            onClick={() => setScenario("USER_CLICK_OK")}
          >
            Clic usuario → Éxito
          </button>
          <button
            className={`fe-pill-btn ${scenario === "USER_CANCEL" ? "active" : ""}`}
            onClick={() => setScenario("USER_CANCEL")}
          >
            Usuario cancela (AbortError)
          </button>
          <button
            className={`fe-pill-btn ${scenario === "NO_ACTIVATION" ? "active" : ""}`}
            onClick={() => setScenario("NO_ACTIVATION")}
          >
            Sin clic usuario (NotAllowedError)
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Datos a compartir: clic en cada tarjeta para incluir o excluir la propiedad
          </div>

          <div className="ns-options-grid">
            {fields.map((f) => {
              const cls = status === "RESOLVED" && f.active ? "sent" : f.active ? "enabled" : "";
              return (
                <button
                  key={f.key}
                  type="button"
                  className={`ns-opt-card ${cls}`}
                  onClick={() => toggleField(f.key)}
                  style={{ textAlign: "left", cursor: "pointer" }}
                >
                  <div className="ns-opt-top">
                    <span>propiedad</span>
                    <span>{f.active ? "INCLUIDA" : "OMITIDA"}</span>
                  </div>
                  <div className="ns-opt-key">{f.label}</div>
                  <div className="ns-opt-val">{f.active ? f.sample : "(no enviada)"}</div>
                </button>
              );
            })}
          </div>

          <div style={{ marginTop: 12 }}>
            <CodeBlock code={`await navigator.share(${builtObjectCode});`} />
          </div>

          <div className="ns-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "RESOLVED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de navigator.share(data)</div>
          <div className="pop-return-value">{outcome}</div>
          <div className="pop-return-type">
            Devuelve una <code>Promise</code> que resuelve en <code>undefined</code> cuando se completa el envío, o rechaza si se cancela o no está permitido.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runShare} disabled={status === "OPENING"}>
            <Play size={14} /> {status === "OPENING" ? "Abriendo menú…" : "Llamar navigator.share(data)"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">contexto</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>HTTPS</span>
          <span className="state-desc">Requiere contexto seguro.</span>
        </div>
        <div className="state-card">
          <span className="state-label">activación</span>
          <span className="state-value" style={{ fontSize: 10 }}>
            {scenario === "NO_ACTIVATION" ? "Sin gesto" : "Gesto usuario"}
          </span>
          <span className="state-desc">Requiere acción del usuario.</span>
        </div>
        <div className="state-card">
          <span className="state-label">campos</span>
          <span className="state-value">{activeFields.length}</span>
          <span className="state-desc">Propiedades activas en data.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={status}
            className={`state-value state-badge ${
              status === "RESOLVED" ? "ns-ok" : status === "REJECTED" ? "ns-err" : "ns-wait"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Resultado de la Promise.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · disparar desde evento de usuario (clic)", line: "btn.addEventListener('click', async () => { // activación transitoria" },
  { tag: "paso 2 · preparar objeto data (title, text, url, files)", line: "const data = { title: 'Artículo', text: 'Leé esto', url: location.href };" },
  { tag: "paso 3 · invocar navigator.share(data)", line: "await navigator.share(data); // abre el menú nativo del dispositivo" },
  { tag: "paso 4 · manejar resolución o rechazo (try / catch)", line: "} catch (err) { /* p. ej. AbortError si el usuario cancela */ }" },
];

function NavigatorShareExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["sh1", "sh2", "sh3", "sh4"];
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
      id: "sh1", type: "nsFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · EVENTO DE USUARIO", title: "Gesto / clic en UI", desc: "Requiere activación transitoria en HTTPS", color: "#38bdf8", state: stateOf("sh1") },
    },
    {
      id: "sh2", type: "nsFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · OBJETO DATA", title: "title, text, url, files", desc: "Al menos una propiedad conocida", color: "#fbbf24", state: stateOf("sh2") },
    },
    {
      id: "sh3", type: "nsFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · MENÚ NATIVO", title: "navigator.share(data)", desc: "Abre el selector nativo del sistema", color: "#c084fc", state: stateOf("sh3") },
    },
    {
      id: "sh4", type: "nsFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · PROMISE", title: "Resuelve o rechaza", desc: "Resuelve en undefined o lanza error", color: "#4ade80", state: stateOf("sh4") },
    },
  ];

  const edges = [
    ["sh1", "sh2", "prepara datos"],
    ["sh2", "sh3", "invoca share()"],
    ["sh3", "sh4", "devuelve Promise"],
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
          <div className="exec-code-header">🖥️ Lógica de navigator.share()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver el flujo de navigator.share()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · invoca el mecanismo nativo y retorna una Promise"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE COMPARTICIÓN NATIVA
   ══════════════════════════════════════════════ */
function NavigatorShareDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Compartiendo…" : "Simular navigator.share({ url, text })"}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 DATA</span>
            <span className="mut-side-title">{'{ url, text }'}</span>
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
          <span className="mut-arrow-label">share()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📤 ENVIADO" : "⏳ MENÚ NATIVO"}
            </span>
            <span className="mut-side-title">promise</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">resuelve en</span>
            <span className="pop-extracted-value" style={{ fontSize: 13, color: done ? "#4ade80" : undefined }}>
              {done ? "undefined" : "—"}
            </span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Simular navigator.share({ url, text }) para ver el resultado de compartir."}
        {phase === "running" && "⚙️ Invocando el mecanismo nativo de compartir del dispositivo…"}
        {phase === "done" && "✅ Resuelto: la Promise de navigator.share() se cumple en undefined cuando el envío se realiza."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "await navigator.share({ title: 'MDN', text: 'Aprende desarrollo web', url: 'https://developer.mozilla.org' });",
    question: "¿Qué hace `navigator.share(data)` cuando se invoca con datos válidos tras una acción del usuario?",
    hint: "Invoca el mecanismo nativo de compartir del dispositivo y devuelve una Promise.",
    options: [
      { text: "Invoca el mecanismo nativo de compartir del dispositivo y devuelve una Promise que resuelve en undefined", correct: true, feedback: "✅ navigator.share() abre el mecanismo nativo de compartir y devuelve una Promise que resuelve en undefined al completarse." },
      { text: "Envía el contenido por correo automáticamente sin mostrar ningún menú ni requerir interacción", correct: false, feedback: "❌ Invoca el mecanismo nativo de compartir del dispositivo donde el usuario elige el destino." },
      { text: "Devuelve un string con la URL acortada", correct: false, feedback: "❌ Devuelve una Promise que resuelve en undefined." },
      { text: "Solo funciona en archivos locales sin conexión a internet", correct: false, feedback: "❌ Requiere contexto seguro (HTTPS) y el mecanismo nativo del dispositivo." },
    ],
    explanation: "`navigator.share()` invoca el mecanismo nativo de compartir del dispositivo y devuelve una `Promise` que resuelve en `undefined`.",
  },
  {
    code: "// Llamar a navigator.share() al cargar la página, sin clic ni gesto del usuario:\nwindow.addEventListener('DOMContentLoaded', () => {\n  navigator.share({ url: 'https://ejemplo.dev' });\n});",
    question: "⚠️ Caso trampa: ¿por qué suele fallar llamar a `navigator.share()` directamente en `DOMContentLoaded` sin interacción del usuario?",
    hint: "Requiere activación transitoria (como un clic de botón).",
    options: [
      { text: "Porque requiere activación transitoria del usuario (por ejemplo, un evento de clic) y no puede lanzarse arbitrariamente por un script", correct: true, feedback: "✅ navigator.share() requiere activación transitoria del usuario, como un clic en un botón." },
      { text: "Porque navigator.share() es un método síncrono", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "Porque nunca acepta la propiedad url", correct: false, feedback: "❌ url es una propiedad válida del objeto data." },
      { text: "Porque solo se puede llamar dentro de un Web Worker", correct: false, feedback: "❌ Web Share API no está disponible en Web Workers." },
    ],
    explanation: "`navigator.share()` requiere activación transitoria (un evento de usuario como un clic).",
  },
  {
    code: "await navigator.share({});",
    question: "⚠️ Caso trampa: si todas las propiedades (`title`, `text`, `url`, `files`) son opcionales, ¿qué pasa si se pasa un objeto vacío `{}` sin ninguna propiedad conocida?",
    hint: "Debe especificarse al menos una propiedad conocida en data.",
    options: [
      { text: "La Promise es rechazada porque debe especificarse al menos una propiedad conocida", correct: true, feedback: "✅ Aunque cada propiedad es opcional, debe incluirse al menos una propiedad conocida." },
      { text: "Comparte la URL de la página actual automáticamente", correct: false, feedback: "❌ Un objeto vacío sin propiedades conocidas provoca rechazo de la Promise." },
      { text: "Resuelve en true", correct: false, feedback: "❌ Rechaza al no haber propiedades conocidas de datos para compartir." },
      { text: "No hace nada ni devuelve Promise", correct: false, feedback: "❌ Devuelve una Promise rechazada." },
    ],
    explanation: "Debe especificarse al menos una propiedad conocida (`title`, `text`, `url` o `files`).",
  },
  {
    code: "const can = navigator.canShare({ files: [new File(['hola'], 'nota.txt', { type: 'text/plain' })] });",
    question: "¿Para qué sirve `navigator.canShare(data)` antes de llamar a `navigator.share(data)`?",
    hint: "Para comprobar si los datos especificados pueden compartirse (especialmente útil al compartir archivos).",
    options: [
      { text: "Para verificar si los datos especificados son compartibles (por ejemplo, si el dispositivo/navegador soporta compartir esos archivos)", correct: true, feedback: "✅ navigator.canShare(data) indica si los datos pueden compartirse con navigator.share()." },
      { text: "Para abrir el menú de compartir sin enviar datos", correct: false, feedback: "❌ No abre el menú de compartir; evalúa si los datos son compartibles." },
      { text: "Para comprimir archivos antes de enviarlos", correct: false, feedback: "❌ No comprime archivos." },
      { text: "Para desactivar el requisito de HTTPS", correct: false, feedback: "❌ Requiere contexto seguro (HTTPS)." },
    ],
    explanation: "`navigator.canShare(data)` devuelve un booleano que indica si los datos especificados son compartibles.",
  },
  {
    code: "try {\n  await navigator.share({ title: 'Nota', text: 'Texto de prueba' });\n} catch (err) {\n  console.log(err.name);\n}",
    question: "¿Qué error suele ocurrir cuando el usuario abre el diálogo de compartir pero lo cancela o cierra?",
    hint: "Se produce un AbortError.",
    options: [
      { text: "AbortError", correct: true, feedback: "✅ Cuando el usuario cancela o aborta la acción de compartir, se rechaza con AbortError." },
      { text: "SyntaxError", correct: false, feedback: "❌ Cancelar el diálogo produce AbortError." },
      { text: "ReferenceError", correct: false, feedback: "❌ No es un ReferenceError." },
      { text: "AggregateError", correct: false, feedback: "❌ AggregateError pertenece a Promise.any(), no a cancelar navigator.share()." },
    ],
    explanation: "Si el usuario cancela o cierra el menú de compartir, la promesa rechaza con `AbortError`.",
  },
  {
    code: "// ¿En qué tipo de contexto está disponible navigator.share()?",
    question: "¿Qué requisito de seguridad exige `navigator.share()`?",
    hint: "Contexto seguro (HTTPS).",
    options: [
      { text: "Contextos seguros (HTTPS)", correct: true, feedback: "✅ navigator.share() está disponible en contextos seguros (HTTPS)." },
      { text: "Solo en páginas HTTP sin cifrado", correct: false, feedback: "❌ Requiere HTTPS (contexto seguro)." },
      { text: "Dentro de Web Workers mediante WorkerNavigator", correct: false, feedback: "❌ No está expuesto en WorkerNavigator." },
      { text: "En cualquier script de servidor Node.js", correct: false, feedback: "❌ Es una API del navegador en la interfaz Navigator." },
    ],
    explanation: "`navigator.share()` está disponible únicamente en contextos seguros (HTTPS).",
  },
  {
    code: "const data = { title: 'Título', text: 'Mensaje', url: 'https://ejemplo.dev' };",
    question: "¿Qué ocurre con las propiedades desconocidas que agregues al objeto `data` pasado a `navigator.share(data)`?",
    hint: "Las propiedades desconocidas para el agente de usuario se ignoran.",
    options: [
      { text: "Son ignoradas por el agente de usuario", correct: true, feedback: "✅ Las propiedades desconocidas se ignoran; solo se evalúan las propiedades reconocidas." },
      { text: "Lanzan un error de compilación en JavaScript", correct: false, feedback: "❌ No lanzan error de compilación; se ignoran." },
      { text: "Se envían como encabezados HTTP adicionales", correct: false, feedback: "❌ No envían encabezados HTTP." },
      { text: "Hacen que el título sea obligatorio", correct: false, feedback: "❌ Todas las propiedades conocidas son opcionales (al menos una debe estar presente)." },
    ],
    explanation: "Las propiedades desconocidas para el agente de usuario se ignoran.",
  },
  {
    code: "// ¿Qué devuelve navigator.share(data)?",
    question: "¿Qué tipo de valor devuelve directamente `navigator.share(data)`?",
    hint: "Una Promise.",
    options: [
      { text: "Una Promise", correct: true, feedback: "✅ navigator.share() devuelve una Promise." },
      { text: "Un booleano true o false", correct: false, feedback: "❌ Ese es el retorno de navigator.canShare(), no de navigator.share()." },
      { text: "Un objeto FileList", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "undefined de forma síncrona", correct: false, feedback: "❌ Es asíncrono y devuelve una Promise." },
    ],
    explanation: "`navigator.share()` devuelve una `Promise`.",
  },
  {
    code: "// Compartir una URL vacía ('') en navigator.share({ url: '' }):",
    question: "¿Qué significa pasar una cadena vacía `url: ''` dentro del objeto de datos de `navigator.share()`?",
    hint: "Hace referencia a la URL de la página actual.",
    options: [
      { text: "Hace referencia a la URL de la página actual", correct: true, feedback: "✅ En navigator.share(), una cadena vacía ('') como url hace referencia a la URL de la página actual." },
      { text: "Invalida la llamada y siempre lanza TypeError", correct: false, feedback: "❌ Una url vacía ('') refiere a la URL de la página actual." },
      { text: "Borra la barra de direcciones del navegador", correct: false, feedback: "❌ No modifica la barra de direcciones." },
      { text: "Equivale a pasar files: []", correct: false, feedback: "❌ Refiere a la URL de la página actual." },
    ],
    explanation: "Una cadena vacía `\"\"` en `url` hace referencia a la URL de la página actual.",
  },
  {
    code: "// ¿Qué es Web Share Target API en comparación con Web Share API?",
    question: "⚠️ Caso trampa: ¿cuál es la diferencia conceptual entre Web Share API (`navigator.share()`) y Web Share Target API?",
    hint: "Web Share API comparte desde tu sitio hacia destinos del sistema; Web Share Target API permite que un sitio se registre como destino para recibir comparticiones.",
    options: [
      { text: "Web Share API invoca el menú nativo para compartir contenido desde la web; Web Share Target API permite que un sitio web se declare como destino para recibir lo que otros comparten", correct: true, feedback: "✅ Web Share API envía/comparte desde tu página; Web Share Target API permite recibir contenido compartido desde otras apps/sitios." },
      { text: "Son dos nombres distintos para el mismo método navigator.share()", correct: false, feedback: "❌ Son APIs distintas con roles complementarios." },
      { text: "Web Share API solo sirve para redes sociales específicas", correct: false, feedback: "❌ Usa el mecanismo nativo de compartir del dispositivo." },
      { text: "Web Share Target API reemplaza a fetch()", correct: false, feedback: "❌ No reemplaza a fetch()." },
    ],
    explanation: "Web Share API permite compartir contenido desde tu web; Web Share Target API permite que tu sitio actúe como destino receptor.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás navigator.share(): activación de usuario, HTTPS, canShare(), propiedades y manejo de errores." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de errores o activación de usuario que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los escenarios en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: navigator.share() requiere HTTPS y gesto de usuario, y devuelve una Promise." };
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

function NavigatorShareChallenge() {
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
  share: {
    emoji: "🚀",
    title: "navigator.share()",
    desc: "invoca el mecanismo nativo de compartir del dispositivo para texto, URLs o archivos",
    color: "#38bdf8",
    code: "await navigator.share({ title: 'Título', text: 'Texto', url: 'https://ejemplo.dev' });",
    role: "Centro de esta página: método de Navigator que abre el selector nativo del sistema y devuelve una Promise.",
    extremo: "WEB SHARE API",
    accion: "COMPARTIR NATIVO",
    retorno: "Promise<undefined>",
    muta: "NO",
    costo: "Asíncrono / UI nativa",
  },
  canShare: {
    emoji: "✔️",
    title: "navigator.canShare()",
    desc: "valida si los datos (especialmente archivos) pueden compartirse",
    color: "#4ade80",
    code: "if (navigator.canShare?.({ files })) {\n  await navigator.share({ files });\n}",
    role: "Comprueba previamente si el conjunto de datos es compartible en el entorno actual.",
    extremo: "VALIDACIÓN",
    accion: "VERIFICA SOPORTE",
    retorno: "boolean",
    muta: "NO",
    costo: "O(1) / validación",
  },
  shareData: {
    emoji: "📦",
    title: "Objeto shareData",
    desc: "propiedades title, text, url y files (al menos una conocida)",
    color: "#fbbf24",
    code: "const data = { title: 'Post', text: 'Resumen', url: location.href };",
    role: "Contiene las propiedades de datos a compartir; las desconocidas son ignoradas.",
    extremo: "PAYLOAD",
    accion: "DESCRIBE CONTENIDO",
    retorno: "Objeto de datos",
    muta: "NO",
    costo: "O(1)",
  },
  userGesture: {
    emoji: "👆",
    title: "Activación de usuario",
    desc: "requiere gesto del usuario (ej. clic) y contexto seguro HTTPS",
    color: "#c084fc",
    code: "boton.addEventListener('click', () => navigator.share({ url: location.href }));",
    role: "Evita ventanas de compartir no solicitadas exigiendo interacción del usuario y contexto seguro.",
    extremo: "SEGURIDAD / UX",
    accion: "EXIGE GESTO + HTTPS",
    retorno: "Requisito de ejecución",
    muta: "NO",
    costo: "O(1)",
  },
};

function NavigatorShareConceptMap() {
  const [selected, setSelected] = useState("share");

  const positions = {
    share: { x: 330, y: 170 },
    canShare: { x: 40, y: 20 },
    shareData: { x: 620, y: 20 },
    userGesture: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "nsConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-cs", target: "canShare", sh: "l", th: "b", label: "valida con canShare()", color: "#4ade80", animated: true },
    { id: "e-sd", target: "shareData", sh: "r", th: "b", label: "recibe title/text/url/files", color: "#fbbf24" },
    { id: "e-ug", target: "userGesture", sh: "b", th: "t", label: "requiere clic + HTTPS", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "share",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "share" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:navigator-share") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:navigator-share", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre navigator.share() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function NavigatorSharePage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🚀</div>
        <div>
          <span className="push-hero-badge">📄 Web Share API</span>
          <h1 className="push-hero-title">navigator.share()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>navigator.share(data)</code> de la interfaz <code>Navigator</code> invoca el mecanismo nativo de compartir del dispositivo para compartir datos como texto, URLs o archivos hacia un destino elegido por el usuario, y devuelve una <code>Promise</code> que se resuelve cuando el contenido se ha compartido.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método principal de la <strong>Web Share API</strong> que delega al sistema operativo o navegador la apertura del menú nativo de compartir (aplicaciones de mensajería, correo, portapapeles, etc.), evitando tener que programar botones personalizados para cada red o app.
        </p>
        <CodeBlock code={'const shareData = {\n  title: "Documentación",\n  text: "Mirá este recurso",\n  url: "https://ejemplo.dev",\n};\n\nawait navigator.share(shareData);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Compartir enlaces, títulos y descripciones desde una web usando el menú nativo del dispositivo</li>
          <li>Compartir archivos (previa comprobación con <code>navigator.canShare()</code>)</li>
          <li>Ofrecer una experiencia de compartir integrada sin depender de widgets fijos de terceros</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Requiere un contexto seguro (<code>HTTPS</code>) y activación transitoria del usuario (por ejemplo, ejecutarse dentro de un manejador de evento <code>click</code>). Recibe un objeto <code>data</code> opcional con propiedades como <code>url</code>, <code>text</code>, <code>title</code> y <code>files</code> (al menos una propiedad conocida debe estar presente; las desconocidas se ignoran). Devuelve una <code>Promise</code> que se cumple cuando se completa el envío o se rechaza si faltan datos válidos, el usuario cancela o no está permitida la operación.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>data</code> (opcional)</p>
            <p className="param-note">
              Objeto con propiedades como <code>title</code>, <code>text</code>, <code>url</code> y <code>files</code>. Debe incluir al menos una propiedad conocida.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise</code></p>
            <p className="param-note">
              Una <code>Promise</code> que se resuelve en <code>undefined</code> cuando los datos se envían al destino seleccionado, o rechaza en caso de error o cancelación.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Probá distintas combinaciones de <code>title</code>, <code>text</code>, <code>url</code> y <code>files</code> y simulá éxito, cancelación o falta de activación de usuario.
        </p>
        <NavigatorShareSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <NavigatorShareExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de compartición nativa</h3>
        <NavigatorShareDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Compartir título, texto y URL al hacer clic en un botón</h4>
            <CodeBlock code={'btn.addEventListener("click", async () => {\n  try {\n    await navigator.share({\n      title: "Guía",\n      text: "Compartiendo este enlace",\n      url: window.location.href,\n    });\n    console.log("Compartido con éxito");\n  } catch (err) {\n    console.error("Error al compartir:", err);\n  }\n});'} />
          </div>
          <div className="example-item">
            <h4>2. Validar y compartir archivos con navigator.canShare()</h4>
            <CodeBlock code={'const archivo = new File(["Hola mundo"], "saludo.txt", { type: "text/plain" });\nconst payload = { files: [archivo], title: "Archivo de texto" };\n\nif (navigator.canShare && navigator.canShare(payload)) {\n  await navigator.share(payload);\n}'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: invocar navigator.share() sin gesto del usuario</h4>
            <CodeBlock code={'// Si se llama sin activación transitoria del usuario (ej. en un setTimeout sin clic),\n// el navegador rechazará la Promise por falta de activación de usuario.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Invocar navigator.share() sin interacción del usuario o fuera de HTTPS</strong>
              Requiere contexto seguro (<code>HTTPS</code>) y activación transitoria (como un evento de clic).
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un objeto sin propiedades conocidas o no validar archivos</strong>
              Debe incluirse al menos una propiedad conocida y, al compartir archivos, conviene verificar previamente con <code>navigator.canShare()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No capturar el rechazo cuando el usuario cancela</strong>
              Si el usuario cierra el menú de compartir (<code>AbortError</code>), la promesa rechaza y debe manejarse con <code>try / catch</code> o <code>.catch()</code>.
            </div>
          </div>
        </div>

        <NavigatorShareChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Artículos, productos o perfiles:</strong> permitir que el usuario comparta la página actual desde el menú nativo del dispositivo.</li>
          <li><Briefcase size={14} /> <strong>Exportación o capturas:</strong> compartir archivos generados en el cliente tras comprobar compatibilidad con <code>navigator.canShare()</code>.</li>
          <li><Briefcase size={14} /> <strong>Aplicaciones web progresivas (PWA):</strong> integrar la compartición con las aplicaciones instaladas en el sistema operativo.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <NavigatorShareConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>navigator.share()</code> es como <strong>entregarle una carta al buzón o menú de envíos del propio teléfono o computadora</strong>: vos preparás el contenido (<code>title</code>, <code>text</code>, <code>url</code> o <code>files</code>) tras un gesto del usuario, y el sistema muestra sus opciones disponibles para enviarlo.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Navigator/share" target="_blank" rel="noreferrer">
              Navigator: share() method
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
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
import "./ClipboardWriteTextPage.css";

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
function ClipboardFlowNode({ data }) {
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

function ClipboardConceptNode({ data }) {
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

const nodeTypes = { cwtFlow: ClipboardFlowNode, cwtConcept: ClipboardConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO
   ══════════════════════════════════════════════ */
const PRESETS = [
  { label: "Saludo simple", value: "Hola desde navigator.clipboard.writeText()" },
  { label: "Enlace o código", value: "npm install @xyflow/react" },
  { label: "Texto multilínea", value: "Línea 1: resumen\nLínea 2: datos" },
];

function ClipboardWriteTextSimulator() {
  const [text, setText] = useState(PRESETS[0].value);
  const [permissionMode, setPermissionMode] = useState("ALLOWED"); // ALLOWED | DENIED
  const [status, setStatus] = useState("IDLE"); // IDLE | WRITING | RESOLVED | REJECTED
  const [clipboardContent, setClipboardContent] = useState("(vacío en simulador)");
  const [promiseResult, setPromiseResult] = useState("Promise<undefined>");
  const [logText, setLogText] = useState(
    'Escribí un texto o elegí un preset y presioná "Ejecutar writeText(texto)".'
  );
  const timerRef = useRef(null);

  useEffect(() => {
    return () => {
      if (timerRef.current) clearTimeout(timerRef.current);
    };
  }, []);

  const runWriteText = async () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setStatus("WRITING");
    setPromiseResult("Promise <pending>");
    setLogText("Solicitando acceso al portapapeles y escribiendo cadena de texto...");

    if (permissionMode === "DENIED") {
      timerRef.current = setTimeout(() => {
        setStatus("REJECTED");
        setPromiseResult("NotAllowedError");
        setLogText(
          "Rechazada (NotAllowedError): no se concedió permiso o el documento no tiene el foco / contexto requerido."
        );
      }, 450);
      return;
    }

    // Intento real en el navegador si está disponible (sin bloquear la simulación si el entorno lo restringe)
    try {
      if (navigator.clipboard && typeof navigator.clipboard.writeText === "function") {
        await navigator.clipboard.writeText(text);
      }
    } catch {
      // Si el entorno restringe el acceso real al portapapeles, continuamos reflejando la simulación visual
    }

    timerRef.current = setTimeout(() => {
      setClipboardContent(text);
      setStatus("RESOLVED");
      setPromiseResult("Promise resuelve en undefined");
      setLogText(
        `Cumplida (fulfilled): se escribió "${text}" en el portapapeles y la Promise resolvió en undefined.`
      );
    }, 450);
  };

  const reset = () => {
    if (timerRef.current) clearTimeout(timerRef.current);
    setText(PRESETS[0].value);
    setPermissionMode("ALLOWED");
    setStatus("IDLE");
    setClipboardContent("(vacío en simulador)");
    setPromiseResult("Promise<undefined>");
    setLogText("Simulador restablecido.");
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              className={`fe-pill-btn ${text === p.value ? "active" : ""}`}
              onClick={() => setText(p.value)}
            >
              {p.label}
            </button>
          ))}
          <button
            className={`fe-pill-btn ${permissionMode === "DENIED" ? "active" : ""}`}
            onClick={() =>
              setPermissionMode((m) => (m === "ALLOWED" ? "DENIED" : "ALLOWED"))
            }
          >
            {permissionMode === "ALLOWED" ? "Permiso: Concedido" : "Permiso: Denegado"}
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            Argumento <code>string</code> a copiar en el portapapeles:
          </div>

          <div className="cwt-input-box">
            <textarea
              className="cwt-textarea"
              value={text}
              onChange={(e) => setText(e.target.value)}
              placeholder="Escribí el texto que querés copiar…"
            />
          </div>

          <div
            className={`cwt-clipboard-preview ${
              status === "RESOLVED" ? "copied" : status === "REJECTED" ? "denied" : ""
            }`}
          >
            <div className="cwt-preview-top">
              <span>PORTAPAPELES</span>
              <span>{status === "RESOLVED" ? "ACTUALIZADO" : status === "REJECTED" ? "ERROR" : "ESPERA"}</span>
            </div>
            <div className="cwt-preview-val">{clipboardContent}</div>
          </div>

          <div className="cwt-log-box">{logText}</div>
        </div>

        <div className={`pop-return ${status === "RESOLVED" ? "has" : ""}`}>
          <div className="pop-return-label">📤 Retorno de navigator.clipboard.writeText(string)</div>
          <div className="pop-return-value">{promiseResult}</div>
          <div className="pop-return-type">
            Devuelve una <code>Promise</code> que se resuelve en <code>undefined</code> cuando el texto se escribe en el portapapeles, o se rechaza si no hay permiso.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-primary" onClick={runWriteText} disabled={status === "WRITING"}>
            <Play size={14} /> {status === "WRITING" ? "Escribiendo…" : "Ejecutar writeText(texto)"}
          </button>
          <button className="sim-btn-ghost" onClick={reset}>
            <RotateCcw size={14} /> Reiniciar
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">tipo arg</span>
          <span className="state-value accent" style={{ fontSize: 11 }}>string</span>
          <span className="state-desc">Cadena de texto a copiar.</span>
        </div>
        <div className="state-card">
          <span className="state-label">longitud</span>
          <span className="state-value">{text.length}</span>
          <span className="state-desc">Caracteres del texto.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value" style={{ fontSize: 10 }}>Promise&lt;void&gt;</span>
          <span className="state-desc">Resuelve en undefined.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <motion.span
            key={status}
            className={`state-value state-badge ${
              status === "RESOLVED" ? "cwt-ok" : status === "REJECTED" ? "cwt-err" : "cwt-wait"
            }`}
            initial={{ scale: 1.25 }}
            animate={{ scale: 1 }}
            style={{ fontSize: 10 }}
          >
            {status}
          </motion.span>
          <span className="state-desc">Estado de la Promise.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · obtener la cadena de texto a copiar", line: "const texto = 'Texto copiado al portapapeles';" },
  { tag: "paso 2 · invocar navigator.clipboard.writeText(texto)", line: "const promesa = navigator.clipboard.writeText(texto); // devuelve Promise" },
  { tag: "paso 3 · esperar resolución o rechazo (await / .then)", line: "await promesa; // resuelve en undefined si tiene permiso" },
  { tag: "paso 4 · capturar errores si no está permitido", line: "} catch (err) { console.error('No se pudo copiar:', err); }" },
];

function ClipboardWriteTextExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["cw1", "cw2", "cw3", "cw4"];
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
      id: "cw1", type: "cwtFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · CADENA DE TEXTO", title: "Preparar string", desc: "Texto que se escribirá en el portapapeles", color: "#38bdf8", state: stateOf("cw1") },
    },
    {
      id: "cw2", type: "cwtFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · LLAMADA ASÍNCRONA", title: "clipboard.writeText(str)", desc: "Retorna una Promise", color: "#fbbf24", state: stateOf("cw2") },
    },
    {
      id: "cw3", type: "cwtFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · ACCESO Y ESCRITURA", title: "Escribir en portapapeles", desc: "Requiere permisos y contexto seguro", color: "#c084fc", state: stateOf("cw3") },
    },
    {
      id: "cw4", type: "cwtFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RESULTADO", title: "Promise resuelve en undefined", desc: "O rechaza si el permiso es denegado", color: "#4ade80", state: stateOf("cw4") },
    },
  ];

  const edges = [
    ["cw1", "cw2", "pasa string"],
    ["cw2", "cw3", "solicita escritura"],
    ["cw3", "cw4", "resuelve o rechaza"],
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
          <div className="exec-code-header">🖥️ Lógica de navigator.clipboard.writeText()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo escribe writeText()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · devuelve una Promise que resuelve en undefined al escribir el texto"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE ESCRITURA EN PORTAPAPELES
   ══════════════════════════════════════════════ */
function ClipboardWriteTextDiagram() {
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
          <Play size={14} /> {phase === "running" ? "Copiando…" : 'Simular writeText("Hola")'}
        </button>
        <button className="sim-btn-ghost" onClick={reset}>
          <RotateCcw size={14} /> Reset
        </button>
      </div>

      <div className="mutation-compare">
        <div className="mut-side">
          <div className="mut-side-header">
            <span className="mut-badge mut-badge-before">📥 STRING</span>
            <span className="mut-side-title">&quot;Hola&quot;</span>
          </div>
          <div className="mut-array-row">
            <div className="mut-cell mut-cell-frozen" style={{ width: "100%", minHeight: 54 }}>
              <span className="mut-cell-value" style={{ fontSize: 13 }}>&quot;Hola&quot;</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">writeText()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📋 COPIADO" : "⏳ PROMISE"}
            </span>
            <span className="mut-side-title">resultado</span>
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
        {phase === "idle" && '⏸️ Presioná ▶ Simular writeText("Hola") para ver el flujo asíncrono de escritura.'}
        {phase === "running" && "⚙️ Escribiendo cadena de texto en el portapapeles…"}
        {phase === "done" && "✅ Copiado: la Promise se resuelve en undefined cuando se completa la escritura en el portapapeles."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: "await navigator.clipboard.writeText('Texto de prueba');",
    question: "¿Qué devuelve `navigator.clipboard.writeText(string)` cuando se completa correctamente?",
    hint: "Devuelve una Promise que se resuelve en undefined.",
    options: [
      { text: "Una Promise que se resuelve en undefined", correct: true, feedback: "✅ navigator.clipboard.writeText() devuelve una Promise que resuelve en undefined cuando el texto se escribe en el portapapeles." },
      { text: "La cadena de texto copiada de forma síncrona", correct: false, feedback: "❌ Es asíncrono y devuelve una Promise que resuelve en undefined, no el texto copiado." },
      { text: "Un booleano true o false", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "El número de caracteres copiados", correct: false, feedback: "❌ Resuelve en undefined." },
    ],
    explanation: "`navigator.clipboard.writeText()` devuelve una `Promise` que se resuelve en `undefined`.",
  },
  {
    code: "// ¿Qué argumento recibe navigator.clipboard.writeText()?",
    question: "¿Qué tipo de argumento espera `navigator.clipboard.writeText()`?",
    hint: "Una cadena de texto (string).",
    options: [
      { text: "Una cadena de texto (string) que se escribirá en el portapapeles", correct: true, feedback: "✅ Recibe una cadena de texto para escribir en el portapapeles del sistema." },
      { text: "Un objeto Blob o File exclusivamente", correct: false, feedback: "❌ writeText() está diseñado para escribir cadenas de texto (string)." },
      { text: "Un elemento HTMLInputElement", correct: false, feedback: "❌ Recibe una cadena de texto." },
      { text: "No recibe argumentos", correct: false, feedback: "❌ Recibe la cadena de texto a copiar." },
    ],
    explanation: "`navigator.clipboard.writeText(string)` recibe la cadena de texto a copiar al portapapeles.",
  },
  {
    code: "try {\n  await navigator.clipboard.writeText('Hola');\n} catch (err) {\n  console.error(err);\n}",
    question: "⚠️ Caso trampa: ¿por qué es importante manejar el rechazo de `navigator.clipboard.writeText()` (con `try / catch` o `.catch()`)?",
    hint: "La Promise puede ser rechazada si no se concede permiso para escribir en el portapapeles.",
    options: [
      { text: "Porque la Promise se rechaza si el usuario o el entorno no otorga permiso para escribir en el portapapeles", correct: true, feedback: "✅ Si se deniega el acceso al portapapeles, la Promise rechaza y conviene manejarlo con try/catch o .catch()." },
      { text: "Porque writeText() lanza errores de sintaxis si el texto tiene espacios", correct: false, feedback: "❌ Los espacios son perfectamente válidos en una cadena de texto." },
      { text: "Porque nunca devuelve una Promise", correct: false, feedback: "❌ Siempre devuelve una Promise." },
      { text: "Porque limpia el portapapeles antes de copiar", correct: false, feedback: "❌ Se usa para manejar rechazos como la falta de permiso." },
    ],
    explanation: "Si el acceso al portapapeles es denegado o no está permitido, la `Promise` devuelta se rechaza.",
  },
  {
    code: "// ¿Dónde se accede al método writeText en el navegador?",
    question: "¿En qué propiedad del objeto `navigator` se encuentra `writeText()`?",
    hint: "En navigator.clipboard.",
    options: [
      { text: "En navigator.clipboard.writeText()", correct: true, feedback: "✅ El método está disponible en navigator.clipboard." },
      { text: "En navigator.writeText() directamente", correct: false, feedback: "❌ Está en navigator.clipboard, no directamente en navigator." },
      { text: "En window.writeText()", correct: false, feedback: "❌ Pertenece a navigator.clipboard." },
      { text: "En document.clipboard.writeText()", correct: false, feedback: "❌ Está en navigator.clipboard." },
    ],
    explanation: "`writeText()` es un método de `navigator.clipboard`.",
  },
  {
    code: "const p = navigator.clipboard.writeText('Copiar esto');\nconsole.log(p instanceof Promise);",
    question: "¿Qué devuelve `p instanceof Promise` al guardar el retorno de `navigator.clipboard.writeText(...)`?",
    hint: "El método devuelve una instancia de Promise.",
    options: [
      { text: "true", correct: true, feedback: "✅ navigator.clipboard.writeText() devuelve una Promise." },
      { text: "false", correct: false, feedback: "❌ Devuelve una Promise." },
      { text: "undefined", correct: false, feedback: "❌ instanceof devuelve un booleano (true)." },
      { text: "Depende del navegador", correct: false, feedback: "❌ Es un método asíncrono basado en Promises." },
    ],
    explanation: "`navigator.clipboard.writeText()` devuelve una `Promise`.",
  },
  {
    code: "// ¿Qué método de navigator.clipboard se usa para leer texto del portapapeles en lugar de escribirlo?",
    question: "¿Qué método de `navigator.clipboard` lee una cadena de texto desde el portapapeles?",
    hint: "navigator.clipboard.readText().",
    options: [
      { text: "navigator.clipboard.readText()", correct: true, feedback: "✅ navigator.clipboard.readText() solicita permiso y devuelve una Promise que resuelve con el texto leído." },
      { text: "navigator.clipboard.getText()", correct: false, feedback: "❌ El método estándar para leer texto es readText()." },
      { text: "navigator.clipboard.pasteText()", correct: false, feedback: "❌ El método estándar es readText()." },
      { text: "navigator.clipboard.writeText()", correct: false, feedback: "❌ writeText() escribe en el portapapeles, no lee." },
    ],
    explanation: "`navigator.clipboard.readText()` lee el texto del portapapeles, mientras que `writeText()` escribe texto.",
  },
  {
    code: "await navigator.clipboard.writeText('');",
    question: "¿Qué ocurre al llamar a `navigator.clipboard.writeText('')` con una cadena vacía?",
    hint: "Una cadena vacía es un string válido; escribe una cadena vacía en el portapapeles.",
    options: [
      { text: "Escribe una cadena vacía en el portapapeles (si hay permiso) y la Promise resuelve en undefined", correct: true, feedback: "✅ Una cadena vacía es un string válido para writeText()." },
      { text: "Rechaza obligatoriamente por ser string vacío", correct: false, feedback: "❌ Un string vacío es un argumento de tipo string válido." },
      { text: "Devuelve el string 'vacio'", correct: false, feedback: "❌ Resuelve en undefined." },
      { text: "Bloquea el hilo principal indefinidamente", correct: false, feedback: "❌ Es asíncrono y no bloquea el hilo principal." },
    ],
    explanation: "Una cadena vacía `\"\"` es un `string` válido y resuelve la `Promise` en `undefined` si se concede el permiso.",
  },
  {
    code: "// Copiar texto al hacer clic en un botón:\nbtn.addEventListener('click', () => {\n  navigator.clipboard.writeText(codigoSnippet);\n});",
    question: "¿Por qué suele vincularse `navigator.clipboard.writeText()` a eventos iniciados por el usuario (como un clic)?",
    hint: "Por seguridad y permisos del portapapeles en el navegador.",
    options: [
      { text: "Porque el acceso al portapapeles está sujeto a políticas de seguridad y permisos del navegador, habituales tras acciones del usuario", correct: true, feedback: "✅ Vincularlo a acciones del usuario es una práctica estándar alineada con los permisos de seguridad del navegador." },
      { text: "Porque addEventListener convierte el texto a mayúsculas", correct: false, feedback: "❌ No altera el texto." },
      { text: "Porque writeText() no existe fuera de addEventListener", correct: false, feedback: "❌ Es un método de navigator.clipboard, pero los permisos dependen del contexto y del usuario." },
      { text: "Porque evita usar Promises", correct: false, feedback: "❌ Sigue devolviendo una Promise." },
    ],
    explanation: "Los permisos de escritura en el portapapeles están controlados por el navegador y suelen requerir contextos seguros y permisos/acciones de usuario.",
  },
  {
    code: "navigator.clipboard.writeText('Dato').then(() => {\n  console.log('Listo');\n});",
    question: "¿Cuándo se ejecuta el callback de `.then(() => console.log('Listo'))`?",
    hint: "Cuando la Promise devuelta por writeText() se cumple (tras escribirse el texto en el portapapeles).",
    options: [
      { text: "Cuando la operación de escritura en el portapapeles se completa y la Promise se cumple", correct: true, feedback: "✅ El .then() corre cuando la Promise se resuelve tras completarse la escritura." },
      { text: "Antes de llamar a writeText()", correct: false, feedback: "❌ Se ejecuta al resolverse la Promise." },
      { text: "Solo si el usuario pega el texto en otra app", correct: false, feedback: "❌ Se cumple al escribir en el portapapeles, no al pegar." },
      { text: "Nunca, porque writeText() no usa Promises", correct: false, feedback: "❌ writeText() sí devuelve una Promise." },
    ],
    explanation: "La `Promise` se cumple cuando se completa la escritura del texto en el portapapeles.",
  },
  {
    code: "// ¿Qué interfaz de la Clipboard API expone writeText()?",
    question: "¿A qué interfaz pertenece `writeText()`?",
    hint: "A la interfaz Clipboard.",
    options: [
      { text: "Clipboard", correct: true, feedback: "✅ writeText() es un método de la interfaz Clipboard (expuesta en navigator.clipboard)." },
      { text: "Storage", correct: false, feedback: "❌ Storage corresponde a localStorage / sessionStorage." },
      { text: "History", correct: false, feedback: "❌ History corresponde al historial de navegación." },
      { text: "Notification", correct: false, feedback: "❌ Notification corresponde a notificaciones del sistema." },
    ],
    explanation: "`writeText()` pertenece a la interfaz `Clipboard` de la Clipboard API.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás navigator.clipboard.writeText(): retorno Promise<undefined>, permisos, manejo de errores y Clipboard API." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos de permisos o retorno que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá copiar distintos textos en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá: navigator.clipboard.writeText() recibe un string y devuelve una Promise que resuelve en undefined." };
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

function ClipboardWriteTextChallenge() {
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
  writeText: {
    emoji: "✍️",
    title: "navigator.clipboard.writeText()",
    desc: "escribe una cadena de texto en el portapapeles y devuelve una Promise",
    color: "#38bdf8",
    code: 'await navigator.clipboard.writeText("Hola mundo");',
    role: "Centro de esta página: método asíncrono de Clipboard que escribe texto en el portapapeles del sistema.",
    extremo: "ESCRITURA DE TEXTO",
    accion: "COPIA STRING",
    retorno: "Promise<undefined>",
    muta: "NO",
    costo: "Asíncrono / permisos",
  },
  readText: {
    emoji: "📖",
    title: "navigator.clipboard.readText()",
    desc: "lee texto desde el portapapeles y devuelve una Promise con el string",
    color: "#4ade80",
    code: "const texto = await navigator.clipboard.readText();",
    role: "Operación inversa de lectura de texto desde el portapapeles, sujeta a permisos.",
    extremo: "LECTURA DE TEXTO",
    accion: "LEE STRING",
    retorno: "Promise<string>",
    muta: "NO",
    costo: "Asíncrono / permisos",
  },
  permissions: {
    emoji: "🔐",
    title: "Permisos y contexto seguro",
    desc: "el acceso al portapapeles depende de permisos del navegador y seguridad",
    color: "#fbbf24",
    code: "try {\n  await navigator.clipboard.writeText(str);\n} catch (e) {\n  // manejar rechazo por permiso\n}",
    role: "Si el acceso al portapapeles no está permitido, la Promise rechaza y debe capturarse.",
    extremo: "SEGURIDAD",
    accion: "CONTROLA ACCESO",
    retorno: "Resuelve o rechaza",
    muta: "NO",
    costo: "O(1)",
  },
  clipboardObj: {
    emoji: "📋",
    title: "navigator.clipboard",
    desc: "objeto que expone la Clipboard API moderna basada en Promises",
    color: "#c084fc",
    code: "if (navigator.clipboard) { /* API disponible */ }",
    role: "Punto de entrada en el navegador para interactuar de forma asíncrona con el portapapeles.",
    extremo: "CLIPBOARD API",
    accion: "EXPONE MÉTODOS",
    retorno: "Clipboard",
    muta: "NO",
    costo: "O(1)",
  },
};

function ClipboardWriteTextConceptMap() {
  const [selected, setSelected] = useState("writeText");

  const positions = {
    writeText: { x: 330, y: 170 },
    readText: { x: 40, y: 20 },
    permissions: { x: 620, y: 20 },
    clipboardObj: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "cwtConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-rt", target: "readText", sh: "l", th: "b", label: "complementa con readText()", color: "#4ade80", animated: true },
    { id: "e-pm", target: "permissions", sh: "r", th: "b", label: "sujeto a permisos", color: "#fbbf24" },
    { id: "e-cb", target: "clipboardObj", sh: "b", th: "t", label: "pertenece a clipboard", color: "#c084fc", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "writeText",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "writeText" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:clipboard-writetext") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:clipboard-writetext", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre navigator.clipboard.writeText() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function ClipboardWriteTextPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">✍️</div>
        <div>
          <span className="push-hero-badge">📄 Clipboard API</span>
          <h1 className="push-hero-title">navigator.clipboard.writeText()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          El método <code>navigator.clipboard.writeText(newClipText)</code> escribe la cadena de texto especificada en el portapapeles del sistema y devuelve una <code>Promise</code> que se resuelve cuando se completa la escritura en el portapapeles.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es el método asíncrono de la <strong>Clipboard API</strong> para copiar texto plano al portapapeles del dispositivo mediante promesas, evitando manipular selecciones manuales del DOM.
        </p>
        <CodeBlock code={'navigator.clipboard.writeText("¡Hola mundo!").then(\n  () => {\n    console.log("Copiado al portapapeles");\n  },\n  (err) => {\n    console.error("Error al copiar:", err);\n  },\n);'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Implementar botones de «Copiar» para fragmentos de código, enlaces, cupones o identificadores</li>
          <li>Escribir texto de forma asíncrona y reaccionar con <code>.then()</code> / <code>await</code> o <code>catch</code></li>
          <li>Integrar acciones de copiado con retroalimentación visual en la interfaz</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Recibe una cadena de texto (<code>string</code>) a escribir en el portapapeles y devuelve una <code>Promise</code>. Si el navegador concede el acceso y completa la escritura, la <code>Promise</code> se resuelve en <code>undefined</code>; si el permiso es denegado o no está permitido en el contexto actual, la <code>Promise</code> es rechazada.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <p><code>string</code></p>
            <p className="param-note">
              La cadena de texto que se escribirá en el portapapeles del sistema.
            </p>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Promise&lt;undefined&gt;</code></p>
            <p className="param-note">
              Una <code>Promise</code> que resuelve en <code>undefined</code> cuando se escribe el texto, o rechaza si se deniega el acceso.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual + Panel de estado</h3>
        <p className="muted">
          Escribí o elegí un texto, probá el estado de permiso y ejecutá <code>writeText()</code> para observar la resolución o el rechazo de la <code>Promise</code>.
        </p>
        <ClipboardWriteTextSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución</h3>
        <ClipboardWriteTextExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de escritura en portapapeles</h3>
        <ClipboardWriteTextDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Copiar texto usando async / await y try / catch</h4>
            <CodeBlock code={'async function copiarTexto(texto) {\n  try {\n    await navigator.clipboard.writeText(texto);\n    console.log("Texto copiado");\n  } catch (error) {\n    console.error("No se pudo copiar el texto:", error);\n  }\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Copiar el valor de un campo o enlace al hacer clic</h4>
            <CodeBlock code={'botonCopiar.addEventListener("click", () => {\n  navigator.clipboard.writeText(window.location.href)\n    .then(() => console.log("Enlace copiado"));\n});'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: ignorar el rechazo cuando el permiso es denegado</h4>
            <CodeBlock code={'// Si el acceso al portapapeles no está permitido, la Promise rechaza:\n// Usá siempre .catch() o try / catch para evitar rechazos no manejados.'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>No manejar el rechazo de la Promise</strong>
              Si no se otorga permiso para escribir en el portapapeles, la <code>Promise</code> rechaza; capturalo con <code>try / catch</code> o <code>.catch()</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar un valor de retorno distinto de undefined al cumplirse</strong>
              Al resolverse con éxito, la <code>Promise</code> de <code>writeText()</code> cumple con <code>undefined</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Confundir writeText() con readText()</strong>
              <code>writeText()</code> escribe texto en el portapapeles; <code>readText()</code> lee texto desde el portapapeles.
            </div>
          </div>
        </div>

        <ClipboardWriteTextChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Bloques de código y comandos:</strong> copiar con un clic fragmentos técnicos, comandos de terminal o claves.</li>
          <li><Briefcase size={14} /> <strong>Enlaces y códigos de referencia:</strong> copiar URLs, códigos de invitación o identificadores de pedido.</li>
          <li><Briefcase size={14} /> <strong>Exportación rápida de texto:</strong> enviar resúmenes o reportes en texto plano al portapapeles.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <ClipboardWriteTextConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>navigator.clipboard.writeText(texto)</code> es como <strong>dejar una nota en una pizarra compartida del sistema</strong>: le pasás el texto y el sistema te confirma mediante una <code>Promise</code> si logró dejarlo ahí o si no tenías permiso para escribir.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Clipboard/writeText" target="_blank" rel="noreferrer">
              Clipboard: writeText() method
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/API/Clipboard_API" target="_blank" rel="noreferrer">
              Clipboard API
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
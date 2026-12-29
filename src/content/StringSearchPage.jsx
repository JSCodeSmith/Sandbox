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
import "./StringSearchPage.css";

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
function SearchFlowNode({ data }) {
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

function SearchConceptNode({ data }) {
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

const nodeTypes = { searchFlow: SearchFlowNode, searchConcept: SearchConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
const SOURCE_STR = "Pedido_2026_#409";

function parsePatternInput(raw) {
  const trimmed = raw.trim();
  if (trimmed.startsWith("/") && trimmed.lastIndexOf("/") > 0) {
    const lastSlash = trimmed.lastIndexOf("/");
    const body = trimmed.slice(1, lastSlash);
    const flags = trimmed.slice(lastSlash + 1);
    return { kind: "regex", pattern: body, flags, re: new RegExp(body, flags) };
  }
  return { kind: "string-coerced", pattern: raw, flags: "", re: new RegExp(raw) };
}

function computeSearch(source, patternInput) {
  try {
    const parsed = parsePatternInput(patternInput);
    const idx = source.search(parsed.re);
    const matched = new Set();

    if (idx !== -1) {
      const nonGlobalFlags = parsed.flags.replace(/g/g, "");
      const execRe = new RegExp(parsed.pattern, nonGlobalFlags);
      const match = execRe.exec(source);
      if (match && match.index !== undefined) {
        const len = Math.max(match[0].length, 1);
        for (let i = 0; i < len; i++) {
          if (match.index + i < source.length) matched.add(match.index + i);
        }
      }
      return {
        ok: true,
        result: idx,
        matchedIndices: matched,
        modeLabel: parsed.kind === "regex" ? `RegExp /${parsed.pattern}/${parsed.flags}` : `new RegExp("${parsed.pattern}")`,
        reason: `Primera coincidencia encontrada en el índice ${idx} (el flag g se ignora y se busca desde índice 0).`,
      };
    }

    return {
      ok: true,
      result: -1,
      matchedIndices: matched,
      modeLabel: parsed.kind === "regex" ? `RegExp /${parsed.pattern}/${parsed.flags}` : `new RegExp("${parsed.pattern}")`,
      reason: `No se encontró ninguna coincidencia para el patrón en "${source}" → retorna -1.`,
    };
  } catch (err) {
    return {
      ok: false,
      result: -1,
      matchedIndices: new Set(),
      modeLabel: "Patrón inválido",
      reason: `Expresión regular inválida: ${err.message}`,
    };
  }
}

function SearchSimulator() {
  const [patternInput, setPatternInput] = useState("/#\\d+/g");

  const evalState = computeSearch(SOURCE_STR, patternInput);

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${patternInput === "/#\\d+/g" ? "active" : ""}`}
            onClick={() => setPatternInput("/#\\d+/g")}
          >
            search(/#\d+/g) → 12
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/[A-Z]/" ? "active" : ""}`}
            onClick={() => setPatternInput("/[A-Z]/")}
          >
            search(/[A-Z]/) → 0
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/2026/i" ? "active" : ""}`}
            onClick={() => setPatternInput("/2026/i")}
          >
            search(/2026/i) → 7
          </button>
          <button
            className={`fe-pill-btn ${patternInput === "/XYZ/" ? "active" : ""}`}
            onClick={() => setPatternInput("/XYZ/")}
          >
            search(/XYZ/) → -1
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String base: <code>"{SOURCE_STR}"</code> (longitud {SOURCE_STR.length}) · Patrón: <code>{evalState.modeLabel}</code>
          </div>

          <div className="sr-chars-row">
            {SOURCE_STR.split("").map((ch, idx) => {
              const isMatched = evalState.matchedIndices.has(idx);
              return (
                <div
                  key={idx}
                  className={`sr-char-cell ${isMatched ? "matched" : ""}`}
                >
                  <span className="sr-char-idx">{idx}</span>
                  <span className="sr-char-val">{ch}</span>
                </div>
              );
            })}
          </div>

          <div className="sr-controls-bar">
            <label className="muted" htmlFor="sr-pattern"><code>regexp</code> (ej. <code>/\d+/</code> o texto):</label>
            <input
              id="sr-pattern"
              type="text"
              className="sr-text-input"
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.ok && evalState.result >= 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Índice retornado por search()</div>
          <div className="pop-return-value">{evalState.ok ? evalState.result : "SyntaxError"}</div>
          <div className="pop-return-type">
            Retorna el índice de la primera coincidencia (<code>&gt;= 0</code>) o <code>-1</code> si no hay match; no acepta argumento <code>position</code>.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => setPatternInput("/#\\d+/g")}>
            <RotateCcw size={14} /> Restablecer (/#\d+/g)
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">índice retornado</span>
          <motion.span key={String(evalState.result)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.ok ? evalState.result : "ERR"}
          </motion.span>
          <span className="state-desc">Primera coincidencia o <code>-1</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">argumento posición</span>
          <span className="state-value">No admite</span>
          <span className="state-desc">A diferencia de <code>indexOf()</code>, no recibe <code>position</code>.</span>
        </div>
        <div className="state-card">
          <span className="state-label">flag global (/g)</span>
          <span className="state-value">Ignorado</span>
          <span className="state-desc">Siempre devuelve solo el índice del primer match.</span>
        </div>
        <div className="state-card">
          <span className="state-label">estado</span>
          <span className={`state-value state-badge ${evalState.ok && evalState.result >= 0 ? "sr-found" : "sr-not-found"}`}>
            {evalState.ok && evalState.result >= 0 ? `🔵 ÍNDICE ${evalState.result}` : "🔴 SIN MATCH (-1)"}
          </span>
          <span className="state-desc">Evalúa mediante <code>Symbol.search</code>.</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · normalizar regexp", line: "// Si regexp no tiene [Symbol.search], se convierte con new RegExp(regexp)" },
  { tag: "paso 2 · delegar a Symbol.search", line: "const rx = regexp?.[Symbol.search] ? regexp : new RegExp(regexp);" },
  { tag: "paso 3 · buscar primera coincidencia", line: "// Ejecuta desde el inicio (flag /g no genera múltiples índices)" },
  { tag: "paso 4 · retornar índice o -1", line: "return rx[Symbol.search](str); // índice >= 0 o -1 si no coincide" },
];

function SearchExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["s1", "s2", "s3", "s4"];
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
      id: "s1", type: "searchFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · ENTRADA DE PATRÓN", title: "Recibir regexp / valor", desc: "Si no es RegExp, usa new RegExp()", color: "#38bdf8", state: stateOf("s1") },
    },
    {
      id: "s2", type: "searchFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · PROTOCOLO ES6+", title: "Invocar [Symbol.search]", desc: "Delega la búsqueda al objeto", color: "#fbbf24", state: stateOf("s2") },
    },
    {
      id: "s3", type: "searchFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · COINCIDENCIA DE PATRÓN", title: "Primer match (sin /g)", desc: "Soporta clases, anclas y flags como /i", color: "#c084fc", state: stateOf("s3") },
    },
    {
      id: "s4", type: "searchFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · RETORNO NUMÉRICO", title: "return index | -1", desc: "Nunca modifica el string", color: "#4ade80", state: stateOf("s4") },
    },
  ];

  const edges = [
    ["s1", "s2", "patrón listo"],
    ["s2", "s3", "ejecuta match"],
    ["s3", "s4", "índice o -1"],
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.search()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo se evalúa search()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · search() retorna el primer índice coincidente o -1"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function SearchMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "código_99_ok";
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
          <Play size={14} /> {phase === "running" ? "Buscando…" : "Ejecutar str.search(/\\d+/)"}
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
              <span className="mut-cell-value" style={{ fontSize: 13 }}>{`"${original}"`}</span>
            </div>
          </div>
        </div>

        <div className={`mut-arrow ${phase !== "idle" ? "active" : ""}`}>
          <motion.div animate={phase === "running" ? { x: [0, 10, 0] } : {}} transition={{ duration: 0.7, repeat: phase === "running" ? Infinity : 0 }}>
            <ArrowRight size={32} />
          </motion.div>
          <span className="mut-arrow-label">search()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "📍 ÍNDICE DEL MATCH" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">índice retornado</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value">{done ? "7" : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && "⏸️ Presioná ▶ Ejecutar str.search(/\\d+/) para ver cómo localiza el primer dígito."}
        {phase === "running" && "⚙️ Evaluando expresión regular sobre el string…"}
        {phase === "done" && "✅ El string original sigue intacto y search(/\\d+/) devolvió 7 (primer dígito '9')."}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'console.log("abc123def".search(/\\d+/));',
    question: "¿Qué devuelve `\"abc123def\".search(/\\d+/)`?",
    hint: "El primer bloque de dígitos '123' empieza en el índice 3 (a(0) b(1) c(2) 1(3)).",
    options: [
      { text: "3", correct: true, feedback: "✅ El primer dígito ('1') aparece en el índice 3." },
      { text: "true", correct: false, feedback: "❌ search() devuelve el índice numérico, no un booleano." },
      { text: "6", correct: false, feedback: "❌ 6 es donde termina '123', no donde empieza." },
      { text: "-1", correct: false, feedback: "❌ Sí hay dígitos en la cadena." },
    ],
    explanation: "`String.prototype.search()` devuelve el índice de la primera coincidencia del patrón.",
  },
  {
    code: 'console.log("hola mundo".search(/xyz/));',
    question: "¿Qué devuelve `\"hola mundo\".search(/xyz/)` cuando el patrón no coincide?",
    hint: "Cuando no hay coincidencia, search() retorna -1.",
    options: [
      { text: "-1", correct: true, feedback: "✅ No hay coincidencia para /xyz/, por lo que devuelve -1." },
      { text: "false", correct: false, feedback: "❌ Devuelve -1, no false." },
      { text: "null", correct: false, feedback: "❌ match() devuelve null si no hay match; search() devuelve -1." },
      { text: "undefined", correct: false, feedback: "❌ Retorna el número -1." },
    ],
    explanation: "Si no encuentra ninguna coincidencia, `search()` retorna `-1`.",
  },
  {
    code: 'console.log("a1 b2 c3".search(/\\d/g));',
    question: "⚠️ Caso trampa: la regex tiene el flag global `/g`. ¿Devuelve un arreglo de índices o un número?",
    hint: "En String.prototype.search(), el flag g no tiene efecto sobre el retorno y devuelve el primer índice.",
    options: [
      { text: "1 (devuelve solo el primer índice; /g no retorna array de índices)", correct: true, feedback: "✅ Exacto: search() ignora la búsqueda múltiple de /g y devuelve el índice 1." },
      { text: "[1, 5, 9]", correct: false, feedback: "❌ search() nunca devuelve un arreglo de índices." },
      { text: "9", correct: false, feedback: "❌ Devuelve la primera coincidencia (índice 1), no la última." },
      { text: "TypeError", correct: false, feedback: "❌ Usar /g no lanza error en search()." },
    ],
    explanation: "El flag `g` no altera la lógica de devolver el primer índice en `String.prototype.search()`.",
  },
  {
    code: 'console.log("JavaScript".search(/script/i));',
    question: "¿Qué devuelve `\"JavaScript\".search(/script/i)` con el flag `i` (case-insensitive)?",
    hint: "El flag i ignora mayúsculas y minúsculas; 'Script' empieza en el índice 4.",
    options: [
      { text: "4", correct: true, feedback: "✅ Con /i coincide 'Script' a partir del índice 4." },
      { text: "-1", correct: false, feedback: "❌ El flag /i hace que coincida sin importar mayúsculas/minúsculas." },
      { text: "true", correct: false, feedback: "❌ Devuelve el índice 4." },
      { text: "0", correct: false, feedback: "❌ 'Script' comienza en el índice 4." },
    ],
    explanation: "Al trabajar con `RegExp`, podés usar flags como `i` para búsquedas sin distinguir mayúsculas/minúsculas.",
  },
  {
    code: 'console.log("a.b.c".search("a.b"));',
    question: "⚠️ Caso trampa: se pasa un string `\"a.b\"` en vez de una RegExp. ¿Qué pasa con el punto `.`?",
    hint: "Si no es RegExp (ni tiene Symbol.search), se convierte con new RegExp('a.b'), donde '.' coincide con cualquier carácter.",
    options: [
      { text: "0 (se convierte a new RegExp('a.b'), donde '.' es comodín de cualquier carácter)", correct: true, feedback: "✅ Gran trampa: 'a.b' se convierte en /a.b/, por lo que el punto actúa como metacaracter de regex." },
      { text: "-1 porque 'a.b' no es una RegExp", correct: false, feedback: "❌ No falla ni devuelve -1; lo convierte a RegExp." },
      { text: "TypeError", correct: false, feedback: "❌ A diferencia de includes(), search() convierte strings con new RegExp()." },
      { text: "2", correct: false, feedback: "❌ Coincide desde el índice 0." },
    ],
    explanation: "Si el argumento no es `RegExp`, `search()` lo convierte mediante `new RegExp(regexp)`, interpretando metacaracteres como `.`.",
  },
  {
    code: 'console.log("precio: 15.50".search(/\\d+\\.\\d+/));',
    question: "¿En qué índice comienza el número decimal `15.50` en `\"precio: 15.50\"`?",
    hint: "Contá cada carácter: p(0) r(1) e(2) c(3) i(4) o(5) :(6) ' '(7) 1(8).",
    options: [
      { text: "8", correct: true, feedback: "✅ El primer dígito de '15.50' está en el índice 8." },
      { text: "7", correct: false, feedback: "❌ En el índice 7 hay un espacio en blanco." },
      { text: "10", correct: false, feedback: "❌ En el índice 10 está el punto decimal '.'." },
      { text: "-1", correct: false, feedback: "❌ '15.50' coincide con /\\d+\\.\\d+/." },
    ],
    explanation: "El patrón decimal coincide a partir del índice `8`.",
  },
  {
    code: 'const re = /[a-z]/g;\nre.lastIndex = 5;\nconsole.log("ABCDEf".search(re));',
    question: "⚠️ Caso trampa: `re.lastIndex = 5`, pero la primera minúscula `'f'` está en el índice 5. ¿Cómo se comporta `search()`?",
    hint: "RegExp.prototype[Symbol.search] busca como si lastIndex fuera 0 y restaura lastIndex al salir.",
    options: [
      { text: "5 (busca desde el inicio y restaura lastIndex)", correct: true, feedback: "✅ search() busca desde el inicio sin depender de un lastIndex previo y restaura su valor." },
      { text: "-1 porque lastIndex ya estaba en 5", correct: false, feedback: "❌ No queda bloqueado por lastIndex." },
      { text: "0", correct: false, feedback: "❌ 'A'..'E' son mayúsculas; 'f' está en el índice 5." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`search()` no usa `lastIndex` para saltar al inicio de la búsqueda y restaura `lastIndex` al finalizar.",
  },
  {
    code: 'console.log("abc".search(/\\d/, 2));',
    question: "⚠️ Caso trampa: se pasa un segundo argumento `2` a `str.search(/\\d/, 2)`. ¿Qué ocurre?",
    hint: "String.prototype.search() solo acepta un parámetro (regexp); no tiene parámetro position.",
    options: [
      { text: "-1 (el segundo argumento es ignorado; no existe parámetro position en search())", correct: true, feedback: "✅ search() no recibe position como indexOf() o includes(); ignora el segundo argumento." },
      { text: "Lanza TypeError por exceso de argumentos", correct: false, feedback: "❌ JavaScript ignora argumentos extra en funciones." },
      { text: "2", correct: false, feedback: "❌ No hay dígito en la cadena." },
      { text: "true", correct: false, feedback: "❌ Devuelve -1." },
    ],
    explanation: "`search(regexp)` no tiene parámetro `position` (a diferencia de `indexOf` y `includes`).",
  },
  {
    code: 'console.log("inicio y fin".search(/^inicio/));',
    question: "¿Qué devuelve `\"inicio y fin\".search(/^inicio/)` con el ancla de inicio `^`?",
    hint: "El ancla ^ coincide con el comienzo de la cadena (índice 0).",
    options: [
      { text: "0", correct: true, feedback: "✅ 'inicio' está al comienzo de la cadena → índice 0." },
      { text: "-1", correct: false, feedback: "❌ La cadena sí empieza con 'inicio'." },
      { text: "true", correct: false, feedback: "❌ Devuelve el índice 0." },
      { text: "6", correct: false, feedback: "❌ Empieza en el índice 0." },
    ],
    explanation: "Las anclas y construcciones de expresiones regulares (como `^`, `$`, `\\b`, clases) funcionan dentro de `search()`.",
  },
  {
    code: 'const custom = { [Symbol.search](s) { return s.indexOf("DB"); } };\nconsole.log("RestauranteDB".search(custom));',
    question: "¿Qué devuelve `\"RestauranteDB\".search(custom)` cuando `custom` implementa `[Symbol.search]`?",
    hint: "String.prototype.search() delega en regexp[Symbol.search](this) si existe el método.",
    options: [
      { text: "11", correct: true, feedback: "✅ 'Restaurante' tiene 11 caracteres (índices 0..10), por lo que 'DB' empieza en el índice 11." },
      { text: "TypeError", correct: false, feedback: "❌ Un objeto con [Symbol.search] es aceptado por el protocolo de búsqueda." },
      { text: "-1", correct: false, feedback: "❌ 'DB' sí está presente en 'RestauranteDB'." },
      { text: "true", correct: false, feedback: "❌ Devuelve el índice numérico 11." },
    ],
    explanation: "Si el argumento define `[Symbol.search]`, `search()` llama a ese método pasando el string como primer argumento.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.search(): regex, -1, flag /g, coerción a RegExp, sin position y Symbol.search." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los patrones en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Revisá cómo funciona search() con expresiones regulares y por qué no usa position." };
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

function SearchChallenge() {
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
  search: {
    emoji: "🔎",
    title: "search()",
    desc: "busca patrón RegExp y retorna índice",
    color: "#38bdf8",
    code: 'console.log("token_409_ok".search(/\\d+/)); // 6',
    role: "Centro de esta página: ejecuta una búsqueda de coincidencia entre una expresión regular (o valor convertible a RegExp) y el string, devolviendo el índice del primer match o -1.",
    extremo: "PATRÓN / REGEXP EN STRING",
    accion: "LOCALIZA PRIMER MATCH",
    retorno: "number (>= 0 o -1)",
    muta: "NO (strings inmutables)",
    costo: "O(n) / según regex",
  },
  indexOf: {
    emoji: "📍",
    title: "indexOf()",
    desc: "busca subcadena literal desde position",
    color: "#c084fc",
    code: 'console.log("token_409_ok".indexOf("409")); // 6',
    role: "Búsqueda literal con offset: busca una subcadena literal (no regex) y admite un parámetro position opcional.",
    extremo: "SUBCADENA LITERAL",
    accion: "LOCALIZA POSICIÓN",
    retorno: "number (>= 0 o -1)",
    muta: "NO",
    costo: "O(n * m)",
  },
  match: {
    emoji: "🎯",
    title: "match()",
    desc: "retorna detalles/coincidencias o null",
    color: "#fbbf24",
    code: 'console.log("token_409_ok".match(/\\d+/)[0]); // "409"',
    role: "Extracción de coincidencias: cuando necesitás el texto capturado o grupos y no solo el índice inicial.",
    extremo: "RESULTADO DE REGEX",
    accion: "EXTRAE COINCIDENCIAS",
    retorno: "Array | null",
    muta: "NO",
    costo: "O(n) / según regex",
  },
  test: {
    emoji: "✅",
    title: "RegExp.prototype.test()",
    desc: "verifica si hay match como boolean",
    color: "#4ade80",
    code: 'console.log(/\\d+/.test("token_409_ok")); // true',
    role: "Comprobación booleana con regex: ideal cuando solo necesitás saber si el patrón existe (true/false) sin el índice.",
    extremo: "PRUEBA BOOLEANA REGEX",
    accion: "VERIFICA EXISTENCIA",
    retorno: "boolean",
    muta: "NO",
    costo: "O(n) / según regex",
  },
};

function SearchConceptMap() {
  const [selected, setSelected] = useState("search");

  const positions = {
    search: { x: 330, y: 170 },
    indexOf: { x: 40, y: 20 },
    match: { x: 620, y: 20 },
    test: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "searchConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-io", target: "indexOf", sh: "l", th: "b", label: "regex vs subcadena + position", color: "#c084fc", animated: true },
    { id: "e-mt", target: "match", sh: "r", th: "b", label: "índice vs texto capturado", color: "#fbbf24" },
    { id: "e-ts", target: "test", sh: "b", th: "t", label: "índice (-1) vs boolean", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "search",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "search" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-search") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-search", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.search() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringSearchPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔎</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.search()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.search()</code> es un método de cadenas de texto que busca una coincidencia entre una expresión regular (<code>regexp</code>) y el <code>String</code>, devolviendo el <strong>índice de la primera coincidencia</strong> (<code>&gt;= 0</code>), o <code>-1</code> si no se encuentra.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es un buscador basado en patrones (expresiones regulares) que devuelve dónde empieza el primer match dentro del string. Si <code>regexp</code> no es un objeto <code>RegExp</code> y no implementa <code>Symbol.search</code>, se convierte implícitamente mediante <code>new RegExp(regexp)</code>.
        </p>
        <CodeBlock code={'const codigo = "REF-2026-A";\nconsole.log(codigo.search(/\\d+/)); // 4\nconsole.log(codigo.search(/XYZ/)); // -1'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Localizar la posición inicial de un patrón flexible (dígitos, mayúsculas, símbolos, formatos) dentro de un texto.</li>
          <li>Combinar la ubicación del match con <code>slice()</code> o <code>substring()</code> cuando necesitás recortar a partir de un patrón.</li>
          <li>Personalizar el comportamiento de búsqueda en subclases o objetos mediante <code>[Symbol.search]</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          Internamente, <code>search()</code> invoca <code>regexp[Symbol.search](str)</code>. El flag <code>g</code> no tiene efecto sobre el índice devuelto, la búsqueda opera como si <code>lastIndex</code> comenzara en <code>0</code> (restaurándolo al salir) y no admite un parámetro <code>position</code>.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>regexp</code>: objeto <code>RegExp</code> o valor convertible mediante <code>new RegExp(regexp)</code> (o con método <code>Symbol.search</code>).</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Number</code> (índice <code>&gt;= 0</code> o <code>-1</code>)</p>
            <p className="param-note">
              Devuelve el índice de la primera coincidencia o <code>-1</code> si no hubo match. Nunca muta el string.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá patrones con expresiones regulares o texto y observá qué índice retorna y dónde coincide.
        </p>
        <SearchSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <SearchExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <SearchMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Ubicar el primer carácter que no es letra, número ni espacio</h4>
            <CodeBlock code={'const texto = "Hola_Mundo!";\nconst idx = texto.search(/[^\\w\\s]/);\nconsole.log(idx, texto[idx]); // 10 "!"'} />
          </div>
          <div className="example-item">
            <h4>2. Buscar ignorando mayúsculas con flag /i</h4>
            <CodeBlock code={'const mensaje = "Estado: pendiente";\nconsole.log(mensaje.search(/PENDIENTE/i)); // 8'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar string sin escapar metacaracteres de regex</h4>
            <CodeBlock code={'// "precio_10".search("10") → 7\n// "archivo.txt".search(".txt") → se evalúa como new RegExp(".txt") donde "." es comodín'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar múltiples índices al usar el flag /g</strong>
              El flag <code>g</code> no hace que <code>search()</code> devuelva varios índices; siempre retorna el primer match o <code>-1</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un string con metacaracteres sin escapar</strong>
              Si no es <code>RegExp</code>, se convierte con <code>new RegExp(regexp)</code>, por lo que caracteres como <code>.</code>, <code>*</code> o <code>+</code> actúan como operadores de expresión regular.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Intentar pasar un segundo parámetro position</strong>
              <code>search()</code> no tiene parámetro <code>position</code> a diferencia de <code>indexOf()</code> o <code>includes()</code>.
            </div>
          </div>
        </div>

        <SearchChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Validación de posición de patrones:</strong> detectar en qué índice aparece el primer dígito, símbolo o mayúscula en una cadena.</li>
          <li><Briefcase size={14} /> <strong>Extracción de segmentos con regex:</strong> hallar el inicio de un patrón y cortar la cadena con <code>slice()</code>.</li>
          <li><Briefcase size={14} /> <strong>Búsquedas con flags de expresión regular:</strong> usar modificadores como <code>i</code> o <code>m</code> sin escribir un <code>if (re.exec(...))</code> verboso.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <SearchConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>search()</code> es como <strong>usar un detector de patrones (no solo una palabra exacta)</strong> sobre un texto: le das una regla (como “cualquier número”) y te indica en qué posición aparece por primera vez.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/String/search" target="_blank" rel="noreferrer">
              String.prototype.search()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/en-US/docs/Web/JavaScript/Reference/Global_Objects/RegExp/Symbol.search" target="_blank" rel="noreferrer">
              RegExp.prototype[Symbol.search]()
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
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
import "./StringMatchAllPage.css";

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
function MatchAllFlowNode({ data }) {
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

function MatchAllConceptNode({ data }) {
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

const nodeTypes = { matchAllFlow: MatchAllFlowNode, matchAllConcept: MatchAllConceptNode };

/* ══════════════════════════════════════════════
   SIMULADOR VISUAL + PANEL DE ESTADO (Arranque inmediato)
   ══════════════════════════════════════════════ */
function parseRegExpInput(rawPattern) {
  const txt = String(rawPattern ?? "").trim();
  if (!txt) return { regex: /(?:)/g, display: "/(?:)/g", error: null };

  if (txt.startsWith("/") && txt.lastIndexOf("/") > 0) {
    const lastSlash = txt.lastIndexOf("/");
    const body = txt.slice(1, lastSlash);
    const flags = txt.slice(lastSlash + 1);
    try {
      const rx = new RegExp(body, flags);
      return { regex: rx, display: `/${body}/${flags}`, error: null };
    } catch (err) {
      return { regex: null, display: txt, error: err.message };
    }
  }

  try {
    const rx = new RegExp(txt, "g");
    return { regex: rx, display: `/${txt}/g`, error: null };
  } catch (err) {
    return { regex: null, display: `/${txt}/g`, error: err.message };
  }
}

function computeMatchAll(rawStr, rawPattern) {
  const base = String(rawStr);
  const parsed = parseRegExpInput(rawPattern);

  if (parsed.error || !parsed.regex) {
    return {
      base,
      displayPattern: parsed.display,
      error: parsed.error || "Expresión regular inválida",
      matches: [],
      reason: `Error en patrón: ${parsed.error || "inválido"}.`,
    };
  }

  const matches = Array.from(base.matchAll(parsed.regex)).map((m, idx) => ({
    idx,
    full: m[0],
    pos: m.index ?? 0,
    groups: m.slice(1),
  }));

  return {
    base,
    displayPattern: parsed.display,
    error: null,
    matches,
    reason:
      matches.length > 0
        ? `matchAll(${parsed.display}) encontró ${matches.length} coincidencia(s) con sus índices y grupos de captura.`
        : `matchAll(${parsed.display}) no encontró coincidencias: el iterador produce 0 elementos ([...it] → []).`,
  };
}

function StringMatchAllSimulator() {
  const [textInput, setTextInput] = useState("id:10, id:25, id:99");
  const [patternInput, setPatternInput] = useState("/id:(\\d+)/g");

  const evalState = computeMatchAll(textInput, patternInput);

  const applyPreset = (txt, pat) => {
    setTextInput(txt);
    setPatternInput(pat);
  };

  return (
    <div className="sim-layout">
      <div className="sim-main">
        <div className="fe-toolbar">
          <button
            className={`fe-pill-btn ${textInput === "id:10, id:25, id:99" && patternInput === "/id:(\\d+)/g" ? "active" : ""}`}
            onClick={() => applyPreset("id:10, id:25, id:99", "/id:(\\d+)/g")}
          >
            IDs + grupo captura
          </button>
          <button
            className={`fe-pill-btn ${textInput === "a1-b22-c333" && patternInput === "/\\d+/g" ? "active" : ""}`}
            onClick={() => applyPreset("a1-b22-c333", "/\\d+/g")}
          >
            Números /\\d+/g
          </button>
          <button
            className={`fe-pill-btn ${textInput === "Hola Mundo" && patternInput === "/[aeiou]/gi" ? "active" : ""}`}
            onClick={() => applyPreset("Hola Mundo", "/[aeiou]/gi")}
          >
            Vocales /[aeiou]/gi
          </button>
          <button
            className={`fe-pill-btn ${textInput === "sin números" && patternInput === "/\\d+/g" ? "active" : ""}`}
            onClick={() => applyPreset("sin números", "/\\d+/g")}
          >
            Sin coincidencias
          </button>
        </div>

        <div className="sim-array-wrap">
          <div className="sim-array-label">
            String: <code>"{evalState.base}"</code> · Patrón: <code>{evalState.displayPattern}</code> · Coincidencias: <code>{evalState.matches.length}</code>
          </div>

          <div className="ma-matches-row">
            {evalState.matches.length > 0 ? (
              evalState.matches.map((m) => (
                <div key={m.idx} className="ma-match-cell">
                  {m.idx === 0 && <span className="fe-step-badge">match[0]</span>}
                  <span className="ma-match-idx">#{m.idx} · idx {m.pos}</span>
                  <span className="ma-match-val">"{m.full}"</span>
                  {m.groups.length > 0 && (
                    <span className="ma-match-grp">grupo: [{m.groups.map((g) => `"${g}"`).join(", ")}]</span>
                  )}
                </div>
              ))
            ) : (
              <span className="muted">Iterador vacío <code>[]</code> (0 coincidencias)</span>
            )}
          </div>

          <div className="ma-controls-bar">
            <label className="muted" htmlFor="ma-str"><code>str</code>:</label>
            <input
              id="ma-str"
              type="text"
              className="ma-text-input"
              value={textInput}
              onChange={(e) => setTextInput(e.target.value)}
            />
            <label className="muted" htmlFor="ma-rx"><code>regexp</code>:</label>
            <input
              id="ma-rx"
              type="text"
              className="ma-text-input"
              style={{ maxWidth: 190 }}
              value={patternInput}
              onChange={(e) => setPatternInput(e.target.value)}
            />
          </div>

          <div className="fe-args-line">{evalState.reason}</div>
        </div>

        <div className={`pop-return ${evalState.matches.length > 0 ? "has" : ""}`}>
          <div className="pop-return-label">📤 Iterador retornado por matchAll() (convertido con Array.from)</div>
          <div className="pop-return-value" style={{ fontSize: evalState.matches.length > 2 ? 15 : undefined }}>
            {evalState.error
              ? `Error: ${evalState.error}`
              : `[${evalState.matches.map((m) => `"${m.full}"`).join(", ")}]`}
          </div>
          <div className="pop-return-type">
            Retorna un iterador de objetos de coincidencia (<code>RegExpExecArray</code>); el string original no se muta.
          </div>
        </div>

        <div className="sim-controls">
          <button className="sim-btn-ghost" onClick={() => applyPreset("id:10, id:25, id:99", "/id:(\\d+)/g")}>
            <RotateCcw size={14} /> Restablecer preset
          </button>
        </div>
      </div>

      <div className="state-panel">
        <div className="state-panel-header">📊 Panel de estado · en vivo</div>
        <div className="state-card">
          <span className="state-label">coincidencias</span>
          <motion.span key={String(evalState.matches.length)} className="state-value accent" initial={{ scale: 1.25 }} animate={{ scale: 1 }}>
            {evalState.matches.length}
          </motion.span>
          <span className="state-desc">Total de matches hallados.</span>
        </div>
        <div className="state-card">
          <span className="state-label">retorno</span>
          <span className="state-value">Iterator</span>
          <span className="state-desc">Iterable de RegExpExecArray.</span>
        </div>
        <div className="state-card">
          <span className="state-label">mutación</span>
          <span className="state-value">NO</span>
          <span className="state-desc">Strings son inmutables.</span>
        </div>
        <div className="state-card">
          <span className="state-label">resultado</span>
          <span className={`state-value state-badge ${evalState.matches.length > 0 ? "ma-iter" : "ma-empty"}`}>
            {evalState.matches.length > 0 ? "🟣 CON MATCHES" : "⚪ SIN MATCHES"}
          </span>
          <span className="state-desc">{evalState.matches.length > 0 ? "Incluye grupos/índices." : "Iterador sin items."}</span>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE SECUENCIA (4 PASOS) — React Flow
   ══════════════════════════════════════════════ */
const FLOW_CODE = [
  { tag: "paso 1 · validar y clonar regexp", line: "// Exige flag 'g' si se pasa RegExp y opera sobre una copia interna (no muta lastIndex)" },
  { tag: "paso 2 · buscar coincidencias globales", line: "// Localiza cada coincidencia en el string junto con su index y grupos de captura" },
  { tag: "paso 3 · exponer iterador perezoso", line: "// Devuelve un objeto iterable/iterator de coincidencias (RegExpExecArray)" },
  { tag: "paso 4 · consumir con for..of o Array.from", line: "return matchIterator; // consume con [...it], Array.from(it) o for...of" },
];

function StringMatchAllExecutionFlow() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);

  const path = ["ma1", "ma2", "ma3", "ma4"];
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
      id: "ma1", type: "matchAllFlow", position: { x: 220, y: 0 },
      data: { tag: "1 · PREPARAR REGEXP", title: "Validar flag /g y copiar", desc: "No altera lastIndex del original", color: "#38bdf8", state: stateOf("ma1") },
    },
    {
      id: "ma2", type: "matchAllFlow", position: { x: 220, y: 135 },
      data: { tag: "2 · EJECUTAR BÚSQUEDA", title: "Hallar matches y grupos", desc: "Conserva index y grupos (...)", color: "#fbbf24", state: stateOf("ma2") },
    },
    {
      id: "ma3", type: "matchAllFlow", position: { x: 220, y: 270 },
      data: { tag: "3 · CREAR ITERADOR", title: "Devolver RegExp String Iterator", desc: "Iterable con cada coincidencia", color: "#c084fc", state: stateOf("ma3") },
    },
    {
      id: "ma4", type: "matchAllFlow", position: { x: 220, y: 405 },
      data: { tag: "4 · CONSUMIR RESULTADO", title: "[...iter] / for...of", desc: "String original intacto", color: "#4ade80", state: stateOf("ma4") },
    },
  ];

  const edges = [
    ["ma1", "ma2", "patrón listo"],
    ["ma2", "ma3", "coincidencias halladas"],
    ["ma3", "ma4", "iterador retornado"],
  ].map(([s, t, label], i) => {
    const act = step === i;
    const done = step > i;
    return {
      id: `e-${s}-${t}`,
      source: s,
      target: t,
      label,
      animated: act,
      style: { stroke: act ? "#c084fc" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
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
          <div className="exec-code-header">🖥️ Lógica interna de String.prototype.matchAll()</div>
          {FLOW_CODE.map((l, i) => (
            <div key={i} className={`exec-line ${step === i ? "active" : ""} ${step > i ? "done" : ""}`}>
              <span className="exec-line-num">{i + 1}</span>
              <span className="exec-line-tag">{l.tag}</span>
              <span className="exec-line-code" style={{ whiteSpace: "pre-wrap" }}>{l.line}</span>
            </div>
          ))}
          <div className="exec-status">
            {step === -1 && "⏸️ Presioná ▶ Ejecutar secuencia para ver cómo opera matchAll()."}
            {step >= 0 && !finished && `⏳ Ejecutando paso ${step + 1} de ${path.length}…`}
            {finished && "✅ Secuencia completa · matchAll() devuelve un iterador sin mutar el string original"}
          </div>
        </div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   DIAGRAMA DE INMUTABILIDAD DEL STRING
   ══════════════════════════════════════════════ */
function StringMatchAllMutationDiagram() {
  const [phase, setPhase] = useState("idle");
  const timers = useRef([]);
  useEffect(() => () => timers.current.forEach(clearTimeout), []);

  const original = "v1, v2, v3";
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
          <Play size={14} /> {phase === "running" ? "Buscando…" : 'Ejecutar Array.from("v1, v2, v3".matchAll(/v(\\d+)/g))'}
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
          <span className="mut-arrow-label">matchAll()</span>
        </div>

        <div className="mut-side">
          <div className="mut-side-header">
            <span className={`mut-badge ${done ? "mut-badge-after" : "mut-badge-pending"}`}>
              {done ? "🔁 COINCIDENCIAS" : "⏳ ESPERANDO"}
            </span>
            <span className="mut-side-title">matches extraídos</span>
          </div>
          <div className={`pop-extracted ${done ? "show" : ""}`}>
            <span className="pop-extracted-label">retorno</span>
            <span className="pop-extracted-value" style={{ fontSize: 15 }}>{done ? '["v1", "v2", "v3"]' : "—"}</span>
          </div>
        </div>
      </div>

      <div className={`mut-status ${phase}`}>
        {phase === "idle" && '⏸️ Presioná ▶ Ejecutar para ver cómo se extraen todas las coincidencias con grupos.'}
        {phase === "running" && "⚙️ Buscando todas las coincidencias de /v(\\d+)/g..."}
        {phase === "done" && '✅ El string original sigue siendo "v1, v2, v3" y matchAll() encontró 3 coincidencias ("v1", "v2", "v3").'}
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   10 RETOS PROGRESIVOS (CASOS TRAMPA)
   ══════════════════════════════════════════════ */
const CHALLENGES = [
  {
    code: 'const arr = [..."a1-b2-c3".matchAll(/\\d/g)].map(m => m[0]);\nconsole.log(arr);',
    question: "¿Qué imprime `console.log(arr)`?",
    hint: "matchAll(/\\d/g) devuelve un iterador con cada dígito; m[0] es el texto coincidente.",
    options: [
      { text: '["1", "2", "3"]', correct: true, feedback: "✅ Extrae los tres dígitos como [\"1\", \"2\", \"3\"]." },
      { text: '["a", "b", "c"]', correct: false, feedback: "❌ /\\d/g coincide con dígitos, no con letras." },
      { text: '["a1-b2-c3"]', correct: false, feedback: "❌ Encuentra cada dígito por separado." },
      { text: "[]", correct: false, feedback: "❌ Sí hay dígitos 1, 2 y 3." },
    ],
    explanation: "Al expandir el iterador de `matchAll(/\\d/g)` y mapear `m[0]`, obtenemos `[\"1\", \"2\", \"3\"]`.",
  },
  {
    code: 'const it = "abc".matchAll(/d/g);\nconsole.log([...it]);',
    question: "¿Qué devuelve `[...it]` cuando no hay coincidencias en `\"abc\".matchAll(/d/g)`?",
    hint: "Si no hay coincidencias, el iterador está vacío y al expandirlo produce [].",
    options: [
      { text: "[]", correct: true, feedback: "✅ Sin coincidencias, [...it] es un array vacío []." },
      { text: "[null]", correct: false, feedback: "❌ matchAll() devuelve un iterador vacío, no [null]." },
      { text: "null", correct: false, feedback: "❌ matchAll() siempre devuelve un iterador, nunca null." },
      { text: '["abc"]', correct: false, feedback: "❌ No hubo coincidencias para /d/g." },
    ],
    explanation: "Cuando no hay coincidencias, `matchAll()` retorna un iterador que produce 0 elementos (`[]`).",
  },
  {
    code: 'console.log(typeof "abc".matchAll(/a/g)[Symbol.iterator]);',
    question: "¿Qué devuelve `matchAll()` en lugar de un array directo?",
    hint: "matchAll() devuelve un iterador (RegExp String Iterator), no un Array plano.",
    options: [
      { text: '"function" (es un iterador iterable)', correct: true, feedback: "✅ matchAll() devuelve un objeto iterador iterable ([Symbol.iterator] es función)." },
      { text: '"undefined" (devuelve un Array)', correct: false, feedback: "❌ matchAll() devuelve un iterador, no un Array directo." },
      { text: '"boolean"', correct: false, feedback: "❌ No devuelve un booleano." },
      { text: '"number"', correct: false, feedback: "❌ No devuelve un número." },
    ],
    explanation: "`matchAll()` retorna un iterador que podés recorrer con `for...of` o convertir con `Array.from()` / `[...it]`.",
  },
  {
    code: 'try {\n  "abc".matchAll(/a/);\n} catch (e) {\n  console.log(e instanceof TypeError);\n}',
    question: "⚠️ Caso trampa: se pasa una `RegExp` SIN el flag `g` (`\"abc\".matchAll(/a/)`). ¿Qué ocurre?",
    hint: "Si el argumento es un objeto RegExp sin el flag global 'g', matchAll() lanza un TypeError.",
    options: [
      { text: "true (lanza TypeError)", correct: true, feedback: "✅ Pasar una RegExp sin 'g' a matchAll() lanza TypeError." },
      { text: "false (no lanza error)", correct: false, feedback: "❌ Con flag 'g' ausente en RegExp, matchAll() lanza TypeError." },
      { text: "Devuelve solo la 1.ª coincidencia", correct: false, feedback: "❌ Exige el flag 'g' cuando se pasa una RegExp." },
      { text: "Devuelve undefined", correct: false, feedback: "❌ Lanza TypeError." },
    ],
    explanation: "Si pasás un objeto `RegExp` sin la flag `g`, `matchAll()` lanza un `TypeError`.",
  },
  {
    code: 'const matches = [..."k1 k2".matchAll(/k(\\d)/g)];\nconsole.log(matches[1][1]);',
    question: "¿Qué imprime `matches[1][1]` (el grupo de captura de la segunda coincidencia)?",
    hint: "La segunda coincidencia es \"k2\" (en matches[1]), y su primer grupo de captura (\\d) es \"2\" (en [1][1]).",
    options: [
      { text: '"2"', correct: true, feedback: "✅ En la 2.ª coincidencia (\"k2\"), el grupo (\\d) capturó \"2\"." },
      { text: '"k2"', correct: false, feedback: "❌ matches[1][0] es \"k2\"; matches[1][1] es el grupo \"2\"." },
      { text: '"1"', correct: false, feedback: "❌ \"1\" pertenece a matches[0][1]." },
      { text: "undefined", correct: false, feedback: "❌ El grupo (\\d) existe y vale \"2\"." },
    ],
    explanation: "Cada elemento de `matchAll()` conserva tanto la coincidencia completa (`m[0]`) como sus grupos de captura (`m[1]`, etc.).",
  },
  {
    code: 'let s = "x1 y2";\n[...s.matchAll(/\\d/g)];\nconsole.log(s);',
    question: "⚠️ Caso trampa: se ejecuta `matchAll()` sobre `s`. ¿Cambia el valor de `s`?",
    hint: "Los strings son inmutables en JavaScript.",
    options: [
      { text: '"x1 y2"', correct: true, feedback: "✅ s no se muta; sigue siendo \"x1 y2\"." },
      { text: '["1", "2"]', correct: false, feedback: "❌ s conserva su string original." },
      { text: "undefined", correct: false, feedback: "❌ s no cambia." },
      { text: "TypeError", correct: false, feedback: "❌ Es código válido." },
    ],
    explanation: "`matchAll()` nunca modifica la cadena original.",
  },
  {
    code: 'const m0 = [..."foo bar".matchAll(/\\w+/g)][0];\nconsole.log(m0.index);',
    question: "¿Qué imprime `m0.index` para la primera palabra `\"foo\"` en `\"foo bar\"`?",
    hint: "Cada objeto de coincidencia de matchAll() incluye la propiedad .index donde comienza.",
    options: [
      { text: "0", correct: true, feedback: "✅ \"foo\" empieza en el índice 0 de \"foo bar\"." },
      { text: "3", correct: false, feedback: "❌ \"foo\" comienza en el índice 0." },
      { text: "4", correct: false, feedback: "❌ 4 es el índice donde empieza \"bar\"." },
      { text: "undefined", correct: false, feedback: "❌ Los matches de matchAll() tienen propiedad index." },
    ],
    explanation: "A diferencia de `match(/.../g)`, `matchAll()` conserva `.index` en cada coincidencia.",
  },
  {
    code: 'const re = /a/g;\nre.lastIndex = 5;\nconst res = [..."ab".matchAll(re)];\nconsole.log(res.length, re.lastIndex);',
    question: "⚠️ Caso trampa: `re` tenía `lastIndex = 5`. ¿Qué imprime `res.length` y `re.lastIndex`?",
    hint: "matchAll() trabaja sobre una copia interna de la regex y no muta el lastIndex de re.",
    options: [
      { text: "1 y 5", correct: true, feedback: "✅ Encuentra \"a\" (1 coincidencia) y deja re.lastIndex intacto en 5." },
      { text: "0 y 0", correct: false, feedback: "❌ No reinicia ni modifica re.lastIndex." },
      { text: "1 y 2", correct: false, feedback: "❌ re.lastIndex sigue siendo 5." },
      { text: "0 y 5", correct: false, feedback: "❌ \"a\" sí está en \"ab\", así que res.length es 1." },
    ],
    explanation: "`matchAll()` clona la expresión regular internamente, por lo que no muta `re.lastIndex`.",
  },
  {
    code: 'const arr = [..."10-20".matchAll("0")].map(m => m.index);\nconsole.log(arr);',
    question: "¿Qué devuelve `arr` cuando se pasa un string `\"0\"` como argumento a `matchAll()`?",
    hint: "Si pasás un string en vez de una RegExp, matchAll() construye internamente una RegExp con flag 'g'.",
    options: [
      { text: "[1, 4]", correct: true, feedback: "✅ \"0\" aparece en el índice 1 (\"10\") y en el índice 4 (\"20\") → [1, 4]." },
      { text: "[0, 3]", correct: false, feedback: "❌ En el índice 1 está el primer \"0\" y en el 4 el segundo \"0\"." },
      { text: "TypeError", correct: false, feedback: "❌ Acepta strings y crea una RegExp con flag g." },
      { text: "[1]", correct: false, feedback: "❌ Hay dos ocurrencias de \"0\"." },
    ],
    explanation: "Al pasar un string, `matchAll()` lo convierte en una expresión regular global y devuelve todas sus ocurrencias con sus índices.",
  },
  {
    code: 'let count = 0;\nfor (const _ of "a-a-a".matchAll(/a/g)) {\n  count++;\n}\nconsole.log(count);',
    question: "¿Qué imprime `console.log(count)` al recorrer `matchAll(/a/g)` con un `for...of`?",
    hint: "El carácter 'a' aparece 3 veces en \"a-a-a\".",
    options: [
      { text: "3", correct: true, feedback: "✅ El bucle for...of itera sobre las 3 coincidencias de /a/g." },
      { text: "1", correct: false, feedback: "❌ Con flag g itera sobre todas las ocurrencias, no solo la primera." },
      { text: "0", correct: false, feedback: "❌ Hay 3 coincidencias de \"a\"." },
      { text: "5", correct: false, feedback: "❌ Son 3 ocurrencias de \"a\"." },
    ],
    explanation: "Cada iteración de `for...of` sobre `matchAll(/a/g)` entrega una coincidencia, sumando `3`.",
  },
];

function getCongrats(p) {
  if (p === 100) return { emoji: "🏆", title: "¡PERFECTO!", msg: "Dominás String.prototype.matchAll(): iterador, grupos, index, flag /g, lastIndex y casos trampa." };
  if (p >= 80) return { emoji: "🎉", title: "¡Excelente!", msg: "Muy bien. Repasá los casos trampa que fallaron." };
  if (p >= 60) return { emoji: "💪", title: "¡Buen trabajo!", msg: "Buena base. Probá los presets en el simulador." };
  return { emoji: "🔁", title: "Seguí practicando", msg: "Recordá que matchAll() devuelve un iterador de coincidencias y exige flag 'g' si pasás una RegExp." };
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

function StringMatchAllChallenge() {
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
  matchAll: {
    emoji: "🔁",
    title: "matchAll()",
    desc: "devuelve un iterador con todas las coincidencias y grupos",
    color: "#c084fc",
    code: 'const list = [..."a1 b2".matchAll(/([a-z])(\\d)/g)];\nconsole.log(list[0][1], list[0][2]); // "a" "1"',
    role: "Centro de esta página: devuelve un iterador de todas las coincidencias de un patrón (con index y grupos de captura) sin mutar el string ni alterar lastIndex.",
    extremo: "ITERADOR GLOBAL + GRUPOS",
    accion: "COINCIDENCIAS CON DETALLE",
    retorno: "Iterator<RegExpExecArray>",
    muta: "NO (strings inmutables)",
    costo: "O(n)",
  },
  match: {
    emoji: "🎯",
    title: "match()",
    desc: "devuelve array de matches (sin grupos por match con /g)",
    color: "#38bdf8",
    code: 'console.log("a1 b2".match(/\\d/g)); // ["1", "2"]',
    role: "Array directo vs iterador con grupos: match(/.../g) devuelve un array de strings sin grupos por coincidencia; matchAll() devuelve un iterador con grupos e index.",
    extremo: "ARRAY DE COINCIDENCIAS",
    accion: "COINCIDENCIA / ARRAY",
    retorno: "Array | null",
    muta: "NO",
    costo: "O(n)",
  },
  search: {
    emoji: "🔎",
    title: "search()",
    desc: "devuelve el índice de la 1.ª coincidencia o -1",
    color: "#fbbf24",
    code: 'console.log("a1 b2".search(/\\d/)); // 1',
    role: "Primera posición vs todas las coincidencias: search() busca el primer índice numérico donde encaja el patrón; matchAll() itera sobre todas las coincidencias.",
    extremo: "ÍNDICE DE 1.ª COINCIDENCIA",
    accion: "BUSCA POSICIÓN INICIAL",
    retorno: "number (-1 si no hay)",
    muta: "NO",
    costo: "O(n)",
  },
  replaceAll: {
    emoji: "♻️",
    title: "replaceAll()",
    desc: "reemplaza todas las ocurrencias y retorna string",
    color: "#4ade80",
    code: 'console.log("a1 b2".replaceAll(/\\d/g, "#")); // "a# b#"',
    role: "Sustitución vs extracción: replaceAll() devuelve un nuevo string sustituyendo todas las coincidencias, mientras matchAll() las expone para inspeccionarlas o extraerlas.",
    extremo: "SUSTITUCIÓN GLOBAL",
    accion: "REEMPLAZA COINCIDENCIAS",
    retorno: "string",
    muta: "NO",
    costo: "O(n)",
  },
};

function StringMatchAllConceptMap() {
  const [selected, setSelected] = useState("matchAll");

  const positions = {
    matchAll: { x: 330, y: 170 },
    match: { x: 40, y: 20 },
    search: { x: 620, y: 20 },
    replaceAll: { x: 330, y: 345 },
  };

  const nodes = Object.keys(CONCEPTS).map((id) => ({
    id,
    type: "matchAllConcept",
    position: positions[id],
    width: 190,
    data: { ...CONCEPTS[id], isSelected: id === selected },
  }));

  const edges = [
    { id: "e-mt", target: "match", sh: "l", th: "b", label: "iterador con grupos vs array /g", color: "#38bdf8", animated: true },
    { id: "e-sr", target: "search", sh: "r", th: "b", label: "todas las matches vs 1.er índice", color: "#fbbf24" },
    { id: "e-ra", target: "replaceAll", sh: "b", th: "t", label: "extraer matches vs reemplazar", color: "#4ade80", dashed: true },
  ].map((e) => ({
    id: e.id,
    source: "matchAll",
    target: e.target,
    sourceHandle: e.sh,
    targetHandle: e.th,
    label: e.label,
    animated: !!e.animated,
    style: {
      stroke: e.color,
      strokeWidth: selected === "matchAll" || selected === e.target ? 2.2 : 1.2,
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
  const [note, setNote] = useState(() => localStorage.getItem("note:string-matchall") || "");
  const save = (v) => { setNote(v); localStorage.setItem("note:string-matchall", v); };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre String.prototype.matchAll() aquí…"
      rows={6}
    />
  );
}

/* ══════════════════════════════════════════════
   PÁGINA PRINCIPAL
   ══════════════════════════════════════════════ */
export default function StringMatchAllPage() {
  return (
    <article className="push-page">
      <div className="push-hero">
        <div className="push-hero-emoji">🔁</div>
        <div>
          <span className="push-hero-badge">📄 String.prototype</span>
          <h1 className="push-hero-title">String.prototype.matchAll()</h1>
        </div>
      </div>

      <Section emoji="📝" title="Definición">
        <p>
          <code>String.prototype.matchAll()</code> es un método de cadenas de texto que devuelve un iterador de todas las coincidencias de una expresión regular (o patrón convertido a expresión regular global) frente a la cadena, incluyendo grupos de captura e índice de cada coincidencia, sin modificar la cadena original.
        </p>
      </Section>

      <Section emoji="🧠" title="¿Qué es?">
        <p>
          Es la forma moderna y estructurada de obtener todas las coincidencias de un patrón en un string conservando los detalles de cada match (<code>index</code> y grupos de captura <code>(...)</code>), a diferencia de <code>match(/.../g)</code> que solo devuelve las cadenas coincidentes sin grupos por ocurrencia.
        </p>
        <CodeBlock code={'const texto = "item:10 item:20";\nconst matches = [...texto.matchAll(/item:(\\d+)/g)];\nconsole.log(matches[0][1]); // "10"\nconsole.log(matches[1][1]); // "20"'} />
      </Section>

      <Section emoji="🎯" title="¿Para qué sirve?">
        <ul className="push-list">
          <li>Extraer múltiples coincidencias junto con sus grupos de captura (por ejemplo, claves, valores, etiquetas o códigos).</li>
          <li>Conocer el índice exacto (<code>match.index</code>) de cada ocurrencia en un texto.</li>
          <li>Iterar de forma perezosa con <code>for...of</code> o convertir el resultado a array con <code>Array.from()</code> o spread <code>[...it]</code> sin alterar <code>lastIndex</code>.</li>
        </ul>
      </Section>

      <Section emoji="⚙️" title="¿Cómo funciona?">
        <p>
          <code>matchAll(regexp)</code> recibe un objeto <code>RegExp</code> (con el flag <code>g</code> obligatorio; si no lo tiene, lanza un <code>TypeError</code>) o un valor convertible a <code>RegExp</code> con flag <code>g</code>. Opera sobre una copia interna sin modificar <code>regexp.lastIndex</code> ni mutar el string original, devolviendo un iterador de objetos de coincidencia.
        </p>

        <div className="param-grid" style={{ marginTop: 16, marginBottom: 24 }}>
          <div className="param-card">
            <h4>Parámetros</h4>
            <ul className="push-list" style={{ marginTop: 6 }}>
              <li><code>regexp</code>: objeto <code>RegExp</code> con flag <code>g</code> (lanza <code>TypeError</code> si es <code>RegExp</code> sin <code>g</code>), o un patrón convertible a <code>RegExp</code> global.</li>
            </ul>
          </div>
          <div className="param-card">
            <h4>Retorno</h4>
            <p><code>Iterator</code> de <code>RegExpExecArray</code></p>
            <p className="param-note">
              Devuelve un iterador iterable (vacío si no hay coincidencias); nunca muta el string original.
            </p>
          </div>
        </div>

        <h3 style={{ marginTop: 24, marginBottom: 8 }}>🧪 Simulador visual de string + Simulador de estado</h3>
        <p className="muted">
          Probá cadenas y expresiones regulares (con o sin grupos de captura) para ver cada coincidencia, su posición y sus grupos.
        </p>
        <StringMatchAllSimulator />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎬 Diagrama de secuencia — pasos de ejecución (E/S y retorno)</h3>
        <StringMatchAllExecutionFlow />

        <h3 style={{ marginTop: 32, marginBottom: 8 }}>🎞️ Diagrama de inmutabilidad del string</h3>
        <StringMatchAllMutationDiagram />
      </Section>

      <Section emoji="💡" title="Ejemplos de sintaxis">
        <div className="examples-stack">
          <div className="example-item">
            <h4>1. Recorrer coincidencias con for...of</h4>
            <CodeBlock code={'for (const m of "a1 b2 c3".matchAll(/\\w(\\d)/g)) {\n  console.log(m[0], "grupo:", m[1], "en idx:", m.index);\n}'} />
          </div>
          <div className="example-item">
            <h4>2. Convertir iterador a array con Array.from()</h4>
            <CodeBlock code={'const nums = Array.from("12, 34, 56".matchAll(/\\d+/g), m => Number(m[0]));\nconsole.log(nums); // [12, 34, 56]'} />
          </div>
          <div className="example-item">
            <h4>⚠️ 3. Error clásico: pasar una RegExp sin el flag global "g"</h4>
            <CodeBlock code={'// "abc".matchAll(/a/) → TypeError: String.prototype.matchAll called with a non-global RegExp argument'} />
          </div>
        </div>
      </Section>

      <Section emoji="⚠️" title="Errores comunes y reto progresivo (Casos trampa)">
        <div className="errors-list">
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Pasar un objeto RegExp sin el flag g</strong>
              Si el argumento es una instancia de <code>RegExp</code> sin <code>g</code>, se lanza un <code>TypeError</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Usar el retorno directamente como Array sin expandirlo</strong>
              <code>matchAll()</code> devuelve un iterador, no un array; usá <code>[...it]</code>, <code>Array.from(it)</code> o <code>for...of</code>.
            </div>
          </div>
          <div className="error-item">
            <AlertTriangle size={18} className="err-icon" />
            <div>
              <strong>Esperar null cuando no hay coincidencias</strong>
              A diferencia de <code>match()</code>, <code>matchAll()</code> siempre devuelve un iterador (que produce 0 elementos si no hay matches).
            </div>
          </div>
        </div>

        <StringMatchAllChallenge />
      </Section>

      <Section emoji="💼" title="Casos de uso">
        <ul className="push-list">
          <li><Briefcase size={14} /> <strong>Parsing de pares clave-valor o tokens:</strong> extraer etiquetas, parámetros o códigos con grupos de captura en una sola pasada.</li>
          <li><Briefcase size={14} /> <strong>Resaltado o indexación de texto:</strong> obtener <code>match.index</code> y longitud de cada coincidencia para ubicarlas en el texto.</li>
          <li><Briefcase size={14} /> <strong>Procesamiento iterativo seguro:</strong> recorrer coincidencias sin preocuparse por mutar <code>lastIndex</code> en la expresión regular.</li>
        </ul>
      </Section>

      <Section emoji="🧩" title="Relación con otros conceptos — Mapa conceptual interactivo">
        <StringMatchAllConceptMap />
      </Section>

      <Section emoji="🧠" title="Analogía">
        <div className="analogy">
          <TrendingUp size={20} className="analogy-icon" />
          <p>
            <code>matchAll()</code> es como <strong>un inspector que recorre todo el texto y te entrega una ficha por cada hallazgo</strong> con el texto encontrado, los subgrupos capturados y la página/posición exacta, sin rayar el original.
          </p>
        </div>
      </Section>

      <Section emoji="📚" title="Fuente">
        <ul className="push-list">
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/matchAll" target="_blank" rel="noreferrer">
              String.prototype.matchAll()
            </a>
          </li>
          <li>
            <BookOpen size={14} /> MDN Web Docs —{" "}
            <a href="https://developer.mozilla.org/es/docs/Web/JavaScript/Reference/Global_Objects/String/match" target="_blank" rel="noreferrer">
              String.prototype.match()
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
import { Fragment, useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Highlight, themes } from "prism-react-renderer";
import { ReactFlow, Background, Controls, Handle, Position } from "@xyflow/react";
import "@xyflow/react/dist/style.css";
import { Play, RotateCcw } from "lucide-react";
import "./ArrayPushExtras.css";

/* ── CodeBlock local (mismo aspecto que el de ArrayPushPage) ── */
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

/* ══════════════════════════════════════════════
   Nodos
   ══════════════════════════════════════════════ */
function LaneNode({ data }) {
  return <div className={`px-lane ${data.tone}`}>{data.text}</div>;
}

function MviNode({ data }) {
  return (
    <div className={`px-node ${data.state}`} style={{ "--accent": data.color }}>
      <Handle type="target" position={Position.Top} />
      <div className="px-node-tag">{data.tag}</div>
      <div className="px-node-title">{data.title}</div>
      {data.cells && (
        <div className="px-cells">
          {data.cells.map((v, i) => (
            <div key={i} className={`px-cell ${i === data.newIdx ? "new" : ""} ${data.frozen ? "frozen" : ""}`}>
              <span>{i}</span>
              <b>{v}</b>
            </div>
          ))}
        </div>
      )}
      {data.note && <div className="px-node-note">{data.note}</div>}
      {data.verdict && <div className={`px-verdict ${data.verdict.ok ? "ok" : "no"}`}>{data.verdict.text}</div>}
      {data.state === "active" && (
        <motion.div className="px-pulse" animate={{ opacity: [0.4, 0.9, 0.4] }} transition={{ duration: 1.2, repeat: Infinity }} />
      )}
      {data.state === "done" && <div className="px-check">✓</div>}
      <Handle type="source" position={Position.Bottom} />
    </div>
  );
}

function ConceptNode({ data }) {
  return (
    <div className={`concept-node ${data.isSelected ? "highlight" : ""}`} style={{ cursor: "pointer", "--c": data.color }}>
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

const nodeTypes = { lane: LaneNode, mvi: MviNode, concept: ConceptNode };

// Reajusta el encuadre cuando el contenedor ya tiene su tamaño real
const refit = (inst) => setTimeout(() => inst.fitView({ padding: 0.15 }), 80);

/* ══════════════════════════════════════════════
   MUTACIÓN vs INMUTABILIDAD — simulador de diagrama interactivo
   ══════════════════════════════════════════════ */
const LAST = 3; // pasos 0..3 en cada carril

function useLane() {
  const [step, setStep] = useState(-1);
  const [running, setRunning] = useState(false);
  useEffect(() => {
    if (!running) return;
    if (step >= LAST) { setRunning(false); return; }
    const t = setTimeout(() => setStep((s) => s + 1), 1000);
    return () => clearTimeout(t);
  }, [step, running]);
  return {
    step, running,
    run: () => { setStep(0); setRunning(true); },
    reset: () => { setStep(-1); setRunning(false); },
  };
}

export function MutationVsImmutableSim() {
  const mut = useLane();
  const imm = useLane();

  const st = (step, k) => (step === -1 ? "idle" : step === k ? "active" : step > k ? "done" : "idle");
  const W = 230;

  const nodes = [
    { id: "lm", type: "lane", position: { x: 40, y: -70 }, width: W, draggable: false, selectable: false, data: { tone: "mut", text: "🔥 MUTACIÓN · arr.push(3)" } },
    { id: "li", type: "lane", position: { x: 430, y: -70 }, width: W, draggable: false, selectable: false, data: { tone: "imm", text: "🧊 INMUTABILIDAD · [...arr, 3]" } },

    { id: "m0", type: "mvi", position: { x: 40, y: 0 }, width: W, data: { tag: "1 · ESTADO INICIAL", title: "arr", cells: [1, 2], note: "referencia #A · length 2", color: "#4a9eff", state: st(mut.step, 0) } },
    { id: "m1", type: "mvi", position: { x: 40, y: 170 }, width: W, data: { tag: "2 · OPERACIÓN", title: "arr.push(3)", note: "escribe arr[2] = 3 sobre el MISMO array", color: "#fbbf24", state: st(mut.step, 1) } },
    { id: "m2", type: "mvi", position: { x: 40, y: 330 }, width: W, data: { tag: "3 · RESULTADO", title: "arr (mutado)", cells: [1, 2, 3], newIdx: 2, note: "referencia #A · length 3", color: "#fbbf24", state: st(mut.step, 2) } },
    { id: "m3", type: "mvi", position: { x: 40, y: 500 }, width: W, data: { tag: "4 · VEREDICTO", title: "arr === arrAntes", verdict: { ok: true, text: "✅ true · misma referencia" }, note: "el original fue modificado in-place", color: "#4ade80", state: st(mut.step, 3) } },

    { id: "i0", type: "mvi", position: { x: 430, y: 0 }, width: W, data: { tag: "1 · ESTADO INICIAL", title: "arr", cells: [1, 2], note: "referencia #A · length 2", color: "#4a9eff", state: st(imm.step, 0) } },
    { id: "i1", type: "mvi", position: { x: 430, y: 170 }, width: W, data: { tag: "2 · OPERACIÓN", title: "[...arr, 3]", note: "crea un array NUEVO copiando arr", color: "#4ade80", state: st(imm.step, 1) } },
    { id: "i2", type: "mvi", position: { x: 300, y: 330 }, width: W, data: { tag: "3A · ORIGINAL", title: "arr (intacto)", cells: [1, 2], frozen: true, note: "referencia #A · length 2 · no cambió", color: "#4a9eff", state: st(imm.step, 2) } },
    { id: "i3", type: "mvi", position: { x: 560, y: 330 }, width: W, data: { tag: "3B · COPIA", title: "arr2 (nuevo)", cells: [1, 2, 3], newIdx: 2, note: "referencia #B · length 3", color: "#4ade80", state: st(imm.step, 2) } },
    { id: "i4", type: "mvi", position: { x: 430, y: 500 }, width: W, data: { tag: "4 · VEREDICTO", title: "arr === arr2", verdict: { ok: false, text: "❌ false · objetos distintos" }, note: "el original quedó intacto", color: "#4ade80", state: st(imm.step, 3) } },
  ];

  const mk = (id, s, t, step, k, label) => {
    const act = step === k;
    const done = step > k;
    return {
      id, source: s, target: t, label, animated: act,
      style: { stroke: act ? "#4a9eff" : done ? "#4ade80" : "#3a3a3a", strokeWidth: act ? 2 : 1.4 },
      labelStyle: { fill: "#b4b4b4", fontSize: 11 }, labelBgStyle: { fill: "#191919" },
    };
  };
  const edges = [
    mk("e-m01", "m0", "m1", mut.step, 1),
    mk("e-m12", "m1", "m2", mut.step, 2, "mismo objeto"),
    mk("e-m23", "m2", "m3", mut.step, 3),
    mk("e-i01", "i0", "i1", imm.step, 1),
    mk("e-i12", "i1", "i2", imm.step, 2, "original intacto"),
    mk("e-i13", "i1", "i3", imm.step, 2, "copia nueva"),
    mk("e-i24", "i2", "i4", imm.step, 3),
    mk("e-i34", "i3", "i4", imm.step, 3),
  ];

  const resetAll = () => { mut.reset(); imm.reset(); };

  const status = (lane, name, doneText) => {
    if (lane.step === -1) return `${name}: sin ejecutar`;
    if (lane.step >= LAST && !lane.running) return `${name}: ✅ ${doneText}`;
    return `${name}: ⏳ paso ${lane.step + 1} de ${LAST + 1}…`;
  };

  return (
    <div className="px-wrap">
      <div className="px-controls">
        <button className="sim-btn-primary px-btn-mut" onClick={mut.run} disabled={mut.running}>
          <Play size={14} /> {mut.running ? "Ejecutando…" : "Ejecutar arr.push(3)"}
        </button>
        <button className="sim-btn-primary px-btn-imm" onClick={imm.run} disabled={imm.running}>
          <Play size={14} /> {imm.running ? "Ejecutando…" : "Ejecutar spread"}
        </button>
        <button className="sim-btn-ghost" onClick={resetAll}>
          <RotateCcw size={14} /> Resetear ambos
        </button>
      </div>

      <div className="px-flow tall">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.12 }}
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

      <div className="px-status-row">
        <div className="px-status mut">{status(mut, "Mutación", "arr cambió y conserva la referencia #A")}</div>
        <div className="px-status imm">{status(imm, "Inmutabilidad", "arr intacto, arr2 es una copia (#B)")}</div>
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   MAPA CONCEPTUAL — selección de método (push / pop / unshift / shift)
   ══════════════════════════════════════════════ */
const METHODS = {
  push: {
    emoji: "➕", title: "push()", desc: "agrega al FINAL", color: "#4a9eff",
    extremo: "FINAL", accion: "AGREGA", retorno: "nuevo length (number)", ejemplo: "[1,2].push(3) → 3",
    code: `const a = [1, 2];\nconst r = a.push(3);\n// a = [1, 2, 3]\n// r = 3`,
    role: "Agrega uno o más elementos al final del array y retorna el nuevo length. Es el método central de esta página.",
  },
  pop: {
    emoji: "➖", title: "pop()", desc: "quita del FINAL", color: "#fbbf24",
    extremo: "FINAL", accion: "QUITA", retorno: "elemento removido", ejemplo: "[1,2].pop() → 2",
    code: `const a = [1, 2];\nconst r = a.pop();\n// a = [1]\n// r = 2`,
    role: "Es el opuesto directo de push(): trabaja sobre el mismo extremo, pero remueve y retorna el elemento.",
  },
  unshift: {
    emoji: "➡️", title: "unshift()", desc: "agrega al INICIO", color: "#a78bfa",
    extremo: "INICIO", accion: "AGREGA", retorno: "nuevo length (number)", ejemplo: "[1,2].unshift(0) → 3",
    code: `const a = [1, 2];\nconst r = a.unshift(0);\n// a = [0, 1, 2]\n// r = 3`,
    role: "Hace lo mismo que push() pero en el extremo opuesto (el inicio). Retorna el nuevo length.",
  },
  shift: {
    emoji: "⬅️", title: "shift()", desc: "quita del INICIO", color: "#4ade80",
    extremo: "INICIO", accion: "QUITA", retorno: "elemento removido", ejemplo: "[1,2].shift() → 1",
    code: `const a = [1, 2];\nconst r = a.shift();\n// a = [2]\n// r = 1`,
    role: "Es el opuesto de unshift() y el equivalente de pop() en el extremo del inicio.",
  },
};

const POSITIONS = {
  unshift: { x: 0, y: 0 },
  push: { x: 340, y: 0 },
  shift: { x: 0, y: 200 },
  pop: { x: 340, y: 200 },
};

export function ConceptMapSelector() {
  const [selected, setSelected] = useState("push");

  const nodes = Object.keys(METHODS).map((id) => ({
    id, type: "concept", position: POSITIONS[id], width: 190,
    data: { ...METHODS[id], isSelected: id === selected },
  }));

  const lbl = (c) => ({ labelStyle: { fill: c, fontSize: 11 }, labelBgStyle: { fill: "#191919" } });
  const edgeDefs = [
    { id: "e-push-pop", source: "push", target: "pop", sh: "b", th: "t", label: "opuestos · mismo extremo", color: "#fbbf24", animated: true },
    { id: "e-unshift-shift", source: "unshift", target: "shift", sh: "b", th: "t", label: "opuestos · mismo extremo", color: "#fbbf24", animated: true },
    { id: "e-unshift-push", source: "unshift", target: "push", sh: "r", th: "l", label: "ambos AGREGAN", color: "#4ade80", dashed: true },
    { id: "e-shift-pop", source: "shift", target: "pop", sh: "r", th: "l", label: "ambos QUITAN", color: "#4ade80", dashed: true },
  ];
  const edges = edgeDefs.map((e) => {
    const related = e.source === selected || e.target === selected;
    return {
      id: e.id, source: e.source, target: e.target, sourceHandle: e.sh, targetHandle: e.th,
      label: e.label, animated: !!e.animated,
      style: { stroke: e.color, strokeWidth: related ? 2.6 : 1.4, opacity: related ? 1 : 0.45, strokeDasharray: e.dashed ? "6 4" : undefined },
      ...lbl(e.color),
    };
  });

  const info = METHODS[selected];

  return (
    <div className="px-wrap">
      {/* Selector */}
      <div className="px-picker">
        <span className="px-picker-label">Elegí un método:</span>
        {Object.entries(METHODS).map(([id, m]) => (
          <button
            key={id}
            className={`px-pick ${selected === id ? "on" : ""}`}
            style={{ "--c": m.color }}
            onClick={() => setSelected(id)}
          >
            {m.emoji} {m.title}
          </button>
        ))}
      </div>

      <div className="px-flow">
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          fitView
          fitViewOptions={{ padding: 0.2 }}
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

      {/* Detalle: Método / Extremo / Acción / Retorno / Ejemplo */}
      <div className="px-detail" style={{ "--c": info.color }}>
        <div className="px-detail-head">
          <span className="px-detail-emoji">{info.emoji}</span>
          <div>
            <h3>{info.title}</h3>
            <p>{info.desc}</p>
          </div>
        </div>
        <p className="px-detail-role">{info.role}</p>
        <CodeBlock code={info.code} />

        <div className="px-meta">
          <div className="px-meta-item"><span className="px-meta-label">Método</span><span className="px-meta-value" style={{ color: info.color }}>{info.title}</span></div>
          <div className="px-meta-item"><span className="px-meta-label">Extremo</span><span className="px-meta-value">{info.extremo}</span></div>
          <div className="px-meta-item"><span className="px-meta-label">Acción</span><span className={`px-meta-value ${info.accion === "AGREGA" ? "add" : "remove"}`}>{info.accion}</span></div>
          <div className="px-meta-item"><span className="px-meta-label">Retorno</span><span className="px-meta-value">{info.retorno}</span></div>
          <div className="px-meta-item wide"><span className="px-meta-label">Ejemplo</span><span className="px-meta-value mono">{info.ejemplo}</span></div>
        </div>

        <p className="px-hint">👆 Elegí un método con los botones o haciendo clic en un nodo del mapa.</p>
      </div>
    </div>
  );
}
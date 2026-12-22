import { useState, useMemo, useCallback } from "react";
import ReactFlow, {
  Handle,
  Position,
  MarkerType,
  Background,
  Controls,
  BaseEdge,
  EdgeLabelRenderer,
  getSmoothStepPath,
  ConnectionMode,
} from "reactflow";
import "reactflow/dist/style.css";
import "./BpmnGatewayLabPage.css";

/* ══════════════════════════════════════════════
   CONFIGURACIÓN DE COMPUERTAS
   ══════════════════════════════════════════════ */
const GATEWAYS = {
  xor: {
    name: "XOR",
    full: "Exclusiva",
    icon: "✕",
    color: "#fbbf24",
    tagline: "Una y solo una rama",
    split: "Solo UNA rama se activa. Evalúa condiciones en orden y la primera verdadera gana.",
    merge: "Se dispara cuando LLEGA LA PRIMERA rama. Las demás se cancelan.",
    defaults: { A: true, B: false, C: false },
  },
  and: {
    name: "AND",
    full: "Paralela",
    icon: "+",
    color: "#4a9eff",
    tagline: "Todas las ramas",
    split: "TODAS las ramas se activan en paralelo, sin evaluar condiciones.",
    merge: "Espera a que TODAS las ramas lleguen antes de continuar.",
    defaults: { A: true, B: true, C: true },
  },
  or: {
    name: "OR",
    full: "Inclusiva",
    icon: "○",
    color: "#a78bfa",
    tagline: "Una o más ramas",
    split: "Se activan las ramas cuyas condiciones sean verdaderas (1 o más).",
    merge: "Espera a las ramas que estén activas (condición verdadera).",
    defaults: { A: true, B: false, C: true },
  },
};

const BRANCHES = ["A", "B", "C"];

/* ══════════════════════════════════════════════
   LÓGICA DE SIMULACIÓN
   ══════════════════════════════════════════════ */
function computeResult(gatewayType, mode, conditions) {
  const result = {
    tokens: [],
    cancelled: [],
    blocked: [],
    status: "done", // done | waiting | blocked
    note: "",
  };

  const active = BRANCHES.filter((b) => conditions[b]);

  /* ── SPLIT ── */
  if (mode === "split") {
    if (gatewayType === "xor") {
      if (active.length === 0) {
        result.status = "blocked";
        result.note = "Ninguna condición se cumple → el proceso no avanza.";
        result.blocked = BRANCHES;
        return result;
      }
      const winner = active[0];
      result.tokens = [winner];
      result.cancelled = active.filter((b) => b !== winner);
      result.blocked = BRANCHES.filter((b) => !active.includes(b));
      result.note =
        active.length > 1
          ? `XOR solo permite una rama. Gana ${winner}; ${active.filter((b) => b !== winner).join(", ")} se cancelan.`
          : `Solo ${winner} se activa.`;
      return result;
    }
    if (gatewayType === "and") {
      result.tokens = BRANCHES;
      result.note = "Todas las ramas se activan en paralelo (las condiciones se ignoran).";
      return result;
    }
    if (gatewayType === "or") {
      if (active.length === 0) {
        result.status = "blocked";
        result.blocked = BRANCHES;
        result.note = "Ninguna condición se cumple → el proceso no avanza.";
        return result;
      }
      result.tokens = active;
      result.blocked = BRANCHES.filter((b) => !active.includes(b));
      result.note = `${active.length} rama(s) activada(s): ${active.join(", ")}.`;
      return result;
    }
  }

  /* ── MERGE ── */
  if (mode === "merge") {
    if (gatewayType === "xor") {
      if (active.length === 0) {
        result.status = "blocked";
        result.blocked = BRANCHES;
        result.note = "Ninguna rama llega → el gateway nunca se dispara.";
        return result;
      }
      const winner = active[0];
      result.tokens = [winner];
      result.cancelled = active.filter((b) => b !== winner);
      result.blocked = BRANCHES.filter((b) => !active.includes(b));
      result.note =
        active.length > 1
          ? `${winner} llega primero → dispara. ${active.filter((b) => b !== winner).join(", ")} se cancelan al llegar tarde.`
          : `${winner} llega y dispara el gateway.`;
      return result;
    }
    if (gatewayType === "and") {
      if (active.length < 3) {
        const missing = BRANCHES.filter((b) => !conditions[b]);
        result.status = "waiting";
        result.tokens = active;
        result.blocked = missing;
        result.note = `Esperando a ${missing.join(", ")}. AND bloquea hasta que lleguen TODAS.`;
        return result;
      }
      result.tokens = BRANCHES;
      result.note = "Las 3 ramas llegaron → el gateway libera el token.";
      return result;
    }
    if (gatewayType === "or") {
      if (active.length === 0) {
        result.status = "blocked";
        result.blocked = BRANCHES;
        result.note = "Ninguna rama llega → bloqueo.";
        return result;
      }
      result.tokens = active;
      result.blocked = BRANCHES.filter((b) => !active.includes(b));
      result.note = `Espera a las ramas activas: ${active.join(", ")}. Cuando llegan todas, dispara.`;
      return result;
    }
  }
  return result;
}

/* ══════════════════════════════════════════════
   NODE COMPONENTS
   ══════════════════════════════════════════════ */
function EndpointNode({ data }) {
  const kind = data.kind;
  return (
    <div className={`gw-endpoint gw-endpoint--${kind}`}>
      {kind === "input" && <Handle type="source" position={Position.Right} id="right" />}
      {kind === "output" && <Handle type="target" position={Position.Left} id="left" />}
      <div className="gw-endpoint-circle">
        {kind === "output" && <span className="gw-endpoint-dot" />}
      </div>
      <span className="gw-endpoint-label">{data.label}</span>
    </div>
  );
}

function GatewayNode({ data }) {
  const { color, icon, name, full } = data;
  return (
    <div
      className={`gw-gateway gw-gateway--${data.state || "idle"}`}
      style={{ "--gw-color": color }}
    >
      <Handle type="target" position={Position.Left} id="left" />
      <Handle type="source" position={Position.Right} id="right" />
      <div className="gw-gateway-shape">
        <span className="gw-gateway-icon">{icon}</span>
      </div>
      <div className="gw-gateway-label">
        <span className="gw-gateway-name">{name}</span>
        <span className="gw-gateway-full">{full}</span>
      </div>
    </div>
  );
}

function BranchNode({ data }) {
  const { name, active, state, onToggle, mode, color } = data;
  const isInput = mode === "merge";

  return (
    <div
      className={`gw-branch gw-branch--${state} ${active ? "active" : "inactive"}`}
      style={{ "--gw-color": color }}
    >
      {isInput && <Handle type="source" position={Position.Right} id="right" />}
      {!isInput && <Handle type="target" position={Position.Left} id="left" />}

      <div className="gw-branch-head">
        <span className="gw-branch-name">Rama {name}</span>
        <button
          className={`gw-toggle nodrag nowheel nopan ${active ? "on" : "off"}`}
          onClick={(e) => {
            e.stopPropagation();
            onToggle(name);
          }}
          title={active ? "Desactivar" : "Activar"}
        >
          <span className="gw-toggle-track">
            <span className="gw-toggle-thumb" />
          </span>
        </button>
      </div>

      <span className="gw-branch-role">
        {isInput ? (active ? "envía token" : "no envía") : active ? "activa" : "inactiva"}
      </span>

      {state === "cancelled" && <span className="gw-branch-badge">✕ cancelada</span>}
      {state === "blocked" && <span className="gw-branch-badge gw-badge-dim">sin señal</span>}
    </div>
  );
}

/* ══════════════════════════════════════════════
   EDGE COMPONENT
   ══════════════════════════════════════════════ */
function GwEdge({
  id,
  sourceX,
  sourceY,
  targetX,
  targetY,
  sourcePosition,
  targetPosition,
  style,
  markerEnd,
  data,
}) {
  const [path, labelX, labelY] = getSmoothStepPath({
    sourceX,
    sourceY,
    sourcePosition,
    targetX,
    targetY,
    targetPosition,
    borderRadius: 14,
  });

  return (
    <>
      <BaseEdge id={id} path={path} style={style} markerEnd={markerEnd} />

      {data?.token && (
        <circle r="5.5" className="gw-token">
          <animateMotion dur="1.1s" repeatCount="indefinite" path={path} />
        </circle>
      )}

      {data?.cancelled && (
        <EdgeLabelRenderer>
          <div
            className="gw-cancel-badge"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
            }}
          >
            ✕
          </div>
        </EdgeLabelRenderer>
      )}

      {data?.waiting && (
        <EdgeLabelRenderer>
          <div
            className="gw-wait-badge"
            style={{
              position: "absolute",
              transform: `translate(-50%, -50%) translate(${labelX}px, ${labelY}px)`,
              pointerEvents: "none",
            }}
          >
            ⋯
          </div>
        </EdgeLabelRenderer>
      )}
    </>
  );
}

const nodeTypes = {
  endpoint: EndpointNode,
  gateway: GatewayNode,
  branch: BranchNode,
};
const edgeTypes = { gw: GwEdge };

/* ══════════════════════════════════════════════
   COMPONENTE PRINCIPAL
   ══════════════════════════════════════════════ */
export default function BpmnGatewayLabPage() {
  const [gatewayType, setGatewayType] = useState("xor");
  const [mode, setMode] = useState("split");
  const [conditions, setConditions] = useState(GATEWAYS.xor.defaults);

  const cfg = GATEWAYS[gatewayType];
  const result = useMemo(
    () => computeResult(gatewayType, mode, conditions),
    [gatewayType, mode, conditions]
  );

  /* ── Cambios ── */
  const handleTypeChange = (t) => {
    setGatewayType(t);
    setConditions(GATEWAYS[t].defaults);
  };

  const toggleBranch = useCallback((name) => {
    setConditions((c) => ({ ...c, [name]: !c[name] }));
  }, []);

  const setPreset = (preset) => {
    if (preset === "all") setConditions({ A: true, B: true, C: true });
    else if (preset === "none") setConditions({ A: false, B: false, C: false });
    else if (preset === "onlyA") setConditions({ A: true, B: false, C: false });
    else if (preset === "onlyB") setConditions({ A: false, B: true, C: false });
    else if (preset === "onlyC") setConditions({ A: false, B: false, C: true });
    else if (preset === "AC") setConditions({ A: true, B: false, C: true });
  };

  const reset = () => setConditions(cfg.defaults);

  /* ── Nodes ── */
  const nodes = useMemo(() => {
    const isSplit = mode === "split";

    const gatewayState =
      result.status === "blocked"
        ? "blocked"
        : result.status === "waiting"
        ? "waiting"
        : "active";

    const branchStates = {};
    BRANCHES.forEach((b) => {
      if (result.tokens.includes(b)) branchStates[b] = "firing";
      else if (result.cancelled.includes(b)) branchStates[b] = "cancelled";
      else if (result.status === "waiting" && conditions[b]) branchStates[b] = "waiting";
      else branchStates[b] = "blocked";
    });

    const branchNodes = BRANCHES.map((name, i) => ({
      id: `branch-${name}`,
      type: "branch",
      position: isSplit
        ? { x: 540, y: 40 + i * 110 }
        : { x: 40, y: 40 + i * 110 },
      data: {
        name,
        active: conditions[name],
        state: branchStates[name],
        onToggle: toggleBranch,
        mode,
        color: cfg.color,
      },
      style: { width: 180, height: 82 },
      draggable: false,
      selectable: false,
    }));

    if (isSplit) {
      return [
        {
          id: "input",
          type: "endpoint",
          position: { x: 40, y: 140 },
          data: { kind: "input", label: "Inicio" },
          draggable: false,
          selectable: false,
        },
        {
          id: "gateway",
          type: "gateway",
          position: { x: 300, y: 130 },
          data: { ...cfg, state: gatewayState },
          draggable: false,
          selectable: false,
        },
        ...branchNodes,
      ];
    }

    return [
      ...branchNodes,
      {
        id: "gateway",
        type: "gateway",
        position: { x: 350, y: 130 },
        data: { ...cfg, state: gatewayState },
        draggable: false,
        selectable: false,
      },
      {
        id: "output",
        type: "endpoint",
        position: { x: 630, y: 140 },
        data: { kind: "output", label: "Fin" },
        draggable: false,
        selectable: false,
      },
    ];
  }, [gatewayType, mode, conditions, result, cfg, toggleBranch]);

  /* ── Edges ── */
  const edges = useMemo(() => {
    const isSplit = mode === "split";
    const list = [];

    const styleFor = (state) => {
      if (state === "firing")
        return {
          stroke: cfg.color,
          strokeWidth: 2.5,
          opacity: 1,
          markerEnd: { type: MarkerType.ArrowClosed, color: cfg.color, width: 16, height: 16 },
          data: { token: true },
        };
      if (state === "cancelled")
        return {
          stroke: "#f87171",
          strokeWidth: 2,
          opacity: 0.7,
          strokeDasharray: "4 4",
          markerEnd: { type: MarkerType.ArrowClosed, color: "#f87171", width: 14, height: 14 },
          data: { cancelled: true },
        };
      if (state === "waiting")
        return {
          stroke: "#fbbf24",
          strokeWidth: 2,
          opacity: 0.7,
          strokeDasharray: "2 4",
          markerEnd: { type: MarkerType.ArrowClosed, color: "#fbbf24", width: 14, height: 14 },
          data: { waiting: true },
        };
      return {
        stroke: "#3a3a3a",
        strokeWidth: 1.5,
        opacity: 0.4,
        markerEnd: { type: MarkerType.ArrowClosed, color: "#3a3a3a", width: 12, height: 12 },
        data: {},
      };
    };

    if (isSplit) {
      /* Input → Gateway */
      list.push({
        id: "e-in",
        source: "input",
        sourceHandle: "right",
        target: "gateway",
        targetHandle: "left",
        type: "gw",
        ...styleFor(result.status === "blocked" ? "blocked" : "firing"),
      });
      /* Gateway → each Branch */
      BRANCHES.forEach((b) => {
        let state = "blocked";
        if (result.tokens.includes(b)) state = "firing";
        else if (result.cancelled.includes(b)) state = "cancelled";
        list.push({
          id: `e-${b}`,
          source: "gateway",
          sourceHandle: "right",
          target: `branch-${b}`,
          targetHandle: "left",
          type: "gw",
          ...styleFor(state),
        });
      });
    } else {
      /* Each Branch → Gateway */
      BRANCHES.forEach((b) => {
        let state = "blocked";
        if (result.tokens.includes(b)) {
          state = result.status === "waiting" ? "waiting" : "firing";
        } else if (result.cancelled.includes(b)) state = "cancelled";
        list.push({
          id: `e-${b}`,
          source: `branch-${b}`,
          sourceHandle: "right",
          target: "gateway",
          targetHandle: "left",
          type: "gw",
          ...styleFor(state),
        });
      });
      /* Gateway → Output */
      list.push({
        id: "e-out",
        source: "gateway",
        sourceHandle: "right",
        target: "output",
        targetHandle: "left",
        type: "gw",
        ...styleFor(result.status === "done" ? "firing" : "waiting"),
      });
    }

    return list;
  }, [gatewayType, mode, conditions, result, cfg]);

  const toggleBtn = (m) => (
    <button
      className={`gw-mode-btn ${mode === m ? "active" : ""}`}
      onClick={() => setMode(m)}
    >
      {m === "split" ? "⑂ Split · bifurcar" : "⑃ Merge · sincronizar"}
    </button>
  );

  const statusLabel =
    result.status === "done"
      ? { text: "✓ Proceso completado", cls: "ok" }
      : result.status === "waiting"
      ? { text: "⏳ Esperando ramas…", cls: "waiting" }
      : { text: "⛔ Bloqueado · no avanza", cls: "blocked" };

  return (
    <div className="push-page gw-lab-page">
      <header className="push-hero">
        <div className="push-hero-emoji">🚦</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · Laboratorio de compuertas</span>
          <h1 className="push-hero-title">Compuertas XOR · AND · OR</h1>
        </div>
      </header>

      {/* SELECTOR DE COMPUERTA */}
      <div className="gw-type-grid">
        {Object.entries(GATEWAYS).map(([key, g]) => (
          <button
            key={key}
            className={`gw-type-card ${gatewayType === key ? "active" : ""}`}
            style={{ "--gw-color": g.color }}
            onClick={() => handleTypeChange(key)}
          >
            <div className="gw-type-icon">
              <span>{g.icon}</span>
            </div>
            <div className="gw-type-info">
              <strong>{g.name}</strong>
              <span>{g.full}</span>
            </div>
            <div className="gw-type-tagline">{g.tagline}</div>
          </button>
        ))}
      </div>

      {/* MODO SPLIT / MERGE */}
      <div className="gw-mode-bar">
        {toggleBtn("split")}
        {toggleBtn("merge")}
      </div>

      {/* LAYOUT: CANVAS + PANEL */}
      <div className="gw-layout">
        <div className="gw-canvas">
          <ReactFlow
            nodes={nodes}
            edges={edges}
            nodeTypes={nodeTypes}
            edgeTypes={edgeTypes}
            connectionMode={ConnectionMode.Loose}
            fitView
            fitViewOptions={{ padding: 0.15, maxZoom: 1 }}
            nodesDraggable={false}
            nodesConnectable={false}
            elementsSelectable={false}
            panOnScroll
            zoomOnScroll={false}
            minZoom={0.5}
            maxZoom={1.4}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} size={1} />
            <Controls showInteractive={false} />
          </ReactFlow>
        </div>

        <aside className="gw-panel">
          {/* Descripción */}
          <div
            className="gw-desc-card"
            style={{ "--gw-color": cfg.color }}
          >
            <div className="gw-desc-header">
              <span className="gw-desc-icon">{cfg.icon}</span>
              <div>
                <strong>{cfg.name} · {cfg.full}</strong>
                <span className="gw-desc-tagline">{cfg.tagline}</span>
              </div>
            </div>
            <p>{mode === "split" ? cfg.split : cfg.merge}</p>
          </div>

          {/* Estado */}
          <div className={`gw-status gw-status--${statusLabel.cls}`}>
            <span>{statusLabel.text}</span>
          </div>

          {/* Nota de la simulación */}
          <div className="gw-note">
            <span className="gw-note-icon">💡</span>
            <p>{result.note}</p>
          </div>

          {/* Contadores */}
          <div className="gw-counters">
            <div className="gw-counter">
              <span className="gw-counter-label">Tokens activos</span>
              <span className="gw-counter-value" style={{ color: cfg.color }}>
                {result.tokens.length}
              </span>
            </div>
            <div className="gw-counter">
              <span className="gw-counter-label">Cancelados</span>
              <span className="gw-counter-value" style={{ color: "#f87171" }}>
                {result.cancelled.length}
              </span>
            </div>
            <div className="gw-counter">
              <span className="gw-counter-label">Bloqueados</span>
              <span className="gw-counter-value" style={{ color: "#8a8a8a" }}>
                {result.blocked.length}
              </span>
            </div>
          </div>

          {/* Presets */}
          <div className="gw-presets">
            <div className="gw-presets-title">Presets</div>
            <div className="gw-presets-row">
              <button className="gw-preset" onClick={() => setPreset("all")}>Todos</button>
              <button className="gw-preset" onClick={() => setPreset("onlyA")}>Solo A</button>
              <button className="gw-preset" onClick={() => setPreset("onlyB")}>Solo B</button>
              <button className="gw-preset" onClick={() => setPreset("onlyC")}>Solo C</button>
              <button className="gw-preset" onClick={() => setPreset("AC")}>A + C</button>
              <button className="gw-preset" onClick={() => setPreset("none")}>Ninguno</button>
            </div>
            <button className="gw-reset" onClick={reset}>
              ↺ Reiniciar condiciones
            </button>
          </div>
        </aside>
      </div>

      {/* TABLA COMPARATIVA */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">📊</span>
          Diferencia semántica entre compuertas
        </h2>
        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Compuerta</th>
                <th>SPLIT (1→N)</th>
                <th>MERGE (N→1)</th>
                <th>Símbolo</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><strong style={{ color: "#fbbf24" }}>XOR</strong> · Exclusiva</td>
                <td>1 rama (primera condición verdadera)</td>
                <td>Se dispara con la 1ª rama que llega; las demás se cancelan</td>
                <td><code>✕</code></td>
              </tr>
              <tr>
                <td><strong style={{ color: "#4a9eff" }}>AND</strong> · Paralela</td>
                <td>Todas las ramas (ignora condiciones)</td>
                <td>Espera a que lleguen TODAS las ramas</td>
                <td><code>+</code></td>
              </tr>
              <tr>
                <td><strong style={{ color: "#a78bfa" }}>OR</strong> · Inclusiva</td>
                <td>1 o más ramas (las que cumplen condición)</td>
                <td>Espera a las ramas activas (las que llegarán)</td>
                <td><code>○</code></td>
              </tr>
            </tbody>
          </table>
        </div>
      </section>

      <div className="gw-hint">
        💡 <strong>Tip didáctico:</strong> el switch de cada rama simula si su
        condición se cumple (split) o si enviará un token (merge). Observa cómo
        cambia el flujo al alternar entre XOR / AND / OR manteniendo las mismas
        condiciones.
      </div>
    </div>
  );
}
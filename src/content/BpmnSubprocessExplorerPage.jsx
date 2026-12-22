import { useState, useMemo, useCallback } from "react";
import ReactFlow, {
  Handle,
  Position,
  MarkerType,
  Background,
  Controls,
  ConnectionMode,
} from "reactflow";
import "reactflow/dist/style.css";
import "./BpmnSubprocessExplorerPage.css";

/* ══════════════════════════════════════════════
   ÁRBOL DE PROCESOS (4 niveles)
   ══════════════════════════════════════════════ */
const PROCESSES = {
  /* ───── NIVEL 0 ───── */
  root: {
    id: "root",
    name: "Atención de pedido",
    emoji: "🍽️",
    role: "Atención al Cliente",
    description: "Proceso completo desde que el cliente llega hasta que se va del restaurante.",
    summary:
      "Un mesero recibe el pedido, cocina lo prepara (subproceso complejo) y se entrega al cliente.",
    duration: 12,
    nodes: [
      { id: "start-r", type: "endpoint", position: { x: 30, y: 200 }, data: { kind: "start", label: "Inicio" } },
      { id: "recibir", type: "task", position: { x: 130, y: 165 }, style: { width: 150, height: 80 }, data: { label: "Recibir pedido", role: "Mesero", duration: 1 } },
      { id: "preparar", type: "subprocess", position: { x: 330, y: 165 }, style: { width: 180, height: 80 }, data: { label: "Preparar pedido", role: "Cocina", duration: 7, subprocessId: "prep" } },
      { id: "entregar", type: "task", position: { x: 560, y: 165 }, style: { width: 150, height: 80 }, data: { label: "Entregar pedido", role: "Mesero", duration: 1 } },
      { id: "end-r", type: "endpoint", position: { x: 760, y: 200 }, data: { kind: "end", label: "Fin" } },
    ],
    edges: [
      { id: "r-e1", source: "start-r", sourceHandle: "right", target: "recibir", targetHandle: "left" },
      { id: "r-e2", source: "recibir", sourceHandle: "right", target: "preparar", targetHandle: "left" },
      { id: "r-e3", source: "preparar", sourceHandle: "right", target: "entregar", targetHandle: "left" },
      { id: "r-e4", source: "entregar", sourceHandle: "right", target: "end-r", targetHandle: "left" },
    ],
  },

  /* ───── NIVEL 1 ───── */
  prep: {
    id: "prep",
    name: "Preparar pedido",
    emoji: "👨‍🍳",
    role: "Cocina",
    description: "Cocina coordina la verificación de ingredientes, la preparación y el emplatado.",
    summary:
      "Incluye verificación de ingredientes (subproceso) y un bucle de recocción si el plato no queda listo a la primera.",
    duration: 7,
    nodes: [
      { id: "start-p", type: "endpoint", position: { x: 30, y: 200 }, data: { kind: "start", label: "Inicio" } },
      { id: "verify", type: "subprocess", position: { x: 130, y: 165 }, style: { width: 190, height: 80 }, data: { label: "Verificar ingredientes", role: "Cocina", duration: 3, subprocessId: "verify" } },
      { id: "cocinar", type: "task", position: { x: 380, y: 165 }, style: { width: 150, height: 80 }, data: { label: "Cocinar", role: "Cocinero", duration: 4 } },
      { id: "gw-ready", type: "gateway", position: { x: 590, y: 175 }, data: { label: "¿Listo?" } },
      { id: "emplatar", type: "task", position: { x: 730, y: 265 }, style: { width: 150, height: 80 }, data: { label: "Emplatar", role: "Cocinero", duration: 1 } },
      { id: "end-p", type: "endpoint", position: { x: 930, y: 300 }, data: { kind: "end", label: "Fin" } },
    ],
    edges: [
      { id: "p-e1", source: "start-p", sourceHandle: "right", target: "verify", targetHandle: "left" },
      { id: "p-e2", source: "verify", sourceHandle: "right", target: "cocinar", targetHandle: "left" },
      { id: "p-e3", source: "cocinar", sourceHandle: "right", target: "gw-ready", targetHandle: "left" },
      { id: "p-e4", source: "gw-ready", sourceHandle: "right", target: "emplatar", targetHandle: "left", label: "Sí" },
      { id: "p-e5", source: "emplatar", sourceHandle: "right", target: "end-p", targetHandle: "left" },
      {
        id: "p-e6",
        source: "gw-ready",
        sourceHandle: "bottom",
        target: "cocinar",
        targetHandle: "bottom",
        label: "No · recocinar",
        style: { stroke: "#fbbf24", strokeWidth: 2, strokeDasharray: "6 4" },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#fbbf24", width: 16, height: 16 },
        labelStyle: { fill: "#fbbf24", fontWeight: 800, fontSize: 11 },
        labelBgStyle: { fill: "#202020", stroke: "#fbbf24" },
      },
    ],
  },

  /* ───── NIVEL 2 ───── */
  verify: {
    id: "verify",
    name: "Verificar ingredientes",
    emoji: "📦",
    role: "Cocina / Almacén",
    description: "Se revisa el stock de cada ingrediente de la receta antes de cocinar.",
    summary:
      "Si falta algún ingrediente se entra a «Surtir almacén» (subproceso). Si todo está, se continúa directamente.",
    duration: 3,
    nodes: [
      { id: "start-v", type: "endpoint", position: { x: 30, y: 200 }, data: { kind: "start", label: "Inicio" } },
      { id: "revisar", type: "task", position: { x: 130, y: 165 }, style: { width: 150, height: 80 }, data: { label: "Revisar stock", role: "Cocinero", duration: 1 } },
      { id: "gw-falta", type: "gateway", position: { x: 330, y: 175 }, data: { label: "¿Falta algo?" } },
      { id: "supply", type: "subprocess", position: { x: 470, y: 265 }, style: { width: 180, height: 80 }, data: { label: "Surtir almacén", role: "Almacén", duration: 4, subprocessId: "supply" } },
      { id: "continuar", type: "task", position: { x: 490, y: 85 }, style: { width: 150, height: 80 }, data: { label: "Continuar", role: "Cocinero", duration: 1 } },
      { id: "end-v", type: "endpoint", position: { x: 700, y: 120 }, data: { kind: "end", label: "Fin" } },
    ],
    edges: [
      { id: "v-e1", source: "start-v", sourceHandle: "right", target: "revisar", targetHandle: "left" },
      { id: "v-e2", source: "revisar", sourceHandle: "right", target: "gw-falta", targetHandle: "left" },
      {
        id: "v-e3",
        source: "gw-falta",
        sourceHandle: "top",
        target: "continuar",
        targetHandle: "bottom",
        label: "No",
        style: { stroke: "#4ade80", strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#4ade80", width: 16, height: 16 },
        labelStyle: { fill: "#4ade80", fontWeight: 800, fontSize: 11 },
        labelBgStyle: { fill: "#202020", stroke: "#4ade80" },
      },
      {
        id: "v-e4",
        source: "gw-falta",
        sourceHandle: "bottom",
        target: "supply",
        targetHandle: "top",
        label: "Sí",
        style: { stroke: "#fbbf24", strokeWidth: 2 },
        markerEnd: { type: MarkerType.ArrowClosed, color: "#fbbf24", width: 16, height: 16 },
        labelStyle: { fill: "#fbbf24", fontWeight: 800, fontSize: 11 },
        labelBgStyle: { fill: "#202020", stroke: "#fbbf24" },
      },
      { id: "v-e5", source: "supply", sourceHandle: "top", target: "continuar", targetHandle: "right", label: "surtido" },
      { id: "v-e6", source: "continuar", sourceHandle: "right", target: "end-v", targetHandle: "left" },
    ],
  },

  /* ───── NIVEL 3 ───── */
  supply: {
    id: "supply",
    name: "Surtir almacén",
    emoji: "🚚",
    role: "Almacén",
    description: "Almacén consulta al proveedor y registra la entrada de mercadería.",
    summary: "Proceso atómico: no contiene subprocesos internos.",
    duration: 4,
    nodes: [
      { id: "start-s", type: "endpoint", position: { x: 30, y: 200 }, data: { kind: "start", label: "Inicio" } },
      { id: "consultar", type: "task", position: { x: 140, y: 165 }, style: { width: 180, height: 80 }, data: { label: "Consultar proveedor", role: "Almacenero", duration: 2 } },
      { id: "registrar", type: "task", position: { x: 370, y: 165 }, style: { width: 180, height: 80 }, data: { label: "Registrar entrada", role: "Almacenero", duration: 2 } },
      { id: "end-s", type: "endpoint", position: { x: 610, y: 200 }, data: { kind: "end", label: "Fin" } },
    ],
    edges: [
      { id: "s-e1", source: "start-s", sourceHandle: "right", target: "consultar", targetHandle: "left" },
      { id: "s-e2", source: "consultar", sourceHandle: "right", target: "registrar", targetHandle: "left" },
      { id: "s-e3", source: "registrar", sourceHandle: "right", target: "end-s", targetHandle: "left" },
    ],
  },
};

/* ══════════════════════════════════════════════
   HELPERS
   ══════════════════════════════════════════════ */
const getMeta = (pid) => {
  const p = PROCESSES[pid];
  const stepCount = p.nodes.filter(
    (n) => n.type === "task" || n.type === "subprocess"
  ).length;
  const decisions = p.nodes.filter((n) => n.type === "gateway").length;
  return { stepCount, decisions };
};

/* ══════════════════════════════════════════════
   HANDLES (4 por nodo, invisibles)
   ══════════════════════════════════════════════ */
function Handles() {
  return (
    <>
      <Handle type="source" position={Position.Top} id="top" className="sub-h" />
      <Handle type="source" position={Position.Right} id="right" className="sub-h" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="sub-h" />
      <Handle type="source" position={Position.Left} id="left" className="sub-h" />
    </>
  );
}

/* ══════════════════════════════════════════════
   NODE COMPONENTS
   ══════════════════════════════════════════════ */
function EndpointNode({ data }) {
  return (
    <div className={`sub-endpoint sub-endpoint--${data.kind}`}>
      <Handles />
      <div className="sub-endpoint-circle">
        {data.kind === "end" && <span className="sub-endpoint-dot" />}
      </div>
      <span className="sub-endpoint-label">{data.label}</span>
    </div>
  );
}

function TaskNode({ data }) {
  return (
    <div className="sub-task">
      <Handles />
      <div className="sub-task-meta">
        <span className="sub-task-role">{data.role}</span>
        <span className="sub-task-time">⏱ {data.duration}m</span>
      </div>
      <strong className="sub-task-label">{data.label}</strong>
    </div>
  );
}

function SubprocessNode({ data }) {
  return (
    <div className="sub-subprocess">
      <Handles />
      <div className="sub-subprocess-meta">
        <span className="sub-subprocess-role">{data.role}</span>
        <span className="sub-subprocess-time">⏱ {data.duration}m</span>
      </div>
      <strong className="sub-subprocess-label">{data.label}</strong>
      <span className="sub-subprocess-count">
        {data.stepCount} pasos · {data.decisions} decisión
        {data.decisions !== 1 ? "es" : ""}
      </span>
      <div className="sub-subprocess-marker">+</div>
      <div className="sub-subprocess-hint">↳ clic para entrar</div>
    </div>
  );
}

function GatewayNode({ data }) {
  return (
    <div className="sub-gateway">
      <Handles />
      <div className="sub-gateway-diamond">
        <span className="sub-gateway-icon">✕</span>
      </div>
      <span className="sub-gateway-label">{data.label}</span>
    </div>
  );
}

const nodeTypes = {
  endpoint: EndpointNode,
  task: TaskNode,
  subprocess: SubprocessNode,
  gateway: GatewayNode,
};

/* ══════════════════════════════════════════════
   COMPONENTE PRINCIPAL
   ══════════════════════════════════════════════ */
export default function BpmnSubprocessExplorerPage() {
  const [path, setPath] = useState(["root"]);
  const currentId = path[path.length - 1];
  const current = PROCESSES[currentId];

  const enter = useCallback(
    (pid) => setPath((p) => [...p, pid]),
    []
  );
  const goLevel = useCallback(
    (idx) => setPath((p) => p.slice(0, idx + 1)),
    []
  );
  const goBack = useCallback(
    () => setPath((p) => (p.length > 1 ? p.slice(0, -1) : p)),
    []
  );
  const goRoot = useCallback(() => setPath(["root"]), []);

  /* Nodes enriquecidos con meta de subproceso */
  const nodes = useMemo(
    () =>
      current.nodes.map((n) => {
        if (n.type === "subprocess" && n.data.subprocessId) {
          const meta = getMeta(n.data.subprocessId);
          return { ...n, data: { ...n.data, ...meta } };
        }
        return n;
      }),
    [current]
  );

  /* Subprocesos hijos del nivel actual */
  const children = useMemo(
    () =>
      current.nodes
        .filter((n) => n.type === "subprocess")
        .map((n) => {
          const sub = PROCESSES[n.data.subprocessId];
          return {
            id: n.data.subprocessId,
            label: n.data.label,
            emoji: sub.emoji,
            role: n.data.role,
            duration: n.data.duration,
          };
        }),
    [current]
  );

  const handleNodeClick = useCallback(
    (_e, node) => {
      if (node.data?.subprocessId) enter(node.data.subprocessId);
    },
    [enter]
  );

  const depth = path.length;
  const maxDepth = 4;

  return (
    <div className="push-page sub-page">
      <header className="push-hero">
        <div className="push-hero-emoji">🔍</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · Explorador de subprocesos</span>
          <h1 className="push-hero-title">Entrar en actividades complejas</h1>
        </div>
      </header>

      {/* BREADCRUMB */}
      <div className="sub-nav">
        <div className="sub-breadcrumb">
          {path.map((pid, idx) => {
            const p = PROCESSES[pid];
            const isLast = idx === path.length - 1;
            return (
              <span key={`${pid}-${idx}`} className="sub-breadcrumb-item-wrap">
                {idx > 0 && <span className="sub-breadcrumb-sep">›</span>}
                <button
                  className={`sub-breadcrumb-item ${isLast ? "current" : ""}`}
                  onClick={() => goLevel(idx)}
                  disabled={isLast}
                >
                  <span className="sub-breadcrumb-emoji">{p.emoji}</span>
                  <span>{p.name}</span>
                </button>
              </span>
            );
          })}
        </div>

        <div className="sub-nav-actions">
          {depth > 1 && (
            <button className="sim-btn-ghost" onClick={goBack}>
              ← Volver
            </button>
          )}
          {depth > 1 && (
            <button className="sim-btn-ghost" onClick={goRoot}>
              ⌂ Raíz
            </button>
          )}
        </div>
      </div>

      {/* DEPTH BAR */}
      <div className="sub-depth-bar">
        <div className="sub-depth-track">
          {Array.from({ length: maxDepth }).map((_, i) => (
            <div
              key={i}
              className={`sub-depth-dot ${i < depth ? "on" : ""}`}
              title={`Nivel ${i + 1}`}
            />
          ))}
        </div>
        <span className="sub-depth-label">
          Profundidad {depth} de {maxDepth}
        </span>
      </div>

      {/* LAYOUT */}
      <div className="sub-layout">
        {/* CANVAS */}
        <div className="sub-canvas">
          <div key={currentId} className="sub-canvas-inner">
            <ReactFlow
              nodes={nodes}
              edges={current.edges}
              nodeTypes={nodeTypes}
              onNodeClick={handleNodeClick}
              connectionMode={ConnectionMode.Loose}
              defaultEdgeOptions={{
                type: "smoothstep",
                style: { stroke: "#4a9eff", strokeWidth: 2 },
                markerEnd: {
                  type: MarkerType.ArrowClosed,
                  color: "#4a9eff",
                  width: 16,
                  height: 16,
                },
                labelStyle: { fill: "#fff", fontWeight: 800, fontSize: 11 },
                labelBgStyle: { fill: "#202020", stroke: "#2f2f2f" },
                labelBgPadding: [6, 4],
                labelBgBorderRadius: 4,
              }}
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
        </div>

        {/* PANEL */}
        <aside className="sub-panel">
          {/* Cabecera del proceso */}
          <div className="sub-process-card">
            <div className="sub-process-emoji">{current.emoji}</div>
            <div className="sub-process-info">
              <span className="sub-process-role">{current.role}</span>
              <strong className="sub-process-name">{current.name}</strong>
            </div>
          </div>

          <p className="sub-process-desc">{current.description}</p>
          <div className="sub-process-summary">{current.summary}</div>

          {/* Stats */}
          <div className="sub-stats">
            <div className="sub-stat">
              <span className="sub-stat-label">Duración</span>
              <span className="sub-stat-value">{current.duration} min</span>
            </div>
            <div className="sub-stat">
              <span className="sub-stat-label">Pasos</span>
              <span className="sub-stat-value">{getMeta(currentId).stepCount}</span>
            </div>
            <div className="sub-stat">
              <span className="sub-stat-label">Decisiones</span>
              <span className="sub-stat-value">{getMeta(currentId).decisions}</span>
            </div>
          </div>

          {/* Hijos */}
          <div className="sub-children">
            <div className="sub-children-title">
              {children.length > 0
                ? "Subprocesos en este nivel"
                : "Sin más subprocesos"}
            </div>
            {children.length === 0 && (
              <div className="sub-children-empty">
                Este nivel es atómico — todas las actividades son simples.
              </div>
            )}
            {children.map((c) => (
              <button
                key={c.id}
                className="sub-child"
                onClick={() => enter(c.id)}
              >
                <span className="sub-child-emoji">{c.emoji}</span>
                <div className="sub-child-info">
                  <strong className="sub-child-label">{c.label}</strong>
                  <span className="sub-child-meta">
                    {c.role} · {c.duration} min
                  </span>
                </div>
                <span className="sub-child-arrow">↳</span>
              </button>
            ))}
          </div>

          {/* Info */}
          <div className="sub-info-box">
            <strong>¿Qué es un subproceso?</strong>
            <p>
              Un <strong>subproceso</strong> es una actividad compuesta que
              contiene su propio flujo interno. En BPMN se marca con un{" "}
              <code>+</code> en la parte inferior del recuadro. Puedes hacer
              clic para <strong>entrar</strong> y ver su contenido.
            </p>
          </div>
        </aside>
      </div>

      <div className="sub-hint">
        💡 <strong>Cómo usar:</strong> haz clic en cualquier tarjeta con{" "}
        <code>+</code> para entrar al subproceso · usa el{" "}
        <strong>breadcrumb</strong> para volver · el panel derecho muestra
        estadísticas del nivel actual.
      </div>
    </div>
  );
}
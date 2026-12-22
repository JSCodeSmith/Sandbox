import { useState, useCallback, useRef, useMemo, useEffect } from "react";
import ReactFlow, {
  Handle,
  Position,
  MarkerType,
  Background,
  Controls,
  MiniMap,
  ConnectionMode,
  NodeResizer,
  addEdge,
  useNodesState,
  useEdgesState,
  useReactFlow,
  ReactFlowProvider,
} from "reactflow";
import "reactflow/dist/style.css";
import "./BpmnModelerPage.css";

/* ══════════════════════════════════════════════
   HELPERS · creación de nodos
   ══════════════════════════════════════════════ */
let _idc = 1;
const uid = (p) => `${p}-${Date.now().toString(36)}-${_idc++}`;

const EDGE_STYLE = {
  type: "smoothstep",
  style: { stroke: "#4a9eff", strokeWidth: 2 },
  markerEnd: { type: MarkerType.ArrowClosed, color: "#4a9eff", width: 18, height: 18 },
  labelStyle: { fill: "#fff", fontWeight: 700, fontSize: 11 },
  labelBgStyle: { fill: "#202020", stroke: "#2f2f2f" },
  labelBgPadding: [6, 4],
  labelBgBorderRadius: 4,
};

function createNode(type, position) {
  const id = uid(type);
  const base = { id, position, style: { zIndex: 1 } };

  switch (type) {
    case "start":
      return { ...base, type: "event", data: { kind: "start", label: "Inicio" } };
    case "intermediate":
      return { ...base, type: "event", data: { kind: "intermediate", label: "Evento" } };
    case "end":
      return { ...base, type: "event", data: { kind: "end", label: "Fin" } };
    case "task":
      return {
        ...base,
        type: "task",
        data: { label: "Tarea", role: "", duration: "", desc: "" },
      };
    case "gateway-xor":
      return { ...base, type: "gateway", data: { label: "Decisión", type: "xor" } };
    case "gateway-and":
      return { ...base, type: "gateway", data: { label: "Paralelo", type: "and" } };
    case "gateway-or":
      return { ...base, type: "gateway", data: { label: "Inclusivo", type: "or" } };
    case "lane":
      return {
        id,
        type: "lane",
        position,
        data: { label: "Carril" },
        style: { width: 1000, height: 140, zIndex: -1 },
        draggable: true,
      };
    default:
      return null;
  }
}

/* ══════════════════════════════════════════════
   ESTADO INICIAL (ejemplo restaurante)
   ══════════════════════════════════════════════ */
const initialNodes = [
  { id: "lane-1", type: "lane", position: { x: 0, y: 0 }, data: { label: "Cliente" }, style: { width: 1000, height: 130, zIndex: -1 }, draggable: true },
  { id: "lane-2", type: "lane", position: { x: 0, y: 130 }, data: { label: "Mesero" }, style: { width: 1000, height: 130, zIndex: -1 }, draggable: true },
  { id: "lane-3", type: "lane", position: { x: 0, y: 260 }, data: { label: "Cocina" }, style: { width: 1000, height: 130, zIndex: -1 }, draggable: true },
  { id: "start", type: "event", position: { x: 60, y: 185 }, data: { kind: "start", label: "Inicio" }, style: { zIndex: 1 } },
  { id: "task-receive", type: "task", position: { x: 190, y: 165 }, data: { label: "Recibir pedido", role: "Mesero", duration: "1 min", desc: "El mesero registra el pedido del cliente" }, style: { zIndex: 1 } },
  { id: "task-verify", type: "task", position: { x: 450, y: 295 }, data: { label: "Verificar ingredientes", role: "Cocina", duration: "2 min", desc: "" }, style: { zIndex: 1 } },
  { id: "gateway", type: "gateway", position: { x: 720, y: 290 }, data: { label: "¿Hay ingredientes?", type: "xor" }, style: { zIndex: 1 } },
];

const initialEdges = [
  { id: "e1", source: "start", target: "task-receive", ...EDGE_STYLE },
  { id: "e2", source: "task-receive", target: "task-verify", ...EDGE_STYLE },
  { id: "e3", source: "task-verify", target: "gateway", ...EDGE_STYLE },
];

/* ══════════════════════════════════════════════
   ETIQUETA EDITABLE (doble-clic)
   ══════════════════════════════════════════════ */
function EditableLabel({ value, onChange, className, placeholder }) {
  const [editing, setEditing] = useState(false);
  const [draft, setDraft] = useState(value || "");

  useEffect(() => {
    if (!editing) setDraft(value || "");
  }, [value, editing]);

  if (!editing) {
    return (
      <span
        className={className}
        onDoubleClick={(e) => {
          e.stopPropagation();
          setDraft(value || "");
          setEditing(true);
        }}
        title="Doble clic para editar"
      >
        {value || placeholder || "(sin etiqueta)"}
      </span>
    );
  }

  const commit = () => {
    onChange(draft.trim() || placeholder || "");
    setEditing(false);
  };

  return (
    <input
      className={`nodrag nowheel nopan ${className} bpmn-inline-input`}
      autoFocus
      value={draft}
      onChange={(e) => setDraft(e.target.value)}
      onBlur={commit}
      onKeyDown={(e) => {
        e.stopPropagation();
        if (e.key === "Enter") commit();
        if (e.key === "Escape") setEditing(false);
      }}
      onMouseDown={(e) => e.stopPropagation()}
      onDoubleClick={(e) => e.stopPropagation()}
      size={Math.max(4, draft.length + 1)}
    />
  );
}

/* ══════════════════════════════════════════════
   NODE TYPES
   ══════════════════════════════════════════════ */
function EventNode({ id, data, selected }) {
  const { setNodes } = useReactFlow();
  const kind = data.kind || "start";
  const updateLabel = (label) =>
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, label } } : n)));

  return (
    <div className={`bpmn-event bpmn-event--${kind} ${selected ? "selected" : ""}`}>
      <Handle type="source" position={Position.Top} id="top" className="bpmn-handle" />
      <Handle type="source" position={Position.Right} id="right" className="bpmn-handle" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="bpmn-handle" />
      <Handle type="source" position={Position.Left} id="left" className="bpmn-handle" />
      <div className="bpmn-event-circle">
        {kind === "intermediate" && <span className="bpmn-event-inner-double" />}
        {kind === "end" && <span className="bpmn-event-inner-thick" />}
      </div>
      <EditableLabel
        value={data.label}
        onChange={updateLabel}
        className="bpmn-event-label"
        placeholder="Evento"
      />
    </div>
  );
}

function TaskNode({ id, data, selected }) {
  const { setNodes } = useReactFlow();
  const patch = (p) =>
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, ...p } } : n)));

  return (
    <div className={`bpmn-task ${selected ? "selected" : ""}`}>
      <Handle type="source" position={Position.Top} id="top" className="bpmn-handle" />
      <Handle type="source" position={Position.Right} id="right" className="bpmn-handle" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="bpmn-handle" />
      <Handle type="source" position={Position.Left} id="left" className="bpmn-handle" />
      {(data.role || data.duration) && (
        <div className="bpmn-task-meta">
          {data.role && <span className="bpmn-task-role">{data.role}</span>}
          {data.duration && <span className="bpmn-task-time">⏱ {data.duration}</span>}
        </div>
      )}
      <EditableLabel
        value={data.label}
        onChange={(label) => patch({ label })}
        className="bpmn-task-label"
        placeholder="Tarea"
      />
      {data.desc && <div className="bpmn-task-desc">{data.desc}</div>}
    </div>
  );
}

function GatewayNode({ id, data, selected }) {
  const { setNodes } = useReactFlow();
  const updateLabel = (label) =>
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, label } } : n)));
  const icon = data.type === "and" ? "+" : data.type === "or" ? "○" : "✕";

  return (
    <div className={`bpmn-gateway ${selected ? "selected" : ""}`}>
      <Handle type="source" position={Position.Top} id="top" className="bpmn-handle" />
      <Handle type="source" position={Position.Right} id="right" className="bpmn-handle" />
      <Handle type="source" position={Position.Bottom} id="bottom" className="bpmn-handle" />
      <Handle type="source" position={Position.Left} id="left" className="bpmn-handle" />
      <div className="bpmn-gateway-diamond">
        <span className="bpmn-gateway-icon">{icon}</span>
      </div>
      <EditableLabel
        value={data.label}
        onChange={updateLabel}
        className="bpmn-gateway-label"
        placeholder="Decisión"
      />
    </div>
  );
}

function LaneNode({ id, data, selected }) {
  const { setNodes } = useReactFlow();
  const updateLabel = (label) =>
    setNodes((nds) => nds.map((n) => (n.id === id ? { ...n, data: { ...n.data, label } } : n)));

  return (
    <div className={`bpmn-lane ${selected ? "selected" : ""}`}>
      <NodeResizer
        isVisible={selected}
        minWidth={300}
        minHeight={80}
        lineClassName="bpmn-lane-resizer-line"
        handleClassName="bpmn-lane-resizer-handle"
      />
      <div className="bpmn-lane-strip">
        <EditableLabel
          value={data.label}
          onChange={updateLabel}
          className="bpmn-lane-label"
          placeholder="Carril"
        />
      </div>
    </div>
  );
}

const nodeTypes = {
  event: EventNode,
  task: TaskNode,
  gateway: GatewayNode,
  lane: LaneNode,
};

/* ══════════════════════════════════════════════
   PALETA
   ══════════════════════════════════════════════ */
const palette = [
  { type: "start", shape: "circle", color: "green", label: "Inicio" },
  { type: "intermediate", shape: "circle-double", color: "blue", label: "Evento intermedio" },
  { type: "end", shape: "circle-thick", color: "red", label: "Fin" },
  { type: "task", shape: "rect", color: "blue", label: "Tarea" },
  { type: "gateway-xor", shape: "diamond", color: "amber", label: "Compuerta XOR" },
  { type: "gateway-and", shape: "diamond", color: "amber", label: "Compuerta AND" },
  { type: "gateway-or", shape: "diamond", color: "amber", label: "Compuerta OR" },
  { type: "lane", shape: "lane", color: "gray", label: "Carril" },
];

/* ══════════════════════════════════════════════
   COMPONENTE INTERNO (usa useReactFlow)
   ══════════════════════════════════════════════ */
const STORAGE_KEY = "bpmn-modeler-v1";

function loadState() {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed?.nodes && parsed?.edges) return parsed;
    }
  } catch (_) { /* ignore */ }
  return { nodes: initialNodes, edges: initialEdges };
}

function BpmnModelerInner() {
  const wrapperRef = useRef(null);
  const rf = useReactFlow();

  const saved = useMemo(loadState, []);
  const [nodes, setNodes, onNodesChange] = useNodesState(saved.nodes);
  const [edges, setEdges, onEdgesChange] = useEdgesState(saved.edges);

  const [selectedId, setSelectedId] = useState(null);
  const [selectedEdgeId, setSelectedEdgeId] = useState(null);

  const selectedNode = useMemo(
    () => nodes.find((n) => n.id === selectedId) || null,
    [nodes, selectedId]
  );
  const selectedEdge = useMemo(
    () => edges.find((e) => e.id === selectedEdgeId) || null,
    [edges, selectedEdgeId]
  );

  /* ── Autosave ── */
  useEffect(() => {
    const t = setTimeout(() => {
      try {
        localStorage.setItem(STORAGE_KEY, JSON.stringify({ nodes, edges }));
      } catch (_) { /* ignore */ }
    }, 400);
    return () => clearTimeout(t);
  }, [nodes, edges]);

  /* ── Conexiones ── */
  const onConnect = useCallback(
    (params) =>
      setEdges((eds) =>
        addEdge(
          {
            ...params,
            ...EDGE_STYLE,
          },
          eds
        )
      ),
    [setEdges]
  );

  /* ── Drop ── */
  const onDragOver = useCallback((e) => {
    e.preventDefault();
    e.dataTransfer.dropEffect = "move";
  }, []);

  const projectScreen = useCallback(
    (clientX, clientY) => {
      if (rf?.project) return rf.project({ x: clientX, y: clientY });
      if (rf?.screenToFlowPosition)
        return rf.screenToFlowPosition({ x: clientX, y: clientY });
      const b = wrapperRef.current.getBoundingClientRect();
      return { x: clientX - b.left, y: clientY - b.top };
    },
    [rf]
  );

  const onDrop = useCallback(
    (e) => {
      e.preventDefault();
      const type = e.dataTransfer.getData("application/bpmn-node");
      if (!type) return;

      const pos = projectScreen(e.clientX, e.clientY);
      const offset = type === "lane" ? { x: 0, y: 0 } : { x: -80, y: -20 };
      const node = createNode(type, { x: pos.x + offset.x, y: pos.y + offset.y });
      if (node) setNodes((nds) => [...nds, node]);
    },
    [projectScreen, setNodes]
  );

  /* ── Selección ── */
  const onNodeClick = useCallback((_, n) => {
    setSelectedId(n.id);
    setSelectedEdgeId(null);
  }, []);
  const onEdgeClick = useCallback((_, ed) => {
    setSelectedEdgeId(ed.id);
    setSelectedId(null);
  }, []);
  const onPaneClick = useCallback(() => {
    setSelectedId(null);
    setSelectedEdgeId(null);
  }, []);

  /* ── Panel updates ── */
  const patchSelectedNode = (patch) =>
    setNodes((nds) =>
      nds.map((n) =>
        n.id === selectedId ? { ...n, data: { ...n.data, ...patch } } : n
      )
    );

  const patchSelectedEdge = (patch) =>
    setEdges((eds) =>
      eds.map((e) => (e.id === selectedEdgeId ? { ...e, ...patch } : e))
    );

  const deleteSelected = useCallback(() => {
    if (selectedId) {
      setNodes((nds) => nds.filter((n) => n.id !== selectedId));
      setEdges((eds) =>
        eds.filter((e) => e.source !== selectedId && e.target !== selectedId)
      );
      setSelectedId(null);
    } else if (selectedEdgeId) {
      setEdges((eds) => eds.filter((e) => e.id !== selectedEdgeId));
      setSelectedEdgeId(null);
    }
  }, [selectedId, selectedEdgeId, setNodes, setEdges]);

  /* ── Delete key ── */
  useEffect(() => {
    const h = (e) => {
      const tag = document.activeElement?.tagName;
      if (tag === "INPUT" || tag === "TEXTAREA") return;
      if (e.key === "Delete" || e.key === "Backspace") {
        if (selectedId || selectedEdgeId) {
          e.preventDefault();
          deleteSelected();
        }
      }
    };
    window.addEventListener("keydown", h);
    return () => window.removeEventListener("keydown", h);
  }, [selectedId, selectedEdgeId, deleteSelected]);

  /* ── Toolbar ── */
  const exportJson = () => {
    const blob = new Blob([JSON.stringify({ nodes, edges }, null, 2)], {
      type: "application/json",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `bpmn-diagram-${Date.now()}.json`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const importInput = useRef(null);
  const importJson = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const data = JSON.parse(reader.result);
        if (data.nodes && data.edges) {
          setNodes(data.nodes);
          setEdges(data.edges);
          setSelectedId(null);
          setSelectedEdgeId(null);
        }
      } catch (_) { /* ignore */ }
    };
    reader.readAsText(file);
    e.target.value = "";
  };

  const clearAll = () => {
    if (!confirm("¿Borrar todo el diagrama?")) return;
    setNodes([]);
    setEdges([]);
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

  const resetDemo = () => {
    if (!confirm("¿Restaurar el ejemplo inicial?")) return;
    setNodes(initialNodes);
    setEdges(initialEdges);
    setSelectedId(null);
    setSelectedEdgeId(null);
  };

  const fit = () => rf.fitView?.({ padding: 0.15 });

  /* ══════════════════════════════════════════════ */
  return (
    <div className="push-page bpmn-modeler-page">
      <header className="push-hero">
        <div className="push-hero-emoji">🎨</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · Modelador interactivo</span>
          <h1 className="push-hero-title">Modelador BPMN</h1>
        </div>
      </header>

      {/* TOOLBAR */}
      <div className="bpmn-toolbar">
        <button className="sim-btn-ghost" onClick={fit}>🔍 Ajustar</button>
        <button className="sim-btn-ghost" onClick={exportJson}>💾 Exportar JSON</button>
        <button className="sim-btn-ghost" onClick={() => importInput.current?.click()}>
          📂 Importar
        </button>
        <input
          ref={importInput}
          type="file"
          accept="application/json"
          style={{ display: "none" }}
          onChange={importJson}
        />
        <button className="sim-btn-ghost" onClick={resetDemo}>↺ Restaurar ejemplo</button>
        <button className="sim-btn-ghost bpmn-danger" onClick={clearAll}>
          🗑 Limpiar todo
        </button>
      </div>

      {/* LAYOUT */}
      <div className="bpmn-modeler-layout">
        {/* PALETA */}
        <aside className="bpmn-palette">
          <div className="bpmn-palette-title">Elementos</div>
          <div className="bpmn-palette-hint">Arrastra al lienzo</div>
          {palette.map((item) => (
            <div
              key={item.type}
              className="bpmn-palette-item"
              draggable
              onDragStart={(e) => {
                e.dataTransfer.setData("application/bpmn-node", item.type);
                e.dataTransfer.effectAllowed = "move";
              }}
            >
              <span
                className={`bpmn-palette-shape bpmn-palette-shape--${item.shape} bpmn-palette-shape--${item.color}`}
              />
              <span className="bpmn-palette-text">{item.label}</span>
            </div>
          ))}
        </aside>

        {/* CANVAS */}
        <div className="bpmn-canvas" ref={wrapperRef}>
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onConnect={onConnect}
            onNodeClick={onNodeClick}
            onEdgeClick={onEdgeClick}
            onPaneClick={onPaneClick}
            onDragOver={onDragOver}
            onDrop={onDrop}
            nodeTypes={nodeTypes}
            connectionMode={ConnectionMode.Loose}
            connectionLineStyle={{ stroke: "#4a9eff", strokeWidth: 2 }}
            defaultEdgeOptions={EDGE_STYLE}
            fitView
            fitViewOptions={{ padding: 0.15 }}
            minZoom={0.3}
            maxZoom={2}
            deleteKeyCode={null}
            proOptions={{ hideAttribution: true }}
          >
            <Background color="#2f2f2f" gap={20} size={1} />
            <Controls showInteractive={false} />
            <MiniMap
              nodeColor={(n) => {
                if (n.type === "task") return "#4a9eff";
                if (n.type === "gateway") return "#fbbf24";
                if (n.type === "event") return "#4ade80";
                if (n.type === "lane") return "#2f2f2f";
                return "#555";
              }}
              maskColor="rgba(0,0,0,0.5)"
              style={{
                background: "#161616",
                border: "1px solid #2f2f2f",
                borderRadius: 8,
              }}
              pannable
              zoomable
            />
          </ReactFlow>

          {nodes.length === 0 && (
            <div className="bpmn-empty-canvas">
              <p>🎯 Arrastra elementos desde la paleta para empezar</p>
              <span>o haz clic en «Restaurar ejemplo»</span>
            </div>
          )}
        </div>

        {/* PANEL DE PROPIEDADES */}
        <aside className="bpmn-properties">
          {!selectedNode && !selectedEdge && (
            <div className="bpmn-properties-empty">
              <span className="bpmn-properties-empty-icon">👆</span>
              <p>Selecciona un elemento</p>
              <span>o haz doble clic en su etiqueta para editar</span>
            </div>
          )}

          {selectedNode && (
            <>
              <div className="bpmn-properties-header">
                <span className="bpmn-properties-kind">
                  {selectedNode.type === "event" && "Evento"}
                  {selectedNode.type === "task" && "Tarea"}
                  {selectedNode.type === "gateway" && "Compuerta"}
                  {selectedNode.type === "lane" && "Carril"}
                </span>
                <button
                  className="bpmn-panel-close"
                  onClick={() => setSelectedId(null)}
                  aria-label="Cerrar"
                >×</button>
              </div>

              <label className="bpmn-field">
                <span>Etiqueta</span>
                <input
                  value={selectedNode.data.label || ""}
                  onChange={(e) => patchSelectedNode({ label: e.target.value })}
                  placeholder="Nombre del elemento"
                />
              </label>

              {selectedNode.type === "task" && (
                <>
                  <label className="bpmn-field">
                    <span>Rol / Responsable</span>
                    <input
                      value={selectedNode.data.role || ""}
                      onChange={(e) => patchSelectedNode({ role: e.target.value })}
                      placeholder="Ej. Mesero, Cocina"
                    />
                  </label>
                  <label className="bpmn-field">
                    <span>Duración</span>
                    <input
                      value={selectedNode.data.duration || ""}
                      onChange={(e) => patchSelectedNode({ duration: e.target.value })}
                      placeholder="Ej. 2 min"
                    />
                  </label>
                  <label className="bpmn-field">
                    <span>Descripción</span>
                    <textarea
                      value={selectedNode.data.desc || ""}
                      onChange={(e) => patchSelectedNode({ desc: e.target.value })}
                      rows={3}
                      placeholder="Detalle de la actividad"
                    />
                  </label>
                </>
              )}

              {selectedNode.type === "gateway" && (
                <label className="bpmn-field">
                  <span>Tipo de compuerta</span>
                  <select
                    value={selectedNode.data.type || "xor"}
                    onChange={(e) => patchSelectedNode({ type: e.target.value })}
                  >
                    <option value="xor">XOR · Exclusiva (✕)</option>
                    <option value="and">AND · Paralela (+)</option>
                    <option value="or">OR · Inclusiva (○)</option>
                  </select>
                </label>
              )}

              {selectedNode.type === "event" && (
                <label className="bpmn-field">
                  <span>Tipo de evento</span>
                  <select
                    value={selectedNode.data.kind || "start"}
                    onChange={(e) => patchSelectedNode({ kind: e.target.value })}
                  >
                    <option value="start">Inicio</option>
                    <option value="intermediate">Intermedio</option>
                    <option value="end">Fin</option>
                  </select>
                </label>
              )}

              {selectedNode.type === "lane" && (
                <div className="bpmn-field-row">
                  <label className="bpmn-field">
                    <span>Ancho</span>
                    <input
                      type="number"
                      value={selectedNode.style?.width || 1000}
                      onChange={(e) =>
                        setNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, style: { ...n.style, width: Number(e.target.value) } }
                              : n
                          )
                        )
                      }
                    />
                  </label>
                  <label className="bpmn-field">
                    <span>Alto</span>
                    <input
                      type="number"
                      value={selectedNode.style?.height || 140}
                      onChange={(e) =>
                        setNodes((nds) =>
                          nds.map((n) =>
                            n.id === selectedNode.id
                              ? { ...n, style: { ...n.style, height: Number(e.target.value) } }
                              : n
                          )
                        )
                      }
                    />
                  </label>
                </div>
              )}

              <button className="bpmn-panel-delete" onClick={deleteSelected}>
                🗑 Eliminar elemento
              </button>
            </>
          )}

          {selectedEdge && (
            <>
              <div className="bpmn-properties-header">
                <span className="bpmn-properties-kind">Flujo de secuencia</span>
                <button
                  className="bpmn-panel-close"
                  onClick={() => setSelectedEdgeId(null)}
                  aria-label="Cerrar"
                >×</button>
              </div>

              <label className="bpmn-field">
                <span>Etiqueta</span>
                <input
                  value={selectedEdge.label || ""}
                  onChange={(e) => patchSelectedEdge({ label: e.target.value })}
                  placeholder="Ej. Sí / No"
                />
              </label>

              <div className="bpmn-edge-info">
                <div>
                  <strong>Origen:</strong>{" "}
                  {nodes.find((n) => n.id === selectedEdge.source)?.data.label || selectedEdge.source}
                </div>
                <div>
                  <strong>Destino:</strong>{" "}
                  {nodes.find((n) => n.id === selectedEdge.target)?.data.label || selectedEdge.target}
                </div>
              </div>

              <button className="bpmn-panel-delete" onClick={deleteSelected}>
                🗑 Eliminar flujo
              </button>
            </>
          )}
        </aside>
      </div>

      <div className="bpmn-modeler-hint">
        💡 <strong>Tips:</strong> arrastra desde la paleta · conecta jalando de un handle ·
        doble clic en etiquetas para editar · <kbd>Delete</kbd> para borrar · autosave activo
      </div>
    </div>
  );
}

/* ══════════════════════════════════════════════
   EXPORT
   ══════════════════════════════════════════════ */
export default function BpmnModelerPage() {
  return (
    <ReactFlowProvider>
      <BpmnModelerInner />
    </ReactFlowProvider>
  );
}
import React from "react";

const CATEGORIES = [
  {
    title: "Eventos",
    items: [
      { label: "Inicio", type: "bpmn:StartEvent", icon: "○" },
      { label: "Intermedio", type: "bpmn:IntermediateThrowEvent", icon: "◎" },
      { label: "Fin", type: "bpmn:EndEvent", icon: "◉" },
    ],
  },
  {
    title: "Actividades",
    items: [
      { label: "Tarea", type: "bpmn:Task", icon: "▭" },
      { label: "Tarea Usuario", type: "bpmn:UserTask", icon: "👤" },
      { label: "Tarea Servicio", type: "bpmn:ServiceTask", icon: "⚙" },
      {
        label: "Subproceso",
        type: "bpmn:SubProcess",
        icon: "⊞",
        isExpanded: true,
      },
    ],
  },
  {
    title: "Compuertas",
    items: [
      { label: "Exclusiva (XOR)", type: "bpmn:ExclusiveGateway", icon: "◇×" },
      { label: "Paralela (AND)", type: "bpmn:ParallelGateway", icon: "◇+" },
      { label: "Inclusiva (OR)", type: "bpmn:InclusiveGateway", icon: "◇○" },
      { label: "Por Eventos", type: "bpmn:EventBasedGateway", icon: "◇◎" },
    ],
  },
  {
    title: "Participantes",
    items: [
      { label: "Pool", type: "bpmn:Participant", icon: "▤", isExpanded: true },
      { label: "Lane (Carril)", type: "bpmn:Lane", icon: "═" },
    ],
  },
  {
    title: "Artefactos",
    items: [
      { label: "Objeto de datos", type: "bpmn:DataObjectReference", icon: "📄" },
      { label: "Almacén de datos", type: "bpmn:DataStoreReference", icon: "🛢" },
      { label: "Anotación", type: "bpmn:TextAnnotation", icon: "📝" },
      { label: "Grupo", type: "bpmn:Group", icon: "⬚" },
    ],
  },
];

export default function BpmnPalette({ modeler }) {
  const startCreate = (event, item) => {
    if (!modeler) return;
    const create = modeler.get("create");
    const elementFactory = modeler.get("elementFactory");

    if (item.type === "bpmn:Participant") {
      const shape = elementFactory.createParticipantShape({ type: item.type });
      create.start(event, shape);
      return;
    }

    const shape = elementFactory.createShape({
      type: item.type,
      isExpanded: item.isExpanded,
    });
    create.start(event, shape);
  };

  return (
    <aside className="bpm-sidebar">
      <div className="bpm-panel-title">Biblioteca BPMN 2.0</div>
      {CATEGORIES.map((cat) => (
        <div key={cat.title} className="bpm-cat">
          <h4>{cat.title}</h4>
          <div className="bpm-cat-list">
            {cat.items.map((item) => (
              <button
                key={item.type}
                type="button"
                className="bpm-palette-item"
                onMouseDown={(e) => startCreate(e, item)}
                title={`Arrastra para añadir ${item.label}`}
              >
                <span className="bpm-palette-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>
      ))}
      <p className="bpm-palette-tip">
        Las conexiones (flujo de secuencia, mensaje y asociación) se crean desde
        el menú contextual que aparece al seleccionar un nodo en el lienzo.
      </p>
    </aside>
  );
}
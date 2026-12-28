import React from "react";

export default function PropertiesPanel({ modeler, element }) {
  if (!modeler || !element) {
    return (
      <aside className="bpm-sidebar">
        <div className="bpm-panel-title">Propiedades</div>
        <p className="bpm-empty">
          Selecciona un elemento o conexión en el lienzo para editar sus
          propiedades BPMN 2.0.
        </p>
      </aside>
    );
  }

  const modeling = modeler.get("modeling");
  const moddle = modeler.get("moddle");
  const bo = element.businessObject;

  const updateProp = (key, value) => {
    modeling.updateProperties(element, { [key]: value });
  };

  const updateDocumentation = (text) => {
    const doc = moddle.create("bpmn:Documentation", { text });
    modeling.updateProperties(element, { documentation: [doc] });
  };

  const updateCondition = (body) => {
    const cond = body
      ? moddle.create("bpmn:FormalExpression", { body })
      : undefined;
    modeling.updateProperties(element, { conditionExpression: cond });
  };

  const currentDoc = bo.documentation?.[0]?.text || "";
  const currentCond = bo.conditionExpression?.body || "";

  return (
    <aside className="bpm-sidebar">
      <div className="bpm-panel-title">Propiedades</div>
      <div className="bpm-prop-meta">
        <span>Tipo:</span>
        <code>{element.type}</code>
      </div>

      <label className="bpm-field">
        <span>ID</span>
        <input
          type="text"
          value={bo.id || ""}
          onChange={(e) => updateProp("id", e.target.value)}
        />
      </label>

      <label className="bpm-field">
        <span>Nombre</span>
        <input
          type="text"
          value={bo.name || ""}
          placeholder="Ej: Aprobar solicitud"
          onChange={(e) => updateProp("name", e.target.value)}
        />
      </label>

      {element.type === "bpmn:UserTask" && (
        <label className="bpm-field">
          <span>Responsable (Assignee)</span>
          <input
            type="text"
            value={bo.get("camunda:assignee") || bo.$attrs?.assignee || ""}
            placeholder="Ej: Jefe de Ventas"
            onChange={(e) =>
              modeling.updateProperties(element, {
                "camunda:assignee": e.target.value,
              })
            }
          />
        </label>
      )}

      {element.type === "bpmn:SequenceFlow" && (
        <label className="bpm-field">
          <span>Condición de salida</span>
          <input
            type="text"
            value={currentCond}
            placeholder="Ej: stock > 0"
            onChange={(e) => updateCondition(e.target.value)}
          />
        </label>
      )}

      <label className="bpm-field">
        <span>Documentación</span>
        <textarea
          rows={4}
          value={currentDoc}
          placeholder="Describe la lógica o reglas de este paso..."
          onChange={(e) => updateDocumentation(e.target.value)}
        />
      </label>
    </aside>
  );
}
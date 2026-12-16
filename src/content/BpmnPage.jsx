import { useState } from "react";
import BpmnComoFunciona from "./BpmnComoFunciona";
import BpmnSimbolos from "./BpmnSimbolos";
import BpmnProcesos from "./BpmnProcesos";
import BpmnCasosUso from "./BpmnCasosUso";
import BpmnRelacion from "./BpmnRelacion";
import BpmnLab from "./BpmnLab";

function PersonalNotes() {
  const [note, setNote] = useState(() => localStorage.getItem("note:bpmn") || "");
  const save = (v) => {
    setNote(v);
    localStorage.setItem("note:bpmn", v);
  };
  return (
    <textarea
      className="notes-area"
      value={note}
      onChange={(e) => save(e.target.value)}
      placeholder="Escribe tus notas, dudas o ideas sobre BPMN aquí…"
      rows={6}
    />
  );
}

export default function BpmnPage() {
  return (
    <article className="push-page" id="bpmn-apuntes">
      <div className="push-hero">
        <div className="push-hero-emoji">🧭</div>
        <div>
          <span className="push-hero-badge">📄 Modelado de Procesos</span>
          <h1 className="push-hero-title">BPMN 2.0 · Apuntes y Laboratorio</h1>
        </div>
      </div>

      {/* 1. ¿Cómo funciona? (4 familias, conexiones y proceso integrador) */}
      <BpmnComoFunciona />

      {/* 2. Elementos esenciales (15 figuras geométricas) */}
      <BpmnSimbolos />

      {/* 3. Seis procesos empresariales completos */}
      <BpmnProcesos />

      {/* 4. Ocho casos de uso en diagramas compactos */}
      <BpmnCasosUso />

      {/* 5. Relación con otros conceptos (BPM, BPMS, DMN, CMMN, UML...) */}
      <BpmnRelacion />

      {/* 6. Laboratorio interactivo (Lienzo, Token Simulation, Mapa, Sandbox) */}
      <BpmnLab />

      {/* 7. Notas personales */}
      <section className="push-section" id="bpmn-notas">
        <h2 className="push-section-title">
          <span className="push-section-emoji">📝</span>Notas personales
        </h2>
        <div className="push-section-body">
          <PersonalNotes />
        </div>
      </section>
    </article>
  );
}
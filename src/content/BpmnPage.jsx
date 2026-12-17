import { useState } from "react";
import { DefinicionAnimada, FlujoPasoAPaso } from "./BpmnFlujo";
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

      <DefinicionAnimada
        icono="📘"
        etiqueta="Definición"
        titulo="BPMN 2.0 es un estándar para modelar procesos de negocio con diagramas claros"
        texto="Business Process Model and Notation define un lenguaje gráfico común para representar quién hace qué, en qué orden y ante qué decisiones. Esta página recorre sus elementos, procesos, casos de uso, relaciones y un laboratorio interactivo."
        puntos={[
          "Los eventos, actividades y compuertas describen el flujo del trabajo.",
          "Los carriles y pools indican quién es responsable de cada tarea.",
          "Los diagramas BPMN se pueden simular y ejecutar en un BPMS.",
        ]}
        herramientas={["SVG animado (SMIL)", "Framer Motion", "bpmn-js", "React Flow"]}
        tipo="token"
        color="#60a5fa"
      />

      <FlujoPasoAPaso
        titulo="Cómo funciona esta página: ruta de aprendizaje"
        subtitulo="Sigue el camino según lo que necesites. Cambia entre Sí y No para ver tu recorrido activo por los apuntes."
        color="#60a5fa"
        icono="🧭"
        nodos={[
          { id: "pg-inicio", tipo: "inicio", label: "Abrir la página de BPMN 2.0", siguiente: "pg-primera" },
          {
            id: "pg-primera",
            tipo: "decision",
            label: "¿Es tu primera vez con BPMN?",
            si: "pg-base",
            no: "pg-practica",
            siTexto: "empezar por los fundamentos",
            noTexto: "ir directo a la práctica",
          },
          { id: "pg-base", tipo: "tarea", label: "Estudiar ¿Cómo funciona? y los símbolos", siguiente: "pg-simbolos" },
          { id: "pg-simbolos", tipo: "tarea", label: "Revisar los seis procesos empresariales", siguiente: "pg-procesos" },
          { id: "pg-procesos", tipo: "tarea", label: "Analizar los casos de uso y sus decisiones", siguiente: "pg-casos" },
          { id: "pg-casos", tipo: "tarea", label: "Conectar BPMN con BPM, BPMS, DMN y CMMN", siguiente: "pg-relacion" },
          { id: "pg-relacion", tipo: "tarea", label: "Completar la ruta de fundamentos", siguiente: "pg-base-fin" },
          { id: "pg-base-fin", tipo: "fin", label: "Ruta de fundamentos completada" },
          {
            id: "pg-practica",
            tipo: "decision",
            label: "¿Quieres practicar en el laboratorio?",
            si: "pg-lab",
            no: "pg-notas",
            siTexto: "abrir el laboratorio interactivo",
            noTexto: "repasar la relación y las notas",
          },
          { id: "pg-lab", tipo: "tarea", label: "Probar Lienzo, Token Simulation, Mapa y Sandbox", siguiente: "pg-lab-fin" },
          { id: "pg-lab-fin", tipo: "fin", label: "Laboratorio explorado" },
          { id: "pg-notas", tipo: "tarea", label: "Repasar la relación y anotar dudas personales", siguiente: "pg-notas-fin" },
          { id: "pg-notas-fin", tipo: "fin", label: "Dudas documentadas" },
        ]}
      />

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
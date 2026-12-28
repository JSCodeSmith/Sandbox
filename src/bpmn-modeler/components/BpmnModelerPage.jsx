import React, { useEffect, useRef, useState, useCallback } from "react";
import BpmnModeler from "bpmn-js/lib/Modeler";
import minimapModule from "diagram-js-minimap";
import "bpmn-js/dist/assets/diagram-js.css";
import "bpmn-js/dist/assets/bpmn-font/css/bpmn.css";
import "diagram-js-minimap/assets/diagram-js-minimap.css";
import "../components/bpmnModeler.css";

import { DEFAULT_BPMN_XML } from "../data/defaultDiagram";
import { validateBpmnModel } from "../utils/bpmnValidator";
import {
  loadProjects,
  saveProject,
  deleteProject,
  downloadBlob,
  exportAsPng,
} from "../utils/bpmnStorage";
import BpmnPalette from "../components/BpmnPalette";
import PropertiesPanel from "../components/PropertiesPanel";
import ValidationPanel from "../components/ValidationPanel";

export default function BpmnModelerPage() {
  const containerRef = useRef(null);
  const fileInputRef = useRef(null);
  const [modeler, setModeler] = useState(null);
  const [selectedEl, setSelectedEl] = useState(null);
  const [issues, setIssues] = useState([]);
  const [projectName, setProjectName] = useState("Proceso de Pedido");
  const [projects, setProjects] = useState(() => loadProjects());

  const runValidation = useCallback((instance) => {
    const target = instance;
    if (!target) return;
    const overlays = target.get("overlays");
    overlays.remove({ type: "validation" });

    const found = validateBpmnModel(target);
    setIssues(found);

    found.forEach((issue) => {
      if (!issue.elementId) return;
      try {
        overlays.add(issue.elementId, "validation", {
          position: { top: -10, right: -10 },
          html: `<div class="bpm-dot ${issue.severity}" title="${issue.message}">!</div>`,
        });
      } catch {
        // Algunos elementos raíz no aceptan overlays
      }
    });
  }, []);

  useEffect(() => {
    let isMounted = true;
    const instance = new BpmnModeler({
      container: containerRef.current,
      additionalModules: [minimapModule],
    });

    instance.on("selection.changed", ({ newSelection }) => {
      if (isMounted) setSelectedEl(newSelection[0] || null);
    });

    instance.on("commandStack.changed", () => {
      if (isMounted) runValidation(instance);
    });

    instance
      .importXML(DEFAULT_BPMN_XML)
      .then(() => {
        if (!isMounted) return;
        instance.get("canvas").zoom("fit-viewport");
        runValidation(instance);
      })
      .catch((err) => {
        if (isMounted) console.error("Error al importar BPMN inicial:", err);
      });

    setModeler(instance);

    return () => {
      isMounted = false;
      instance.destroy();
    };
  }, [runValidation]);

  const handleZoom = (delta) => {
    if (!modeler) return;
    const canvas = modeler.get("canvas");
    if (delta === "fit") canvas.zoom("fit-viewport");
    else canvas.zoom(canvas.zoom() + delta);
  };

  const handleUndo = () => modeler?.get("commandStack").undo();
  const handleRedo = () => modeler?.get("commandStack").redo();

  const handleAlign = (type) => {
    if (!modeler) return;
    const selection = modeler.get("selection").get();
    if (selection.length > 1) {
      modeler.get("alignElements").trigger(selection, type);
    }
  };

  const handleExportXml = async () => {
    if (!modeler) return;
    const { xml } = await modeler.saveXML({ format: true });
    downloadBlob(xml, `${projectName || "proceso"}.bpmn`, "application/xml");
  };

  const handleExportSvg = async () => {
    if (!modeler) return;
    const { svg } = await modeler.saveSVG();
    downloadBlob(svg, `${projectName || "proceso"}.svg`, "image/svg+xml");
  };

  const handleExportPng = async () => {
    if (!modeler) return;
    const { svg } = await modeler.saveSVG();
    await exportAsPng(svg, `${projectName || "proceso"}.png`);
  };

  const handleImportFile = (e) => {
    const file = e.target.files?.[0];
    if (!file || !modeler) return;
    const reader = new FileReader();
    reader.onload = async (ev) => {
      await modeler.importXML(ev.target.result);
      modeler.get("canvas").zoom("fit-viewport");
      runValidation(modeler);
    };
    reader.readAsText(file);
  };

  const handleSaveLocal = async () => {
    if (!modeler) return;
    const { xml } = await modeler.saveXML({ format: true });
    setProjects(saveProject(projectName.trim() || "Sin título", xml));
  };

  const handleLoadLocal = async (proj) => {
    if (!modeler) return;
    setProjectName(proj.name);
    await modeler.importXML(proj.xml);
    modeler.get("canvas").zoom("fit-viewport");
    runValidation(modeler);
  };

  const handleFocusElement = (elementId) => {
    if (!modeler) return;
    const canvas = modeler.get("canvas");
    const el = modeler.get("elementRegistry").get(elementId);
    if (!el) return;
    modeler.get("selection").select(el);
    canvas.scrollToElement(el);
  };

  return (
    <div className="bpmn-modeler-page">
      <header className="bpm-toolbar">
        <div className="bpm-toolbar-group">
          <input
            className="bpm-title-input"
            value={projectName}
            onChange={(e) => setProjectName(e.target.value)}
            placeholder="Nombre del diagrama"
          />
          <button className="bpm-btn primary" onClick={handleSaveLocal}>
            Guardar
          </button>
          <select
            className="bpm-select"
            defaultValue=""
            onChange={(e) => {
              const p = projects.find((item) => item.id === e.target.value);
              if (p) handleLoadLocal(p);
            }}
          >
            <option value="">Proyectos guardados ({projects.length})</option>
            {projects.map((p) => (
              <option key={p.id} value={p.id}>
                {p.name}
              </option>
            ))}
          </select>
          {projects.length > 0 && (
            <button
              className="bpm-btn"
              title="Eliminar proyecto actual si está guardado"
              onClick={() => {
                const match = projects.find((p) => p.name === projectName);
                if (match) setProjects(deleteProject(match.id));
              }}
            >
              Eliminar
            </button>
          )}
        </div>

        <div className="bpm-toolbar-group">
          <button className="bpm-btn" onClick={handleUndo}>
            ↶ Deshacer
          </button>
          <button className="bpm-btn" onClick={handleRedo}>
            ↷ Rehacer
          </button>
          <button className="bpm-btn" onClick={() => handleZoom(-0.15)}>
            －
          </button>
          <button className="bpm-btn" onClick={() => handleZoom("fit")}>
            Ajustar
          </button>
          <button className="bpm-btn" onClick={() => handleZoom(0.15)}>
            ＋
          </button>
          <button className="bpm-btn" onClick={() => handleAlign("center")}>
            Alinear H
          </button>
          <button className="bpm-btn" onClick={() => handleAlign("middle")}>
            Alinear V
          </button>
        </div>

        <div className="bpm-toolbar-group">
          <input
            ref={fileInputRef}
            type="file"
            accept=".bpmn,.xml"
            hidden
            onChange={handleImportFile}
          />
          <button
            className="bpm-btn"
            onClick={() => fileInputRef.current?.click()}
          >
            Importar .bpmn
          </button>
          <button className="bpm-btn" onClick={handleExportXml}>
            XML
          </button>
          <button className="bpm-btn" onClick={handleExportSvg}>
            SVG
          </button>
          <button className="bpm-btn" onClick={handleExportPng}>
            PNG
          </button>
        </div>
      </header>

      <div className="bpm-workspace">
        <BpmnPalette modeler={modeler} />
        <main className="bpmn-canvas" ref={containerRef} />
        <PropertiesPanel modeler={modeler} element={selectedEl} />
      </div>

      <ValidationPanel
        issues={issues}
        onFocusElement={handleFocusElement}
        onRevalidate={() => runValidation(modeler)}
      />
    </div>
  );
}
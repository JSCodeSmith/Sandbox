import React from "react";
import { motion, AnimatePresence } from "framer-motion";

export default function PropertiesPanel({
  step,
  mode,
  selectedBranchIdx,
  onChangeBranch,
}) {
  return (
    <aside className="swim-panel">
      <div className="swim-panel-title">Propiedades de Actividad</div>

      <AnimatePresence mode="wait">
        {!step ? (
          <motion.p
            key="empty"
            className="swim-hint-text"
            initial={{ opacity: 0, y: 6 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.18 }}
          >
            Selecciona un nodo del diagrama o inicia la simulación para inspeccionar su rol y decisiones.
          </motion.p>
        ) : (
          <motion.div
            key={step.id}
            initial={{ opacity: 0, y: 8 }}
            animate={{ opacity: 1, y: 0 }}
            exit={{ opacity: 0, y: -6 }}
            transition={{ duration: 0.2 }}
            className="swim-motion-stack"
          >
            <div className="swim-prop-block">
              <div className="swim-prop-name">{step.label}</div>
              <div className="swim-prop-meta">
                <span>Responsable: <strong>{step.lane}</strong></span>
                <span>Tipo: <code>{step.type}</code></span>
                <span>Duración base: <strong>{step.baseMin} min</strong></span>
              </div>
            </div>

            {mode === "didactic" ? (
              <motion.div
                key="didactic"
                className="swim-didactic-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h4>Modo Didáctico</h4>
                <p><strong>¿Qué hace y por qué existe?</strong> {step.why}</p>
                <p>
                  <strong>Transferencia:</strong> Si el siguiente paso pertenece a otro carril,
                  se transfiere la responsabilidad operativa a ese departamento.
                </p>
              </motion.div>
            ) : (
              <motion.div
                key="analytical"
                className="swim-analytical-box"
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
              >
                <h4>Modo Analítico</h4>
                <p>
                  Tiempo estándar: <strong>{step.baseMin} min</strong>. Los retrasos configurados
                  en el carril se suman al tiempo acumulado y elevan el riesgo de cuello de botella.
                </p>
              </motion.div>
            )}

            {Array.isArray(step.branches) && step.branches.length > 0 && (
              <div className="swim-decision-box">
                <h4>Motor de Decisión ({step.type.toUpperCase()})</h4>
                {step.branches.map((br, idx) => (
                  <label key={br.target} className="swim-radio-row">
                    <input
                      type="radio"
                      name={`branch_${step.id}`}
                      checked={selectedBranchIdx === idx}
                      onChange={() => onChangeBranch(step.id, idx)}
                    />
                    <div>
                      <strong>{br.label}</strong>
                      {br.condition && <code>{br.condition}</code>}
                    </div>
                  </label>
                ))}
              </div>
            )}
          </motion.div>
        )}
      </AnimatePresence>
    </aside>
  );
}
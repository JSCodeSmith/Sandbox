import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ReactFlow,
  Background,
  Controls,
  Handle,
  Position,
  ReactFlowProvider,
} from '@xyflow/react'
import '@xyflow/react/dist/style.css'
import { DefinicionAnimada, FlujoPasoAPaso } from './BpmnFlujo'
import './BpmnVisual.css'

const SIMBOLOS = [
  {
    id: 'sim-inicio',
    categoria: 'Eventos',
    nombre: 'Evento de inicio',
    subtipo: 'Start Event',
    forma: 'evento-inicio',
    color: '#4ade80',
    resumen: 'Marca dónde empieza una instancia del proceso.',
    reglaToken: 'Genera 1 token inicial y lo envía por la secuencia de salida.',
    ejemplo: 'Solicitud de vacaciones recibida o pedido confirmado.',
  },
  {
    id: 'sim-intermedio',
    categoria: 'Eventos',
    nombre: 'Evento intermedio',
    subtipo: 'Intermediate Event',
    forma: 'evento-intermedio',
    color: '#38bdf8',
    resumen: 'Representa algo que ocurre durante el proceso (espera, mensaje o timer).',
    reglaToken: 'Retiene o sincroniza el token hasta que se cumple el evento.',
    ejemplo: 'Esperar respuesta del proveedor o confirmación de pago.',
  },
  {
    id: 'sim-fin',
    categoria: 'Eventos',
    nombre: 'Evento de fin',
    subtipo: 'End Event',
    forma: 'evento-fin',
    color: '#f87171',
    resumen: 'Indica que ese camino del proceso concluye.',
    reglaToken: 'Consume y cierra el token activo en esa rama.',
    ejemplo: 'Pedido entregado o solicitud rechazada.',
  },
  {
    id: 'sim-tarea',
    categoria: 'Actividades',
    nombre: 'Tarea / Actividad',
    subtipo: 'Task',
    forma: 'tarea',
    color: '#60a5fa',
    resumen: 'Trabajo unitario ejecutado por un rol, persona o sistema.',
    reglaToken: 'Recibe el token, ejecuta la acción y lo pasa al siguiente elemento.',
    ejemplo: 'Evaluar capacidad de pago o preparar y empacar.',
  },
  {
    id: 'sim-xor',
    categoria: 'Compuertas',
    nombre: 'Compuerta exclusiva (XOR)',
    subtipo: 'Exclusive Gateway',
    forma: 'xor',
    color: '#fbbf24',
    resumen: 'Evalúa condiciones mutuamente excluyentes y elige un solo camino.',
    reglaToken: 'Toma exactamente 1 salida según la condición (Sí / No).',
    ejemplo: '¿Stock disponible? Si hay stock va a despachar; si no, a comprar.',
  },
  {
    id: 'sim-and',
    categoria: 'Compuertas',
    nombre: 'Compuerta paralela (AND)',
    subtipo: 'Parallel Gateway',
    forma: 'and',
    color: '#c084fc',
    resumen: 'Divide el flujo en ramas simultáneas o espera a que todas lleguen.',
    reglaToken: 'Diverge duplicando tokens o converge esperando todos los entrantes.',
    ejemplo: 'Crear cuenta de correo y asignar equipo de TI en paralelo.',
  },
  {
    id: 'sim-or',
    categoria: 'Compuertas',
    nombre: 'Compuerta inclusiva (OR)',
    subtipo: 'Inclusive Gateway',
    forma: 'or',
    color: '#22d3ee',
    resumen: 'Activa una o varias ramas según las condiciones que se cumplan.',
    reglaToken: 'Envía tokens a las ramas verdaderas y espera solo a las activadas.',
    ejemplo: 'Notificar por correo, SMS o app según preferencias del cliente.',
  },
  {
    id: 'sim-dato',
    categoria: 'Artefactos',
    nombre: 'Objeto de datos / Nota',
    subtipo: 'Data Object / Annotation',
    forma: 'dato',
    color: '#2dd4bf',
    resumen: 'Documenta insumos, registros o aclaraciones sin alterar el flujo.',
    reglaToken: 'Nunca crea ni consume tokens; se enlaza mediante asociación.',
    ejemplo: 'Expediente del empleado o regla de auditoría ISO.',
  },
]

function BpmnSimboloNode({ data, selected }) {
  const { forma, nombre, subtipo, color, activo, visitado } = data
  const borde = activo ? '#facc15' : selected ? '#38bdf8' : color

  const renderFigura = () => {
    if (forma === 'evento-inicio') {
      return (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: `2.5px solid ${color}`,
            background: '#0d2a1b',
            margin: '0 auto 6px',
          }}
        />
      )
    }
    if (forma === 'evento-intermedio') {
      return (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: `2px solid ${color}`,
            background: '#082f49',
            margin: '0 auto 6px',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <div
            style={{
              width: 22,
              height: 22,
              borderRadius: '50%',
              border: `1.8px solid ${color}`,
            }}
          />
        </div>
      )
    }
    if (forma === 'evento-fin') {
      return (
        <div
          style={{
            width: 30,
            height: 30,
            borderRadius: '50%',
            border: `4px solid ${color}`,
            background: '#2a0f14',
            margin: '0 auto 6px',
          }}
        />
      )
    }
    if (forma === 'tarea') {
      return (
        <div
          style={{
            width: 54,
            height: 28,
            borderRadius: 7,
            border: `2px solid ${color}`,
            background: '#10233f',
            margin: '0 auto 6px',
          }}
        />
      )
    }
    if (forma === 'xor') {
      return (
        <div
          style={{
            width: 28,
            height: 28,
            transform: 'rotate(45deg)',
            border: `2px solid ${color}`,
            background: '#2c2109',
            margin: '4px auto 10px',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <span
            style={{
              transform: 'rotate(-45deg)',
              color,
              fontWeight: 800,
              fontSize: 13,
              lineHeight: 1,
            }}
          >
            ×
          </span>
        </div>
      )
    }
    if (forma === 'and') {
      return (
        <div
          style={{
            width: 28,
            height: 28,
            transform: 'rotate(45deg)',
            border: `2px solid ${color}`,
            background: '#1e1035',
            margin: '4px auto 10px',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <span
            style={{
              transform: 'rotate(-45deg)',
              color,
              fontWeight: 800,
              fontSize: 14,
              lineHeight: 1,
            }}
          >
            +
          </span>
        </div>
      )
    }
    if (forma === 'or') {
      return (
        <div
          style={{
            width: 28,
            height: 28,
            transform: 'rotate(45deg)',
            border: `2px solid ${color}`,
            background: '#082f49',
            margin: '4px auto 10px',
            display: 'grid',
            placeItems: 'center',
          }}
        >
          <div
            style={{
              width: 12,
              height: 12,
              borderRadius: '50%',
              border: `2px solid ${color}`,
            }}
          />
        </div>
      )
    }
    return (
      <div
        style={{
          width: 34,
          height: 28,
          borderRadius: 6,
          border: `1.8px dashed ${color}`,
          background: '#042f2e',
          margin: '0 auto 6px',
        }}
      />
    )
  }

  return (
    <div
      style={{
        padding: '10px 12px',
        minWidth: 146,
        maxWidth: 166,
        borderRadius: 12,
        background: activo ? '#1e293b' : '#11141d',
        border: `2px solid ${borde}`,
        opacity: visitado || activo ? 1 : 0.9,
        transform: activo ? 'scale(1.04)' : 'scale(1)',
        transition: 'all 0.2s ease',
        color: '#f4f4f6',
        textAlign: 'center',
        boxShadow: activo
          ? '0 0 0 3px rgba(250, 204, 21, 0.35), 0 8px 20px rgba(0,0,0,0.45)'
          : selected
            ? '0 0 0 2px rgba(56, 189, 248, 0.35)'
            : '0 6px 14px rgba(0,0,0,0.35)',
      }}
    >
      <Handle type="target" position={Position.Left} style={{ opacity: 0.35 }} />
      {activo && (
        <div
          style={{
            fontSize: 9,
            fontWeight: 800,
            color: '#facc15',
            letterSpacing: '0.07em',
            marginBottom: 3,
          }}
        >
          ● ACTIVO
        </div>
      )}
      {renderFigura()}
      <div style={{ fontSize: 12, fontWeight: 700, lineHeight: 1.25 }}>{nombre}</div>
      <div style={{ fontSize: 10, color: '#94a3b8', marginTop: 2 }}>{subtipo}</div>
      <Handle type="source" position={Position.Right} style={{ opacity: 0.35 }} />
    </div>
  )
}

const nodeTypes = { bpmnSimbolo: BpmnSimboloNode }

function ahoraHora() {
  return new Date().toLocaleTimeString('es-PE', {
    hour12: false,
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  })
}

function BpmnSimbolosInner() {
  const [categoriaFiltro, setCategoriaFiltro] = useState('Todos')
  const [activeId, setActiveId] = useState(SIMBOLOS[0].id)
  const [selectedId, setSelectedId] = useState(SIMBOLOS[0].id)
  const [visitedIds, setVisitedIds] = useState(() => new Set([SIMBOLOS[0].id]))
  const [running, setRunning] = useState(false)
  const [logs, setLogs] = useState(() => [
    {
      ts: ahoraHora(),
      tag: 'INIT',
      texto: `Catálogo BPMN listo en "${SIMBOLOS[0].nombre}".`,
    },
  ])

  const consoleEndRef = useRef(null)

  const simbolosVisibles = useMemo(() => {
    if (categoriaFiltro === 'Todos') return SIMBOLOS
    return SIMBOLOS.filter((s) => s.categoria === categoriaFiltro)
  }, [categoriaFiltro])

  const appendLog = (tag, texto) => {
    setLogs((prev) => [...prev.slice(-39), { ts: ahoraHora(), tag, texto }])
  }

  useEffect(() => {
    consoleEndRef.current?.scrollIntoView({ behavior: 'smooth', block: 'nearest' })
  }, [logs])

  const { nodes, edges } = useMemo(() => {
    const colStep = 195
    const rowStep = 155
    const maxCols = 4

    const rfNodes = simbolosVisibles.map((sim, idx) => {
      const col = idx % maxCols
      const row = Math.floor(idx / maxCols)
      return {
        id: sim.id,
        type: 'bpmnSimbolo',
        position: { x: col * colStep + 20, y: row * rowStep + 20 },
        selected: sim.id === selectedId,
        data: {
          ...sim,
          activo: sim.id === activeId,
          visitado: visitedIds.has(sim.id),
        },
      }
    })

    const rfEdges = []
    for (let i = 1; i < simbolosVisibles.length; i++) {
      const prev = simbolosVisibles[i - 1]
      const curr = simbolosVisibles[i]
      const resalta = prev.id === activeId || curr.id === activeId
      rfEdges.push({
        id: `${prev.id}->${curr.id}`,
        source: prev.id,
        target: curr.id,
        animated: resalta,
        style: {
          stroke: resalta ? '#facc15' : '#64748b',
          strokeWidth: resalta ? 2.4 : 1.6,
        },
      })
    }

    return { nodes: rfNodes, edges: rfEdges }
  }, [simbolosVisibles, activeId, selectedId, visitedIds])

  const avanzarPaso = () => {
    if (!simbolosVisibles.length) return
    const currentIdx = simbolosVisibles.findIndex((s) => s.id === activeId)
    const nextIdx = currentIdx >= 0 ? (currentIdx + 1) % simbolosVisibles.length : 0
    const nextSim = simbolosVisibles[nextIdx]
    setActiveId(nextSim.id)
    setSelectedId(nextSim.id)
    setVisitedIds((prev) => new Set(prev).add(nextSim.id))
    appendLog('PASO', `Inspeccionando "${nextSim.nombre}" (${nextSim.categoria}).`)
  }

  const retrocederPaso = () => {
    if (!simbolosVisibles.length) return
    setRunning(false)
    const currentIdx = simbolosVisibles.findIndex((s) => s.id === activeId)
    const prevIdx = currentIdx > 0 ? currentIdx - 1 : simbolosVisibles.length - 1
    const prevSim = simbolosVisibles[prevIdx]
    setActiveId(prevSim.id)
    setSelectedId(prevSim.id)
    setVisitedIds((prev) => new Set(prev).add(prevSim.id))
    appendLog('ATRÁS', `Retrocede a "${prevSim.nombre}" (${prevSim.categoria}).`)
  }

  useEffect(() => {
    if (!running) return
    const timer = setInterval(avanzarPaso, 1100)
    return () => clearInterval(timer)
  })

  const reiniciar = () => {
    setRunning(false)
    const primero = simbolosVisibles[0] ?? SIMBOLOS[0]
    setActiveId(primero.id)
    setSelectedId(primero.id)
    setVisitedIds(new Set([primero.id]))
    appendLog('RESET', `Reiniciado en "${primero.nombre}".`)
  }

  const inspeccionado =
    SIMBOLOS.find((s) => s.id === (selectedId ?? activeId)) ?? SIMBOLOS[0]

  const categorias = ['Todos', 'Eventos', 'Actividades', 'Compuertas', 'Artefactos']

  return (
    <section className="doc-card doc-card--full bpmn-simbolos" id="bpmn-simbolos">
      <div className="bpmn-seccion__head">
        <span className="bpmn-seccion__icono">🔷</span>
        <div>
          <h3>Símbolos fundamentales de BPMN 2.0</h3>
          <p>
            Explorá las figuras clave de un diagrama de procesos, recorrelas
            paso a paso o hacé clic en cualquier símbolo para ver su regla de token.
          </p>
        </div>
      </div>

      <DefinicionAnimada
        icono="🔷"
        etiqueta="Definición"
        titulo="Un símbolo BPMN es una forma con una regla de comportamiento"
        texto="Cada figura de BPMN no solo dibuja algo: define qué le ocurre al token. Los eventos lo crean o lo consumen, las tareas lo transforman y las compuertas lo dirigen por una o varias salidas."
        puntos={[
          'Círculo = evento: inicio, intermedio o fin.',
          'Rectángulo redondeado = tarea o actividad.',
          'Rombo = compuerta: XOR, AND u OR.',
          'Rectángulo punteado = objeto de datos o anotación.',
        ]}
        herramientas={['React Flow', 'bpmn-js', 'SVG animado (SMIL)', 'Framer Motion']}
        tipo="formas"
        color="#93c5fd"
      />

      <FlujoPasoAPaso
        titulo="Cómo funciona: elegir el símbolo correcto"
        subtitulo="Un árbol de decisión para no confundir eventos, tareas, compuertas y artefactos. Elige Sí o No en cada condicional."
        color="#93c5fd"
        icono="🧭"
        nodos={[
          { id: 'sim-paso-inicio', tipo: 'inicio', label: 'Elemento a representar', siguiente: 'sim-paso-tiempo' },
          {
            id: 'sim-paso-tiempo',
            tipo: 'decision',
            label: '¿Es un suceso en el tiempo?',
            si: 'sim-paso-evento',
            no: 'sim-paso-trabajo',
            siTexto: 'evento de inicio, intermedio o fin',
            noTexto: 'pasar a la siguiente pregunta',
          },
          { id: 'sim-paso-evento', tipo: 'tarea', label: 'Usar círculo de evento', siguiente: 'sim-paso-fin-evento' },
          { id: 'sim-paso-fin-evento', tipo: 'fin', label: 'Evento elegido' },
          {
            id: 'sim-paso-trabajo',
            tipo: 'decision',
            label: '¿Es trabajo ejecutable?',
            si: 'sim-paso-tarea',
            no: 'sim-paso-divide',
            siTexto: 'actividad realizada por un rol',
            noTexto: 'revisar si divide el flujo',
          },
          { id: 'sim-paso-tarea', tipo: 'tarea', label: 'Usar rectángulo de tarea', siguiente: 'sim-paso-fin-tarea' },
          { id: 'sim-paso-fin-tarea', tipo: 'fin', label: 'Tarea elegida' },
          {
            id: 'sim-paso-divide',
            tipo: 'decision',
            label: '¿Se divide el camino?',
            si: 'sim-paso-compuerta',
            no: 'sim-paso-contexto',
            siTexto: 'compuerta XOR, AND u OR',
            noTexto: 'quizá solo aporta contexto',
          },
          { id: 'sim-paso-compuerta', tipo: 'tarea', label: 'Usar rombo de compuerta', siguiente: 'sim-paso-fin-compuerta' },
          { id: 'sim-paso-fin-compuerta', tipo: 'fin', label: 'Compuerta elegida' },
          {
            id: 'sim-paso-contexto',
            tipo: 'decision',
            label: '¿Solo aporta contexto?',
            si: 'sim-paso-dato',
            no: 'sim-paso-excepcion',
            siTexto: 'objeto de datos o anotación',
            noTexto: 'el modelo necesita revisión',
          },
          { id: 'sim-paso-dato', tipo: 'tarea', label: 'Usar dato o anotación', siguiente: 'sim-paso-fin-dato' },
          { id: 'sim-paso-fin-dato', tipo: 'fin', label: 'Artefacto elegido' },
          { id: 'sim-paso-excepcion', tipo: 'excepcion', label: 'Revisar el modelo' },
        ]}
        nota="Si dudas entre dos símbolos, pregúntate qué le pasa al token: si lo crea, lo consume, lo transforma o lo redirige, la figura correcta queda determinada."
      />

      {/* Filtro por categoría + controles */}
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '8px',
          alignItems: 'center',
          justifyContent: 'space-between',
          padding: '8px 10px',
          borderRadius: '10px',
          background: '#12131a',
          border: '1px solid #262836',
          marginBottom: '10px',
          fontSize: '12px',
        }}
      >
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          {categorias.map((cat) => {
            const activa = categoriaFiltro === cat
            return (
              <button
                key={cat}
                type="button"
                onClick={() => {
                  setRunning(false)
                  setCategoriaFiltro(cat)
                  appendLog('FILTRO', `Categoría seleccionada: ${cat}.`)
                }}
                style={{
                  padding: '4px 9px',
                  borderRadius: '7px',
                  border: `1px solid ${activa ? '#38bdf8' : '#334155'}`,
                  background: activa ? '#0c4a6e' : '#181b24',
                  color: activa ? '#f0f9ff' : '#cbd5e1',
                  fontWeight: activa ? 700 : 500,
                  cursor: 'pointer',
                }}
              >
                {cat}
              </button>
            )
          })}
        </div>

        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '6px' }}>
          <button
            type="button"
            onClick={retrocederPaso}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #475569',
              background: '#1e293b',
              color: '#e2e8f0',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ⟵ Anterior
          </button>
          <button
            type="button"
            onClick={() => {
              setRunning(false)
              avanzarPaso()
            }}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #3b82f6',
              background: '#172554',
              color: '#eff6ff',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            ⏭ Paso a paso
          </button>
          <button
            type="button"
            onClick={() => setRunning((r) => !r)}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: `1px solid ${running ? '#f59e0b' : '#22c55e'}`,
              background: running ? '#451a03' : '#052e16',
              color: '#f8fafc',
              fontWeight: 700,
              cursor: 'pointer',
            }}
          >
            {running ? '⏸ Pausar' : '▶ Animar'}
          </button>
          <button
            type="button"
            onClick={reiniciar}
            style={{
              padding: '5px 10px',
              borderRadius: '7px',
              border: '1px solid #475569',
              background: '#1e293b',
              color: '#e2e8f0',
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            ↺ Reiniciar
          </button>
        </div>
      </div>

      {/* Lienzo React Flow */}
      <div
        style={{
          height: 310,
          borderRadius: 12,
          overflow: 'hidden',
          border: '1px solid #262630',
          background: '#0c0c10',
        }}
      >
        <ReactFlow
          nodes={nodes}
          edges={edges}
          nodeTypes={nodeTypes}
          onNodeClick={(_, node) => {
            setSelectedId(node.id)
            setActiveId(node.id)
            setVisitedIds((prev) => new Set(prev).add(node.id))
            appendLog('INSPECT', `Seleccionado "${node.data?.nombre ?? node.id}".`)
          }}
          fitView
          nodesDraggable
          nodesConnectable={false}
          elementsSelectable
        >
          <Background color="rgba(148,163,184,.08)" gap={24} />
          <Controls showInteractive={false} />
        </ReactFlow>
      </div>

      {/* Selección inteligente + Consola de depuración */}
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(auto-fit, minmax(240px, 1fr))',
          gap: '10px',
          marginTop: '10px',
        }}
      >
        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: '#101218',
            border: '1px solid #252836',
            fontSize: '12px',
          }}
        >
          <div style={{ fontWeight: 700, color: '#38bdf8', marginBottom: 6 }}>
            🎯 Selección inteligente · {inspeccionado.nombre}
          </div>
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4, color: '#e2e8f0' }}>
            <div>
              <strong>Familia / Notación:</strong> {inspeccionado.categoria} (
              {inspeccionado.subtipo})
            </div>
            <div>
              <strong>Función:</strong> {inspeccionado.resumen}
            </div>
            <div style={{ color: '#fde68a' }}>
              <strong>Comportamiento del token:</strong> {inspeccionado.reglaToken}
            </div>
            <div style={{ color: '#94a3b8' }}>
              <strong>Ejemplo real:</strong> {inspeccionado.ejemplo}
            </div>
          </div>
        </div>

        <div
          style={{
            padding: '10px 12px',
            borderRadius: '10px',
            background: '#090a0e',
            border: '1px solid #252836',
            fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace',
            fontSize: '11px',
            maxHeight: '155px',
            overflowY: 'auto',
          }}
        >
          <div
            style={{
              display: 'flex',
              justifyContent: 'space-between',
              alignItems: 'center',
              marginBottom: 6,
              color: '#94a3b8',
              fontWeight: 700,
            }}
          >
            <span>🖥 Consola de depuración</span>
            <button
              type="button"
              onClick={() => setLogs([])}
              style={{
                background: 'transparent',
                border: '1px solid #334155',
                color: '#cbd5e1',
                borderRadius: '5px',
                padding: '1px 6px',
                fontSize: '10px',
                cursor: 'pointer',
              }}
            >
              Limpiar
            </button>
          </div>
          {logs.length === 0 ? (
            <div style={{ color: '#64748b' }}>Sin eventos en consola.</div>
          ) : (
            logs.map((item, i) => (
              <div key={i} style={{ marginBottom: 4, lineHeight: 1.35, color: '#cbd5e1' }}>
                <span style={{ color: '#64748b' }}>[{item.ts}]</span>{' '}
                <span style={{ color: '#facc15', fontWeight: 700 }}>{item.tag}</span>{' '}
                <span>{item.texto}</span>
              </div>
            ))
          )}
          <div ref={consoleEndRef} />
        </div>
      </div>
    </section>
  )
}

export default function BpmnSimbolos() {
  return (
    <ReactFlowProvider>
      <BpmnSimbolosInner />
    </ReactFlowProvider>
  )
}
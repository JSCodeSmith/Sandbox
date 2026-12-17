import { useEffect, useId, useMemo, useState } from 'react'
import { motion } from 'framer-motion'
import './BpmnVisual.css'

/* Motor SVG para dibujar procesos BPMN con figuras geométricas reales:
   círculos (eventos), rectángulos redondeados (tareas), rombos (compuertas)
   y flechas de secuencia. Las ramas se apilan debajo del flujo principal.

   Además exporta dos bloques reutilizables por el resto de la sección:
   · DefinicionAnimada → definición breve + animación SVG (SMIL) + Framer Motion
   · FlujoPasoAPaso    → diagrama de flujo con condicionales y controles
                         Anterior / Siguiente / Reiniciar / Auto. */

const NORMAL = {
  NODE_W: 122,
  NODE_H: 56,
  GAP: 30,
  MARGIN: 30,
  MAIN_Y: 94,
  BRANCH_STEP: 136,
  CIRCLE_R: 24,
  DIAMOND_HW: 52,
  DIAMOND_HH: 36,
}

const COMPACTO = {
  NODE_W: 108,
  NODE_H: 50,
  GAP: 24,
  MARGIN: 24,
  MAIN_Y: 80,
  BRANCH_STEP: 118,
  CIRCLE_R: 20,
  DIAMOND_HW: 45,
  DIAMOND_HH: 31,
}

function partirTexto(texto, maximo = 18, maxLineas = 3) {
  const palabras = String(texto ?? '').split(/\s+/).filter(Boolean)
  const lineas = []
  let actual = ''
  for (const palabra of palabras) {
    const siguiente = actual ? `${actual} ${palabra}` : palabra
    if (siguiente.length > maximo && actual) {
      lineas.push(actual)
      actual = palabra
    } else {
      actual = siguiente
    }
  }
  if (actual) lineas.push(actual)
  return lineas.slice(0, maxLineas)
}

function TextoLineas({ lineas, x, y, clase, ancho = 10.5, interlineado = 11.5 }) {
  const inicio = y - ((lineas.length - 1) * interlineado) / 2
  return (
    <text
      x={x}
      y={inicio}
      className={clase}
      textAnchor="middle"
      fontSize={ancho}
    >
      {lineas.map((linea, i) => (
        <tspan key={i} x={x} dy={i === 0 ? 0 : interlineado}>
          {linea}
        </tspan>
      ))}
    </text>
  )
}

function extremoDerecho(nodo, M) {
  if (nodo.tipo === 'inicio' || nodo.tipo === 'fin' || nodo.tipo === 'evento') {
    return M.CIRCLE_R
  }
  if (nodo.tipo === 'decision') return M.DIAMOND_HW
  return M.NODE_W / 2
}

function extremoIzquierdo(nodo, M) {
  return extremoDerecho(nodo, M)
}

function extremoAbajo(nodo, M) {
  if (nodo.tipo === 'inicio' || nodo.tipo === 'fin' || nodo.tipo === 'evento') {
    return M.CIRCLE_R
  }
  if (nodo.tipo === 'decision') return M.DIAMOND_HH
  return M.NODE_H / 2
}

/* ================================================================== */
/* 1. DEFINICIÓN CON ANIMACIÓN                                        */
/* ================================================================== */

const LIB_DEFECTO = ['SVG animado (SMIL)', 'Framer Motion']

const ESTILO_DEF_CARD = {
  display: 'flex',
  flexDirection: 'column',
  gap: 12,
  alignItems: 'stretch',
  padding: '16px 18px',
  marginBottom: 16,
  borderRadius: 16,
  border: '1px solid #2b2b35',
  background:
    'linear-gradient(135deg, rgba(96,165,250,.12), rgba(17,17,21,.97) 62%)',
}

const ESTILO_LIB_CHIP = {
  display: 'inline-flex',
  alignItems: 'center',
  gap: 5,
  padding: '3px 9px',
  borderRadius: 999,
  border: '1px solid rgba(96,165,250,.35)',
  background: 'rgba(96,165,250,.10)',
  color: '#bfdbfe',
  fontSize: 11,
  fontWeight: 700,
  letterSpacing: '0.02em',
}

const ESTILO_BTN = {
  padding: '6px 11px',
  borderRadius: 8,
  border: '1px solid #334155',
  background: '#161b26',
  color: '#e2e8f0',
  fontSize: 12,
  fontWeight: 700,
  cursor: 'pointer',
}

const ESTILO_BTN_PRIMARIO = {
  ...ESTILO_BTN,
  border: '1px solid #3b82f6',
  background: '#172554',
  color: '#eff6ff',
}

const ESTILO_BTN_OK = {
  ...ESTILO_BTN,
  border: '1px solid #22c55e',
  background: '#052e16',
  color: '#dcfce7',
}

const ESTILO_BTN_WARN = {
  ...ESTILO_BTN,
  border: '1px solid #f59e0b',
  background: '#451a03',
  color: '#fef3c7',
}

const ESTILO_PANEL = {
  display: 'flex',
  flexWrap: 'wrap',
  gap: 8,
  alignItems: 'center',
  justifyContent: 'space-between',
  padding: '8px 10px',
  borderRadius: 10,
  background: '#12131a',
  border: '1px solid #262836',
  marginBottom: 10,
  fontSize: 12,
}

/* Animación declarativa con SVG animado (SMIL). No requiere CSS externo. */
function AnimacionDefinicion({ tipo = 'token', color = '#60a5fa' }) {
  const uid = useId().replace(/[:]/g, '')
  const flecha = `${uid}-flecha`
  const brillo = `${uid}-brillo`
  const clip = `${uid}-clip`

  const defs = (
    <defs>
      <marker
        id={flecha}
        viewBox="0 0 10 10"
        refX="9"
        refY="5"
        markerWidth="6"
        markerHeight="6"
        orient="auto-start-reverse"
      >
        <path d="M 0 0 L 10 5 L 0 10 z" fill="#8b9bb4" />
      </marker>
      <filter id={brillo} x="-70%" y="-70%" width="240%" height="240%">
        <feGaussianBlur stdDeviation="2.4" result="b" />
        <feMerge>
          <feMergeNode in="b" />
          <feMergeNode in="SourceGraphic" />
        </feMerge>
      </filter>
      <clipPath id={clip}>
        <rect x="0" y="0" width="260" height="130" rx="10" />
      </clipPath>
    </defs>
  )

  if (tipo === 'formas') {
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación de las figuras BPMN" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <rect x="16" y="12" width="76" height="78" rx="10" fill="none" stroke={color} strokeWidth="1.8" strokeDasharray="5 4">
          <animate attributeName="x" values="16;100;184;184;100;16" dur="6s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="1;1;1;1;1;1" dur="6s" repeatCount="indefinite" />
        </rect>
        <circle cx="54" cy="44" r="17" fill="#0d2a1b" stroke="#4ade80" strokeWidth="2" />
        <circle cx="54" cy="44" r="10" fill="none" stroke="#86efac" strokeWidth="1.2" opacity="0.6">
          <animate attributeName="r" values="10;12;10" dur="2.4s" repeatCount="indefinite" />
        </circle>
        <rect x="116" y="30" width="34" height="28" rx="7" fill="#10233f" stroke="#3b82f6" strokeWidth="2" />
        <polygon points="222,26 240,44 222,62 204,44" fill="#2c2109" stroke="#fbbf24" strokeWidth="2" />
        <text x="54" y="82" textAnchor="middle" fill="#86efac" fontSize="9" fontWeight="700">Evento</text>
        <text x="133" y="82" textAnchor="middle" fill="#93c5fd" fontSize="9" fontWeight="700">Tarea</text>
        <text x="222" y="82" textAnchor="middle" fill="#fde68a" fontSize="9" fontWeight="700">Compuerta</text>
        <text x="130" y="108" textAnchor="middle" fill="#8b93a5" fontSize="9">cada figura comunica una intención distinta</text>
      </svg>
    )
  }

  if (tipo === 'compuerta') {
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación de una compuerta exclusiva" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <path d="M 100 34 H 40" stroke="#7c8aa5" strokeWidth="1.6" fill="none" markerEnd={`url(#${flecha})`} />
        <path d="M 160 34 H 214" stroke="#7c8aa5" strokeWidth="1.6" fill="none" markerEnd={`url(#${flecha})`} />
        <path d="M 160 96 H 214" stroke="#7c8aa5" strokeWidth="1.6" fill="none" markerEnd={`url(#${flecha})`} />
        <path d="M 130 30 L 130 96" stroke="#7c8aa5" strokeWidth="1.6" fill="none" opacity="0.55" />
        <polygon points="130,40 164,65 130,90 96,65" fill="#2c2109" stroke="#fbbf24" strokeWidth="2" filter={`url(#${brillo})`} />
        <text x="130" y="69" textAnchor="middle" fill="#fde68a" fontSize="10" fontWeight="800">XOR</text>
        <rect x="16" y="20" width="24" height="28" rx="6" fill="#10233f" stroke="#3b82f6" strokeWidth="1.6" />
        <rect x="222" y="20" width="24" height="28" rx="6" fill="#10233f" stroke="#3b82f6" strokeWidth="1.6" />
        <rect x="222" y="82" width="24" height="28" rx="6" fill="#10233f" stroke="#3b82f6" strokeWidth="1.6" />
        <text x="176" y="30" textAnchor="middle" fill="#86efac" fontSize="9" fontWeight="700">Sí</text>
        <text x="176" y="96" textAnchor="middle" fill="#fbbf24" fontSize="9" fontWeight="700">No</text>
        <circle r="5" fill="#facc15" filter={`url(#${brillo})`}>
          <animate attributeName="cx" values="130;130;130;130" dur="4s" repeatCount="indefinite" />
          <animate attributeName="cy" values="65;65;65;65" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle r="5" fill="#86efac" filter={`url(#${brillo})`}>
          <animate attributeName="cx" values="130;130;176;234" dur="4s" repeatCount="indefinite" />
          <animate attributeName="cy" values="65;65;30;30" dur="4s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" dur="4s" repeatCount="indefinite" />
        </circle>
        <circle r="5" fill="#fbbf24" filter={`url(#${brillo})`}>
          <animate attributeName="cx" values="130;130;176;234" dur="4s" begin="2s" repeatCount="indefinite" />
          <animate attributeName="cy" values="65;65;96;96" dur="4s" begin="2s" repeatCount="indefinite" />
          <animate attributeName="opacity" values="0;1;1;0" dur="4s" begin="2s" repeatCount="indefinite" />
        </circle>
        <text x="130" y="118" textAnchor="middle" fill="#8b93a5" fontSize="9">un token entra y solo una condición lo deja salir</text>
      </svg>
    )
  }

  if (tipo === 'carriles') {
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación de carriles y roles" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <rect x="14" y="20" width="232" height="40" rx="8" fill="rgba(96,165,250,.08)" stroke="rgba(96,165,250,.4)" />
        <rect x="14" y="68" width="232" height="40" rx="8" fill="rgba(167,139,250,.08)" stroke="rgba(167,139,250,.4)" />
        <rect x="14" y="20" width="34" height="40" rx="8" fill="rgba(96,165,250,.16)" stroke="rgba(96,165,250,.5)" />
        <rect x="14" y="68" width="34" height="40" rx="8" fill="rgba(167,139,250,.16)" stroke="rgba(167,139,250,.5)" />
        <text x="31" y="44" textAnchor="middle" fill="#bfdbfe" fontSize="8" fontWeight="800">Ventas</text>
        <text x="31" y="92" textAnchor="middle" fill="#ddd6fe" fontSize="8" fontWeight="800">Ops</text>
        <rect x="70" y="28" width="40" height="24" rx="6" fill="#10233f" stroke="#3b82f6" strokeWidth="1.4" />
        <rect x="150" y="28" width="40" height="24" rx="6" fill="#10233f" stroke="#3b82f6" strokeWidth="1.4" />
        <rect x="150" y="76" width="40" height="24" rx="6" fill="#221a3d" stroke="#a78bfa" strokeWidth="1.4" />
        <rect x="206" y="76" width="34" height="24" rx="6" fill="#221a3d" stroke="#a78bfa" strokeWidth="1.4" />
        <path d="M 110 40 H 146" stroke="#7c8aa5" strokeWidth="1.4" markerEnd={`url(#${flecha})`} fill="none" />
        <path d="M 170 52 V 74" stroke="#7c8aa5" strokeWidth="1.4" markerEnd={`url(#${flecha})`} fill="none" />
        <path d="M 190 88 H 202" stroke="#7c8aa5" strokeWidth="1.4" markerEnd={`url(#${flecha})`} fill="none" />
        <circle r="4.5" fill="#facc15" filter={`url(#${brillo})`}>
          <animate attributeName="cx" values="46;46;90;130;170;170;170;190;220;220" dur="6s" repeatCount="indefinite" />
          <animate attributeName="cy" values="40;40;40;40;40;52;88;88;88;88" dur="6s" repeatCount="indefinite" />
        </circle>
        <text x="130" y="122" textAnchor="middle" fill="#8b93a5" fontSize="9">los carriles muestran quién ejecuta cada tarea</text>
      </svg>
    )
  }

  if (tipo === 'tarjetas') {
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación de casos de uso" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;6 -8;0 0" dur="4.5s" repeatCount="indefinite" />
          <rect x="24" y="26" width="96" height="60" rx="10" fill="#141b2b" stroke="#334155" />
        </g>
        <rect x="42" y="36" width="96" height="60" rx="10" fill="#16233a" stroke="#3b82f6" opacity="0.9" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;-5 7;0 0" dur="4.5s" repeatCount="indefinite" />
          <rect x="60" y="46" width="96" height="60" rx="10" fill="#10233f" stroke="#60a5fa" />
          <rect x="70" y="56" width="54" height="7" rx="3" fill="#93c5fd" opacity="0.85" />
          <rect x="70" y="69" width="70" height="5" rx="2.5" fill="#64748b" />
          <rect x="70" y="80" width="44" height="5" rx="2.5" fill="#64748b" />
          <circle cx="144" cy="92" r="7" fill="rgba(74,222,128,.2)" stroke="#4ade80" strokeWidth="1.4" />
        </g>
        <g opacity="0.5">
          <rect x="188" y="58" width="56" height="48" rx="9" fill="#141b2b" stroke="#475569" />
          <rect x="196" y="68" width="32" height="5" rx="2.5" fill="#64748b" />
          <rect x="196" y="78" width="40" height="4" rx="2" fill="#475569" />
        </g>
        <text x="130" y="122" textAnchor="middle" fill="#8b93a5" fontSize="9">un diagrama por caso, misma notación</text>
      </svg>
    )
  }

  if (tipo === 'orbitas') {
    const satelites = [
      [130, 20], [174, 34], [200, 65], [174, 96],
      [130, 110], [86, 96], [60, 65], [86, 34],
    ]
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación del ecosistema BPMN" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <circle cx="130" cy="65" r="46" fill="none" stroke="rgba(96,165,250,.22)" strokeWidth="1.2" strokeDasharray="4 5">
          <animateTransform attributeName="transform" type="rotate" from="0 130 65" to="360 130 65" dur="24s" repeatCount="indefinite" />
        </circle>
        <g>
          <animateTransform attributeName="transform" type="rotate" from="0 130 65" to="360 130 65" dur="16s" repeatCount="indefinite" />
          {satelites.map(([cx, cy], i) => (
            <circle key={i} cx={cx} cy={cy} r={i % 2 === 0 ? 5 : 3.6} fill={i % 2 === 0 ? '#93c5fd' : '#a78bfa'} opacity="0.9" />
          ))}
        </g>
        <circle cx="130" cy="65" r="25" fill="rgba(96,165,250,.16)" stroke="#60a5fa" strokeWidth="2" filter={`url(#${brillo})`} />
        <text x="130" y="62" textAnchor="middle" fill="#fff" fontSize="12" fontWeight="800">BPMN</text>
        <text x="130" y="76" textAnchor="middle" fill="#93c5fd" fontSize="7" fontWeight="700">NÚCLEO</text>
        <text x="130" y="124" textAnchor="middle" fill="#8b93a5" fontSize="9">BPM · BPMS · DMN · CMMN · UML orbitan el modelo</text>
      </svg>
    )
  }

  if (tipo === 'laboratorio') {
    return (
      <svg viewBox="0 0 260 130" role="img" aria-label="Animación del laboratorio BPMN" style={{ width: '100%', height: 'auto' }}>
        {defs}
        <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
        <g stroke="rgba(148,163,184,.10)" strokeWidth="1">
          <path d="M 0 26 H 260 M 0 52 H 260 M 0 78 H 260 M 0 104 H 260" />
          <path d="M 26 0 V 130 M 52 0 V 130 M 78 0 V 130 M 104 0 V 130 M 130 0 V 130 M 156 0 V 130 M 182 0 V 130 M 208 0 V 130 M 234 0 V 130" />
        </g>
        <rect x="18" y="14" width="60" height="16" rx="5" fill="#141d2e" stroke="#334155" />
        <rect x="84" y="14" width="46" height="16" rx="5" fill="rgba(110,168,254,.18)" stroke="#6ea8fe" />
        <rect x="136" y="14" width="46" height="16" rx="5" fill="#141d2e" stroke="#334155" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;92 0;92 0;0 0" dur="6s" repeatCount="indefinite" />
          <rect x="34" y="56" width="58" height="32" rx="8" fill="#10233f" stroke="#60a5fa" strokeWidth="2" filter={`url(#${brillo})`} />
          <text x="63" y="76" textAnchor="middle" fill="#dbeafe" fontSize="8" fontWeight="700">tarea</text>
        </g>
        <path d="M 126 72 H 190" stroke="#7c8aa5" strokeWidth="1.5" strokeDasharray="5 4" markerEnd={`url(#${flecha})`} fill="none" />
        <rect x="192" y="56" width="52" height="32" rx="8" fill="#221a3d" stroke="#a78bfa" strokeWidth="1.6" opacity="0.85" />
        <g>
          <animateTransform attributeName="transform" type="translate" values="0 0;92 0;92 0;0 0" dur="6s" repeatCount="indefinite" />
          <path d="M 92 90 L 104 96 L 92 102 Z" fill="#facc15" filter={`url(#${brillo})`} />
        </g>
        <text x="130" y="122" textAnchor="middle" fill="#8b93a5" fontSize="9">arrastra, edita y simula sin instalar nada</text>
      </svg>
    )
  }

  /* tipo 'token' (por defecto) */
  return (
    <svg viewBox="0 0 260 130" role="img" aria-label="Animación de un token recorriendo el proceso" style={{ width: '100%', height: 'auto' }}>
      {defs}
      <rect x="0" y="0" width="260" height="130" fill="#0b0b10" rx="10" />
      <path d="M 34 58 H 62" stroke="#7c8aa5" strokeWidth="1.6" markerEnd={`url(#${flecha})`} fill="none" />
      <path d="M 120 58 H 136" stroke="#7c8aa5" strokeWidth="1.6" markerEnd={`url(#${flecha})`} fill="none" />
      <path d="M 178 58 H 222" stroke="#7c8aa5" strokeWidth="1.6" markerEnd={`url(#${flecha})`} fill="none" />
      <path d="M 157 84 V 106 H 91 V 82" stroke="#94a3b8" strokeWidth="1.4" strokeDasharray="5 4" markerEnd={`url(#${flecha})`} fill="none" />
      <circle cx="22" cy="58" r="12" fill="#0d2a1b" stroke="#4ade80" strokeWidth="2" />
      <rect x="62" y="40" width="58" height="36" rx="8" fill="#10233f" stroke="#3b82f6" strokeWidth="1.8" />
      <text x="91" y="62" textAnchor="middle" fill="#dbeafe" fontSize="8" fontWeight="700">tarea</text>
      <polygon points="157,36 179,58 157,80 135,58" fill="#2c2109" stroke="#fbbf24" strokeWidth="1.8" />
      <text x="157" y="61" textAnchor="middle" fill="#fde68a" fontSize="7.5" fontWeight="800">XOR</text>
      <circle cx="234" cy="58" r="12" fill="#2a0f14" stroke="#f87171" strokeWidth="2.4" />
      <text x="202" y="50" textAnchor="middle" fill="#86efac" fontSize="8.5" fontWeight="700">Sí</text>
      <text x="166" y="102" textAnchor="middle" fill="#fbbf24" fontSize="8.5" fontWeight="700">No</text>
      <circle r="6" fill="#facc15" filter={`url(#${brillo})`}>
        <animate attributeName="cx" values="22;22;91;91;157;157;234;234" keyTimes="0;0.12;0.22;0.4;0.5;0.68;0.78;1" dur="5s" repeatCount="indefinite" />
        <animate attributeName="cy" values="58;58;58;58;58;58;58;58" dur="5s" repeatCount="indefinite" />
        <animate attributeName="opacity" values="0;1;1;1;1;1;1;0" keyTimes="0;0.05;0.2;0.4;0.5;0.7;0.85;1" dur="5s" repeatCount="indefinite" />
      </circle>
      <text x="130" y="122" textAnchor="middle" fill="#8b93a5" fontSize="9">el token es el trabajo que avanza por el proceso</text>
    </svg>
  )
}

export function DefinicionAnimada({
  icono = '🧩',
  etiqueta = 'Definición',
  titulo,
  texto,
  puntos = [],
  herramientas = LIB_DEFECTO,
  tipo = 'token',
  color = '#60a5fa',
}) {
  return (
    <motion.div
      className="bpmn-definicion"
      initial={{ opacity: 0, y: 14 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={{ duration: 0.45, ease: 'easeOut' }}
      style={ESTILO_DEF_CARD}
      role="note"
      aria-label={`${etiqueta}: ${titulo ?? ''}`}
    >
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: 18,
          alignItems: 'center',
          width: '100%',
        }}
      >
        <div style={{ flex: '1 1 300px', minWidth: 0 }}>
          <span
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              padding: '3px 10px',
              borderRadius: 999,
              border: `1px solid ${color}66`,
              background: `${color}1f`,
              color,
              fontSize: 11,
              fontWeight: 800,
              letterSpacing: '0.09em',
              textTransform: 'uppercase',
            }}
          >
            <span aria-hidden="true">{icono}</span>
            {etiqueta}
          </span>

          {titulo && (
            <h4 style={{ margin: '9px 0 5px', color: '#fff', fontSize: '0.98rem', lineHeight: 1.35 }}>
              {titulo}
            </h4>
          )}

          {texto && (
            <p style={{ margin: 0, color: '#a7b0c0', fontSize: '0.83rem', lineHeight: 1.6 }}>
              {texto}
            </p>
          )}

          {puntos.length > 0 && (
            <ul
              style={{
                display: 'grid',
                gap: 4,
                margin: '9px 0 0',
                padding: 0,
                listStyle: 'none',
              }}
            >
              {puntos.map((punto) => (
                <li
                  key={punto}
                  style={{ display: 'flex', gap: 7, color: '#cbd5e1', fontSize: '0.77rem', lineHeight: 1.45 }}
                >
                  <span style={{ color, fontWeight: 800 }} aria-hidden="true">›</span>
                  {punto}
                </li>
              ))}
            </ul>
          )}
        </div>

        <div style={{ flex: '0 1 300px', minWidth: 220 }}>
          <div
            style={{
              borderRadius: 12,
              border: '1px solid #262630',
              background: '#0b0b10',
              padding: 6,
            }}
          >
            <AnimacionDefinicion tipo={tipo} color={color} />
          </div>
        </div>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          width: '100%',
          paddingTop: 10,
          borderTop: '1px dashed #2b2b35',
        }}
      >
        <span style={{ color: '#7f8ea6', fontSize: 10, fontWeight: 800, letterSpacing: '0.08em', textTransform: 'uppercase' }}>
          Animación / diagrama
        </span>
        {herramientas.map((herramienta) => (
          <span key={herramienta} style={ESTILO_LIB_CHIP}>
            <span aria-hidden="true">🛠</span>
            {herramienta}
          </span>
        ))}
      </div>
    </motion.div>
  )
}

/* ================================================================== */
/* 2. CÓMO FUNCIONA · DIAGRAMA DE FLUJO PASO A PASO                   */
/* ================================================================== */

function decisionesPorDefecto(nodos) {
  return Object.fromEntries(
    nodos
      .filter((nodo) => nodo.tipo === 'decision')
      .map((nodo) => [nodo.id, nodo.defecto === 'no' ? 'no' : 'si'])
  )
}

function calcularLayout(nodos, inicio, compacto) {
  const byId = new Map(nodos.map((nodo) => [nodo.id, nodo]))
  const startId = inicio && byId.has(inicio) ? inicio : nodos[0]?.id

  const aristas = []
  for (const nodo of nodos) {
    if (nodo.tipo === 'decision') {
      if (nodo.si && byId.has(nodo.si)) {
        aristas.push({
          id: `${nodo.id}->${nodo.si}`,
          from: nodo.id,
          to: nodo.si,
          cond: 'si',
          label: nodo.etiquetaSi ?? 'Sí',
        })
      }
      if (nodo.no && byId.has(nodo.no)) {
        aristas.push({
          id: `${nodo.id}->${nodo.no}`,
          from: nodo.id,
          to: nodo.no,
          cond: 'no',
          label: nodo.etiquetaNo ?? 'No',
        })
      }
    } else if (nodo.siguiente && byId.has(nodo.siguiente)) {
      aristas.push({
        id: `${nodo.id}->${nodo.siguiente}`,
        from: nodo.id,
        to: nodo.siguiente,
        label: nodo.etiqueta,
      })
    }
  }

  /* Detecta aristas de retorno (ciclos). */
  const salientes = new Map()
  for (const arista of aristas) {
    if (!salientes.has(arista.from)) salientes.set(arista.from, [])
    salientes.get(arista.from).push(arista)
  }
  const enPila = new Set()
  const visitados = new Set()
  const aristasRetorno = new Set()
  const visitar = (id) => {
    visitados.add(id)
    enPila.add(id)
    for (const arista of salientes.get(id) ?? []) {
      if (enPila.has(arista.to)) {
        aristasRetorno.add(arista.id)
      } else if (!visitados.has(arista.to)) {
        visitar(arista.to)
      }
    }
    enPila.delete(id)
  }
  if (startId) visitar(startId)
  for (const nodo of nodos) {
    if (!visitados.has(nodo.id)) visitar(nodo.id)
  }

  /* Hijos del árbol (sin las aristas de retorno). */
  const hijosDe = new Map()
  for (const arista of aristas) {
    if (aristasRetorno.has(arista.id)) continue
    if (!hijosDe.has(arista.from)) hijosDe.set(arista.from, [])
    if (!hijosDe.get(arista.from).includes(arista.to)) {
      hijosDe.get(arista.from).push(arista.to)
    }
  }

  const incluidos = new Set()
  const marcar = (id) => {
    if (incluidos.has(id)) return
    incluidos.add(id)
    for (const hijo of hijosDe.get(id) ?? []) marcar(hijo)
  }
  if (startId) marcar(startId)
  const raicesExtra = nodos.filter((nodo) => !incluidos.has(nodo.id)).map((nodo) => nodo.id)
  for (const id of raicesExtra) marcar(id)

  let hojas = 0
  for (const nodo of nodos) {
    const hijos = (hijosDe.get(nodo.id) ?? []).filter((hijo) => byId.has(hijo))
    if (hijos.length === 0) hojas += 1
  }

  const W = hojas >= 5 ? 152 : hojas === 4 ? 174 : compacto ? 168 : 196
  const H = hojas >= 5 || compacto ? 44 : 50
  const GX = hojas >= 5 ? 16 : hojas === 4 ? 22 : compacto ? 22 : 34
  const GY = hojas >= 5 || compacto ? 26 : 28
  const M = 18
  const R = compacto || hojas >= 5 ? 16 : 19
  const baseW = compacto ? 168 : 196
  const escala = hojas >= 5 ? 0.86 : hojas === 4 ? 0.94 : 1

  const fuenteTarea = (compacto ? 10.2 : 11.4) * escala
  const fuenteDecision = (compacto ? 9.4 : 10.2) * Math.min(1, escala + 0.04)
  const fuenteEvento = (compacto ? 9.8 : 10.5) * escala
  const fuenteBorde = 10.2 * Math.min(1, escala + 0.06)
  const charsTarea = Math.max(12, Math.round((compacto ? 18 : 21) * (W / baseW)))
  const charsDecision = Math.max(11, Math.round(14 * (W / baseW)))
  const charsEvento = Math.max(11, Math.round((compacto ? 15 : 18) * (W / baseW)))

  const pos = new Map()
  const nivel = new Map()
  let cursorX = M + W / 2

  const colocar = (id, depth) => {
    if (pos.has(id)) return pos.get(id)
    nivel.set(id, depth)
    const hijos = (hijosDe.get(id) ?? []).filter((hijo) => byId.has(hijo) && !pos.has(hijo))
    let x
    if (hijos.length === 0) {
      x = cursorX
      cursorX += W + GX
    } else {
      const xs = hijos.map((hijo) => colocar(hijo, depth + 1).x)
      x = (Math.min(...xs) + Math.max(...xs)) / 2
    }
    const punto = { x, y: M + H / 2 + depth * (H + GY) }
    pos.set(id, punto)
    return punto
  }

  if (startId) colocar(startId, 0)
  let maxNivelPrevio = 0
  for (const valor of nivel.values()) maxNivelPrevio = Math.max(maxNivelPrevio, valor)
  let siguienteNivelExtra = maxNivelPrevio + 2
  for (const id of raicesExtra) {
    if (!pos.has(id)) {
      colocar(id, siguienteNivelExtra)
      siguienteNivelExtra += 1
    }
  }

  let maxNivel = 0
  for (const valor of nivel.values()) maxNivel = Math.max(maxNivel, valor)
  let maxX = M + W / 2
  for (const punto of pos.values()) maxX = Math.max(maxX, punto.x)
  const anchoBase = Math.max(M * 2 + W, maxX + W / 2 + M)

  const hayRetorno = aristasRetorno.size > 0
  const filas = maxNivel + 1
  const ancho = anchoBase + (hayRetorno ? 24 : 0)
  const alto = M + filas * H + Math.max(0, filas - 1) * GY + 46

  return {
    W,
    H,
    GX,
    GY,
    M,
    R,
    byId,
    startId,
    nivel,
    pos,
    ancho,
    anchoBase,
    alto,
    aristas,
    aristasRetorno,
    compacto,
    fuenteTarea,
    fuenteDecision,
    fuenteEvento,
    fuenteBorde,
    charsTarea,
    charsDecision,
    charsEvento,
  }
}

function NodoPaso({ nodo, p, estado, L, color }) {
  const activo = estado === 'activo'
  const visitado = estado === 'visitado'
  const opacidad = estado === 'pendiente' ? 0.68 : 1
  const { W, H, R } = L
  const bordeActivo = '#facc15'

  if (nodo.tipo === 'inicio' || nodo.tipo === 'fin') {
    const esFin = nodo.tipo === 'fin'
    return (
      <g opacity={opacidad}>
        {activo && (
          <circle cx={p.x} cy={p.y} r={R + 7} fill="none" stroke={bordeActivo} strokeWidth="2" strokeDasharray="5 4">
            <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
          </circle>
        )}
        <circle
          cx={p.x}
          cy={p.y}
          r={R}
          fill={esFin ? '#2a0f14' : '#0d2a1b'}
          stroke={esFin ? '#f87171' : '#4ade80'}
          strokeWidth={esFin ? 4 : 2.4}
          style={activo ? { filter: 'drop-shadow(0 0 8px rgba(250,204,21,.55))' } : undefined}
        />
        <TextoLineas
          lineas={partirTexto(nodo.label, L.charsEvento, 3)}
          x={p.x}
          y={p.y + R + L.fuenteEvento + 6}
          clase="bpmn-evento-label"
          ancho={L.fuenteEvento}
          interlineado={L.fuenteEvento * 1.06}
        />
        {visitado && !activo && <circle cx={p.x} cy={p.y} r={3} fill="#4ade80" opacity="0.85" />}
      </g>
    )
  }

  if (nodo.tipo === 'decision') {
    const hw = W / 2
    const hh = H / 2
    return (
      <g opacity={opacidad}>
        {activo && (
          <polygon
            points={`${p.x},${p.y - hh - 6} ${p.x + hw + 6},${p.y} ${p.x},${p.y + hh + 6} ${p.x - hw - 6},${p.y}`}
            fill="none"
            stroke={bordeActivo}
            strokeWidth="2"
            strokeDasharray="5 4"
          >
            <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
          </polygon>
        )}
        <polygon
          points={`${p.x},${p.y - hh} ${p.x + hw},${p.y} ${p.x},${p.y + hh} ${p.x - hw},${p.y}`}
          fill="#2c2109"
          stroke={activo ? bordeActivo : '#fbbf24'}
          strokeWidth={activo ? 2.6 : 2}
        />
        <TextoLineas
          lineas={partirTexto(nodo.label, L.charsDecision, 4)}
          x={p.x}
          y={p.y}
          clase="bpmn-decision-label"
          ancho={L.fuenteDecision}
          interlineado={L.fuenteDecision * 1.03}
        />
        {visitado && !activo && <circle cx={p.x} cy={p.y - hh - 9} r={3} fill="#fbbf24" />}
      </g>
    )
  }

  const esExcepcion = nodo.tipo === 'excepcion'
  const trazo = esExcepcion ? '#f87171' : activo ? bordeActivo : '#3b82f6'
  const fondo = esExcepcion ? '#2a0f14' : '#10233f'
  return (
    <g opacity={opacidad}>
      {activo && (
        <rect
          x={p.x - W / 2 - 5}
          y={p.y - H / 2 - 5}
          width={W + 10}
          height={H + 10}
          rx="13"
          fill="none"
          stroke={bordeActivo}
          strokeWidth="2"
          strokeDasharray="5 4"
        >
          <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
        </rect>
      )}
      <rect
        x={p.x - W / 2}
        y={p.y - H / 2}
        width={W}
        height={H}
        rx="10"
        fill={fondo}
        stroke={trazo}
        strokeWidth={activo ? 2.4 : 1.6}
      />
      <rect
        x={p.x - W / 2}
        y={p.y - H / 2}
        width={W}
        height="4"
        rx="2"
        fill={esExcepcion ? '#f87171' : color}
        opacity="0.95"
      />
      <TextoLineas
        lineas={partirTexto(nodo.label, L.charsTarea, 4)}
        x={p.x}
        y={p.y + 2}
        clase="bpmn-tarea-label"
        ancho={L.fuenteTarea}
        interlineado={L.fuenteTarea * 1.04}
      />
      {visitado && !activo && <circle cx={p.x - W / 2 + 9} cy={p.y - H / 2 + 12} r={3} fill="#4ade80" />}
    </g>
  )
}

export function FlujoPasoAPaso({
  titulo,
  subtitulo,
  nodos = [],
  inicio,
  compacto = false,
  nota,
  color = '#60a5fa',
  icono = '🧭',
}) {
  const uid = useId().replace(/[:]/g, '')
  const marcador = `${uid}-flecha`
  const marcadorActivo = `${uid}-flecha-activa`

  const L = useMemo(
    () => calcularLayout(nodos, inicio, compacto),
    [nodos, inicio, compacto]
  )
  const { byId, startId, pos, ancho, anchoBase, alto, aristas } = L

  const [ruta, setRuta] = useState(() => (startId ? [startId] : []))
  const [decisiones, setDecisiones] = useState(() => decisionesPorDefecto(nodos))
  const [auto, setAuto] = useState(false)
  const [aviso, setAviso] = useState('Token colocado en el inicio del flujo.')

  const actualId = ruta[ruta.length - 1]
  const actual = byId.get(actualId)
  const esDecision = actual?.tipo === 'decision' && (actual.si || actual.no)

  const aristasActivas = useMemo(() => {
    const set = new Set()
    for (let i = 1; i < ruta.length; i++) set.add(`${ruta[i - 1]}->${ruta[i]}`)
    return set
  }, [ruta])

  const siguiente = (eleccion) => {
    if (!actual) return false
    const valor = eleccion ?? decisiones[actualId] ?? 'si'
    const destino = actual.tipo === 'decision' ? (valor === 'no' ? actual.no : actual.si) : actual.siguiente
    if (!destino || !byId.has(destino)) return false
    setRuta((prev) => [...prev, destino])
    setAviso(`El token avanza: ${actual.label} → ${byId.get(destino)?.label ?? destino}.`)
    return true
  }

  useEffect(() => {
    if (!auto) return undefined
    const timer = setInterval(() => {
      if (!actual || actual.tipo === 'fin') {
        setAuto(false)
        return
      }
      if (actual.tipo === 'decision' && (actual.si || actual.no)) {
        setAuto(false)
        setAviso('Pausa guiada: elige Sí o No en la compuerta para continuar.')
        return
      }
      if (!siguiente()) setAuto(false)
    }, 1200)
    return () => clearInterval(timer)
  })

  const anterior = () => {
    setAuto(false)
    setRuta((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
    setAviso('El token retrocede un paso.')
  }

  const elegir = (valor) => {
    setAuto(false)
    setDecisiones((prev) => ({ ...prev, [actualId]: valor }))
    siguiente(valor)
  }

  const reiniciar = () => {
    setAuto(false)
    setRuta(startId ? [startId] : [])
    setDecisiones(decisionesPorDefecto(nodos))
    setAviso('Simulación reiniciada en el inicio del flujo.')
  }

  const terminado = actual?.tipo === 'fin'
  const decisionActual = esDecision ? decisiones[actualId] ?? 'si' : null
  const etiquetaSi = actual?.etiquetaSi ?? 'Sí'
  const etiquetaNo = actual?.etiquetaNo ?? 'No'

  const estadoDe = (id) => {
    if (id === actualId) return 'activo'
    return ruta.includes(id) ? 'visitado' : 'pendiente'
  }

  return (
    <div className={`bpmn-proceso ${compacto ? 'bpmn-proceso--compacto' : ''}`}>
      {(titulo || subtitulo) && (
        <div className="bpmn-proceso__head">
          <span className="bpmn-proceso__icono" aria-hidden="true">{icono}</span>
          <div>
            <h4>{titulo}</h4>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
        </div>
      )}

      <div style={ESTILO_PANEL}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
          <button
            type="button"
            onClick={anterior}
            disabled={ruta.length <= 1}
            style={{ ...ESTILO_BTN, opacity: ruta.length <= 1 ? 0.45 : 1 }}
          >
            ⟵ Anterior
          </button>
          <button
            type="button"
            onClick={() => {
              setAuto(false)
              siguiente()
            }}
            disabled={terminado}
            style={{ ...ESTILO_BTN_PRIMARIO, opacity: terminado ? 0.45 : 1 }}
          >
            Siguiente ⟶
          </button>
          <button
            type="button"
            onClick={() => setAuto((valor) => !valor)}
            disabled={terminado}
            style={{
              ...(auto ? ESTILO_BTN_WARN : ESTILO_BTN_OK),
              opacity: terminado ? 0.45 : 1,
            }}
          >
            {auto ? '⏸ Pausar' : '▶ Auto'}
          </button>
          <button type="button" onClick={reiniciar} style={ESTILO_BTN}>
            ↺ Reiniciar
          </button>
        </div>

        <span style={{ color: '#94a3b8', fontSize: 11.5 }}>
          Paso <strong style={{ color: '#facc15' }}>{ruta.length}</strong>
          {actual ? ` · ${actual.label}` : ''}
          {terminado ? ' · flujo completado' : ''}
        </span>
      </div>

      {esDecision && (
        <div
          style={{
            padding: '10px 12px',
            marginBottom: 10,
            borderRadius: 10,
            border: '1px solid rgba(251,191,36,.45)',
            background: 'rgba(251,191,36,.08)',
            animation: 'bpmn-pop 0.24s ease-out',
          }}
        >
          <strong style={{ display: 'block', color: '#fde68a', fontSize: 12.5 }}>
            Compuerta activa · {actual.label}
          </strong>
          <p style={{ margin: '3px 0 8px', color: '#d6c9a4', fontSize: 11.5, lineHeight: 1.5 }}>
            Elige la condición para ver cómo cambia el camino activo del flujo.
          </p>
          <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
            <button
              type="button"
              onClick={() => elegir('si')}
              style={{
                ...ESTILO_BTN_OK,
                borderColor: decisionActual === 'si' ? '#86efac' : '#22c55e',
                boxShadow: decisionActual === 'si' ? '0 0 0 2px rgba(74,222,128,.35)' : 'none',
              }}
            >
              {etiquetaSi} → {actual.siTexto ?? byId.get(actual.si)?.label ?? 'salida principal'}
            </button>
            <button
              type="button"
              onClick={() => elegir('no')}
              style={{
                ...ESTILO_BTN_WARN,
                borderColor: decisionActual === 'no' ? '#fcd34d' : '#f59e0b',
                boxShadow: decisionActual === 'no' ? '0 0 0 2px rgba(251,191,36,.35)' : 'none',
              }}
            >
              {etiquetaNo} → {actual.noTexto ?? byId.get(actual.no)?.label ?? 'ruta alternativa'}
            </button>
          </div>
        </div>
      )}

      <div className="bpmn-scroll">
        <svg
          viewBox={`0 0 ${ancho} ${alto}`}
          style={{ display: 'block', width: '100%', maxWidth: ancho, margin: '0 auto', height: 'auto' }}
          role="img"
          aria-label={titulo || 'Diagrama de flujo paso a paso'}
        >
          <defs>
            <marker
              id={marcador}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#7c8aa5" />
            </marker>
            <marker
              id={marcadorActivo}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#facc15" />
            </marker>
            <pattern id={`${uid}-grid`} width="26" height="26" patternUnits="userSpaceOnUse">
              <path d="M 26 0 L 0 0 0 26" fill="none" stroke="rgba(148,163,184,.07)" strokeWidth="1" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={ancho} height={alto} fill={`url(#${uid}-grid)`} />

          {aristas.map((arista) => {
            const desde = byId.get(arista.from)
            const hasta = byId.get(arista.to)
            const pa = pos.get(arista.from)
            const pb = pos.get(arista.to)
            if (!desde || !hasta || !pa || !pb) return null

            const activa = aristasActivas.has(arista.id)
            const nivelDesde = L.nivel.get(arista.from) ?? 0
            const nivelHasta = L.nivel.get(arista.to) ?? 0
            const retro = L.aristasRetorno.has(arista.id) || nivelHasta <= nivelDesde
            const esEvento = (nodo) => nodo.tipo === 'inicio' || nodo.tipo === 'fin'
            const bordeAbajo = esEvento(desde) ? L.R : L.H / 2
            const bordeArriba = esEvento(hasta) ? L.R : L.H / 2
            const bordeLateral = (nodo) => (esEvento(nodo) ? L.R : L.W / 2)

            let d = ''
            let lx = 0
            let ly = 0
            if (retro) {
              const ladoIzquierdo = pa.x <= anchoBase / 2
              const xLado = ladoIzquierdo ? 9 : ancho - 9
              const signo = ladoIzquierdo ? -1 : 1
              const sx = pa.x + signo * bordeLateral(desde)
              const tx = pb.x + signo * bordeLateral(hasta)
              if (nivelHasta === nivelDesde) {
                const yBajo = Math.max(pa.y, pb.y) + Math.max(L.H / 2, L.R) + 18
                d = `M ${pa.x} ${pa.y + bordeAbajo} C ${pa.x} ${yBajo}, ${pb.x} ${yBajo}, ${pb.x} ${pb.y + bordeAbajo}`
                lx = (pa.x + pb.x) / 2
                ly = yBajo + 9
              } else {
                d = `M ${sx} ${pa.y} C ${xLado} ${pa.y}, ${xLado} ${pb.y}, ${tx} ${pb.y}`
                lx = (sx + xLado) / 2
                ly = pa.y - 9
              }
            } else {
              const y1 = pa.y + bordeAbajo
              const y2 = pb.y - bordeArriba
              const dy = Math.max(20, y2 - y1)
              const cur = Math.max(14, dy * 0.5)
              d = `M ${pa.x} ${y1} C ${pa.x} ${y1 + cur}, ${pb.x} ${y2 - cur}, ${pb.x} ${y2}`
              lx = pa.x + (pb.x - pa.x) * 0.55
              ly = (y1 + y2) / 2
            }

            const colorTexto = activa
              ? '#fef08a'
              : arista.cond === 'no'
                ? '#fbbf24'
                : arista.cond === 'si'
                  ? '#86efac'
                  : '#cbd5e1'
            const anchoEtiqueta = arista.label
              ? Math.max(22, String(arista.label).length * L.fuenteBorde * 0.58 + 14)
              : 0

            return (
              <g key={arista.id}>
                <path
                  d={d}
                  fill="none"
                  stroke={activa ? '#facc15' : '#7c8aa5'}
                  strokeWidth={activa ? 2.6 : 1.7}
                  markerEnd={`url(#${activa ? marcadorActivo : marcador})`}
                />
                {arista.label && (
                  <>
                    <rect
                      x={lx - anchoEtiqueta / 2}
                      y={ly - L.fuenteBorde * 0.85}
                      width={anchoEtiqueta}
                      height={L.fuenteBorde * 1.7}
                      rx={L.fuenteBorde * 0.85}
                      fill="#0b0b10"
                      stroke={activa ? '#facc15' : colorTexto}
                      strokeOpacity="0.45"
                      strokeWidth="1"
                    />
                    <text
                      x={lx}
                      y={ly + L.fuenteBorde * 0.34}
                      textAnchor="middle"
                      fontSize={L.fuenteBorde}
                      fontWeight="800"
                      fill={colorTexto}
                    >
                      {arista.label}
                    </text>
                  </>
                )}
              </g>
            )
          })}

          {nodos.map((nodo) => {
            const p = pos.get(nodo.id)
            if (!p) return null
            return (
              <NodoPaso
                key={nodo.id}
                nodo={nodo}
                p={p}
                estado={estadoDe(nodo.id)}
                L={L}
                color={color}
              />
            )
          })}
        </svg>
      </div>

      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          gap: 6,
          marginTop: 8,
          padding: '6px 9px',
          borderRadius: 8,
          background: '#0d1016',
          border: '1px solid #252836',
          color: '#9aa7bb',
          fontSize: 10.5,
          lineHeight: 1.5,
        }}
        aria-live="polite"
      >
        <span style={{ color: '#facc15', fontWeight: 800 }}>Estado</span>
        <span style={{ flex: '1 1 240px' }}>{aviso}</span>
        <span style={{ color: '#64748b' }}>
          {ruta.map((id) => byId.get(id)?.label ?? id).join(' → ')}
        </span>
      </div>

      {nota && <p className="bpmn-nota">{nota}</p>}
    </div>
  )
}

/* ================================================================== */
/* 3. PROCESO SVG INTERACTIVO (TOKEN PASO A PASO)                     */
/* ================================================================== */

export default function FlujoProceso({
  titulo,
  subtitulo,
  roles = [],
  nodos = [],
  ramas = [],
  compacto = false,
  nota,
  numero,
  icono = '⚙️',
  definicion,
  interactivo = true,
}) {
  const M = compacto ? COMPACTO : NORMAL
  const uid = useId().replace(/[:]/g, '')
  const colorRol = Object.fromEntries(roles.map((r) => [r.nombre, r.color]))
  const n = nodos.length
  const maxNivel = Math.max(0, ...ramas.map((r) => r.nivel ?? 1))

  const posiciones = new Map()
  nodos.forEach((nodo, i) => {
    const izquierda = M.MARGIN + i * (M.NODE_W + M.GAP)
    posiciones.set(nodo.id, {
      ...nodo,
      x: izquierda + M.NODE_W / 2,
      y: M.MAIN_Y,
    })
  })

  /* Las ramas pueden colgar de otra rama (por ejemplo, una compuerta dentro
     de una rama). Se procesan por nivel para conocer primero las posiciones
     de sus nodos padre. */
  const posicionesTodas = new Map(posiciones)
  const ramasLayout = []
  const ramasOrdenadas = ramas
    .map((rama, indice) => ({ rama, indice }))
    .sort((a, b) => (a.rama.nivel ?? 1) - (b.rama.nivel ?? 1) || a.indice - b.indice)

  for (const { rama, indice } of ramasOrdenadas) {
    const origen = posicionesTodas.get(rama.desde)
    const nivel = rama.nivel ?? 1
    const y = M.MAIN_Y + M.BRANCH_STEP * nivel
    const anchoCadena =
      rama.nodos.length * M.NODE_W + (rama.nodos.length - 1) * M.GAP
    let inicioX = (origen?.x ?? M.MARGIN) + (rama.desplazamiento ?? 0)
    inicioX = Math.max(M.MARGIN + M.NODE_W / 2, inicioX)
    const centroCadena = inicioX + anchoCadena / 2
    const nodosRama = rama.nodos.map((nodo, j) => ({
      ...nodo,
      x: inicioX + j * (M.NODE_W + M.GAP),
      y,
    }))
    for (const nodo of nodosRama) posicionesTodas.set(nodo.id, nodo)
    ramasLayout.push({
      ...rama,
      indice,
      origen,
      nivel,
      y,
      nodosRama,
      finCadena: nodosRama[nodosRama.length - 1],
      anchoCadena,
      inicioX,
      centroCadena,
    })
  }
  ramasLayout.sort((a, b) => a.indice - b.indice)
  const retornos = ramasLayout.filter((r) => r.vuelveA)

  const anchoBase = M.MARGIN * 2 + n * M.NODE_W + Math.max(0, n - 1) * M.GAP
  const anchoRamas = Math.max(
    0,
    ...ramasLayout.map((r) => r.inicioX - M.NODE_W / 2 + r.anchoCadena + M.MARGIN),
  )
  const ancho = Math.max(compacto ? 760 : 980, anchoBase, anchoRamas)
  const alto =
    M.MAIN_Y +
    M.BRANCH_STEP * maxNivel +
    (retornos.length ? 50 + retornos.length * 20 : 0) +
    (compacto ? 64 : 82)

  const marcador = `${uid}-flecha`
  const marcadorActivo = `${uid}-flecha-activa`

  /* ---------- Grafo de simulación ---------- */

  const grafo = useMemo(() => {
    const byId = new Map()
    for (const nodo of nodos) byId.set(nodo.id, { ...nodo, enRama: false })
    for (const rama of ramas) {
      for (const nodo of rama.nodos) byId.set(nodo.id, { ...nodo, enRama: true })
    }
    const salidas = new Map()
    const conectar = (from, to, tipo) => {
      if (!salidas.has(from)) salidas.set(from, [])
      salidas.get(from).push({ to, tipo })
    }
    for (let i = 0; i < nodos.length - 1; i++) {
      conectar(nodos[i].id, nodos[i + 1].id, 'principal')
    }
    for (const rama of ramas) {
      rama.nodos.forEach((nodo, j) => {
        if (j === 0) conectar(rama.desde, nodo.id, 'rama')
        else conectar(rama.nodos[j - 1].id, nodo.id, 'rama')
      })
      if (rama.vuelveA) {
        conectar(rama.nodos[rama.nodos.length - 1].id, rama.vuelveA, 'retorno')
      }
    }
    return { byId, salidas }
  }, [nodos, ramas])

  const inicioId = nodos[0]?.id ?? null
  const [ruta, setRuta] = useState(() => (inicioId ? [inicioId] : []))
  const [decisiones, setDecisiones] = useState({})
  const [auto, setAuto] = useState(false)
  const [aviso, setAviso] = useState('Token colocado en el evento de inicio.')

  const actualId = ruta[ruta.length - 1] ?? inicioId
  const actual = grafo.byId.get(actualId)

  const aristasActivas = useMemo(() => {
    const set = new Set()
    for (let i = 1; i < ruta.length; i++) set.add(`${ruta[i - 1]}->${ruta[i]}`)
    return set
  }, [ruta])

  const avanzar = (eleccion) => {
    if (!actual) return false
    const salidas = grafo.salidas.get(actualId) ?? []
    if (!salidas.length) return false

    let elegida = salidas[0]
    if (actual.tipo === 'decision' && salidas.length > 1) {
      const valor = eleccion ?? decisiones[actualId] ?? 'principal'
      const rama = salidas.find((s) => s.tipo === 'rama')
      const principal =
        salidas.find((s) => s.tipo === 'principal') ??
        salidas.find((s) => s.tipo === 'retorno') ??
        salidas[0]
      elegida = valor === 'rama' ? rama ?? principal : principal
    }

    setRuta((prev) => [...prev, elegida.to])
    setAviso(`${actual.label} → ${grafo.byId.get(elegida.to)?.label ?? elegida.to}.`)
    return true
  }

  useEffect(() => {
    if (!auto || !interactivo) return undefined
    const timer = setInterval(() => {
      if (!actual || actual.tipo === 'fin') {
        setAuto(false)
        return
      }
      const salidas = grafo.salidas.get(actualId) ?? []
      const tieneRama = actual.tipo === 'decision' && salidas.some((s) => s.tipo === 'rama')
      if (tieneRama) {
        setAuto(false)
        setAviso('Pausa guiada: la compuerta necesita una decisión manual (Sí / No).')
        return
      }
      if (!avanzar()) setAuto(false)
    }, 1150)
    return () => clearInterval(timer)
  })

  const atras = () => {
    setAuto(false)
    setRuta((prev) => (prev.length > 1 ? prev.slice(0, -1) : prev))
    setAviso('El token retrocede un paso.')
  }

  const elegir = (valor) => {
    setAuto(false)
    setDecisiones((prev) => ({ ...prev, [actualId]: valor }))
    avanzar(valor)
  }

  const reiniciar = () => {
    setAuto(false)
    setRuta(inicioId ? [inicioId] : [])
    setDecisiones({})
    setAviso('Simulación reiniciada en el evento de inicio.')
  }

  const opcionesRama = (grafo.salidas.get(actualId) ?? []).filter((s) => s.tipo === 'rama')
  const ramaDesdeActual = ramas.find((r) => r.desde === actualId)
  const puedeDecidir = actual?.tipo === 'decision' && opcionesRama.length > 0
  const terminado = actual?.tipo === 'fin'
  const eleccionActual = decisiones[actualId] ?? 'principal'
  const estadoDe = (id) => {
    if (!interactivo) return 'visitado'
    if (id === actualId) return 'activo'
    return ruta.includes(id) ? 'visitado' : 'pendiente'
  }

  function etiquetaRol(nodo, x, y) {
    if (!nodo.rol) return null
    return (
      <text
        x={x}
        y={y}
        textAnchor="middle"
        className="bpmn-rol"
        fill={colorRol[nodo.rol] ?? '#94a3b8'}
      >
        {nodo.rol}
      </text>
    )
  }

  function Nodo({ nodo, estado = 'visitado' }) {
    const { x, y, tipo } = nodo
    const activo = estado === 'activo'
    const visitado = estado === 'visitado'
    const opacidad = estado === 'pendiente' ? 0.6 : 1

    if (tipo === 'inicio' || tipo === 'fin' || tipo === 'evento') {
      const esFin = tipo === 'fin'
      const esEvento = tipo === 'evento'
      return (
        <g opacity={opacidad}>
          {activo && (
            <circle
              cx={x}
              cy={y}
              r={M.CIRCLE_R + 7}
              fill="none"
              stroke="#facc15"
              strokeWidth="2"
              strokeDasharray="5 4"
            >
              <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
            </circle>
          )}
          {esEvento && (
            <circle
              cx={x}
              cy={y}
              r={M.CIRCLE_R + 5}
              fill="none"
              stroke="#8b9bb4"
              strokeWidth="1.4"
              opacity="0.65"
            />
          )}
          <circle
            cx={x}
            cy={y}
            r={M.CIRCLE_R}
            fill={esFin ? '#2a0f14' : esEvento ? '#0e1c2e' : '#0d2a1b'}
            stroke={activo ? '#facc15' : esFin ? '#f87171' : esEvento ? '#93c5fd' : '#4ade80'}
            strokeWidth={esFin ? 4 : esEvento ? 2 : 2.5}
          />
          {esEvento && (
            <circle
              cx={x}
              cy={y}
              r={M.CIRCLE_R - 6}
              fill="none"
              stroke="#93c5fd"
              strokeWidth="1.4"
            />
          )}
          <TextoLineas
            lineas={partirTexto(nodo.label, compacto ? 14 : 18)}
            x={x}
            y={y + M.CIRCLE_R + (compacto ? 18 : 22)}
            clase="bpmn-evento-label"
            ancho={compacto ? 9.5 : 10.5}
            interlineado={10.5}
          />
          {visitado && !activo && <circle cx={x} cy={y} r={3} fill="#4ade80" />}
        </g>
      )
    }

    if (tipo === 'decision') {
      const hw = M.DIAMOND_HW
      const hh = M.DIAMOND_HH
      const lineas = partirTexto(nodo.label, compacto ? 10 : 12)
      return (
        <g opacity={opacidad}>
          {activo && (
            <polygon
              points={`${x},${y - hh - 6} ${x + hw + 6},${y} ${x},${y + hh + 6} ${x - hw - 6},${y}`}
              fill="none"
              stroke="#facc15"
              strokeWidth="2"
              strokeDasharray="5 4"
            >
              <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
            </polygon>
          )}
          {etiquetaRol(nodo, x, y - hh - 8)}
          <polygon
            points={`${x},${y - hh} ${x + hw},${y} ${x},${y + hh} ${x - hw},${y}`}
            fill="#2c2109"
            stroke={activo ? '#facc15' : '#fbbf24'}
            strokeWidth={activo ? 2.6 : 2}
          />
          <polygon
            points={`${x},${y - hh + 5} ${x + hw - 6},${y} ${x},${y + hh - 5} ${x - hw + 6},${y}`}
            fill="rgba(251,191,36,.07)"
            stroke="rgba(251,191,36,.28)"
            strokeWidth="1"
          />
          <TextoLineas
            lineas={lineas}
            x={x}
            y={y}
            clase="bpmn-decision-label"
            ancho={compacto ? 7.6 : 8.4}
            interlineado={9}
          />
          {visitado && !activo && <circle cx={x} cy={y - hh - 9} r={3} fill="#fbbf24" />}
        </g>
      )
    }

    // Tarea / subproceso
    const anchoNodo = M.NODE_W
    const altoNodo = M.NODE_H
    const lineas = partirTexto(nodo.label, compacto ? 16 : 18)
    return (
      <g opacity={opacidad}>
        {activo && (
          <rect
            x={x - anchoNodo / 2 - 5}
            y={y - altoNodo / 2 - 5}
            width={anchoNodo + 10}
            height={altoNodo + 10}
            rx="13"
            fill="none"
            stroke="#facc15"
            strokeWidth="2"
            strokeDasharray="5 4"
          >
            <animate attributeName="opacity" values="1;0.35;1" dur="1.6s" repeatCount="indefinite" />
          </rect>
        )}
        <rect
          x={x - anchoNodo / 2}
          y={y - altoNodo / 2}
          width={anchoNodo}
          height={altoNodo}
          rx="10"
          fill="#10233f"
          stroke={activo ? '#facc15' : '#3b82f6'}
          strokeWidth={activo ? 2.2 : 1.6}
        />
        <rect
          x={x - anchoNodo / 2}
          y={y - altoNodo / 2}
          width={anchoNodo}
          height="4"
          rx="2"
          fill={colorRol[nodo.rol] ?? '#3b82f6'}
          opacity="0.95"
        />
        <TextoLineas
          lineas={lineas}
          x={x}
          y={y - (nodo.rol ? 5 : 0)}
          clase="bpmn-tarea-label"
          ancho={compacto ? 9.5 : 10.5}
          interlineado={10.5}
        />
        {etiquetaRol(nodo, x, y + altoNodo / 2 - 9)}
        {visitado && !activo && <circle cx={x - anchoNodo / 2 + 9} cy={y - altoNodo / 2 + 12} r={3} fill="#4ade80" />}
      </g>
    )
  }

  function Flecha({ x1, y1, x2, y2, etiqueta, color = '#7c8aa5', discontinuo = false, activa = false }) {
    const medioX = (x1 + x2) / 2
    return (
      <g>
        <line
          x1={x1}
          y1={y1}
          x2={x2}
          y2={y2}
          stroke={activa ? '#facc15' : color}
          strokeWidth={activa ? 2.4 : 1.7}
          strokeDasharray={discontinuo ? '6 5' : undefined}
          markerEnd={`url(#${activa ? marcadorActivo : marcador})`}
        />
        {etiqueta && (
          <text
            x={medioX}
            y={y1 - 7}
            textAnchor="middle"
            className="bpmn-condicion"
            fill={activa ? '#fef08a' : undefined}
          >
            {etiqueta}
          </text>
        )}
      </g>
    )
  }

  return (
    <div className={`bpmn-proceso ${compacto ? 'bpmn-proceso--compacto' : ''}`}>
      {(titulo || subtitulo) && (
        <div className="bpmn-proceso__head">
          <span className="bpmn-proceso__icono" aria-hidden="true">
            {icono}
          </span>
          <div>
            <h4>
              {numero != null && <span className="bpmn-proceso__num">{numero}</span>}
              {titulo}
            </h4>
            {subtitulo && <p>{subtitulo}</p>}
          </div>
        </div>
      )}

      {definicion && (
        <DefinicionAnimada
          icono={definicion.icono ?? '🧠'}
          etiqueta={definicion.etiqueta ?? 'Definición'}
          titulo={definicion.titulo}
          texto={definicion.texto}
          puntos={definicion.puntos}
          herramientas={definicion.herramientas}
          tipo={definicion.tipo ?? 'compuerta'}
          color={definicion.color ?? '#60a5fa'}
        />
      )}

      {roles.length > 0 && (
        <div className="bpmn-leyenda" aria-label="Roles del proceso">
          {roles.map((r) => (
            <span key={r.nombre} className="bpmn-leyenda__rol">
              <i style={{ background: r.color }} />
              {r.nombre}
            </span>
          ))}
          <span className="bpmn-leyenda__formas">
            <i className="bpmn-forma bpmn-forma--evento" /> evento
            <i className="bpmn-forma bpmn-forma--tarea" /> tarea
            <i className="bpmn-forma bpmn-forma--decision" /> decisión
          </span>
        </div>
      )}

      {interactivo && (
        <>
          <div style={ESTILO_PANEL}>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: 6, alignItems: 'center' }}>
              <button
                type="button"
                onClick={atras}
                disabled={ruta.length <= 1}
                style={{ ...ESTILO_BTN, opacity: ruta.length <= 1 ? 0.45 : 1 }}
              >
                ⟵ Anterior
              </button>
              <button
                type="button"
                onClick={() => {
                  setAuto(false)
                  avanzar()
                }}
                disabled={terminado}
                style={{ ...ESTILO_BTN_PRIMARIO, opacity: terminado ? 0.45 : 1 }}
              >
                Siguiente ⟶
              </button>
              <button
                type="button"
                onClick={() => setAuto((valor) => !valor)}
                disabled={terminado}
                style={{
                  ...(auto ? ESTILO_BTN_WARN : ESTILO_BTN_OK),
                  opacity: terminado ? 0.45 : 1,
                }}
              >
                {auto ? '⏸ Pausar' : '▶ Auto'}
              </button>
              <button type="button" onClick={reiniciar} style={ESTILO_BTN}>
                ↺ Reiniciar
              </button>
            </div>
            <span style={{ color: '#94a3b8', fontSize: 11.5 }}>
              Paso <strong style={{ color: '#facc15' }}>{ruta.length}</strong>
              {actual ? ` · ${actual.label}` : ''}
            </span>
          </div>

          {puedeDecidir && (
            <div
              style={{
                padding: '9px 11px',
                marginBottom: 10,
                borderRadius: 10,
                border: '1px solid rgba(251,191,36,.45)',
                background: 'rgba(251,191,36,.08)',
                animation: 'bpmn-pop 0.24s ease-out',
              }}
            >
              <strong style={{ display: 'block', color: '#fde68a', fontSize: 12 }}>
                Compuerta · {actual.label}
              </strong>
              <p style={{ margin: '3px 0 8px', color: '#d6c9a4', fontSize: 11.5, lineHeight: 1.45 }}>
                Elige la condición para cambiar el camino activo del flujo.
              </p>
              <div style={{ display: 'flex', flexWrap: 'wrap', gap: 7 }}>
                <button
                  type="button"
                  onClick={() => elegir('principal')}
                  style={{
                    ...ESTILO_BTN_OK,
                    boxShadow: eleccionActual === 'principal' ? '0 0 0 2px rgba(74,222,128,.35)' : 'none',
                  }}
                >
                  {actual.salida ?? 'Sí'} →{' '}
                  {grafo.byId.get(
                    (grafo.salidas.get(actualId) ?? []).find((s) => s.tipo === 'principal')?.to ?? '',
                  )?.label ?? 'salida principal'}
                </button>
                <button
                  type="button"
                  onClick={() => elegir('rama')}
                  style={{
                    ...ESTILO_BTN_WARN,
                    boxShadow: eleccionActual === 'rama' ? '0 0 0 2px rgba(251,191,36,.35)' : 'none',
                  }}
                >
                  {ramaDesdeActual?.etiqueta ?? 'Rama alternativa'} →{' '}
                  {grafo.byId.get(opcionesRama[0]?.to ?? '')?.label ?? 'ruta alternativa'}
                </button>
              </div>
            </div>
          )}

          <div
            style={{
              display: 'flex',
              flexWrap: 'wrap',
              alignItems: 'center',
              gap: 6,
              marginBottom: 8,
              padding: '6px 9px',
              borderRadius: 8,
              background: '#0d1016',
              border: '1px solid #252836',
              color: '#9aa7bb',
              fontSize: 10.5,
              lineHeight: 1.5,
            }}
            aria-live="polite"
          >
            <span style={{ color: '#facc15', fontWeight: 800 }}>Estado</span>
            <span style={{ flex: '1 1 220px' }}>{aviso}</span>
            <span style={{ color: '#64748b' }}>
              {ruta.map((id) => grafo.byId.get(id)?.label ?? id).join(' → ')}
            </span>
          </div>
        </>
      )}

      <div className="bpmn-scroll">
        <svg
          className="bpmn-svg"
          viewBox={`0 0 ${ancho} ${alto}`}
          role="img"
          aria-label={titulo || 'Diagrama BPMN'}
        >
          <defs>
            <marker
              id={marcador}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#7c8aa5" />
            </marker>
            <marker
              id={marcadorActivo}
              viewBox="0 0 10 10"
              refX="9"
              refY="5"
              markerWidth="7"
              markerHeight="7"
              orient="auto-start-reverse"
            >
              <path d="M 0 0 L 10 5 L 0 10 z" fill="#facc15" />
            </marker>
            <pattern
              id={`${uid}-grid`}
              width="26"
              height="26"
              patternUnits="userSpaceOnUse"
            >
              <path d="M 26 0 L 0 0 0 26" fill="none" stroke="rgba(148,163,184,.07)" strokeWidth="1" />
            </pattern>
          </defs>

          <rect x="0" y="0" width={ancho} height={alto} fill={`url(#${uid}-grid)`} />

          {/* Flujo principal */}
          {nodos.map((nodo, i) => {
            const actualPos = posiciones.get(nodo.id)
            if (i === 0) return null
            const anterior = posiciones.get(nodos[i - 1].id)
            const x1 = anterior.x + extremoDerecho(anterior, M)
            const x2 = actualPos.x - extremoIzquierdo(actualPos, M)
            return (
              <Flecha
                key={`principal-${nodo.id}`}
                x1={x1}
                y1={M.MAIN_Y}
                x2={x2}
                y2={M.MAIN_Y}
                activa={aristasActivas.has(`${anterior.id}->${nodo.id}`)}
                etiqueta={
                  anterior.tipo === 'decision'
                    ? anterior.salida ?? 'Sí'
                    : undefined
                }
              />
            )
          })}

          {/* Conectores y ramas */}
          {ramasLayout.map((rama) => {
            const origen = rama.origen
            if (!origen) return null
            const primero = rama.nodosRama[0]
            const origenAbajo = origen.y + extremoAbajo(origen, M)
            const yEntrada = primero.y - M.NODE_H / 2
            const codoY = yEntrada - 14
            const path =
              Math.abs(primero.x - origen.x) < 1
                ? `M ${origen.x} ${origenAbajo} L ${primero.x} ${yEntrada}`
                : `M ${origen.x} ${origenAbajo} L ${origen.x} ${codoY} L ${primero.x} ${codoY} L ${primero.x} ${yEntrada}`

            const nodosRama = rama.nodosRama
            const ultimo = rama.finCadena
            const objetivo = rama.vuelveA
              ? posicionesTodas.get(rama.vuelveA)
              : null
            const indiceRetorno = rama.vuelveA
              ? retornos.findIndex((r) => r.indice === rama.indice)
              : -1
            const yRetorno =
              M.MAIN_Y +
              M.BRANCH_STEP * maxNivel +
              42 +
              Math.max(0, indiceRetorno) * 20

            const activaEntrada = aristasActivas.has(`${rama.desde}->${primero.id}`)
            const activaRetorno = rama.vuelveA
              ? aristasActivas.has(`${ultimo.id}->${rama.vuelveA}`)
              : false

            return (
              <g key={`rama-${rama.desde}-${rama.indice}`}>
                <path
                  d={path}
                  fill="none"
                  stroke={activaEntrada ? '#facc15' : '#7c8aa5'}
                  strokeWidth={activaEntrada ? 2.4 : 1.7}
                  markerEnd={`url(#${activaEntrada ? marcadorActivo : marcador})`}
                />
                <rect
                  x={origen.x - 16}
                  y={origenAbajo + 3}
                  width="32"
                  height="15"
                  rx="7"
                  fill="#1b2434"
                  stroke={activaEntrada ? '#facc15' : '#3a4964'}
                />
                <text
                  x={origen.x}
                  y={origenAbajo + 14}
                  textAnchor="middle"
                  className="bpmn-condicion bpmn-condicion--caja"
                >
                  {rama.etiqueta ?? 'No'}
                </text>

                {nodosRama.map((nodoRama, j) => {
                  if (j === 0) return <Nodo key={nodoRama.id} nodo={nodoRama} estado={estadoDe(nodoRama.id)} />
                  const previo = nodosRama[j - 1]
                  return (
                    <g key={nodoRama.id}>
                      <Flecha
                        x1={previo.x + extremoDerecho(previo, M)}
                        y1={previo.y}
                        x2={nodoRama.x - extremoIzquierdo(nodoRama, M)}
                        y2={nodoRama.y}
                        activa={aristasActivas.has(`${previo.id}->${nodoRama.id}`)}
                        etiqueta={
                          previo.tipo === 'decision'
                            ? previo.salida ?? 'Sí'
                            : undefined
                        }
                      />
                      <Nodo nodo={nodoRama} estado={estadoDe(nodoRama.id)} />
                    </g>
                  )
                })}

                {objetivo && (
                  <g>
                    <path
                      d={`M ${
                        ultimo.x + extremoDerecho(ultimo, M)
                      } ${ultimo.y} L ${
                        ultimo.x + extremoDerecho(ultimo, M) + 18
                      } ${ultimo.y} L ${
                        ultimo.x + extremoDerecho(ultimo, M) + 18
                      } ${yRetorno} L ${objetivo.x} ${yRetorno} L ${
                        objetivo.x
                      } ${objetivo.y + extremoAbajo(objetivo, M)}`}
                      fill="none"
                      stroke={activaRetorno ? '#facc15' : '#94a3b8'}
                      strokeWidth={activaRetorno ? 2.2 : 1.4}
                      strokeDasharray="5 4"
                      markerEnd={`url(#${activaRetorno ? marcadorActivo : marcador})`}
                    />
                    <text
                      x={(ultimo.x + objetivo.x) / 2}
                      y={yRetorno - 5}
                      textAnchor="middle"
                      className="bpmn-retorno"
                      fill={activaRetorno ? '#fef08a' : undefined}
                    >
                      {rama.etiquetaRetorno ?? '↺ reintentar'}
                    </text>
                  </g>
                )}
              </g>
            )
          })}

          {/* Nodos principales al final para que queden por encima de las líneas */}
          {nodos.map((nodo) => (
            <Nodo key={nodo.id} nodo={posiciones.get(nodo.id)} estado={estadoDe(nodo.id)} />
          ))}
        </svg>
      </div>

      {nota && <p className="bpmn-nota">{nota}</p>}
    </div>
  )
}



import "./BpmnIntroPage.css";
import BpmnOrderExamplePage from "./BpmnOrderExamplePage";

const timeline = [
  { year: "2000", event: "BPMI comienza a trabajar en estándares relacionados con la gestión de procesos de negocio." },
  { year: "2001", event: "Se constituye el grupo de trabajo de notación BPMN." },
  { year: "2004", event: "Se publica la especificación BPMN 1.0.", highlight: true },
  { year: "2005", event: "BPMI y OMG anuncian la integración de sus actividades de gestión de procesos." },
  { year: "2006", event: "OMG asume formalmente el desarrollo y mantenimiento del estándar." },
  { year: "2008", event: "Se publica BPMN 1.1." },
  { year: "2009", event: "Se publica BPMN 1.2." },
  { year: "2011", event: "Se publica BPMN 2.0.", highlight: true },
  { year: "2013", event: "BPMN 2.0.1 se adopta como estándar internacional ISO/IEC 19510.", highlight: true },
];

const organizations = [
  {
    acronym: "BPMI",
    full: "Business Process Management Initiative",
    desc: "Organización impulsora del desarrollo inicial de BPMN.",
  },
  {
    acronym: "OMG",
    full: "Object Management Group",
    desc: "Organización que asumió la evolución y mantenimiento del estándar BPMN.",
  },
  {
    acronym: "ISO/IEC",
    full: "Organismos internacionales de normalización",
    desc: "Adoptaron BPMN 2.0.1 como estándar internacional ISO/IEC 19510:2013.",
  },
];

const improvements = [
  "📊 Diagramas de procesos",
  "🤝 Diagramas de colaboración",
  "💬 Diagramas de conversación",
  "💃 Diagramas de coreografía",
  "⚙️ Semántica de ejecución",
  "📦 Intercambio de modelos mediante XML",
];

const restaurantExamples = [
  "🧑‍🍳 Atención al cliente",
  "📝 Gestión de pedidos",
  "🍳 Preparación de alimentos",
  "📦 Control de inventario",
  "💳 Facturación y pagos",
];

export default function BpmnIntroPage() {
  return (
    <div className="push-page bpmn-intro">
      {/* HERO */}
      <header className="push-hero">
        <div className="push-hero-emoji">🧭</div>
        <div>
          <span className="push-hero-badge">BPMN 2.0 · ISO/IEC 19510:2013</span>
          <h1 className="push-hero-title">Introducción a BPMN</h1>
        </div>
      </header>

      {/* 1. ¿QUÉ ES BPMN? */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">💡</span>
          ¿Qué es BPMN?
        </h2>
        <div className="push-section-body">
          <p>
            <strong>BPMN</strong> (Business Process Model and Notation) es un estándar de
            modelado de procesos de negocio que permite representar gráficamente cómo
            funcionan los procesos dentro de una organización mediante símbolos, elementos
            y reglas estandarizadas.
          </p>
          <p>
            Su finalidad es facilitar la comprensión, documentación, análisis, comunicación,
            mejora y automatización de los procesos empresariales.
          </p>
        </div>

        <div className="analogy">
          <span className="analogy-icon">📝</span>
          <p>
            En términos sencillos: <strong>BPMN es un lenguaje gráfico</strong> que permite
            representar cómo trabaja una empresa: qué actividades realiza, quién las ejecuta,
            en qué orden suceden, qué decisiones se toman y cómo interactúan las diferentes
            áreas.
          </p>
        </div>
      </section>

     <BpmnOrderExamplePage />

      {/* 2. CONTEXTO HISTÓRICO */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">📜</span>
          Contexto histórico: ¿Por qué surgió BPMN?
        </h2>
        <div className="push-section-body">
          <p>
            Para comprender el origen de BPMN debemos entender un problema que existía en
            las organizaciones antes de su aparición.
          </p>
        </div>

        <h3 className="bpmn-subtitle">El problema: la falta de estandarización</h3>
        <div className="push-section-body">
          <p>
            A finales del siglo XX y principios del siglo XXI, las empresas necesitaban
            documentar, analizar y automatizar sus procesos de negocio. Sin embargo,
            existían diferentes métodos, lenguajes y notaciones para representar los
            procesos.
          </p>
        </div>

        <div className="bpmn-problem-grid">
          <div className="bpmn-problem-card">
            <span className="bpmn-problem-icon">👔</span>
            <strong>Analistas de negocio</strong>
            <p>Utilizaban diagramas para documentar operaciones.</p>
          </div>
          <div className="bpmn-problem-card">
            <span className="bpmn-problem-icon">📊</span>
            <strong>Administradores</strong>
            <p>Utilizaban modelos para analizar actividades empresariales.</p>
          </div>
          <div className="bpmn-problem-card">
            <span className="bpmn-problem-icon">💻</span>
            <strong>Desarrolladores</strong>
            <p>Utilizaban lenguajes técnicos para implementar sistemas.</p>
          </div>
          <div className="bpmn-problem-card">
            <span className="bpmn-problem-icon">🏢</span>
            <strong>Departamentos</strong>
            <p>Tienen diferentes formas de interpretar los mismos procesos.</p>
          </div>
        </div>

        <div className="errors-list">
          <div className="error-item">
            <span className="err-icon">⚠️</span>
            <div>
              <strong>Problema principal</strong>
              No existía una notación gráfica universal que permitiera representar los
              procesos de manera comprensible para los usuarios empresariales y
              suficientemente precisa para los desarrolladores.
            </div>
          </div>
        </div>

        <h3 className="bpmn-subtitle">La necesidad de una solución</h3>
        <div className="push-section-body">
          <p>Se necesitaba crear un estándar que permitiera:</p>
        </div>
        <ul className="push-list">
          <li>✅ Representar procesos mediante símbolos comunes.</li>
          <li>✅ Facilitar la comunicación entre las áreas empresariales y tecnológicas.</li>
          <li>✅ Documentar los procedimientos de una organización.</li>
          <li>✅ Representar procesos complejos y sus decisiones.</li>
          <li>
            ✅ Facilitar la transición del diseño de procesos hacia su implementación
            tecnológica.
          </li>
        </ul>
      </section>

      {/* TIMELINE */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">🗓️</span>
          Línea de tiempo
        </h2>
        <div className="bpmn-timeline">
          {timeline.map((item) => (
            <div
              key={item.year}
              className={`bpmn-timeline-item ${item.highlight ? "highlight" : ""}`}
            >
              <span className="bpmn-timeline-dot" />
              <span className="bpmn-timeline-year">{item.year}</span>
              <span className="bpmn-timeline-event">{item.event}</span>
            </div>
          ))}
        </div>
      </section>

      {/* ORGANIZACIONES */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">🏛️</span>
          ¿Qué organizaciones participaron?
        </h2>
        <div className="bpmn-orgs">
          {organizations.map((org) => (
            <div key={org.acronym} className="bpmn-org-card">
              <div className="bpmn-org-acronym">{org.acronym}</div>
              <div className="bpmn-org-full">{org.full}</div>
              <p>{org.desc}</p>
            </div>
          ))}
        </div>
      </section>

      {/* 3. ¿QUIÉN CREÓ BPMN? */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">👤</span>
          ¿Quién creó BPMN?
        </h2>
        <div className="push-section-body">
          <p>
            Esta pregunta tiene un detalle histórico importante:{" "}
            <strong>BPMN no fue creado por una sola persona</strong>.
          </p>
          <p>
            Fue desarrollado mediante el trabajo colaborativo de un grupo de profesionales y
            organizaciones que participaron en el <strong>BPMI Notation Working Group</strong>.
          </p>
        </div>

        <div className="bpmn-author-card">
          <div className="bpmn-author-avatar">SW</div>
          <div className="bpmn-author-info">
            <strong>Stephen A. White</strong>
            <span className="bpmn-author-role">Figura clave · IBM</span>
            <p>
              Ingeniero y especialista vinculado a IBM que tuvo un papel fundamental en la
              elaboración de la especificación BPMN 1.0. Su trabajo contribuyó a consolidar
              los elementos y reglas de la notación.
            </p>
          </div>
        </div>

        <div className="push-section-body">
          <p>
            Otros profesionales y empresas también contribuyeron a la iniciativa. Por eso,
            es más preciso atribuir la creación de BPMN al{" "}
            <strong>grupo de trabajo de BPMI</strong> y reconocer a Stephen A. White como una
            figura clave, no como su único creador.
          </p>
        </div>
      </section>

      {/* 4. EVOLUCIÓN DEL NOMBRE */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">🔤</span>
          Evolución del nombre: de <em>Modeling Notation</em> a <em>Model and Notation</em>
        </h2>
        <div className="push-section-body">
          <p>Existe una diferencia interesante entre las primeras versiones y la versión 2.0.</p>
        </div>

        <div className="comparison-table-wrap">
          <table className="comparison-table">
            <thead>
              <tr>
                <th>Versión</th>
                <th>Nombre completo</th>
              </tr>
            </thead>
            <tbody>
              <tr>
                <td><code>BPMN 1.0</code></td>
                <td>
                  Business Process <strong className="hl-blue">Modeling</strong> Notation
                </td>
              </tr>
              <tr>
                <td><code>BPMN 2.0</code></td>
                <td>
                  Business Process <strong className="hl-green">Model and</strong> Notation
                </td>
              </tr>
            </tbody>
          </table>
        </div>

        <h3 className="bpmn-subtitle">¿Por qué cambió?</h3>
        <div className="push-section-body">
          <p>
            Porque <strong>BPMN 2.0 amplió las capacidades del estándar</strong>. Ya no se
            centraba únicamente en definir una representación gráfica, sino que también
            especificaba un modelo formal, sus elementos, sus relaciones y su comportamiento.
          </p>
        </div>

        <div className="bpmn-improvements">
          {improvements.map((item) => (
            <div key={item} className="bpmn-improvement">
              {item}
            </div>
          ))}
        </div>

        <div className="push-section-body">
          <p>
            Esto permitió una mayor integración entre el modelado visual y la automatización
            de procesos.
          </p>
        </div>
      </section>

      {/* 5. IMPORTANCIA ACTUAL */}
      <section className="push-section">
        <h2 className="push-section-title">
          <span className="push-section-emoji">🎯</span>
          ¿Qué importancia tiene BPMN actualmente?
        </h2>
        <div className="push-section-body">
          <p>
            BPMN permite conectar <strong>tres perspectivas fundamentales</strong> de una
            organización:
          </p>
        </div>

        <div className="concept-map">
          <div className="cm-center">
            <span className="cm-center-emoji">🧭</span>
            <span className="cm-center-title">BPMN</span>
            <span className="cm-center-sub">Lenguaje visual estandarizado de procesos</span>
          </div>

          <div className="bpmn-perspectives">
            <div className="bpmn-perspective bpmn-perspective-business">
              <span className="bpmn-perspective-icon">💼</span>
              <strong>Negocio</strong>
              <p>Analistas, administradores y responsables de procesos</p>
            </div>
            <div className="bpmn-perspective bpmn-perspective-tech">
              <span className="bpmn-perspective-icon">⚙️</span>
              <strong>Tecnología</strong>
              <p>Desarrolladores, sistemas y motores de procesos</p>
            </div>
          </div>
        </div>

        <div className="push-section-body">
          <p>
            Por ejemplo, en un restaurante como <strong>Sazón Urbano S.A.C.</strong>, BPMN
            puede utilizarse para representar:
          </p>
        </div>

        <div className="bpmn-examples">
          {restaurantExamples.map((ex) => (
            <div key={ex} className="bpmn-example">
              {ex}
            </div>
          ))}
        </div>

        <div className="push-section-body">
          <p>
            Esto permite identificar{" "}
            <strong>retrasos, actividades innecesarias, responsables y problemas</strong> en
            los procedimientos.
          </p>
        </div>
      </section>
    </div>
  );
}
export const knowledge = [
  {
    id: "programacion",
    emoji: "💻",
    title: "Programación",
    description:
      "Lenguajes, frameworks y fundamentos del desarrollo de software.",
    children: [
      {
        id: "desarrollo-web",
        emoji: "🌐",
        title: "Desarrollo Web",
        description: "Frontend, backend y todo lo que hay en medio.",
        children: [
          {
            id: "html-css",
            emoji: "🎨",
            title: "HTML & CSS",
            description: "Estructura, estilos y maquetación.",
            children: [
              {
                id: "html-basico",
                emoji: "📄",
                title: "Tema 1 — HTML básico",
                description: "Etiquetas y estructura.",
              },
              {
                id: "css-flex",
                emoji: "📄",
                title: "Tema 2 — Flexbox & Grid",
                description: "Layouts modernos.",
              },
            ],
          },
          {
            id: "react",
            emoji: "⚛️",
            title: "React",
            description: "Componentes, hooks y manejo de estado.",
            children: [
              {
                id: "hooks",
                emoji: "🪝",
                title: "Hooks",
                description: "Los hooks esenciales de React.",
                children: [
                  {
                    id: "usestate",
                    emoji: "📄",
                    title: "useState",
                    description: "Estado local en componentes.",
                  },
                  {
                    id: "useeffect",
                    emoji: "📄",
                    title: "useEffect",
                    description: "Efectos secundarios y ciclo de vida.",
                  },
                  {
                    id: "usememo",
                    emoji: "📄",
                    title: "useMemo & useCallback",
                    description: "Optimización de renders.",
                  },
                ],
              },
            ],
          },
        ],
      },
      {
        id: "bases-de-datos",
        emoji: "🗄️",
        title: "Bases de Datos",
        description: "Modelado, consultas y almacenamiento de información.",
        children: [
          {
            id: "sql",
            emoji: "🐬",
            title: "SQL",
            description: "Consultas y modelado relacional.",
          },
          {
            id: "nosql",
            emoji: "🍃",
            title: "NoSQL",
            description: "Documentos, clave-valor y grafos.",
          },
        ],
      },
      {
        id: "lenguajes",
        emoji: "🧠",
        title: "Lenguajes de Programación",
        description: "Sintaxis, paradigmas y estructuras de datos.",
        children: [
          {
            id: "javascript",
            emoji: "🟨",
            title: "JavaScript",
            description: "El lenguaje de la web.",
            children: [
              {
                id: "arrays",
                emoji: "📚",
                title: "Arrays",
                description: "Listas ordenadas y sus métodos.",
                children: [
                  {
                    id: "array-push",
                    emoji: "➕",
                    slug: "array-push",
                    title: "Array.prototype.push()",
                    description:
                      "Agrega uno o más elementos al final del array.",
                  },
                  {
                    id: "array-pop",
                    emoji: "➖",
                    title: "Array.prototype.pop()",
                    description:
                      "Elimina y devuelve el último elemento del array.",
                  },
                  {
                    id: "array-shift",
                    emoji: "⬅️",
                    title: "Array.prototype.shift()",
                    description:
                      "Elimina y devuelve el primer elemento del array.",
                  },
                  {
                    id: "array-unshift",
                    emoji: "➡️",
                    title: "Array.prototype.unshift()",
                    description:
                      "Agrega uno o más elementos al inicio del array.",
                  },
                  {
                    id: "array-splice",
                    emoji: "✂️",
                    title: "Array.prototype.splice()",
                    description:
                      "Modifica el array eliminando, reemplazando o insertando elementos.",
                  },
                  {
                    id: "array-tospliced",
                    emoji: "🪄",
                    title: "Array.prototype.toSpliced()",
                    description:
                      "Versión inmutable de splice: devuelve un nuevo array sin modificar el original.",
                  },
                  {
                    id: "array-sort",
                    emoji: "🔀",
                    title: "Array.prototype.sort()",
                    description: "Ordena los elementos del array in-place.",
                  },
                  {
                    id: "array-tosorted",
                    emoji: "🪄",
                    title: "Array.prototype.toSorted()",
                    description:
                      "Versión inmutable de sort: devuelve un nuevo array ordenado.",
                  },

                  {
                    id: "array-find",
                    emoji: "🔍",
                    title: "Array.prototype.find()",
                    description:
                      "Devuelve el primer elemento que cumpla con la condición proporcionada.",
                  },
                  {
                    id: "array-findindex",
                    emoji: "🔎",
                    title: "Array.prototype.findIndex()",
                    description:
                      "Devuelve el índice del primer elemento que cumpla con la condición proporcionada.",
                  },
                  {
                    id: "array-findlast",
                    emoji: "🔎",
                    title: "Array.prototype.findLast()",
                    description:
                      "Devuelve el último elemento del array que cumple la condición (buscando desde el final), o undefined.",
                  },
                  {
                    id: "array-findlastindex",
                    emoji: "🔎",
                    title: "Array.prototype.findLastIndex()",
                    description:
                      "Devuelve el índice del último elemento del array que cumple la condición (buscando desde el final), o -1.",
                  },
                  {
                    id: "array-indexof",
                    emoji: "🔢",
                    title: "Array.prototype.indexOf()",
                    description:
                      "Devuelve el primer índice en el que se encuentra un elemento dado, o -1 si no está presente.",
                  },

                  {
                    id: "array-lastindexof",
                    emoji: "🔢",
                    title: "Array.prototype.lastIndexOf()",
                    description:
                      "Devuelve el último índice en el que se encuentra un elemento dado, o -1 si no está presente.",
                  },
                  {
                    id: "array-some",
                    emoji: "✅",
                    title: "Array.prototype.some()",
                    description:
                      "Comprueba si al menos un elemento del array cumple con la condición proporcionada.",
                  },
                  {
                    id: "array-every",
                    emoji: "✅",
                    title: "Array.prototype.every()",
                    description:
                      "Comprueba si todos los elementos del array cumplen con la condición proporcionada.",
                  },
                ],
              },
              {
                id: "strings",
                emoji: "🔤",
                title: "Strings",
                description: "Texto, plantillas y manipulación.",
                children: [],
              },
              {
                id: "objetos",
                emoji: "📦",
                title: "Objetos",
                description: "Clave-valor, prototipos y clases.",
                children: [
                  {
                    id: "objetos-t1",
                    emoji: "📄",
                    title: "Tema 1 — Propiedades",
                    description: "Acceso, asignación y delete.",
                  },
                  {
                    id: "objetos-t2",
                    emoji: "📄",
                    title: "Tema 2 — Destructuring",
                    description: "Extracción y valores por defecto.",
                  },
                ],
              },
            ],
          },
          {
            id: "python",
            emoji: "🐍",
            title: "Python",
            description: "Sintaxis clara, scripting y data science.",
            children: [
              {
                id: "python-basico",
                emoji: "📄",
                title: "Fundamentos",
                description: "Variables, tipos y control de flujo.",
              },
            ],
          },
        ],
      },
    ],
  },
  {
    id: "fisica",
    emoji: "🔬",
    title: "Física",
    description: "Mecánica, termodinámica y electromagnetismo.",
    children: [
      {
        id: "mecanica",
        emoji: "🚀",
        title: "Mecánica",
        description: "Cinemática y dinámica.",
      },
      {
        id: "termodinamica",
        emoji: "🔥",
        title: "Termodinámica",
        description: "Calor, energía y entropía.",
      },
    ],
  },
  {
    id: "negocios",
    emoji: "📈",
    title: "Negocios",
    description: "Estrategia, operaciones y gestión de equipos.",
    children: [
      {
        id: "estrategia",
        emoji: "♟️",
        title: "Estrategia",
        description: "Modelos de negocio y ventaja competitiva.",
      },
      {
        id: "operaciones",
        emoji: "⚙️",
        title: "Operaciones",
        description: "Procesos y eficiencia.",
      },
    ],
  },
  {
    id: "marketing",
    emoji: "📣",
    title: "Marketing",
    description: "Contenido, crecimiento y adquisición.",
    children: [
      {
        id: "seo",
        emoji: "🔍",
        title: "SEO",
        description: "Posicionamiento orgánico.",
      },
      {
        id: "ads",
        emoji: "💰",
        title: "Publicidad",
        description: "Campañas y métricas.",
      },
    ],
  },
  {
    id: "aritmetica-financiera",
    emoji: "🧮",
    title: "Aritmética Financiera",
    description: "Interés, tasas y valor del dinero en el tiempo.",
    children: [
      {
        id: "interes-simple",
        emoji: "📊",
        title: "Interés simple",
        description: "Fórmulas y aplicaciones.",
      },
      {
        id: "interes-compuesto",
        emoji: "📈",
        title: "Interés compuesto",
        description: "Capitalización y tasas.",
      },
    ],
  },
];

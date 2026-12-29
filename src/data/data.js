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
                  {
                    id: "array-concat",
                    emoji: "🔗",
                    title: "Array.prototype.concat()",
                    description:
                      "Combina dos o más arrays y devuelve un nuevo array.",
                  },
                  {
                    id: "array-filter",
                    emoji: "🧹",
                    title: "Array.prototype.filter()",
                    description:
                      "Devuelve un nuevo array con todos los elementos que pasan la condición del callback, o [] si ninguno cumple.",
                  },
                  {
                    id: "array-at",
                    emoji: "🎯",
                    title: "Array.prototype.at()",
                    description:
                      "Devuelve el elemento en el índice indicado (positivo o negativo desde el final), o undefined si está fuera de rango.",
                  },
                  {
                    id: "array-join",
                    emoji: "🧵",
                    title: "Array.prototype.join()",
                    description:
                      "Une todos los elementos de un array en un string usando el separador indicado (o ',' por defecto).",
                  },
                  {
                    id: "array-isarray",
                    emoji: "🛡️",
                    title: "Array.isArray()",
                    description:
                      "Determina de forma fiable si un valor es un Array real (true o false), distinguiéndolo de objetos y array-likes.",
                  },
                  {
                    id: "array-with",
                    emoji: "🔁",
                    title: "Array.prototype.with()",
                    description:
                      "Devuelve un nuevo Array con el elemento en el índice indicado (positivo o negativo) reemplazado, sin mutar el original.",
                  },
                  {
                    id: "array-copywithin",
                    emoji: "📋",
                    title: "Array.prototype.copyWithin()",
                    description:
                      "Copia un rango [start, end) hacia el índice target dentro del mismo Array, mutándolo sin alterar su length.",
                  },
                  {
                    id: "array-reverse",
                    emoji: "🔄",
                    title: "Array.prototype.reverse()",
                    description:
                      "Invierte el orden de los elementos de un Array in-place sin cambiar su length y devuelve la misma referencia.",
                  },
                  {
                    id: "array-toreversed",
                    emoji: "🪞",
                    title: "Array.prototype.toReversed()",
                    description:
                      "Devuelve un nuevo Array con los elementos en orden inverso sin mutar el arreglo original.",
                  },
                  {
                    id: "array-fill",
                    emoji: "🖌️",
                    title: "Array.prototype.fill()",
                    description:
                      "Rellena un rango [start, end) con un valor estático in-place sin alterar length y devuelve el mismo Array.",
                  },
                  {
                    id: "array-from",
                    emoji: "🏗️",
                    title: "Array.from()",
                    description:
                      "Crea un nuevo Array a partir de un iterable o array-like, aplicando opcionalmente una función mapFn.",
                  },
                  {
                    id: "array-flat",
                    emoji: "🥞",
                    title: "Array.prototype.flat()",
                    description:
                      "Crea un nuevo Array aplanando subarreglos hasta la profundidad depth (por defecto 1) y eliminando huecos.",
                  },
                  {
                    id: "array-flatmap",
                    emoji: "⚡",
                    title: "Array.prototype.flatMap()",
                    description:
                      "Aplica una función de mapeo a cada elemento y aplana el resultado en 1 nivel en un nuevo Array sin mutar.",
                  },
                  {
                    id: "array-of",
                    emoji: "📦",
                    title: "Array.of()",
                    description:
                      "Crea un nuevo Array con cada argumento como elemento, evitando la trampa de un solo número en new Array(n).",
                  },
                  {
                    id: "array-foreach",
                    emoji: "🔁",
                    title: "Array.prototype.forEach()",
                    description:
                      "Permite recorre cada elemento de una colección (como un array, lista o conjunto) sin tener que manejar un contador manual de índices",
                  },
                  {
                    id: "array-reduce",
                    emoji: "🧮",
                    title: "Array.prototype.reduce()",
                    description:
                      "Permite acumular todos los elementos de un array en un único valor final (como una suma, un objeto o un nuevo array) ejecutando una función reductora en cada paso",
                  },
                  {
                    id: "array-reduceright",
                    emoji: "⏪",
                    title: "Array.prototype.reduceRight()",
                    description:
                      "Permite acumular todos los elementos de un array en un único valor final, igual que reduce(), pero recorriendo el array de derecha a izquierda (del último al primero)",
                  },
                  {
                    id: "array-length",
                    emoji: "📏",
                    title: "Array.prototype.length",
                    description:
                      "Devuelve o establece la cantidad total de elementos que contiene un array, permitiendo también truncarlo o expandirlo si se modifica su valor",
                  },

                  {
                    id: "array-map",
                    emoji: "🗺️",
                    title: "Array.prototype.map()",
                    description:
                      "Crea un nuevo array aplicando una función de transformación a cada elemento del array original, manteniendo la misma longitud sin modificar el original",
                  },
                  {
                    id: "array-slice",
                    emoji: "🍰",
                    title: "Array.prototype.slice()",
                    description:
                      "Devuelve una copia superficial de una porción del array dentro de un nuevo array, seleccionando desde un índice de inicio hasta un fin (sin incluirlo) y sin alterar el original",
                  },
                  {
                    id: "array-entries",
                    emoji: "🗂️",
                    title: "Array.prototype.entries()",
                    description:
                      "Devuelve un nuevo objeto iterador que contiene los pares [índice, valor] por cada posición del array",
                  },
                  {
                    id: "array-keys",
                    emoji: "🔑",
                    title: "Array.prototype.keys()",
                    description:
                      "Devuelve un nuevo objeto iterador que contiene únicamente las claves (índices numéricos) de cada elemento del array",
                  },
                  {
                    id: "array-values",
                    emoji: "💎",
                    title: "Array.prototype.values()",
                    description:
                      "Devuelve un nuevo objeto iterador que contiene únicamente los valores de cada elemento del array en su orden original",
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
        children: [
          {
            id: "bpmn-proceso",
            emoji: "🧭",
            title: "BPMN 2.0 · Procesos",
            description:
              "Modelado de procesos de negocio, símbolos, flujos, casos de uso y laboratorio interactivo.",
          },
        ],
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

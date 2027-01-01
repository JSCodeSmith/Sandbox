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
                id: "numeros",
                emoji: "🔢",
                title: "Números",
                description:
                  "Tipos numéricos, validación, precisión y métodos de Number.",
                children: [
                  {
                    id: "number-isinteger",
                    emoji: "🎯",
                    title: "Number.isInteger()",
                    description:
                      "Determina si el valor pasado es un número entero (sin parte fraccionaria y sin coerción de tipos).",
                  },
                  {
                    id: "number-issafeinteger",
                    emoji: "🛡️",
                    title: "Number.isSafeInteger()",
                    description:
                      "Determina si el valor es un entero seguro dentro del rango [-2^53 + 1, 2^53 - 1] sin coerción de tipos.",
                  },
                  {
                    id: "number-isfinite",
                    emoji: "📏",
                    title: "Number.isFinite()",
                    description:
                      "Determina si el valor pasado es un número finito (de tipo number y distinto de NaN, Infinity y -Infinity) sin coerción.",
                  },
                  {
                    id: "number-isnan",
                    emoji: "🚫",
                    title: "Number.isNaN()",
                    description:
                      "Determina de forma estricta (sin coerción de tipos) si el valor pasado es NaN y de tipo number.",
                  },
                  {
                    id: "number-parseint",
                    emoji: "✂️",
                    title: "Number.parseInt()",
                    description:
                      "Analiza una cadena y devuelve un entero de la base (radix) especificada, truncando decimales y caracteres no válidos.",
                  },
                  {
                    id: "number-parsefloat",
                    emoji: "💧",
                    title: "Number.parseFloat()",
                    description:
                      "Analiza una cadena y devuelve un número de punto flotante (decimal) en base 10, o NaN si no empieza con un número válido.",
                  },
                  {
                    id: "number-tofixed",
                    emoji: "💲",
                    title: "Number.prototype.toFixed()",
                    description:
                      "Formatea un número usando notación de punto fijo con una cantidad exacta de decimales y devuelve un string.",
                  },
                ],
              },

              {
                id: "window-print",
                emoji: "🖨️",
                title: "window.print()",
                description:
                  "Abre el diálogo de impresión del navegador para imprimir la página actual o guardar como PDF. No recibe argumentos, suele bloquear el flujo hasta cerrar el cuadro (salvo en algunos Safari recientes) y requiere allow-modal si va dentro de un <iframe>.",
              },

              {
                id: "json",
                emoji: "🧾",
                title: "JSON",
                description: "Serialización y parseo de datos en formato JSON.",
                children: [
                  {
                    id: "json-stringify",
                    emoji: "📤",
                    title: "JSON.stringify()",
                    description:
                      "Convierte un valor de JavaScript en una cadena JSON, admitiendo replacer y espaciado (space).",
                  },
                  {
                    id: "json-parse",
                    emoji: "📥",
                    title: "JSON.parse()",
                    description:
                      "Analiza una cadena con formato JSON y construye el valor o estructura de JavaScript correspondiente, admitiendo reviver.",
                  },
                ],
              },

              {
                id: "fullscreen-api",
                emoji: "🖥️",
                title: "Fullscreen API",
                description:
                  "Control de modo pantalla completa sobre elementos del DOM, eventos y permisos.",
                children: [
                  {
                    id: "fullscreen-request",
                    emoji: "⛶",
                    title: "requestFullscreen()",
                    description:
                      "Solicita de forma asíncrona mostrar un elemento en modo pantalla completa y devuelve una Promise.",
                  },
                  {
                    id: "fullscreen-exit",
                    emoji: "🗗",
                    title: "exitFullscreen()",
                    description:
                      "Solicita de forma asíncrona salir del modo pantalla completa y volver a la vista de ventana.",
                  },
                ],
              },

              {
                id: "temporizadores",
                emoji: "⏱️",
                title: "Temporizadores",
                description:
                  "Programación diferida y periódica de tareas mediante el event loop de JavaScript.",
                children: [
                  {
                    id: "timer-settimeout",
                    emoji: "⏳",
                    title: "setTimeout()",
                    description:
                      "Programa la ejecución de una función o fragmento de código una sola vez tras un retardo mínimo en milisegundos y devuelve un ID de temporizador.",
                  },
                  {
                    id: "timer-cleartimeout",
                    emoji: "🛑",
                    title: "clearTimeout()",
                    description:
                      "Cancela un temporizador establecido previamente mediante setTimeout() usando su identificador.",
                  },
                  {
                    id: "timer-setinterval",
                    emoji: "🔁",
                    title: "setInterval()",
                    description:
                      "Ejecuta repetidamente una función o fragmento de código con un retardo fijo mínimo entre cada llamada hasta que se detiene con clearInterval().",
                  },
                  {
                    id: "timer-clearinterval",
                    emoji: "⏹️",
                    title: "clearInterval()",
                    description:
                      "Cancela un intervalo repetitivo establecido previamente mediante setInterval() usando su identificador.",
                  },
                ],
              },

              {
                id: "filereader-api",
                emoji: "📂",
                title: "FileReader",
                description:
                  "Lectura asíncrona del contenido de objetos Blob y File en el navegador.",
                children: [
                  {
                    id: "filereader-readastext",
                    emoji: "📄",
                    title: "FileReader.readAsText()",
                    description:
                      "Lee de forma asíncrona un Blob o File como cadena de texto usando la codificación indicada (por defecto UTF-8) y expone el resultado en reader.result.",
                  },
                  {
                    id: "filereader-readasdataurl",
                    emoji: "🖼️",
                    title: "FileReader.readAsDataURL()",
                    description:
                      "Lee de forma asíncrona un Blob o File y expone su contenido como una URL de datos (data: URL codificada en Base64) en reader.result.",
                  },
                ],
              },

              {
                id: "web-notifications-api",
                emoji: "🔔",
                title: "Web Notifications API",
                description:
                  "Consulta del estado de permisos y visualización de notificaciones del sistema desde la web.",
                children: [
                  {
                    id: "notification-permission",
                    emoji: "🔐",
                    title: "Notification.permission",
                    description:
                      "Propiedad estática de solo lectura que indica el permiso actual del usuario para el origen ('default', 'granted' o 'denied').",
                  },
                  {
                    id: "notification-requestpermission",
                    emoji: "🙋",
                    title: "Notification.requestPermission()",
                    description:
                      "Método estático que solicita permiso al usuario para mostrar notificaciones del origen actual y devuelve una Promise resuelta con el permiso elegido.",
                  },
                  {
                    id: "notification-constructor",
                    emoji: "🔔",
                    title: "new Notification()",
                    description:
                      "Crea una instancia de notificación no persistente desde el contexto de navegación cuando el permiso del origen está concedido ('granted').",
                  },
                ],
              },

              {
                id: "push-manager-api",
                emoji: "📡",
                title: "PushManager",
                description:
                  "Gestión de suscripciones push sobre el registro de un Service Worker en contextos seguros (HTTPS).",
                children: [
                  {
                    id: "pushmanager-subscribe",
                    emoji: "📬",
                    title: "pushManager.subscribe()",
                    description:
                      "Suscribe el Service Worker a un servicio push y devuelve una Promise que resuelve en un objeto PushSubscription.",
                  },
                ],
              },
              {
                id: "promises-api",
                emoji: "🤝",
                title: "Promise",
                description:
                  "Coordinación y composición de operaciones asíncronas basadas en promesas en JavaScript.",
                children: [
                  {
                    id: "promise-all",
                    emoji: "📦",
                    title: "Promise.all()",
                    description:
                      "Espera a que todas las promesas de un iterable se cumplan y devuelve un arreglo con sus valores; rechaza de inmediato si alguna falla.",
                  },
                  {
                    id: "promise-allsettled",
                    emoji: "📋",
                    title: "Promise.allSettled()",
                    description:
                      "Espera a que todas las promesas de un iterable se liquiden (cumplan o rechacen) y devuelve un arreglo de objetos describiendo el resultado de cada una.",
                  },
                  {
                    id: "promise-any",
                    emoji: "⚡",
                    title: "Promise.any()",
                    description:
                      "Resuelve en cuanto la primera promesa del iterable se cumple; solo rechaza con un AggregateError si todas las promesas son rechazadas.",
                  },
                  {
                    id: "promise-resolve",
                    emoji: "✅",
                    title: "Promise.resolve()",
                    description:
                      "Devuelve un objeto Promise resuelto con un valor dado (o adopta el estado de una promesa o thenable pasado como argumento).",
                  },
                ],
              },

              {
                id: "web-share-api",
                emoji: "📤",
                title: "Web Share API",
                description:
                  "Invocación del mecanismo nativo del dispositivo para compartir texto, URLs o archivos.",
                children: [
                  {
                    id: "navigator-share",
                    emoji: "🚀",
                    title: "navigator.share()",
                    description:
                      "Abre el menú nativo de compartir del sistema operativo y devuelve una Promise que se resuelve al enviarse los datos.",
                  },
                  {
                    id: "navigator-can-share",
                    emoji: "✔️",
                    title: "navigator.canShare()",
                    description:
                      "Comprueba si el objeto de datos especificado (especialmente archivos) puede compartirse de forma válida mediante navigator.share().",
                  },

                  {
                    id: "navigator-cookie-enabled",
                    emoji: "🔎",
                    title: "navigator.cookieEnabled",
                    description:
                      "Propiedad booleana de solo lectura en Navigator que indica si las cookies están habilitadas en el navegador.",
                  },
                ],
              },

              {
                id: "clipboard-api",
                emoji: "📋",
                title: "Clipboard API",
                description:
                  "Lectura y escritura de contenido en el portapapeles del sistema de forma asíncrona.",
                children: [
                  {
                    id: "clipboard-writetext",
                    emoji: "✍️",
                    title: "navigator.clipboard.writeText()",
                    description:
                      "Escribe una cadena de texto en el portapapeles del sistema y devuelve una Promise que se resuelve al completarse.",
                  },
                ],
              },
              {
                id: "dates",
                emoji: "📅",
                title: "Fechas",
                description:
                  "Creación, lectura y manipulación de fechas y marcas de tiempo en JavaScript con Date.",
                children: [
                  {
                    id: "new-date",
                    emoji: "🕒",
                    title: "new Date()",
                    description:
                      "Crea una instancia de Date que representa un instante en el tiempo (fecha actual, timestamp en ms, cadena o componentes).",
                  },
                  {
                    id: "date-now",
                    emoji: "⏱️",
                    title: "Date.now()",
                    description:
                      "Método estático que devuelve el número de milisegundos transcurridos desde el 1 de enero de 1970 00:00:00 UTC.",
                  },
                  {
                    id: "date-gettime",
                    emoji: "🔢",
                    title: "Date.prototype.getTime()",
                    description:
                      "Devuelve el valor numérico en milisegundos (timestamp) transcurridos desde el 1 de enero de 1970 00:00:00 UTC para la instancia de Date.",
                  },
                  {
                    id: "date-getfullyear",
                    emoji: "📆",
                    title: "Date.prototype.getFullYear()",
                    description:
                      "Devuelve el año de cuatro dígitos (para años entre 1000 y 9999) de la fecha especificada según la hora local.",
                  },
                  {
                    id: "date-getmonth",
                    emoji: "🗓️",
                    title: "Date.prototype.getMonth()",
                    description:
                      "Devuelve el mes de la fecha especificada según la hora local, como un valor basado en cero (0 = enero, 11 = diciembre).",
                  },
                  {
                    id: "date-getdate",
                    emoji: "📍",
                    title: "Date.prototype.getDate()",
                    description:
                      "Devuelve el día del mes (1–31) de la fecha especificada según la hora local, o NaN si la fecha es inválida.",
                  },
                  {
                    id: "date-getday",
                    emoji: "🧭",
                    title: "Date.prototype.getDay()",
                    description:
                      "Devuelve el día de la semana (0 = domingo, 6 = sábado) de la fecha especificada según la hora local, o NaN si es inválida.",
                  },
                  {
                    id: "date-gethours",
                    emoji: "⏰",
                    title: "Date.prototype.getHours()",
                    description:
                      "Devuelve la hora (0–23) de la fecha especificada según la hora local, o NaN si la fecha es inválida.",
                  },
                  {
                    id: "date-getminutes",
                    emoji: "⏱️",
                    title: "Date.prototype.getMinutes()",
                    description:
                      "Devuelve los minutos (0–59) de la fecha especificada según la hora local, o NaN si la fecha es inválida.",
                  },
                  {
                    id: "date-getseconds",
                    emoji: "⏲️",
                    title: "Date.prototype.getSeconds()",
                    description:
                      "Devuelve los segundos (0–59) de la fecha especificada según la hora local, o NaN si la fecha es inválida.",
                  },
                  {
                    id: "date-setfullyear",
                    emoji: "🛠️",
                    title: "Date.prototype.setFullYear()",
                    description:
                      "Cambia el año completo (y opcionalmente mes y día) de una fecha según la hora local, mutando la instancia y devolviendo el nuevo timestamp en ms.",
                  },
                  {
                    id: "date-setdate",
                    emoji: "📌",
                    title: "Date.prototype.setDate()",
                    description:
                      "Cambia el día del mes de una fecha según la hora local, mutando la instancia y devolviendo el nuevo timestamp en ms (o NaN si es inválida).",
                  },
                  {
                    id: "date-sethours",
                    emoji: "🎚️",
                    title: "Date.prototype.setHours()",
                    description:
                      "Establece las horas (y opcionalmente minutos, segundos y milisegundos) de una fecha según la hora local, mutando la instancia y devolviendo el nuevo timestamp en ms.",
                  },
                  {
                    id: "date-setminutes",
                    emoji: "⏳",
                    title: "Date.prototype.setMinutes()",
                    description:
                      "Establece los minutos (y opcionalmente segundos y milisegundos) de una fecha según la hora local, mutando la instancia y devolviendo el nuevo timestamp en ms.",
                  },
                  {
                    id: "date-toisostring",
                    emoji: "🧾",
                    title: "Date.prototype.toISOString()",
                    description:
                      "Devuelve una cadena en formato ISO 8601 simplificado en UTC (YYYY-MM-DDTHH:mm:ss.sssZ o ±YYYYYY-MM-DDTHH:mm:ss.sssZ), o lanza RangeError si la fecha es inválida.",
                  },
                  {
                    id: "date-tolocalestring",
                    emoji: "🌍",
                    title: "Date.prototype.toLocaleString()",
                    description:
                      "Devuelve una cadena con la representación sensible a la configuración regional de la fecha y hora, aceptando locales y opciones de formato.",
                  },
                  {
                    id: "date-tolocaledatestring",
                    emoji: "🗓️",
                    title: "Date.prototype.toLocaleDateString()",
                    description:
                      "Devuelve una cadena con la representación sensible a la configuración regional solo de la parte de la fecha de una instancia Date.",
                  },
                  {
                    id: "date-tolocaletimestring",
                    emoji: "🕒",
                    title: "Date.prototype.toLocaleTimeString()",
                    description:
                      "Devuelve una cadena con la representación sensible a la configuración regional solo de la parte de la hora de una instancia Date.",
                  },
                ],
              },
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
                children: [
                  {
                    id: "string-startswith",
                    emoji: "🚦",
                    title: "String.prototype.startsWith()",
                    description:
                      "Determina si una cadena comienza con los caracteres de otra cadena especificada.",
                  },
                  {
                    id: "string-endswith",
                    emoji: "🏁",
                    title: "String.prototype.endsWith()",
                    description:
                      "Determina si una cadena termina con los caracteres de otra cadena especificada.",
                  },
                  {
                    id: "string-includes",
                    emoji: "🔍",
                    title: "String.prototype.includes()",
                    description:
                      "Determina si una cadena se encuentra dentro de otra, devolviendo true o false.",
                  },
                  {
                    id: "string-indexof",
                    emoji: "🔢",
                    title: "String.prototype.indexOf()",
                    description:
                      "Devuelve el índice de la primera aparición de un valor de búsqueda, o -1 si no se encuentra.",
                  },
                  {
                    id: "string-search",
                    emoji: "🔎",
                    title: "String.prototype.search()",
                    description:
                      "Busca una coincidencia entre una expresión regular y la cadena, devolviendo el índice.",
                  },
                  {
                    id: "string-match",
                    emoji: "🎯",
                    title: "String.prototype.match()",
                    description:
                      "Recupera las coincidencias de una cadena con una expresión regular.",
                  },
                  {
                    id: "string-matchall",
                    emoji: "🎯",
                    title: "String.prototype.matchAll()",
                    description:
                      "Devuelve un iterador con todas las coincidencias de una expresión regular global.",
                  },
                  {
                    id: "string-padstart",
                    emoji: "⬅️",
                    title: "String.prototype.padStart()",
                    description:
                      "Rellena la cadena al inicio con otra cadena hasta alcanzar la longitud indicada.",
                  },
                  {
                    id: "string-padend",
                    emoji: "➡️",
                    title: "String.prototype.padEnd()",
                    description:
                      "Rellena la cadena al final con otra cadena hasta alcanzar la longitud indicada.",
                  },
                  {
                    id: "string-touppercase",
                    emoji: "🔠",
                    title: "String.prototype.toUpperCase()",
                    description: "Devuelve la cadena convertida a mayúsculas.",
                  },
                  {
                    id: "string-tolowercase",
                    emoji: "🔡",
                    title: "String.prototype.toLowerCase()",
                    description: "Devuelve la cadena convertida a minúsculas.",
                  },
                  {
                    id: "string-trim",
                    emoji: "🧹",
                    title: "String.prototype.trim()",
                    description:
                      "Elimina los espacios en blanco de ambos extremos de la cadena.",
                  },
                  {
                    id: "string-trimstart",
                    emoji: "🧹",
                    title: "String.prototype.trimStart()",
                    description:
                      "Elimina los espacios en blanco del inicio de la cadena.",
                  },
                  {
                    id: "string-trimend",
                    emoji: "🧹",
                    title: "String.prototype.trimEnd()",
                    description:
                      "Elimina los espacios en blanco del final de la cadena.",
                  },
                  {
                    id: "string-trimleft",
                    emoji: "🧹",
                    title: "String.prototype.trimLeft()",
                    description:
                      "Alias obsoleto de trimStart(): elimina espacios del inicio.",
                  },
                  {
                    id: "string-trimright",
                    emoji: "🧹",
                    title: "String.prototype.trimRight()",
                    description:
                      "Alias obsoleto de trimEnd(): elimina espacios del final.",
                  },
                  {
                    id: "string-repeat",
                    emoji: "🔁",
                    title: "String.prototype.repeat()",
                    description:
                      "Devuelve una nueva cadena con un número determinado de copias concatenadas.",
                  },
                  {
                    id: "string-raw",
                    emoji: "📜",
                    title: "String.raw()",
                    description:
                      "Devuelve la forma cruda de una plantilla literal sin procesar secuencias de escape.",
                  },
                  {
                    id: "string-at",
                    emoji: "🎯",
                    title: "String.prototype.at()",
                    description:
                      "Devuelve el carácter en el índice indicado (positivo o negativo desde el final).",
                  },
                  {
                    id: "string-replace",
                    emoji: "🔄",
                    title: "String.prototype.replace()",
                    description:
                      "Reemplaza la primera coincidencia de un patrón por un reemplazo.",
                  },
                  {
                    id: "string-replaceall",
                    emoji: "🔁",
                    title: "String.prototype.replaceAll()",
                    description:
                      "Reemplaza todas las coincidencias de un patrón por un reemplazo.",
                  },
                  {
                    id: "string-substr",
                    emoji: "✂️",
                    title: "String.prototype.substr()",
                    description:
                      "Devuelve una subcadena desde un índice inicial y una longitud (obsoleto).",
                  },
                  {
                    id: "string-substring",
                    emoji: "✂️",
                    title: "String.prototype.substring()",
                    description:
                      "Devuelve una subcadena entre dos índices, intercambiando valores si es necesario.",
                  },
                  {
                    id: "string-slice",
                    emoji: "🍰",
                    title: "String.prototype.slice()",
                    description:
                      "Extrae una sección de una cadena y la devuelve como nueva cadena, admitiendo índices negativos.",
                  },
                  {
                    id: "string-charcodeat",
                    emoji: "🔢",
                    title: "String.prototype.charCodeAt()",
                    description:
                      "Devuelve el código UTF-16 del carácter en el índice indicado.",
                  },
                  {
                    id: "string-codepointat",
                    emoji: "🔢",
                    title: "String.prototype.codePointAt()",
                    description:
                      "Devuelve el valor de punto de código Unicode del carácter en el índice indicado.",
                  },
                  {
                    id: "string-charat",
                    emoji: "🔤",
                    title: "String.prototype.charAt()",
                    description: "Devuelve el carácter en el índice indicado.",
                  },
                  {
                    id: "string-fromcharcode",
                    emoji: "🏗️",
                    title: "String.fromCharCode()",
                    description:
                      "Crea una cadena a partir de una secuencia de valores UTF-16.",
                  },
                  {
                    id: "string-fromcodepoint",
                    emoji: "🏗️",
                    title: "String.fromCodePoint()",
                    description:
                      "Crea una cadena a partir de una secuencia de puntos de código Unicode.",
                  },
                  {
                    id: "string-tolocalelowercase",
                    emoji: "🌍",
                    title: "String.prototype.toLocaleLowerCase()",
                    description:
                      "Convierte la cadena a minúsculas según la configuración regional indicada.",
                  },
                  {
                    id: "string-tolocaleuppercase",
                    emoji: "🌍",
                    title: "String.prototype.toLocaleUpperCase()",
                    description:
                      "Convierte la cadena a mayúsculas según la configuración regional indicada.",
                  },
                  {
                    id: "string-iswellformed",
                    emoji: "✅",
                    title: "String.prototype.isWellFormed()",
                    description:
                      "Comprueba si la cadena está bien formada en UTF-16 (sin subrogados solitarios).",
                  },
                  {
                    id: "string-towellformed",
                    emoji: "🛠️",
                    title: "String.prototype.toWellFormed()",
                    description:
                      "Devuelve una copia de la cadena con los subrogados solitarios reemplazados por U+FFFD.",
                  },
                  {
                    id: "string-normalize",
                    emoji: "⚖️",
                    title: "String.prototype.normalize()",
                    description:
                      "Devuelve la forma Unicode normalizada de la cadena.",
                  },
                  {
                    id: "string-localecompare",
                    emoji: "🌍",
                    title: "String.prototype.localeCompare()",
                    description:
                      "Compara dos cadenas según la configuración regional y devuelve un número.",
                  },
                  {
                    id: "string-split",
                    emoji: "✂️",
                    title: "String.prototype.split()",
                    description:
                      "Divide una cadena en un arreglo de subcadenas usando un separador.",
                  },
                  {
                    id: "string-length",
                    emoji: "📏",
                    title: "String.prototype.length",
                    description:
                      "Devuelve la longitud de la cadena en unidades de código UTF-16.",
                  },
                ],
              },
              {
                id: "objetos",
                emoji: "📦",
                title: "Objetos",
                description: "Clave-valor, prototipos y clases.",
                children: [
                  {
                    id: "object-is",
                    emoji: "⚖️",
                    title: "Object.is()",
                    description:
                      "Determina si dos valores son el mismo valor sin coerción de tipos, distinguiendo +0 de -0 y tratando NaN como igual a NaN.",
                  },
                  {
                    id: "object-hasown",
                    emoji: "🔑",
                    title: "Object.hasOwn()",
                    description:
                      "Devuelve true si el objeto tiene la propiedad indicada como propiedad propia (no heredada); seguro con Object.create(null).",
                  },
                  {
                    id: "object-prototype-hasownproperty",
                    emoji: "🛡️",
                    title: "Object.prototype.hasOwnProperty()",
                    description:
                      "Devuelve true si el objeto tiene la propiedad como propiedad propia; puede fallar si el objeto no hereda de Object.prototype o sobrescribe hasOwnProperty.",
                  },
                  {
                    id: "object-assign",
                    emoji: "🧬",
                    title: "Object.assign()",
                    description:
                      "Copia propiedades enumerables propias de uno o más objetos de origen a un objeto destino, mutándolo y devolviéndolo (copia superficial).",
                  },
                  {
                    id: "object-create",
                    emoji: "🏗️",
                    title: "Object.create()",
                    description:
                      "Crea un nuevo objeto usando el prototipo especificado (o null) y descriptores opcionales, sin mutar el prototipo.",
                  },
                  {
                    id: "new-object",
                    emoji: "🧰",
                    title: "new Object()",
                    description:
                      "Crea un objeto vacío si el argumento es null/undefined, devuelve el mismo objeto si ya es un objeto, o envuelve primitivos en su objeto correspondiente.",
                  },
                  {
                    id: "object-keys",
                    emoji: "🗝️",
                    title: "Object.keys()",
                    description:
                      "Devuelve un arreglo con las claves string propias y enumerables de un objeto, sin mutarlo y excluyendo propiedades heredadas o Symbols.",
                  },
                  {
                    id: "object-values",
                    emoji: "💎",
                    title: "Object.values()",
                    description:
                      "Devuelve un arreglo con los valores de las propiedades string propias y enumerables de un objeto, sin mutarlo y excluyendo heredadas, no enumerables o con clave Symbol.",
                  },
                  {
                    id: "object-entries",
                    emoji: "🗂️",
                    title: "Object.entries()",
                    description:
                      "Devuelve un arreglo de pares [clave, valor] de las propiedades string propias y enumerables de un objeto, sin mutarlo y excluyendo heredadas, no enumerables o con clave Symbol.",
                  },
                  {
                    id: "object-from-entries",
                    emoji: "🧩",
                    title: "Object.fromEntries()",
                    description:
                      "Crea y devuelve un nuevo objeto a partir de un iterable de pares [clave, valor] (como un Array o Map), sin mutar la entrada.",
                  },
                  {
                    id: "object-group-by",
                    emoji: "🧺",
                    title: "Object.groupBy()",
                    description:
                      "Agrupa los elementos de un iterable en un objeto de prototipo nulo según la clave (string o Symbol) devuelta por callbackFn, sin mutar el iterable.",
                  },
                  {
                    id: "object-freeze",
                    emoji: "🧊",
                    title: "Object.freeze()",
                    description:
                      "Congela superficialmente un objeto mutándolo en el lugar y devolviendo la misma referencia; impide agregar, borrar o reconfigurar propiedades propias (en strict mode, mutar lanza TypeError).",
                  },
                  {
                    id: "object-seal",
                    emoji: "🔒",
                    title: "Object.seal()",
                    description:
                      "Sella superficialmente un objeto mutándolo en el lugar y devolviendo la misma referencia; impide agregar o borrar propiedades propias, pero permite modificar valores escribibles existentes.",
                  },
                  {
                    id: "object-prevent-extensions",
                    emoji: "🚧",
                    title: "Object.preventExtensions()",
                    description:
                      "Evita que se agreguen nuevas propiedades a un objeto mutándolo en el lugar y devolviendo la misma referencia; permite borrar o modificar propiedades existentes configurables/escribibles.",
                  },
                  {
                    id: "object-is-frozen",
                    emoji: "❄️",
                    title: "Object.isFrozen()",
                    description:
                      "Devuelve true si el objeto está congelado (no extensible y propiedades propias no configurables ni escribibles) o si en ES2015+ no es un objeto, sin mutarlo.",
                  },
                  {
                    id: "object-is-sealed",
                    emoji: "🔏",
                    title: "Object.isSealed()",
                    description:
                      "Devuelve true si el objeto está sellado (no extensible y propiedades propias no configurables) o si en ES2015+ no es un objeto, sin mutarlo.",
                  },
                  {
                    id: "object-is-extensible",
                    emoji: "🔓",
                    title: "Object.isExtensible()",
                    description:
                      "Devuelve true si se pueden agregar nuevas propiedades a un objeto o false si no es extensible (o si en ES2015+ no es un objeto), sin mutarlo.",
                  },
                  {
                    id: "object-define-property",
                    emoji: "🎛️",
                    title: "Object.defineProperty()",
                    description:
                      "Define o modifica una propiedad directamente sobre un objeto mutándolo en el lugar y devolviendo la misma referencia; por defecto deja writable, enumerable y configurable en false.",
                  },
                  {
                    id: "object-define-properties",
                    emoji: "📚",
                    title: "Object.defineProperties()",
                    description:
                      "Define o modifica múltiples propiedades directamente sobre un objeto según un mapa de descriptores, mutándolo en el lugar y devolviendo la misma referencia.",
                  },
                  {
                    id: "object-get-own-property-descriptor",
                    emoji: "🔎",
                    title: "Object.getOwnPropertyDescriptor()",
                    description:
                      "Devuelve el descriptor de una propiedad propia de un objeto (de datos o de acceso) o undefined si no es propia; no muta el objeto.",
                  },
                  {
                    id: "object-get-prototype-of",
                    emoji: "🧬",
                    title: "Object.getPrototypeOf()",
                    description:
                      "Devuelve el prototipo del objeto especificado (o null si no tiene prototipo), sin mutarlo; lanza TypeError si el argumento es null o undefined.",
                  },
                  {
                    id: "object-set-prototype-of",
                    emoji: "🔀",
                    title: "Object.setPrototypeOf()",
                    description:
                      "Establece el prototipo de un objeto hacia otro objeto o null, mutándolo en el lugar y devolviendo la misma referencia; lanza TypeError si el prototipo no es objeto ni null o si obj no es extensible.",
                  },
                  {
                    id: "object-prototype-valueof",
                    emoji: "🔢",
                    title: "Object.prototype.valueOf()",
                    description:
                      "Devuelve el valor primitivo del objeto receptor (o el mismo objeto si no lo sobrescribe); usado durante conversiones a primitivo en JavaScript.",
                  },
                  {
                    id: "object-prototype-tostring",
                    emoji: "🔤",
                    title: "Object.prototype.toString()",
                    description:
                      "Devuelve una cadena que representa al objeto en el formato '[object Tipo]'; útil con .call() para inspeccionar etiquetas de tipo sin mutar el objeto.",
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
    description:
      "Estrategia, emprendimiento, operaciones, tecnología y gestión empresarial.",
    children: [
      // 1. ESTRATEGIA EMPRESARIAL
      {
        id: "estrategia",
        emoji: "♟️",
        title: "Estrategia Empresarial",
        description: "Análisis estratégico, competitividad y planificación.",
        children: [
          {
            id: "ventaja-competitiva",
            emoji: "🏆",
            title: "Ventaja Competitiva",
          },
          {
            id: "estrategias-porter",
            emoji: "📊",
            title: "Estrategias Genéricas de Michael Porter",
          },
          {
            id: "diferenciacion-mercado",
            emoji: "🎯",
            title: "Diferenciación del Mercado",
          },
          { id: "rbv", emoji: "🧩", title: "RBV · Visión Basada en Recursos" },
          { id: "vrio", emoji: "🔍", title: "Marco VRIO" },
          {
            id: "recursos-estrategicos",
            emoji: "💎",
            title: "Recursos Estratégicos",
          },
          { id: "foda", emoji: "📋", title: "FODA (SWOT)" },
          { id: "pestel", emoji: "🌍", title: "PESTEL" },
          { id: "septe", emoji: "🌐", title: "Análisis SEPTE" },
          { id: "porter-5", emoji: "⚖️", title: "Las 5 Fuerzas de Porter" },
          { id: "mckinsey-7s", emoji: "🏢", title: "McKinsey 7S" },
          {
            id: "balanced-scorecard",
            emoji: "📈",
            title: "Balanced Scorecard",
          },
          { id: "bcg", emoji: "📊", title: "Matriz BCG" },
          { id: "benchmarking", emoji: "🔬", title: "Benchmarking" },
          {
            id: "environmental-scanning",
            emoji: "🌎",
            title: "Environmental Scanning",
          },
          {
            id: "océano-azul",
            emoji: "🌊",
            title: "Estrategia del Océano Azul",
          },
          { id: "errc", emoji: "🧮", title: "Marco ERRC" },
          {
            id: "ap0",
            emoji: "🎯",
            title: "Administración por Objetivos (APO)",
          },
          { id: "objetivos-smart", emoji: "📌", title: "SMART" },
          { id: "okr", emoji: "🎯", title: "OKR" },
          { id: "kpis", emoji: "📊", title: "KPIs" },
          { id: "vuca", emoji: "🌪️", title: "VUCA" },
          { id: "bani", emoji: "🌪️", title: "BANI" },
        ],
      },

      // 2. EMPRENDIMIENTO E INNOVACIÓN
      {
        id: "emprendimiento-innovacion",
        emoji: "🚀",
        title: "Emprendimiento e Innovación",
        description:
          "Creación, validación y crecimiento de empresas e innovaciones.",
        children: [
          { id: "startup", emoji: "🚀", title: "Startup (Empresa Emergente)" },
          { id: "scaleup", emoji: "📈", title: "Scaleup" },
          { id: "unicornio", emoji: "🦄", title: "Unicornio Empresarial" },
          { id: "business-angel", emoji: "👼", title: "Business Angel" },
          { id: "venture-capital", emoji: "💰", title: "Venture Capital (VC)" },
          {
            id: "ebt",
            emoji: "🧪",
            title: "Empresa de Base Tecnológica (EBT)",
          },
          { id: "pitch", emoji: "🎤", title: "Pitch" },
          {
            id: "product-market-fit",
            emoji: "🎯",
            title: "Product-Market Fit",
          },
          { id: "mvp", emoji: "🧩", title: "Producto Mínimo Viable (MVP)" },
          { id: "mvp-humo", emoji: "💨", title: "MVP de Humo" },
          { id: "mvp-mago-oz", emoji: "🎩", title: "MVP Mago de Oz" },
          { id: "mvp-conserje", emoji: "🤝", title: "MVP Conserje" },
          { id: "lean-startup", emoji: "🔄", title: "Lean Startup" },
          { id: "design-thinking", emoji: "🎨", title: "Design Thinking" },
          {
            id: "innovacion-incremental",
            emoji: "📶",
            title: "Innovación Incremental",
          },
          {
            id: "innovacion-radical",
            emoji: "💡",
            title: "Innovación Radical",
          },
          {
            id: "innovacion-tecnologica",
            emoji: "⚡",
            title: "Innovación Tecnológica",
          },
          {
            id: "innovacion-disruptiva",
            emoji: "💥",
            title:
              "La Teoría de la Innovación Disruptiva (Clayton Christensen)",
          },
          { id: "curva-s", emoji: "📈", title: "Curva S de la Tecnología" },
          {
            id: "ciclo-vida-producto",
            emoji: "🔄",
            title: "Ciclo de Vida del Producto",
          },
          { id: "growth-hacking", emoji: "🚀", title: "Growth Hacking" },
          {
            id: "blitzscaling",
            emoji: "⚡",
            title: "Blitzscaling (Escalado Relámpago) Empresarial",
          },
        ],
      },

      // 3. MODELOS DE NEGOCIO
      {
        id: "modelos-negocio",
        emoji: "💼",
        title: "Modelos de Negocio",
        description:
          "Diseño de propuestas de valor, ingresos y relaciones comerciales.",
        children: [
          { id: "modelo-negocio", emoji: "💼", title: "Modelo de Negocio" },
          {
            id: "modelo-negocio-digital",
            emoji: "🌐",
            title: "Modelo de Negocio Digital",
          },
          {
            id: "business-model-canvas",
            emoji: "🧩",
            title: "Business Model Canvas",
          },
          { id: "propuesta-valor", emoji: "💎", title: "Propuesta de Valor" },
          {
            id: "value-proposition-canvas",
            emoji: "🎯",
            title: "Value Proposition Canvas",
          },
          { id: "plan-negocio", emoji: "📑", title: "Plan de Negocio" },
          { id: "b2b", emoji: "🏢", title: "B2B" },
          { id: "b2c", emoji: "🛍️", title: "B2C" },
          { id: "b2b2c", emoji: "🔗", title: "B2B2C" },
          { id: "saas-b2b", emoji: "☁️", title: "SaaS B2B" },
          { id: "saas-b2c", emoji: "☁️", title: "SaaS B2C" },
          {
            id: "suscripcion",
            emoji: "🔁",
            title: "Modelo de Negocio por Suscripción",
          },
          { id: "freemium", emoji: "🆓", title: "Modelo de Negocio Freemium" },
          {
            id: "plataformas-multilaterales",
            emoji: "🔀",
            title: "Plataformas Multilaterales (MSPs)",
          },
          { id: "marketplace", emoji: "🏬", title: "Modelos de Marketplace" },
          {
            id: "economia-plataformas",
            emoji: "🌐",
            title: "Economía de Plataformas",
          },
          {
            id: "cloud-business",
            emoji: "☁️",
            title: "Modelo de Negocio Cloud-Enabled / Cloud-First",
          },
          { id: "winner-takes-most", emoji: "🥇", title: "Winner-Takes-Most" },
          {
            id: "network-effects",
            emoji: "🔗",
            title: "Efectos de Red (Network Effects) Empresarial",
          },
          { id: "economias-escala", emoji: "📉", title: "Economías de Escala" },
          { id: "escalabilidad", emoji: "📈", title: "Escalabilidad" },
          {
            id: "customer-experience",
            emoji: "❤️",
            title: "Customer Experience (CX)",
          },
          { id: "ecommerce", emoji: "🛒", title: "E-commerce" },
          {
            id: "ecommerce-platforms",
            emoji: "🏪",
            title: "E-commerce Platforms",
          },
        ],
      },

      // 4. OPERACIONES Y PROCESOS
      {
        id: "operaciones",
        emoji: "⚙️",
        title: "Operaciones y Procesos",
        description:
          "Diseño, gestión, control y optimización de procesos empresariales.",
        children: [
          {
            id: "proceso-administrativo",
            emoji: "📋",
            title: "Proceso Administrativo",
          },
          {
            id: "bpm",
            emoji: "🔄",
            title: "BPM · Business Process Management",
            description:
              "Disciplina de gestión, análisis, diseño y mejora continua de procesos.",
          },
          {
            id: "bpmn-proceso",
            emoji: "🧭",
            title: "BPMN 2.0 · Procesos",
            description:
              "Estándar de modelado visual, símbolos, diagramas, flujos y simulación de procesos.",
          },
          {
            id: "bpms",
            emoji: "🖥️",
            title: "BPMS",
            description:
              "Plataformas de software para diseñar, ejecutar, automatizar y supervisar procesos empresariales.",
          },
          {
            id: "cadena-valor",
            emoji: "🔗",
            title: "Cadena de Valor (Value Chain)",
          },
          { id: "vsm", emoji: "🗺️", title: "Value Stream Mapping (VSM)" },
          { id: "lean-management", emoji: "♻️", title: "Lean Management" },
          {
            id: "lean-manufacturing",
            emoji: "🏭",
            title: "Lean Manufacturing",
          },
          {
            id: "muda",
            emoji: "🗑️",
            title: "Los 7 Tipos de Desperdicios (MUDA)",
          },
          { id: "kaizen", emoji: "🔧", title: "Kaizen" },
          { id: "jit", emoji: "⏱️", title: "Justo a Tiempo (JIT)" },
          { id: "kanban", emoji: "📌", title: "Kanban" },
          { id: "toc", emoji: "🚧", title: "Teoría de Restricciones (TOC)" },
          {
            id: "bottleneck",
            emoji: "🏭",
            title: "Cuello de Botella (Bottleneck)",
          },
          { id: "va", emoji: "➕", title: "VA · Valor Agregado" },
          {
            id: "nva",
            emoji: "➖",
            title: "NVA · Actividades Sin Valor Agregado",
          },
          {
            id: "nnva",
            emoji: "⚙️",
            title: "NNVA · Actividades Necesarias Sin Valor Agregado",
          },
          { id: "pdca", emoji: "🔄", title: "Ciclo PDCA" },
          { id: "outsourcing", emoji: "🤝", title: "Outsourcing" },
          {
            id: "soporte-itsm",
            emoji: "🎧",
            title: "Proceso de Atención al Cliente (Soporte ITSM)",
          },
          { id: "rpa", emoji: "🤖", title: "RPA · Robotic Process Automation" },
          { id: "pos", emoji: "🧾", title: "Sistema POS · Punto de Venta" },
          {
            id: "sdlc",
            emoji: "💻",
            title: "SDLC · Ciclo de Vida del Desarrollo de Software",
          },
        ],
      },

      // 5. ORGANIZACIÓN Y LIDERAZGO
      {
        id: "organizacion-liderazgo",
        emoji: "🏢",
        title: "Organización y Liderazgo",
        description:
          "Estructuras organizacionales, personas, cultura y dirección.",
        children: [
          {
            id: "cultura-organizacional",
            emoji: "🌱",
            title: "Cultura Organizacional",
          },
          {
            id: "teoria-sociotecnica",
            emoji: "👥",
            title: "Teoría Sociotécnica",
          },
          {
            id: "etps",
            emoji: "🧩",
            title: "ETPS · Estrategia, Tecnología, Personas y Sistemas",
          },
          {
            id: "estructura-funcional",
            emoji: "🏢",
            title: "Estructura Funcional",
          },
          {
            id: "estructura-divisional",
            emoji: "🏬",
            title: "Estructura Divisional",
          },
          {
            id: "estructura-matricial",
            emoji: "🔀",
            title: "Estructura Matricial",
          },
          {
            id: "estructura-horizontal",
            emoji: "↔️",
            title: "Estructura Horizontal",
          },
          {
            id: "estructura-holocratica",
            emoji: "⭕",
            title: "Estructura Holocrática",
          },
          { id: "organizacion-red", emoji: "🕸️", title: "Organización en Red" },
          { id: "organigrama", emoji: "🌳", title: "Organigrama" },
          {
            id: "liderazgo-transaccional",
            emoji: "🤝",
            title: "Liderazgo Transaccional",
          },
          {
            id: "liderazgo-transformacional",
            emoji: "🚀",
            title: "Liderazgo Transformacional",
          },
          {
            id: "liderazgo-servicial",
            emoji: "❤️",
            title: "Liderazgo Servicial",
          },
          {
            id: "agilidad-empresarial",
            emoji: "⚡",
            title: "Agilidad Empresarial",
          },
          {
            id: "exO",
            emoji: "🚀",
            title: "Filosofía ExO · Organización Exponencial",
          },
        ],
      },

      // 6. TECNOLOGÍA EMPRESARIAL
      {
        id: "tecnologia-empresarial",
        emoji: "💻",
        title: "Tecnología Empresarial",
        description:
          "Tecnologías, sistemas y transformación digital de las empresas.",
        children: [
          {
            id: "transformacion-digital",
            emoji: "🔄",
            title: "Transformación Digital",
          },
          {
            id: "transformacion-transfronteriza",
            emoji: "🌍",
            title: "Transformación Digital Transfronteriza",
          },
          {
            id: "escalabilidad-operativa-digital",
            emoji: "📈",
            title: "Escalabilidad Operativa Digital",
          },
          { id: "digital-first", emoji: "📱", title: "Digital First" },
          { id: "industria-4", emoji: "🏭", title: "Industria 4.0" },
          {
            id: "tech-companies",
            emoji: "💻",
            title: "Empresas Tecnológicas (Tech Companies)",
          },
          {
            id: "enterprise-software",
            emoji: "🖥️",
            title: "Software Empresarial",
          },
          {
            id: "business-ai",
            emoji: "🤖",
            title: "Business AI / Enterprise AI",
          },
          {
            id: "business-automation",
            emoji: "⚙️",
            title: "Automatización Empresarial",
          },
          {
            id: "erp",
            emoji: "🗄️",
            title: "ERP · Enterprise Resource Planning",
          },
          {
            id: "crm",
            emoji: "👥",
            title: "CRM · Customer Relationship Management",
          },
          { id: "scm", emoji: "🚚", title: "SCM · Supply Chain Management" },
          { id: "hcm", emoji: "🧑‍💼", title: "HCM · Human Capital Management" },
          {
            id: "plm",
            emoji: "📦",
            title: "PLM · Product Lifecycle Management",
          },
          { id: "cms", emoji: "📝", title: "CMS · Content Management System" },
          { id: "fintech", emoji: "💳", title: "Fintech" },
        ],
      },

      // 7. DATOS E INTELIGENCIA EMPRESARIAL
      {
        id: "datos-inteligencia",
        emoji: "📊",
        title: "Datos e Inteligencia Empresarial",
        description:
          "Gestión, transformación, análisis y utilización estratégica de datos.",
        children: [
          {
            id: "business-intelligence",
            emoji: "📊",
            title: "BI · Business Intelligence",
          },
          {
            id: "data-driven-decision",
            emoji: "🧠",
            title: "Data-Driven Decision Making",
          },
          {
            id: "data-driven-culture",
            emoji: "📈",
            title: "Data-Driven Culture",
          },
          {
            id: "data-driven-organization",
            emoji: "🏢",
            title: "Data-Driven Organization",
          },
          { id: "etl", emoji: "🔄", title: "ETL · Extract, Transform, Load" },
          { id: "diwk", emoji: "🔺", title: "Pirámide DIKW" },
        ],
      },

      // 8. ÉTICA Y RESPONSABILIDAD EMPRESARIAL
      {
        id: "etica-responsabilidad",
        emoji: "⚖️",
        title: "Ética y Responsabilidad Empresarial",
        description:
          "Principios éticos, obligaciones, cumplimiento y responsabilidad corporativa.",
        children: [
          { id: "etica-empresarial", emoji: "⚖️", title: "Ética Empresarial" },
          { id: "deontologia", emoji: "📜", title: "Deontología Empresarial" },
          { id: "compliance", emoji: "🛡️", title: "Compliance" },
          {
            id: "rse",
            emoji: "🌱",
            title: "Responsabilidad Social Empresarial (RSE)",
          },
          {
            id: "cdr",
            emoji: "🔐",
            title: "Responsabilidad Digital Corporativa (CDR)",
          },
          { id: "gdpr", emoji: "🔒", title: "GDPR" },
          { id: "ansi", emoji: "📐", title: "Estándar ANSI" },
        ],
      },

      // 9. ENTORNO EMPRESARIAL Y GLOBALIZACIÓN
      {
        id: "entorno-globalizacion",
        emoji: "🌍",
        title: "Entorno Empresarial y Globalización",
        description:
          "Mercados, tendencias, internacionalización y entorno económico.",
        children: [
          { id: "economia-digital", emoji: "💻", title: "Economía Digital" },
          {
            id: "globalizacion-digital",
            emoji: "🌐",
            title: "Globalización Digital",
          },
          {
            id: "fronteras-digitales",
            emoji: "🗺️",
            title: "Fronteras Digitales",
          },
          {
            id: "cadenas-valor-globales",
            emoji: "🔗",
            title: "Cadenas de Valor Globales",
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
    description: "Interés, precios, costos, ganancias y rentabilidad.",
    children: [
      {
        id: "matematica-financiera",
        emoji: "📈",
        title: "Matemática Financiera",
        description: "Intereses y operaciones financieras.",
        children: [
          {
            id: "interes-simple",
            emoji: "📊",
            title: "Interés Simple",
          },
          {
            id: "interes-compuesto",
            emoji: "📈",
            title: "Interés Compuesto",
          },
        ],
      },

      {
        id: "precios-operaciones",
        emoji: "🏷️",
        title: "Precios y Operaciones Comerciales",
        description:
          "Determinación de precios, descuentos y operaciones de venta.",
        children: [
          { id: "precio-lista", emoji: "🏷️", title: "Precio de Lista (PL)" },
          { id: "precio-costo", emoji: "📦", title: "Precio de Costo (PC)" },
          { id: "precio-venta", emoji: "💰", title: "Precio de Venta (PV)" },
          { id: "ganancia", emoji: "📈", title: "Ganancia" },
          { id: "perdida", emoji: "📉", title: "Pérdida" },
          { id: "markup", emoji: "➕", title: "Markup (Margen de Recargo)" },
          { id: "descuento-simple", emoji: "🏷️", title: "Descuento Simple" },
          {
            id: "descuentos-sucesivos",
            emoji: "🔖",
            title: "Descuentos Sucesivos",
          },
          {
            id: "regla-tres-simple",
            emoji: "🧮",
            title: "Regla de Tres Simple",
          },
        ],
      },

      {
        id: "costos-rentabilidad",
        emoji: "💵",
        title: "Costos y Rentabilidad",
        description: "Análisis de costos, beneficios y márgenes empresariales.",
        children: [
          { id: "cogs", emoji: "📦", title: "Costo de Ventas (COGS)" },
          { id: "ganancia-bruta", emoji: "💰", title: "Ganancia Bruta (GB)" },
          { id: "ganancia-neta", emoji: "💵", title: "Ganancia Neta (GN)" },
          { id: "margen-ganancia", emoji: "📊", title: "Margen de Ganancia" },
          {
            id: "margen-bruto",
            emoji: "📈",
            title: "Margen de Ganancia Bruto",
          },
          {
            id: "margen-operativo",
            emoji: "⚙️",
            title: "Margen Operativo (EBIT)",
          },
          { id: "margen-neto", emoji: "💹", title: "Margen de Ganancia Neto" },
          { id: "ebitda", emoji: "📊", title: "EBITDA" },
        ],
      },

      {
        id: "evaluacion-financiera",
        emoji: "🎯",
        title: "Evaluación Financiera",
        description:
          "Medición de inversiones y análisis de viabilidad económica.",
        children: [
          { id: "roi", emoji: "📈", title: "ROI (Retorno sobre la Inversión)" },
          { id: "punto-equilibrio", emoji: "⚖️", title: "Punto de Equilibrio" },
        ],
      },
    ],
  },
];

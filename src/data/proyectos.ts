import type { Proyecto } from './types';

export const proyectos: Proyecto[] = [
  {
    slug: 'percepcion-robotica-cimat',
    titulo: 'Aterrizaje de emergencia para drones',
    contexto: 'Tesis de maestría · CIMAT',
    pregunta:
      '¿Cómo distinguir una superficie de aterrizaje de un terreno que solo parece plano desde el aire?',
    aporte:
      'Desarrollo un sistema de percepción para evaluar zonas de aterrizaje en el simulador ViVa-SAFELAND. Combino la forma de la superficie con el tipo de objeto que aparece en ella.',
    metodo:
      'Estimo profundidad monocular con Depth Anything y reconstruyo el terreno con NumPy y Open3D. Una U-Net optimizada con TensorRT FP16 segmenta la imagen. Al combinar las dos señales, el sistema puede descartar una región por su geometría o por su clase, y abstenerse cuando ninguna reúne las condiciones.',
    limites:
      'La investigación está en curso. El visor usa un terreno sintético con alturas y clases programadas para explicar el método. Las capas ilustrativas no son predicciones del modelo ni mediciones de precisión.',
    destacado: true,
    fondo: 'DRONES',
    chips: ['Depth Anything', 'U-Net', 'TensorRT FP16', 'Open3D', 'PyTorch', 'ViVa-SAFELAND'],
    hitos: [
      { etiqueta: 'Institución', valor: 'CIMAT · Maestría en Robótica' },
      { etiqueta: 'Entrada', valor: 'Cámara RGB monocular' },
      { etiqueta: 'Criterio', valor: 'Geometría 3D + semántica' },
    ],
    enlaces: [{ etiqueta: 'Explorar el visor', href: '#percepcion' }],
  },
  {
    slug: 'arquitectura-cv-ia',
    titulo: 'Un laboratorio en el navegador',
    contexto: 'Frontend · Gráficos interactivos',
    pregunta: '¿Cómo transformar una nube de partículas sin interrumpir la lectura del currículum?',
    aporte:
      'Construí este portafolio con Astro y TypeScript. La misma nube de partículas se transforma en un cerebro, un cohete experimental, un dron cuadricóptero, una nube de puntos del terreno y finalmente converge de regreso al cerebro.',
    metodo:
      'Un shader de vértices en Three.js transforma 65 000 partículas con el scroll y anima en tiempo real la estela del cohete, los cuatro rotores y el cono de visión del dron, el barrido sobre la nube de puntos 3D y la convergencia final al cerebro. Las cápsulas flotantes se expanden según el recorrido o al interactuar con ellas y mantienen conectores en codo anclados a cada pieza 3D. La animación se detiene con la pausa o al ocultar la pestaña.',
    limites:
      'El modelo cerebral es una interpretación artística. Los dispositivos sin WebGL conservan una ilustración vectorial y el contenido curricular en HTML.',
    fondo: 'WEB 3D',
    chips: ['Astro', 'TypeScript', 'Three.js', 'WebGL 2', 'GLSL', 'Accesibilidad AA'],
    hitos: [
      { etiqueta: 'Escena', valor: '7 paradas · 65 000 partículas' },
      { etiqueta: 'Atmósfera', valor: 'Cortina Claro ↔ Negro OLED' },
      { etiqueta: 'Respaldo', valor: 'Impresión A4 y modo sin WebGL' },
    ],
    enlaces: [{ etiqueta: 'Volver a la escena', href: '#inicio' }],
  },
  {
    slug: 'fisica-y-coheteria-experimental',
    titulo: 'Física experimental y divulgación',
    contexto: 'Física · UAZ',
    pregunta:
      '¿Cómo pasar de un modelo físico a una explicación que otras personas puedan discutir y poner a prueba?',
    aporte:
      'Presenté trabajos sobre la ley de Hubble y la anomalía del Pioneer 6 en el Congreso Nacional de Física. En 2024 coordiné un equipo en el Taller de Introducción a la Cohetería Experimental.',
    metodo:
      'En los congresos usé pósteres para exponer el razonamiento, las hipótesis y las preguntas abiertas. En el taller combiné coordinación técnica y diseño asistido por computadora. También participé en tres ediciones de Expo-Ciencias LUMAT.',
    limites:
      'Las ponencias corresponden a trabajos de formación.',
    fondo: 'FÍSICA',
    chips: ['SolidWorks', 'Python y NumPy', 'Cohetería Experimental', 'LaTeX', 'Congreso Nacional de Física', 'LUMAT'],
    hitos: [
      { etiqueta: 'Liderazgo', valor: 'Líder de equipo · Cohetería 2024' },
      { etiqueta: 'Ponencias', valor: 'CNF Morelia 2023 y Chihuahua 2024' },
      { etiqueta: 'Divulgación', valor: 'Expo-Ciencias LUMAT (2022–2024)' },
    ],
    enlaces: [{ etiqueta: 'Ver mis habilidades en física', href: '#laboratorio' }],
  },
  {
    slug: 'plantilla-marca-personal',
    titulo: 'Sitio web base para marca personal',
    contexto: 'Diseño web · Plantilla económica',
    pregunta:
      '¿Cómo tener una página profesional, rápida y lista para compartir sin pagar un desarrollo complejo desde cero?',
    aporte:
      'Adapté la arquitectura de la primera versión de mi portafolio en un boceto genérico de marca personal pensado para profesionistas, consultores y perfiles independientes que buscan presencia web clara a bajo costo.',
    metodo:
      'Sitio estático en Astro con seis secciones modulares (portada, sobre mí, servicios, proyectos, trayectoria y contacto), modo claro y oscuro, fondo interactivo opcional de partículas y diseño adaptable a celular. Se publica gratis en GitHub Pages o Netlify sin servidor ni mensualidades.',
    limites:
      'El boceto usa un perfil ficticio (“Alex Vega”) para mostrar la estructura, el ritmo de lectura y las secciones incluidas; al personalizarlo se sustituyen textos, colores, logotipo, enlaces y fotografía.',
    fondo: 'PLANTILLA',
    chips: ['Astro', 'Diseño responsivo', 'Modo claro / oscuro', 'SEO básico', 'Hosting gratuito', 'Bajo costo'],
    hitos: [
      { etiqueta: 'Formato', valor: 'Marca personal modular (6 secciones)' },
      { etiqueta: 'Infraestructura', valor: 'Estático · sin servidor ni mensualidades' },
      { etiqueta: 'Personalización', valor: 'Textos, paleta, logo y foto editables' },
    ],
    enlaces: [{ etiqueta: 'Abrir boceto en vivo', href: 'demos/marca-personal/' }],
  },
];

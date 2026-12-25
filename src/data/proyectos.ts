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
    enlaces: [{ etiqueta: 'Explorar el visor', href: '#percepcion' }],
  },
  {
    slug: 'arquitectura-cv-ia',
    titulo: 'Un laboratorio en el navegador',
    contexto: 'Frontend · Gráficos interactivos',
    pregunta: '¿Cómo transformar una nube de partículas sin interrumpir la lectura del currículum?',
    aporte:
      'Construí este portafolio con Astro y TypeScript. La misma nube de puntos dibuja un cerebro, el atractor de Lorenz, capas de visión y un relieve a medida que se recorre el CV.',
    metodo:
      'El shader de vértices de Three.js transforma las partículas con el scroll. Entre Proyectos y Contacto, la figura se queda quieta al dejar de desplazar la página. Las trayectorias de Lorenz se calculan con Runge–Kutta de cuarto orden. En pantallas táctiles, el arrastre horizontal gira la cámara y el vertical desliza la página. La animación se detiene con la pausa o al ocultar la pestaña. Usé asistencia de IA durante el desarrollo y revisé la composición en distintos tamaños de pantalla.',
    limites:
      'El modelo cerebral es una interpretación artística. Los dispositivos sin WebGL conservan una ilustración vectorial y el contenido curricular en HTML.',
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
      'Las ponencias corresponden a trabajos de formación. El atractor del fondo ilustra la sensibilidad a las condiciones iniciales de un sistema dinámico.',
    enlaces: [{ etiqueta: 'Ver la nota sobre el atractor', href: '#laboratorio' }],
  },
];

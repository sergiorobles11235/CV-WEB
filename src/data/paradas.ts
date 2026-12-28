export const paradas = [
  {
    id: 'inicio', menu: 'Inicio', titulo: 'Sergio Robles', fondo: 'FÍSICO',
    frase: 'Soy físico: convierto datos en modelos, y modelos en páginas que se entienden.',
    notas: [
      ['Físico', 'Estudié Física en la UAZ y hoy curso la maestría en Robótica en el CIMAT.'],
      ['Datos', 'Analizo mediciones y entreno redes neuronales.'],
      ['Web e investigación', 'Explico resultados con interfaces que se pueden explorar.'],
    ],
  },
  {
    id: 'laboratorio', menu: 'Física', titulo: 'Modelo', fondo: 'FÍSICA',
    frase: 'Puedo modelar y simular sistemas físicos.',
    notas: [
      ['Modelado', 'Identifico las variables de un sistema y planteo las ecuaciones que lo describen.'],
      ['Análisis experimental', 'Uso Python y NumPy para analizar mediciones y comprobar los límites del modelo.'],
      ['Comunicación científica', 'Preparo gráficas con Matplotlib y explico los resultados en pósteres y ponencias.'],
    ],
  },
  {
    id: 'datos', menu: 'Datos', titulo: 'Enseño a ver', fondo: 'DATOS',
    frase: 'Puedo analizar tus datos y prototipar modelos de visión.',
    notas: [
      ['Datos', 'Limpio y analizo con Python, NumPy y estadística experimental.'],
      ['Redes', 'Cada capa combina lo que detectó la anterior. Trabajo con PyTorch.'],
      ['Visión', 'Segmento y estimo profundidad con U-Net y Depth Anything.'],
    ],
  },
  {
    id: 'web', menu: 'Web', titulo: 'Construyo', fondo: 'WEB',
    frase: 'Puedo hacerte una página animada en 3D, sin videos pesados.',
    notas: [
      ['Interfaz', 'Construyo sitios con TypeScript y Astro.'],
      ['Movimiento', 'Animo en 3D con Three.js y GLSL, sin videos.'],
      ['Grupo TensorIA', 'Soy cofundador de este laboratorio y consultoría.'],
    ],
  },
  {
    id: 'investigacion', menu: 'Investigación', titulo: 'Investigo', fondo: 'DRONES',
    frase: 'Puedo colaborar en visión por computadora para drones.',
    notas: [
      ['Problema', 'Un dron debe elegir dónde aterrizar con una sola cámara.'],
      ['Método', 'Combino la forma del terreno con el reconocimiento de obstáculos.'],
      ['Selección', 'El sistema propone una zona o se abstiene si ninguna cumple los criterios.'],
    ],
  },
  {
    id: 'trayectoria', menu: 'Trayectoria', titulo: 'Trayectoria', fondo: 'RUTA',
    frase: 'De la física a la robótica y la visión por computadora.',
    notas: [
      ['Formación · 2021–2025', 'Estudié Física en la UAZ y me titulé por promedio.'],
      ['Ponencias · 2023 y 2024', 'Presenté pósteres sobre la anomalía del Pioneer 6 y la ley de Hubble en el Congreso Nacional de Física.'],
      ['Liderazgo · 2024', 'Coordiné un equipo en el Taller de Introducción a la Cohetería Experimental en Zacatecas.'],
      ['Maestría · Desde 2025', 'En el CIMAT estudio Robótica e investigo cómo elegir zonas de aterrizaje para drones.'],
      ['Habilidades', 'Entreno redes con PyTorch, proceso imágenes con OpenCV y reconstruyo superficies con Open3D.'],
    ],
  },
  {
    id: 'contacto', menu: 'Contacto', titulo: 'Hablemos', fondo: 'HOLA',
    frase: 'Cuéntame qué necesitas.',
    notas: [],
  },
] as const;

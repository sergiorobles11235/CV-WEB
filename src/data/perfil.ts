import type { Perfil } from './types';

export const perfil: Perfil = {
  nombre: 'Sergio Robles',
  nombreCompleto: 'Sergio Bernardo Robles Delgado',
  ubicacion: 'Zacatecas, Zac., México',
  titular:
    'Físico y estudiante de la maestría en Robótica del CIMAT. Investigo cómo los drones perciben su entorno mediante visión por computadora.',
  resumen:
    'Estudié Física en la Universidad Autónoma de Zacatecas. En el Congreso Nacional de Física presenté dos investigaciones, una sobre la ley de Hubble y otra sobre la anomalía del Pioneer 6.',
  formacion: [
    'Maestría en Ciencias con Orientación en Robótica — CIMAT, Unidad Zacatecas (ago. 2025 – jun. 2027, prevista)',
    'Tesista en Inteligencia Artificial y Visión por Computadora — CIMAT Zacatecas (ago. 2025 – actualidad)',
    'Licenciatura en Física — Universidad Autónoma de Zacatecas (UAZ, 2021 – 2025), titulado por promedio',
    'Líder de equipo — Taller de Introducción a la Cohetería Experimental (Zacatecas, 2024)',
  ],
  ponencias: [
    {
      evento: 'Congreso Nacional de Física (Chihuahua, 2024)',
      detalle: 'Presentación de póster: Naturaleza de la Ley de Hubble de Primeros Principios.',
    },
    {
      evento: 'Congreso Nacional de Física (Morelia, 2023)',
      detalle:
        'Presentación de póster: Anomalía del Pioneer 6 (explicación por fricción gravitacional).',
    },
    {
      evento: 'Expo-Ciencias LUMAT (2022 – 2024)',
      detalle:
        'Presentación de proyectos científicos y actividades de divulgación durante tres años consecutivos.',
    },
    {
      evento: 'Congreso Nacional de Física (Zacatecas, 2022) y Seminarios de Física (2021 – 2025)',
      detalle: 'Participación como asistente en ponencias especializadas y seminarios académicos.',
    },
  ],
  reconocimientos: [
    'Titulado por promedio: Licenciatura en Física, Universidad Autónoma de Zacatecas (2025).',
    'Mejor promedio de generación: Bachillerato Físico-Matemático, Prepa IV (2019).',
  ],
  habilidades: [
    {
      categoria: 'Desarrollo frontend y gráficos',
      items: ['HTML', 'CSS', 'TypeScript', 'Astro', 'Three.js', 'WebGL', 'GLSL'],
    },
    {
      categoria: 'IA y visión por computadora',
      items: [
        'PyTorch',
        'Redes neuronales profundas',
        'TensorRT',
        'OpenCV',
        'Open3D',
        'Depth Anything',
        'U-Net',
      ],
    },
    {
      categoria: 'Programación y análisis de datos',
      items: [
        'Python',
        'NumPy',
        'Matplotlib',
        'Jupyter Notebook',
        'LaTeX',
        'Estadística experimental',
      ],
    },
    {
      categoria: 'Diseño y herramientas',
      items: ['SolidWorks', 'Análisis CAD', 'Conexiones MCP', 'GeoGebra', 'Microsoft Office'],
    },
    {
      categoria: 'Competencias complementarias',
      items: [
        'Participación en hackatones',
        'Talleres técnicos y científicos',
        'Redacción técnica',
        'Comunicación científica',
        'Coordinación de equipos',
      ],
    },
  ],
  idiomas: ['Español (nativo)', 'Inglés (B2)'],
  contactos: [
    {
      etiqueta: 'LinkedIn',
      href: 'https://www.linkedin.com/in/sergio-bernardo-robles-delgado-2a3723453',
      descripcion: 'Perfil profesional y contacto directo',
      externo: true,
    },
    {
      etiqueta: 'GitHub',
      href: 'https://github.com/sergiorobles11235',
      externo: true,
    },
  ],
  correoAutorizado: 'sergiobernardo.roblesdelgado@fisica.uaz.edu.mx',
  cv: { etiqueta: 'Descargar CV', ruta: 'cv/CV-Sergio-Robles.pdf', bytes: 11787 },
};

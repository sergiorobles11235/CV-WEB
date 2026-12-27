import type { PaginaWeb, ProyectoPrincipal } from './types';

// Actualiza href en cuanto confirmes la URL publica de Grupo TensorIA.
export const proyectoPrincipal: ProyectoPrincipal = {
  titulo: 'Grupo TensorIA',
  rol: 'Cofundador',
  resumen:
    'Laboratorio y consultoría de inteligencia artificial. Mi área es visión por computadora y percepción 3D.',
  area: 'Visión por computadora y percepción 3D',
  href: undefined,
  estado: 'Enlace del sitio pendiente por confirmar',
};

// Agrega nuevos objetos aqui para mostrar mas paginas web en la seccion #paginas-web.
export const paginasWeb: PaginaWeb[] = [
  {
    slug: 'grupo-tensoria',
    titulo: 'Grupo TensorIA',
    rol: 'Cofundador · Sitio del grupo',
    resumen:
      'Sitio del laboratorio y consultoría de IA. Participo en el área de visión por computadora y percepción 3D.',
    tecnologias: ['IA aplicada', 'Visión 3D', 'Consultoría'],
    href: undefined,
    estado: 'Enlace por confirmar',
    principal: true,
  },
  {
    slug: 'portafolio-personal',
    titulo: 'Portafolio personal',
    rol: 'Diseño y desarrollo propio',
    resumen:
      'Este sitio: Astro, TypeScript y nube de puntos 3D generada con profundidad precalculada, legible sin WebGL.',
    tecnologias: ['Astro', 'TypeScript', 'Three.js'],
    href: 'https://sergiorobles11235.github.io/CV-WEB/',
    estado: 'En línea',
  },
  {
    slug: 'portafolio-borrador-v1',
    titulo: 'Portafolio interactivo (borrador v1)',
    rol: 'Versión previa · Muestra WebGL',
    resumen:
      'Primera versión con partículas en GLSL y transiciones controladas por scroll, guardada en la rama borrador-v1.',
    tecnologias: ['Astro', 'GLSL', 'Three.js'],
    detalleRuta: 'proyectos/arquitectura-cv-ia',
    estado: 'Respaldo v1',
  },
];

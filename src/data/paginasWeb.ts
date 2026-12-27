import type { PaginaWeb, ProyectoPrincipal } from './types';

export const proyectoPrincipal: ProyectoPrincipal = {
  titulo: 'Grupo TensorIA',
  rol: 'Cofundador',
  resumen:
    'Laboratorio y consultoría de inteligencia artificial. Mi área es visión por computadora y percepción 3D.',
  area: 'Visión por computadora y percepción 3D',
  href: 'https://sergiorobles11235.github.io/grupo-tensor-ia/',
};

// Agrega nuevos sitios aqui (con mostrarEnGaleriaWeb: true) para mostrarlos en #paginas-web.
export const paginasWeb: PaginaWeb[] = [
  {
    slug: 'grupo-tensoria',
    titulo: 'Grupo TensorIA',
    rol: 'Cofundador · Sitio del grupo',
    resumen:
      'Sitio del laboratorio y consultoría de inteligencia artificial. Mi área es visión por computadora y percepción 3D.',
    tecnologias: ['IA aplicada', 'Visión 3D', 'Consultoría'],
    href: 'https://sergiorobles11235.github.io/grupo-tensor-ia/',
    previewKey: 'tensoria',
    mostrarEnGaleriaWeb: false,
  },
  {
    slug: 'portafolio-personal',
    titulo: 'Portafolio personal',
    rol: 'Diseño y desarrollo propio',
    resumen:
      'Este sitio en Astro, TypeScript y Three.js con nube de puntos 3D generada desde un mapa de profundidad precalculado.',
    tecnologias: ['Astro', 'TypeScript', 'Three.js'],
    href: 'https://sergiorobles11235.github.io/CV-WEB/',
    previewKey: 'portafolio',
    mostrarEnGaleriaWeb: true,
  },
];

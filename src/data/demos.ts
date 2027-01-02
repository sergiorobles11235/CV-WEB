export interface DemoWeb {
  readonly id: string;
  readonly nombre: string;
  readonly giro: string;
  readonly etiquetaCorta: string;
  readonly href: string;
}

export const demosWeb: readonly DemoWeb[] = [
  {
    id: 'dentista',
    nombre: 'Consultorio Dental',
    giro: 'Salud · 3D',
    etiquetaCorta: 'Dentista',
    href: 'https://sergiorobles11235.github.io/demo-dentista/',
  },
  {
    id: 'dj',
    nombre: 'Night Signal · DJ',
    giro: 'Eventos · 3D Neon',
    etiquetaCorta: 'DJ',
    href: 'https://sergiorobles11235.github.io/demo-dj/',
  },
  {
    id: 'daniela',
    nombre: 'Consulta Psicológica',
    giro: 'Bienestar · 3D',
    etiquetaCorta: 'Psicóloga',
    href: 'https://sergiorobles11235.github.io/demo-daniela/',
  },
  {
    id: 'gym',
    nombre: 'Forja Gym',
    giro: 'Fitness · 3D',
    etiquetaCorta: 'Gym',
    href: 'https://sergiorobles11235.github.io/demo-gym/',
  },
  {
    id: 'papeleria',
    nombre: 'Pliego · Papelería',
    giro: 'Comercio · Cotizador',
    etiquetaCorta: 'Papelería',
    href: 'https://sergiorobles11235.github.io/demo-papeleria/',
  },
  {
    id: 'arquitectura',
    nombre: 'Atelier Cala · Arquitectura',
    giro: 'Arquitectura · 3D',
    etiquetaCorta: 'Arquitectura',
    href: 'https://sergiorobles11235.github.io/demo-arquitectura/',
  },
  {
    id: 'remodelacion',
    nombre: 'Trazo & Obra · Remodelación',
    giro: 'Remodelación · 3D',
    etiquetaCorta: 'Remodelación',
    href: 'https://sergiorobles11235.github.io/demo-remodelacion/',
  },
  {
    id: 'aleph-estudio',
    nombre: 'Aleph Estudio · Catálogo',
    giro: 'Estudio Web · 3D',
    etiquetaCorta: 'Aleph Estudio',
    href: 'https://sergiorobles11235.github.io/aleph-estudio/',
  },
];

import type { ProcesoPaso } from './types';
export const procesoPasos: ProcesoPaso[] = [
  {
    fase: 'Renderizado',
    titulo: 'Densidad adaptable',
    decision: 'El tamaño de pantalla determina el presupuesto de partículas.',
    evidencia:
      'Al iniciar, la portada usa 24 000 puntos en pantallas compactas o táctiles y 62 000 en pantallas amplias.',
  },
  {
    fase: 'Movimiento',
    titulo: 'Control de la animación',
    decision: 'El desplazamiento se mantiene bajo el control del navegador.',
    evidencia:
      'Con movimiento reducido, la escena abre en pausa y los cambios de figura son inmediatos.',
  },
  {
    fase: 'Validación',
    titulo: 'Navegación verificable',
    decision: 'Cada proyecto tiene su propia ruta estática.',
    evidencia:
      'El validador comprueba los destinos locales y los fragmentos de los enlaces del HTML compilado.',
  },
];

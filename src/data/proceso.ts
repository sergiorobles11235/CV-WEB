import type { ProcesoPaso } from './types';
export const procesoPasos: ProcesoPaso[] = [
  {
    fase: 'Renderizado',
    titulo: 'Densidad adaptable',
    decision: 'El tamaño de pantalla determina el presupuesto de partículas.',
    evidencia:
      'Al iniciar, la portada usa 18 500 puntos en pantallas de menos de 760 píxeles de ancho o con un puntero de baja precisión, y 65 000 en las demás.',
  },
  {
    fase: 'Movimiento',
    titulo: 'Control de la animación',
    decision: 'El desplazamiento se mantiene bajo el control del navegador.',
    evidencia:
      'Con movimiento reducido, las figuras se muestran como ilustraciones fijas y todas las explicaciones están disponibles en orden.',
  },
  {
    fase: 'Validación',
    titulo: 'Navegación verificable',
    decision: 'Cada proyecto tiene su propia ruta estática.',
    evidencia:
      'El validador comprueba los destinos locales y los fragmentos de los enlaces del HTML compilado.',
  },
];

export const fisica = [
  { at: 0, label: 'Ecuaciones', title: 'Cómo nace una trayectoria',
    text: 'Dos partículas parten casi del mismo punto. Las coordenadas iniciales son (1, 1, 1) y (1,001, 1, 1). Ambas siguen las ecuaciones de Lorenz.' },
  { at: 0.24, label: 'Trayectorias', title: 'El movimiento deja un rastro',
    text: 'Cada punto conserva una posición calculada en tres dimensiones. Al girar la cámara se ve cómo las trayectorias rodean dos regiones en el espacio.' },
  { at: 0.49, label: 'Separación', title: 'Una diferencia de 0,001',
    text: 'La partícula cian y la naranja siguen las mismas reglas. La lectura Δ mide la distancia entre ambas en el tiempo t que marca el visor.' },
  { at: 0.74, label: 'Caos', title: 'El atractor en tres dimensiones',
    text: 'Las trayectorias se separan, pero siguen recorriendo la misma región del espacio. Ese contraste entre reglas precisas y sensibilidad al punto de partida caracteriza al caos determinista.' },
];

export const red = [
  { at: 0, label: 'Entrada', title: 'La imagen se vuelve partículas',
    text: 'Cada partícula del primer plano conserva un valor de color de la imagen del dron, muestreada en una cuadrícula de 64 × 42.' },
  { at: 0.24, label: 'Bordes', title: 'Aparece un segundo plano',
    text: 'El filtro de Sobel mide cambios de intensidad. Las partículas más brillantes marcan bordes tanto en el dron como en el terreno.' },
  { at: 0.49, label: 'Rasgos', title: 'Capas que resumen la imagen',
    text: 'Cada reducción conserva el valor máximo de una ventana de 2 × 2. Los planos de 32 × 21 y 16 × 11 muestran cómo se concentra la información.' },
  { at: 0.74, label: 'Salida', title: 'De los planos a la imagen',
    text: 'La cámara vuelve a la vista original. El recuadro indica dónde aparecería la detección del dron en la salida de un modelo.' },
];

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

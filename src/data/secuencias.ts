export const fisica = [
  { at: 0, label: 'Sistema', title: 'De la gravedad a la órbita',
    text: 'Un planeta cae continuamente hacia su estrella. Su velocidad lateral hace que esa caída trace una órbita. Aquí seguimos al planeta azul.' },
  { at: 0.24, label: 'Geometría', title: 'Una elipse, dos focos',
    text: 'Al mirar de frente el plano orbital aparece la elipse. La estrella ocupa uno de los focos. El otro foco es un punto geométrico.' },
  { at: 0.49, label: 'Velocidad', title: 'Más rápido cerca del Sol',
    text: 'La flecha muestra la velocidad instantánea. Es tangente a la órbita y se alarga cuando el planeta pasa cerca del Sol.' },
  { at: 0.74, label: 'Áreas', title: 'Mismo tiempo, misma área',
    text: 'Los sectores cian y dorado corresponden a intervalos iguales. Cerca del Sol el arco es mayor y el radio menor. Las dos áreas son iguales.' },
];

export const red = [
  { at: 0, label: 'Entrada', title: 'Una imagen entra a la red',
    text: 'La escena muestra un dron visto desde arriba. Para un modelo, la imagen empieza como una cuadrícula de valores de color.' },
  { at: 0.24, label: 'Bordes', title: 'De píxeles a bordes',
    text: 'Un filtro detecta cambios de intensidad. En el mapa se iluminan los contornos del dron y también otros bordes del terreno.' },
  { at: 0.49, label: 'Rasgos', title: 'De bordes a formas',
    text: 'Las capas de una red pueden combinar patrones locales en rasgos más complejos. El esquema sigue ese paso desde la imagen hasta unos pocos canales de activación.' },
  { at: 0.74, label: 'Salida', title: 'Localizar un objeto',
    text: 'Una red de detección puede devolver una clase y un recuadro. Aquí el recuadro señala al dron para ilustrar cómo se vería esa salida.' },
];

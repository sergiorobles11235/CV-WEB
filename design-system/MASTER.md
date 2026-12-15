# Sergio Robles · Física, visión e inteligencia artificial

La primera pantalla presenta la especialidad, el nombre, dos rutas de lectura y una sola escena. La nube representa un cerebro estilizado, un nudo toroidal y un relieve. Es una pieza artística. El visor representa datos sintéticos y la red de cuatro capas es ilustrativa.

## Identidad

- Noche combina un fondo #060B18, superficies #0C1427, texto #F4F7FF y cian #68E5F1. La nube suma luz y mezcla turquesa, azul y violeta.
- Día combina fondo #F6F7F3, superficies #E8EFF2, texto #0A2035 y azul #005F89. Retícula, iluminación difusa y partículas azul y cobre con composición normal.
- Bricolage Grotesque para títulos, IBM Plex Sans para la lectura e IBM Plex Mono para instrumentación. Fuentes locales.
- Márgenes fluidos y ancho de lectura acotado. Navegación compacta hasta 960 px. En vertical se apilan texto, figura y controles.

## Interacción

- El desplazamiento usa enlaces HTML nativos. La animación de la portada responde al puntero y al desplazamiento. Al bajar y subir, las partículas y los textos recorren las tres etapas. La pausa detiene el movimiento ambiental.
- SVG estático cuando WebGL 2 no está disponible. Three.js se importa de forma dinámica. Pausa manual, fuera de pantalla y con pestaña oculta. Se respeta el movimiento reducido.
- El laboratorio integra el atractor de Lorenz con el desplazamiento, controles de separación inicial y una cámara que se puede girar. La red proyecta planos de partículas en tres dimensiones. La tesis recorre seis etapas sobre un mismo terreno sintético. La posición de la página determina el fotograma del canvas. Con movimiento reducido, la portada muestra una sola figura y la tesis presenta las seis etapas en un flujo de lectura, sin fijar la pantalla. Sin canvas se conservan los textos.
- Las fotos de equipo cierran la trayectoria antes del contacto. Las fotografías se procesan con Astro para entregar versiones WebP adaptadas al ancho. Antes de publicar, confirmar permisos de las personas retratadas.
- La hoja de impresión selecciona el CV y los datos de contacto. Las fichas de proyectos conservan sus rutas en /CV-WEB/.

## Comprobaciones

Ejecutar npm run check, npm run build y npm run validate. Revisar las dos atmósferas, las anclas, el menú móvil, las seis etapas de la tesis en ambos sentidos, la impresión A4 y la pausa. Las métricas de rendimiento requieren mediciones en dispositivos y condiciones identificados.

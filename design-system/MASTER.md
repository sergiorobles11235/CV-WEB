# Sergio Robles · Física, visión e inteligencia artificial

La primera pantalla presenta la especialidad, el nombre, dos rutas de lectura y una sola escena. La nube representa un cerebro estilizado, un nudo toroidal y un relieve. Es una pieza artística. El visor representa datos sintéticos y la red de cuatro capas es ilustrativa.

## Identidad

- Noche combina grafito verdoso #07130F, superficies #101F19, texto #EEF5E9 y menta #91F2AB.
- Día combina fondo #F5F8EF, superficies #E7EFE5, texto #173428 y verde #195C3A. El tono ámbar distingue la segunda trayectoria.
- Bricolage Grotesque para títulos, IBM Plex Sans para la lectura e IBM Plex Mono para instrumentación. Fuentes locales.
- Márgenes fluidos y ancho de lectura acotado. Navegación compacta hasta 960 px. En vertical se apilan texto, figura y controles.

## Interacción

- El desplazamiento usa enlaces HTML nativos. La animación de la portada responde al puntero y al desplazamiento. Al bajar y subir, las partículas y los textos recorren las tres etapas. La pausa detiene el movimiento ambiental.
- SVG estático cuando WebGL 2 no está disponible. Three.js se importa de forma dinámica. Pausa manual, fuera de pantalla y con pestaña oculta. Se respeta el movimiento reducido.
- El fondo compartido de Three.js muestra las trayectorias de Lorenz. En el laboratorio se recorren con el desplazamiento en ambos sentidos y se puede cambiar la separación inicial o girar la cámara. Con movimiento reducido o sin WebGL se muestra una vista fija. La red proyecta planos de partículas en tres dimensiones. La tesis recorre seis etapas sobre un mismo terreno sintético. La posición de la página determina el fotograma del canvas. Con movimiento reducido, la portada muestra una sola figura y la tesis presenta las seis etapas en un flujo de lectura, sin fijar la pantalla. Sin canvas se conservan los textos.
- Las fotos de equipo cierran la trayectoria antes del contacto. Las fotografías se procesan con Astro para entregar versiones WebP adaptadas al ancho. Antes de publicar, confirmar permisos de las personas retratadas.
- La hoja de impresión selecciona el CV y los datos de contacto. Las fichas de proyectos conservan sus rutas en /CV-WEB/.

## Comprobaciones

Ejecutar npm run check, npm run build y npm run validate. Revisar las dos atmósferas, las anclas, el menú móvil, las seis etapas de la tesis en ambos sentidos, la impresión A4 y la pausa. Las métricas de rendimiento requieren mediciones en dispositivos y condiciones identificados.

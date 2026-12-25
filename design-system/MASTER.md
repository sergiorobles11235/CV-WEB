# Sergio Robles · Física, visión e inteligencia artificial

La primera pantalla presenta la especialidad, el nombre y dos rutas de lectura junto al cerebro de partículas. Con el scroll, la nube se convierte en el atractor de Lorenz, después en capas de visión y en el relieve. El visor de la tesis representa datos sintéticos.

## Identidad

- Noche combina grafito verdoso #07130F, superficies #101F19, texto #EEF5E9 y menta #91F2AB.
- Día combina fondo #F5F8EF, superficies #E7EFE5, texto #173428 y verde #195C3A. El tono ámbar distingue la segunda trayectoria.
- Times New Roman para títulos y lectura, con Tinos alojada en el sitio como respaldo. IBM Plex Mono para instrumentación.
- Márgenes fluidos y ancho de lectura acotado. Navegación compacta hasta 960 px. En vertical se apilan texto, figura y controles.

## Interacción

- El scroll nativo decide la forma de la nube y permite recorrer las transiciones en ambos sentidos. El tiempo controla el flujo por las trayectorias y la oscilación de la cámara hasta llegar a Proyectos. A partir de ahí el fondo se actualiza con el scroll y se queda quieto durante la lectura. Un arrastre horizontal con un dedo gira la figura y se conservan el scroll vertical y el zoom con dos dedos.
- Hay una vista estática para movimiento reducido o sin WebGL. La portada muestra primero la silueta estática. Three.js se importa cuando la portada está visible y el navegador tiene tiempo disponible. El movimiento se detiene con la pausa o al ocultar la pestaña.
- La tesis recorre seis etapas sobre un mismo terreno sintético. Su visor sigue el scroll y se conserva como parte del caso de estudio. Las etapas fluyen en la página al activar «Leer todas las etapas», con movimiento reducido o cuando la ventana tiene poca altura.
- Las fotos de equipo cierran la trayectoria antes del contacto. Las fotografías se procesan con Astro para entregar versiones WebP adaptadas al ancho. Antes de publicar, confirmar permisos de las personas retratadas.
- La hoja de impresión selecciona el CV y los datos de contacto. Las fichas de proyectos conservan sus rutas en /CV-WEB/.

## Comprobaciones

Ejecutar npm run check, npm run build y npm run validate. Revisar las dos atmósferas, las anclas, el menú móvil, las seis etapas de la tesis en ambos sentidos, la impresión A4 y la pausa. Las métricas de rendimiento requieren mediciones en dispositivos y condiciones identificados.

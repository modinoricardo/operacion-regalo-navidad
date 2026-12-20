# Operación: Regalo de Navidad

Historia interactiva de Richi para Staicy. El juego está pensado para móvil en vertical. Se sirve como archivos estáticos y funciona bajo una subcarpeta. Las respuestas y el progreso solo viven en la pestaña. Al recargar se vuelve al inicio.

## Jugar en el ordenador

1. Abre en Visual Studio o VS Code la carpeta que contiene `index.html`.
2. Abre **Ver → Terminal** o la terminal integrada del editor. En Windows, con Python 3 instalado, ejecuta

   ```powershell
   python -m http.server 8000 --bind 127.0.0.1
   ```

3. Abre [el juego local](http://127.0.0.1:8000/) en Chrome o Edge. Deja la terminal abierta. Para detener el servidor pulsa **Ctrl+C**.

Si tu comando de Python es `python3`, úsalo en lugar de `python`. Evita abrir `index.html` con doble clic porque el navegador necesita leer módulos y JSON mediante HTTP. La dirección anterior solo funciona en el ordenador que ejecuta el servidor.

La música empieza al pulsar **Empezar la aventura**. La melodía cambia al llegar a `n14`. El volumen físico, el modo silencio y las restricciones del navegador dependen del dispositivo. También puedes jugar sin audio. Usa **Tab**, **Intro** o **Espacio** para los botones. Para cerrar un error, arrástralo, pulsa **Desliza para quitar** o usa **Esc**.

## Añadir las fotos y cambiar el mensaje

1. Los originales se conservan en `assets/fotos/originales.zip`. El generador los lee directamente, sin descomprimirlos en disco. Puedes añadir fotos dentro del ZIP o directamente en [assets/fotos](assets/fotos/). Reserva `assets/fotos/optimizadas/` para las copias WebP del juego.
2. El cierre usa **`final.jpg`** del ZIP. Si quieres cambiarlo, coloca otra foto con ese nombre directamente en `assets/fotos/` y tendrá prioridad. Si la misma imagen ya estaba en el álbum, solo aparecerá al final. La última foto se mantiene dos segundos antes de que aparezca la dedicatoria y queda visible detrás del mensaje.
3. Usa Node.js 24 actualizado. Las dependencias ya están instaladas en este equipo. En otro ordenador, ejecuta una vez `npm ci --prefix scripts` desde la carpeta del proyecto. Ejecuta el generador solo en el equipo que contiene los originales.

   ```powershell
   node scripts/actualizar-fotos.mjs
   ```

   Si vas a añadir, renombrar o quitar varias fotos, usa `node scripts/actualizar-fotos.mjs --watch`. Mientras la terminal esté abierta, la lista se actualizará automáticamente. Pulsa **Ctrl+C** para terminar.
4. Recarga el juego. Si falta `final.jpg`, la dedicatoria aparece sobre la última foto disponible. Si no hay fotos, aparece sobre un fondo suave.

El script conserva los originales. Corrige la orientación de las copias, mantiene la proporción y limita el lado mayor a 1280 píxeles sin ampliar fotos pequeñas. Genera WebP de calidad 78 sin metadatos personales. Descarta archivos ilegibles, copias idénticas y fotos que producen el mismo WebP. Actualiza la lista `photos` de [data/fotos.json](data/fotos.json) y retira los derivados que ya no se usan. El archivo `final.webp` procede de `final.jpg`. Para personalizar la dedicatoria puedes cambiar `finalMessage` y `finalSubmessage` en el JSON.

### Ajustar y probar el montaje

Edita [data/fotos.json](data/fotos.json). `photos` define el orden de reproducción de arriba abajo. `highlights` contiene las rutas de las fotos que hacen una pausa. Copia las rutas desde `photos` para añadir o quitar pausas. El generador conserva el orden existente y añade las fotos nuevas antes del cierre.

Todos los tiempos están en milisegundos. Ajusta `burstMs` para cambiar la velocidad de la ráfaga y `burstFadeMs` para su fundido. `highlightHoldMs` controla cuánto dura cada pausa. `lastPhotoHoldMs` y `messageFadeMs` controlan el cierre. Con movimiento reducido, `reducedFrameMs` fija el intervalo mínimo y las fotos cambian sin zoom ni fundido.

Con el servidor local abierto, visita [la vista previa del montaje](http://127.0.0.1:8000/?vista=final) y pulsa **Probar el montaje**. El botón inicia la música del desenlace y abre el regalo. Recarga tras editar el JSON. El atajo está disponible en la dirección local del ordenador.

### Probar una grabación autorizada

La versión de *Sing 2* de «I Still Haven’t Found What I’m Looking For» es la de Scarlett Johansson y Bono. Para incorporarla a la web, pide autorización para sincronizar la composición y para usar esa grabación concreta. Si se trata del audio exacto de la escena, identifica ese fragmento en la solicitud. [Banda sonora oficial](https://www.republicrecords.com/collections/soundtracks/products/various-artists-sing-2-original-motion-picture-soundtrack-2lp) · [Licencias de grabaciones de Universal Music](https://www.universalmusic.com/contact) · [Guía de licencias de composición](https://www.umusicpub.com/nashville/how-to-license-music)

La edición publicada usa el MP3 autorizado que indica `gameMusic.src` en `data/fotos.json`. La pista empieza con «Empezar la aventura» y continúa hasta la dedicatoria. Los MP3 nuevos en `assets/` y la carpeta `assets/audio/` se excluyen por defecto para las pruebas locales.

- `volume` controla el volumen general entre 0 y 1.
- `pauseBoost` suma volumen durante las pausas y el cierre.
- `transitionMs` controla la transición al entrar y salir de cada pausa.
- `loopFadeMs` controla el fundido de salida y entrada al repetir la pista.

La [vista previa en Wi-Fi](http://192.168.1.131:8001/VS8wP6-tL0v_/) abre el montaje. Añade `?vista=juego` para probar desde la bienvenida. Reinicia el servidor de la vista previa tras cambiar el archivo o la configuración.

## Publicación opcional en GitHub Pages

**Privacidad.** Cualquier persona que tenga acceso a una web o repositorio públicos podrá ver o descargar las fotos, el guion y las respuestas. Un enlace poco conocido tampoco protege el contenido. Revisa los archivos antes de subirlos. Excluye el chat original, las fotos usadas solo como referencia y cualquier archivo personal que no quieras compartir.

1. Genera las copias localmente. Para el álbum, incluye **solo `assets/fotos/optimizadas/*.webp` y `data/fotos.json`**. El archivo `.gitignore` excluye `originales.zip` y los JPEG nuevos. Si subes archivos manualmente, mantenlos en tu ordenador. Las copias WebP también son fotos privadas. GitHub Pages sirve el resultado estático sin instalar Sharp ni ejecutar el generador.
   Si preparas una carpeta separada, copia también `.nojekyll`, `index.html`, `styles.css`, `app.js`, `game.js`, `audio.js`, `scenes.js`, `dialog.js` y `montage.js`. Conserva `data/`, `fonts/` con sus licencias y las carpetas de escenas, portadas y sprites de `assets/`. Puedes dejar en tu ordenador `referencias/`, `scripts/`, `tests/` y los documentos del kit.
2. Crea tu repositorio en GitHub y sube el contenido de esa carpeta a la raíz de la rama `main`. Comprueba que `index.html` queda en la raíz.
3. En **Settings → Pages**, elige **Deploy from a branch**, selecciona **main** y **/(root)** y guarda los cambios.
4. Cuando GitHub termine, abre la URL indicada en Pages en el teléfono, en vertical. Comprueba el sonido y el encuadre de la última foto antes de compartir el enlace.

Consulta la [guía de GitHub Pages sobre la rama de publicación y la visibilidad del sitio](https://docs.github.com/es/pages/getting-started-with-github-pages/configuring-a-publishing-source-for-your-github-pages-site). El proyecto no publica nada automáticamente.

## Qué contiene el juego

- [data/game-content.json](data/game-content.json) conserva el guion de 37 pasos. [game.js](game.js) controla el progreso y las reglas. [app.js](app.js) dirige los cambios de pantalla.
- [data/asset-manifest.json](data/asset-manifest.json) define los fondos y los cinco ciclos de fotogramas. [scenes.js](scenes.js) y [styles.css](styles.css) se encargan del encuadre y los efectos. Para sustituir un ciclo, actualiza sus rutas y los tiempos correspondientes en el manifiesto.
- Las tres portadas incluyen a la pareja en la propia ilustración. Solo se animan los efectos ambientales. Para añadir movimiento de personajes harían falta fondos sin figuras y secuencias transparentes de esas poses. El punto de integración es `scene()` en [scenes.js](scenes.js).
- [audio.js](audio.js) sintetiza las melodías y efectos originales. [dialog.js](dialog.js) gestiona los avisos y [montage.js](montage.js) el álbum y la dedicatoria.
- Las fuentes de las maquetas están incluidas localmente con licencia SIL OFL 1.1. Consulta [Pixelify Sans](fonts/pixelifysans/OFL.txt) y [Nunito](fonts/nunito/OFL.txt). Los originales proceden de Google Fonts para [Pixelify Sans](https://github.com/google/fonts/tree/main/ofl/pixelifysans) y [Nunito](https://github.com/google/fonts/tree/main/ofl/nunito).

## Repetir las pruebas

Desde la carpeta del proyecto, con Node.js 24 y las dependencias de `scripts/` instaladas, ejecuta las pruebas de guion, recursos y reglas.

```powershell
node --test tests/game.test.mjs
```

Para el recorrido automático se necesitan Chrome, Python 3 y el paquete de Python Playwright. Si te falta el paquete, puedes instalarlo con `python -m pip install playwright`. El juego funciona sin estas herramientas.

```powershell
python tests/browser.py
```

La prueba levanta un servidor temporal en el propio ordenador y abre el juego bajo `/navidad/`. Recorre los cuatro tamaños, simula tacto, ratón y teclado, comprueba los avisos y el progreso, y prueba el montaje con cero, una, tres y cinco imágenes de color en memoria. Verifica el orden estable sin duplicados, la posición de `final.webp` y la pausa del cierre. No utiliza las fotos personales ni escribe en `assets/`. Para guardar capturas opcionales define la variable de entorno `CAPTURAS` con una carpeta local antes de ejecutar la prueba.

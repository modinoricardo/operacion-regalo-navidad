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

1. Guarda copias de las fotos reales elegidas en [assets/fotos](assets/fotos/). Usa JPG, PNG o WebP. Es preferible que sean verticales, con las caras cerca del centro. Se ajustan a la pantalla sin deformarse y pueden recortarse por los bordes.
2. En [data/fotos.json](data/fotos.json), sustituye únicamente la lista vacía `[]` del campo `photos` por una lista como esta, con los nombres exactos y respetando las mayúsculas.

   ```json
   [
     "assets/fotos/01.jpg",
     "assets/fotos/03.webp",
     "assets/fotos/02.jpg"
   ]
   ```

3. El orden de la lista decide el orden de aparición. La última foto se mantiene dos segundos antes de que aparezca la dedicatoria y queda visible detrás del mensaje. Si dejas `[]`, aparece la dedicatoria sobre un fondo suave.
4. En el mismo archivo cambia `finalMessage` y `finalSubmessage` para personalizar las dos frases. Guarda el JSON en UTF-8 y recarga el juego.

Los tiempos se expresan en milisegundos. `frameDurationMs` controla el paso entre fotos, `transitionMs` el fundido, `lastPhotoHoldMs` la pausa final y `messageFadeMs` la aparición del mensaje. Con movimiento reducido se ralentiza el montaje. Si una foto falla, se omite. Conviene reducir el tamaño de las copias antes de añadirlas porque el teléfono las precarga al llegar al regalo.

## Publicación opcional en GitHub Pages

**Privacidad.** Cualquier persona que tenga acceso a una web o repositorio públicos podrá ver o descargar las fotos, el guion y las respuestas. Un enlace poco conocido tampoco protege el contenido. Revisa los archivos antes de subirlos. Excluye el chat original, las fotos usadas solo como referencia y cualquier archivo personal que no quieras compartir.

1. Prepara una carpeta de publicación separada. Copia `index.html`, `styles.css`, `app.js`, `game.js`, `audio.js`, `scenes.js`, `dialog.js` y `montage.js`. Conserva las carpetas `data/`, `fonts/` con sus licencias y `assets/` con los fondos, portadas, sprites y **solo las fotos que hayas elegido**. Puedes dejar en tu ordenador `referencias/`, `tests/` y los documentos del kit.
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

Desde la carpeta del proyecto, con Node.js 24, ejecuta las pruebas de guion, recursos y reglas.

```powershell
node --test tests/game.test.mjs
```

Para el recorrido automático se necesitan Chrome, Python 3 y el paquete de Python Playwright. Si te falta el paquete, puedes instalarlo con `python -m pip install playwright`. El juego funciona sin estas herramientas.

```powershell
python tests/browser.py
```

La prueba levanta un servidor temporal en el propio ordenador y abre el juego bajo `/navidad/`. Recorre los cuatro tamaños, simula tacto, ratón y teclado, comprueba los avisos y el progreso, y prueba el montaje con cero, una y tres imágenes de color en memoria. No utiliza las fotos personales ni escribe en `assets/`. Para guardar capturas opcionales define la variable de entorno `CAPTURAS` con una carpeta local antes de ejecutar la prueba.

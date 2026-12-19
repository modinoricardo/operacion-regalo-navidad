# Operación: Regalo de Navidad — Kit para desarrollar

Este paquete reúne el guion definitivo, los recursos gráficos, las animaciones y las maquetas aprobadas. Es un **kit de diseño y desarrollo**, no la versión final publicada del juego.

## Cómo utilizarlo

1. Descomprime el ZIP en una carpeta nueva de tu ordenador, preferiblemente donde guardas tus proyectos de Visual Studio/VS Code.
2. Abre esa carpeta en el editor. Abre `PROMPT-CODEX-CLAUDE.md`, copia todo el texto y pásaselo a Codex o Claude Code **con acceso a esa carpeta**. Pídele que implemente y pruebe el juego siguiendo exactamente el guion y los recursos incluidos.
3. El agente debe conservar las carpetas `data`, `assets` y `referencias` y crear el `index.html`, CSS y JavaScript finales. No hace falta copiar manualmente las 13 preguntas desde el chat.
4. Prueba el juego en local mediante un servidor web. No abras el HTML de producción directamente con `file://` si utiliza `fetch` para cargar los JSON. El agente deberá documentar cómo iniciarlo desde tu editor.
5. Cuando esté terminado y probado, crea/usa tu repositorio de GitHub y configura GitHub Pages para que sirva el proyecto estático. El agente te proporcionará el README con el procedimiento y podrás compartir la URL con Staicy. No hay publicación automática incluida en este paquete.

## Qué hay dentro

- `PROMPT-CODEX-CLAUDE.md`: especificación completa para el agente de código.
- `data/game-content.json`: 37 pasos del juego en orden, incluyendo 13 preguntas, 3 portadas y 16 pantallas narrativas. La petición de noviazgo es la última pregunta. Incluye las cuatro correcciones definitivas: restaurante, A2, comida favorita y texto «no muy natural», además de la pregunta del color y el resto de guion.
- `data/asset-manifest.json`: inventario y reglas para cada fondo, portada y ciclo de sprites.
- `data/fotos.json`: configuración del montaje final. Está vacía de fotografías de forma intencionada.
- `assets/portadas/`: las tres ilustraciones verticales aprobadas.
- `assets/escenas/`: fondos pixelados sin personajes, diferenciados por pregunta y momentos clave, elegidos para no mostrar literalmente las respuestas.
- `assets/sprites/`: secuencias transparentes de los personajes, listas para reproducir fotograma a fotograma.
- `referencias/`: maquetas locales del diseño, las portadas y la prueba de movimiento. La maqueta de preguntas tiene preguntas de prueba y personajes provisionales; el juego final debe usar los datos y los recursos definitivos, no las respuestas de ejemplo.

Puedes abrir `referencias/visor-escenas.html` directamente en tu navegador para recorrer los fondos de preguntas y ver los cinco ciclos de movimiento combinados con ellos.

## Añadir vuestras fotos reales

Dentro de `assets/fotos`, guarda las fotografías que quieras mostrar. Nómbralas, por ejemplo, `01.jpg`, `02.jpg`, `03.jpg`. Edita `data/fotos.json`, en la propiedad `photos`, así:

```json
{
  "photos": ["assets/fotos/01.jpg", "assets/fotos/02.jpg", "assets/fotos/03.jpg"],
  "frameDurationMs": 450,
  "transitionMs": 220,
  "lastPhotoHoldMs": 2000,
  "messageFadeMs": 900,
  "finalMessage": "Mi regalo favorito eres tú.",
  "finalSubmessage": "Feliz Navidad, boba. Te quiero. ♥"
}
```

La última ruta será la fotografía que permanezca fija con el mensaje. Se pueden usar JPG, PNG o WebP. Escoge tus fotos de galería, no ilustraciones generadas.

**Privacidad:** no se incluye la conversación de WhatsApp ni las fotos de referencia en el kit. Antes de publicar fotos reales en una web o repo público, ten en cuenta que otras personas que conozcan las rutas o tengan el enlace podrán verlas y descargarlas. No incluyas material que no quieras hacer público.

## Límites de esta entrega

El recorrido y el contenido están definidos y las maquetas se han comprobado a nivel de lógica en el chat, pero la aplicación final aún se tiene que implementar y probar en el móvil. Las portadas contienen los personajes ilustrados dentro de la imagen; sus animaciones de personaje específicas quedan pendientes. Las nuevas escenas usan fondos y ciclos de sprites reutilizables para que se puedan animar sin deformar la ilustración. Las escenas son recreaciones imaginadas en estética pixel art, no reproducciones exactas de los lugares reales. El sonido debe iniciar con un toque real; los ajustes de silencio y volumen del teléfono no se pueden anular. El montaje final espera tus fotos.

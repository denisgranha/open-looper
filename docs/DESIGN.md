# Diseño

## Decisiones

| Tema | Decisión |
|---|---|
| Motor | **Opción A**: orquestar clips de la vista Session vía Live API. Sin motor de audio propio por ahora. |
| Arquitectura | Un device **maestro** (reloj y plan) y un device **ligero por pista** (ajustes, botones, display). Se comunican con `send`/`receive` globales (`ol_to_master`, `ol_to_tracks`). |
| Lógica | Toda la lógica de tiempos y estados vive en `src/ol_core.js`, en JS puro, sin dependencias de Max. Así se testea con Node y se puede portar a JUCE/RNBO. |
| Patches | Se generan desde `tools/build-patches.js`; los `.maxpat` no se editan a mano. |
| Cuantización | La de Live (*Global Quantization*). El maestro envía cada lanzamiento dentro de la ventana de cuantización previa al compás objetivo, y Live lo cuantiza. |
| Latencia / monitorización | Las gestiona Live. |
| Persistencia | Los clips quedan en el set de Live. Cada toma va a un clip slot vacío nuevo (si no hay, se crea una escena), así que regrabar no destruye nada. |
| Reproducción | Configurable por pista: `loop` (por defecto), `bars` (suena N compases y para) o `untilBar` (para al empezar el compás X). |
| Control | Botones globales (PLAY ALL, STOP ALL) más REC y PLAY/STOP por pista. El icono se dibuja con `panel` (círculo, triángulo, cuadrado) del mismo tamaño, y encima va un `live.text` totalmente transparente en modo botón que recibe los clics. Los scripts pintan el icono (`ButtonIcons` en `ol_core.js`, con `bgfillcolor`): se aclara 150 ms en cada pulsación (también por MIDI) y parpadea a tempo (primera mitad de cada beat del plan) mientras su comando espera la cuantización de lanzamiento; un `[route bang]` + `[sel 0]` descarta la suelta para que cada pulsación mande un solo comando. Todos son parámetros mapeables con MIDI Map. El mute es el de la pista de Live. |
| Vista general | El propio device maestro muestra una tabla de solo lectura (comentarios con `varname`, que el script reescribe con `set`): una fila por pista con su estado y sus ajustes, hasta 9 pistas por la altura fija de un device. Solo se reescriben las celdas que cambian. |

## Cómo funciona el reloj

`[metro 20]` → `tick` → el maestro lee `current_song_time` y llama a
`looper.tick(now)`, que devuelve acciones (`record`, `recordEnd`, `stop`,
`play`, `closeRecord`) que el adaptador ejecuta en Live.

Las llamadas a la Live API se hacen desde `tick` y no desde observers, porque
Live no permite cambios disparados desde una notificación.

Cada vez que arranca el transporte empieza una pasada nueva del plan
(`looper.start`): el compás 1 del plan es la línea de compás donde arrancó, y
las pistas "At bar" cuentan desde ahí.

Si el transporte se mueve mientras suena (un salto atrás o adelante), todo lo
pendiente se desplaza con él, porque los clips de Session siguen sonando. Para
distinguir un salto de un parón del ordenador, el maestro pasa a `tick` cuántos
beats deberían haber pasado según el reloj y el tempo.

Como Live puede lanzar en un límite distinto al previsto (por ejemplo, si se
pulsa justo en el borde del compás), el maestro detecta cuándo el slot pasa a
tener clip y llama a `confirmRecordStart`, que desplaza el resto del calendario
de esa pista.

## Limitaciones conocidas

- **Take lanes**: son una función de la vista Arrangement y no se pueden
  alimentar desde la grabación en Session. El equivalente no destructivo aquí
  es "una toma por clip slot". Si se activa la grabación de arrangement de Live
  mientras se toca, la actuación queda impresa en el arrangement.
- **Overdub de audio**: Live no hace overdub sobre clips de audio en Session.
  Las opciones estudiadas están en [TODO.md](../TODO.md).
- **Compás y tempo**: se asume un compás constante durante la canción. Los
  cambios de compás o de tempo a mitad de canción no se han probado.
- **Saltos de transporte**: tras un salto que no cae en una línea de compás,
  la rejilla de cuantización de Live cambia de fase; las grabaciones se
  corrigen solas (`confirmRecordStart`), pero las paradas programadas pueden
  caer en el compás siguiente.
- **Transporte parado**: REC, PLAY/STOP y PLAY ALL lanzan sus clips (y las
  pistas planificadas en el compás 1 su grabación), lo que arranca el
  transporte en la línea de compás actual; esa pasada del plan los toma como
  grabando o sonando desde su compás 1. Para que entren juntos, la
  cuantización de lanzamiento se pone en *None* mientras se disparan y se
  restaura justo después.
- **At bar empieza en el compás 2**: el lanzamiento tiene que llegar antes de
  la línea de compás, y el play de Live arranca justo en el compás 1, así que
  ningún lanzamiento llega a tiempo para él (`MIN_START_BAR`). Para grabar desde
  el compás 1 hay que arrancar con REC con el transporte parado.
- **Copiar al Arrangement**: el maestro apunta qué tomas sonaron en la pasada
  (`passLog`) y las coloca con `Track.duplicate_clip_to_arrangement`, una copia
  por vuelta del loop. La última vuelta, si es parcial, se recorta quitando el
  loop y moviendo el end marker.
- **Sin cuantización** (*None*): los lanzamientos programados se envían en el
  tick en que llega el compás (precisión de unos 20 ms).
- **Fades en bordes de loop**: por ahora dependen de la preferencia de Live
  *Create Fades on Clip Edges*.

## A verificar en la primera prueba en Live

- [ ] `require("ol_core")` funciona desde `[v8]` con `src/` en la ruta de búsqueda.
- [ ] `ClipSlot.fire(record_length)` con un solo argumento graba con duración
      fija. Hay reportes de que algunas versiones exigen también
      `launch_quantization`. Si falla, el cambio está en `execute()` de
      `src/ol_master.js`.
- [ ] Los botones disparan una sola vez por pulsación (también al
      mapearlos a una nota MIDI).
- [ ] `this.patcher.getnamed(...).getvalueof()` devuelve los valores guardados
      al cargar el set.

## Roadmap

El trabajo pendiente, las pruebas que faltan en Live y las opciones de overdub
están en [TODO.md](../TODO.md).

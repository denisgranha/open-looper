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
| Control | Botones globales (NEXT, STOP ALL, RESTART) más REC y PLAY/STOP por pista. Todos son parámetros mapeables con MIDI Map. El mute es el de la pista de Live. |

## Cómo funciona el reloj

`[metro 20]` → `tick` → el maestro lee `current_song_time` y llama a
`looper.tick(now)`, que devuelve acciones (`record`, `recordEnd`, `stop`,
`play`, `closeRecord`) que el adaptador ejecuta en Live.

Las llamadas a la Live API se hacen desde `tick` y no desde observers, porque
Live no permite cambios disparados desde una notificación.

Cada vez que arranca el transporte empieza una pasada nueva del plan
(`looper.start`): el compás 1 del plan es la línea de compás donde arrancó, y
las pistas "At bar" cuentan desde ahí. RESTART hace lo mismo a mitad de
canción, empezando en el siguiente compás.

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
  Ver el roadmap.
- **Compás y tempo**: se asume un compás constante durante la canción. Los
  cambios de compás o de tempo a mitad de canción no se han probado.
- **Saltos de transporte**: tras un salto que no cae en una línea de compás,
  la rejilla de cuantización de Live cambia de fase; las grabaciones se
  corrigen solas (`confirmRecordStart`), pero las paradas programadas pueden
  caer en el compás siguiente.
- **Transporte parado**: REC y NEXT se ignoran. PLAY/STOP y PLAY ALL lanzan
  el último clip, lo que arranca el transporte; esa pasada del plan lo toma
  como sonando desde su compás 1.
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
- [ ] Los `live.button` disparan una sola vez por pulsación (también al
      mapearlos a una nota MIDI).
- [ ] `this.patcher.getnamed(...).getvalueof()` devuelve los valores guardados
      al cargar el set.

## Roadmap

1. **Validar el MVP en Live** (lista anterior) y ajustar lo que haga falta.
2. **UI completa** en el device maestro: vista de todas las pistas, cuenta
   atrás de compases y estado del plan.
3. **Count-in / metrónomo** antes del primer loop.
4. **Overdub MIDI no destructivo**: duplicar el clip a un slot nuevo
   (`ClipSlot.duplicate_clip_to`) y hacer overdub sobre la copia.
5. **Overdub de audio con umbral**: grabar cada capa en una pista "capa"
   auxiliar del mismo grupo. El device de pista mide el nivel durante la
   grabación y descarta la capa si no supera el umbral (por defecto -40 dB).
6. **Varios loops por pista** (por ejemplo, una parte A y una parte B).
7. **Micro-fades configurables** en el device de pista.
8. **Portabilidad**: reutilizar `ol_core.js` como especificación (y sus tests
   como casos de prueba) para un motor propio en JUCE o RNBO.

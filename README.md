# Open Looper

Looper de audio y MIDI para Ableton Live (Max for Live) pensado para construir
canciones por capas en directo: guitarra, teclado, bajo, voz… cada una se graba
en su pista, en el compás que toca, y se repite.

En esta versión el looper **no graba audio por sí mismo**: orquesta la vista
Session de Live (arma la pista, lanza la grabación en un clip slot vacío con
duración fija, para, relanza y mutea). Así Live se encarga de la latencia, la
monitorización, el warp y el guardado, y cada toma queda como un clip normal.

## Requisitos

- Ableton Live 12 Suite (o Standard + Max for Live), con Max 9 (objeto `v8`).
- Node.js ≥ 20, solo para tests y para regenerar los patches.

## Estructura

```
src/ol_core.js        Lógica pura: tiempos, cuantización y máquina de estados (testeada con Node)
src/ol_master.js      [v8] del device maestro: reloj, plan y llamadas a la Live API
src/ol_track.js       [v8] del device de pista: ajustes, botones y display
tools/build-patches.js  Genera devices/*.maxpat (no editar los .maxpat a mano)
devices/              Patches generados
test/                 Tests (npm test)
docs/DESIGN.md        Decisiones de diseño, limitaciones y roadmap
```

## Montar los devices en Live (primera vez)

1. En Max: *Options → File Preferences* y añade la carpeta `src/` de este repo
   a la ruta de búsqueda, para que los `[v8]` encuentren los scripts.
2. En Live, arrastra un **Max Audio Effect** a la pista **Master** y pulsa el
   botón de editar.
3. En el editor del device vacío, borra su contenido por defecto (⌘A y
   suprimir; el patch generado ya trae su propio `plugin~`/`plugout~`).
4. Desde ese mismo editor, abre `devices/OpenLooperMaster.maxpat`
   (*File → Open*): se abre en una ventana aparte. Ahí selecciona todo (⌘A),
   copia, vuelve a la ventana del device y pega.
5. Pegar no copia las opciones del patch: haz clic derecho en una zona vacía
   del lienzo → *Patcher Inspector* y marca **Open in Presentation**, para que
   Live muestre la UI en lugar del patch (⌘⌥E alterna entre ambas vistas).
6. Guarda el device (⌘S) y, cuando te pida ubicación, elige la carpeta
   `devices/` del repo con el nombre `OpenLooperMaster.amxd`. Es un archivo
   **nuevo** junto al `.maxpat`, que no se modifica: el `.maxpat` es la fuente
   generada por `npm run build:patches` y el `.amxd` es lo que carga Live.
7. Repite los pasos 2–6 con `devices/OpenLooperTrack.maxpat` →
   `devices/OpenLooperTrack.amxd`. El device de pista también es un
   *Max Audio Effect*: funciona tanto en pistas de audio como en pistas MIDI
   (colócalo después del instrumento).

Si más adelante cambia un `.maxpat`, repite el copiar/pegar sobre el `.amxd`
existente y guarda encima. Los cambios solo en `src/*.js` no requieren nada:
los `[v8]` recargan los scripts automáticamente.

## Uso

1. Pon **un** Open Looper Master en la pista Master.
2. Pon un Open Looper Track en cada pista que quieras loopear y configúrala:
   - **Start**: `Manual` (se lanza con NEXT o con su botón REC) o `At bar`
     (se lanza sola en el compás indicado en **Bar**, contado desde que le
     das a play: el compás 1 es donde arranca el transporte).
   - **Order**: posición en la cola de NEXT para las pistas manuales.
   - **Length**: duración del loop en compases.
   - **Playback**: `Loop` (hasta que lo pares), `Times` (N repeticiones tras
     grabar) o `Until bar` (para al empezar ese compás).
3. Configura la entrada y la monitorización de cada pista como siempre en Live.
4. Dale a play. Cada play es una pasada nueva del plan: las pistas vuelven a
   grabar en clip slots nuevos, sin borrar las tomas anteriores. Los disparos
   se cuantizan con el **Global Quantization** de Live: pulsa antes del compás,
   igual que al lanzar un clip.

Todos los botones y ajustes son parámetros de Live: mapéalos a tu controlador
con el *MIDI Map Mode* (⌘M / Ctrl+M).

| Botón | Qué hace |
|---|---|
| NEXT (master) | Graba la siguiente pista manual vacía según su *Order* |
| STOP ALL (master) | Para todas las pistas en el siguiente límite de cuantización |
| RESTART (master) | Para lo que suena y empieza el plan de nuevo en el siguiente compás; los clips grabados se conservan |
| REC (pista) | Graba una toma nueva (en un clip slot nuevo, no destructivo) |
| PLAY/STOP (pista) | Graba si está vacía, para si suena, relanza la última toma si está parada |
| MUTE (pista) | Mutea o desmutea, cuantizado (configurable en el master) |

## Desarrollo

```sh
npm test               # tests del núcleo y validación de los patches
npm run build:patches  # regenera devices/*.maxpat tras tocar tools/build-patches.js
```

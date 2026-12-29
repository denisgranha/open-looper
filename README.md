# Open Looper

An audio and MIDI looper for Ableton Live (Max for Live), built for layering
songs live: guitar, keys, bass, voice… each part is recorded on its own track,
in the bar where it comes in, and loops from there.

In this version the looper **does not record audio itself**: it drives Live's
Session view (arms the track, launches recording into an empty clip slot with a
fixed length, stops and relaunches). Live takes care of latency,
monitoring, warping and saving, and every take ends up as a normal clip.

## Video tutorial

[![Open Looper tutorial on YouTube](https://img.youtube.com/vi/jb6NPHGmqGo/maxresdefault.jpg)](https://youtu.be/jb6NPHGmqGo)

[Watch the tutorial on YouTube](https://youtu.be/jb6NPHGmqGo): installation,
manual and automatic recording, playback modes and a live performance with it
(subtitles in English and Spanish).

## Requirements

- Ableton Live 12 Suite (or Standard with Max for Live), with Max 9 (the `v8`
  object).

## Install

1. Download `OpenLooper.zip` from the
   [latest release](https://github.com/denisgranha/open-looper/releases/latest)
   and unzip it.
2. Drag **OpenLooperMaster.amxd** onto Live's **Master** track.
3. Drag **OpenLooperTrack.amxd** onto every track you want to loop. It works on
   audio and MIDI tracks alike (on a MIDI track, after the instrument).

Each device is a single file: its scripts are embedded, nothing else to install.

## Usage

1. Put **one** Open Looper Master on the Master track.
2. Put an Open Looper Track on each track you want to loop.
3. Set up each track's input and monitoring as usual in Live, and press play.

Launches follow Live's **Global Quantization** (1 bar by default): press
before the bar, as when launching a clip.

### Free recording (default)

With **Rec until REC again** on, a track records like a classic looper:

- **REC** starts recording on the next bar.
- **REC** again closes the loop on the next bar, and it starts playing.
- **PLAY/STOP** while recording keeps what was recorded and stops instead.
  Pressed again, it plays the take.

### Planned recording

Turn **Rec until REC again** off to record a fixed number of bars, as part of
a plan for the song:

- **Start**: `Manual` (launched with the track's REC) or `At bar` (launches
  itself at the bar set in **Bar**, counted from when you press play: bar 1 is
  where the transport starts). The earliest is bar 2: Live needs a launch
  before the bar line it lands on, and its play button starts the transport
  right on bar 1, so nothing can be launched for bar 1 in time. To record from
  bar 1, press the track's REC with the transport stopped: it starts the
  transport and the recording together.
- **Length**: loop length in bars. REC while recording ends the take earlier.

Every play is a new pass of the plan: tracks record into new clip slots,
without erasing previous takes. A track already playing a clip when its bar
comes (one you launched in Session view, for example) does not record in that
pass.

### Playback (both modes)

**Loop** (until you stop it), **Bars** (plays that many bars, counted from
when the loop starts playing) or **Until bar** (stops when that bar of the
plan starts).

The playback settings are fixed when a loop starts playing: while it plays, the
device shows them as text instead of controls ("8 bars", "Until bar 17").

The device only shows the settings that apply: Start, Bar and Length in planned
recording (Bar with Start *At bar*), Bars or Until bar with that playback mode.

### Back to Arrangement

Pressing Live's *Back to Arrangement* button hands the tracks back to the
Arrangement: tracks set to start *At bar* switch to *Manual*, so the looper does
not record over it until you set them back.

### Copy takes to the Arrangement

**Copy takes** (master) copies what sounded in the current or last pass of the
plan to the Arrangement: every take on its track, at the bar it started,
repeated as many times as it looped until it stopped (a take still looping
when the transport stopped ends there). Whatever the Arrangement had in those
places is replaced. Takes deleted from Session view are skipped.

### Track overview

The master device lists every looped track, in Live's track order: its state
(as on the track device) and its recording and playback settings. It shows up
to 9 tracks; with more, the last row says how many are not shown. It is read
only for now; settings are changed on each track device.

### Buttons

Every button and setting is a Live parameter: map them to your controller with
*MIDI Map Mode* (⌘M / Ctrl+M).

| Button | What it does |
|---|---|
| ▶ PLAY ALL (master) | Plays every silent track: its latest take, or the last clip it has in Live. With the transport stopped, it starts it and every clip together |
| ■ STOP ALL (master) | Stops every track at the next quantization boundary |
| ● REC (track) | Records a new take into a new clip slot; while recording, closes the loop. With the transport stopped, it starts the transport and the recording together, on the current bar line |
| PLAY/STOP (track; shows ■ while pressing it would stop or a stop waits, ▶ otherwise) | Stops if recording or playing; otherwise plays the latest take, or the last clip the track has in Live if it was deleted. Never records. With the transport stopped, it launches the clip, which starts the transport (and Until bar counts from there) |

A button's icon lights up when pressed, and blinks in time with the beat while
its command waits for the launch quantization: REC until the recording starts
(or, closing a free take, until the loop starts), PLAY/STOP until the track
starts or stops, PLAY ALL / STOP ALL while some track waits to start / stop.

Being mappable, the buttons and settings are also automatable: with Live's
*Automation Arm* on, a change made while a track records ends up in the take as
clip automation. The looper ignores button presses that come from clip
automation and removes its own envelopes from every take (other devices' are
kept), so a loop never presses a button or changes a setting on its own.

### Going back to an earlier take

Launch any clip of the track from Live's Session view: the looper follows it.
It becomes the track's take (PLAY/STOP relaunches it), the playback policy
applies from its launch, and stopping it in Live stops the track.

Every command and every action the looper sends to Live is written to the Max
Console (*Open Looper: …*), which helps to tell what happened when something
looks wrong.

## Development

Requires Node.js ≥ 20.

```
src/ol_core.js          Pure logic: timing, quantization and state machine (tested with Node)
src/ol_master.js        [v8] script of the master device: clock, plan and Live API calls
src/ol_track.js         [v8] script of the track device: settings, buttons and display
tools/build-patches.js  Generates the patches: devices/*.maxpat for development, and the base of the .amxd
tools/build-amxd.js     Builds the distributable build/*.amxd from the patches and scripts
test/                   Tests (npm test)
docs/DESIGN.md          Design decisions and limitations (in Spanish)
TODO.md                 Pending work, tests still to run in Live, overdub options
```

```sh
npm test               # core, patch and .amxd tests
npm run build:patches  # generates the development patches in devices/ (not committed)
npm run build:amxd     # builds build/OpenLooperMaster.amxd and build/OpenLooperTrack.amxd
```

### Two kinds of devices

- **Released devices** (`npm run build:amxd`) embed their script in the
  patch, with `ol_core.js` inlined, so a user only needs the `.amxd` file.
- **Development patches** (`npm run build:patches`, into `devices/`, not
  committed) reference the scripts in `src/` by name. Add the repo's `src/`
  folder to Max's search path (*Options → File Preferences*) and open a patch
  in a Max Audio Effect: `[v8]` reloads a script as soon as you save it.

The `.amxd` container format is not documented by Ableton; `tools/build-amxd.js`
explains the layout it writes and where it comes from.

### Releasing

Bump `version` in `package.json` and push to `main`. Then run the *Release*
workflow from the Actions tab (or `gh workflow run release.yml`): it runs the
tests, builds both devices and publishes release `v<version>` with
`OpenLooper.zip` attached. It stops if that release already exists.

## License

Copyright (C) 2026 Denís Graña.

Open Looper is free software: you can redistribute it and/or modify it under
the terms of the GNU General Public License as published by the Free Software
Foundation, either version 3 of the License, or (at your option) any later
version. See [LICENSE](LICENSE).

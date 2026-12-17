# TODO

Pending work and open decisions. Design background lives in
[docs/DESIGN.md](docs/DESIGN.md).

## Before releasing v0.1.0

- [ ] Set `main` as the default branch and delete `claude/wonderful-shannon-wc6v31`.
- [ ] Choose a licence (MIT or GPL-3.0) and add `LICENSE`.
- [ ] Make the repository public.
- [ ] Run **Actions → Release** on `main` to publish `OpenLooper.zip`.
- [ ] Link the release from the Plugins section of denisgranha.com.

## Still to test in Live

- [ ] MIDI mapping of REC, PLAY/STOP and the master buttons: each press fires once.
- [ ] The master shows every track with its state and settings.
- [ ] The button icons (triangle, square, circle; PLAY/STOP switching between play and stop) render at the same size, pointing the right way; buttons respond to clicks; the icon flashes on every press and blinks in time while its command waits for the launch.
- [ ] Automation of track settings (Playback, Bars, Until bar…) is cleared from a take after recording.
- [ ] Launching or stopping a clip from the Session view is followed by the looper.
- [ ] Changing **Bar** while a planned track waits for its bar takes effect.
- [ ] Other time signatures (3/4, 6/8) and tempo changes.

## Master overview

The master shows a read-only table: one row per track with its state and
settings, up to 9 tracks. Possible next steps:

1. REC and PLAY/STOP per row.
2. Edit each track's settings from the master. Track devices stay the source
   of truth; the master sends changes to them.
3. A floating window with the same controls plus the tracks, for sets with
   more tracks than fit on the device.

Pressing the per-track buttons from the master instead of the track device
would also stop Live from recording them as automation into the takes: the
master sits on the Master track, which has no Session clips. MIDI mapping
would then go through per-track parameters on the master.

Open question for 3: whether Max windows remember their position when the set
is reopened. A first try with `jit.cellblock` in a `[pcontrol]` window opened
empty.

## Overdub

Paused. Options considered so far:

### MIDI

Feasible with Live's own Session Record overdub on the playing clip. For a
non-destructive version, duplicate the clip to a new slot first
(`ClipSlot.duplicate_clip_to`) and overdub the copy.

### Audio

Live cannot overdub audio clips in Session, and the API cannot mix audio into
a clip. A track also cannot play a clip and pass its input at the same time
(*Monitor In* silences clips; *Auto* hides the input while a clip plays), so
any option needs a second track for the input.

1. **Layer tracks playing in parallel.** Each overdub records into an
   auxiliary "layer" track below the original that plays alongside it.
   - Layers are created or removed by the looper when a per-track
     "Overdub layers" setting changes, while preparing the set, not mid-show
     (creating a track may cause an audio dropout).
   - The API cannot create group tracks, so layers stay as loose tracks unless
     grouped by hand.
   - The track device stores which tracks are its layers, so renaming them
     does not break anything.
   - Creating tracks goes into Live's undo history: Cmd+Z mid-show could
     remove a layer.
   - To decide: which button records a new take versus a new layer, and how to
     undo the last layer.
   - Unverified: copying the audio input routing via the API in Live 12.
2. **Aux input track, merged into a new clip** (preferred if feasible).
   - An auxiliary track captures the new input into a Max buffer; the main
     track's device captures what its take is playing.
   - At the end of the loop, sum both, write a WAV and create a new clip from
     it in the main track's next slot, launched on the same bar.
   - Keeps one clip per take on the main track, so going back to earlier
     takes from Session still works, and overdub on overdub is possible.
   - Unknowns: whether Live 12's API can create a Session audio clip from a
     file (without it this option is not possible), latency compensation and
     alignment, and where to store the WAVs inside the Live project.
   - First step: a proof of concept that captures one bar, writes a WAV and
     creates a clip from it.
3. **Group plus resampling track** (discarded). Route main and aux through a
   group, record the group's output on a third track and copy the clip back
   with `duplicate_clip_to`. Needs a group created by hand and three tracks
   per looped track.
4. **Ableton's Looper device as the audio engine** (discarded for now). Native
   overdub, but takes stop being Session clips, so going back to earlier
   takes from Session is lost.

An older idea worth keeping with option 1 or 2: discard a layer whose level
never passes a threshold (for example -40 dB), so silent passes add nothing.

## Later

- Count-in / metronome before the first loop.
- Several loops per track (for example a part A and a part B).
- Configurable micro-fades in the track device.
- Reuse `ol_core.js` and its tests as the spec for a JUCE or RNBO engine.

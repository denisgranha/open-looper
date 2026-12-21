"use strict";

/**
 * Open Looper core: timing math and the looper state machine.
 *
 * Pure JavaScript with no Max or Live dependencies, so it runs both inside
 * Max's [v8] object and under Node for unit tests. All times are expressed in
 * Live "beats" (quarter notes, Song.current_song_time). Bars are 1-based, as
 * shown in Live's UI.
 *
 * The looper never talks to Live directly: `tick(now)` returns a list of
 * actions that an adapter (ol_master.js) executes through the Live API.
 */

// ---------------------------------------------------------------------------
// Timing
// ---------------------------------------------------------------------------

/** Version and commit of this build, e.g. "0.1.0 (a1b2c3d)"; tools/build-amxd.js stamps it. */
const BUILD = "development";

const EPSILON = 1e-9;

/** Index = Live enum value of Song.clip_trigger_quantization. */
const QUANTIZATIONS = Object.freeze([
  { name: "None", bars: 0 },
  { name: "8 Bars", bars: 8 },
  { name: "4 Bars", bars: 4 },
  { name: "2 Bars", bars: 2 },
  { name: "1 Bar", bars: 1 },
  { name: "1/2", beats: 2 },
  { name: "1/2T", beats: 4 / 3 },
  { name: "1/4", beats: 1 },
  { name: "1/4T", beats: 2 / 3 },
  { name: "1/8", beats: 1 / 2 },
  { name: "1/8T", beats: 1 / 3 },
  { name: "1/16", beats: 1 / 4 },
  { name: "1/16T", beats: 1 / 6 },
  { name: "1/32", beats: 1 / 8 },
]);

function beatsPerBar(signature) {
  return (signature.numerator * 4) / signature.denominator;
}

/** Length in beats of a Live quantization enum value (0 means "None"). */
function quantizationBeats(quantizationIndex, signature) {
  const q = QUANTIZATIONS[quantizationIndex];
  if (!q) {
    throw new RangeError(`Unknown quantization index: ${quantizationIndex}`);
  }
  return q.bars !== undefined ? q.bars * beatsPerBar(signature) : q.beats;
}

function barToBeat(bar, signature) {
  return (bar - 1) * beatsPerBar(signature);
}

function beatToBar(beat, signature) {
  return Math.floor(beat / beatsPerBar(signature) + EPSILON) + 1;
}

/** First grid boundary strictly after `now`; mirrors Live's launch quantization. */
function nextBoundary(now, gridBeats) {
  if (gridBeats <= 0) return now;
  return (Math.floor(now / gridBeats + EPSILON) + 1) * gridBeats;
}

/** Grid boundary at or before `beat`. */
function floorToGrid(beat, gridBeats) {
  if (gridBeats <= 0) return beat;
  return Math.floor(beat / gridBeats + EPSILON) * gridBeats;
}

/** First grid boundary at or after `beat`. */
function ceilToGrid(beat, gridBeats) {
  if (gridBeats <= 0) return beat;
  return Math.ceil(beat / gridBeats - EPSILON) * gridBeats;
}

/** Grid boundary closest to `beat`. */
function roundToGrid(beat, gridBeats) {
  if (gridBeats <= 0) return beat;
  return Math.round(beat / gridBeats) * gridBeats;
}

// ---------------------------------------------------------------------------
// Track settings
// ---------------------------------------------------------------------------

/** Index = value of the device's "Rec until REC again" toggle (0 off, 1 on). */
const RECORD_MODES = Object.freeze(["planned", "free"]);
const START_MODES = Object.freeze(["manual", "bar"]);
const PLAYBACK_MODES = Object.freeze(["loop", "bars", "untilBar"]);

const DEFAULT_TRACK_SETTINGS = Object.freeze({
  name: "",
  /**
   * "free": REC starts recording and REC again closes the loop on the next
   * launch boundary. "planned": records `lengthBars`, launched by REC or at `startBar`.
   */
  recordMode: "free",
  /** "manual": launched by the track's REC button. "bar": launched automatically at `startBar`. */
  startMode: "manual",
  startBar: 1,
  lengthBars: 4,
  /** "loop": until stopped. "bars": plays `playbackBars` bars, then stops. "untilBar": stops at the start of `playbackUntilBar`. */
  playbackMode: "loop",
  playbackBars: 8,
  playbackUntilBar: 17,
});

/**
 * The track device's command buttons: varname -> Live parameter name. Being
 * MIDI-mappable they are also automatable, so Live may record presses into a
 * take as clip automation; the master clears those envelopes from every take.
 */
const TRACK_BUTTONS = Object.freeze({ rec: "Record", playstop: "Play Stop" });

/**
 * Settings that only matter in some modes, with the condition. The track device
 * shows each one (and its "<key>Label" comment) only while it applies.
 */
const CONDITIONAL_SETTINGS = Object.freeze({
  startMode: (s) => s.recordMode === "planned",
  startBar: (s) => s.recordMode === "planned" && s.startMode === "bar",
  lengthBars: (s) => s.recordMode === "planned",
  playbackBars: (s) => s.playbackMode === "bars",
  playbackUntilBar: (s) => s.playbackMode === "untilBar",
});

/** Whether `key` has any effect with these settings. */
function settingApplies(key, settings) {
  const condition = CONDITIONAL_SETTINGS[key];
  return condition ? condition(settings) : true;
}

function assertPositiveInteger(value, key, min) {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${key} must be an integer >= ${min}, got ${value}`);
  }
}

function normalizeTrackSettings(settings) {
  const merged = Object.assign({}, DEFAULT_TRACK_SETTINGS, settings);
  if (!RECORD_MODES.includes(merged.recordMode)) {
    throw new RangeError(`Unknown recordMode: ${merged.recordMode}`);
  }
  if (!START_MODES.includes(merged.startMode)) {
    throw new RangeError(`Unknown startMode: ${merged.startMode}`);
  }
  if (!PLAYBACK_MODES.includes(merged.playbackMode)) {
    throw new RangeError(`Unknown playbackMode: ${merged.playbackMode}`);
  }
  assertPositiveInteger(merged.startBar, "startBar", 1);
  assertPositiveInteger(merged.lengthBars, "lengthBars", 1);
  assertPositiveInteger(merged.playbackBars, "playbackBars", 1);
  assertPositiveInteger(merged.playbackUntilBar, "playbackUntilBar", 1);
  return Object.freeze(merged);
}

// ---------------------------------------------------------------------------
// Looper state machine
// ---------------------------------------------------------------------------

const TrackState = Object.freeze({
  EMPTY: "empty",
  RECORD_QUEUED: "recordQueued",
  RECORDING: "recording",
  PLAYING: "playing",
  STOP_QUEUED: "stopQueued",
  STOPPED: "stopped",
  PLAY_QUEUED: "playQueued",
});

/**
 * The playback policy is fixed when a take is queued to play or starts
 * playing, so the device locks these settings in those states.
 */
const PLAYBACK_SETTINGS = Object.freeze(["playbackMode", "playbackBars", "playbackUntilBar"]);
const PLAYBACK_LOCKED_STATES = Object.freeze([TrackState.PLAY_QUEUED, TrackState.PLAYING, TrackState.STOP_QUEUED]);

/** States in which PLAY/STOP stops the track (in the others it plays): its icon shows stop. */
const PLAY_STOP_STOPS_STATES = Object.freeze([TrackState.RECORD_QUEUED, TrackState.RECORDING, TrackState.PLAYING]);

const ActionType = Object.freeze({
  RECORD: "record",
  /** Ends a recording early: Live closes the clip on the launch boundary and plays it. */
  CLOSE_RECORD: "closeRecord",
  RECORD_END: "recordEnd",
  STOP: "stop",
  PLAY: "play",
});

/** How late (in beats) a scheduled launch may still fire when quantization is "None". */
const UNQUANTIZED_LATE_TOLERANCE = 0.5;

/** A plan started this close after a bar line starts on that bar instead of the next one. */
const START_TOLERANCE = 0.25;

/** Upper bound of the bars a plan start can be pushed by (see Looper.start). */
const MAX_LEAD_IN_BARS = 64;

/**
 * Song time moving this many beats away from where playback should be is a
 * relocation of the transport (a jump), not jitter.
 */
const RELOCATION_TOLERANCE = 1;

const DEFAULT_OPTIONS = Object.freeze({
  signature: { numerator: 4, denominator: 4 },
  /** Live enum value of Song.clip_trigger_quantization. */
  quantization: 4,
});

function isPlanned(track) {
  return track.settings.recordMode === "planned";
}

class Looper {
  constructor(options) {
    const merged = Object.assign({}, DEFAULT_OPTIONS, options);
    this.signature = Object.assign({}, merged.signature);
    this.quantization = merged.quantization;
    this.tracks = new Map();
    /** Song time of bar 1 of the plan: track start bars are relative to it. */
    this.origin = 0;
    /** Song time of the previous tick, to detect relocations. */
    this.lastNow = null;
    /** Actions produced by commands that must reach Live on the next tick. */
    this.immediateActions = [];
  }

  // -- Configuration --------------------------------------------------------

  setSignature(numerator, denominator) {
    this.signature = { numerator, denominator };
  }

  setQuantization(quantizationIndex) {
    quantizationBeats(quantizationIndex, this.signature); // validates
    this.quantization = quantizationIndex;
  }

  get gridBeats() {
    return quantizationBeats(this.quantization, this.signature);
  }

  upsertTrack(id, settings) {
    const existing = this.tracks.get(id);
    if (existing) {
      existing.settings = normalizeTrackSettings(Object.assign({}, existing.settings, settings));
      return;
    }
    this.tracks.set(id, {
      id,
      settings: normalizeTrackSettings(settings),
      state: TrackState.EMPTY,
      hasTake: false,
      take: null,
      /** Boundary where the last queued PLAY starts. */
      playStart: null,
      /** Take to fall back to if a queued recording is cancelled. */
      previousTake: null,
      events: [],
    });
  }

  removeTrack(id) {
    this.tracks.delete(id);
  }

  hasTrack(id) {
    return this.tracks.has(id);
  }

  // -- Commands -------------------------------------------------------------

  /**
   * REC: records a new take on the next boundary or, while recording, closes
   * the take there and plays it as a loop. Returns false if it does not apply.
   */
  record(id, now) {
    const track = this.requireTrack(id);
    if (this.isPending(track)) return false;
    if (track.state === TrackState.RECORDING) return this.closeRecording(track, now);
    this.scheduleRecord(track, nextBoundary(now, this.gridBeats));
    return true;
  }

  /** PLAY/STOP: stops a sounding track, plays a silent one. It never records. */
  playStop(id, now) {
    const track = this.requireTrack(id);
    return PLAY_STOP_STOPS_STATES.includes(track.state) ? this.stop(id, now) : this.play(id, now);
  }

  /**
   * Plays the track's take on the next boundary. A track that has no take in
   * this run (EMPTY) also gets a PLAY: the adapter fires the latest clip Live
   * still has, reports its length with setTakeLength, or cancels with
   * cancelPlay when there is none.
   */
  play(id, now) {
    const track = this.requireTrack(id);
    if (track.state !== TrackState.STOPPED && track.state !== TrackState.EMPTY) return false;
    this.schedulePlay(track, nextBoundary(now, this.gridBeats));
    return true;
  }

  /** PLAY ALL: plays every silent track. Returns the ids it applied to. */
  playAll(now) {
    return Array.from(this.tracks.keys()).filter((id) => this.play(id, now));
  }

  /** The adapter found the clip it plays: from then on it is the track's take (length for the display). */
  setTakeLength(id, lengthBeats) {
    const track = this.requireTrack(id);
    if (track.state !== TrackState.PLAY_QUEUED && track.state !== TrackState.PLAYING) return;
    track.take = { start: track.playStart, length: lengthBeats };
    track.hasTake = true;
  }

  /**
   * A clip of this track was launched in Live itself (Session view): from the
   * current launch boundary it is the track's take, under the playback policy.
   */
  followLaunch(id, now, lengthBeats) {
    const grid = this.gridBeats;
    const start = grid > 0 ? Math.floor((now + EPSILON) / grid) * grid : now;
    this.markPlaying(id, start, lengthBeats);
  }

  /** The track's clip was stopped in Live itself. */
  followStop(id) {
    const track = this.requireTrack(id);
    if (track.state !== TrackState.PLAYING) return;
    track.state = TrackState.STOPPED;
    track.events = [];
  }

  /**
   * A clip launched while the transport was stopped (which starts it) is
   * playing since `start`: the playback policy applies from there.
   */
  markPlaying(id, start, lengthBeats) {
    const track = this.requireTrack(id);
    track.state = TrackState.PLAYING;
    track.playStart = start;
    track.take = { start, length: lengthBeats };
    track.hasTake = true;
    track.previousTake = null;
    track.events = [];
    this.schedulePlaybackEnd(track, start);
  }

  /** The adapter had no clip to play: the queued play is dropped. */
  cancelPlay(id) {
    const track = this.requireTrack(id);
    if (track.state !== TrackState.PLAY_QUEUED) return;
    track.events = [];
    track.state = track.hasTake ? TrackState.STOPPED : TrackState.EMPTY;
  }

  stop(id, now) {
    const track = this.requireTrack(id);
    if (track.state === TrackState.RECORD_QUEUED) {
      // Cancels the triggered recording in Live; nothing was captured yet.
      track.events = [];
      track.take = track.previousTake;
      track.previousTake = null;
      track.state = track.hasTake ? TrackState.STOPPED : TrackState.EMPTY;
      this.immediateActions.push({ type: ActionType.STOP, trackId: id });
      return true;
    }
    if (track.state !== TrackState.RECORDING && track.state !== TrackState.PLAYING) return false;
    const at = nextBoundary(now, this.gridBeats);
    if (track.state === TrackState.RECORDING && track.take.length === null) {
      // A free recording stopped before being closed keeps what was recorded until `at`.
      track.take.length = at - track.take.start;
      track.events.push({ kind: "recordEnd", at });
    }
    this.scheduleStop(track, at);
    return true;
  }

  stopAll(now) {
    let stopped = 0;
    for (const id of this.tracks.keys()) {
      if (this.stop(id, now)) stopped++;
    }
    return stopped;
  }

  /**
   * Starts the plan again with bar 1 on the bar line at (or just before) `now`,
   * or on the next one. Clips already recorded stay in Live.
   *
   * A recording planned at a bar whose launch window has already passed (e.g.
   * bar 1 when play is pressed on a bar line: Live needs the launch before the
   * boundary) would be skipped, so bar 1 moves to the next bar line until every
   * planned start can still be launched: the first bar works as a lead-in.
   *
   * `startedByLooper`: the looper launched clips that started the transport at
   * `now`, so bar 1 is the bar line at `now` and nothing is pushed.
   */
  start(now, startedByLooper = false) {
    this.reset();
    const bar = beatsPerBar(this.signature);
    this.lastNow = now;
    if (startedByLooper) {
      this.origin = Math.max(0, floorToGrid(now + START_TOLERANCE, bar));
      return;
    }
    this.origin = Math.max(0, ceilToGrid(now - START_TOLERANCE, bar));
    for (let i = 0; i < MAX_LEAD_IN_BARS && this.missesPlannedStart(now); i++) this.origin += bar;
  }

  /** Whether some planned start of this run can no longer be launched in time at `now`. */
  missesPlannedStart(now) {
    const lead = this.launchLead();
    if (lead <= 0) return false;
    for (const track of this.tracks.values()) {
      if (!isPlanned(track) || track.settings.startMode !== "bar") continue;
      const start = ceilToGrid(this.planBarToBeat(track.settings.startBar), this.gridBeats);
      // Its launch window (the `lead` beats before `start`) closes at `start`.
      if (start <= now + EPSILON) return true;
    }
    return false;
  }

  /** Tracks whose recording starts at bar 1 of the plan (planned at bar 1). */
  firstBarRecordings() {
    return Array.from(this.tracks.values())
      .filter((track) => isPlanned(track) && track.settings.startMode === "bar" && track.settings.startBar === 1)
      .map((track) => track.id);
  }

  /** Length in beats of the track's planned recording, or null for a free one. */
  recordLength(id) {
    const track = this.requireTrack(id);
    return isPlanned(track) ? track.settings.lengthBars * beatsPerBar(this.signature) : null;
  }

  /**
   * A recording launched while the transport was stopped (which starts it) is
   * running since `start`. It ends after its planned length or, if free, on REC.
   */
  markRecording(id, start) {
    const track = this.requireTrack(id);
    const length = this.recordLength(id);
    track.state = TrackState.RECORDING;
    track.previousTake = track.hasTake ? track.take : null;
    track.take = { start, length };
    track.events = length === null ? [] : [{ kind: "recordEnd", at: start + length }];
  }

  /** Song time of the start of a plan bar. */
  planBarToBeat(bar) {
    return this.origin + barToBeat(bar, this.signature);
  }

  /** Forgets every take so the plan can run again. Clips already recorded stay in Live. */
  reset() {
    for (const track of this.tracks.values()) {
      track.state = TrackState.EMPTY;
      track.hasTake = false;
      track.take = null;
      track.previousTake = null;
      track.events = [];
    }
  }

  /**
   * Called by the adapter when Live reports that recording actually started,
   * to correct the schedule if Live launched on a different boundary.
   */
  confirmRecordStart(id, now) {
    const track = this.requireTrack(id);
    if (!track.take || track.take.confirmed) return;
    if (track.state !== TrackState.RECORD_QUEUED && track.state !== TrackState.RECORDING) return;
    track.take.confirmed = true;
    track.state = TrackState.RECORDING;
    const actualStart = roundToGrid(now, this.gridBeats);
    const delta = actualStart - track.take.start;
    if (Math.abs(delta) < EPSILON) return;
    track.take.start = actualStart;
    for (const event of track.events) event.at += delta;
  }

  /**
   * Shifts the whole schedule by `delta` beats. Session clips keep playing when
   * the transport is relocated, so pending events must move with song time.
   */
  relocate(delta) {
    this.origin += delta;
    for (const track of this.tracks.values()) {
      for (const take of [track.take, track.previousTake]) {
        if (take) take.start += delta;
      }
      for (const event of track.events) event.at += delta;
    }
  }

  // -- Clock ----------------------------------------------------------------

  /**
   * Advances the looper to song time `now` and returns the actions to execute in Live.
   *
   * `elapsedBeats` is how far playback should have moved since the previous
   * tick (wall clock time at the current tempo). When omitted, only backward
   * jumps are detected: a long forward step could be a stalled clock.
   */
  tick(now, elapsedBeats) {
    if (this.lastNow !== null) {
      const step = now - this.lastNow;
      const expected = elapsedBeats === undefined ? Math.max(step, 0) : elapsedBeats;
      const drift = step - expected;
      if (step < -EPSILON || Math.abs(drift) > RELOCATION_TOLERANCE) {
        // In the first bar, before anything happened (e.g. Live reports the old stop
        // position on the first tick after play), a jump means the plan starts elsewhere.
        const firstBar = this.lastNow < this.origin + beatsPerBar(this.signature);
        if (firstBar && this.isIdle()) this.start(now);
        else this.relocate(drift);
      }
    }
    this.lastNow = now;
    const actions = this.immediateActions;
    this.immediateActions = [];
    for (const track of this.tracks.values()) {
      this.scheduleAutoStart(track, now);
      this.processEvents(track, now, actions);
    }
    return actions;
  }

  // -- Snapshots ------------------------------------------------------------

  snapshot(id) {
    const track = this.requireTrack(id);
    return {
      id: track.id,
      name: track.settings.name,
      state: track.state,
      takeStart: track.take ? track.take.start : null,
      takeLength: track.take ? track.take.length : null,
      nextEventAt: track.events.length ? Math.min(...track.events.map((e) => e.at)) : null,
    };
  }

  snapshots() {
    return Array.from(this.tracks.keys()).map((id) => this.snapshot(id));
  }

  // -- Internals ------------------------------------------------------------

  requireTrack(id) {
    const track = this.tracks.get(id);
    if (!track) throw new Error(`Unknown track: ${id}`);
    return track;
  }

  /** Nothing recorded, playing or scheduled yet in this run of the plan. */
  isIdle() {
    if (this.immediateActions.length) return false;
    for (const track of this.tracks.values()) {
      if (track.state !== TrackState.EMPTY || track.events.length) return false;
    }
    return true;
  }

  isPending(track) {
    return (
      track.state === TrackState.RECORD_QUEUED ||
      track.state === TrackState.STOP_QUEUED ||
      track.state === TrackState.PLAY_QUEUED
    );
  }

  /**
   * Live quantizes launches itself, so a launch action must reach Live within
   * the quantization window that ends at the target boundary.
   */
  launchLead() {
    return this.gridBeats;
  }

  /** Free recordings have no length (null) until they are closed. */
  scheduleRecord(track, start) {
    const length = this.recordLength(track.id);
    track.state = TrackState.RECORD_QUEUED;
    track.previousTake = track.hasTake ? track.take : null;
    track.take = { start, length };
    track.events = [];
    track.events.push(
      { kind: "action", at: start - this.launchLead(), action: { type: ActionType.RECORD, trackId: track.id, lengthBeats: length } },
      { kind: "state", at: start, state: TrackState.RECORDING }
    );
    if (length !== null) track.events.push({ kind: "recordEnd", at: start + length });
  }

  /** Ends the current recording on the next boundary; from then on it plays as a loop. */
  closeRecording(track, now) {
    const end = Math.max(nextBoundary(now, this.gridBeats), track.take.start + this.gridBeats);
    if (end <= track.take.start + EPSILON) return false; // nothing recorded yet (no quantization)
    const scheduledEnd = track.events.find((e) => e.kind === "recordEnd");
    // A planned take that already ends by then needs nothing.
    if (scheduledEnd && scheduledEnd.at <= end + EPSILON) return false;
    track.take.length = end - track.take.start;
    track.events = track.events.filter((e) => e.kind !== "recordEnd");
    track.events.push(
      { kind: "action", at: end - this.launchLead(), action: { type: ActionType.CLOSE_RECORD, trackId: track.id } },
      { kind: "recordEnd", at: end }
    );
    return true;
  }

  scheduleStop(track, at) {
    track.events = track.events.filter((e) => e.kind === "recordEnd");
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.STOP, trackId: track.id }, state: TrackState.STOP_QUEUED },
      { kind: "state", at, state: TrackState.STOPPED }
    );
    if (track.state === TrackState.PLAYING) track.state = TrackState.STOP_QUEUED;
  }

  schedulePlay(track, at) {
    track.state = TrackState.PLAY_QUEUED;
    track.playStart = at;
    track.events = [];
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.PLAY, trackId: track.id } },
      { kind: "state", at, state: TrackState.PLAYING }
    );
    this.schedulePlaybackEnd(track, at);
  }

  /** Applies the track's playback policy starting at `loopStart`. */
  schedulePlaybackEnd(track, loopStart) {
    const { playbackMode, playbackBars, playbackUntilBar } = track.settings;
    if (playbackMode === "loop") return;
    const target =
      playbackMode === "bars"
        ? loopStart + playbackBars * beatsPerBar(this.signature)
        : Math.max(loopStart, this.planBarToBeat(playbackUntilBar));
    const at = ceilToGrid(target, this.gridBeats);
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.STOP, trackId: track.id }, state: TrackState.STOP_QUEUED },
      { kind: "state", at, state: TrackState.STOPPED }
    );
  }

  scheduleAutoStart(track, now) {
    if (!isPlanned(track) || track.settings.startMode !== "bar" || track.state !== TrackState.EMPTY) return;
    const start = ceilToGrid(this.planBarToBeat(track.settings.startBar), this.gridBeats);
    const lead = this.launchLead();
    // With quantization, the window closes at the boundary; without it, Live
    // launches immediately, so a slightly late tick is still accepted.
    const inWindow =
      lead > 0
        ? now >= start - lead && now < start
        : now >= start && now < start + UNQUANTIZED_LATE_TOLERANCE;
    if (inWindow) this.scheduleRecord(track, start);
  }

  processEvents(track, now, actions) {
    // Events can schedule new ones (recordEnd -> playback end), so loop until none is due.
    for (;;) {
      const due = track.events
        .filter((e) => e.at <= now + EPSILON)
        .sort((a, b) => a.at - b.at)[0];
      if (!due) return;
      track.events.splice(track.events.indexOf(due), 1);
      this.applyEvent(track, due, actions);
    }
  }

  applyEvent(track, event, actions) {
    switch (event.kind) {
      case "action":
        actions.push(event.action);
        if (event.state) track.state = event.state;
        break;
      case "state":
        track.state = event.state;
        break;
      case "recordEnd":
        track.hasTake = true;
        // A stop requested while recording keeps precedence over the playback policy.
        if (track.state === TrackState.RECORDING) {
          track.state = TrackState.PLAYING;
          this.schedulePlaybackEnd(track, event.at);
        }
        actions.push({ type: ActionType.RECORD_END, trackId: track.id });
        break;
      default:
        throw new Error(`Unknown event kind: ${event.kind}`);
    }
  }
}

// ---------------------------------------------------------------------------
// Display
// ---------------------------------------------------------------------------

/** The playback policy in words, e.g. "Loop", "8 bars", "Until bar 17". */
function describePlayback(settings) {
  if (settings.playbackMode === "bars") return `${settings.playbackBars} bars`;
  if (settings.playbackMode === "untilBar") return `Until bar ${settings.playbackUntilBar}`;
  return "Loop";
}

/** The recording policy in words, e.g. "Free", "Manual, 4 bars", "Bar 5, 4 bars". */
function describeRecording(settings) {
  if (settings.recordMode === "free") return "Free";
  const start = settings.startMode === "bar" ? `Bar ${settings.startBar}` : "Manual";
  return `${start}, ${settings.lengthBars} bars`;
}

/** What a track will do when the plan starts: shown while the transport is stopped. */
function describePlan(settings) {
  return settings.recordMode === "planned" && settings.startMode === "bar" ? `WAIT bar ${settings.startBar}` : "READY";
}

/**
 * Short state label for a track display, e.g. "REC 3/8" or "QUEUED bar 5".
 * Times in `snapshot` and `now` are beats relative to bar 1 of the plan.
 */
function describeTrack(snapshot, settings, now, barLength) {
  const toBar = (beat) => Math.floor(beat / barLength + EPSILON) + 1;
  const elapsedBars = () => Math.floor((now - snapshot.takeStart) / barLength + EPSILON) + 1;
  const loopPosition = () => {
    // A free recording has no length until it is closed: count bars instead.
    if (snapshot.takeLength === null) return String(Math.max(1, elapsedBars()));
    const bars = Math.round(snapshot.takeLength / barLength);
    const elapsed = Math.floor((now - snapshot.takeStart) / barLength + EPSILON);
    // Positive modulo: the transport may have been moved before the take started.
    return `${(((elapsed % bars) + bars) % bars) + 1}/${bars}`;
  };
  const labels = {
    [TrackState.EMPTY]: () => describePlan(settings),
    [TrackState.RECORD_QUEUED]: () => `QUEUED bar ${toBar(snapshot.takeStart)}`,
    // A free take that REC already closed shows where its loop starts, so a second press is not needed.
    [TrackState.RECORDING]: () =>
      settings.recordMode === "free" && snapshot.takeLength !== null
        ? `REC ${elapsedBars()} > LOOP bar ${toBar(snapshot.takeStart + snapshot.takeLength)}`
        : `REC ${loopPosition()}`,
    [TrackState.PLAYING]: () => `PLAY ${loopPosition()}`,
    [TrackState.STOP_QUEUED]: () => `STOP bar ${toBar(snapshot.nextEventAt)}`,
    [TrackState.STOPPED]: () => "STOPPED",
    [TrackState.PLAY_QUEUED]: () => `PLAY bar ${toBar(snapshot.nextEventAt)}`,
  };
  return labels[snapshot.state] ? labels[snapshot.state]() : snapshot.state;
}

// ---------------------------------------------------------------------------
// Button icons
// ---------------------------------------------------------------------------

/** Colour of each icon (RGBA); a lit icon is this colour lightened by ICON_LIGHTEN. */
const ICON_COLORS = Object.freeze({
  record: Object.freeze([0.94, 0.27, 0.24, 1]),
  play: Object.freeze([0.36, 0.8, 0.4, 1]),
  stop: Object.freeze([0.05, 0.05, 0.05, 1]),
});
const ICON_LIGHTEN = 0.55;
/** A press lights the icon this long, as feedback that it was pressed. */
const ICON_FLASH_MS = 150;

/** Varname of the shape(s) drawing `icon` on `button`, e.g. "rec_icon_record". */
function iconVarname(button, icon) {
  return `${button}_icon_${icon}`;
}

function iconColor(icon, lit) {
  const color = ICON_COLORS[icon];
  if (!lit) return color.slice();
  return color.slice(0, 3).map((value) => Math.round((value + (1 - value) * ICON_LIGHTEN) * 1000) / 1000).concat(color[3]);
}

/**
 * Whether an icon is lit: during a press flash, or while its command waits for
 * the launch boundary, blinking on the first half of every beat. `planBeat` is
 * the plan position in beats, or null with the transport stopped.
 */
function iconLit(pending, planBeat, flashing) {
  if (flashing) return true;
  if (!pending || planBeat === null) return false;
  const phase = planBeat - Math.floor(planBeat);
  return phase < 0.5;
}

/** PLAY/STOP shows stop while a press would stop the track or a stop is queued, play otherwise. */
function playStopIcon(state) {
  return PLAY_STOP_STOPS_STATES.includes(state) || state === TrackState.STOP_QUEUED ? "stop" : "play";
}

/** Which track buttons have a command waiting for the launch boundary (their icon blinks). */
function trackPendingButtons(snapshot, settings) {
  const state = snapshot ? snapshot.state : null;
  const closingFreeTake = state === TrackState.RECORDING && settings.recordMode === "free" && snapshot.takeLength !== null;
  return {
    rec: state === TrackState.RECORD_QUEUED || closingFreeTake,
    playstop: state === TrackState.PLAY_QUEUED || state === TrackState.STOP_QUEUED,
  };
}

/**
 * Shows one icon of a button (hiding the others) in its normal or lit colour.
 * Only changes are sent to Max. `findBox(varname)` returns the Max object.
 */
class ButtonIcons {
  constructor(findBox) {
    this.findBox = findBox;
    /** varname -> "hidden" | "normal" | "lit" */
    this.shown = new Map();
  }

  show(button, icons, icon, lit) {
    for (const each of icons) {
      const name = iconVarname(button, each);
      const wanted = each !== icon ? "hidden" : lit ? "lit" : "normal";
      if (this.shown.get(name) === wanted) continue;
      const box = this.findBox(name);
      if (!box) continue;
      this.shown.set(name, wanted);
      box.hidden = wanted === "hidden" ? 1 : 0;
      if (wanted !== "hidden") box.message("bgfillcolor", ...iconColor(each, wanted === "lit"));
    }
  }
}

/**
 * The track overview shown on the master device: a header and OVERVIEW_ROWS
 * rows of OVERVIEW_COLUMNS. Each column has a width in pixels and the number of
 * characters that fit in it; longer text is cut with "…".
 */
const OVERVIEW_COLUMNS = Object.freeze([
  Object.freeze({ title: "Track", width: 104, characters: 16 }),
  Object.freeze({ title: "State", width: 108, characters: 17 }),
  Object.freeze({ title: "Record", width: 92, characters: 14 }),
  Object.freeze({ title: "Playback", width: 76, characters: 12 }),
]);
const OVERVIEW_ROWS = 9;

/** Varname of the comment that shows an overview cell (rows from 0, below the header). */
function overviewCellName(row, column) {
  return `overview_${row}_${column}`;
}

/**
 * One row of the overview, in OVERVIEW_COLUMNS order. With the transport stopped
 * the state is the track's plan, as on the track device. `snapshot`, `now` and
 * `barLength` are only read while playing.
 */
function overviewRow(settings, snapshot, playing, now, barLength) {
  const state = playing && snapshot ? describeTrack(snapshot, settings, now, barLength) : describePlan(settings);
  return [settings.name, state, describeRecording(settings), describePlayback(settings)];
}

/**
 * The cells of the overview: exactly OVERVIEW_ROWS rows (unused ones blank), each
 * cell cut to its column. When there are more tracks than rows, the last row
 * says how many are not shown.
 */
function overviewCells(rows) {
  const fit = (row) =>
    OVERVIEW_COLUMNS.map(({ characters }, column) => {
      const text = String(row[column] === undefined ? "" : row[column]);
      return text.length > characters ? `${text.slice(0, characters - 1)}…` : text;
    });
  const shown = rows.length > OVERVIEW_ROWS ? rows.slice(0, OVERVIEW_ROWS - 1) : rows.slice();
  if (rows.length > OVERVIEW_ROWS) shown.push([`+${rows.length - shown.length} more tracks`]);
  while (shown.length < OVERVIEW_ROWS) shown.push([]);
  return shown.map(fit);
}

module.exports = {
  BUILD,
  QUANTIZATIONS,
  RECORD_MODES,
  CONDITIONAL_SETTINGS,
  settingApplies,
  PLAYBACK_SETTINGS,
  PLAYBACK_LOCKED_STATES,
  PLAY_STOP_STOPS_STATES,
  TRACK_BUTTONS,
  START_MODES,
  PLAYBACK_MODES,
  DEFAULT_TRACK_SETTINGS,
  TrackState,
  ActionType,
  Looper,
  beatsPerBar,
  quantizationBeats,
  barToBeat,
  beatToBar,
  nextBoundary,
  floorToGrid,
  ceilToGrid,
  roundToGrid,
  normalizeTrackSettings,
  describePlan,
  describePlayback,
  describeRecording,
  describeTrack,
  ICON_COLORS,
  ICON_FLASH_MS,
  iconVarname,
  iconColor,
  iconLit,
  playStopIcon,
  trackPendingButtons,
  ButtonIcons,
  OVERVIEW_COLUMNS,
  OVERVIEW_ROWS,
  overviewCellName,
  overviewRow,
  overviewCells,
};

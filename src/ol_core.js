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

const START_MODES = Object.freeze(["manual", "bar"]);
const PLAYBACK_MODES = Object.freeze(["loop", "times", "untilBar"]);

const DEFAULT_TRACK_SETTINGS = Object.freeze({
  name: "",
  /** "manual": launched by NEXT or the track's REC button. "bar": launched automatically at `startBar`. */
  startMode: "manual",
  startBar: 1,
  /** Position in the NEXT queue for manual tracks (lower goes first). */
  order: 1,
  lengthBars: 4,
  /** "loop": until stopped. "times": `playbackTimes` repetitions after recording. "untilBar": stops at the start of `playbackUntilBar`. */
  playbackMode: "loop",
  playbackTimes: 4,
  playbackUntilBar: 17,
});

function assertPositiveInteger(value, key, min) {
  if (!Number.isInteger(value) || value < min) {
    throw new RangeError(`${key} must be an integer >= ${min}, got ${value}`);
  }
}

function normalizeTrackSettings(settings) {
  const merged = Object.assign({}, DEFAULT_TRACK_SETTINGS, settings);
  if (!START_MODES.includes(merged.startMode)) {
    throw new RangeError(`Unknown startMode: ${merged.startMode}`);
  }
  if (!PLAYBACK_MODES.includes(merged.playbackMode)) {
    throw new RangeError(`Unknown playbackMode: ${merged.playbackMode}`);
  }
  assertPositiveInteger(merged.startBar, "startBar", 1);
  assertPositiveInteger(merged.order, "order", 0);
  assertPositiveInteger(merged.lengthBars, "lengthBars", 1);
  assertPositiveInteger(merged.playbackTimes, "playbackTimes", 0);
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

const ActionType = Object.freeze({
  RECORD: "record",
  RECORD_END: "recordEnd",
  STOP: "stop",
  PLAY: "play",
  MUTE: "mute",
});

/** How late (in beats) a scheduled launch may still fire when quantization is "None". */
const UNQUANTIZED_LATE_TOLERANCE = 0.5;

const DEFAULT_OPTIONS = Object.freeze({
  signature: { numerator: 4, denominator: 4 },
  /** Live enum value of Song.clip_trigger_quantization. */
  quantization: 4,
  /** When false, tracks in "bar" start mode wait instead of launching automatically. */
  autoStart: true,
  /** When true, mute/unmute is applied on the next quantization boundary. */
  quantizeMute: true,
});

class Looper {
  constructor(options) {
    const merged = Object.assign({}, DEFAULT_OPTIONS, options);
    this.signature = Object.assign({}, merged.signature);
    this.quantization = merged.quantization;
    this.autoStart = merged.autoStart;
    this.quantizeMute = merged.quantizeMute;
    this.tracks = new Map();
    this.registrationCounter = 0;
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
      registration: this.registrationCounter++,
      state: TrackState.EMPTY,
      muted: false,
      hasTake: false,
      take: null,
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

  /** Records a new take on the next boundary. Returns false if the command does not apply. */
  record(id, now) {
    const track = this.requireTrack(id);
    if (this.isPending(track)) return false;
    this.scheduleRecord(track, nextBoundary(now, this.gridBeats));
    return true;
  }

  /** Records the next empty manual track in queue order. Returns its id, or null. */
  next(now) {
    const candidate = Array.from(this.tracks.values())
      .filter((t) => t.settings.startMode === "manual" && t.state === TrackState.EMPTY)
      .sort((a, b) => a.settings.order - b.settings.order || a.registration - b.registration)[0];
    if (!candidate) return null;
    this.scheduleRecord(candidate, nextBoundary(now, this.gridBeats));
    return candidate.id;
  }

  /** Context button: records an empty track, stops a sounding one, relaunches a stopped one. */
  playStop(id, now) {
    const track = this.requireTrack(id);
    switch (track.state) {
      case TrackState.EMPTY:
        return this.record(id, now);
      case TrackState.RECORD_QUEUED:
      case TrackState.RECORDING:
      case TrackState.PLAYING:
        return this.stop(id, now);
      case TrackState.STOPPED:
        this.schedulePlay(track, nextBoundary(now, this.gridBeats));
        return true;
      default:
        return false;
    }
  }

  stop(id, now) {
    const track = this.requireTrack(id);
    if (track.state === TrackState.RECORD_QUEUED) {
      // Cancels the triggered recording in Live; nothing was captured yet.
      track.events = track.events.filter((e) => e.kind === "mute");
      track.take = track.previousTake;
      track.state = track.hasTake ? TrackState.STOPPED : TrackState.EMPTY;
      this.immediateActions.push({ type: ActionType.STOP, trackId: id });
      return true;
    }
    if (track.state !== TrackState.RECORDING && track.state !== TrackState.PLAYING) return false;
    this.scheduleStop(track, nextBoundary(now, this.gridBeats));
    return true;
  }

  stopAll(now) {
    let stopped = 0;
    for (const id of this.tracks.keys()) {
      if (this.stop(id, now)) stopped++;
    }
    return stopped;
  }

  toggleMute(id, now) {
    const track = this.requireTrack(id);
    const muted = !this.effectiveMuted(track);
    track.events = track.events.filter((e) => e.kind !== "mute");
    const at = this.quantizeMute ? nextBoundary(now, this.gridBeats) : now;
    track.events.push({ kind: "mute", at, muted });
    return muted;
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
    if (!track.take || track.state !== TrackState.RECORD_QUEUED) return;
    const actualStart = roundToGrid(now, this.gridBeats);
    const delta = actualStart - track.take.start;
    if (Math.abs(delta) < EPSILON) return;
    track.take.start = actualStart;
    for (const event of track.events) event.at += delta;
  }

  // -- Clock ----------------------------------------------------------------

  /** Advances the looper to song time `now` and returns the actions to execute in Live. */
  tick(now) {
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
      muted: this.effectiveMuted(track),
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

  isPending(track) {
    return (
      track.state === TrackState.RECORD_QUEUED ||
      track.state === TrackState.STOP_QUEUED ||
      track.state === TrackState.PLAY_QUEUED
    );
  }

  effectiveMuted(track) {
    const pending = track.events.find((e) => e.kind === "mute");
    return pending ? pending.muted : track.muted;
  }

  /**
   * Live quantizes launches itself, so a launch action must reach Live within
   * the quantization window that ends at the target boundary.
   */
  launchLead() {
    return this.gridBeats;
  }

  scheduleRecord(track, start) {
    const length = track.settings.lengthBars * beatsPerBar(this.signature);
    track.state = TrackState.RECORD_QUEUED;
    track.previousTake = track.hasTake ? track.take : null;
    track.take = { start, length };
    track.events = track.events.filter((e) => e.kind === "mute");
    track.events.push(
      { kind: "action", at: start - this.launchLead(), action: { type: ActionType.RECORD, trackId: track.id, lengthBeats: length } },
      { kind: "state", at: start, state: TrackState.RECORDING },
      { kind: "recordEnd", at: start + length }
    );
  }

  scheduleStop(track, at) {
    track.events = track.events.filter((e) => e.kind === "mute" || e.kind === "recordEnd");
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.STOP, trackId: track.id }, state: TrackState.STOP_QUEUED },
      { kind: "state", at, state: TrackState.STOPPED }
    );
    if (track.state === TrackState.PLAYING) track.state = TrackState.STOP_QUEUED;
  }

  schedulePlay(track, at) {
    track.state = TrackState.PLAY_QUEUED;
    track.events = track.events.filter((e) => e.kind === "mute");
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.PLAY, trackId: track.id } },
      { kind: "state", at, state: TrackState.PLAYING }
    );
    this.schedulePlaybackEnd(track, at);
  }

  /** Applies the track's playback policy starting at `loopStart`. */
  schedulePlaybackEnd(track, loopStart) {
    const { playbackMode, playbackTimes, playbackUntilBar } = track.settings;
    if (playbackMode === "loop") return;
    const loopLength = track.take.length;
    const target =
      playbackMode === "times"
        ? loopStart + playbackTimes * loopLength
        : Math.max(loopStart, barToBeat(playbackUntilBar, this.signature));
    const at = ceilToGrid(target, this.gridBeats);
    track.events.push(
      { kind: "action", at: at - this.launchLead(), action: { type: ActionType.STOP, trackId: track.id }, state: TrackState.STOP_QUEUED },
      { kind: "state", at, state: TrackState.STOPPED }
    );
  }

  scheduleAutoStart(track, now) {
    if (!this.autoStart || track.settings.startMode !== "bar" || track.state !== TrackState.EMPTY) return;
    const start = ceilToGrid(barToBeat(track.settings.startBar, this.signature), this.gridBeats);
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
      case "mute":
        track.muted = event.muted;
        actions.push({ type: ActionType.MUTE, trackId: track.id, muted: event.muted });
        break;
      default:
        throw new Error(`Unknown event kind: ${event.kind}`);
    }
  }
}

module.exports = {
  QUANTIZATIONS,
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
  ceilToGrid,
  roundToGrid,
  normalizeTrackSettings,
};

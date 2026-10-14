/**
 * Open Looper master device ([v8] entry point).
 *
 * Owns the Looper state machine, polls Live's song position on every `tick`
 * and executes the resulting actions through the Live API. Track devices talk
 * to it through [send ol_to_master] and listen on [receive ol_to_tracks].
 *
 * Live API calls are made from `tick` (scheduler context) instead of from
 * property observers, because Live rejects changes triggered by notifications.
 */

autowatch = 1;
inlets = 1;
outlets = 2;

const OUTLET_TRACKS = 0;
const OUTLET_STATUS = 1;

const core = require("ol_core");

/** Live enum values of Song.midi_recording_quantization, in menu order. */
const MIDI_RECORD_QUANTIZATIONS = ["None", "1/4", "1/8", "1/8T", "1/8+1/8T", "1/16", "1/16T", "1/16+1/16T", "1/32"];

/** Master parameters (patch varnames) read on init. */
const PARAMETERS = ["autostart", "quantizemute", "disarmafterrecord", "midiquant"];

/** Created by `init`: the Live API is not available before live.thisdevice fires. */
let song = null;
/** Created at load so parameter values restored before `init` are kept. */
const looper = new core.Looper();
let disarmAfterRecord = true;
/**
 * trackId -> {
 *   track: LiveAPI,
 *   recordSlot: LiveAPI|null,  slot fired for a recording that has not started yet
 *   takeSlot: LiveAPI|null,    slot holding the last recorded take, relaunched by PLAY
 * }
 */
const liveTracks = new Map();
/** trackId -> last broadcast snapshot, to only send changes. */
const lastSnapshots = new Map();

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

function init() {
  song = new LiveAPI("live_set");
  syncSongSettings();
  for (const name of PARAMETERS) {
    const box = this.patcher.getnamed(name);
    if (box) dispatchParameter(name, box.getvalueof());
  }
  // Track devices loaded before the master register in response.
  outlet(OUTLET_TRACKS, "hello");
  status("Ready");
}

function tick() {
  if (!song) return;
  syncSongSettings();
  if (!isPlaying()) {
    status("Transport stopped");
    return;
  }
  const now = songTime();
  confirmRecordStarts(now);
  for (const action of looper.tick(now)) execute(action);
  broadcast(now);
}

// ---------------------------------------------------------------------------
// Messages from track devices
// ---------------------------------------------------------------------------

/** register <trackId> <key> <value> [<key> <value> ...] */
function register(trackId, ...pairs) {
  // Before init the Live API is unavailable; init's "hello" makes tracks register again.
  if (!song) return;
  const id = String(trackId);
  const settings = {};
  for (let i = 0; i + 1 < pairs.length; i += 2) settings[pairs[i]] = pairs[i + 1];
  try {
    looper.upsertTrack(id, settings);
  } catch (error) {
    post(`Open Looper: invalid settings for track ${id}: ${error.message}\n`);
    return;
  }
  if (!liveTracks.has(id)) {
    liveTracks.set(id, { track: new LiveAPI(`id ${id}`), recordSlot: null, takeSlot: null });
  }
  lastSnapshots.delete(id); // force a state broadcast to the new device
}

function unregister(trackId) {
  const id = String(trackId);
  looper.removeTrack(id);
  liveTracks.delete(id);
  lastSnapshots.delete(id);
}

function rec(trackId) {
  runTrackCommand(trackId, (id, now) => looper.record(id, now));
}

function playstop(trackId) {
  runTrackCommand(trackId, (id, now) => looper.playStop(id, now));
}

function stop(trackId) {
  runTrackCommand(trackId, (id, now) => looper.stop(id, now));
}

function mute(trackId) {
  runTrackCommand(trackId, (id, now) => looper.toggleMute(id, now));
}

// ---------------------------------------------------------------------------
// Messages from the master UI
// ---------------------------------------------------------------------------

function next() {
  if (!ensurePlaying()) return;
  const id = looper.next(songTime());
  status(id === null ? "NEXT: no empty manual track left" : `NEXT: ${trackName(id)}`);
}

function stopall() {
  if (!ensurePlaying()) return;
  looper.stopAll(songTime());
}

function reset() {
  looper.reset();
  status("Plan reset (recorded clips are kept)");
}

function autostart(enabled) {
  looper.autoStart = Boolean(enabled);
}

function quantizemute(enabled) {
  looper.quantizeMute = Boolean(enabled);
}

function disarmafterrecord(enabled) {
  disarmAfterRecord = Boolean(enabled);
}

function midiquant(index) {
  // Before init the value is applied by init itself, from the parameter.
  if (!song || index < 0 || index >= MIDI_RECORD_QUANTIZATIONS.length) return;
  song.set("midi_recording_quantization", index);
}

function dispatchParameter(name, value) {
  const handlers = { autostart, quantizemute, disarmafterrecord, midiquant };
  handlers[name](Array.isArray(value) ? value[0] : value);
}

// ---------------------------------------------------------------------------
// Live API
// ---------------------------------------------------------------------------

function execute(action) {
  const entry = liveTracks.get(action.trackId);
  if (!entry) return;
  const track = entry.track;
  switch (action.type) {
    case core.ActionType.RECORD: {
      if (!track.get("can_be_armed")[0]) {
        status(`${trackName(action.trackId)} cannot be armed`);
        looper.stop(action.trackId, songTime()); // cancels the queued take
        return;
      }
      track.set("arm", 1);
      entry.recordSlot = emptyClipSlot(track);
      // Live applies the global launch quantization; record_length is in beats.
      entry.recordSlot.call("fire", action.lengthBeats);
      break;
    }
    case core.ActionType.RECORD_END:
      if (disarmAfterRecord) track.set("arm", 0);
      break;
    case core.ActionType.STOP:
      entry.recordSlot = null; // a recording that has not started is cancelled
      track.call("stop_all_clips");
      break;
    case core.ActionType.PLAY:
      if (entry.takeSlot) entry.takeSlot.call("fire");
      break;
    case core.ActionType.MUTE:
      track.set("mute", action.muted ? 1 : 0);
      break;
    default:
      post(`Open Looper: unknown action ${action.type}\n`);
  }
}

/** Returns the first empty clip slot of the track, creating a scene if needed. */
function emptyClipSlot(track) {
  for (const slotId of idsOf(track.get("clip_slots"))) {
    const slot = new LiveAPI(`id ${slotId}`);
    if (!slot.get("has_clip")[0]) return slot;
  }
  song.call("create_scene", -1);
  const slotIds = idsOf(track.get("clip_slots"));
  return new LiveAPI(`id ${slotIds[slotIds.length - 1]}`);
}

/** Live returns object lists as ["id", 1, "id", 2, ...]. */
function idsOf(list) {
  const ids = [];
  for (let i = 0; i + 1 < list.length; i += 2) {
    if (list[i] === "id") ids.push(list[i + 1]);
  }
  return ids;
}

/** A recording has started once the empty slot we fired holds a clip. */
function confirmRecordStarts(now) {
  for (const [id, entry] of liveTracks) {
    if (!entry.recordSlot || !entry.recordSlot.get("has_clip")[0]) continue;
    entry.takeSlot = entry.recordSlot;
    entry.recordSlot = null;
    looper.confirmRecordStart(id, now);
  }
}

function syncSongSettings() {
  looper.setSignature(song.get("signature_numerator")[0], song.get("signature_denominator")[0]);
  looper.setQuantization(song.get("clip_trigger_quantization")[0]);
}

function isPlaying() {
  return Boolean(song.get("is_playing")[0]);
}

function songTime() {
  return song.get("current_song_time")[0];
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function runTrackCommand(trackId, command) {
  const id = String(trackId);
  if (!looper.hasTrack(id) || !ensurePlaying()) return;
  command(id, songTime());
}

function ensurePlaying() {
  if (song && isPlaying()) return true;
  status("Start the transport first");
  return false;
}

function trackName(id) {
  const entry = liveTracks.get(id);
  return entry ? entry.track.get("name")[0] : id;
}

/** state <trackId> <state> <muted> <takeStart> <takeLength> <nextEventAt> (-1 = none) */
function broadcast(now) {
  for (const snapshot of looper.snapshots()) {
    const serialized = JSON.stringify(snapshot);
    if (lastSnapshots.get(snapshot.id) === serialized) continue;
    lastSnapshots.set(snapshot.id, serialized);
    outlet(OUTLET_TRACKS, [
      "state",
      snapshot.id,
      snapshot.state,
      snapshot.muted ? 1 : 0,
      orNone(snapshot.takeStart),
      orNone(snapshot.takeLength),
      orNone(snapshot.nextEventAt),
    ]);
  }
  const barLength = core.beatsPerBar(looper.signature);
  outlet(OUTLET_TRACKS, ["time", now, barLength]);
  const bar = core.beatToBar(now, looper.signature);
  const beat = Math.floor(now - core.barToBeat(bar, looper.signature)) + 1;
  status(`Bar ${bar}.${beat} | Launch ${core.QUANTIZATIONS[looper.quantization].name} | ${liveTracks.size} tracks`);
}

function orNone(value) {
  return value === null ? -1 : value;
}

function status(text) {
  outlet(OUTLET_STATUS, "set", text);
}

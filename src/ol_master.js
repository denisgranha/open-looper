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

/** After a take ends, its button automation is cleared again after these delays. */
const ENVELOPE_CLEAR_DELAYS_MS = [250, 1000, 3000];

/** Live enum values of Song.midi_recording_quantization, in menu order. */
const MIDI_RECORD_QUANTIZATIONS = ["None", "1/4", "1/8", "1/8T", "1/8+1/8T", "1/16", "1/16T", "1/16+1/16T", "1/32"];

/** Master parameters (patch varnames) read on init. */
const PARAMETERS = ["disarmafterrecord", "midiquant"];

/** Created by `init`: the Live API is not available before live.thisdevice fires. */
let song = null;
let devicePatcher = null;
/** Created at load so parameter values restored before `init` are kept. */
const looper = new core.Looper();
let disarmAfterRecord = false;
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
/** How often clip launches made in Live are checked (see followClipLaunches). */
const FOLLOW_CHECK_INTERVAL_MS = 100;
let lastFollowCheckMs = 0;
/** trackId -> clip length, for clips launched while the transport was stopped. */
const launchedWhileStopped = new Map();
/** Tracks whose recording was launched while the transport was stopped. */
const recordedWhileStopped = new Set();
/** Transport state on the previous tick, to restart the plan on every play. */
let wasPlaying = false;
/** Wall clock time of the previous tick, to tell transport jumps from a stalled clock. */
let lastTickMs = null;
/** How often the track overview is refreshed, and the text each of its cells shows. */
const OVERVIEW_INTERVAL_MS = 200;
let lastOverviewMs = 0;
const overviewTexts = new Map();
/** The PLAY ALL and STOP ALL icons: lit on a press, blinking while some track waits to play or stop. */
let icons = null;
/** Button -> Date.now() until which its press flash lasts. */
const flashUntil = { playall: 0, stopall: 0 };
/** Last state of Live's Back to Arrangement button (1 = lit), null before the first read. */
let lastBackToArranger = null;
/**
 * What sounded in the current (or last) pass of the plan, for "Copy to
 * Arrangement": { trackId, slotId, start, end } in song beats, end null while
 * still sounding. Cleared when a new pass starts.
 */
const passLog = [];
/** trackId -> its open segment in passLog. */
const openSegments = new Map();
/** Track states in which its take sounds (or is being recorded) in Live. */
const SOUNDING_STATES = [core.TrackState.RECORDING, core.TrackState.PLAYING, core.TrackState.STOP_QUEUED];

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

function init() {
  devicePatcher = this.patcher;
  icons = new core.ButtonIcons((name) => devicePatcher.getnamed(name));
  post(`Open Looper Master ${core.BUILD}\n`);
  connect();
}

/** Attaches to the Live set; tick retries while Live does not answer yet (e.g. while the set loads). */
function connect() {
  song = new LiveAPI("live_set");
  if (!syncSongSettings()) {
    song = null;
    status("Waiting for Live...");
    return;
  }
  for (const name of PARAMETERS) {
    const box = devicePatcher.getnamed(name);
    if (box) dispatchParameter(name, box.getvalueof());
  }
  // Track devices loaded before the master register in response.
  outlet(OUTLET_TRACKS, "hello");
  status("Ready");
}

/** Removing the master leaves the tracks without anyone to talk to. */
function notifydeleted() {
  outlet(OUTLET_TRACKS, "bye");
}

function tick() {
  if (!song) {
    if (devicePatcher) connect();
    return;
  }
  if (!syncSongSettings()) return;
  const nowMs = Date.now();
  followBackToArrangement();
  runDueEnvelopeClears();
  followClipLaunches(nowMs);
  for (const entry of liveTracks.values()) if (entry.finishTakePending) finishTake(entry);
  if (!isPlaying()) {
    if (wasPlaying) {
      // Tracks go back to showing their plan; the next play broadcasts every state again.
      outlet(OUTLET_TRACKS, "stopped");
      lastSnapshots.clear();
      closeSegments(songTime());
    }
    wasPlaying = false;
    status("Transport stopped");
    updateOverview(nowMs, null);
    updateIcons(nowMs, null);
    return;
  }
  const now = songTime();
  if (!wasPlaying) {
    wasPlaying = true;
    startPlan(now, nowMs);
  }
  const elapsedBeats = ((nowMs - lastTickMs) / 60000) * song.get("tempo")[0];
  lastTickMs = nowMs;
  confirmRecordStarts(now);
  for (const action of looper.tick(now, elapsedBeats)) execute(action);
  logPlayback(now);
  broadcast(now);
  updateOverview(nowMs, now);
  updateIcons(nowMs, now);
}

/**
 * PLAY ALL blinks in time with the beat while some track waits to start
 * playing, STOP ALL while some track waits to stop. Both light up for a
 * moment when pressed. `now` is null while the transport is stopped.
 */
function updateIcons(nowMs, now) {
  if (!icons) return;
  const states = looper.snapshots().map((snapshot) => snapshot.state);
  const planBeat = now === null ? null : now - looper.origin;
  const lit = (button, waitingState) =>
    core.iconLit(now !== null && states.includes(waitingState), planBeat, flashUntil[button] > nowMs);
  icons.show("playall", ["play"], "play", lit("playall", core.TrackState.PLAY_QUEUED));
  icons.show("stopall", ["stop"], "stop", lit("stopall", core.TrackState.STOP_QUEUED));
}

/** Lights a button's icon for a moment, as feedback that it was pressed; tick turns it off. */
function flash(button) {
  flashUntil[button] = Date.now() + core.ICON_FLASH_MS;
}

/** Every play of the transport is a new run of the plan. */
function startPlan(now, nowMs) {
  // Clips the looper launched while stopped started the transport: bar 1 is where it started.
  looper.start(now, launchedWhileStopped.size > 0 || recordedWhileStopped.size > 0);
  lastTickMs = nowMs;
  passLog.length = 0;
  openSegments.clear();
  for (const [id, entry] of liveTracks) {
    if (!recordedWhileStopped.has(id)) entry.recordSlot = null;
  }
  for (const [id, lengthBeats] of launchedWhileStopped) {
    if (looper.hasTrack(id)) looper.markPlaying(id, looper.origin, lengthBeats);
  }
  for (const id of recordedWhileStopped) {
    if (looper.hasTrack(id)) looper.markRecording(id, looper.origin);
  }
  followPlayingClips();
  launchedWhileStopped.clear();
  recordedWhileStopped.clear();
}

/**
 * Clips already playing when the plan starts (launched in Session view, which
 * starts the transport) are the tracks' takes: a track playing one does not
 * record at its planned bar in this run.
 */
function followPlayingClips() {
  for (const [id, entry] of liveTracks) {
    if (!looper.hasTrack(id) || launchedWhileStopped.has(id) || recordedWhileStopped.has(id)) continue;
    const index = entry.track.get("playing_slot_index")[0];
    entry.lastPlayingIndex = index;
    if (!(index >= 0)) continue;
    const slot = new LiveAPI(`id ${idsOf(entry.track.get("clip_slots"))[index]}`);
    if (!hasClip(slot)) continue;
    entry.takeSlot = slot;
    looper.markPlaying(id, looper.origin, new LiveAPI(`${slot.unquotedpath} clip`).get("length")[0]);
    logAction({ type: "already playing in Live", trackId: id }, slot);
  }
}

/**
 * PLAY/STOP, PLAY ALL and REC with the transport stopped launch clips, which
 * starts Live's transport; the next run of the plan takes them as playing or
 * recording from bar 1.
 *
 * Every launch happens together: Live would quantize the ones after the first
 * (which starts the transport) to the next boundary, so launch quantization is
 * off while they are fired. The transport starts on the current bar line.
 */
function launchWhileStopped(playIds, recordIds) {
  const launches = [];
  for (const id of playIds) {
    const entry = liveTracks.get(id);
    if (!entry) continue;
    const slot = latestTakeSlot(entry);
    if (!slot) {
      log(`${trackName(id)}: no clip to play`);
      continue;
    }
    entry.takeSlot = slot;
    ensureLooping(slot);
    clearDeviceAutomation(entry);
    launchedWhileStopped.set(id, new LiveAPI(`${slot.unquotedpath} clip`).get("length")[0]);
    launches.push(() => slot.call("fire"));
    logAction({ type: "play (transport stopped)", trackId: id }, slot);
  }
  const playing = new Set(launchedWhileStopped.keys());
  for (const id of recordIds) {
    const entry = liveTracks.get(id);
    if (!entry || playing.has(id)) continue;
    if (!entry.track.get("can_be_armed")[0]) {
      status(`${trackName(id)} cannot be armed`);
      continue;
    }
    entry.finishTakePending = false;
    entry.track.set("arm", 1);
    entry.recordSlot = emptyClipSlot(entry.track);
    const lengthBeats = looper.recordLength(id);
    const slot = entry.recordSlot;
    recordedWhileStopped.add(id);
    launches.push(() => (lengthBeats === null ? slot.call("fire") : slot.call("fire", lengthBeats)));
    logAction({ type: "record (transport stopped)", trackId: id }, slot);
  }
  if (!launches.length) return;
  const barLength = core.beatsPerBar(looper.signature);
  song.set("current_song_time", core.floorToGrid(songTime(), barLength));
  const quantization = song.get("clip_trigger_quantization")[0];
  song.set("clip_trigger_quantization", 0);
  try {
    for (const launch of launches) launch();
  } finally {
    song.set("clip_trigger_quantization", quantization);
  }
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
  const previous = looper.hasTrack(id) ? looper.tracks.get(id).settings : null;
  try {
    looper.upsertTrack(id, settings);
  } catch (error) {
    post(`Open Looper: invalid settings for track ${id}: ${error.message}\n`);
    return;
  }
  if (previous) {
    const current = looper.tracks.get(id).settings;
    const changed = Object.keys(current).filter((key) => current[key] !== previous[key]);
    if (changed.length) log(`${current.name}: ${changed.map((key) => `${key} ${current[key]}`).join(", ")}`);
  }
  if (!liveTracks.has(id)) {
    liveTracks.set(id, {
      track: new LiveAPI(`id ${id}`),
      recordSlot: null,
      takeSlot: null,
      deviceParameterIds: [],
      envelopeClearsAt: null,
      finishTakePending: false,
      lastPlayingIndex: null,
    });
  }
  lastSnapshots.delete(id); // force a state broadcast to the new device
  outlet(OUTLET_TRACKS, ["registered", id]);
}

/** parameters <trackId> <parameterId>...: the track device's parameters (buttons and settings). */
function parameters(trackId, ...parameterIds) {
  const entry = liveTracks.get(String(trackId));
  if (entry) entry.deviceParameterIds = parameterIds.filter((id) => Number(id) > 0);
}

function unregister(trackId) {
  const id = String(trackId);
  looper.removeTrack(id);
  liveTracks.delete(id);
  lastSnapshots.delete(id);
}

function rec(trackId) {
  if (song && !isPlaying()) {
    if (looper.hasTrack(String(trackId))) launchWhileStopped([], [String(trackId)]);
    return;
  }
  runTrackCommand(trackId, "rec", (id, now) => looper.record(id, now));
}

function playstop(trackId) {
  if (song && !isPlaying()) {
    launchWhileStopped([String(trackId)], []);
    return;
  }
  runTrackCommand(trackId, "playstop", (id, now) => looper.playStop(id, now));
}

function stop(trackId) {
  runTrackCommand(trackId, "stop", (id, now) => looper.stop(id, now));
}


// ---------------------------------------------------------------------------
// Messages from the master UI
// ---------------------------------------------------------------------------

function playall() {
  flash("playall");
  if (song && !isPlaying()) {
    launchWhileStopped(Array.from(liveTracks.keys()), []);
    return;
  }
  if (!ensurePlaying()) return;
  const ids = looper.playAll(songTime());
  log(`play all: ${ids.length ? ids.map(trackName).join(", ") : "nothing to play"}`);
}

function stopall() {
  flash("stopall");
  if (!ensurePlaying()) return;
  looper.stopAll(songTime());
}

/**
 * Copies what sounded in the current (or last) pass of the plan to the
 * Arrangement: each take at the song time it started, repeated as many times as
 * it looped, on its own track. Arrangement content in those places is replaced.
 */
function toarrangement() {
  const now = song && isPlaying() ? songTime() : null;
  const segments = passLog
    .map((segment) => Object.assign({}, segment, { end: segment.end === null ? now : segment.end }))
    .filter((segment) => segment.end !== null && segment.end > segment.start + core.EPSILON)
    .sort((a, b) => a.start - b.start);
  if (!segments.length) {
    status("Nothing to copy: play the plan first");
    log("copy to arrangement: nothing sounded in this pass");
    return;
  }
  let copied = 0;
  for (const segment of segments) if (copySegment(segment)) copied++;
  status(`Copied ${copied} take${copied === 1 ? "" : "s"} to the Arrangement`);
  log(`copy to arrangement: ${copied} of ${segments.length} takes`);
}

/** Places the segment's clip from `start` to `end`, one copy per loop; the last one trimmed. */
function copySegment(segment) {
  const entry = liveTracks.get(segment.trackId);
  const slot = new LiveAPI(`id ${segment.slotId}`);
  if (!entry || !hasClip(slot)) {
    log(`${trackName(segment.trackId)}: the take at beat ${segment.start} is no longer in Live, not copied`);
    return false;
  }
  const clip = new LiveAPI(`${slot.unquotedpath} clip`);
  const loopLength = clip.get("length")[0];
  if (!(loopLength > core.EPSILON)) return false;
  for (let at = segment.start; at < segment.end - core.EPSILON; at += loopLength) {
    entry.track.call("duplicate_clip_to_arrangement", "id", Number(clip.id), at);
    const remaining = segment.end - at;
    if (remaining < loopLength - core.EPSILON) trimArrangementClip(segment.trackId, entry.track, at, remaining);
  }
  logAction({ type: `copied to arrangement at beat ${segment.start} until ${segment.end}`, trackId: segment.trackId }, slot);
  return true;
}

/** Shortens the Arrangement clip starting at `at` to `length` beats (a partial last loop). */
function trimArrangementClip(trackId, track, at, length) {
  for (const id of idsOf(track.get("arrangement_clips"))) {
    const clip = new LiveAPI(`id ${id}`);
    if (Math.abs(clip.get("start_time")[0] - at) > core.EPSILON) continue;
    clip.set("looping", 0);
    clip.set("end_marker", clip.get("start_marker")[0] + length);
    if (Math.abs(clip.get("end_time")[0] - (at + length)) > core.EPSILON) {
      log(`${trackName(trackId)}: could not trim the last loop at beat ${at}`);
    }
    return;
  }
}

/** Opens and closes the segments of passLog as tracks start and stop sounding. */
function logPlayback(now) {
  const grid = looper.gridBeats;
  const boundary = grid > 0 ? core.roundToGrid(now, grid) : now;
  for (const snapshot of looper.snapshots()) {
    const entry = liveTracks.get(snapshot.id);
    const open = openSegments.get(snapshot.id);
    const sounding = SOUNDING_STATES.includes(snapshot.state) && snapshot.takeStart !== null;
    if (open && (!sounding || Math.abs(open.start - snapshot.takeStart) > core.EPSILON)) {
      open.end = Math.max(open.start, boundary);
      openSegments.delete(snapshot.id);
    }
    if (!sounding || openSegments.has(snapshot.id) || !entry) continue;
    const slot = snapshot.state === core.TrackState.RECORDING && entry.recordSlot ? entry.recordSlot : entry.takeSlot;
    if (!slot) continue;
    const segment = { trackId: snapshot.id, slotId: Number(slot.id), start: snapshot.takeStart, end: null };
    passLog.push(segment);
    openSegments.set(snapshot.id, segment);
  }
}

/** The transport stopped at `now`: whatever was sounding ends there. */
function closeSegments(now) {
  for (const segment of openSegments.values()) segment.end = Math.max(segment.start, now);
  openSegments.clear();
}

/**
 * Pressing Live's Back to Arrangement (the button goes from lit to off) hands
 * the tracks back to the Arrangement: tracks that record by themselves at a
 * bar switch to manual start, so the looper does not record over it.
 */
function followBackToArrangement() {
  const lit = song.get("back_to_arranger")[0];
  const pressed = lastBackToArranger === 1 && lit === 0;
  lastBackToArranger = lit;
  if (!pressed) return;
  const ids = looper.switchBarStartsToManual();
  for (const id of ids) outlet(OUTLET_TRACKS, ["manualstart", id]);
  log(`back to arrangement: ${ids.length ? `${ids.map(trackName).join(", ")} switched to manual start` : "nothing records by itself"}`);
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
  const handlers = { disarmafterrecord, midiquant };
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
      // A previous take still waiting to be finished must not disarm this new recording.
      entry.finishTakePending = false;
      track.set("arm", 1);
      entry.recordSlot = emptyClipSlot(track);
      // Live applies the global launch quantization; record_length is in beats.
      // Without a length, Live records until the slot is fired again (CLOSE_RECORD).
      if (action.lengthBeats === null) entry.recordSlot.call("fire");
      else entry.recordSlot.call("fire", action.lengthBeats);
      logAction(action, entry.recordSlot);
      break;
    }
    case core.ActionType.CLOSE_RECORD: {
      // Firing the recording slot again ends the take on the launch boundary and loops it.
      const slot = entry.recordSlot || entry.takeSlot;
      if (!slot) {
        log(`${trackName(action.trackId)}: nothing recording to close`);
        return;
      }
      entry.takeSlot = slot;
      entry.recordSlot = null;
      slot.call("fire");
      logAction(action, slot);
      break;
    }
    case core.ActionType.RECORD_END:
      // Live may close the clip a little after this tick (or a bar later if the close
      // request was late): disarming before would cut the recording and leave the clip
      // stopped, so the take is finished once Live reports it is no longer recording.
      entry.finishTakePending = true;
      finishTake(entry);
      // Live may also finish writing the take's automation later: clear again shortly after.
      entry.envelopeClearsAt = ENVELOPE_CLEAR_DELAYS_MS.map((delay) => Date.now() + delay);
      logAction(action, entry.takeSlot);
      break;
    case core.ActionType.STOP:
      // A recording that already started is the new take; one that has not is cancelled.
      if (hasClip(entry.recordSlot)) entry.takeSlot = entry.recordSlot;
      entry.recordSlot = null;
      track.call("stop_all_clips");
      logAction(action, entry.takeSlot);
      break;
    case core.ActionType.PLAY: {
      // Firing an empty slot would record on an armed track: only fire a slot that holds a clip.
      const slot = latestTakeSlot(entry);
      if (!slot) {
        looper.cancelPlay(action.trackId);
        log(`${trackName(action.trackId)}: no clip to play`);
        return;
      }
      entry.takeSlot = slot;
      ensureLooping(slot);
      clearDeviceAutomation(entry);
      slot.call("fire");
      const clip = new LiveAPI(`${slot.unquotedpath} clip`);
      looper.setTakeLength(action.trackId, clip.get("length")[0]);
      logAction(action, slot);
      break;
    }
    default:
      post(`Open Looper: unknown action ${action.type}\n`);
  }
}

/**
 * The clip PLAY fires: the latest take still in Live or, when it was deleted or
 * this run recorded nothing, the last clip of the track (in slot order).
 */
function latestTakeSlot(entry) {
  if (hasClip(entry.takeSlot)) return entry.takeSlot;
  const slotIds = idsOf(entry.track.get("clip_slots"));
  for (let i = slotIds.length - 1; i >= 0; i--) {
    const slot = new LiveAPI(`id ${slotIds[i]}`);
    if (hasClip(slot)) return slot;
  }
  return null;
}

function hasClip(slot) {
  return Boolean(slot && slot.get("has_clip")[0]);
}

/**
 * With Automation Arm on, Live records changes to the looper device made while
 * recording into the take as clip automation, and the loop would replay them on
 * every pass (a REC that starts a new take, a playback mode that switches on
 * its own). The looper's buttons and settings are never clip automation, so
 * their envelopes are removed from every take; other devices' are kept.
 */
function clearDeviceAutomation(entry) {
  if (!hasClip(entry.takeSlot) || entry.deviceParameterIds.length === 0) return;
  const clip = new LiveAPI(`${entry.takeSlot.unquotedpath} clip`);
  for (const parameterId of entry.deviceParameterIds) clip.call("clear_envelope", "id", parameterId);
  // automation_state 1 means an envelope is driving the parameter right now (e.g. the take is playing).
  const stillAutomated = entry.deviceParameterIds.filter(
    (parameterId) => new LiveAPI(`id ${parameterId}`).get("automation_state")[0] === 1
  );
  if (stillAutomated.length) log(`${entry.track.get("name")[0]}: looper automation still active after clearing the take`);
}

/** Retries of clearDeviceAutomation scheduled by RECORD_END. */
function runDueEnvelopeClears() {
  const nowMs = Date.now();
  for (const entry of liveTracks.values()) {
    if (!entry.envelopeClearsAt || entry.envelopeClearsAt[0] > nowMs) continue;
    entry.envelopeClearsAt.shift();
    if (entry.envelopeClearsAt.length === 0) entry.envelopeClearsAt = null;
    clearDeviceAutomation(entry);
  }
}

/**
 * Clips launched or stopped in Live itself (Session view) are followed: the
 * launched clip becomes the track's take, so PLAY/STOP relaunches it, and the
 * playback policy applies to it. Checked on changes of playing_slot_index.
 */
function followClipLaunches(nowMs) {
  if (nowMs - lastFollowCheckMs < FOLLOW_CHECK_INTERVAL_MS) return;
  lastFollowCheckMs = nowMs;
  for (const [id, entry] of liveTracks) {
    const index = entry.track.get("playing_slot_index")[0];
    if (index === entry.lastPlayingIndex) continue;
    entry.lastPlayingIndex = index;
    if (!looper.hasTrack(id)) continue;
    const { state } = looper.snapshot(id);
    if (state === core.TrackState.RECORD_QUEUED || state === core.TrackState.RECORDING) continue;
    if (index < 0) {
      if (state === core.TrackState.PLAYING) {
        looper.followStop(id);
        log(`${trackName(id)}: stopped in Live`);
      }
      continue;
    }
    const slotId = idsOf(entry.track.get("clip_slots"))[index];
    const ours = entry.takeSlot && Number(entry.takeSlot.id) === Number(slotId);
    if (ours && (state === core.TrackState.PLAY_QUEUED || state === core.TrackState.PLAYING)) continue;
    const slot = new LiveAPI(`id ${slotId}`);
    entry.takeSlot = slot;
    looper.followLaunch(id, songTime(), new LiveAPI(`${slot.unquotedpath} clip`).get("length")[0]);
    logAction({ type: "launched in Live", trackId: id }, slot);
  }
}

/** Disarms (if set to), loops and cleans the take once Live has stopped recording it. */
function finishTake(entry) {
  if (hasClip(entry.takeSlot)) {
    const clip = new LiveAPI(`${entry.takeSlot.unquotedpath} clip`);
    if (clip.get("is_recording")[0]) return;
    ensureLooping(entry.takeSlot);
    clearDeviceAutomation(entry);
  }
  if (disarmAfterRecord) entry.track.set("arm", 0);
  entry.finishTakePending = false;
}

/** Takes always loop, however the recording ended. */
function ensureLooping(slot) {
  if (!hasClip(slot)) return;
  const clip = new LiveAPI(`${slot.unquotedpath} clip`);
  if (!clip.get("looping")[0]) clip.set("looping", 1);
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

/**
 * Copies time signature and launch quantization from Live. Returns false while
 * the Live set is not reachable (e.g. while it loads), so the tick is skipped.
 */
function syncSongSettings() {
  const numerator = song.get("signature_numerator")[0];
  const denominator = song.get("signature_denominator")[0];
  const quantization = song.get("clip_trigger_quantization")[0];
  if (numerator === undefined || denominator === undefined || quantization === undefined) return false;
  looper.setSignature(numerator, denominator);
  looper.setQuantization(quantization);
  return true;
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

function runTrackCommand(trackId, name, command) {
  const id = String(trackId);
  if (!looper.hasTrack(id) || !ensurePlaying()) return;
  const before = looper.snapshot(id).state;
  const applied = command(id, songTime());
  log(`${trackName(id)}: ${name} in state ${before}${applied === false ? " (ignored)" : ""}`);
}

/** One line per command and Live action in the Max Console, to follow what the looper did. */
function log(text) {
  post(`Open Looper: ${text}\n`);
}

/** "Bass: play (slot 3)": the clip slot the action used, or "none". */
function logAction(action, slot) {
  const index = slot ? /clip_slots (\d+)/.exec(slot.unquotedpath) : null;
  const where = slot === undefined ? "" : ` (slot ${index ? Number(index[1]) + 1 : "none"})`;
  log(`${trackName(action.trackId)}: ${action.type}${where}`);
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

/** A snapshot with its times relative to bar 1 of the plan, as the track displays expect them. */
function planSnapshot(snapshot) {
  const planTime = (beat) => (beat === null ? null : beat - looper.origin);
  return Object.assign({}, snapshot, {
    takeStart: planTime(snapshot.takeStart),
    nextEventAt: planTime(snapshot.nextEventAt),
  });
}

/**
 * Fills the track overview on the device: a row per track, in Live's track
 * order, with its state and settings. Only cells whose text changed are set.
 * `now` is null while the transport is stopped.
 */
function updateOverview(nowMs, now) {
  if (nowMs - lastOverviewMs < OVERVIEW_INTERVAL_MS) return;
  lastOverviewMs = nowMs;
  const order = idsOf(song.get("tracks")).map(String);
  const position = (id) => (order.includes(id) ? order.indexOf(id) : order.length);
  const ids = Array.from(liveTracks.keys())
    .filter((id) => looper.hasTrack(id))
    .sort((a, b) => position(a) - position(b));
  const barLength = core.beatsPerBar(looper.signature);
  const playing = now !== null;
  const rows = ids.map((id) => {
    const snapshot = playing ? planSnapshot(looper.snapshot(id)) : null;
    return core.overviewRow(looper.tracks.get(id).settings, snapshot, playing, playing ? now - looper.origin : 0, barLength);
  });
  core.overviewCells(rows).forEach((row, rowIndex) =>
    row.forEach((text, column) => {
      const name = core.overviewCellName(rowIndex, column);
      if (overviewTexts.get(name) === text) return;
      const box = devicePatcher.getnamed(name);
      if (!box) return;
      overviewTexts.set(name, text);
      // A comment keeps its previous text if "set" has no arguments.
      box.message("set", text === "" ? " " : text);
    })
  );
}

/**
 * state <trackId> <state> <takeStart> <takeLength> <nextEventAt>
 * time <now> <barLength>
 * Times are in beats relative to bar 1 of the plan; "none" when not set.
 */
function broadcast(now) {
  const planTime = (beat) => (beat === null ? "none" : beat - looper.origin);
  for (const snapshot of looper.snapshots()) {
    const serialized = JSON.stringify(snapshot);
    if (lastSnapshots.get(snapshot.id) === serialized) continue;
    lastSnapshots.set(snapshot.id, serialized);
    outlet(OUTLET_TRACKS, [
      "state",
      snapshot.id,
      snapshot.state,
      planTime(snapshot.takeStart),
      snapshot.takeLength === null ? "none" : snapshot.takeLength,
      planTime(snapshot.nextEventAt),
    ]);
  }
  const barLength = core.beatsPerBar(looper.signature);
  outlet(OUTLET_TRACKS, ["time", planTime(now), barLength]);
  status(`${describePosition(planTime(now))} | Launch ${core.QUANTIZATIONS[looper.quantization].name} | ${liveTracks.size} tracks`);
}

/** Plan position as "Bar 3.2"; before bar 1 (play started mid-bar), the wait for it. */
function describePosition(planBeat) {
  if (planBeat < 0) return "Starts on next bar";
  const bar = core.beatToBar(planBeat, looper.signature);
  const beat = Math.floor(planBeat - core.barToBeat(bar, looper.signature)) + 1;
  return `Bar ${bar}.${beat}`;
}

function status(text) {
  outlet(OUTLET_STATUS, "set", text);
}

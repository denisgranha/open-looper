/**
 * Open Looper track device ([v8] entry point).
 *
 * Lightweight per-track device: registers its Live track and settings with
 * the master, forwards its buttons as commands and displays the track state
 * broadcast by the master.
 */

autowatch = 1;
inlets = 1;
outlets = 2;

const OUTLET_MASTER = 0;
const OUTLET_DISPLAY = 1;

const core = require("ol_core");

/** Settings backed by menus, which send an index instead of a value. */
const ENUM_SETTINGS = {
  startMode: core.START_MODES,
  playbackMode: core.PLAYBACK_MODES,
};

let trackId = null;
let trackApi = null;
const settings = Object.assign({}, core.DEFAULT_TRACK_SETTINGS);
let lastState = null;

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

function init() {
  trackApi = new LiveAPI(onTrackChanged, "this_device canonical_parent");
  trackApi.property = "name";
  trackId = String(trackApi.id);
  settings.name = trackApi.get("name")[0];
  for (const key of Object.keys(core.DEFAULT_TRACK_SETTINGS)) {
    const box = this.patcher.getnamed(key);
    if (box) applySetting(key, box.getvalueof());
  }
  register();
}

function notifydeleted() {
  if (trackId !== null) outlet(OUTLET_MASTER, "unregister", trackId);
}

function onTrackChanged(args) {
  if (args[0] !== "name" || trackId === null) return;
  settings.name = args[1];
  register();
}

// ---------------------------------------------------------------------------
// UI
// ---------------------------------------------------------------------------

/** setting <key> <value>: sent by the parameter objects of the device. */
function setting(key, value) {
  applySetting(key, value);
  register();
}

function rec() {
  sendCommand("rec");
}

function playstop() {
  sendCommand("playstop");
}

function stop() {
  sendCommand("stop");
}

function mute() {
  sendCommand("mute");
}

// ---------------------------------------------------------------------------
// Messages from the master
// ---------------------------------------------------------------------------

/** The master (re)loaded and asks every track to register. */
function hello() {
  register();
}

function state(id, trackState, muted, takeStart, takeLength, nextEventAt) {
  if (String(id) !== trackId) return;
  lastState = { state: trackState, muted: Boolean(muted), takeStart, takeLength, nextEventAt };
}

function time(now, barLength) {
  if (lastState) outlet(OUTLET_DISPLAY, "set", describe(lastState, now, barLength));
}

// ---------------------------------------------------------------------------
// Helpers
// ---------------------------------------------------------------------------

function applySetting(key, value) {
  if (!(key in core.DEFAULT_TRACK_SETTINGS)) {
    post(`Open Looper: unknown setting ${key}\n`);
    return;
  }
  const raw = Array.isArray(value) ? value[0] : value;
  settings[key] = ENUM_SETTINGS[key] ? ENUM_SETTINGS[key][raw] : Math.round(raw);
}

function register() {
  if (trackId === null) return;
  const message = ["register", trackId];
  for (const [key, value] of Object.entries(settings)) message.push(key, value);
  outlet(OUTLET_MASTER, message);
}

function sendCommand(command) {
  if (trackId !== null) outlet(OUTLET_MASTER, command, trackId);
}

/** Human readable state, e.g. "REC 3/8" or "QUEUED bar 5". */
function describe(snapshot, now, barLength) {
  const toBar = (beat) => Math.floor(beat / barLength + 1e-9) + 1;
  const loopBar = () => {
    const elapsed = Math.floor((now - snapshot.takeStart) / barLength) % (snapshot.takeLength / barLength);
    return `${elapsed + 1}/${snapshot.takeLength / barLength}`;
  };
  const labels = {
    [core.TrackState.EMPTY]: () => (settings.startMode === "bar" ? `WAIT bar ${settings.startBar}` : `READY #${settings.order}`),
    [core.TrackState.RECORD_QUEUED]: () => `QUEUED bar ${toBar(snapshot.takeStart)}`,
    [core.TrackState.RECORDING]: () => `REC ${loopBar()}`,
    [core.TrackState.PLAYING]: () => `PLAY ${loopBar()}`,
    [core.TrackState.STOP_QUEUED]: () => `STOP bar ${toBar(snapshot.nextEventAt)}`,
    [core.TrackState.STOPPED]: () => "STOPPED",
    [core.TrackState.PLAY_QUEUED]: () => `PLAY bar ${toBar(snapshot.nextEventAt)}`,
  };
  const label = labels[snapshot.state] ? labels[snapshot.state]() : snapshot.state;
  return snapshot.muted ? `${label} (MUTED)` : label;
}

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

/** Settings backed by menus and toggles, which send an index instead of a value. */
const ENUM_SETTINGS = {
  recordMode: core.RECORD_MODES,
  startMode: core.START_MODES,
  playbackMode: core.PLAYBACK_MODES,
};

let trackId = null;
let trackApi = null;
let devicePatcher = null;
/** Command -> LiveAPI of its button parameter (rec, playstop). */
let buttonParameters = {};
/** Live ids of this device's parameters, sent to the master (see findDeviceParameterIds). */
let deviceParameterIds = [];
const settings = Object.assign({}, core.DEFAULT_TRACK_SETTINGS);
let lastState = null;
/** Whether a master has accepted this track's registration. */
let connected = false;
/** Whether the playback settings are greyed out (see updateLocks). */
let playbackLocked = false;
/** The REC and PLAY/STOP icons: shown, lit on a press, blinking while their command waits. */
const icons = new core.ButtonIcons((name) => (devicePatcher ? devicePatcher.getnamed(name) : null));
/** Plan position in beats from the last "time" message; null with the transport stopped. */
let planBeat = null;
/** Button -> Date.now() until which its press flash lasts. */
const flashUntil = { rec: 0, playstop: 0 };
/** Ends a press flash while no "time" messages arrive (transport stopped). */
const flashEnd = new Task(updateIcons);

// ---------------------------------------------------------------------------
// Lifecycle
// ---------------------------------------------------------------------------

function init() {
  devicePatcher = this.patcher;
  post(`Open Looper Track ${core.BUILD}\n`);
  trackApi = new LiveAPI(onTrackChanged, "this_device canonical_parent");
  trackApi.property = "name";
  trackId = String(trackApi.id);
  settings.name = trackApi.get("name")[0];
  buttonParameters = findButtonParameters();
  deviceParameterIds = findDeviceParameterIds();
  for (const key of Object.keys(core.DEFAULT_TRACK_SETTINGS)) {
    const box = this.patcher.getnamed(key);
    if (box) applySetting(key, box.getvalueof());
  }
  updateLayout();
  updateIcons();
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
  updateLayout();
  register();
  showPlan();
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


// ---------------------------------------------------------------------------
// Messages from the master
// ---------------------------------------------------------------------------

/** The master (re)loaded and asks every track to register. */
function hello() {
  register();
}

/** The master accepted a registration. */
function registered(id) {
  if (String(id) !== trackId) return;
  connected = true;
  showPlan();
}

/** The transport stopped: the next play starts the plan again. */
function stopped() {
  lastState = null;
  planBeat = null;
  showPlan();
  updateLocks();
  updateIcons();
}

/**
 * Live's Back to Arrangement was pressed: a track that records by itself at a
 * bar switches to manual start (REC), so it does not record over the Arrangement.
 */
function manualstart(id) {
  if (String(id) !== trackId || !devicePatcher) return;
  const box = devicePatcher.getnamed("startMode");
  if (box) box.setvalueof(core.START_MODES.indexOf("manual"));
}

/** The master device was removed. */
function bye() {
  connected = false;
  lastState = null;
  planBeat = null;
  outlet(OUTLET_DISPLAY, "set", "Waiting for master...");
  updateLocks();
  updateIcons();
}

function state(id, trackState, takeStart, takeLength, nextEventAt) {
  if (String(id) !== trackId) return;
  const orNull = (value) => (value === "none" ? null : value);
  lastState = {
    state: trackState,
    takeStart: orNull(takeStart),
    takeLength: orNull(takeLength),
    nextEventAt: orNull(nextEventAt),
  };
  updateLocks();
  updateIcons();
}

/**
 * While the playback settings cannot change (core.PLAYBACK_LOCKED_STATES),
 * their controls are replaced by a read-only summary.
 */
function updateLocks() {
  const locked = Boolean(lastState) && core.PLAYBACK_LOCKED_STATES.includes(lastState.state);
  if (locked === playbackLocked) return;
  playbackLocked = locked;
  updateLayout();
}

/**
 * REC and PLAY/STOP icons. PLAY/STOP shows stop while a press would stop the
 * track (or a stop is queued) and play otherwise. An icon is lit for a moment
 * after each press, and blinks in time with the beat while its command waits
 * for the launch boundary.
 */
function updateIcons() {
  const nowMs = Date.now();
  const pending = core.trackPendingButtons(lastState, settings);
  const state = lastState ? lastState.state : null;
  icons.show("rec", ["record"], "record", core.iconLit(pending.rec, planBeat, flashUntil.rec > nowMs));
  icons.show("playstop", ["play", "stop"], core.playStopIcon(state), core.iconLit(pending.playstop, planBeat, flashUntil.playstop > nowMs));
}

/** Lights a button's icon for a moment, as feedback that it was pressed. */
function flash(button) {
  flashUntil[button] = Date.now() + core.ICON_FLASH_MS;
  updateIcons();
  flashEnd.schedule(core.ICON_FLASH_MS + 10);
}

function time(now, barLength) {
  planBeat = now;
  if (lastState) outlet(OUTLET_DISPLAY, "set", core.describeTrack(lastState, settings, now, barLength));
  updateIcons();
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

/** Shows only the settings that apply to the current modes (core.CONDITIONAL_SETTINGS). */
function updateLayout() {
  if (!devicePatcher) return;
  const setHidden = (name, hidden) => {
    const box = devicePatcher.getnamed(name);
    if (box) box.hidden = hidden;
  };
  for (const key of new Set([...Object.keys(core.CONDITIONAL_SETTINGS), ...core.PLAYBACK_SETTINGS])) {
    const locked = playbackLocked && core.PLAYBACK_SETTINGS.includes(key);
    const hidden = locked || !core.settingApplies(key, settings);
    setHidden(key, hidden);
    setHidden(`${key}Label`, hidden);
  }
  const summary = devicePatcher.getnamed("playbackSummary");
  if (summary) {
    summary.message("set", core.describePlayback(settings));
    summary.hidden = !playbackLocked;
  }
}

/** While the transport is stopped, shows what this track will do on play. */
function showPlan() {
  if (connected && !lastState) outlet(OUTLET_DISPLAY, "set", core.describePlan(settings));
}

function register() {
  if (trackId === null) return;
  const message = ["register", trackId];
  for (const [key, value] of Object.entries(settings)) message.push(key, value);
  outlet(OUTLET_MASTER, message);
  outlet(OUTLET_MASTER, ["parameters", trackId, ...deviceParameterIds]);
}

/**
 * Every parameter of this device but "Device On": buttons and settings. None of
 * them is meant as clip automation, so the master removes their envelopes from takes.
 */
function findDeviceParameterIds() {
  const list = new LiveAPI("this_device").get("parameters");
  const ids = [];
  for (let i = 0; i + 1 < list.length; i += 2) {
    if (list[i] !== "id") continue;
    if (new LiveAPI(`id ${list[i + 1]}`).get("name")[0] !== "Device On") ids.push(list[i + 1]);
  }
  return ids;
}

/** The REC and PLAY/STOP parameters, found by name among this device's parameters. */
function findButtonParameters() {
  const commandsByName = {};
  for (const [command, name] of Object.entries(core.TRACK_BUTTONS)) commandsByName[name] = command;
  const list = new LiveAPI("this_device").get("parameters");
  const found = {};
  for (let i = 0; i + 1 < list.length; i += 2) {
    if (list[i] !== "id") continue;
    const parameter = new LiveAPI(`id ${list[i + 1]}`);
    const command = commandsByName[parameter.get("name")[0]];
    if (command) found[command] = parameter;
  }
  const missing = Object.keys(core.TRACK_BUTTONS).filter((command) => !found[command]);
  if (missing.length) post(`Open Looper: button parameters not found: ${missing.join(", ")}\n`);
  return found;
}

/** States in which one of this track's takes is playing, so its automation can replay. */
const PLAYING_STATES = [core.TrackState.PLAYING, core.TrackState.STOP_QUEUED];

/**
 * A press replayed by clip automation is not the player's: a loop must never
 * press a button. It can only happen while a take plays, and then
 * DeviceParameter.automation_state is 1 (automation active). While recording
 * the state is 1 too, because Live is writing the envelope of the press being
 * made, so presses are only filtered while playing.
 */
function fromAutomation(command) {
  if (!lastState || !PLAYING_STATES.includes(lastState.state)) return false;
  const parameter = buttonParameters[command];
  return Boolean(parameter) && parameter.get("automation_state")[0] === 1;
}

function sendCommand(command) {
  if (trackId === null) return;
  if (fromAutomation(command)) {
    post(`Open Looper: ${settings.name}: ${command} ignored, it came from clip automation\n`);
    return;
  }
  if (command in flashUntil) flash(command);
  outlet(OUTLET_MASTER, command, trackId);
}

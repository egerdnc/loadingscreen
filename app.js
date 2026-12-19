(function () {
  "use strict";

  function byId(id) {
    return document.getElementById(id);
  }

  var demo = /[?&]demo(?:=1)?(?:&|$)/.test(window.location.search);
  var line = byId("line");
  var length = line.getTotalLength();
  var position = byId("position");
  var distance = byId("distance");
  var pct = byId("pct");
  var music = byId("bgm");
  var reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  var DOWNLOAD_CEILING = 68;
  var DEFAULT_TAIL = 42000;
  var MUSIC_VOLUME = 0.07;
  var volume = 1;

  var MUSIC = [
    "assets/background.mp3",
    "assets/godspeed.mp3",
    "assets/goteberg.mp3",
    "assets/scum.mp3",
    "assets/Bones.mp3",
    "assets/precipice.mp3"
  ];

  var phrases = {
    connecting: "Connecting to the server",
    files: "Downloading files",
    addons: "Mounting add-ons",
    ready: "Add-ons ready",
    server: "Reading server details",
    sending: "Sending player details",
    accepted: "Player details accepted",
    map: "Preparing the map",
    lua: "Starting the game mode",
    joining: "Joining the server",
    arrived: "Arrived at City 24",
    time: "Estimated time left"
  };

  var milestones = [
    ["workshop complete", "ready", 70],
    ["workshop", "addons", 5],
    ["mounting", "addons", 70],
    ["retrieving server info", "server", 74],
    ["receiving server info", "server", 76],
    ["connecting to server", "connecting", 0],
    ["sending client info", "sending", 82],
    ["client info sent", "accepted", 86],
    ["receiving client info", "accepted", 86],
    ["precach", "map", 90],
    ["starting lua", "lua", 94],
    ["spawn", "joining", 98]
  ];

  var statusKey = "connecting";
  var target = 0;
  var shown = 0;
  var frame = 0;
  var lastFrame;
  var state = {
    filesStart: 0,
    filesTotal: 0,
    filesDone: 0,
    needed: null,
    dlDoneAt: 0,
    dlFrom: 0,
    etaEnd: 0,
    etaAt: 0
  };

  var rate = { at: 0, done: 0, perMs: 0 };

  function readJSON(key, fallback) {
    if (demo) return fallback;
    try {
      var raw = window.localStorage.getItem(key);
      return raw ? JSON.parse(raw) : fallback;
    } catch (e) {
      return fallback;
    }
  }

  function writeJSON(key, value) {
    if (demo) return;
    try {
      window.localStorage.setItem(key, JSON.stringify(value));
    } catch (e) {}
  }

  var tails = readJSON("sing.tails", []);
  tails = Array.isArray(tails) ? tails.filter(function (ms) {
    return typeof ms === "number" && ms > 3000 && ms < 600000;
  }).slice(-5) : [];

  function recordTail() {
    var tail = Date.now() - state.dlDoneAt;
    if (!state.dlDoneAt || tail <= 3000 || tail >= 600000) return;
    tails.push(tail);
    tails = tails.slice(-5);
    writeJSON("sing.tails", tails);
  }

  function tailEstimate() {
    if (!tails.length) return DEFAULT_TAIL;
    var sorted = tails.slice().sort(function (a, b) { return a - b; });
    return sorted[Math.floor(sorted.length / 2)];
  }

  function updateEta() {
    var seconds = etaSeconds();
    var text = "";
    if (seconds && seconds >= 1 && target < 98) {
      var total = Math.round(seconds);
      var s = total % 60;
      text = phrases.time + " " + Math.floor(total / 60) + ":" + (s < 10 ? "0" : "") + s;
    }
    if (byId("eta").textContent !== text) byId("eta").textContent = text;
    if (statusKey === "addons" && !state.dlDoneAt && target < DOWNLOAD_CEILING) {
      progress("addons", target + (DOWNLOAD_CEILING - target) * 0.012);
    }
  }

  function markDownloadDone(from) {
    if (state.dlDoneAt) return;
    state.dlDoneAt = Date.now();
    state.dlFrom = from;
    state.etaEnd = 0;
  }

  function noteRate(done) {
    var now = Date.now();
    if (!rate.at) {
      rate.at = now;
      rate.done = done;
      return;
    }
    if (done <= rate.done) return;
    var dt = now - rate.at;
    if (dt < 150) return;
    var inst = (done - rate.done) / dt;
    rate.perMs = rate.perMs ? rate.perMs * 0.8 + inst * 0.2 : inst;
    rate.at = now;
    rate.done = done;
  }

  function etaSeconds() {
    var tail = demo ? 10000 : tailEstimate();
    if (state.dlDoneAt) {
      var now = Date.now();
      if (!state.etaEnd) {
        state.etaEnd = state.dlDoneAt + tail;
        state.etaAt = target;
      }
      if (target > state.etaAt) {
        state.etaAt = target;
        if (state.etaEnd - now < 1000) state.etaEnd = now + tail * (98 - target) / Math.max(98 - state.dlFrom, 1);
      }
      return Math.max(state.etaEnd - now, 1000) / 1000;
    }
    if (state.filesTotal > 0 && rate.perMs > 0) {
      var remaining = Math.max(0, state.filesTotal - state.filesDone);
      return (remaining / rate.perMs + tail) / 1000;
    }
    return null;
  }

  function draw() {
    var value = Math.floor(shown);
    var label = value + "%";
    if (pct.textContent !== label) {
      pct.textContent = label;
      pct.setAttribute("aria-valuenow", value);
    }
    var along = length * shown / 100;
    var point = line.getPointAtLength(along);
    distance.style.strokeDasharray = along + " " + length;
    position.setAttribute("transform", "translate(" + point.x + " " + point.y + ")");
  }

  function advance(now) {
    var dt = Math.max(0, now - lastFrame);
    lastFrame = now;
    shown += (target - shown) * (1 - Math.exp(-dt / 260));
    if (target - shown < 0.05 || reduced.matches) shown = target;
    draw();
    frame = shown < target ? window.requestAnimationFrame(advance) : 0;
  }

  function progress(key, value) {
    if (statusKey !== key) {
      statusKey = key;
      byId("status").textContent = phrases[key];
    }
    target = Math.max(target, value);
    if (!frame && shown < target) {
      lastFrame = performance.now();
      frame = window.requestAnimationFrame(advance);
    }
  }

  window.GameDetails = function (server, url, map, slots, steamID, mode, musicVolume) {
    if (musicVolume != null && isFinite(musicVolume)) {
      volume = Math.min(1, Math.max(0, Number(musicVolume)));
      music.volume = MUSIC_VOLUME * volume;
    }
    if (!music.src) playTrack();
  };

  function beginDownload() {
    if (state.dlDoneAt) {
      state.filesStart = target;
      state.filesDone = 0;
      state.dlDoneAt = 0;
      rate = { at: 0, done: 0, perMs: 0 };
      byId("eta").textContent = "";
    }
    progress("files", target);
  }

  window.SetFilesTotal = function (total) {
    var n = parseInt(total, 10);
    if (!(n > 0) || n === state.filesTotal) return;
    state.filesTotal = n;
    state.filesDone = 0;
    rate = { at: 0, done: 0, perMs: 0 };
    if (state.needed !== null) window.SetFilesNeeded(state.needed);
  };

  window.SetFilesNeeded = function (needed) {
    var n = parseInt(needed, 10);
    if (!(n >= 0) || target >= 82) return;
    if (!state.filesTotal) {
      state.needed = n;
      return;
    }
    state.needed = null;
    if (n > state.filesTotal || (n === 0 && state.dlDoneAt)) return;
    if (n > 0) beginDownload();
    state.filesDone = Math.max(state.filesDone, state.filesTotal - n);
    noteRate(state.filesDone);
    var end = state.filesStart ? 80 : DOWNLOAD_CEILING;
    if (n === 0) markDownloadDone(end);
    var fraction = state.filesDone / state.filesTotal;
    progress(n === 0 ? "addons" : "files", state.filesStart + (end - state.filesStart) * fraction);
  };

  window.DownloadingFile = function () {
    if (target < 82) beginDownload();
  };

  window.SetStatusChanged = function (status) {
    var raw = String(status || "").toLowerCase();
    for (var i = 0; i < milestones.length; i++) {
      var step = milestones[i];
      if (raw.indexOf(step[0]) === -1) continue;
      var value = step[1] === "server" && !state.dlDoneAt ? 5 : step[2];
      if (value >= 70 && value >= target) markDownloadDone(value);
      if (step[1] === "joining" && statusKey !== "joining") recordTail();
      if (value >= target) progress(step[1], value);
      break;
    }
  };

  function playTrack() {
    if (!volume || demo) return;
    var choices = MUSIC.filter(function (path) { return music.src.indexOf(path) === -1; });
    music.src = choices[Math.floor(Math.random() * choices.length)];
    music.volume = 0;
    var playing = music.play();
    if (playing) playing.catch(function () {});
  }

  music.onplaying = function () {
    var start = Date.now();
    var fade = window.setInterval(function () {
      var k = Math.min(1, (Date.now() - start) / 2600);
      music.volume = MUSIC_VOLUME * volume * k;
      if (k >= 1 || music.paused) window.clearInterval(fade);
    }, 100);
  };
  music.onended = playTrack;

  function runDemo() {
    [
      [0, "Retrieving server info"],
      [600, "Mounting Workshop Addons"],
      [12600, "Workshop Complete!"],
      [16800, "Sending client info"],
      [18600, "Client info sent!"],
      [20400, "Precaching models"],
      [23000, "Starting Lua..."],
      [25600, "Spawning"]
    ].forEach(function (step) {
      window.setTimeout(function () { window.SetStatusChanged(step[1]); }, step[0]);
    });
    window.setTimeout(function () {
      var left = 30;
      window.SetFilesTotal(left);
      var download = window.setInterval(function () {
        left -= 2;
        window.SetFilesNeeded(left);
        if (left <= 0) window.clearInterval(download);
      }, 220);
    }, 13200);
    window.setTimeout(function () { progress("arrived", 100); }, 27200);
  }

  window.setInterval(updateEta, 1000);
  if (demo) runDemo();
})();

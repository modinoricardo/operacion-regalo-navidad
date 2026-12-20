// Dos valses en 6/8. Cada compás contiene un acorde y seis corcheas.
// Los ceros dejan respirar la melodía. Las alturas son números de nota MIDI.
const village = [
  [[50, 57, 66], [69, 0, 66, 64, 62, 0]],
  [[47, 54, 62], [66, 0, 69, 71, 0, 0]],
  [[43, 50, 59], [74, 0, 71, 69, 67, 0]],
  [[45, 52, 61], [64, 0, 0, 0, 61, 64]],
  [[50, 57, 66], [66, 0, 64, 62, 0, 69]],
  [[42, 49, 57], [73, 0, 69, 66, 0, 0]],
  [[43, 50, 59], [67, 69, 71, 74, 0, 0]],
  [[45, 52, 61], [73, 0, 0, 69, 0, 64]],
  [[47, 54, 62], [66, 0, 69, 71, 0, 74]],
  [[42, 49, 57], [73, 0, 69, 66, 0, 0]],
  [[43, 50, 59], [62, 0, 67, 71, 69, 0]],
  [[50, 57, 66], [66, 0, 0, 0, 0, 0]],
  [[40, 47, 55], [64, 0, 66, 67, 0, 71]],
  [[45, 52, 61], [69, 0, 67, 64, 0, 61]],
  [[50, 57, 66], [62, 0, 0, 66, 0, 0]],
  [[45, 52, 62], [64, 0, 0, 0, 0, 0]]
];
const winter = [
  [[43, 50, 59], [71, 0, 0, 69, 0, 67]],
  [[50, 57, 66], [66, 0, 0, 0, 62, 0]],
  [[47, 54, 62], [69, 0, 0, 66, 0, 0]],
  [[45, 52, 61], [64, 0, 0, 0, 0, 0]],
  [[43, 50, 59], [62, 0, 67, 71, 0, 0]],
  [[42, 49, 57], [69, 0, 0, 73, 0, 0]],
  [[40, 47, 55], [71, 0, 0, 67, 0, 64]],
  [[45, 52, 61], [69, 0, 0, 0, 0, 0]],
  [[43, 50, 59], [74, 0, 0, 71, 0, 0]],
  [[50, 57, 66], [69, 0, 0, 0, 66, 0]],
  [[45, 52, 61], [64, 0, 0, 61, 0, 0]],
  [[50, 57, 66], [62, 0, 0, 0, 0, 0]]
];

// «Lo que queda». Vals original. Bajo, arpegio y melodía en seis corcheas.
const memories = [
  [[43, 55, 59, 62, 66], [71, 0, 74, 0, 78, 0]],
  [[50, 57, 62, 66, 69], [76, 0, 74, 0, 69, 0]],
  [[47, 54, 59, 62, 66], [71, 0, 74, 0, 0, 69]],
  [[45, 57, 61, 64, 69], [73, 0, 0, 0, 0, 0]],
  [[43, 55, 59, 62, 66], [71, 0, 74, 0, 78, 0]],
  [[42, 54, 57, 62, 66], [81, 0, 0, 78, 76, 0]],
  [[40, 52, 55, 59, 66], [74, 0, 71, 0, 67, 0]],
  [[45, 57, 61, 64, 67], [69, 0, 0, 0, 0, 0]],
  [[50, 57, 62, 66, 69], [78, 0, 81, 0, 83, 0]],
  [[49, 57, 61, 64, 69], [81, 0, 76, 0, 73, 0]],
  [[47, 54, 59, 62, 66], [74, 0, 78, 0, 81, 0]],
  [[42, 54, 57, 61, 64], [80, 0, 0, 76, 73, 0]],
  [[43, 55, 59, 62, 66], [74, 0, 78, 0, 83, 0]],
  [[38, 50, 57, 62, 66], [81, 0, 78, 0, 74, 0]],
  [[40, 52, 55, 59, 64], [76, 0, 74, 0, 71, 0]],
  [[45, 55, 57, 61, 64], [73, 0, 0, 0, 0, 0]],
  [[47, 54, 59, 62, 66], [74, 0, 0, 78, 76, 0]],
  [[42, 54, 57, 62, 66], [74, 0, 0, 69, 0, 0]],
  [[43, 55, 59, 62, 66], [71, 0, 74, 0, 78, 0]],
  [[38, 50, 57, 62, 66], [76, 0, 74, 0, 0, 0]],
  [[40, 52, 55, 59, 66], [71, 0, 74, 0, 67, 0]],
  [[45, 57, 61, 64, 67], [69, 0, 73, 0, 76, 0]],
  [[50, 57, 62, 66, 69], [74, 0, 0, 0, 69, 0]],
  [[50, 57, 62, 66, 64], [66, 0, 0, 0, 0, 0]]
];
const crossfadeSeconds = 2.4;
const memoriesBeat = 60 / 76 / 2;
const memoriesVolume = .76;

let context, pulse, timer, track, output;
let memoriesOutput, memoriesTimer;
let gameTrack;
let musicScene = 'village';
let tick = 0, next = 0;

function note(pitch, time, length, volume, wave, bus, attack = .035) {
  const osc = context.createOscillator();
  const env = context.createGain();
  if (wave === 'pulse') osc.setPeriodicWave(pulse);
  else osc.type = wave;
  osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(volume, time + Math.min(attack, length / 8));
  env.gain.exponentialRampToValueAtTime(.0001, time + length);
  osc.connect(env).connect(bus);
  osc.start(time);
  osc.stop(time + length + .01);
}

function schedule() {
  if (context.state !== 'running') return;
  const now = context.currentTime;
  const calm = track === winter;
  const beat = calm ? .415 : .245;
  next = Math.max(next, now);
  while (next < now + .18) {
    const [chord, melody] = track[Math.floor(tick / 6) % track.length];
    const i = tick % 6;
    if (i === 0) note(chord[0], next, beat * 5, .065, 'sine', output);
    if (i !== 0 && i !== 5) {
      note(chord[[0, 1, 2, 1, 2][i]], next, beat * 2, .029, 'triangle', output);
    }
    if (melody[i]) {
      note(melody[i], next, beat * 3, .054, calm ? 'triangle' : 'pulse', output);
      note(melody[i] + 12, next, beat * 1.65, .009, 'sine', output);
    }
    next += beat;
    tick++;
  }
}

function fadeOut() {
  clearInterval(timer);
  if (!output) return;
  const now = context.currentTime;
  if (memoriesOutput) holdGain(output.gain, now);
  else output.gain.cancelScheduledValues(now);
  output.gain.setTargetAtTime(0, now, .11);
  output = null;
  track = null;
}

function play(score) {
  if (!context || (score === track && !memoriesOutput)) return;
  stopMemories();
  fadeOut();
  track = score;
  output = context.createGain();
  output.connect(context.destination);
  output.gain.value = 0;
  output.gain.setTargetAtTime(.85, context.currentTime, .35);
  tick = 0;
  next = context.currentTime + .12;
  timer = setInterval(schedule, 90);
  schedule();
}

function holdGain(gain, time) {
  if (typeof gain.cancelAndHoldAtTime === 'function') {
    gain.cancelAndHoldAtTime(time);
  } else {
    const level = gain.value;
    gain.cancelScheduledValues(time);
    gain.setValueAtTime(level, time);
  }
}

function stopMemories() {
  if (!memoriesOutput) return;
  const bus = memoriesOutput;
  memoriesOutput = null;
  clearInterval(memoriesTimer);
  const now = context.currentTime;
  holdGain(bus.gain, now);
  bus.gain.setTargetAtTime(0, now, .11);
  setTimeout(() => bus.disconnect(), 950);
}

function stopGameTrack() {
  if (!gameTrack) return;
  const { player, source, volume, loop, timer } = gameTrack;
  gameTrack = undefined;
  clearInterval(timer);
  const now = context.currentTime;
  holdGain(volume.gain, now);
  volume.gain.setTargetAtTime(0, now, .11);
  setTimeout(() => {
    player.pause();
    player.removeAttribute('src');
    player.load();
    source.disconnect();
    volume.disconnect();
    loop.disconnect();
  }, 900);
}

function startGameTrack(config) {
  const local = ['localhost', '127.0.0.1', '[::1]'].includes(location.hostname) ||
    globalThis.previewWifi === true;
  if (!local || !config?.src) return false;
  const url = new URL(config.src, document.baseURI);
  if (!url.href.startsWith(new URL('assets/', document.baseURI).href)) return false;

  const settings = { volume: .16, pauseBoost: .045,
    transitionMs: 550, loopFadeMs: 650, ...config };
  const player = new Audio(url.href);
  player.preload = 'auto';
  const source = context.createMediaElementSource(player);
  const volume = context.createGain();
  const loop = context.createGain();
  source.connect(volume).connect(loop).connect(context.destination);
  volume.gain.value = Math.max(0, Math.min(1, settings.volume));
  loop.gain.value = 0;
  let fading = false;
  const session = { player, source, volume, loop, settings };
  gameTrack = session;
  const loopFade = Math.max(.05, settings.loopFadeMs / 1000);

  function recover() {
    if (gameTrack !== session) return;
    stopGameTrack();
    if (musicScene === 'montage') playMemories();
    else play(musicScene === 'winter' ? winter : village);
  }

  function fadeIn() {
    const now = context.currentTime;
    loop.gain.cancelScheduledValues(now);
    loop.gain.setValueAtTime(0, now);
    loop.gain.linearRampToValueAtTime(1, now + loopFade);
    fading = false;
  }

  player.addEventListener('ended', () => {
    if (gameTrack !== session) return;
    player.currentTime = 0;
    player.play().then(fadeIn, recover);
  });
  player.addEventListener('error', recover);
  player.play().then(fadeIn, recover);

  session.timer = setInterval(() => {
    const now = context.currentTime;
    const remaining = player.duration - player.currentTime;
    if (!player.paused && !fading && remaining <= loopFade + .04) {
      fading = true;
      holdGain(loop.gain, now);
      loop.gain.linearRampToValueAtTime(0, now + Math.max(.01, remaining - .02));
    }
  }, 40);
  return true;
}

function shapeGameTrack(mode) {
  if (!gameTrack || gameTrack.mode === mode) return;
  const { settings, volume } = gameTrack;
  const now = context.currentTime;
  const duration = Math.max(.05, settings.transitionMs / 1000);
  gameTrack.mode = mode;
  const target = settings.volume + (mode === 'highlight' || mode === 'final' ? settings.pauseBoost : 0);
  holdGain(volume.gain, now);
  volume.gain.linearRampToValueAtTime(Math.max(0, Math.min(1, target)), now + duration);
}

function playMemories() {
  if (!context || memoriesOutput || gameTrack) return;
  const now = context.currentTime;
  const previous = output;
  const end = now + crossfadeSeconds;
  if (previous) {
    holdGain(previous.gain, now);
    previous.gain.linearRampToValueAtTime(0, end);
  }
  const bus = context.createGain();
  memoriesOutput = bus;
  bus.gain.setValueAtTime(0, now);
  bus.gain.linearRampToValueAtTime(memoriesVolume, end);
  bus.connect(context.destination);
  let position = 0;
  let time = now + .05;
  function soundMemories() {
    const now = context.currentTime;
    if (context.state !== 'running') return;
    if (previous && output === previous && now >= end) {
      clearInterval(timer);
      output = null;
      track = null;
      previous.disconnect();
    }
    time = Math.max(time, now);
    while (time < now + .18) {
      const [chord, melody] = memories[Math.floor(position / 6) % memories.length];
      const i = position % 6;
      if (i === 0) {
        note(chord[0], time, 2.28, .064, 'sine', bus, .16);
        note(chord[3], time, 2.4, .024, 'sine', bus, .28);
      }
      const arp = chord[[1, 2, 3, 4, 3, 2][i]];
      note(arp, time, .77, i === 3 ? .027 : .021, 'sine', bus, .055);
      const pitch = melody[i];
      if (pitch) {
        note(pitch, time, 1.64, .077, 'sine', bus, .058);
        note(pitch, time, .48, .016, 'triangle', bus, .038);
        note(pitch, time + .18, .8, .009, 'sine', bus, .085);
      }
      time += memoriesBeat;
      position++;
    }
  }
  memoriesTimer = setInterval(soundMemories, 90);
  soundMemories();
}

export const sound = {
  start(config) {
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        context = new Audio();
        pulse = context.createPeriodicWave(
          new Float32Array(6), new Float32Array([0, 1, .06, .16, 0, .04])
        );
      }
      this.resume();
      musicScene = 'village';
      if (!startGameTrack(config)) play(village);
    } catch {
      context = null;
    }
  },
  resume() {
    if (context && context.state !== 'running') context.resume().catch(() => {});
  },
  slow() {
    musicScene = 'winter';
    if (!gameTrack) play(winter);
  },
  memories() {
    musicScene = 'montage';
    playMemories();
  },
  photo: shapeGameTrack,
  stop() {
    fadeOut();
    stopMemories();
    stopGameTrack();
  },
  effect(kind) {
    if (!context) return;
    const tones = {
      tap: [74, 81],
      wrong: [64, 60, 55],
      correct: [69, 74, 78, 81],
      proposal: [62, 66, 69, 74, 78, 81, 86]
    }[kind];
    const tap = kind === 'tap';
    tones.forEach((pitch, i) => {
      note(pitch, context.currentTime + i * (tap ? .04 : .105),
        tap ? .1 : .41, tap ? .035 : .083, kind === 'wrong' ? 'triangle' : 'pulse',
        context.destination);
    });
  }
};

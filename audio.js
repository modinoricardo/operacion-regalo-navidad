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

let context, pulse, timer, track, output;
let tick = 0, next = 0;

function note(pitch, time, length, volume, wave, bus) {
  const osc = context.createOscillator();
  const env = context.createGain();
  if (wave === 'pulse') osc.setPeriodicWave(pulse);
  else osc.type = wave;
  osc.frequency.value = 440 * 2 ** ((pitch - 69) / 12);
  env.gain.setValueAtTime(0, time);
  env.gain.linearRampToValueAtTime(volume, time + Math.min(.035, length / 8));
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
  output.gain.cancelScheduledValues(now);
  output.gain.setTargetAtTime(0, now, .11);
  output = null;
  track = null;
}

function play(score) {
  if (!context || score === track) return;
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

export const sound = {
  start() {
    try {
      if (!context) {
        const Audio = window.AudioContext || window.webkitAudioContext;
        context = new Audio();
        pulse = context.createPeriodicWave(
          new Float32Array(6), new Float32Array([0, 1, .06, .16, 0, .04])
        );
      }
      this.resume();
      play(village);
    } catch {
      context = null;
    }
  },
  resume() {
    if (context && context.state !== 'running') context.resume().catch(() => {});
  },
  slow() { play(winter); },
  stop: fadeOut,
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

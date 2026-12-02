'use strict';

function createGardenAudio() {
  let context;
  let muted = false;
  let rustle;
  const Audio = globalThis.AudioContext || globalThis.webkitAudioContext;

  function unlock() {
    if (!Audio || muted) return;
    context ??= new Audio();
    if (context.state === 'suspended') context.resume().catch(() => {});
  }

  function tone(frequency, offset, length, volume, type = 'sine', end = frequency) {
    const start = context.currentTime + offset;
    const oscillator = context.createOscillator();
    const envelope = context.createGain();
    oscillator.type = type;
    oscillator.frequency.setValueAtTime(frequency, start);
    oscillator.frequency.exponentialRampToValueAtTime(end, start + length);
    envelope.gain.setValueAtTime(0.001, start);
    envelope.gain.exponentialRampToValueAtTime(volume, start + 0.014);
    envelope.gain.exponentialRampToValueAtTime(0.001, start + length);
    oscillator.connect(envelope).connect(context.destination);
    oscillator.start(start);
    oscillator.stop(start + length + 0.01);
  }

  function playWaterRustle() {
    if (!rustle) {
      rustle = context.createBuffer(1, Math.floor(context.sampleRate * 0.39), context.sampleRate);
      const channel = rustle.getChannelData(0);
      const random = createSeededRandom(623);
      let smoothed = 0;
      for (let index = 0; index < channel.length; index++) {
        smoothed = smoothed * 0.55 + (random() * 2 - 1) * 0.45;
        channel[index] = smoothed * Math.sin(Math.PI * index / channel.length) ** 2;
      }
    }
    const source = context.createBufferSource();
    const filter = context.createBiquadFilter();
    const gain = context.createGain();
    source.buffer = rustle;
    filter.type = 'bandpass';
    filter.frequency.value = 1650;
    gain.gain.value = 0.32;
    source.connect(filter).connect(gain).connect(context.destination);
    source.start();
  }

  function play(kind) {
    if (!context || muted) return;
    if (kind === 'water' || kind === 'refill') {
      playWaterRustle();
      tone(580, 0.024, 0.16, 0.055, 'sine', 800);
    } else if (kind === 'harvest' || kind === 'sale') {
      const notes = kind === 'harvest' ? [698, 880, 1047] : [880, 1319, 1760];
      notes.forEach((note, index) => tone(note, index * 0.072, 0.35, 0.064, 'triangle'));
    } else if (kind === 'night') {
      [392, 330, 262].forEach((note, index) => tone(note, index * 0.13, 0.52, 0.063));
    } else {
      tone(kind === 'plant' ? 360 : 460, 0, 0.11, 0.067, 'triangle', 260);
    }
  }

  return { unlock, play, get muted() { return muted; }, toggle() { muted = !muted; } };
}

// Sirena y voz · Responsable: Axel
let audio = null;

// El navegador solo deja sonar audio después de un toque: se llama al pulsar "Reproducir".
export function prepararAudio() {
  try { audio = audio || new (window.AudioContext || window.webkitAudioContext)(); audio.resume(); } catch { audio = null; }
}

export function sirena() {
  if (!audio) return;
  const o = audio.createOscillator(), g = audio.createGain(), t = audio.currentTime;
  o.type = 'sawtooth'; g.gain.value = 0.06;
  for (let i = 0; i < 4; i++) {
    o.frequency.setValueAtTime(620, t + i * .8);
    o.frequency.linearRampToValueAtTime(980, t + i * .8 + .4);
    o.frequency.linearRampToValueAtTime(620, t + i * .8 + .8);
  }
  o.connect(g).connect(audio.destination); o.start(t); o.stop(t + 3.2);
}

export function hablar(txt) {
  if (!('speechSynthesis' in window)) return;
  const u = new SpeechSynthesisUtterance(txt); u.lang = 'es-EC';
  speechSynthesis.cancel(); speechSynthesis.speak(u);
}

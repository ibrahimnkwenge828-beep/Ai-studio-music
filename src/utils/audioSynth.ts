// Procedural Audio Synthesizer using Web Audio API
// Generates beautiful ambient music in real-time, feeding directly into the visualizer

export class AudioSynth {
  private audioCtx: AudioContext | null = null;
  private destNode: AudioNode | null = null;
  private isRunning = false;
  private intervals: number[] = [];
  private activeOscillators: { osc: OscillatorNode; gain: GainNode }[] = [];

  // Chord notes (frequencies in Hz)
  private chords = [
    { name: 'C Major', notes: [130.81, 164.81, 196.00, 261.63, 329.63] }, // C3, E3, G3, C4, E4
    { name: 'G Major', notes: [98.00, 146.83, 196.00, 246.94, 293.66] },  // G2, D3, G3, B3, D4
    { name: 'A Minor', notes: [110.00, 146.83, 164.81, 220.00, 261.63] }, // A2, D3, E3, A3, C4
    { name: 'F Major', notes: [87.31, 130.81, 174.61, 220.00, 349.23] }   // F2, C3, F3, A3, F4
  ];

  private currentChordIndex = 0;
  private step = 0;

  constructor() {}

  start(audioCtx: AudioContext, destNode: AudioNode) {
    if (this.isRunning) return;
    this.audioCtx = audioCtx;
    this.destNode = destNode;
    this.isRunning = true;
    this.currentChordIndex = 0;
    this.step = 0;

    // Schedule chord changes (every 4 seconds)
    const chordInterval = window.setInterval(() => {
      this.currentChordIndex = (this.currentChordIndex + 1) % this.chords.length;
      this.playChordPad();
    }, 4000);

    // Schedule rapid arpeggiator notes (every 250ms)
    const arpInterval = window.setInterval(() => {
      this.playArpeggiatorStep();
      this.step = (this.step + 1) % 16;
    }, 250);

    this.intervals.push(chordInterval, arpInterval);

    // Trigger first chord and notes instantly
    this.playChordPad();
  }

  stop() {
    this.isRunning = false;
    this.intervals.forEach(id => clearInterval(id));
    this.intervals = [];

    // Stop and clear all active sound sources safely
    this.activeOscillators.forEach(({ osc, gain }) => {
      try {
        osc.stop();
        osc.disconnect();
        gain.disconnect();
      } catch (e) {
        // Silently catch errors if already stopped
      }
    });
    this.activeOscillators = [];
  }

  private playChordPad() {
    if (!this.audioCtx || !this.destNode || !this.isRunning) return;

    const chord = this.chords[this.currentChordIndex];
    const now = this.audioCtx.currentTime;

    // We play low frequencies for the warm pad
    chord.notes.slice(0, 3).forEach(freq => {
      if (!this.audioCtx || !this.destNode) return;

      const osc = this.audioCtx.createOscillator();
      const gain = this.audioCtx.createGain();

      // Soft triangle wave for ambient pads
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(freq, now);

      // Low pass filter to make it extra warm and cozy
      const filter = this.audioCtx.createBiquadFilter();
      filter.type = 'lowpass';
      filter.frequency.setValueAtTime(800, now);

      // Envelope: slow attack, long release
      gain.gain.setValueAtTime(0, now);
      gain.gain.linearRampToValueAtTime(0.08, now + 1.5); // Warm soft volume
      gain.gain.setValueAtTime(0.08, now + 3.0);
      gain.gain.exponentialRampToValueAtTime(0.0001, now + 4.5); // fade out over transition

      osc.connect(filter);
      filter.connect(gain);
      gain.connect(this.destNode);

      osc.start(now);
      osc.stop(now + 4.5);

      const record = { osc, gain };
      this.activeOscillators.push(record);

      // Clean up reference after it plays
      setTimeout(() => {
        this.activeOscillators = this.activeOscillators.filter(item => item !== record);
      }, 5000);
    });
  }

  private playArpeggiatorStep() {
    if (!this.audioCtx || !this.destNode || !this.isRunning) return;

    const chord = this.chords[this.currentChordIndex];
    const now = this.audioCtx.currentTime;

    // Play a note based on a simple rhythmic pattern
    // Steps 0, 4, 8, 12: strong beats
    // We play a random note from the chord's higher registers
    const playProbability = [true, false, true, true, false, true, false, true, true, false, true, false, true, false, true, false];
    
    if (!playProbability[this.step]) return;

    // Pick a high note from the chord
    const noteIndex = (this.step * 3 + this.currentChordIndex) % chord.notes.length;
    const baseFreq = chord.notes[noteIndex];
    // Double frequency for lead arpeggio notes
    const freq = baseFreq * 2;

    const osc = this.audioCtx.createOscillator();
    const gain = this.audioCtx.createGain();

    // Sine wave for sweet chime sound
    osc.type = 'sine';
    osc.frequency.setValueAtTime(freq, now);

    // Simple delay/echo simulation: add minor echo node!
    const delay = this.audioCtx.createDelay();
    delay.delayTime.value = 0.15; // 150ms delay
    
    const feedback = this.audioCtx.createGain();
    feedback.gain.value = 0.4; // 40% feedback

    // Hook up echo/delay line
    osc.connect(gain);
    gain.connect(this.destNode);

    // Echo pathway
    gain.connect(delay);
    delay.connect(feedback);
    feedback.connect(delay);
    delay.connect(this.destNode);

    // Note Envelope: rapid pluck
    gain.gain.setValueAtTime(0, now);
    gain.gain.linearRampToValueAtTime(0.05, now + 0.02); // fast attack
    gain.gain.exponentialRampToValueAtTime(0.0001, now + 0.6); // decaying tail

    osc.start(now);
    osc.stop(now + 0.7);

    const record = { osc, gain };
    this.activeOscillators.push(record);

    setTimeout(() => {
      this.activeOscillators = this.activeOscillators.filter(item => item !== record);
    }, 1000);
  }
}

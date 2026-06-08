// audio.js - Web Audio API Romantic Synthesizer
// Provides procedural sound effects and music to ensure offline capability and zero external audio dependencies.

class RomanticSynth {
    constructor() {
        this.ctx = null;
        this.masterGain = null;
        this.muted = false;
        
        // Loop trackers
        this.ambientInterval = null;
        this.melodyTimeout = null;
        this.currentSequences = [];
        
        // Sound frequencies
        this.notes = {
            'C3': 130.81, 'D3': 146.83, 'E3': 164.81, 'F3': 174.61, 'G3': 196.00, 'A3': 220.00, 'B3': 246.94,
            'C4': 261.63, 'C#4': 277.18, 'D4': 293.66, 'D#4': 311.13, 'E4': 329.63, 'F4': 349.23, 'F#4': 369.99, 'G4': 392.00, 'G#4': 415.30, 'A4': 440.00, 'A#4': 466.16, 'B4': 493.88,
            'C5': 523.25, 'C#5': 554.37, 'D5': 587.33, 'D#5': 622.25, 'E5': 659.25, 'F5': 698.46, 'F#5': 739.99, 'G5': 783.99, 'G#5': 830.61, 'A5': 880.00, 'B5': 987.77,
            'C6': 1046.50, 'D6': 1174.66, 'E6': 1318.51
        };
    }

    init() {
        if (this.ctx) return;
        
        // Check browser support
        const AudioContextClass = window.AudioContext || window.webkitAudioContext;
        if (!AudioContextClass) {
            console.warn("Web Audio API is not supported in this browser.");
            return;
        }
        
        try {
            // Create context
            this.ctx = new AudioContextClass();
            
            // Create master gain
            this.masterGain = this.ctx.createGain();
            this.masterGain.gain.setValueAtTime(0.4, this.ctx.currentTime); // default volume 40%
            this.masterGain.connect(this.ctx.destination);
        } catch (e) {
            console.error("AudioContext initialization failed:", e);
            this.ctx = null;
        }
    }

    toggleMute() {
        this.init();
        this.muted = !this.muted;
        if (this.masterGain) {
            // Smooth volume change to avoid clicks
            const targetVolume = this.muted ? 0.0 : 0.45;
            this.masterGain.gain.setTargetAtTime(targetVolume, this.ctx.currentTime, 0.1);
        }
        return this.muted;
    }

    isMuted() {
        return this.muted;
    }

    // Helper: Create a cozy piano/chime note
    playPianoNote(freq, time, duration = 1.0, velocity = 0.5) {
        if (!this.ctx || this.muted) return;
        
        // Create nodes
        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        const lowpass = this.ctx.createBiquadFilter();

        // fundamental: sine wave for warm round tone
        osc1.type = 'sine';
        osc1.frequency.setValueAtTime(freq, time);

        // overtone: triangle wave 1 octave up for piano-like brightness
        osc2.type = 'triangle';
        osc2.frequency.setValueAtTime(freq * 2, time);

        // Lowpass filter to smooth transients
        lowpass.type = 'lowpass';
        lowpass.frequency.setValueAtTime(1200, time);
        lowpass.frequency.exponentialRampToValueAtTime(300, time + duration);

        // Envelope
        gainNode.gain.setValueAtTime(0.001, time);
        // Fast attack
        gainNode.gain.linearRampToValueAtTime(velocity, time + 0.02);
        // Decay to sustain
        gainNode.gain.exponentialRampToValueAtTime(velocity * 0.3, time + 0.3);
        // Release
        gainNode.gain.setValueAtTime(velocity * 0.3, time + duration - 0.2);
        gainNode.gain.exponentialRampToValueAtTime(0.0001, time + duration);

        // Connect
        osc1.connect(lowpass);
        osc2.connect(lowpass);
        
        // Overtone volume is lower
        const osc2Gain = this.ctx.createGain();
        osc2Gain.gain.setValueAtTime(0.2, time);
        osc2.disconnect();
        osc2.connect(osc2Gain);
        osc2Gain.connect(lowpass);

        lowpass.connect(gainNode);
        gainNode.connect(this.masterGain);

        // Start and stop
        osc1.start(time);
        osc2.start(time);
        osc1.stop(time + duration);
        osc2.stop(time + duration);
    }

    // Helper: Play a warm string pad note
    playStringNote(freq, time, duration = 3.0, velocity = 0.25) {
        if (!this.ctx || this.muted) return;

        const osc1 = this.ctx.createOscillator();
        const osc2 = this.ctx.createOscillator();
        const gainNode = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();

        // Sawtooth waves for rich harmonic content
        osc1.type = 'sawtooth';
        osc1.frequency.setValueAtTime(freq, time);
        osc1.detune.setValueAtTime(-6, time); // detuned left

        osc2.type = 'sawtooth';
        osc2.frequency.setValueAtTime(freq * 0.998, time);
        osc2.detune.setValueAtTime(6, time); // detuned right

        // Filter cut off (very warm and low to sound like strings)
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(450, time);
        filter.Q.setValueAtTime(1.5, time);
        // Slowly open and close filter slightly
        filter.frequency.linearRampToValueAtTime(600, time + duration * 0.4);
        filter.frequency.linearRampToValueAtTime(400, time + duration);

        // String envelope (slow attack, long release)
        gainNode.gain.setValueAtTime(0.001, time);
        gainNode.gain.linearRampToValueAtTime(velocity, time + 0.8); // slow swell
        gainNode.gain.setValueAtTime(velocity, time + duration - 1.2);
        gainNode.gain.exponentialRampToValueAtTime(0.001, time + duration); // smooth release

        osc1.connect(filter);
        osc2.connect(filter);
        filter.connect(gainNode);
        gainNode.connect(this.masterGain);

        osc1.start(time);
        osc2.start(time);
        osc1.stop(time + duration);
        osc2.stop(time + duration);
    }

    // Sound effect: Sweet chime when heart is caught
    playHeartCollect() {
        this.init();
        if (this.muted || !this.ctx) return;
        
        const now = this.ctx.currentTime;
        // Sweet high arpeggio
        this.playPianoNote(this.notes['E5'], now, 0.4, 0.45);
        this.playPianoNote(this.notes['A5'], now + 0.08, 0.5, 0.4);
        this.playPianoNote(this.notes['C#6'], now + 0.16, 0.7, 0.35);
    }

    // Sound effect: Small win celebrate chime
    playWinSound() {
        this.init();
        if (this.muted || !this.ctx) return;
        
        const now = this.ctx.currentTime;
        const noteSequence = ['A4', 'C#5', 'E5', 'A5', 'C#6', 'E6'];
        noteSequence.forEach((note, idx) => {
            this.playPianoNote(this.notes[note], now + idx * 0.07, 1.2, 0.4);
        });
    }

    // Game Mode Ambient Music Loop
    startGameMelody() {
        this.init();
        this.stopGameMelody();
        this.stopLoveMelody();

        const playCycle = () => {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;

            // Soft arpeggiated piano chords in A Major / F# Minor (extremely pleasant)
            // Measure 1: F#m
            this.playPianoNote(this.notes['F#3'], now, 2.0, 0.25);
            this.playPianoNote(this.notes['A3'], now + 0.25, 2.0, 0.2);
            this.playPianoNote(this.notes['C#4'], now + 0.5, 2.0, 0.2);
            this.playPianoNote(this.notes['E4'], now + 0.75, 2.0, 0.25);

            // Measure 2: D Major
            this.playPianoNote(this.notes['D3'], now + 1.5, 2.0, 0.25);
            this.playPianoNote(this.notes['F#3'], now + 1.75, 2.0, 0.2);
            this.playPianoNote(this.notes['A3'], now + 2.0, 2.0, 0.2);
            this.playPianoNote(this.notes['D4'], now + 2.25, 2.0, 0.25);

            // Measure 3: E Major
            this.playPianoNote(this.notes['E3'], now + 3.0, 2.0, 0.25);
            this.playPianoNote(this.notes['G#3'], now + 3.25, 2.0, 0.2);
            this.playPianoNote(this.notes['B3'], now + 3.5, 2.0, 0.2);
            this.playPianoNote(this.notes['E4'], now + 3.75, 2.0, 0.25);

            // Measure 4: A Major
            this.playPianoNote(this.notes['A3'], now + 4.5, 2.0, 0.25);
            this.playPianoNote(this.notes['C#4'], now + 4.75, 2.0, 0.2);
            this.playPianoNote(this.notes['E4'], now + 5.0, 2.0, 0.2);
            this.playPianoNote(this.notes['A4'], now + 5.25, 2.0, 0.25);
        };

        // Play immediately
        playCycle();
        // Loop every 6 seconds
        this.ambientInterval = setInterval(playCycle, 6000);
    }

    stopGameMelody() {
        if (this.ambientInterval) {
            clearInterval(this.ambientInterval);
            this.ambientInterval = null;
        }
    }

    // Cinematic Tamil-inspired melody: piano melody + background lush string strings
    // Inspired by the warm emotional feeling of "Anbe En Anbe"
    playLoveMelody() {
        this.init();
        this.stopGameMelody();
        this.stopLoveMelody();

        const playMelodyCycle = () => {
            if (this.muted || !this.ctx) return;
            const now = this.ctx.currentTime;

            // --- LUSH BACKGROUND STRINGS (Chords: F#m - D - E - C#m) ---
            // F#m Chord (0.0s to 4.0s)
            this.playStringNote(this.notes['F#2'], now, 4.2, 0.25);
            this.playStringNote(this.notes['F#3'], now, 4.2, 0.20);
            this.playStringNote(this.notes['A3'], now, 4.2, 0.18);
            this.playStringNote(this.notes['C#4'], now, 4.2, 0.18);

            // D Major Chord (4.0s to 8.0s)
            this.playStringNote(this.notes['D2'], now + 4.0, 4.2, 0.25);
            this.playStringNote(this.notes['D3'], now + 4.0, 4.2, 0.20);
            this.playStringNote(this.notes['F#3'], now + 4.0, 4.2, 0.18);
            this.playStringNote(this.notes['A3'], now + 4.0, 4.2, 0.18);

            // E Major Chord (8.0s to 12.0s)
            this.playStringNote(this.notes['E2'], now + 8.0, 4.2, 0.25);
            this.playStringNote(this.notes['E3'], now + 8.0, 4.2, 0.20);
            this.playStringNote(this.notes['G#3'], now + 8.0, 4.2, 0.18);
            this.playStringNote(this.notes['B3'], now + 8.0, 4.2, 0.18);

            // C#m / A Major Chord (12.0s to 16.0s)
            this.playStringNote(this.notes['C#2'], now + 12.0, 4.2, 0.25);
            this.playStringNote(this.notes['C#3'], now + 12.0, 4.2, 0.20);
            this.playStringNote(this.notes['E3'], now + 12.0, 4.2, 0.18);
            this.playStringNote(this.notes['G#3'], now + 12.0, 4.2, 0.18);

            // --- EXPRESSIVE PIANO MELODY (Inspired by Aadhavan "Anbe En Anbe" phrase) ---
            // F#m Section
            this.playPianoNote(this.notes['C#5'], now + 0.2, 0.8, 0.40); // An-
            this.playPianoNote(this.notes['B4'], now + 0.8, 0.8, 0.35);  // be
            this.playPianoNote(this.notes['A4'], now + 1.4, 0.8, 0.35);  // En
            this.playPianoNote(this.notes['G#4'], now + 2.0, 0.8, 0.30); // An-
            this.playPianoNote(this.notes['A4'], now + 2.6, 1.4, 0.38);  // be...
            
            // D Major Section
            this.playPianoNote(this.notes['C#5'], now + 4.2, 0.8, 0.40); // Un
            this.playPianoNote(this.notes['D5'], now + 4.8, 0.8, 0.35);  // Vi-
            this.playPianoNote(this.notes['E5'], now + 5.4, 0.8, 0.38);  // zhi-
            this.playPianoNote(this.notes['C#5'], now + 6.0, 0.8, 0.32); // yil
            this.playPianoNote(this.notes['B4'], now + 6.6, 1.4, 0.42);  // Naan...

            // E Major Section
            this.playPianoNote(this.notes['B4'], now + 8.2, 0.8, 0.38);  // Kan-
            this.playPianoNote(this.notes['C#5'], now + 8.8, 0.8, 0.35); // daen...
            this.playPianoNote(this.notes['D5'], now + 9.4, 0.8, 0.35);  // En
            this.playPianoNote(this.notes['E5'], now + 10.0, 0.8, 0.38); // Ka-
            this.playPianoNote(this.notes['F#5'], now + 10.6, 1.4, 0.42); // dhal...

            // C#m / A Major Section
            this.playPianoNote(this.notes['E5'], now + 12.2, 0.8, 0.38); // Aa-
            this.playPianoNote(this.notes['D5'], now + 12.8, 0.8, 0.35); // yul
            this.playPianoNote(this.notes['C#5'], now + 13.4, 0.8, 0.35); // Va-
            this.playPianoNote(this.notes['B4'], now + 14.0, 0.8, 0.30);  // rai
            this.playPianoNote(this.notes['A4'], now + 14.6, 1.4, 0.45);  // yae...
        };

        // Play immediately
        playMelodyCycle();
        // Loop every 16 seconds
        this.currentSequences.push(setInterval(playMelodyCycle, 16000));
    }

    stopLoveMelody() {
        this.currentSequences.forEach(id => clearInterval(id));
        this.currentSequences = [];
        if (this.melodyTimeout) {
            clearTimeout(this.melodyTimeout);
            this.melodyTimeout = null;
        }
    }
}

// Global instance
const romanticSynth = new RomanticSynth();
window.romanticSynth = romanticSynth;

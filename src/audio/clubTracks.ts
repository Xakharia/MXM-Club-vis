import { TrackMetadata, LyricLine } from '../types/visualizer';

export interface ClubTrackItem extends TrackMetadata {
  bpm: number;
  lyrics: LyricLine[];
  style: 'techno' | 'cyber' | 'bass';
}

export const BUILT_IN_TRACKS: ClubTrackItem[] = [
  {
    id: 'track-1',
    title: 'Nightcore Pulse',
    artist: 'Kinetix',
    duration: 120,
    sourceType: 'file',
    genre: 'Peak-Time Techno',
    style: 'techno',
    bpm: 134,
    lyrics: [
      { time: 7.2, text: 'Feel the sub frequency rising in the dark' },
      { time: 14.3, text: 'Laser beams slice through the midnight air' },
      { time: 21.5, text: 'Synchronize your heartbeat with the strobe' },
      { time: 28.6, text: 'No yesterday, no tomorrow, only now' },
      { time: 35.8, text: 'ARE YOU READY FOR THE DROP?' },
      { time: 42.9, text: 'LIGHT UP THE ARENA!' },
      { time: 50.1, text: 'Frequency modulation sweeping overhead' },
      { time: 57.3, text: 'Can you feel the floor shake under your feet?' },
      { time: 64.5, text: 'Step into the sonic spectrum' },
      { time: 71.6, text: 'Surrender to the velocity of the sound' },
      { time: 78.8, text: 'Rhythm in our veins, neon in our eyes' },
      { time: 86.0, text: 'BURST INTO THE LIGHT!' },
      { time: 93.1, text: 'Sub-bass pressure reaching maximum' },
      { time: 100.3, text: 'Echoes bouncing off the concrete walls' },
      { time: 107.5, text: 'Keep the rhythm going until daylight breaks' }
    ]
  },
  {
    id: 'track-2',
    title: 'Cybernetic Horizon',
    artist: 'Neon Drift',
    duration: 135,
    sourceType: 'file',
    genre: 'Cyberpunk Wave',
    style: 'cyber',
    bpm: 124,
    lyrics: [
      { time: 0, text: '[Analog Synthesizers Initializing]' },
      { time: 7.7, text: 'Cold chrome reflections on the wet asphalt' },
      { time: 15.5, text: 'Wires and pulses connecting our thoughts' },
      { time: 23.2, text: 'Digital shadows dancing in the smoke' },
      { time: 31.0, text: 'Break the firewalls of your mind' },
      { time: 38.7, text: 'OVERCLOCK THE SENSES' },
      { time: 46.5, text: 'High voltage coursing through the grid' },
      { time: 54.2, text: 'Holographic signals flashing bright' },
      { time: 62.0, text: 'We are the pulse in the machine' },
      { time: 69.7, text: 'Run the loop forever without end' },
      { time: 77.4, text: 'TRANSMISSION COMPLETE' }
    ]
  },
  {
    id: 'track-3',
    title: 'Subterranean Bass',
    artist: 'Deep Velocity',
    duration: 110,
    sourceType: 'file',
    genre: 'UK Bass / Rave',
    style: 'bass',
    bpm: 140,
    lyrics: [
      { time: 0, text: '[Sub-Bass Sub-Rumble Rolling]' },
      { time: 6.8, text: 'Deep underground where the sound is heavy' },
      { time: 13.7, text: 'Bassline pressure shaking the speakers' },
      { time: 20.5, text: 'Sweat on the walls, strobe on the ceiling' },
      { time: 27.4, text: 'DROP THE BASS' },
      { time: 34.3, text: 'Rumble low, shake the ground' },
      { time: 41.1, text: 'Move your body to the relentless tempo' },
      { time: 48.0, text: 'Bassline overload, no escape' },
      { time: 54.8, text: 'ENERGY AT ONE HUNDRED PERCENT' },
      { time: 61.7, text: 'Keep dancing in the underground!' }
    ]
  }
];

/**
 * Procedurally generates an electronic club track audio buffer using Web Audio API synthesis
 * so user has instant studio-quality sound with real kicks, sub-bass, snares, hats, and synths!
 */
export function generateClubAudioBuffer(ctx: AudioContext, style: 'techno' | 'cyber' | 'bass', bpm: number, duration: number = 120): AudioBuffer {
  const sampleRate = ctx.sampleRate;
  const length = sampleRate * duration;
  const buffer = ctx.createBuffer(2, length, sampleRate);
  const left = buffer.getChannelData(0);
  const right = buffer.getChannelData(1);

  const secondsPerBeat = 60 / bpm;
  const samplesPerBeat = Math.floor(sampleRate * secondsPerBeat);
  const totalBeats = Math.floor(duration / secondsPerBeat);

  // Synthesize rhythmic instruments into the buffer
  for (let beat = 0; beat < totalBeats; beat++) {
    const beatStart = beat * samplesPerBeat;
    const isQuarter = beat % 4; // 0, 1, 2, 3
    const bar = Math.floor(beat / 4);

    // 1. KICK DRUM (Every beat: 0, 1, 2, 3)
    const kickLength = Math.min(Math.floor(sampleRate * 0.35), length - beatStart);
    for (let i = 0; i < kickLength; i++) {
      const t = i / sampleRate;
      // Pitch drop 150Hz -> 45Hz
      const freq = 45 + 105 * Math.exp(-t * 28);
      // Volume envelope
      const amp = Math.exp(-t * 9.5) * 0.95;
      const val = Math.sin(2 * Math.PI * freq * t) * amp;
      // Add slight click transient at beginning
      const click = i < 120 ? (Math.random() * 2 - 1) * Math.exp(-i / 30) * 0.4 : 0;
      
      const out = val + click;
      left[beatStart + i] += out * 0.7;
      right[beatStart + i] += out * 0.7;
    }

    // 2. SNARE / CLAP (Beats 1 and 3 in 4/4)
    if (isQuarter === 1 || isQuarter === 3) {
      const snareLength = Math.min(Math.floor(sampleRate * 0.25), length - beatStart);
      for (let i = 0; i < snareLength; i++) {
        const t = i / sampleRate;
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 18) * 0.5;
        const tone = Math.sin(2 * Math.PI * 180 * t) * Math.exp(-t * 25) * 0.3;
        const out = noise + tone;
        left[beatStart + i] += out * 0.55;
        right[beatStart + i] += out * 0.55;
      }
    }

    // 3. HI-HATS (Off-beats: half beats)
    const hatOffset = Math.floor(beatStart + samplesPerBeat * 0.5);
    const hatLength = Math.min(Math.floor(sampleRate * 0.08), length - hatOffset);
    if (hatOffset < length) {
      for (let i = 0; i < hatLength; i++) {
        const t = i / sampleRate;
        // high frequency noise
        const noise = (Math.random() * 2 - 1) * Math.exp(-t * 45) * 0.25;
        left[hatOffset + i] += noise * 0.5;
        right[hatOffset + i] += noise * 0.45;
      }
    }

    // 4. ROLLING SUB-BASS (16th notes bassline)
    const bassScale = [43.65, 48.99, 55.0, 58.27]; // F, G, A, Bb notes
    const bassNote = bassScale[(bar + Math.floor(beat / 2)) % bassScale.length];
    const sixteenthSamples = Math.floor(samplesPerBeat / 4);

    for (let sub = 0; sub < 4; sub++) {
      const subStart = beatStart + sub * sixteenthSamples;
      if (subStart >= length) break;
      const subLength = Math.min(Math.floor(sixteenthSamples * 0.9), length - subStart);
      const subFreq = (sub === 2 || sub === 3) ? bassNote * 1.5 : bassNote;
      for (let i = 0; i < subLength; i++) {
        const t = i / sampleRate;
        const amp = Math.exp(-t * 12) * 0.55;
        // warm saturated sine
        let wave = Math.sin(2 * Math.PI * subFreq * t);
        // soft clipping
        wave = Math.tanh(wave * 1.8);
        left[subStart + i] += wave * amp * 0.6;
        right[subStart + i] += wave * amp * 0.6;
      }
    }

    // 5. LEAD SYNTH ARPEGGIO / MELODY
    const melodyScale = [220, 261.63, 293.66, 329.63, 392, 440, 523.25];
    const leadNote = melodyScale[(bar * 3 + beat * 2) % melodyScale.length];
    const synthLength = Math.min(Math.floor(samplesPerBeat * 0.45), length - beatStart);
    for (let i = 0; i < synthLength; i++) {
      const t = i / sampleRate;
      const amp = Math.exp(-t * 6.5) * 0.28;
      // Sawtooth-like harmonic rich tone
      const saw = (Math.sin(2 * Math.PI * leadNote * t) + 
                   0.5 * Math.sin(4 * Math.PI * leadNote * t) + 
                   0.25 * Math.sin(6 * Math.PI * leadNote * t)) / 1.75;
      // Stereo panning
      const pan = Math.sin(beat * 0.8) * 0.35;
      left[beatStart + i] += saw * amp * (0.5 - pan * 0.4);
      right[beatStart + i] += saw * amp * (0.5 + pan * 0.4);
    }
  }

  // Normalize and apply soft limiter
  let maxPeak = 0;
  for (let i = 0; i < length; i++) {
    const l = Math.abs(left[i]);
    const r = Math.abs(right[i]);
    if (l > maxPeak) maxPeak = l;
    if (r > maxPeak) maxPeak = r;
  }

  if (maxPeak > 0.85) {
    const scale = 0.85 / maxPeak;
    for (let i = 0; i < length; i++) {
      left[i] = Math.tanh(left[i] * scale);
      right[i] = Math.tanh(right[i] * scale);
    }
  }

  return buffer;
}

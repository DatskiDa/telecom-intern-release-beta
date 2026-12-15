export type AmbientScene = 'none' | 'home' | 'street' | 'school' | 'car' | 'office'
export type MusicMood = 'none' | 'title' | 'home' | 'office'
export type SfxName =
  | 'ui_click'
  | 'phone_unlock'
  | 'phone_shutter'
  | 'phone_tap'
  | 'phone_notify'
  | 'phone_send'
  | 'alarm'
  | 'door'
  | 'footstep'
  | 'brush'
  | 'zipper'
  | 'school_bell'
  | 'switch'
  | 'curtain'
  | 'dialog_blip'
  | 'office_handle'

interface AmbientHandle {
  readonly scene: AmbientScene
  setGain(volume: number, muted: boolean): void
  stop(fadeSeconds?: number): void
}

interface MusicHandle {
  readonly mood: MusicMood
  setGain(volume: number, muted: boolean, rampSeconds?: number): void
  stop(fadeSeconds?: number): void
}

const moodChords: Record<Exclude<MusicMood, 'none'>, readonly (readonly number[])[]> = {
  // Wintry nostalgic lo-fi: Am9 -> Fmaj7 -> Cmaj7 -> Em7
  title: [
    [220.0, 261.63, 329.63, 392.0, 493.88],
    [174.61, 220.0, 261.63, 329.63],
    [130.81, 196.0, 246.94, 329.63],
    [164.81, 196.0, 246.94, 293.66],
  ],
  // Warm cozy home: Cmaj7 -> Am7 -> Fmaj7 -> G6
  home: [
    [130.81, 196.0, 246.94, 329.63],
    [220.0, 261.63, 329.63, 392.0],
    [174.61, 220.0, 261.63, 329.63],
    [196.0, 246.94, 293.66, 329.63],
  ],
  // Focused modern office/center: Dm9 -> Bbmaj7 -> Gm7 -> A7sus4
  office: [
    [146.83, 220.0, 261.63, 329.63],
    [116.54, 174.61, 220.0, 293.66],
    [196.0, 233.08, 293.66, 349.23],
    [220.0, 293.66, 329.63, 392.0],
  ],
}

export function createSoundSynth() {
  let ctx: AudioContext | null = null
  let noiseBuffer: AudioBuffer | null = null

  function getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null
    const AudioCtx = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
    if (!AudioCtx) return null
    if (!ctx) {
      try {
        ctx = new AudioCtx()
      } catch {
        return null
      }
    }
    if (ctx.state === 'suspended') {
      void ctx.resume().catch(() => {})
    }
    return ctx
  }

  function getNoiseBuffer(context: AudioContext): AudioBuffer {
    if (noiseBuffer && noiseBuffer.sampleRate === context.sampleRate) return noiseBuffer
    const length = context.sampleRate * 3
    const buffer = context.createBuffer(1, length, context.sampleRate)
    const data = buffer.getChannelData(0)
    // Pink-ish noise for warm, non-harsh textures
    let b0 = 0, b1 = 0, b2 = 0
    for (let i = 0; i < length; i++) {
      const white = Math.random() * 2 - 1
      b0 = 0.997 * b0 + white * 0.029
      b1 = 0.985 * b1 + white * 0.032
      b2 = 0.950 * b2 + white * 0.048
      data[i] = Math.max(-1, Math.min(1, (b0 + b1 + b2 + white * 0.12) * 1.4))
    }
    noiseBuffer = buffer
    return buffer
  }

  function tone(
    context: AudioContext,
    {
      type = 'sine',
      freq,
      endFreq,
      start = 0,
      duration,
      gain,
      filterFreq,
    }: {
      type?: OscillatorType
      freq: number
      endFreq?: number
      start?: number
      duration: number
      gain: number
      filterFreq?: number
    },
  ) {
    const now = context.currentTime + start
    const osc = context.createOscillator()
    const amp = context.createGain()
    osc.type = type
    osc.frequency.setValueAtTime(freq, now)
    if (endFreq !== undefined) {
      osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), now + duration)
    }
    amp.gain.setValueAtTime(0.0001, now)
    amp.gain.linearRampToValueAtTime(Math.max(0.0001, gain), now + Math.min(0.015, duration * 0.25))
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    if (filterFreq) {
      const filter = context.createBiquadFilter()
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(filterFreq, now)
      osc.connect(filter)
      filter.connect(amp)
    } else {
      osc.connect(amp)
    }
    amp.connect(context.destination)
    osc.start(now)
    osc.stop(now + duration + 0.02)
  }

  function noiseBurst(
    context: AudioContext,
    {
      start = 0,
      duration,
      gain,
      filterType = 'bandpass',
      freq,
      endFreq,
      q = 1,
    }: {
      start?: number
      duration: number
      gain: number
      filterType?: BiquadFilterType
      freq: number
      endFreq?: number
      q?: number
    },
  ) {
    const now = context.currentTime + start
    const src = context.createBufferSource()
    src.buffer = getNoiseBuffer(context)
    src.loop = true
    const filter = context.createBiquadFilter()
    filter.type = filterType
    filter.frequency.setValueAtTime(freq, now)
    if (endFreq !== undefined) {
      filter.frequency.exponentialRampToValueAtTime(Math.max(40, endFreq), now + duration)
    }
    filter.Q.setValueAtTime(q, now)

    const amp = context.createGain()
    amp.gain.setValueAtTime(0.0001, now)
    amp.gain.linearRampToValueAtTime(Math.max(0.0001, gain), now + Math.min(0.02, duration * 0.25))
    amp.gain.exponentialRampToValueAtTime(0.0001, now + duration)

    src.connect(filter)
    filter.connect(amp)
    amp.connect(context.destination)
    src.start(now, Math.random() * 1.5)
    src.stop(now + duration + 0.02)
  }

  function playSfx(name: SfxName, volume: number): void {
    if (volume <= 0) return
    const context = getContext()
    if (!context) return
    const v = Math.min(1, Math.max(0, volume))

    switch (name) {
      case 'ui_click':
        tone(context, { type: 'triangle', freq: 560, endFreq: 340, duration: 0.045, gain: v * 0.12, filterFreq: 1600 })
        break
      case 'phone_unlock':
        tone(context, { type: 'sine', freq: 740, duration: 0.08, gain: v * 0.14 })
        tone(context, { type: 'sine', freq: 1110, start: 0.065, duration: 0.14, gain: v * 0.15 })
        break
      case 'phone_shutter':
        noiseBurst(context, { duration: 0.032, gain: v * 0.14, filterType: 'highpass', freq: 1600 })
        noiseBurst(context, { start: 0.04, duration: 0.045, gain: v * 0.11, filterType: 'bandpass', freq: 2400, q: 1.5 })
        break
      case 'phone_tap':
        tone(context, { type: 'triangle', freq: 920 + Math.random() * 180, endFreq: 420, duration: 0.022, gain: v * 0.08 })
        break
      case 'phone_notify':
        tone(context, { type: 'sine', freq: 784, duration: 0.13, gain: v * 0.16 })
        tone(context, { type: 'sine', freq: 1046.5, start: 0.1, duration: 0.22, gain: v * 0.17 })
        break
      case 'phone_send':
        tone(context, { type: 'sine', freq: 440, endFreq: 760, duration: 0.08, gain: v * 0.13 })
        break
      case 'alarm':
        for (let i = 0; i < 3; i++) {
          tone(context, { type: 'triangle', freq: 880, start: i * 0.22, duration: 0.12, gain: v * 0.14, filterFreq: 1800 })
        }
        break
      case 'door':
        tone(context, { type: 'sine', freq: 150, endFreq: 68, duration: 0.14, gain: v * 0.09 })
        noiseBurst(context, { duration: 0.09, gain: v * 0.06, filterType: 'lowpass', freq: 520 })
        break
      case 'footstep':
        noiseBurst(context, { duration: 0.055, gain: v * 0.08, filterType: 'lowpass', freq: 280 + Math.random() * 60 })
        break
      case 'brush':
        for (let i = 0; i < 4; i++) {
          noiseBurst(context, { start: i * 0.22, duration: 0.15, gain: v * 0.14, filterType: 'bandpass', freq: 2200, endFreq: 3100, q: 1.8 })
        }
        break
      case 'zipper':
        noiseBurst(context, { duration: 0.26, gain: v * 0.09, filterType: 'bandpass', freq: 1200, endFreq: 3800, q: 2.5 })
        break
      case 'school_bell':
        tone(context, { type: 'sine', freq: 880, duration: 0.9, gain: v * 0.12 })
        tone(context, { type: 'triangle', freq: 1320, duration: 0.75, gain: v * 0.07 })
        tone(context, { type: 'sine', freq: 1760, duration: 0.5, gain: v * 0.04 })
        break
      case 'switch':
        tone(context, { type: 'square', freq: 1400, endFreq: 500, duration: 0.025, gain: v * 0.09, filterFreq: 2000 })
        break
      case 'curtain':
        noiseBurst(context, { duration: 0.28, gain: v * 0.15, filterType: 'bandpass', freq: 900, endFreq: 1600, q: 1.2 })
        break
      case 'office_handle':
        tone(context, { type: 'triangle', freq: 320, endFreq: 180, duration: 0.08, gain: v * 0.1 })
        noiseBurst(context, { start: 0.03, duration: 0.06, gain: v * 0.08, filterType: 'bandpass', freq: 1100 })
        break
      case 'dialog_blip':
        tone(context, { type: 'triangle', freq: 460 + Math.random() * 90, duration: 0.032, gain: v * 0.075, filterFreq: 1600 })
        break
    }
  }

  function startAmbient(scene: AmbientScene, volume: number, muted: boolean): AmbientHandle | null {
    if (scene === 'none' || scene === 'home' || scene === 'office') return null
    const context = getContext()
    if (!context) return null

    const master = context.createGain()
    const targetLevel = (v: number, isMuted: boolean) => (isMuted ? 0.0001 : Math.max(0.0001, v * ambientBaseGain[scene]))
    let currentTarget = targetLevel(volume, muted)
    const now = context.currentTime
    master.gain.value = 0.0001
    master.gain.setValueAtTime(0.0001, now)
    master.gain.linearRampToValueAtTime(currentTarget, now + 0.9)
    master.connect(context.destination)

    const sources: AudioScheduledSourceNode[] = []
    const noise = context.createBufferSource()
    noise.buffer = getNoiseBuffer(context)
    noise.loop = true

    const filter = context.createBiquadFilter()
    if (scene === 'street') {
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(210, now)
      const lfo = context.createOscillator()
      const lfoGain = context.createGain()
      lfo.frequency.setValueAtTime(0.1, now)
      lfoGain.gain.setValueAtTime(60, now)
      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)
      lfo.start(now)
      sources.push(lfo)
    } else if (scene === 'school') {
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(680, now)
      filter.Q.setValueAtTime(1.3, now)
    } else if (scene === 'car') {
      filter.type = 'lowpass'
      filter.frequency.setValueAtTime(210, now)
      const engine = context.createOscillator()
      const engineGain = context.createGain()
      engine.type = 'sine'
      engine.frequency.setValueAtTime(64, now)
      engineGain.gain.setValueAtTime(0.1, now)
      engine.connect(engineGain)
      engineGain.connect(master)
      engine.start(now)
      sources.push(engine)
    } else if (scene === 'office') {
      filter.type = 'bandpass'
      filter.frequency.setValueAtTime(310, now)
      filter.Q.setValueAtTime(0.9, now)
    }

    noise.connect(filter)
    filter.connect(master)
    noise.start(now)
    sources.push(noise)

    let stopped = false
    return {
      scene,
      setGain(nextVolume: number, isMuted: boolean) {
        if (stopped) return
        const t = context.currentTime
        const current = Math.min(currentTarget, Math.max(0.0001, master.gain.value))
        currentTarget = targetLevel(nextVolume, isMuted)
        master.gain.cancelScheduledValues(t)
        master.gain.setValueAtTime(current, t)
        master.gain.linearRampToValueAtTime(currentTarget, t + 0.15)
      },
      stop(fadeSeconds = 0.7) {
        if (stopped) return
        stopped = true
        const t = context.currentTime
        const current = Math.min(currentTarget, Math.max(0.0001, master.gain.value))
        master.gain.cancelScheduledValues(t)
        master.gain.setValueAtTime(current, t)
        master.gain.linearRampToValueAtTime(0.0001, t + fadeSeconds)
        window.setTimeout(() => {
          for (const source of sources) {
            try { source.stop() } catch { /* already stopped */ }
          }
          master.disconnect()
        }, Math.ceil(fadeSeconds * 1000) + 60)
      },
    }
  }

  function startMusic(mood: MusicMood, volume: number, muted: boolean): MusicHandle | null {
    if (mood === 'none') return null
    if (mood !== 'title') {
      return { mood, setGain() {}, stop() {} }
    }
    const context = getContext()
    if (!context) return null

    const master = context.createGain()
    const filter = context.createBiquadFilter()
    filter.type = 'lowpass'
    filter.frequency.setValueAtTime(mood === 'title' ? 420 : 560, context.currentTime)
    filter.connect(master)
    master.connect(context.destination)

    const targetLevel = (v: number, isMuted: boolean) => (isMuted ? 0.0001 : Math.max(0.0001, v * (mood === 'title' ? 0.11 : 0.09)))
    let currentTarget = targetLevel(volume, muted)
    const now = context.currentTime
    master.gain.value = 0.0001
    master.gain.setValueAtTime(0.0001, now)
    master.gain.linearRampToValueAtTime(currentTarget, now + 1.5)

    const persistentSources: AudioScheduledSourceNode[] = []
    if (mood === 'title') {
      // Soft wintry ambient drone + gentle breeze for the title screen.
      const lfo = context.createOscillator()
      const lfoGain = context.createGain()
      lfo.frequency.setValueAtTime(0.07, now)
      lfoGain.gain.setValueAtTime(140, now)
      lfo.connect(lfoGain)
      lfoGain.connect(filter.frequency)
      lfo.start(now)
      persistentSources.push(lfo)

      for (const [freq, detune, level] of [[110, -4, 0.14], [164.81, 4, 0.09]] as const) {
        const pad = context.createOscillator()
        const padGain = context.createGain()
        pad.type = 'sine'
        pad.frequency.setValueAtTime(freq, now)
        pad.detune.setValueAtTime(detune, now)
        padGain.gain.setValueAtTime(level, now)
        pad.connect(padGain)
        padGain.connect(filter)
        pad.start(now)
        persistentSources.push(pad)
      }

      const breeze = context.createBufferSource()
      const breezeFilter = context.createBiquadFilter()
      const breezeGain = context.createGain()
      breeze.buffer = getNoiseBuffer(context)
      breeze.loop = true
      breezeFilter.type = 'lowpass'
      breezeFilter.frequency.setValueAtTime(280, now)
      breezeGain.gain.setValueAtTime(0.07, now)
      breeze.connect(breezeFilter)
      breezeFilter.connect(breezeGain)
      breezeGain.connect(master)
      breeze.start(now)
      persistentSources.push(breeze)
    }

    const chords = moodChords[mood]
    let step = 0
    let stopped = false

    function playChord() {
      if (stopped || !ctx) return
      const chord = chords[step % chords.length]!
      step++
      const t = ctx.currentTime
      const chordDuration = mood === 'title' ? 6.4 : 5.4
      for (let i = 0; i < chord.length; i++) {
        const freq = chord[i]!
        const osc = ctx.createOscillator()
        const voiceGain = ctx.createGain()
        osc.type = mood === 'title' && i === chord.length - 1 ? 'triangle' : 'sine'
        osc.frequency.setValueAtTime(freq, t)
        const noteStart = t + i * (mood === 'title' ? 0.22 : 0.09)
        const peak = mood === 'title' ? (i === 0 ? 0.16 : i === chord.length - 1 ? 0.045 : 0.09) : (i === 0 ? 0.22 : 0.11)
        voiceGain.gain.setValueAtTime(0.0001, noteStart)
        voiceGain.gain.linearRampToValueAtTime(peak, noteStart + (mood === 'title' ? 1.8 : 1.1))
        voiceGain.gain.exponentialRampToValueAtTime(0.0001, noteStart + chordDuration)
        osc.connect(voiceGain)
        voiceGain.connect(filter)
        osc.start(noteStart)
        osc.stop(noteStart + chordDuration + 0.05)
      }
    }

    playChord()
    const interval = window.setInterval(playChord, mood === 'title' ? 6200 : 5600)

    return {
      mood,
      setGain(nextVolume: number, isMuted: boolean, rampSeconds = 0.2) {
        if (stopped) return
        const t = context.currentTime
        const current = Math.min(currentTarget, Math.max(0.0001, master.gain.value))
        currentTarget = targetLevel(nextVolume, isMuted)
        master.gain.cancelScheduledValues(t)
        if (rampSeconds === 0) {
          master.gain.setValueAtTime(currentTarget, t)
          return
        }
        master.gain.setValueAtTime(current, t)
        master.gain.linearRampToValueAtTime(currentTarget, t + rampSeconds)
      },
      stop(fadeSeconds = 0.8) {
        if (stopped) return
        stopped = true
        window.clearInterval(interval)
        const t = context.currentTime
        const current = Math.min(currentTarget, Math.max(0.0001, master.gain.value))
        master.gain.cancelScheduledValues(t)
        master.gain.setValueAtTime(current, t)
        master.gain.linearRampToValueAtTime(0.0001, t + fadeSeconds)
        window.setTimeout(() => {
          for (const source of persistentSources) {
            try { source.stop() } catch { /* already stopped */ }
          }
          master.disconnect()
        }, Math.ceil(fadeSeconds * 1000) + 60)
      },
    }
  }

  return { playSfx, startAmbient, startMusic }
}

const ambientBaseGain: Record<Exclude<AmbientScene, 'none'>, number> = {
  home: 0.04,
  street: 0.045,
  school: 0.045,
  car: 0.028,
  office: 0.035,
}

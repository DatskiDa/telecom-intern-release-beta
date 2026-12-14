import type { AudioSettings } from '../types/engine'
import { eventBus } from './eventBus'
import { createSoundSynth } from './soundSynth'
import type { AmbientScene, MusicMood, SfxName } from './soundSynth'

export const defaultAudioSettings: AudioSettings = {
  muted: false, musicVolume: 0.45, sfxVolume: 0.7, currentTrackIndex: 0,
}

export function clampVolume(value: unknown, fallback: number): number {
  return typeof value === 'number' && Number.isFinite(value)
    ? Math.max(0, Math.min(1, value))
    : fallback
}

interface PlayingTrack {
  readonly index: number
  readonly filename: string
}

type PlayResult = 'playing' | 'blocked' | 'unavailable' | 'superseded'

const musicFilename = /^[^/\\?#%]+\.(mp3|ogg|wav)$/i
const assetBase = import.meta.env.BASE_URL
const fileBackedEffects = new Set<string>()
const defaultCreateAudio = (url: string) => new Audio(url)

export function createAudioManager({
  fetchManifest = () => fetch(`${assetBase}music/tracks.json`),
  createAudio = defaultCreateAudio,
  fadeMs = 0,
  musicEnabled = true,
  synth = createSoundSynth(),
} = {}) {
  let manifest: readonly string[] | undefined
  let manifestRequest: Promise<readonly string[]> | undefined
  let settings = defaultAudioSettings
  let music: HTMLAudioElement | undefined
  let temporaryMusicGain = 1
  let musicGainOwner: symbol | undefined
  const trackVolumes = new Map<HTMLAudioElement, number>()
  let lastSelectedIndex = -1
  let currentTrack: PlayingTrack | null = null
  let requestId = 0
  let unlocked = false
  let resumeMusic: (() => void) | undefined
  let musicStoppedByUser = false
  let cancelAutoplay: (() => void) | undefined
  let ambientScene: AmbientScene = 'none'
  let ambientHandle: ReturnType<typeof synth.startAmbient> = null
  let musicMood: MusicMood = 'title'
  let synthMusicHandle: ReturnType<typeof synth.startMusic> = null
  const listeners = new Set<() => void>()
  const effects = new Set<HTMLAudioElement>()
  const preloadedEffectUrls = new Map<string, string>()
  const unavailableEffects = new Set<string>()
  const activeFades = new Map<HTMLAudioElement, ReturnType<typeof setInterval>>()

  function cancelFade(audio: HTMLAudioElement) {
    const timer = activeFades.get(audio)
    if (timer !== undefined) {
      clearInterval(timer)
      activeFades.delete(audio)
    }
  }

  function setTrackVolume(audio: HTMLAudioElement, volume: number) {
    const baseVolume = clampVolume(volume, 0)
    trackVolumes.set(audio, baseVolume)
    audio.volume = baseVolume * temporaryMusicGain
  }

  function applyTemporaryMusicGain(gain: number, rampSeconds: number) {
    temporaryMusicGain = clampVolume(gain, 1)
    for (const [audio, volume] of trackVolumes) audio.volume = volume * temporaryMusicGain
    synthMusicHandle?.setGain(settings.musicVolume * temporaryMusicGain, settings.muted, rampSeconds)
  }

  function setTemporaryMusicGain(owner: symbol, gain: number) {
    musicGainOwner = owner
    applyTemporaryMusicGain(gain, 0)
  }

  function releaseTemporaryMusicGain(owner: symbol) {
    if (musicGainOwner !== owner) return
    musicGainOwner = undefined
    applyTemporaryMusicGain(1, 0.2)
  }

  function fadeVolume(audio: HTMLAudioElement, from: number, to: number, durationMs: number, onDone?: () => void) {
    cancelFade(audio)
    if (durationMs <= 0) {
      setTrackVolume(audio, to)
      onDone?.()
      return
    }
    const start = Date.now()
    setTrackVolume(audio, from)
    const timer = setInterval(() => {
      const progress = Math.min(1, (Date.now() - start) / durationMs)
      setTrackVolume(audio, from + (to - from) * progress)
      if (progress >= 1) {
        cancelFade(audio)
        onDone?.()
      }
    }, 30)
    activeFades.set(audio, timer)
  }

  function loadMusicManifest(): Promise<readonly string[]> {
    manifestRequest ??= Promise.resolve().then(fetchManifest).then(async (response) => {
      if (!response.ok) return []
      const value: unknown = await response.json()
      return Array.isArray(value)
        ? value.filter((name): name is string => typeof name === 'string' && musicFilename.test(name))
        : []
    }).catch((): string[] => []).then((files) => {
      manifest = Object.freeze([...new Set(files)])
      return manifest
    })
    return manifestRequest
  }

  function publish(track: PlayingTrack | null) {
    if (currentTrack === track) return
    currentTrack = track
    for (const listener of listeners) listener()
  }

  function stopElement(audio: HTMLAudioElement) {
    cancelFade(audio)
    trackVolumes.delete(audio)
    audio.pause()
    audio.currentTime = 0
  }

  function clearTrack(withFade = false) {
    if (music) {
      const outgoing = music
      music = undefined
      if (withFade && fadeMs > 0 && !outgoing.paused) {
        fadeVolume(outgoing, trackVolumes.get(outgoing) ?? settings.musicVolume, 0, fadeMs, () => stopElement(outgoing))
      } else {
        stopElement(outgoing)
      }
    }
    publish(null)
  }

  function stopSynthMusic(fadeSeconds = fadeMs > 0 ? fadeMs / 1000 : 0) {
    if (!synthMusicHandle) return
    synthMusicHandle.stop(fadeSeconds)
    synthMusicHandle = null
  }

  function syncSynthMusic() {
    if (!musicEnabled || !unlocked || musicStoppedByUser || music || (manifest && manifest.length > 0)) return
    if (musicMood !== 'title') {
      stopSynthMusic()
      return
    }
    if (synthMusicHandle?.mood === musicMood) return
    stopSynthMusic()
    synthMusicHandle = synth.startMusic(musicMood, settings.musicVolume * temporaryMusicGain, settings.muted)
  }

  function setMusicMood(mood: MusicMood) {
    if (musicMood === mood) return
    musicMood = mood
    syncSynthMusic()
  }

  function stopAmbient(fadeSeconds = fadeMs > 0 ? fadeMs / 1000 : 0) {
    if (!ambientHandle) return
    ambientHandle.stop(fadeSeconds)
    ambientHandle = null
  }

  function syncAmbient() {
    if (!unlocked) return
    if (ambientScene === 'none') {
      stopAmbient()
      return
    }
    if (ambientHandle?.scene === ambientScene) return
    stopAmbient()
    ambientHandle = synth.startAmbient(ambientScene, settings.musicVolume, settings.muted)
  }

  function setAmbient(scene: AmbientScene) {
    if (ambientScene === scene) return
    ambientScene = scene
    syncAmbient()
  }

  function stopMusic() {
    cancelAutoplay?.()
    musicStoppedByUser = true
    requestId++
    lastSelectedIndex = -1
    clearTrack(true)
    stopSynthMusic()
  }

  function setMusicEnabled(enabled: boolean) {
    if (musicEnabled === enabled) return
    musicEnabled = enabled
    if (enabled) {
      musicMood = 'title'
      if (unlocked && !musicStoppedByUser) resumeMusic?.()
      return
    }
    requestId++
    clearTrack(false)
    for (const track of trackVolumes.keys()) stopElement(track)
    stopSynthMusic(0)
  }

  function applySettings(value: AudioSettings) {
    settings = value
    if (music) {
      cancelFade(music)
      setTrackVolume(music, value.musicVolume)
      music.muted = value.muted
    }
    for (const effect of effects) {
      effect.volume = value.sfxVolume
      effect.muted = value.muted
    }
    ambientHandle?.setGain(value.musicVolume, value.muted)
    synthMusicHandle?.setGain(value.musicVolume * temporaryMusicGain, value.muted)
  }

  async function playAt(index: number, files: readonly string[], id: number): Promise<PlayResult> {
    if (!musicEnabled || id !== requestId) return 'superseded'
    const filename = files[index]
    if (filename === undefined) return 'unavailable'
    lastSelectedIndex = index
    if (currentTrack?.filename === filename && music && !music.paused) return 'playing'

    musicStoppedByUser = false
    stopSynthMusic()
    clearTrack(true)
    try {
      const audio = createAudio(`${assetBase}music/${encodeURIComponent(filename)}`)
      music = audio
      audio.loop = true
      setTrackVolume(audio, fadeMs > 0 ? 0 : settings.musicVolume)
      audio.muted = settings.muted
      await audio.play()

      if (id !== requestId) {
        stopElement(audio)
        return 'superseded'
      }
      if (fadeMs > 0) {
        fadeVolume(audio, 0, settings.musicVolume, fadeMs)
      }
      publish({ index, filename })
      return 'playing'
    } catch (error) {
      if (id !== requestId) return 'superseded'
      clearTrack(false)
      return error instanceof Error && error.name === 'NotAllowedError' ? 'blocked' : 'unavailable'
    }
  }

  async function playSelected(select: (files: readonly string[]) => number): Promise<void> {
    if (!musicEnabled) return
    const id = ++requestId
    const files = manifest ?? await loadMusicManifest()
    await playAt(select(files), files, id)
  }

  function playTrackByIndex(index: number): Promise<void> {
    return playSelected(() => Number.isSafeInteger(index) ? index : -1)
  }

  function playTrackByName(filename: string): Promise<void> {
    return playSelected((files) => files.indexOf(filename))
  }

  function nextTrack(): Promise<void> {
    return playSelected((files) => {
      if (!files.length) return -1
      return (lastSelectedIndex + 1) % files.length
    })
  }

  let stopDialogSound: (() => void) | undefined

  function playEffect(name: SfxName) {
    if (!unlocked || settings.muted) return

    if (!fileBackedEffects.has(name) || unavailableEffects.has(name)) {
      synth.playSfx(name, settings.sfxVolume)
      return
    }

    let audio: HTMLAudioElement
    try {
      audio = createAudio(preloadedEffectUrls.get(name) ?? `${assetBase}sfx/${name}.mp3`)
      audio.volume = settings.sfxVolume
    } catch {
      synth.playSfx(name, settings.sfxVolume)
      return
    }

    effects.add(audio)
    const release = () => {
      effects.delete(audio)
    }
    const stop = () => {
      if (!effects.has(audio)) return
      release()
      stopElement(audio)
    }
    const fail = (error?: unknown) => {
      if (!(error instanceof Error) || error.name !== 'NotAllowedError') {
        unavailableEffects.add(name)
        synth.playSfx(name, settings.sfxVolume)
      }
      release()
    }
    audio.addEventListener('ended', release, { once: true })
    audio.addEventListener('error', () => fail(), { once: true })
    try {
      void audio.play().catch(fail)
    } catch (error) {
      fail(error)
    }
    return stop
  }

  function preloadEffects() {
    if (createAudio !== defaultCreateAudio || typeof fetch !== 'function' || typeof URL === 'undefined' || typeof URL.createObjectURL !== 'function') return
    for (const name of fileBackedEffects) {
      if (preloadedEffectUrls.has(name)) continue
      void fetch(`${assetBase}sfx/${name}.mp3`)
        .then((res) => (res.ok ? res.blob() : null))
        .then((blob) => {
          if (blob && !preloadedEffectUrls.has(name)) {
            preloadedEffectUrls.set(name, URL.createObjectURL(blob))
          }
        })
        .catch(() => {})
    }
  }

  function init(target: EventTarget = window): () => void {
    if (musicEnabled) void loadMusicManifest()
    preloadEffects()
    unlocked = false
    musicStoppedByUser = false
    let disposed = false
    let starting = false
    let cancelled = false

    function removeGestureListeners() {
      target.removeEventListener('pointerdown', onGesture, { capture: true })
      target.removeEventListener('touchstart', onGesture, { capture: true })
      target.removeEventListener('click', onGesture, { capture: true })
      target.removeEventListener('keydown', onGesture, { capture: true })
    }

    const cancel = () => { cancelled = true }
    cancelAutoplay = cancel

    async function startFirstAvailable() {
      if (!musicEnabled) return
      starting = true
      const id = ++requestId
      const files = manifest ?? await loadMusicManifest()
      try {
        if (id !== requestId) return
        if (files.length === 0) {
          syncSynthMusic()
          removeGestureListeners()
          return
        }
        const first = Math.min(settings.currentTrackIndex, Math.max(0, files.length - 1))
        for (let offset = 0; offset < files.length; offset++) {
          const result = await playAt((first + offset) % files.length, files, id)
          if (result === 'blocked' || result === 'superseded') return
          if (result !== 'unavailable') break
        }
        removeGestureListeners()
      } finally {
        starting = false
      }
    }

    resumeMusic = () => { void startFirstAvailable() }

    function onGesture() {
      if (disposed) return
      unlocked = true
      syncAmbient()
      if (!musicEnabled || cancelled || currentTrack) {
        removeGestureListeners()
      } else if (musicEnabled && !starting) {
        void startFirstAvailable()
      }
    }

    // Capture unlocks audio before game key handlers can emit effects.
    target.addEventListener('pointerdown', onGesture, { capture: true })
    target.addEventListener('touchstart', onGesture, { capture: true })
    target.addEventListener('click', onGesture, { capture: true })
    target.addEventListener('keydown', onGesture, { capture: true })
    const subscriptions = [
      eventBus.on('OFFICE_HANDLE_TRIED', () => { playEffect('office_handle') }),
      eventBus.on('SFX_PLAY', ({ name }) => { playEffect(name) }),
      eventBus.on('AMBIENT_CHANGED', ({ scene }) => { setAmbient(scene) }),
      eventBus.on('MUSIC_MOOD_CHANGED', ({ mood }) => { setMusicMood(mood) }),
      eventBus.on('ROOM_CHANGED', () => { playEffect('door') }),
      eventBus.on('DIALOG_REVEAL_STARTED', () => {
        stopDialogSound?.()
        playEffect('dialog_blip')
        const timer = setInterval(() => {
          playEffect('dialog_blip')
        }, 68)
        stopDialogSound = () => { clearInterval(timer) }
      }),
      eventBus.on('DIALOG_REVEAL_STOPPED', () => {
        stopDialogSound?.()
        stopDialogSound = undefined
      }),
    ]

    return () => {
      disposed = true
      removeGestureListeners()
      for (const unsubscribe of subscriptions) unsubscribe()
      if (cancelAutoplay === cancel) cancelAutoplay = undefined
      resumeMusic = undefined
      clearTrack(false)
      for (const track of trackVolumes.keys()) stopElement(track)
      stopSynthMusic(0)
      stopAmbient(0)
      stopDialogSound?.()
      stopDialogSound = undefined
      for (const effect of effects) stopElement(effect)
      effects.clear()
      unlocked = false
    }
  }

  return {
    loadMusicManifest,
    playTrackByIndex,
    playTrackByName,
    nextTrack,
    stopMusic,
    setMusicEnabled,
    applySettings,
    setTemporaryMusicGain,
    releaseTemporaryMusicGain,
    setAmbient,
    setMusicMood,
    playSfx: playEffect,
    getAmbientScene: () => ambientScene,
    getMusicMood: () => musicMood,
    init,
    getCurrentTrack: () => currentTrack,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => { listeners.delete(listener) }
    },
  }
}

export const audioManager = createAudioManager({ fadeMs: 600, musicEnabled: false })

export function initAudioManager(): () => void {
  return audioManager.init()
}

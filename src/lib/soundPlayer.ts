import { useSyncExternalStore } from 'react'

/**
 * One shared Audio element for sound credits, the sound page, and the Upload preview.
 * Starting a sound stops whatever sound was playing, and it keeps playing on its own
 * even when the video or short next to it is paused.
 */
let audio: HTMLAudioElement | null = null
let currentId: string | null = null
let currentUrl: string | null = null
const listeners = new Set<() => void>()

function emit(): void {
  for (const listener of listeners) listener()
}

function element(): HTMLAudioElement {
  if (!audio) {
    audio = new Audio()
    audio.preload = 'none'
    audio.loop = true
    audio.volume = 0.7
    audio.addEventListener('pause', () => {
      if (currentId !== null && audio && audio.paused) {
        currentId = null
        emit()
      }
    })
    audio.addEventListener('error', () => {
      if (currentId !== null) {
        currentId = null
        emit()
      }
    })
  }
  return audio
}

function subscribe(listener: () => void): () => void {
  listeners.add(listener)
  return () => {
    listeners.delete(listener)
  }
}

export function toggleSound(sound: { id: string; audioUrl: string }): void {
  const el = element()
  if (currentId === sound.id) {
    el.pause()
    currentId = null
    emit()
    return
  }
  if (currentUrl !== sound.audioUrl) {
    el.src = sound.audioUrl
    currentUrl = sound.audioUrl
  }
  try {
    el.currentTime = 0
  } catch {
    // The clip is not loaded yet. It starts from the top anyway.
  }
  currentId = sound.id
  emit()
  void el.play().catch(() => {
    if (currentId === sound.id) {
      currentId = null
      emit()
    }
  })
}

export function stopSound(): void {
  if (audio && currentId !== null) {
    audio.pause()
    currentId = null
    emit()
  }
}

export function usePlayingSoundId(): string | null {
  return useSyncExternalStore(
    subscribe,
    () => currentId,
    () => null,
  )
}

import { useCallback } from 'react'

export function useSpeech(enabled: boolean) {
  return useCallback((text: string) => {
    if (!enabled) return
    try {
      if (!window.speechSynthesis || typeof SpeechSynthesisUtterance === 'undefined') return
      window.speechSynthesis.cancel()
      const utterance = new SpeechSynthesisUtterance(text)
      utterance.lang = 'ja-JP'
      window.speechSynthesis.speak(utterance)
    } catch {
      // Speech is optional.
    }
  }, [enabled])
}

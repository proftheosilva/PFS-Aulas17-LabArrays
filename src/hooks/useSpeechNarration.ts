import { useCallback, useEffect, useRef, useState } from 'react';

export interface SpeechNarrationHook {
  supported: boolean;
  voices: SpeechSynthesisVoice[];
  selectedVoiceURI: string;
  setSelectedVoiceURI: (uri: string) => void;
  voiceEnabled: boolean;
  setVoiceEnabled: (enabled: boolean) => void;
  isSpeaking: boolean;
  speak: (text: string, rate?: number) => void;
  stop: () => void;
}

export function useSpeechNarration(): SpeechNarrationHook {
  const supported =
    typeof window !== 'undefined' && 'speechSynthesis' in window;

  const [voices, setVoices] = useState<SpeechSynthesisVoice[]>([]);
  const [selectedVoiceURI, setSelectedVoiceURI] = useState<string>('');
  const [voiceEnabled, setVoiceEnabled] = useState<boolean>(true);
  const [isSpeaking, setIsSpeaking] = useState<boolean>(false);
  const utteranceRef = useRef<SpeechSynthesisUtterance | null>(null);

  useEffect(() => {
    if (!supported) return;

    const loadVoices = () => {
      const all = window.speechSynthesis.getVoices();
      const ptVoices = all.filter((v) =>
        v.lang.toLowerCase().startsWith('pt')
      );
      const list = ptVoices.length > 0 ? ptVoices : all;
      setVoices(list);

      setSelectedVoiceURI((prev) => {
        if (prev && list.some((v) => v.voiceURI === prev)) return prev;
        const preferred =
          list.find((v) => v.lang.toLowerCase() === 'pt-br') ?? list[0];
        return preferred ? preferred.voiceURI : '';
      });
    };

    loadVoices();
    window.speechSynthesis.addEventListener('voiceschanged', loadVoices);
    return () => {
      window.speechSynthesis.removeEventListener('voiceschanged', loadVoices);
    };
  }, [supported]);

  const stop = useCallback(() => {
    if (!supported) return;
    window.speechSynthesis.cancel();
    utteranceRef.current = null;
    setIsSpeaking(false);
  }, [supported]);

  const speak = useCallback(
    (text: string, rate = 1) => {
      if (!supported || !voiceEnabled || !text.trim()) {
        setIsSpeaking(false);
        return;
      }

      window.speechSynthesis.cancel();
      const utterance = new SpeechSynthesisUtterance(text);
      const match = voices.find((v) => v.voiceURI === selectedVoiceURI);
      if (match) {
        utterance.voice = match;
        utterance.lang = match.lang;
      } else {
        utterance.lang = 'pt-BR';
      }
      utterance.rate = Math.max(0.5, Math.min(1.8, rate));
      utterance.pitch = 1;

      utterance.onstart = () => setIsSpeaking(true);
      utterance.onend = () => setIsSpeaking(false);
      utterance.onerror = () => setIsSpeaking(false);

      utteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [supported, voiceEnabled, voices, selectedVoiceURI]
  );

  useEffect(() => {
    if (!voiceEnabled) {
      stop();
    }
  }, [voiceEnabled, stop]);

  useEffect(() => {
    return () => {
      if (supported) {
        window.speechSynthesis.cancel();
      }
    };
  }, [supported]);

  return {
    supported,
    voices,
    selectedVoiceURI,
    setSelectedVoiceURI,
    voiceEnabled,
    setVoiceEnabled,
    isSpeaking,
    speak,
    stop
  };
}

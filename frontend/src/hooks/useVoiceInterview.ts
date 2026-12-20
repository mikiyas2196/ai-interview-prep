'use client';

import { useState, useEffect, useRef, useCallback } from 'react';

interface UseVoiceInterviewOptions {
  onTranscript?: (transcript: string) => void;
  onStateChange?: (state: 'idle' | 'speaking' | 'listening') => void;
}

export function useVoiceInterview({
  onTranscript,
  onStateChange,
}: UseVoiceInterviewOptions = {}) {
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [interimTranscript, setInterimTranscript] = useState('');
  const [voiceError, setVoiceError] = useState<string | null>(null);
  const [autoSpeakEnabled, setAutoSpeakEnabled] = useState(false);
  const [speechSupported, setSpeechSupported] = useState(false);
  const [recognitionSupported, setRecognitionSupported] = useState(false);

  const recognitionRef = useRef<any>(null);
  const activeUtteranceRef = useRef<SpeechSynthesisUtterance | null>(null);
  const isUserStoppedRef = useRef<boolean>(true);
  const onFinalRef = useRef<((text: string) => void) | undefined>(undefined);

  // Check browser capability on mount
  useEffect(() => {
    if (typeof window !== 'undefined') {
      const hasSynthesis = 'speechSynthesis' in window;
      const hasRecognition = 'SpeechRecognition' in window || 'webkitSpeechRecognition' in window;
      setSpeechSupported(hasSynthesis);
      setRecognitionSupported(hasRecognition);
    }
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
      if (recognitionRef.current) {
        try {
          recognitionRef.current.abort();
        } catch (e) {
          // ignore
        }
      }
    };
  }, []);

  // Text-To-Speech (AI speaks questions aloud)
  const speakText = useCallback(
    (text: string, onEndCallback?: () => void) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) {
        setVoiceError('Speech synthesis is not supported in this browser.');
        return;
      }

      // Stop any active speech or recognition before speaking
      window.speechSynthesis.cancel();
      if (isListening && recognitionRef.current) {
        try {
          recognitionRef.current.stop();
        } catch (e) {
          // ignore
        }
        setIsListening(false);
      }

      // Strip markdown asterisks or quotes for natural speech
      const cleanedText = text
        .replace(/[*_#`]/g, '')
        .replace(/&quot;/g, '')
        .replace(/"/g, '')
        .trim();

      if (!cleanedText) return;

      const utterance = new SpeechSynthesisUtterance(cleanedText);
      utterance.rate = 0.95;
      utterance.pitch = 1.0;
      utterance.lang = 'en-US';

      // Pick high quality voice if available
      const voices = window.speechSynthesis.getVoices();
      const preferredVoice = voices.find(
        (v) =>
          v.lang.startsWith('en') &&
          (v.name.includes('Natural') ||
            v.name.includes('Google') ||
            v.name.includes('Samantha') ||
            v.name.includes('David') ||
            v.name.includes('Zira'))
      ) || voices.find((v) => v.lang.startsWith('en'));

      if (preferredVoice) {
        utterance.voice = preferredVoice;
      }

      utterance.onstart = () => {
        setIsSpeaking(true);
        setVoiceError(null);
        onStateChange?.('speaking');
      };

      utterance.onend = () => {
        setIsSpeaking(false);
        activeUtteranceRef.current = null;
        onStateChange?.('idle');
        onEndCallback?.();
      };

      utterance.onerror = (e) => {
        setIsSpeaking(false);
        activeUtteranceRef.current = null;
        onStateChange?.('idle');
        if (e.error !== 'canceled' && e.error !== 'interrupted') {
          console.warn('Speech synthesis error:', e);
        }
      };

      activeUtteranceRef.current = utterance;
      window.speechSynthesis.speak(utterance);
    },
    [isListening, onStateChange]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
    setIsSpeaking(false);
    activeUtteranceRef.current = null;
    onStateChange?.('idle');
  }, [onStateChange]);

  // Speech-To-Text (Candidate answers by voice)
  const startListening = useCallback(
    async (onFinalTranscript?: (text: string) => void) => {
      if (typeof window === 'undefined') return;

      const SpeechRecognitionClass =
        (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;

      if (!SpeechRecognitionClass) {
        setVoiceError('Speech recognition is not supported in this browser. Please use Chrome or Edge.');
        return;
      }

      // Request microphone permission up front so the browser prompts reliably and detects missing mics
      if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
        try {
          const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
          stream.getTracks().forEach((t) => t.stop());
        } catch (micErr: any) {
          if (micErr?.name === 'NotAllowedError' || micErr?.name === 'PermissionDeniedError') {
            setVoiceError('Microphone access was denied. Please allow microphone permission in your browser address bar.');
          } else if (micErr?.name === 'NotFoundError' || micErr?.name === 'DevicesNotFoundError') {
            setVoiceError('No microphone found. Please connect a microphone and try again.');
          } else {
            setVoiceError('Could not access microphone: ' + (micErr?.message || 'Unknown error'));
          }
          setIsListening(false);
          onStateChange?.('idle');
          return;
        }
      }

      // Stop speech synthesis if AI is speaking
      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
        setIsSpeaking(false);
      }

      isUserStoppedRef.current = false;
      onFinalRef.current = onFinalTranscript;

      // Stop previous instance if running
      if (recognitionRef.current) {
        const old = recognitionRef.current;
        recognitionRef.current = null;
        try {
          old.abort();
        } catch (e) {
          // ignore
        }
      }

      try {
        const recognition = new SpeechRecognitionClass();
        recognition.continuous = true;
        recognition.interimResults = true;
        recognition.lang = 'en-US';
        recognition.maxAlternatives = 1;

        recognition.onstart = () => {
          if (recognitionRef.current !== recognition) return;
          setIsListening(true);
          setVoiceError(null);
          setInterimTranscript('');
          onStateChange?.('listening');
        };

        recognition.onresult = (event: any) => {
          if (recognitionRef.current !== recognition) return;
          let currentInterim = '';
          let currentFinal = '';

          for (let i = event.resultIndex; i < event.results.length; ++i) {
            const transcriptChunk = event.results[i][0].transcript;
            if (event.results[i].isFinal) {
              currentFinal += transcriptChunk;
            } else {
              currentInterim += transcriptChunk;
            }
          }

          setInterimTranscript(currentInterim);

          if (currentFinal) {
            const trimmed = currentFinal.trim();
            if (trimmed) {
              if (onFinalRef.current) {
                onFinalRef.current(trimmed);
              } else {
                onTranscript?.(trimmed);
              }
            }
          }
        };

        recognition.onerror = (event: any) => {
          if (recognitionRef.current !== recognition) return;
          if (event.error === 'no-speech') {
            // Normal brief silence; onend will restart if user hasn't stopped
            return;
          }
          if (event.error === 'aborted' && isUserStoppedRef.current) {
            return;
          }

          console.warn('Speech recognition event error:', event.error);
          isUserStoppedRef.current = true;
          if (event.error === 'not-allowed' || event.error === 'service-not-allowed') {
            setVoiceError('Microphone permission is blocked. Please allow microphone access in your browser settings.');
          } else if (event.error === 'audio-capture') {
            setVoiceError('No microphone detected. Please check your audio input device.');
          } else if (event.error === 'network') {
            setVoiceError('Browser speech recognition service is unreachable (requires internet in Chrome/Edge).');
          } else {
            setVoiceError(`Voice recognition error (${event.error}). You can type your answer instead.`);
          }
          setIsListening(false);
          onStateChange?.('idle');
        };

        recognition.onend = () => {
          if (recognitionRef.current !== recognition) return;
          if (!isUserStoppedRef.current) {
            // Browser ended recognition after silence/timeout; seamlessly restart while user is still answering
            try {
              recognition.start();
              return;
            } catch (e) {
              // Fall through to stop
            }
          }
          setIsListening(false);
          setInterimTranscript('');
          onStateChange?.('idle');
        };

        recognitionRef.current = recognition;
        recognition.start();
      } catch (err: any) {
        console.error('Failed to start speech recognition:', err);
        isUserStoppedRef.current = true;
        setVoiceError('Could not start speech recognition: ' + (err.message || 'Unknown error'));
        setIsListening(false);
        onStateChange?.('idle');
      }
    },
    [onStateChange, onTranscript]
  );

  const stopListening = useCallback(() => {
    isUserStoppedRef.current = true;
    if (recognitionRef.current) {
      const current = recognitionRef.current;
      recognitionRef.current = null;
      try {
        current.stop();
      } catch (e) {
        // ignore
      }
    }
    setIsListening(false);
    setInterimTranscript('');
    onStateChange?.('idle');
  }, [onStateChange]);

  const toggleListening = useCallback(
    (onFinalTranscript?: (text: string) => void) => {
      if (isListening) {
        stopListening();
      } else {
        startListening(onFinalTranscript);
      }
    },
    [isListening, startListening, stopListening]
  );

  return {
    isSpeaking,
    isListening,
    interimTranscript,
    voiceError,
    speechSupported,
    recognitionSupported,
    autoSpeakEnabled,
    setAutoSpeakEnabled,
    speakText,
    stopSpeaking,
    startListening,
    stopListening,
    toggleListening,
    setVoiceError,
  };
}

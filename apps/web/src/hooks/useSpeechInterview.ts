import { useCallback, useEffect, useRef, useState } from 'react';

interface SpeechAlternative {
  transcript: string;
}

interface SpeechResult {
  0: SpeechAlternative;
  isFinal: boolean;
}

interface SpeechResultEvent {
  results: ArrayLike<SpeechResult>;
}

interface SpeechErrorEvent {
  error: string;
}

interface SpeechRecognitionLike {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechResultEvent) => void) | null;
  onerror: ((event: SpeechErrorEvent) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

interface SpeechWindow extends Window {
  SpeechRecognition?: new () => SpeechRecognitionLike;
  webkitSpeechRecognition?: new () => SpeechRecognitionLike;
}

interface UseSpeechInterviewOptions {
  onTranscriptChange?: (value: string) => void;
}

export const useSpeechInterview = (options: UseSpeechInterviewOptions = {}) => {
  const [transcript, setTranscript] = useState('');
  const [isListening, setIsListening] = useState(false);
  const [isSpeaking, setIsSpeaking] = useState(false);
  const [speechError, setSpeechError] = useState('');

  const recognitionRef = useRef<SpeechRecognitionLike | null>(null);

  const onTranscriptChangeRef = useRef(options.onTranscriptChange);

  useEffect(() => {
    onTranscriptChangeRef.current = options.onTranscriptChange;
  }, [options.onTranscriptChange]);

  const speechWindow = typeof window !== 'undefined' ? (window as SpeechWindow) : undefined;

  const Recognition = speechWindow?.SpeechRecognition ?? speechWindow?.webkitSpeechRecognition;

  const isSpeechRecognitionSupported = Boolean(Recognition);

  const isTextToSpeechSupported = typeof window !== 'undefined' && 'speechSynthesis' in window;

  const speakQuestion = useCallback(
    (question: string) => {
      if (!isTextToSpeechSupported) {
        setSpeechError('Text-to-speech is not supported in this browser.');
        return;
      }

      window.speechSynthesis.cancel();

      const utterance = new SpeechSynthesisUtterance(question);

      utterance.lang = 'en-IN';
      utterance.rate = 0.95;
      utterance.pitch = 1;

      utterance.onstart = () => {
        setIsSpeaking(true);
        setSpeechError('');
      };

      utterance.onend = () => {
        setIsSpeaking(false);
      };

      utterance.onerror = () => {
        setIsSpeaking(false);
        setSpeechError('Unable to play the question audio.');
      };

      window.speechSynthesis.speak(utterance);
    },
    [isTextToSpeechSupported]
  );

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }

    setIsSpeaking(false);
  }, []);

  const startListening = useCallback(() => {
    if (!Recognition) {
      setSpeechError('Speech recognition is not supported in this browser.');
      return;
    }

    if (recognitionRef.current) {
      return;
    }

    setSpeechError('');
    setTranscript('');

    const recognition = new Recognition();

    recognition.continuous = true;
    recognition.interimResults = true;
    recognition.lang = 'en-IN';

    recognition.onresult = (event) => {
      let completeTranscript = '';

      for (let index = 0; index < event.results.length; index += 1) {
        completeTranscript += `${event.results[index][0].transcript} `;
      }

      const finalTranscript = completeTranscript.trim();

      setTranscript(finalTranscript);

      onTranscriptChangeRef.current?.(finalTranscript);
    };

    recognition.onerror = (event) => {
      setSpeechError(`Microphone error: ${event.error}`);
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognition.onend = () => {
      setIsListening(false);
      recognitionRef.current = null;
    };

    recognitionRef.current = recognition;

    try {
      recognition.start();
      setIsListening(true);
    } catch {
      recognitionRef.current = null;
      setIsListening(false);
      setSpeechError('Could not start speech recognition. Try again.');
    }
  }, [Recognition]);

  const stopListening = useCallback(() => {
    recognitionRef.current?.stop();
    setIsListening(false);
  }, []);

  useEffect(() => {
    return () => {
      recognitionRef.current?.abort();

      if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
        window.speechSynthesis.cancel();
      }
    };
  }, []);

  return {
    transcript,
    setTranscript,
    isListening,
    isSpeaking,
    speechError,
    isSpeechRecognitionSupported,
    isTextToSpeechSupported,
    speakQuestion,
    stopSpeaking,
    startListening,
    stopListening,
  };
};

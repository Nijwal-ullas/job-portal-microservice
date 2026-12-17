import { useCallback, useEffect, useRef, useState } from 'react';

import type { ReactNode } from 'react';

import { InterviewSessionContext } from './InterviewSessionContext';

interface InterviewSessionProviderProps {
  children: ReactNode;
}

export const InterviewSessionProvider = ({ children }: InterviewSessionProviderProps) => {
  const [cameraStream, setCameraStreamState] = useState<MediaStream | null>(null);

  const [screenStream, setScreenStreamState] = useState<MediaStream | null>(null);

  const [isOnline, setIsOnline] = useState(navigator.onLine);

  const cameraStreamRef = useRef<MediaStream | null>(null);
  const screenStreamRef = useRef<MediaStream | null>(null);

  const setCameraStream = useCallback((stream: MediaStream | null) => {
    cameraStreamRef.current = stream;
    setCameraStreamState(stream);
  }, []);

  const setScreenStream = useCallback((stream: MediaStream | null) => {
    screenStreamRef.current = stream;
    setScreenStreamState(stream);
  }, []);

  const stopMedia = useCallback(() => {
    cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
    screenStreamRef.current?.getTracks().forEach((track) => track.stop());

    cameraStreamRef.current = null;
    screenStreamRef.current = null;

    setCameraStreamState(null);
    setScreenStreamState(null);
  }, []);

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  useEffect(() => {
    return () => {
      cameraStreamRef.current?.getTracks().forEach((track) => track.stop());
      screenStreamRef.current?.getTracks().forEach((track) => track.stop());
    };
  }, []);

  return (
    <InterviewSessionContext.Provider
      value={{
        cameraStream,
        screenStream,
        isOnline,
        setCameraStream,
        setScreenStream,
        stopMedia,
      }}
    >
      {children}
    </InterviewSessionContext.Provider>
  );
};

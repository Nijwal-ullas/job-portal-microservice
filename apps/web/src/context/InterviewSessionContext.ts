import { createContext } from 'react';

export interface InterviewSessionContextType {
  cameraStream: MediaStream | null;
  screenStream: MediaStream | null;
  isOnline: boolean;
  setCameraStream: (stream: MediaStream | null) => void;
  setScreenStream: (stream: MediaStream | null) => void;
  stopMedia: () => void;
}

export const InterviewSessionContext = createContext<InterviewSessionContextType | null>(null);

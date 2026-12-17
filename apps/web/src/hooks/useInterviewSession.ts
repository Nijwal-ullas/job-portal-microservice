import { useContext } from 'react';
import { InterviewSessionContext } from '../context/InterviewSessionContext';

export const useInterviewSession = () => {
  const context = useContext(InterviewSessionContext);

  if (!context) {
    throw new Error('useInterviewSession must be used inside InterviewSessionProvider');
  }

  return context;
};

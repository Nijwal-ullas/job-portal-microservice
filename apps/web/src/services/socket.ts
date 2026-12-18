import { io } from 'socket.io-client';

const SOCKET_URL = 'http://localhost:4010';

export const createMessageSocket = (accessToken: string) => {
  return io(SOCKET_URL, {
    path: '/socket.io',
    auth: {
      token: accessToken,
    },
    transports: ['websocket', 'polling'],
    autoConnect: false,
    reconnection: true,
    reconnectionAttempts: 5,
    reconnectionDelay: 1000,
  });
};

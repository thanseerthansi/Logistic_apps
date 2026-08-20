import { io, Socket } from 'socket.io-client';
import { SOCKET_URL } from '../config/constants';

let trackingSocket: Socket | null = null;

export function initTrackingSocket(): Socket {
  if (!trackingSocket) {
    trackingSocket = io(`${SOCKET_URL}/tracking`, {
      transports: ['websocket'],
      autoConnect: true,
    });

    trackingSocket.on('connect', () => {
      console.log('Driver connected to tracking gateway socket:', trackingSocket?.id);
    });

    trackingSocket.on('disconnect', () => {
      console.log('Driver disconnected from tracking gateway socket');
    });
  }

  return trackingSocket;
}

export function emitLocationUpdate(driverId: string, lat: number, lng: number, shipmentId?: string) {
  const socket = initTrackingSocket();
  if (socket.connected) {
    socket.emit('driver_location_update', {
      driverId,
      lat,
      lng,
      shipmentId,
    });
  }
}

export function disconnectTrackingSocket() {
  if (trackingSocket) {
    trackingSocket.disconnect();
    trackingSocket = null;
  }
}

import {
  WebSocketGateway,
  WebSocketServer,
  SubscribeMessage,
  MessageBody,
  ConnectedSocket,
  OnGatewayConnection,
  OnGatewayDisconnect,
} from '@nestjs/websockets';
import { Server, Socket } from 'socket.io';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../../prisma/prisma.service';

export interface LocationPayload {
  driverId: string;
  lat: number;
  lng: number;
  shipmentId?: string;
  tripId?: string;
}

export interface SubscribePayload {
  shipmentId: string;
}

@WebSocketGateway({
  cors: {
    origin: '*',
  },
  namespace: 'tracking',
})
export class TrackingGateway implements OnGatewayConnection, OnGatewayDisconnect {
  @WebSocketServer()
  server: Server;

  private readonly logger = new Logger(TrackingGateway.name);

  constructor(private readonly prisma: PrismaService) {}

  handleConnection(client: Socket) {
    this.logger.log(`Client connected to tracking socket: ${client.id}`);
  }

  handleDisconnect(client: Socket) {
    this.logger.log(`Client disconnected from tracking socket: ${client.id}`);
  }

  @SubscribeMessage('subscribe_shipment')
  handleSubscribeShipment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SubscribePayload,
  ) {
    const room = `shipment_${payload.shipmentId}`;
    client.join(room);
    this.logger.log(`Socket ${client.id} joined tracking room: ${room}`);
    return { status: 'subscribed', room };
  }

  @SubscribeMessage('unsubscribe_shipment')
  handleUnsubscribeShipment(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: SubscribePayload,
  ) {
    const room = `shipment_${payload.shipmentId}`;
    client.leave(room);
    this.logger.log(`Socket ${client.id} left tracking room: ${room}`);
    return { status: 'unsubscribed', room };
  }

  @SubscribeMessage('driver_location_update')
  async handleDriverLocationUpdate(
    @ConnectedSocket() client: Socket,
    @MessageBody() payload: LocationPayload,
  ) {
    this.logger.log(
      `Driver ${payload.driverId} location update: (${payload.lat}, ${payload.lng})`,
    );

    // Update driver coordinates in database
    await this.prisma.driver.update({
      where: { id: payload.driverId },
      data: {
        currentLat: payload.lat,
        currentLng: payload.lng,
      },
    });

    const updateData = {
      driverId: payload.driverId,
      lat: payload.lat,
      lng: payload.lng,
      timestamp: new Date().toISOString(),
    };

    // If specific shipmentId provided, broadcast to that shipment room
    if (payload.shipmentId) {
      this.server.to(`shipment_${payload.shipmentId}`).emit('location_updated', updateData);
    }

    // Broadcast globally to dispatch board listener room
    this.server.to('dispatch_board').emit('fleet_location_updated', updateData);

    return { status: 'location_updated', timestamp: updateData.timestamp };
  }

  @SubscribeMessage('subscribe_dispatch_board')
  handleSubscribeDispatchBoard(@ConnectedSocket() client: Socket) {
    client.join('dispatch_board');
    this.logger.log(`Socket ${client.id} joined dispatch board live tracking`);
    return { status: 'subscribed', room: 'dispatch_board' };
  }
}

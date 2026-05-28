import { WebSocketServer, WebSocket } from 'ws';
import { Server } from 'node:http';

export class AvailabilityGateway {
  private readonly wss: WebSocketServer;

  constructor(server: Server) {
    this.wss = new WebSocketServer({ server, path: '/ws/availability' });
  }

  publish(payload: unknown) {
    const message = JSON.stringify(payload);
    for (const client of this.wss.clients) {
      if (client.readyState === WebSocket.OPEN) {
        client.send(message);
      }
    }
  }
}

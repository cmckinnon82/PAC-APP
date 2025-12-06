import { AppState, AppStateStatus, Platform } from "react-native";
import { teamApiClient } from "./teamApi";

const WS_BASE_URL = "wss://pioneerathleticcenter.com/ws/chat";
const RECONNECT_BASE_DELAY = 1000;
const RECONNECT_MAX_DELAY = 30000;
const RECONNECT_MAX_ATTEMPTS = 10;

type ConnectionState = "disconnected" | "connecting" | "connected" | "reconnecting";

interface ChatSocketMessage {
  type: string;
  roomId?: number;
  roomIds?: number[];
  message?: unknown;
  messageId?: number;
  memberId?: number;
  isTyping?: boolean;
  content?: string;
  emoji?: string;
}

type MessageHandler = (message: ChatSocketMessage) => void;
type ConnectionHandler = (state: ConnectionState) => void;

class TeamChatSocketService {
  private socket: WebSocket | null = null;
  private connectionState: ConnectionState = "disconnected";
  private currentRoomId: number | null = null;
  private reconnectAttempts = 0;
  private reconnectTimeout: ReturnType<typeof setTimeout> | null = null;
  private messageHandlers: Set<MessageHandler> = new Set();
  private connectionHandlers: Set<ConnectionHandler> = new Set();
  private appStateSubscription: { remove: () => void } | null = null;
  private lastAppState: AppStateStatus = "active";
  private pendingMessages: ChatSocketMessage[] = [];

  constructor() {
    this.setupAppStateListener();
  }

  private setupAppStateListener() {
    this.appStateSubscription = AppState.addEventListener("change", this.handleAppStateChange);
  }

  private handleAppStateChange = (nextAppState: AppStateStatus) => {
    const wasBackground = this.lastAppState.match(/inactive|background/);
    const isNowActive = nextAppState === "active";

    if (wasBackground && isNowActive) {
      console.log("[ChatSocket] App returned to foreground, reconnecting...");
      this.reconnect();
    } else if (this.lastAppState === "active" && nextAppState.match(/inactive|background/)) {
      console.log("[ChatSocket] App going to background, closing connection...");
      this.disconnect(false);
    }

    this.lastAppState = nextAppState;
  };

  private setConnectionState(state: ConnectionState) {
    this.connectionState = state;
    this.connectionHandlers.forEach((handler) => handler(state));
  }

  connect(roomId?: number): void {
    if (this.connectionState === "connecting" || this.connectionState === "connected") {
      if (roomId && roomId !== this.currentRoomId) {
        this.joinRoom(roomId);
      }
      return;
    }

    const token = teamApiClient.getToken();
    if (!token) {
      console.warn("[ChatSocket] Cannot connect: No auth token available");
      return;
    }

    this.currentRoomId = roomId || this.currentRoomId;
    this.setConnectionState("connecting");

    const wsUrl = roomId 
      ? `${WS_BASE_URL}?token=${encodeURIComponent(token)}&roomId=${roomId}`
      : `${WS_BASE_URL}?token=${encodeURIComponent(token)}`;

    console.log("[ChatSocket] Connecting to:", wsUrl.replace(token, "***"));

    try {
      this.socket = new WebSocket(wsUrl);
      this.socket.onopen = this.handleOpen;
      this.socket.onmessage = this.handleMessage;
      this.socket.onerror = this.handleError;
      this.socket.onclose = this.handleClose;
    } catch (error) {
      console.error("[ChatSocket] Failed to create WebSocket:", error);
      this.setConnectionState("disconnected");
      this.scheduleReconnect();
    }
  }

  private handleOpen = () => {
    console.log("[ChatSocket] Connected successfully");
    this.setConnectionState("connected");
    this.reconnectAttempts = 0;

    this.flushPendingMessages();

    if (this.currentRoomId) {
      this.joinRoom(this.currentRoomId);
    }
  };

  private handleMessage = (event: MessageEvent) => {
    try {
      const data: ChatSocketMessage = JSON.parse(event.data);
      console.log("[ChatSocket] Received:", data.type, data.roomId || "");

      this.messageHandlers.forEach((handler) => handler(data));
    } catch (error) {
      console.error("[ChatSocket] Failed to parse message:", error);
    }
  };

  private handleError = (error: Event) => {
    console.error("[ChatSocket] WebSocket error:", error);
  };

  private handleClose = (event: CloseEvent) => {
    console.log("[ChatSocket] Connection closed:", event.code, event.reason);
    this.socket = null;

    if (this.connectionState !== "disconnected") {
      this.setConnectionState("disconnected");
      
      if (this.lastAppState === "active") {
        this.scheduleReconnect();
      }
    }
  };

  private scheduleReconnect() {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
    }

    if (this.reconnectAttempts >= RECONNECT_MAX_ATTEMPTS) {
      console.warn("[ChatSocket] Max reconnect attempts reached");
      return;
    }

    const delay = Math.min(
      RECONNECT_BASE_DELAY * Math.pow(2, this.reconnectAttempts) + Math.random() * 1000,
      RECONNECT_MAX_DELAY
    );

    console.log(`[ChatSocket] Scheduling reconnect in ${Math.round(delay)}ms (attempt ${this.reconnectAttempts + 1})`);

    this.reconnectTimeout = setTimeout(() => {
      this.reconnectAttempts++;
      this.setConnectionState("reconnecting");
      this.connect(this.currentRoomId || undefined);
    }, delay);
  }

  reconnect(): void {
    this.disconnect(false);
    this.reconnectAttempts = 0;
    this.connect(this.currentRoomId || undefined);
  }

  disconnect(clearRoom = true): void {
    if (this.reconnectTimeout) {
      clearTimeout(this.reconnectTimeout);
      this.reconnectTimeout = null;
    }

    if (this.socket) {
      this.socket.onopen = null;
      this.socket.onmessage = null;
      this.socket.onerror = null;
      this.socket.onclose = null;
      
      if (this.socket.readyState === WebSocket.OPEN || this.socket.readyState === WebSocket.CONNECTING) {
        this.socket.close(1000, "Client disconnect");
      }
      this.socket = null;
    }

    if (clearRoom) {
      this.currentRoomId = null;
    }
    
    this.setConnectionState("disconnected");
  }

  joinRoom(roomId: number): void {
    this.currentRoomId = roomId;
    this.send({ type: "join_room", roomId });
  }

  leaveRoom(roomId: number): void {
    this.send({ type: "leave_room", roomId });
    if (this.currentRoomId === roomId) {
      this.currentRoomId = null;
    }
  }

  sendMessage(roomId: number, content: string): void {
    this.send({ type: "send_message", roomId, content });
  }

  sendTyping(roomId: number, isTyping: boolean): void {
    this.send({ type: "typing", roomId, isTyping });
  }

  sendReaction(roomId: number, messageId: number, emoji: string): void {
    console.log("[ChatSocket] Sending add_reaction:", roomId, messageId, emoji);
    this.send({ type: "add_reaction", roomId, messageId, emoji });
  }

  removeReaction(roomId: number, messageId: number, emoji: string): void {
    this.send({ type: "remove_reaction", roomId, messageId, emoji });
  }

  private send(message: ChatSocketMessage): void {
    if (this.socket?.readyState === WebSocket.OPEN) {
      this.socket.send(JSON.stringify(message));
    } else {
      if (message.type === "send_message") {
        this.pendingMessages.push(message);
      }
      console.warn("[ChatSocket] Cannot send, socket not open. State:", this.connectionState);
    }
  }

  private flushPendingMessages(): void {
    while (this.pendingMessages.length > 0) {
      const message = this.pendingMessages.shift();
      if (message) {
        this.send(message);
      }
    }
  }

  onMessage(handler: MessageHandler): () => void {
    this.messageHandlers.add(handler);
    return () => this.messageHandlers.delete(handler);
  }

  onConnectionChange(handler: ConnectionHandler): () => void {
    this.connectionHandlers.add(handler);
    handler(this.connectionState);
    return () => this.connectionHandlers.delete(handler);
  }

  getConnectionState(): ConnectionState {
    return this.connectionState;
  }

  isConnected(): boolean {
    return this.connectionState === "connected";
  }

  getCurrentRoomId(): number | null {
    return this.currentRoomId;
  }

  destroy(): void {
    this.disconnect();
    this.messageHandlers.clear();
    this.connectionHandlers.clear();
    this.pendingMessages = [];
    
    if (this.appStateSubscription) {
      this.appStateSubscription.remove();
      this.appStateSubscription = null;
    }
  }
}

export const teamChatSocket = new TeamChatSocketService();

export type { ChatSocketMessage, ConnectionState };

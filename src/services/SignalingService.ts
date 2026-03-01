import io, { Socket } from 'socket.io-client';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { RTCIceCandidateType, RTCSessionDescriptionType } from 'react-native-webrtc';

export interface SignalingEventHandlers {
  onCallOffer?: (data: {
    callId: string;
    offer: RTCSessionDescriptionType;
    callerInfo: any;
  }) => void;
  onCallAnswer?: (data: { callId: string; answer: RTCSessionDescriptionType }) => void;
  onIceCandidate?: (data: { callId: string; candidate: RTCIceCandidateType }) => void;
  onCallRejected?: (data: { callId: string; reason?: string }) => void;
  onCallEnded?: (data: { callId: string; reason?: string }) => void;
  onCallCancelled?: (data: { callId: string }) => void;
  onUserOnline?: (data: { userId: string }) => void;
  onUserOffline?: (data: { userId: string }) => void;
  onConnectionStateChange?: (connected: boolean) => void;
}

class SignalingService {
  private socket: Socket | null = null;
  private connected = false;
  private eventHandlers: SignalingEventHandlers = {};
  private serverUrl = 'http://localhost:3001'; // Will be configurable
  private userId: string | null = null;
  private reconnectAttempts = 0;
  private maxReconnectAttempts = 5;

  /**
   * Initialize signaling service
   */
  async initialize(serverUrl?: string): Promise<void> {
    try {
      console.log('🌐 Initializing Signaling Service...');

      if (serverUrl) {
        this.serverUrl = serverUrl;
      }

      // Get user ID from storage
      this.userId = await AsyncStorage.getItem('userId');
      if (!this.userId) {
        throw new Error('User ID not found. Please login first.');
      }

      await this.connect();
      console.log('✅ Signaling Service initialized successfully');
    } catch (error) {
      console.error('❌ Signaling Service initialization failed:', error);
      throw error;
    }
  }

  /**
   * Connect to signaling server
   */
  private async connect(): Promise<void> {
    try {
      console.log('🔌 Connecting to signaling server:', this.serverUrl);

      this.socket = io(this.serverUrl, {
        transports: ['websocket'],
        timeout: 10000,
        query: {
          userId: this.userId,
        },
      });

      this.setupSocketEventListeners();

      return new Promise((resolve, reject) => {
        if (!this.socket) {
          reject(new Error('Socket not initialized'));
          return;
        }

        this.socket.on('connect', () => {
          console.log('✅ Connected to signaling server');
          this.connected = true;
          this.reconnectAttempts = 0;

          if (this.eventHandlers.onConnectionStateChange) {
            this.eventHandlers.onConnectionStateChange(true);
          }

          resolve();
        });

        this.socket.on('connect_error', error => {
          console.error('❌ Connection error:', error);
          this.connected = false;

          if (this.eventHandlers.onConnectionStateChange) {
            this.eventHandlers.onConnectionStateChange(false);
          }

          reject(error);
        });
      });
    } catch (error) {
      console.error('❌ Failed to connect to signaling server:', error);
      throw error;
    }
  }

  /**
   * Setup socket event listeners
   */
  private setupSocketEventListeners(): void {
    if (!this.socket) return;

    // Connection events
    this.socket.on('disconnect', reason => {
      console.log('🔌 Disconnected from signaling server:', reason);
      this.connected = false;

      if (this.eventHandlers.onConnectionStateChange) {
        this.eventHandlers.onConnectionStateChange(false);
      }

      // Auto-reconnect
      this.handleReconnection();
    });

    // Call signaling events
    this.socket.on('call-offer', data => {
      console.log('📞 Received call offer:', data.callId);
      if (this.eventHandlers.onCallOffer) {
        this.eventHandlers.onCallOffer(data);
      }
    });

    this.socket.on('call-answer', data => {
      console.log('📞 Received call answer:', data.callId);
      if (this.eventHandlers.onCallAnswer) {
        this.eventHandlers.onCallAnswer(data);
      }
    });

    this.socket.on('ice-candidate', data => {
      console.log('🧊 Received ICE candidate:', data.callId);
      if (this.eventHandlers.onIceCandidate) {
        this.eventHandlers.onIceCandidate(data);
      }
    });

    this.socket.on('call-rejected', data => {
      console.log('❌ Call rejected:', data.callId);
      if (this.eventHandlers.onCallRejected) {
        this.eventHandlers.onCallRejected(data);
      }
    });

    this.socket.on('call-ended', data => {
      console.log('📞 Call ended:', data.callId);
      if (this.eventHandlers.onCallEnded) {
        this.eventHandlers.onCallEnded(data);
      }
    });

    this.socket.on('call-cancelled', data => {
      console.log('❌ Call cancelled:', data.callId);
      if (this.eventHandlers.onCallCancelled) {
        this.eventHandlers.onCallCancelled(data);
      }
    });

    // User presence events
    this.socket.on('user-online', data => {
      console.log('🟢 User online:', data.userId);
      if (this.eventHandlers.onUserOnline) {
        this.eventHandlers.onUserOnline(data);
      }
    });

    this.socket.on('user-offline', data => {
      console.log('🔴 User offline:', data.userId);
      if (this.eventHandlers.onUserOffline) {
        this.eventHandlers.onUserOffline(data);
      }
    });

    // Error handling
    this.socket.on('error', error => {
      console.error('🚨 Socket error:', error);
    });
  }

  /**
   * Handle reconnection logic
   */
  private handleReconnection(): void {
    if (this.reconnectAttempts < this.maxReconnectAttempts) {
      this.reconnectAttempts++;
      const delay = Math.min(1000 * Math.pow(2, this.reconnectAttempts), 30000);

      console.log(
        `🔄 Attempting to reconnect (${this.reconnectAttempts}/${this.maxReconnectAttempts}) in ${delay}ms`,
      );

      setTimeout(() => {
        this.connect().catch(error => {
          console.error('❌ Reconnection failed:', error);
        });
      }, delay);
    } else {
      console.error('❌ Max reconnection attempts reached');
    }
  }

  /**
   * Send call offer
   */
  sendCallOffer(data: {
    callId: string;
    targetUserId: string;
    offer: RTCSessionDescriptionType;
    callerInfo: any;
    callType: 'audio' | 'video';
  }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot send call offer: not connected');
      return;
    }

    console.log('📤 Sending call offer:', data.callId);
    this.socket?.emit('call-offer', data);
  }

  /**
   * Send call answer
   */
  sendCallAnswer(data: {
    callId: string;
    targetUserId: string;
    answer: RTCSessionDescriptionType;
  }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot send call answer: not connected');
      return;
    }

    console.log('📤 Sending call answer:', data.callId);
    this.socket?.emit('call-answer', data);
  }

  /**
   * Send ICE candidate
   */
  sendIceCandidate(data: {
    callId: string;
    targetUserId: string;
    candidate: RTCIceCandidateType;
  }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot send ICE candidate: not connected');
      return;
    }

    console.log('📤 Sending ICE candidate:', data.callId);
    this.socket?.emit('ice-candidate', data);
  }

  /**
   * Reject call
   */
  rejectCall(data: { callId: string; targetUserId: string; reason?: string }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot reject call: not connected');
      return;
    }

    console.log('📤 Rejecting call:', data.callId);
    this.socket?.emit('call-rejected', data);
  }

  /**
   * End call
   */
  endCall(data: { callId: string; targetUserId: string; reason?: string }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot end call: not connected');
      return;
    }

    console.log('📤 Ending call:', data.callId);
    this.socket?.emit('call-ended', data);
  }

  /**
   * Cancel call
   */
  cancelCall(data: { callId: string; targetUserId: string }): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot cancel call: not connected');
      return;
    }

    console.log('📤 Cancelling call:', data.callId);
    this.socket?.emit('call-cancelled', data);
  }

  /**
   * Update user presence
   */
  updatePresence(status: 'online' | 'offline' | 'busy' | 'away'): void {
    if (!this.isConnected()) {
      console.error('❌ Cannot update presence: not connected');
      return;
    }

    console.log('📤 Updating presence:', status);
    this.socket?.emit('update-presence', { status });
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: SignalingEventHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  /**
   * Check if connected
   */
  isConnected(): boolean {
    return this.connected && this.socket?.connected === true;
  }

  /**
   * Get current user ID
   */
  getUserId(): string | null {
    return this.userId;
  }

  /**
   * Set user ID
   */
  async setUserId(userId: string): Promise<void> {
    this.userId = userId;
    await AsyncStorage.setItem('userId', userId);

    // Reconnect with new user ID
    if (this.socket) {
      this.disconnect();
      await this.connect();
    }
  }

  /**
   * Disconnect from signaling server
   */
  disconnect(): void {
    if (this.socket) {
      console.log('🔌 Disconnecting from signaling server');
      this.socket.disconnect();
      this.socket = null;
      this.connected = false;

      if (this.eventHandlers.onConnectionStateChange) {
        this.eventHandlers.onConnectionStateChange(false);
      }
    }
  }

  /**
   * Get connection status
   */
  getConnectionStatus(): {
    connected: boolean;
    reconnectAttempts: number;
    userId: string | null;
  } {
    return {
      connected: this.connected,
      reconnectAttempts: this.reconnectAttempts,
      userId: this.userId,
    };
  }
}

export default new SignalingService();

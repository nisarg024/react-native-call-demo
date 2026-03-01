import {
  RTCPeerConnection,
  RTCIceCandidate,
  RTCSessionDescription,
  RTCView,
  MediaStream,
  MediaStreamTrack,
  mediaDevices,
  RTCIceCandidateType,
  RTCSessionDescriptionType,
} from 'react-native-webrtc';

export interface WebRTCConfig {
  iceServers: Array<{
    urls: string | string[];
    username?: string;
    credential?: string;
  }>;
}

export interface CallSession {
  callId: string;
  isInitiator: boolean;
  remoteUserId: string;
  callType: 'audio' | 'video';
}

export interface WebRTCEventHandlers {
  onLocalStream?: (stream: MediaStream) => void;
  onRemoteStream?: (stream: MediaStream) => void;
  onConnectionStateChange?: (state: string) => void;
  onCallEnded?: () => void;
  onError?: (error: any) => void;
}

class WebRTCService {
  private peerConnection: RTCPeerConnection | null = null;
  private localStream: MediaStream | null = null;
  private remoteStream: MediaStream | null = null;
  private eventHandlers: WebRTCEventHandlers = {};
  private currentSession: CallSession | null = null;

  private config: WebRTCConfig = {
    iceServers: [
      { urls: 'stun:stun.l.google.com:19302' },
      { urls: 'stun:stun1.l.google.com:19302' },
      { urls: 'stun:stun2.l.google.com:19302' },
      // Add TURN servers for production
      // {
      //   urls: 'turn:your-turn-server.com:3478',
      //   username: 'your-username',
      //   credential: 'your-password'
      // }
    ],
  };

  /**
   * Initialize WebRTC service
   */
  async initialize(): Promise<void> {
    try {
      console.log('🚀 Initializing WebRTC Service...');
      // WebRTC is ready to use
      console.log('✅ WebRTC Service initialized successfully');
    } catch (error) {
      console.error('❌ WebRTC initialization failed:', error);
      throw error;
    }
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: WebRTCEventHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  /**
   * Start a call session
   */
  async startCall(session: CallSession): Promise<void> {
    try {
      console.log('📞 Starting WebRTC call:', session);
      this.currentSession = session;

      // Create peer connection
      await this.createPeerConnection();

      // Get local media stream
      await this.getLocalStream(session.callType);

      if (session.isInitiator) {
        // Create and send offer
        await this.createOffer();
      }

      console.log('✅ WebRTC call started successfully');
    } catch (error) {
      console.error('❌ Failed to start WebRTC call:', error);
      if (this.eventHandlers.onError) {
        this.eventHandlers.onError(error);
      }
    }
  }

  /**
   * Answer incoming call
   */
  async answerCall(session: CallSession): Promise<void> {
    try {
      console.log('📱 Answering WebRTC call:', session);
      this.currentSession = session;

      // Create peer connection
      await this.createPeerConnection();

      // Get local media stream
      await this.getLocalStream(session.callType);

      console.log('✅ Ready to receive offer and create answer');
    } catch (error) {
      console.error('❌ Failed to answer WebRTC call:', error);
      if (this.eventHandlers.onError) {
        this.eventHandlers.onError(error);
      }
    }
  }

  /**
   * Create peer connection
   */
  private async createPeerConnection(): Promise<void> {
    try {
      this.peerConnection = new RTCPeerConnection(this.config);

      // Handle ICE candidates
      this.peerConnection.onicecandidate = event => {
        if (event.candidate) {
          console.log('🧊 New ICE candidate:', event.candidate);
          // Send ICE candidate to remote peer via signaling server
          this.sendSignalingMessage({
            type: 'ice-candidate',
            candidate: event.candidate,
            callId: this.currentSession?.callId,
          });
        }
      };

      // Handle remote stream
      this.peerConnection.onaddstream = event => {
        console.log('📺 Remote stream received');
        this.remoteStream = event.stream;
        if (this.eventHandlers.onRemoteStream) {
          this.eventHandlers.onRemoteStream(event.stream);
        }
      };

      // Handle connection state changes
      this.peerConnection.onconnectionstatechange = () => {
        const state = this.peerConnection?.connectionState;
        console.log('🔗 Connection state changed:', state);
        if (this.eventHandlers.onConnectionStateChange) {
          this.eventHandlers.onConnectionStateChange(state || 'unknown');
        }

        if (state === 'disconnected' || state === 'failed' || state === 'closed') {
          this.endCall();
        }
      };

      console.log('✅ Peer connection created');
    } catch (error) {
      console.error('❌ Failed to create peer connection:', error);
      throw error;
    }
  }

  /**
   * Get local media stream
   */
  private async getLocalStream(callType: 'audio' | 'video'): Promise<void> {
    try {
      const constraints = {
        audio: true,
        video:
          callType === 'video'
            ? {
                width: { min: 640, ideal: 1280 },
                height: { min: 480, ideal: 720 },
                frameRate: { min: 16, ideal: 30 },
                facingMode: 'user',
              }
            : false,
      };

      console.log('🎥 Getting local media stream:', constraints);
      this.localStream = await mediaDevices.getUserMedia(constraints);

      // Add stream to peer connection
      if (this.peerConnection && this.localStream) {
        this.peerConnection.addStream(this.localStream);
        console.log('✅ Local stream added to peer connection');

        if (this.eventHandlers.onLocalStream) {
          this.eventHandlers.onLocalStream(this.localStream);
        }
      }
    } catch (error) {
      console.error('❌ Failed to get local stream:', error);
      throw error;
    }
  }

  /**
   * Create offer (for call initiator)
   */
  private async createOffer(): Promise<void> {
    try {
      if (!this.peerConnection) {
        throw new Error('Peer connection not initialized');
      }

      console.log('📤 Creating offer...');
      const offer = await this.peerConnection.createOffer({
        offerToReceiveAudio: true,
        offerToReceiveVideo: this.currentSession?.callType === 'video',
      });

      await this.peerConnection.setLocalDescription(offer);
      console.log('✅ Offer created and set as local description');

      // Send offer to remote peer via signaling server
      this.sendSignalingMessage({
        type: 'offer',
        offer: offer,
        callId: this.currentSession?.callId,
      });
    } catch (error) {
      console.error('❌ Failed to create offer:', error);
      throw error;
    }
  }

  /**
   * Handle received offer and create answer
   */
  async handleOffer(offer: RTCSessionDescriptionType): Promise<void> {
    try {
      if (!this.peerConnection) {
        throw new Error('Peer connection not initialized');
      }

      console.log('📥 Handling received offer...');
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(offer));

      const answer = await this.peerConnection.createAnswer();
      await this.peerConnection.setLocalDescription(answer);

      console.log('✅ Answer created and set as local description');

      // Send answer to remote peer via signaling server
      this.sendSignalingMessage({
        type: 'answer',
        answer: answer,
        callId: this.currentSession?.callId,
      });
    } catch (error) {
      console.error('❌ Failed to handle offer:', error);
      throw error;
    }
  }

  /**
   * Handle received answer
   */
  async handleAnswer(answer: RTCSessionDescriptionType): Promise<void> {
    try {
      if (!this.peerConnection) {
        throw new Error('Peer connection not initialized');
      }

      console.log('📥 Handling received answer...');
      await this.peerConnection.setRemoteDescription(new RTCSessionDescription(answer));
      console.log('✅ Answer set as remote description');
    } catch (error) {
      console.error('❌ Failed to handle answer:', error);
      throw error;
    }
  }

  /**
   * Handle received ICE candidate
   */
  async handleIceCandidate(candidate: RTCIceCandidateType): Promise<void> {
    try {
      if (!this.peerConnection) {
        throw new Error('Peer connection not initialized');
      }

      console.log('🧊 Adding ICE candidate...');
      await this.peerConnection.addIceCandidate(new RTCIceCandidate(candidate));
      console.log('✅ ICE candidate added');
    } catch (error) {
      console.error('❌ Failed to handle ICE candidate:', error);
    }
  }

  /**
   * Toggle audio mute
   */
  toggleAudio(): boolean {
    if (this.localStream) {
      const audioTrack = this.localStream.getAudioTracks()[0];
      if (audioTrack) {
        audioTrack.enabled = !audioTrack.enabled;
        console.log('🔇 Audio toggled:', audioTrack.enabled ? 'unmuted' : 'muted');
        return !audioTrack.enabled; // Return true if muted
      }
    }
    return false;
  }

  /**
   * Toggle video
   */
  toggleVideo(): boolean {
    if (this.localStream) {
      const videoTrack = this.localStream.getVideoTracks()[0];
      if (videoTrack) {
        videoTrack.enabled = !videoTrack.enabled;
        console.log('📹 Video toggled:', videoTrack.enabled ? 'on' : 'off');
        return !videoTrack.enabled; // Return true if video is off
      }
    }
    return false;
  }

  /**
   * Switch camera (front/back)
   */
  async switchCamera(): Promise<void> {
    try {
      if (this.localStream) {
        const videoTrack = this.localStream.getVideoTracks()[0];
        if (videoTrack) {
          // @ts-ignore - switchCamera is available on mobile
          await videoTrack._switchCamera();
          console.log('📷 Camera switched');
        }
      }
    } catch (error) {
      console.error('❌ Failed to switch camera:', error);
    }
  }

  /**
   * End call and cleanup
   */
  endCall(): void {
    try {
      console.log('📞 Ending WebRTC call...');

      // Close peer connection
      if (this.peerConnection) {
        this.peerConnection.close();
        this.peerConnection = null;
      }

      // Stop local stream
      if (this.localStream) {
        this.localStream.getTracks().forEach(track => track.stop());
        this.localStream = null;
      }

      // Clear remote stream
      this.remoteStream = null;
      this.currentSession = null;

      console.log('✅ WebRTC call ended and cleaned up');

      if (this.eventHandlers.onCallEnded) {
        this.eventHandlers.onCallEnded();
      }
    } catch (error) {
      console.error('❌ Error ending call:', error);
    }
  }

  /**
   * Send signaling message (to be implemented with Socket.io)
   */
  private sendSignalingMessage(message: any): void {
    // This will be implemented when we add Socket.io integration
    console.log('📡 Signaling message to send:', message.type);
    // SignalingService.send(message);
  }

  /**
   * Get current streams
   */
  getStreams(): { local: MediaStream | null; remote: MediaStream | null } {
    return {
      local: this.localStream,
      remote: this.remoteStream,
    };
  }

  /**
   * Get current session
   */
  getCurrentSession(): CallSession | null {
    return this.currentSession;
  }

  /**
   * Check if call is active
   */
  isCallActive(): boolean {
    return this.peerConnection?.connectionState === 'connected';
  }
}

export default new WebRTCService();

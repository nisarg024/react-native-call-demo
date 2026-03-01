import RNCallKeep from 'react-native-callkeep';
import { Platform, AppState } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';

export interface CallKeepConfig {
  ios: {
    appName: string;
    imageName?: string;
    supportsVideo: boolean;
    maximumCallGroups: number;
    maximumCallsPerCallGroup: number;
  };
  android: {
    alertTitle: string;
    alertDescription: string;
    cancelButton: string;
    okButton: string;
    imageName?: string;
    additionalPermissions: string[];
    selfManaged?: boolean;
  };
}

export interface IncomingCall {
  callId: string;
  callerName: string;
  callerAvatar?: string;
  callType: 'audio' | 'video';
  appName: string;
}

export interface CallEventHandlers {
  onCallAccepted?: (callId: string) => void;
  onCallRejected?: (callId: string) => void;
  onCallEnded?: (callId: string) => void;
  onCallAnswered?: (callId: string) => void;
}

class VoIPCallKeepService {
  private initialized = false;
  private activeCallId: string | null = null;
  private eventHandlers: CallEventHandlers = {};

  async initialize(): Promise<void> {
    try {
      const config: CallKeepConfig = {
        ios: {
          appName: 'FitnessX',
          supportsVideo: true,
          maximumCallGroups: 1,
          maximumCallsPerCallGroup: 1,
        },
        android: {
          alertTitle: 'Permissions Required',
          alertDescription: 'FitnessX needs access to display calls',
          cancelButton: 'Cancel',
          okButton: 'OK',
          additionalPermissions: [],
          selfManaged: false,
        },
      };

      await RNCallKeep.setup(config);
      RNCallKeep.setAvailable(true);
      
      this.setupEventListeners();
      this.initialized = true;
      
      console.log('VoIP CallKeep initialized successfully');
    } catch (error) {
      console.error('VoIP CallKeep initialization failed:', error);
      throw error;
    }
  }

  private setupEventListeners(): void {
    RNCallKeep.addEventListener('answerCall', this.onAnswerCallAction);
    RNCallKeep.addEventListener('endCall', this.onEndCallAction);
    RNCallKeep.addEventListener('didPerformSetMutedCallAction', this.onToggleMute);
    RNCallKeep.addEventListener('didToggleHoldCallAction', this.onToggleHold);
    RNCallKeep.addEventListener('didPerformDTMFAction', this.onDTMFAction);
    RNCallKeep.addEventListener('didActivateAudioSession', this.onAudioSessionActivated);
    RNCallKeep.addEventListener('didDeactivateAudioSession', this.onAudioSessionDeactivated);
  }

  private onAnswerCallAction = async ({ callUUID }: { callUUID: string }) => {
    console.log('📞 Call answered:', callUUID);
    this.activeCallId = callUUID;
    
    // Store call state
    await AsyncStorage.setItem('activeCallId', callUUID);
    await AsyncStorage.setItem('callState', 'answered');
    
    // Trigger app to open and start WebRTC connection
    if (this.eventHandlers.onCallAnswered) {
      this.eventHandlers.onCallAnswered(callUUID);
    }
  };

  private onEndCallAction = async ({ callUUID }: { callUUID: string }) => {
    console.log('📞 Call ended:', callUUID);
    
    // Clean up call state
    await AsyncStorage.removeItem('activeCallId');
    await AsyncStorage.removeItem('callState');
    
    this.activeCallId = null;
    RNCallKeep.endCall(callUUID);
    
    if (this.eventHandlers.onCallEnded) {
      this.eventHandlers.onCallEnded(callUUID);
    }
  };

  private onToggleMute = ({ muted, callUUID }: { muted: boolean; callUUID: string }) => {
    console.log('🔇 Call mute toggled:', { muted, callUUID });
  };

  private onToggleHold = ({ hold, callUUID }: { hold: boolean; callUUID: string }) => {
    console.log('⏸️ Call hold toggled:', { hold, callUUID });
  };

  private onDTMFAction = ({ digits, callUUID }: { digits: string; callUUID: string }) => {
    console.log('📱 DTMF action:', { digits, callUUID });
  };

  private onAudioSessionActivated = () => {
    console.log('🔊 Audio session activated');
  };

  private onAudioSessionDeactivated = () => {
    console.log('🔇 Audio session deactivated');
  };

  /**
   * Display incoming call with dynamic caller information (Instagram/WhatsApp style)
   */
  async displayIncomingCall(incomingCall: IncomingCall): Promise<void> {
    if (!this.initialized) {
      console.error('VoIP CallKeep not initialized');
      return;
    }

    const { callId, callerName, callType, appName, callerAvatar } = incomingCall;

    try {
      // Store call information for later retrieval
      await AsyncStorage.setItem('incomingCallData', JSON.stringify(incomingCall));
      
      // Display native incoming call UI with proper caller identification
      RNCallKeep.displayIncomingCall(
        callId,
        callerName, // Caller name (shows as main identifier)
        callerName, // Contact display name
        'generic', // Handle type
        callType === 'video' // Has video capability
      );

      // Update call display with app branding and call type
      const callLabel = `${appName} ${callType === 'video' ? '📹 Video Call' : '📞 Voice Call'}`;
      RNCallKeep.updateDisplay(callId, callerName, callLabel);
      
      // Set caller avatar if available (Android only)
      if (Platform.OS === 'android' && callerAvatar) {
        // Note: CallKeep doesn't directly support avatars, but we store it for in-app use
        await AsyncStorage.setItem(`caller_avatar_${callId}`, callerAvatar);
      }
      
      this.activeCallId = callId;
      console.log(`📱 Displaying incoming ${callType} call from ${callerName} via ${appName}`);
      
    } catch (error) {
      console.error('Failed to display incoming call:', error);
    }
  }

  /**
   * Request permissions (for compatibility)
   */
  async requestPermissions(): Promise<boolean> {
    // CallKeep permissions are handled automatically on Android
    // Return true as permissions are managed by the system
    return true;
  }

  /**
   * Start outgoing call (compatibility method)
   */
  async startCall(callId: string, handle: string, contactName?: string): Promise<void> {
    await this.startOutgoingCall(callId, contactName || handle, 'audio');
  }

  /**
   * Start outgoing call
   */
  async startOutgoingCall(callId: string, contactName: string, callType: 'audio' | 'video' = 'audio'): Promise<void> {
    if (!this.initialized) {
      console.error('VoIP CallKeep not initialized');
      return;
    }

    try {
      RNCallKeep.startCall(callId, contactName, contactName, 'generic', callType === 'video');
      this.activeCallId = callId;
      
      await AsyncStorage.setItem('activeCallId', callId);
      await AsyncStorage.setItem('callState', 'outgoing');
      
      console.log(`📞 Starting outgoing ${callType} call to ${contactName}`);
    } catch (error) {
      console.error('Failed to start outgoing call:', error);
    }
  }

  /**
   * End active call
   */
  async endCall(callId?: string): Promise<void> {
    const targetCallId = callId || this.activeCallId;
    if (targetCallId) {
      RNCallKeep.endCall(targetCallId);
      await this.onEndCallAction({ callUUID: targetCallId });
    }
  }

  /**
   * Reject incoming call and notify backend
   */
  async rejectCall(callId: string): Promise<void> {
    try {
      RNCallKeep.rejectCall(callId);
      
      // Clean up call state
      await AsyncStorage.removeItem('activeCallId');
      await AsyncStorage.removeItem('callState');
      await AsyncStorage.removeItem('incomingCallData');
      
      this.activeCallId = null;
      
      if (this.eventHandlers.onCallRejected) {
        this.eventHandlers.onCallRejected(callId);
      }
      
      console.log('❌ Call rejected:', callId);
    } catch (error) {
      console.error('Failed to reject call:', error);
    }
  }

  /**
   * Set event handlers for call actions
   */
  setEventHandlers(handlers: CallEventHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  /**
   * Get current call state
   */
  async getCallState(): Promise<{ callId: string | null; state: string | null; callData: IncomingCall | null }> {
    try {
      const callId = await AsyncStorage.getItem('activeCallId');
      const state = await AsyncStorage.getItem('callState');
      const callDataStr = await AsyncStorage.getItem('incomingCallData');
      const callData = callDataStr ? JSON.parse(callDataStr) : null;
      
      return { callId, state, callData };
    } catch (error) {
      console.error('Failed to get call state:', error);
      return { callId: null, state: null, callData: null };
    }
  }

  /**
   * Generate unique call ID
   */
  generateCallId(): string {
    // Generate a valid UUID v4 string so iOS CallKit (NSUUID) accepts it
    return 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, c => {
      const r = (Math.random() * 16) | 0;
      const v = c === 'x' ? r : (r & 0x3) | 0x8;
      return v.toString(16);
    });
  }

  /**
   * Check if CallKeep is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Get active call ID
   */
  getActiveCallId(): string | null {
    return this.activeCallId;
  }

  /**
   * Clean up resources
   */
  cleanup(): void {
    RNCallKeep.removeEventListener('answerCall');
    RNCallKeep.removeEventListener('endCall');
    RNCallKeep.removeEventListener('didPerformSetMutedCallAction');
    RNCallKeep.removeEventListener('didToggleHoldCallAction');
    RNCallKeep.removeEventListener('didPerformDTMFAction');
    RNCallKeep.removeEventListener('didActivateAudioSession');
    RNCallKeep.removeEventListener('didDeactivateAudioSession');
  }
}

export default new VoIPCallKeepService();
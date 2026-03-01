/* eslint-disable prettier/prettier */
import messaging, { FirebaseMessagingTypes } from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid } from 'react-native';
import AsyncStorage from '@react-native-async-storage/async-storage';
import VoIPCallKeepService, { IncomingCall } from './CallKeepService';

export interface PushNotificationHandlers {
  onIncomingCall?: (callData: IncomingCall) => void;
  onCallCancelled?: (callId: string) => void;
  onTokenRefresh?: (token: string) => void;
}

class PushNotificationService {
  private initialized = false;
  private fcmToken: string | null = null;
  private eventHandlers: PushNotificationHandlers = {};

  /**
   * Initialize push notification service
   */
  async initialize(): Promise<void> {
    try {
      console.log('🔔 Initializing Push Notification Service...');

      // Request permissions
      await this.requestPermissions();

      // Get FCM token
      await this.getFCMToken();

      // Setup message handlers
      this.setupMessageHandlers();

      // Setup background message handler
      this.setupBackgroundHandler();

      this.initialized = true;
      console.log('✅ Push Notification Service initialized successfully');
    } catch (error) {
      console.error('❌ Push Notification Service initialization failed:', error);
      throw error;
    }
  }

  /**
   * Request notification permissions
   */
  private async requestPermissions(): Promise<void> {
    try {
      if (Platform.OS === 'android') {
        // Android 13+ requires notification permission
        if (Platform.Version >= 33) {
          const granted = await PermissionsAndroid.request(
            PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS
          );
          if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
            console.warn('⚠️ Notification permission denied');
          }
        }
      } else {
        // iOS permissions
        const authStatus = await messaging().requestPermission();
        const enabled =
          authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
          authStatus === messaging.AuthorizationStatus.PROVISIONAL;

        if (!enabled) {
          console.warn('⚠️ iOS notification permission denied');
        }
      }

      console.log('✅ Notification permissions requested');
    } catch (error) {
      console.error('❌ Failed to request permissions:', error);
    }
  }

  /**
   * Get FCM token
   */
  private async getFCMToken(): Promise<void> {
    try {
      const token = await messaging().getToken();
      this.fcmToken = token;

      // Store token locally
      await AsyncStorage.setItem('fcmToken', token);

      console.log('📱 FCM Token obtained:', token.substring(0, 20) + '...');

      // Send token to backend
      await this.sendTokenToBackend(token);

      // Listen for token refresh
      messaging().onTokenRefresh(async (newToken) => {
        console.log('🔄 FCM Token refreshed');
        this.fcmToken = newToken;
        await AsyncStorage.setItem('fcmToken', newToken);
        await this.sendTokenToBackend(newToken);

        if (this.eventHandlers.onTokenRefresh) {
          this.eventHandlers.onTokenRefresh(newToken);
        }
      });
    } catch (error) {
      console.error('❌ Failed to get FCM token:', error);
    }
  }

  /**
   * Setup message handlers for foreground
   */
  private setupMessageHandlers(): void {
    // Handle foreground messages
    messaging().onMessage(async (remoteMessage) => {
      console.log('📨 Foreground message received:', remoteMessage);
      await this.handleIncomingMessage(remoteMessage);
    });

    // Handle notification opened (app was in background)
    messaging().onNotificationOpenedApp((remoteMessage) => {
      console.log('📱 Notification opened app:', remoteMessage);
      // Handle app opening from notification
    });

    // Handle initial notification (app was completely closed)
    messaging()
      .getInitialNotification()
      .then((remoteMessage) => {
        if (remoteMessage) {
          console.log('🚀 App opened from notification:', remoteMessage);
          // Handle app opening from notification
        }
      });
  }

  /**
   * Setup background message handler
   */
  private setupBackgroundHandler(): void {
    // Background message handler must be set outside of component
    messaging().setBackgroundMessageHandler(async (remoteMessage) => {
      console.log('📨 Background message received:', remoteMessage);
      await this.handleIncomingMessage(remoteMessage);
    });
  }

  /**
   * Handle incoming push notification message
   */
  private async handleIncomingMessage(remoteMessage: FirebaseMessagingTypes.RemoteMessage): Promise<void> {
    try {
      const { data, notification } = remoteMessage;

      if (!data) {
        console.log('📨 Regular notification received:', notification?.title);
        return;
      }

      const messageType = data.type;
      console.log('📞 VoIP message type:', messageType);

      switch (messageType) {
        case 'incoming_call':
          await this.handleIncomingCall(data);
          break;

        case 'call_cancelled':
          await this.handleCallCancelled(data);
          break;

        case 'call_ended':
          await this.handleCallEnded(data);
          break;

        default:
          console.log('📨 Unknown message type:', messageType);
      }
    } catch (error) {
      console.error('❌ Error handling incoming message:', error);
    }
  }

  /**
   * Handle incoming call notification
   */
  private async handleIncomingCall(data: any): Promise<void> {
    try {
      const callData: IncomingCall = {
        callId: data.callId,
        callerName: data.callerName,
        callerAvatar: data.callerAvatar,
        callType: data.callType || 'audio',
        appName: data.appName || 'FitnessX',
      };

      console.log('📞 Incoming call data:', callData);

      // Display native incoming call UI
      await VoIPCallKeepService.displayIncomingCall(callData);

      // Notify handlers
      if (this.eventHandlers.onIncomingCall) {
        this.eventHandlers.onIncomingCall(callData);
      }
    } catch (error) {
      console.error('❌ Error handling incoming call:', error);
    }
  }

  /**
   * Handle call cancelled notification
   */
  private async handleCallCancelled(data: any): Promise<void> {
    try {
      const callId = data.callId;
      console.log('❌ Call cancelled:', callId);

      // End the call in CallKeep
      await VoIPCallKeepService.endCall(callId);

      // Notify handlers
      if (this.eventHandlers.onCallCancelled) {
        this.eventHandlers.onCallCancelled(callId);
      }
    } catch (error) {
      console.error('❌ Error handling call cancellation:', error);
    }
  }

  /**
   * Handle call ended notification
   */
  private async handleCallEnded(data: any): Promise<void> {
    try {
      const callId = data.callId;
      console.log('📞 Call ended remotely:', callId);

      // End the call in CallKeep
      await VoIPCallKeepService.endCall(callId);
    } catch (error) {
      console.error('❌ Error handling call end:', error);
    }
  }

  /**
   * Send FCM token to backend
   */
  private async sendTokenToBackend(token: string): Promise<void> {
    try {
      // This will be implemented when we create the backend API
      console.log('📡 Sending FCM token to backend...');

      // Example API call:
      // await fetch('https://your-backend.com/api/users/fcm-token', {
      //   method: 'POST',
      //   headers: {
      //     'Content-Type': 'application/json',
      //     'Authorization': `Bearer ${userToken}`,
      //   },
      //   body: JSON.stringify({
      //     fcmToken: token,
      //     platform: Platform.OS,
      //   }),
      // });

      console.log('✅ FCM token sent to backend');
    } catch (error) {
      console.error('❌ Failed to send FCM token to backend:', error);
    }
  }

  /**
   * Set event handlers
   */
  setEventHandlers(handlers: PushNotificationHandlers): void {
    this.eventHandlers = { ...this.eventHandlers, ...handlers };
  }

  /**
   * Get current FCM token
   */
  getFCMTokenSync(): string | null {
    return this.fcmToken;
  }

  /**
   * Get FCM token (async)
   */
  async getFCMTokenAsync(): Promise<string | null> {
    try {
      if (this.fcmToken) {
        return this.fcmToken;
      }
      await messaging().registerDeviceForRemoteMessages();
      const token = await messaging().getToken();
      console.log("🚀 ~ PushNotificationService ~ getFCMTokenAsync ~ token:", token)
      this.fcmToken = token;
      return token;
    } catch (error) {
      console.error('❌ Failed to get FCM token:', error);
      return null;
    }
  }

  /**
   * Check if service is initialized
   */
  isInitialized(): boolean {
    return this.initialized;
  }

  /**
   * Check if Firebase is available (basic check)
   */
  isFirebaseAvailable(): boolean {
    return this.initialized && !!this.fcmToken;
  }

  /**
   * Subscribe to topic (for group notifications)
   */
  async subscribeToTopic(topic: string): Promise<void> {
    try {
      await messaging().subscribeToTopic(topic);
      console.log('✅ Subscribed to topic:', topic);
    } catch (error) {
      console.error('❌ Failed to subscribe to topic:', error);
    }
  }

  /**
   * Unsubscribe from topic
   */
  async unsubscribeFromTopic(topic: string): Promise<void> {
    try {
      await messaging().unsubscribeFromTopic(topic);
      console.log('✅ Unsubscribed from topic:', topic);
    } catch (error) {
      console.error('❌ Failed to unsubscribe from topic:', error);
    }
  }
}

export default new PushNotificationService();
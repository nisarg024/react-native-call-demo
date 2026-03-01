import messaging from '@react-native-firebase/messaging';
import { Platform, PermissionsAndroid } from 'react-native';

class FirebaseService {
  private static instance: FirebaseService;

  public static getInstance(): FirebaseService {
    if (!FirebaseService.instance) {
      FirebaseService.instance = new FirebaseService();
    }
    return FirebaseService.instance;
  }

  async initialize(): Promise<void> {
    try {
      console.log('🔥 Initializing Firebase...');

      // Request permission for notifications
      await this.requestPermission();

      // Get FCM token
      const token = await this.getFCMToken();
      console.log('🔥 FCM Token:', token);

      // Set up message handlers
      this.setupMessageHandlers();

      console.log('🔥 Firebase initialized successfully!');
    } catch (error) {
      console.error('🔥 Firebase initialization failed:', error);
    }
  }

  async requestPermission(): Promise<boolean> {
    try {
      if (Platform.OS === 'android') {
        // Android 13+ requires POST_NOTIFICATIONS permission
        const granted = await PermissionsAndroid.request(
          PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS,
        );
        if (granted !== PermissionsAndroid.RESULTS.GRANTED) {
          console.log('🔥 Notification permission denied');
          return false;
        }
      }

      const authStatus = await messaging().requestPermission();
      const enabled =
        authStatus === messaging.AuthorizationStatus.AUTHORIZED ||
        authStatus === messaging.AuthorizationStatus.PROVISIONAL;

      if (enabled) {
        console.log('🔥 Authorization status:', authStatus);
        return true;
      } else {
        console.log('🔥 Permission not granted');
        return false;
      }
    } catch (error) {
      console.error('🔥 Permission request failed:', error);
      return false;
    }
  }

  async getFCMToken(): Promise<string | null> {
    try {
      const token = await messaging().getToken();
      return token;
    } catch (error) {
      console.error('🔥 Failed to get FCM token:', error);
      return null;
    }
  }

  setupMessageHandlers(): void {
    // Handle background messages
    messaging().setBackgroundMessageHandler(async remoteMessage => {
      console.log('🔥 Message handled in the background!', remoteMessage);

      // Handle VoIP call in background
      if (remoteMessage.data?.callUUID) {
        this.handleIncomingCall(remoteMessage.data);
      }
    });

    // Handle foreground messages
    messaging().onMessage(async remoteMessage => {
      console.log('🔥 A new FCM message arrived!', remoteMessage);

      // Handle VoIP call in foreground
      if (remoteMessage.data?.callUUID) {
        this.handleIncomingCall(remoteMessage.data);
      }
    });

    // Handle notification opened app
    messaging().onNotificationOpenedApp(remoteMessage => {
      console.log('🔥 Notification caused app to open from background state:', remoteMessage);
    });

    // Check whether an initial notification is available
    messaging()
      .getInitialNotification()
      .then(remoteMessage => {
        if (remoteMessage) {
          console.log('🔥 Notification caused app to open from quit state:', remoteMessage);
        }
      });
  }

  private handleIncomingCall(data: any): void {
    console.log('🔥 Handling incoming call:', data);

    const { callUUID, callerName, callerUserId, hasVideo } = data;

    // This will integrate with CallKeep service
    // For now, just log the call data
    console.log('📞 Incoming call:', {
      callUUID,
      callerName,
      callerUserId,
      hasVideo: hasVideo === 'true',
    });
  }

  // Method to send token to backend
  async sendTokenToBackend(token: string, userId: string): Promise<void> {
    try {
      // Replace with your backend API endpoint
      const response = await fetch('YOUR_BACKEND_URL/api/register-token', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          token,
          userId,
          platform: Platform.OS,
        }),
      });

      if (response.ok) {
        console.log('🔥 Token sent to backend successfully');
      } else {
        console.error('🔥 Failed to send token to backend');
      }
    } catch (error) {
      console.error('🔥 Error sending token to backend:', error);
    }
  }
}

export default FirebaseService;

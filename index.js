/**
 * @format
 */

import {AppRegistry} from 'react-native';
import messaging from '@react-native-firebase/messaging';
import App from './App';
import {name as appName} from './app.json';
import VoIPCallKeepService from './src/services/CallKeepService';

// Handle FCM messages when the app is in the background / quit / device locked
messaging().setBackgroundMessageHandler(async remoteMessage => {
  try {
    const data = remoteMessage?.data || {};

    // We use "incoming_call" type to trigger CallKeep incoming UI
    if (data.type === 'incoming_call') {
      const callData = {
        callId: data.callId,
        callerName: data.callerName || 'Unknown Caller',
        callerAvatar: data.callerAvatar,
        callType: data.callType === 'video' ? 'video' : 'audio',
        appName: data.appName || 'FitnessX',
      };

      console.log('📨 Background incoming call push received:', callData);
      await VoIPCallKeepService.displayIncomingCall(callData);
    }
  } catch (error) {
    console.error('❌ Error in background FCM handler:', error);
  }
});

AppRegistry.registerComponent(appName, () => App);

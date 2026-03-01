import { Platform, PermissionsAndroid } from 'react-native';
import messaging from '@react-native-firebase/messaging';

class PermissionsService {
  /**
   * Request all app-level permissions we can from JS.
   * System still shows dialogs; user decides allow/deny.
   */
  async requestAll(): Promise<void> {
    if (Platform.OS === 'android') {
      await this.requestAndroidPermissions();
    } else {
      await this.requestIOSPermissions();
    }
  }

  private async requestAndroidPermissions(): Promise<void> {
    try {
      const perms: string[] = [
        PermissionsAndroid.PERMISSIONS.RECORD_AUDIO,
        PermissionsAndroid.PERMISSIONS.CAMERA,
        PermissionsAndroid.PERMISSIONS.READ_CONTACTS,
      ];

      if (Platform.Version >= 33) {
        perms.push(PermissionsAndroid.PERMISSIONS.POST_NOTIFICATIONS);
      }

      const results = await PermissionsAndroid.requestMultiple(perms);
      console.log('📋 Android permissions result:', results);
    } catch (error) {
      console.warn('⚠️ Failed to request Android permissions', error);
    }
  }

  private async requestIOSPermissions(): Promise<void> {
    try {
      // Explicitly request notification permission
      const authStatus = await messaging().requestPermission();
      console.log('📋 iOS notification auth status:', authStatus);
      // Mic/Camera/Contacts prompts will appear automatically on first use
      // as long as Info.plist contains their usage descriptions.
    } catch (error) {
      console.warn('⚠️ Failed to request iOS notification permission', error);
    }
  }
}

export default new PermissionsService();


import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  TouchableOpacity,
  StyleSheet,
  Alert,
  SafeAreaView,
  StatusBar,
  ScrollView,
} from 'react-native';
import VoIPCallKeepService from '../services/CallKeepService';
import PushNotificationService from '../services/PushNotificationService';
import CallerIdentificationService from '../services/CallerIdentificationService';
import ContactService from '../services/ContactService';
import CallSimulationService from '../services/CallSimulationService';

const HomeScreen: React.FC = () => {
  const [isInitialized, setIsInitialized] = useState(false);
  const [hasPermissions, setHasPermissions] = useState(false);
  const [firebaseInitialized, setFirebaseInitialized] = useState(false);
  const [fcmToken, setFcmToken] = useState<string | null>(null);

  useEffect(() => {
    initializeServices();
    return () => {
      // Cleanup if needed
    };
  }, []);

  const initializeServices = async () => {
    await initializeCallKeep();
    await initializeFirebase();
    await initializeContacts();
  };

  const initializeContacts = async () => {
    try {
      await ContactService.initialize();
      console.log('✅ Contacts initialized');
    } catch (error) {
      console.error('Failed to initialize contacts:', error);
    }
  };

  const initializeCallKeep = async () => {
    try {
      await VoIPCallKeepService.initialize();
      setIsInitialized(true);

      const permissions = await VoIPCallKeepService.requestPermissions();
      setHasPermissions(permissions);
    } catch (error) {
      console.error('Failed to initialize CallKeep:', error);
      Alert.alert('Error', 'Failed to initialize CallKeep');
    }
  };

  const initializeFirebase = async () => {
    try {
      await PushNotificationService.initialize();
      setFirebaseInitialized(PushNotificationService.isFirebaseAvailable());
      const token = await PushNotificationService.getFCMTokenAsync();
      console.log("🚀 ~ initializeFirebase ~ token:", token)
      setFcmToken(token);
    } catch (error) {
      console.error('Failed to initialize Firebase:', error);
      setFirebaseInitialized(false);
    }
  };

  const generateUUID = (): string => {
    return 'call-' + Date.now() + '-' + Math.random().toString(36).substr(2, 9);
  };

  const handleIncomingCall = async () => {
    if (!isInitialized) {
      Alert.alert('Error', 'CallKeep not initialized');
      return;
    }

    const callData = {
      callId: generateUUID(),
      callerName: 'Test Caller',
      callerAvatar: '',
      callType: 'audio' as const,
      appName: 'FitnessX',
    };

    await VoIPCallKeepService.displayIncomingCall(callData);
    Alert.alert('Success', 'Incoming call displayed!');
  };

  // Real-world scenario tests
  const handleHarshilCallsMitul = async () => {
    if (!isInitialized) {
      Alert.alert('Error', 'CallKeep not initialized');
      return;
    }

    try {
      await CallSimulationService.testHarshilCallsMitul();
    } catch (error) {
      Alert.alert('Error', 'Failed to simulate Harshil calling');
    }
  };

  const handleMitulCallsHarshil = async () => {
    if (!isInitialized) {
      Alert.alert('Error', 'CallKeep not initialized');
      return;
    }

    try {
      await CallSimulationService.testMitulCallsHarshil();
      Alert.alert(
        '📞 Calling Harshil!',
        "You (Mitul) are calling Harshil via FitnessX!\n\nOn Harshil's phone he would see:\n• Caller: Mitul\n• App: FitnessX Audio Call",
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to call Harshil');
    }
  };

  const handlePriyaVideoCall = async () => {
    if (!isInitialized) {
      Alert.alert('Error', 'CallKeep not initialized');
      return;
    }

    try {
      await CallSimulationService.testPriyaVideoCallsMitul();
      Alert.alert(
        '📹 Video Call!',
        'Priya is video calling you via FitnessX!\n\nCheck your phone screen - you should see:\n• Caller: Priya\n• App: FitnessX Video Call',
      );
    } catch (error) {
      Alert.alert('Error', 'Failed to simulate Priya video call');
    }
  };

  const handleOutgoingCall = async () => {
    if (!isInitialized) {
      Alert.alert('Error', 'CallKeep not initialized');
      return;
    }

    const callId = generateUUID();
    await VoIPCallKeepService.startCall(callId, '+0987654321', 'Test Contact');
    Alert.alert('Success', 'Outgoing call started!');
  };

  const handleRequestPermissions = async () => {
    try {
      const granted = await VoIPCallKeepService.requestPermissions();
      setHasPermissions(granted);
      Alert.alert(
        'Permissions',
        granted ? 'Permissions granted!' : 'Some permissions may need to be granted manually',
      );
    } catch (error) {
      Alert.alert('Info', 'Permissions are handled by Android system');
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />

      <View style={styles.header}>
        <Text style={styles.title}>CallKeep Test App</Text>
        <Text style={styles.subtitle}>React Native CallKeep Integration</Text>
      </View>

      <View style={styles.statusContainer}>
        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>CallKeep Status:</Text>
          <Text style={[styles.statusValue, { color: isInitialized ? '#28a745' : '#dc3545' }]}>
            {isInitialized ? 'Initialized' : 'Not Initialized'}
          </Text>
        </View>

        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>Permissions:</Text>
          <Text style={[styles.statusValue, { color: hasPermissions ? '#28a745' : '#dc3545' }]}>
            {hasPermissions ? 'Granted' : 'Not Granted'}
          </Text>
        </View>

        <View style={styles.statusItem}>
          <Text style={styles.statusLabel}>Firebase:</Text>
          <Text
            style={[styles.statusValue, { color: firebaseInitialized ? '#28a745' : '#6c757d' }]}
          >
            {firebaseInitialized ? 'Connected' : 'Unavailable (simulator or no config)'}
          </Text>
        </View>

        {fcmToken && (
          <View style={styles.statusItem}>
            <Text style={styles.statusLabel}>FCM Token:</Text>
            <Text style={[styles.statusValue, { fontSize: 12, color: '#28a745' }]}>
              {fcmToken.substring(0, 20)}...
            </Text>
          </View>
        )}
      </View>

      <ScrollView style={styles.scrollContainer}>
        <View style={styles.buttonContainer}>
          <Text style={styles.sectionTitle}>🎬 Real WhatsApp/Instagram Style Tests</Text>
          <Text style={styles.sectionSubtitle}>You are Mitul, test different scenarios:</Text>

          <TouchableOpacity
            style={[styles.button, styles.incomingButton]}
            onPress={handleHarshilCallsMitul}
            disabled={!isInitialized}
          >
            <Text style={styles.buttonText}>📞 Harshil Calls You</Text>
            <Text style={styles.buttonSubtext}>Harshil → Mitul via FitnessX</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.outgoingButton]}
            onPress={handleMitulCallsHarshil}
            disabled={!isInitialized}
          >
            <Text style={styles.buttonText}>📞 You Call Harshil</Text>
            <Text style={styles.buttonSubtext}>Mitul → Harshil via FitnessX</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.videoButton]}
            onPress={handlePriyaVideoCall}
            disabled={!isInitialized}
          >
            <Text style={styles.buttonText}>📹 Priya Video Calls You</Text>
            <Text style={styles.buttonSubtext}>Priya → Mitul via FitnessX</Text>
          </TouchableOpacity>

          <Text style={styles.sectionTitle}>🔧 Basic Tests</Text>

          <TouchableOpacity
            style={[styles.button, styles.primaryButton]}
            onPress={handleIncomingCall}
            disabled={!isInitialized}
          >
            <Text style={styles.buttonText}>Test Basic Incoming Call</Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.button, styles.warningButton]}
            onPress={handleRequestPermissions}
          >
            <Text style={styles.buttonText}>Request Permissions</Text>
          </TouchableOpacity>
        </View>

        <View style={styles.infoContainer}>
          <Text style={styles.infoTitle}>📱 How to Check Instagram/WhatsApp Style Calls:</Text>
          <Text style={styles.infoText}>
            <Text style={styles.boldText}>Step 1:</Text> Tap "Harshil Calls You"
            {'\n'}
            <Text style={styles.boldText}>Step 2:</Text> Check your phone's native call screen{'\n'}
            <Text style={styles.boldText}>Step 3:</Text> You should see:{'\n'}• Caller Name:
            "Harshil"{'\n'}• App Label: "FitnessX Audio Call"{'\n'}• Your contacts will show caller
            info{'\n\n'}
            <Text style={styles.boldText}>Real World:</Text>
            {'\n'}• When Mitul calls Harshil via this app{'\n'}• Harshil's phone shows "Mitul
            calling via FitnessX"{'\n'}• Just like Instagram/WhatsApp calls!
          </Text>
        </View>

        <View style={styles.contactsContainer}>
          <Text style={styles.infoTitle}>👥 Your Contacts (for testing):</Text>
          <Text style={styles.contactText}>📞 Harshil - +91 98765 43210 (Online)</Text>
          <Text style={styles.contactText}>📞 Priya - +91 76543 21098 (Online)</Text>
          <Text style={styles.contactText}>📞 Rahul - +91 87654 32109 (Offline)</Text>
        </View>
      </ScrollView>
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  scrollContainer: {
    flex: 1,
  },
  header: {
    alignItems: 'center',
    paddingVertical: 30,
    paddingHorizontal: 20,
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212529',
    marginBottom: 8,
  },
  subtitle: {
    fontSize: 16,
    color: '#6c757d',
  },
  statusContainer: {
    backgroundColor: '#ffffff',
    marginHorizontal: 20,
    marginBottom: 30,
    padding: 20,
    borderRadius: 12,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  statusItem: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 12,
  },
  statusLabel: {
    fontSize: 16,
    color: '#495057',
    fontWeight: '500',
  },
  statusValue: {
    fontSize: 16,
    fontWeight: 'bold',
  },
  buttonContainer: {
    paddingHorizontal: 20,
    marginBottom: 30,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 15,
    marginTop: 10,
  },
  sectionSubtitle: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 15,
    fontStyle: 'italic',
  },
  button: {
    paddingVertical: 16,
    paddingHorizontal: 24,
    borderRadius: 8,
    marginBottom: 12,
    alignItems: 'center',
  },
  buttonSubtext: {
    fontSize: 12,
    color: 'rgba(255,255,255,0.8)',
    marginTop: 4,
  },
  primaryButton: {
    backgroundColor: '#007bff',
  },
  secondaryButton: {
    backgroundColor: '#ffffff',
    borderWidth: 2,
    borderColor: '#007bff',
  },
  warningButton: {
    backgroundColor: '#ffc107',
  },
  successButton: {
    backgroundColor: '#28a745',
  },
  incomingButton: {
    backgroundColor: '#28a745',
  },
  outgoingButton: {
    backgroundColor: '#17a2b8',
  },
  videoButton: {
    backgroundColor: '#6f42c1',
  },
  unknownButton: {
    backgroundColor: '#fd7e14',
  },
  buttonText: {
    fontSize: 16,
    fontWeight: '600',
    color: '#ffffff',
  },
  secondaryButtonText: {
    color: '#007bff',
  },
  infoContainer: {
    backgroundColor: '#e9ecef',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
  },
  contactsContainer: {
    backgroundColor: '#f8f9fa',
    marginHorizontal: 20,
    marginBottom: 20,
    padding: 20,
    borderRadius: 12,
    borderWidth: 1,
    borderColor: '#dee2e6',
  },
  infoTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 12,
  },
  infoText: {
    fontSize: 14,
    color: '#6c757d',
    lineHeight: 20,
  },
  boldText: {
    fontWeight: 'bold',
    color: '#495057',
  },
  contactText: {
    fontSize: 14,
    color: '#495057',
    marginBottom: 8,
  },
});

export default HomeScreen;

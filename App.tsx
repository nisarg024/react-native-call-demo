import React, { useEffect } from 'react';
import { View, Text, StyleSheet, ScrollView } from 'react-native';
import '@react-native-firebase/app';
import HomeScreen from './src/screens/HomeScreen';
import VoIPCallKeepService from './src/services/CallKeepService';
import PushNotificationService from './src/services/PushNotificationService';
import ContactService from './src/services/ContactService';
import PermissionsService from './src/services/PermissionsService';

function App(): React.JSX.Element {
  useEffect(() => {
    initializeServices();
  }, []);

  const initializeServices = async () => {
    try {
      // Request all needed runtime permissions first
      await PermissionsService.requestAll();

      // Initialize all services
      await VoIPCallKeepService.initialize();
      await PushNotificationService.initialize();
      await ContactService.initialize();

      console.log('✅ All services initialized successfully');
    } catch (error) {
      console.error('❌ Service initialization failed:', error);
    }
  };

  return (
    <View style={styles.container}>
      <View style={styles.header}>
        <Text style={styles.headerText}>CallKeep VoIP App</Text>
      </View>
      <ScrollView style={styles.content}>
        <HomeScreen />
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    backgroundColor: '#007bff',
    paddingTop: 50,
    paddingBottom: 20,
    paddingHorizontal: 20,
  },
  headerText: {
    color: 'white',
    fontSize: 24,
    fontWeight: 'bold',
    textAlign: 'center',
  },
  content: {
    flex: 1,
    padding: 20,
  },
});

export default App;

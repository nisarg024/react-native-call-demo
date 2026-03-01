import React, { useEffect, useState } from 'react';
import {
  View,
  Text,
  FlatList,
  TouchableOpacity,
  StyleSheet,
  SafeAreaView,
  StatusBar,
  Alert,
} from 'react-native';
import ContactService, { Contact } from '../services/ContactService';
import VoIPCallKeepService from '../services/CallKeepService';

const ContactsScreen: React.FC = () => {
  const [contacts, setContacts] = useState<Contact[]>([]);

  useEffect(() => {
    loadContacts();
  }, []);

  const loadContacts = async () => {
    await ContactService.initialize();
    setContacts(ContactService.getContacts());
  };

  const makeCall = async (contact: Contact, callType: 'audio' | 'video') => {
    try {
      const callId = VoIPCallKeepService.generateCallId();

      // Start outgoing call
      await VoIPCallKeepService.startOutgoingCall(callId, contact.name, callType);

      // Add to call history
      await ContactService.addCallToHistory({
        contactId: contact.id,
        contactName: contact.name,
        callType: 'outgoing',
        duration: 0, // Will be updated when call ends
        timestamp: new Date(),
        callMode: callType,
      });

      Alert.alert('Call Started', `${callType} call to ${contact.name} started!`);
    } catch (error) {
      console.error('Failed to make call:', error);
      Alert.alert('Error', 'Failed to start call');
    }
  };

  const renderContact = ({ item }: { item: Contact }) => (
    <View style={styles.contactItem}>
      <View style={styles.contactInfo}>
        <View style={styles.avatarContainer}>
          <Text style={styles.avatarText}>{item.name.charAt(0).toUpperCase()}</Text>
          {item.isOnline && <View style={styles.onlineIndicator} />}
        </View>

        <View style={styles.contactDetails}>
          <Text style={styles.contactName}>{item.name}</Text>
          <Text style={styles.contactPhone}>{item.phoneNumber}</Text>
          <Text style={styles.contactStatus}>
            {item.isOnline
              ? 'Online'
              : `Last seen ${item.lastSeen ? formatLastSeen(item.lastSeen) : 'recently'}`}
          </Text>
        </View>
      </View>

      <View style={styles.callButtons}>
        <TouchableOpacity
          style={[styles.callButton, styles.audioButton]}
          onPress={() => makeCall(item, 'audio')}
        >
          <Text style={styles.callButtonText}>📞</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={[styles.callButton, styles.videoButton]}
          onPress={() => makeCall(item, 'video')}
        >
          <Text style={styles.callButtonText}>📹</Text>
        </TouchableOpacity>
      </View>
    </View>
  );

  const formatLastSeen = (date: Date): string => {
    const now = new Date();
    const diffMs = now.getTime() - date.getTime();
    const diffMins = Math.floor(diffMs / (1000 * 60));

    if (diffMins < 1) return 'just now';
    if (diffMins < 60) return `${diffMins}m ago`;

    const diffHours = Math.floor(diffMins / 60);
    if (diffHours < 24) return `${diffHours}h ago`;

    const diffDays = Math.floor(diffHours / 24);
    return `${diffDays}d ago`;
  };

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />

      <View style={styles.header}>
        <Text style={styles.title}>Contacts</Text>
        <Text style={styles.subtitle}>{contacts.length} contacts</Text>
      </View>

      <FlatList
        data={contacts}
        keyExtractor={item => item.id}
        renderItem={renderContact}
        contentContainerStyle={styles.listContainer}
        showsVerticalScrollIndicator={false}
      />
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    paddingHorizontal: 20,
    paddingVertical: 20,
    borderBottomWidth: 1,
    borderBottomColor: '#e9ecef',
    backgroundColor: '#ffffff',
  },
  title: {
    fontSize: 28,
    fontWeight: 'bold',
    color: '#212529',
  },
  subtitle: {
    fontSize: 14,
    color: '#6c757d',
    marginTop: 4,
  },
  listContainer: {
    padding: 20,
  },
  contactItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    elevation: 3,
  },
  contactInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  avatarContainer: {
    position: 'relative',
    marginRight: 16,
  },
  avatarText: {
    width: 50,
    height: 50,
    borderRadius: 25,
    backgroundColor: '#007bff',
    color: '#ffffff',
    fontSize: 20,
    fontWeight: 'bold',
    textAlign: 'center',
    lineHeight: 50,
  },
  onlineIndicator: {
    position: 'absolute',
    bottom: 2,
    right: 2,
    width: 14,
    height: 14,
    borderRadius: 7,
    backgroundColor: '#28a745',
    borderWidth: 2,
    borderColor: '#ffffff',
  },
  contactDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 18,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 4,
  },
  contactPhone: {
    fontSize: 14,
    color: '#6c757d',
    marginBottom: 2,
  },
  contactStatus: {
    fontSize: 12,
    color: '#28a745',
    fontStyle: 'italic',
  },
  callButtons: {
    flexDirection: 'row',
    gap: 8,
  },
  callButton: {
    width: 44,
    height: 44,
    borderRadius: 22,
    alignItems: 'center',
    justifyContent: 'center',
  },
  audioButton: {
    backgroundColor: '#28a745',
  },
  videoButton: {
    backgroundColor: '#007bff',
  },
  callButtonText: {
    fontSize: 18,
  },
});

export default ContactsScreen;

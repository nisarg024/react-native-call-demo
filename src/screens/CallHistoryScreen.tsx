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
import ContactService, { CallHistory } from '../services/ContactService';
import VoIPCallKeepService from '../services/CallKeepService';

const CallHistoryScreen: React.FC = () => {
  const [callHistory, setCallHistory] = useState<CallHistory[]>([]);

  useEffect(() => {
    loadCallHistory();
  }, []);

  const loadCallHistory = async () => {
    await ContactService.initialize();
    setCallHistory(ContactService.getCallHistory());
  };

  const makeCall = async (call: CallHistory) => {
    try {
      const contact = ContactService.getContactById(call.contactId);
      if (!contact) {
        Alert.alert('Error', 'Contact not found');
        return;
      }

      const callId = VoIPCallKeepService.generateCallId();
      await VoIPCallKeepService.startOutgoingCall(callId, contact.name, call.callMode);

      // Add new call to history
      await ContactService.addCallToHistory({
        contactId: contact.id,
        contactName: contact.name,
        callType: 'outgoing',
        duration: 0,
        timestamp: new Date(),
        callMode: call.callMode,
      });

      Alert.alert('Call Started', `Calling ${contact.name}...`);
      loadCallHistory(); // Refresh history
    } catch (error) {
      console.error('Failed to make call:', error);
      Alert.alert('Error', 'Failed to start call');
    }
  };

  const clearHistory = () => {
    Alert.alert('Clear Call History', 'Are you sure you want to clear all call history?', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Clear',
        style: 'destructive',
        onPress: async () => {
          await ContactService.clearCallHistory();
          setCallHistory([]);
        },
      },
    ]);
  };

  const formatDuration = (seconds: number): string => {
    if (seconds === 0) return 'Not connected';

    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  const formatTime = (date: Date): string => {
    return date.toLocaleTimeString('en-US', {
      hour: '2-digit',
      minute: '2-digit',
      hour12: true,
    });
  };

  const formatDate = (date: Date): string => {
    const today = new Date();
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);

    if (date.toDateString() === today.toDateString()) {
      return 'Today';
    } else if (date.toDateString() === yesterday.toDateString()) {
      return 'Yesterday';
    } else {
      return date.toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
      });
    }
  };

  const getCallIcon = (call: CallHistory): string => {
    if (call.callType === 'missed') return '📞❌';
    if (call.callType === 'incoming') return '📞⬇️';
    return '📞⬆️';
  };

  const getCallTypeColor = (callType: string): string => {
    switch (callType) {
      case 'missed':
        return '#dc3545';
      case 'incoming':
        return '#28a745';
      case 'outgoing':
        return '#007bff';
      default:
        return '#6c757d';
    }
  };

  const renderCallItem = ({ item }: { item: CallHistory }) => (
    <TouchableOpacity style={styles.callItem} onPress={() => makeCall(item)}>
      <View style={styles.callInfo}>
        <View style={styles.callIconContainer}>
          <Text style={styles.callIcon}>{getCallIcon(item)}</Text>
          {item.callMode === 'video' && <Text style={styles.videoIcon}>📹</Text>}
        </View>

        <View style={styles.callDetails}>
          <Text style={styles.contactName}>{item.contactName}</Text>
          <View style={styles.callMeta}>
            <Text style={[styles.callType, { color: getCallTypeColor(item.callType) }]}>
              {item.callType.charAt(0).toUpperCase() + item.callType.slice(1)}
            </Text>
            <Text style={styles.callDuration}>{formatDuration(item.duration)}</Text>
          </View>
        </View>
      </View>

      <View style={styles.timeContainer}>
        <Text style={styles.callTime}>{formatTime(item.timestamp)}</Text>
        <Text style={styles.callDate}>{formatDate(item.timestamp)}</Text>
      </View>
    </TouchableOpacity>
  );

  const groupCallsByDate = () => {
    const grouped: { [key: string]: CallHistory[] } = {};

    callHistory.forEach(call => {
      const dateKey = formatDate(call.timestamp);
      if (!grouped[dateKey]) {
        grouped[dateKey] = [];
      }
      grouped[dateKey].push(call);
    });

    return Object.entries(grouped).map(([date, calls]) => ({
      date,
      calls,
    }));
  };

  const renderSection = ({ item }: { item: { date: string; calls: CallHistory[] } }) => (
    <View style={styles.section}>
      <Text style={styles.sectionHeader}>{item.date}</Text>
      {item.calls.map((call, index) => (
        <View key={call.id}>{renderCallItem({ item: call })}</View>
      ))}
    </View>
  );

  return (
    <SafeAreaView style={styles.container}>
      <StatusBar barStyle="dark-content" backgroundColor="#f8f9fa" />

      <View style={styles.header}>
        <Text style={styles.title}>Call History</Text>
        <TouchableOpacity onPress={clearHistory}>
          <Text style={styles.clearButton}>Clear</Text>
        </TouchableOpacity>
      </View>

      {callHistory.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Text style={styles.emptyText}>📞</Text>
          <Text style={styles.emptyTitle}>No Call History</Text>
          <Text style={styles.emptySubtitle}>Your call history will appear here</Text>
        </View>
      ) : (
        <FlatList
          data={groupCallsByDate()}
          keyExtractor={item => item.date}
          renderItem={renderSection}
          contentContainerStyle={styles.listContainer}
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
  );
};

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f8f9fa',
  },
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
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
  clearButton: {
    fontSize: 16,
    color: '#dc3545',
    fontWeight: '600',
  },
  listContainer: {
    padding: 20,
  },
  section: {
    marginBottom: 20,
  },
  sectionHeader: {
    fontSize: 16,
    fontWeight: '600',
    color: '#495057',
    marginBottom: 12,
    paddingHorizontal: 4,
  },
  callItem: {
    backgroundColor: '#ffffff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 8,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
    elevation: 2,
  },
  callInfo: {
    flexDirection: 'row',
    alignItems: 'center',
    flex: 1,
  },
  callIconContainer: {
    marginRight: 16,
    alignItems: 'center',
  },
  callIcon: {
    fontSize: 20,
  },
  videoIcon: {
    fontSize: 12,
    marginTop: 2,
  },
  callDetails: {
    flex: 1,
  },
  contactName: {
    fontSize: 16,
    fontWeight: '600',
    color: '#212529',
    marginBottom: 4,
  },
  callMeta: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  callType: {
    fontSize: 14,
    fontWeight: '500',
  },
  callDuration: {
    fontSize: 12,
    color: '#6c757d',
  },
  timeContainer: {
    alignItems: 'flex-end',
  },
  callTime: {
    fontSize: 14,
    color: '#495057',
    fontWeight: '500',
  },
  callDate: {
    fontSize: 12,
    color: '#6c757d',
    marginTop: 2,
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 40,
  },
  emptyText: {
    fontSize: 64,
    marginBottom: 16,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#495057',
    marginBottom: 8,
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#6c757d',
    textAlign: 'center',
  },
});

export default CallHistoryScreen;

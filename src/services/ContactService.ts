import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Contact {
  id: string;
  name: string;
  phoneNumber: string;
  avatar?: string;
  isOnline: boolean;
  lastSeen?: Date;
}

export interface CallHistory {
  id: string;
  contactId: string;
  contactName: string;
  callType: 'incoming' | 'outgoing' | 'missed';
  duration: number; // in seconds
  timestamp: Date;
  callMode: 'audio' | 'video';
}

class ContactService {
  private contacts: Contact[] = [];
  private callHistory: CallHistory[] = [];

  /**
   * Initialize contacts and call history
   */
  async initialize(): Promise<void> {
    try {
      await this.loadContacts();
      await this.loadCallHistory();
      console.log('✅ Contact Service initialized');
    } catch (error) {
      console.error('❌ Contact Service initialization failed:', error);
    }
  }

  /**
   * Load contacts from storage
   */
  private async loadContacts(): Promise<void> {
    try {
      const contactsData = await AsyncStorage.getItem('contacts');
      if (contactsData) {
        this.contacts = JSON.parse(contactsData);
      } else {
        // Add some demo contacts
        this.contacts = [
          {
            id: 'contact-1',
            name: 'Harshil',
            phoneNumber: '+91 98765 43210',
            avatar: '',
            isOnline: true,
          },
          {
            id: 'contact-2',
            name: 'Rahul',
            phoneNumber: '+91 87654 32109',
            avatar: '',
            isOnline: false,
            lastSeen: new Date(Date.now() - 30 * 60 * 1000), // 30 minutes ago
          },
          {
            id: 'contact-3',
            name: 'Priya',
            phoneNumber: '+91 76543 21098',
            avatar: '',
            isOnline: true,
          },
        ];
        await this.saveContacts();
      }
    } catch (error) {
      console.error('Failed to load contacts:', error);
    }
  }

  /**
   * Load call history from storage
   */
  private async loadCallHistory(): Promise<void> {
    try {
      const historyData = await AsyncStorage.getItem('callHistory');
      if (historyData) {
        this.callHistory = JSON.parse(historyData).map((call: any) => ({
          ...call,
          timestamp: new Date(call.timestamp),
          lastSeen: call.lastSeen ? new Date(call.lastSeen) : undefined,
        }));
      }
    } catch (error) {
      console.error('Failed to load call history:', error);
    }
  }

  /**
   * Save contacts to storage
   */
  private async saveContacts(): Promise<void> {
    try {
      await AsyncStorage.setItem('contacts', JSON.stringify(this.contacts));
    } catch (error) {
      console.error('Failed to save contacts:', error);
    }
  }

  /**
   * Save call history to storage
   */
  private async saveCallHistory(): Promise<void> {
    try {
      await AsyncStorage.setItem('callHistory', JSON.stringify(this.callHistory));
    } catch (error) {
      console.error('Failed to save call history:', error);
    }
  }

  /**
   * Get all contacts
   */
  getContacts(): Contact[] {
    return this.contacts;
  }

  /**
   * Get contact by ID
   */
  getContactById(contactId: string): Contact | undefined {
    return this.contacts.find(contact => contact.id === contactId);
  }

  /**
   * Get contact by phone number
   */
  getContactByPhone(phoneNumber: string): Contact | undefined {
    return this.contacts.find(contact => contact.phoneNumber === phoneNumber);
  }

  /**
   * Add new contact
   */
  async addContact(contact: Omit<Contact, 'id'>): Promise<Contact> {
    const newContact: Contact = {
      ...contact,
      id: 'contact-' + Date.now(),
    };

    this.contacts.push(newContact);
    await this.saveContacts();
    return newContact;
  }

  /**
   * Update contact online status
   */
  async updateContactStatus(contactId: string, isOnline: boolean): Promise<void> {
    const contact = this.getContactById(contactId);
    if (contact) {
      contact.isOnline = isOnline;
      if (!isOnline) {
        contact.lastSeen = new Date();
      }
      await this.saveContacts();
    }
  }

  /**
   * Add call to history
   */
  async addCallToHistory(callData: Omit<CallHistory, 'id'>): Promise<void> {
    const callRecord: CallHistory = {
      ...callData,
      id: 'call-' + Date.now(),
    };

    this.callHistory.unshift(callRecord); // Add to beginning

    // Keep only last 100 calls
    if (this.callHistory.length > 100) {
      this.callHistory = this.callHistory.slice(0, 100);
    }

    await this.saveCallHistory();
  }

  /**
   * Get call history
   */
  getCallHistory(): CallHistory[] {
    return this.callHistory;
  }

  /**
   * Get call history for specific contact
   */
  getCallHistoryForContact(contactId: string): CallHistory[] {
    return this.callHistory.filter(call => call.contactId === contactId);
  }

  /**
   * Clear call history
   */
  async clearCallHistory(): Promise<void> {
    this.callHistory = [];
    await this.saveCallHistory();
  }

  /**
   * Search contacts by name
   */
  searchContacts(query: string): Contact[] {
    const lowercaseQuery = query.toLowerCase();
    return this.contacts.filter(
      contact =>
        contact.name.toLowerCase().includes(lowercaseQuery) || contact.phoneNumber.includes(query),
    );
  }
}

export default new ContactService();

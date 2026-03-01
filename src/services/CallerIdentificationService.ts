import ContactService, { Contact } from './ContactService';
import VoIPCallKeepService, { IncomingCall } from './CallKeepService';

export interface CallerInfo {
  name: string;
  avatar?: string;
  isContact: boolean;
  phoneNumber: string;
  isOnline?: boolean;
  appName: string;
}

class CallerIdentificationService {
  /**
   * Identify caller and display incoming call (Instagram/WhatsApp style)
   */
  async identifyAndDisplayCall(
    callId: string,
    phoneNumber: string,
    callType: 'audio' | 'video' = 'audio',
  ): Promise<void> {
    try {
      // Get caller information from contacts
      const callerInfo = await this.getCallerInfo(phoneNumber);

      // Create incoming call object with proper identification
      const incomingCall: IncomingCall = {
        callId,
        callerName: callerInfo.name,
        callerAvatar: callerInfo.avatar,
        callType,
        appName: callerInfo.appName,
      };

      // Display the call with proper caller identification
      await VoIPCallKeepService.displayIncomingCall(incomingCall);

      console.log(`📞 Incoming ${callType} call identified:`, {
        caller: callerInfo.name,
        isContact: callerInfo.isContact,
        isOnline: callerInfo.isOnline,
        appName: callerInfo.appName,
      });
    } catch (error) {
      console.error('Failed to identify and display call:', error);

      // Fallback: Display call with phone number
      const fallbackCall: IncomingCall = {
        callId,
        callerName: phoneNumber,
        callType,
        appName: 'FitnessX',
      };

      await VoIPCallKeepService.displayIncomingCall(fallbackCall);
    }
  }

  /**
   * Get caller information from contacts or create unknown caller info
   */
  private async getCallerInfo(phoneNumber: string): Promise<CallerInfo> {
    // Try to find contact by phone number
    const contact = ContactService.getContactByPhone(phoneNumber);

    if (contact) {
      // Known contact - return full info
      return {
        name: contact.name,
        avatar: contact.avatar,
        isContact: true,
        phoneNumber: contact.phoneNumber,
        isOnline: contact.isOnline,
        appName: 'FitnessX', // Your app name
      };
    } else {
      // Unknown caller - return basic info
      return {
        name: this.formatPhoneNumber(phoneNumber),
        isContact: false,
        phoneNumber,
        appName: 'FitnessX',
      };
    }
  }

  /**
   * Format phone number for display
   */
  private formatPhoneNumber(phoneNumber: string): string {
    // Remove country code and format nicely
    const cleaned = phoneNumber.replace(/\D/g, '');

    if (cleaned.length === 10) {
      // Format as: (XXX) XXX-XXXX
      return `(${cleaned.slice(0, 3)}) ${cleaned.slice(3, 6)}-${cleaned.slice(6)}`;
    } else if (cleaned.length === 12 && cleaned.startsWith('91')) {
      // Indian number: +91 XXXXX XXXXX
      return `+91 ${cleaned.slice(2, 7)} ${cleaned.slice(7)}`;
    }

    return phoneNumber; // Return as-is if can't format
  }

  /**
   * Simulate incoming call from a specific contact (for testing)
   */
  async simulateIncomingCall(
    contactName: string,
    callType: 'audio' | 'video' = 'audio',
  ): Promise<void> {
    const contacts = ContactService.getContacts();
    const contact = contacts.find(c => c.name.toLowerCase() === contactName.toLowerCase());

    if (!contact) {
      console.error(`Contact "${contactName}" not found`);
      return;
    }

    const callId = VoIPCallKeepService.generateCallId();
    await this.identifyAndDisplayCall(callId, contact.phoneNumber, callType);
  }

  /**
   * Check if caller is in contacts and online
   */
  async getCallerStatus(phoneNumber: string): Promise<{
    isContact: boolean;
    isOnline: boolean;
    name: string;
  }> {
    const contact = ContactService.getContactByPhone(phoneNumber);

    return {
      isContact: !!contact,
      isOnline: contact?.isOnline || false,
      name: contact?.name || this.formatPhoneNumber(phoneNumber),
    };
  }

  /**
   * Update caller avatar during call (for future enhancement)
   */
  async updateCallerAvatar(callId: string, avatarUrl: string): Promise<void> {
    try {
      // Store avatar for in-app display
      // Note: Native call UI avatar update is limited on both platforms
      console.log(`📸 Avatar updated for call ${callId}: ${avatarUrl}`);
    } catch (error) {
      console.error('Failed to update caller avatar:', error);
    }
  }
}

export default new CallerIdentificationService();

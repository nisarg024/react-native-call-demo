import CallerIdentificationService from './CallerIdentificationService';
import ContactService from './ContactService';
import VoIPCallKeepService from './CallKeepService';

export interface User {
  id: string;
  name: string;
  phoneNumber: string;
  avatar?: string;
  isOnline: boolean;
}

class CallSimulationService {
  private currentUser: User = {
    id: 'user-mitul',
    name: 'Mitul',
    phoneNumber: '+91 98765 43210',
    isOnline: true,
  };

  /**
   * Simulate call from another user (like Harshil calling Mitul)
   */
  async simulateIncomingCallFromUser(
    callerName: string,
    callType: 'audio' | 'video' = 'audio',
  ): Promise<void> {
    try {
      // Get caller info from contacts
      const contacts = ContactService.getContacts();
      const caller = contacts.find(c => c.name.toLowerCase() === callerName.toLowerCase());

      if (!caller) {
        throw new Error(`Contact "${callerName}" not found in your contacts`);
      }

      console.log(`📞 Simulating incoming ${callType} call from ${caller.name}...`);

      // Generate unique call ID
      const callId = VoIPCallKeepService.generateCallId();

      // Use caller identification service to display the call
      await CallerIdentificationService.identifyAndDisplayCall(
        callId,
        caller.phoneNumber,
        callType,
      );

      console.log(`✅ Call displayed: ${caller.name} is calling you via FitnessX`);
    } catch (error) {
      console.error('Failed to simulate incoming call:', error);
      throw error;
    }
  }

  /**
   * Simulate making a call to another user (like Mitul calling Harshil)
   */
  async simulateOutgoingCallToUser(
    recipientName: string,
    callType: 'audio' | 'video' = 'audio',
  ): Promise<void> {
    try {
      const contacts = ContactService.getContacts();
      const recipient = contacts.find(c => c.name.toLowerCase() === recipientName.toLowerCase());

      if (!recipient) {
        throw new Error(`Contact "${recipientName}" not found`);
      }

      console.log(`📞 Making ${callType} call to ${recipient.name}...`);

      const callId = VoIPCallKeepService.generateCallId();

      // Start outgoing call
      await VoIPCallKeepService.startOutgoingCall(callId, recipient.name, callType);

      console.log(`✅ Outgoing call started to ${recipient.name}`);

      // Simulate what would happen on recipient's device
      console.log(
        `📱 On ${recipient.name}'s device: "${this.currentUser.name} calling via FitnessX"`,
      );
    } catch (error) {
      console.error('Failed to make outgoing call:', error);
      throw error;
    }
  }

  /**
   * Test scenario: Harshil calls Mitul
   */
  async testHarshilCallsMitul(): Promise<void> {
    console.log('\n🎬 SCENARIO: Harshil calls Mitul');
    console.log('📱 You are Mitul, Harshil is calling you...');

    await this.simulateIncomingCallFromUser('Harshil', 'audio');
  }

  /**
   * Test scenario: Mitul calls Harshil
   */
  async testMitulCallsHarshil(): Promise<void> {
    console.log('\n🎬 SCENARIO: Mitul calls Harshil');
    console.log('📱 You (Mitul) are calling Harshil...');

    await this.simulateOutgoingCallToUser('Harshil', 'audio');
  }

  /**
   * Test scenario: Priya video calls Mitul
   */
  async testPriyaVideoCallsMitul(): Promise<void> {
    console.log('\n🎬 SCENARIO: Priya video calls Mitul');
    console.log('📱 You are Mitul, Priya is video calling you...');

    await this.simulateIncomingCallFromUser('Priya', 'video');
  }

  /**
   * Test scenario: Unknown number calls Mitul
   */
  async testUnknownCallsMitul(): Promise<void> {
    console.log('\n🎬 SCENARIO: Unknown number calls Mitul');
    console.log('📱 Unknown number calling you...');

    const callId = VoIPCallKeepService.generateCallId();
    await CallerIdentificationService.identifyAndDisplayCall(callId, '+91 99999 88888', 'audio');
  }

  /**
   * Get current user info
   */
  getCurrentUser(): User {
    return this.currentUser;
  }

  /**
   * Set current user (for testing different users)
   */
  setCurrentUser(user: User): void {
    this.currentUser = user;
  }

  /**
   * Get all available test scenarios
   */
  getTestScenarios(): Array<{
    id: string;
    title: string;
    description: string;
    action: () => Promise<void>;
  }> {
    return [
      {
        id: 'harshil-calls-mitul',
        title: '📞 Harshil Calls You',
        description: 'Harshil (contact) calls Mitul via FitnessX',
        action: () => this.testHarshilCallsMitul(),
      },
      {
        id: 'mitul-calls-harshil',
        title: '📞 You Call Harshil',
        description: 'Mitul calls Harshil via FitnessX',
        action: () => this.testMitulCallsHarshil(),
      },
      {
        id: 'priya-video-calls',
        title: '📹 Priya Video Calls You',
        description: 'Priya (contact) video calls Mitul via FitnessX',
        action: () => this.testPriyaVideoCallsMitul(),
      },
      {
        id: 'unknown-calls',
        title: '❓ Unknown Number Calls',
        description: 'Unknown number calls you via FitnessX',
        action: () => this.testUnknownCallsMitul(),
      },
    ];
  }
}

export default new CallSimulationService();

import { Injectable, OnModuleInit } from '@nestjs/common';
import { generateKeyPairSync, createSign, createVerify } from 'crypto';
import { UsersService } from '../users/users.service';

@Injectable()
export class SignatureService implements OnModuleInit {
  private serverPrivateKey: string;
  private serverPublicKey: string;

  constructor(private usersService: UsersService) {}

  onModuleInit() {
    const { privateKey, publicKey } = generateKeyPairSync('rsa', {
      modulusLength: 2048,
      publicKeyEncoding: { type: 'spki', format: 'pem' },
      privateKeyEncoding: { type: 'pkcs8', format: 'pem' },
    });
    this.serverPrivateKey = privateKey;
    this.serverPublicKey = publicKey;
    console.log('Server RSA key pair generated');
  }

  getServerPublicKey(): string {
    return this.serverPublicKey;
  }

  // Scenario 1: Client signs → Server verifies
  verifyClientSignature(message: string, signature: string, publicKeyPem: string): boolean {
    try {
      const verify = createVerify('SHA256');
      verify.update(message);
      verify.end();
      return verify.verify(publicKeyPem, Buffer.from(signature, 'base64'));
    } catch {
      return false;
    }
  }

  // Scenario 2: Server signs → Client verifies
  signMessage(message: string): string {
    const sign = createSign('SHA256');
    sign.update(message);
    sign.end();
    return sign.sign(this.serverPrivateKey, 'base64');
  }

  generateSignedMessage(): { message: string; signature: string; publicKey: string } {
    const messages = [
      'Exchange rate data verified by CNB server',
      'Transaction confirmed at ' + new Date().toISOString(),
      'Secure message: ' + Math.random().toString(36).substring(2, 15),
      'Server timestamp: ' + Date.now(),
    ];
    const message = messages[Math.floor(Math.random() * messages.length)];
    const signature = this.signMessage(message);
    return { message, signature, publicKey: this.serverPublicKey };
  }

  async saveClientPublicKey(userId: number, publicKey: string): Promise<void> {
    await this.usersService.updatePublicKey(userId, publicKey);
  }

  async verifyWithStoredKey(userId: number, message: string, signature: string): Promise<boolean> {
    const user = await this.usersService.findOne(userId);
    if (!user.publicKey) return false;
    return this.verifyClientSignature(message, signature, user.publicKey);
  }
}

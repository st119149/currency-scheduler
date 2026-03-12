import { Controller, Get, Post, Body, UseGuards, Request } from '@nestjs/common';
import { ApiTags, ApiOperation, ApiBearerAuth, ApiResponse } from '@nestjs/swagger';
import { SignatureService } from './signature.service';
import { SignMessageDto } from './dto/sign-message.dto';
import { VerifyClientDto } from './dto/verify-client.dto';
import { SavePublicKeyDto } from './dto/save-public-key.dto';
import { JwtAuthGuard } from '../auth/jwt-auth.guard';

@ApiTags('signature')
@ApiBearerAuth('JWT-auth')
@UseGuards(JwtAuthGuard)
@Controller('api/signature')
export class SignatureController {
  constructor(private readonly signatureService: SignatureService) {}

  // Scenario 2: Client requests server public key
  @Get('server-public-key')
  @ApiOperation({ summary: 'Scenario 2: Get server public key' })
  @ApiResponse({ status: 200, description: 'Server RSA public key in PEM format' })
  getServerPublicKey() {
    return { publicKey: this.signatureService.getServerPublicKey() };
  }

  // Scenario 2: Client requests a server-signed message
  @Get('server-signed-message')
  @ApiOperation({ summary: 'Scenario 2: Get a message signed by the server' })
  @ApiResponse({ status: 200, description: 'Returns message + signature + server public key' })
  getServerSignedMessage() {
    return this.signatureService.generateSignedMessage();
  }

  // Scenario 1: Save client's public key
  @Post('save-public-key')
  @ApiOperation({ summary: 'Scenario 1: Register client public key on server' })
  @ApiResponse({ status: 201, description: 'Public key saved' })
  async savePublicKey(@Request() req, @Body() dto: SavePublicKeyDto) {
    await this.signatureService.saveClientPublicKey(req.user.id, dto.publicKey);
    return { message: 'Public key saved successfully' };
  }

  // Scenario 1: Client sends signed message, server verifies
  @Post('verify-client')
  @ApiOperation({ summary: 'Scenario 1: Server verifies client-signed message' })
  @ApiResponse({ status: 200, description: 'Returns verification result' })
  verifyClientSignature(@Request() req, @Body() dto: VerifyClientDto) {
    const valid = this.signatureService.verifyClientSignature(
      dto.message,
      dto.signature,
      dto.publicKey,
    );
    return {
      valid,
      message: dto.message,
      status: valid ? 'Signature verified ✓' : 'Signature invalid ✗',
    };
  }

  // Scenario 1: Verify using stored public key
  @Post('verify-stored')
  @ApiOperation({ summary: 'Scenario 1: Verify using stored user public key' })
  async verifyWithStoredKey(@Request() req, @Body() dto: SignMessageDto) {
    const valid = await this.signatureService.verifyWithStoredKey(
      req.user.id,
      dto.message,
      dto.signature,
    );
    return { valid, status: valid ? 'Signature verified ✓' : 'Signature invalid ✗' };
  }
}

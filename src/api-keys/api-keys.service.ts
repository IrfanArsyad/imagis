import {
  Injectable,
  NotFoundException,
  ForbiddenException,
} from '@nestjs/common';
import { randomBytes } from 'crypto';
import { PrismaService } from '../prisma/prisma.service';
import { CreateApiKeyDto } from './dto/create-api-key.dto';

@Injectable()
export class ApiKeysService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateApiKeyDto) {
    const key = this.generateApiKey();

    const apiKey = await this.prisma.apiKey.create({
      data: {
        key,
        name: dto.name,
        userId,
      },
    });

    // Return the full key only once during creation
    return {
      id: apiKey.id,
      key: apiKey.key,
      name: apiKey.name,
      createdAt: apiKey.createdAt,
      message: 'Save this key securely. It will not be shown again.',
    };
  }

  async findAllByUser(userId: string) {
    const apiKeys = await this.prisma.apiKey.findMany({
      where: { userId },
      orderBy: { createdAt: 'desc' },
      select: {
        id: true,
        name: true,
        key: true,
        lastUsed: true,
        createdAt: true,
      },
    });

    // Mask the API keys for security
    return apiKeys.map((key) => ({
      ...key,
      key: this.maskApiKey(key.key),
    }));
  }

  async getFullKey(id: string, userId: string) {
    const apiKey = await this.prisma.apiKey.findUnique({
      where: { id },
    });

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    if (apiKey.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return { key: apiKey.key, name: apiKey.name };
  }

  async delete(id: string, userId: string) {
    const apiKey = await this.prisma.apiKey.findUnique({
      where: { id },
    });

    if (!apiKey) {
      throw new NotFoundException('API key not found');
    }

    if (apiKey.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    await this.prisma.apiKey.delete({
      where: { id },
    });

    return { message: 'API key revoked successfully' };
  }

  private generateApiKey(): string {
    const prefix = 'img';
    const random = randomBytes(24).toString('hex');
    return `${prefix}_${random}`;
  }

  private maskApiKey(key: string): string {
    if (key.length <= 12) return key;
    return key.substring(0, 8) + '...' + key.substring(key.length - 4);
  }
}

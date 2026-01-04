import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  UnauthorizedException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as crypto from 'crypto';
import * as bcrypt from 'bcrypt';
import * as path from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { ImageProcessorService } from '../images/image-processor.service';
import { CreateShareDto } from './dto/create-share.dto';

@Injectable()
export class SharesService {
  private uploadDir: string;

  constructor(
    private prisma: PrismaService,
    private imageProcessor: ImageProcessorService,
    private configService: ConfigService,
  ) {
    this.uploadDir = this.configService.get<string>('UPLOAD_DIR') || './uploads';
  }

  async create(userId: string, dto: CreateShareDto) {
    // Verify image ownership
    const image = await this.prisma.image.findFirst({
      where: { id: dto.imageId, userId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    // Generate unique token
    const token = crypto.randomBytes(16).toString('hex');

    // Hash password if provided
    let hashedPassword: string | null = null;
    if (dto.password) {
      hashedPassword = await bcrypt.hash(dto.password, 10);
    }

    const shareLink = await this.prisma.shareLink.create({
      data: {
        token,
        imageId: dto.imageId,
        userId,
        password: hashedPassword,
        expiresAt: dto.expiresAt ? new Date(dto.expiresAt) : null,
      },
      include: {
        image: {
          select: { filename: true, originalName: true },
        },
      },
    });

    return {
      id: shareLink.id,
      token: shareLink.token,
      url: `/s/${shareLink.token}`,
      hasPassword: !!shareLink.password,
      expiresAt: shareLink.expiresAt,
      image: shareLink.image,
      createdAt: shareLink.createdAt,
    };
  }

  async findAllByUser(userId: string) {
    const shares = await this.prisma.shareLink.findMany({
      where: { userId },
      include: {
        image: {
          select: { id: true, filename: true, originalName: true },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    return shares.map((share) => ({
      id: share.id,
      token: share.token,
      url: `/s/${share.token}`,
      hasPassword: !!share.password,
      expiresAt: share.expiresAt,
      views: share.views,
      image: share.image,
      createdAt: share.createdAt,
    }));
  }

  async findByToken(token: string) {
    const share = await this.prisma.shareLink.findUnique({
      where: { token },
      include: {
        image: true,
      },
    });

    if (!share) {
      throw new NotFoundException('Share link not found');
    }

    // Check expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      throw new ForbiddenException('Share link has expired');
    }

    return {
      id: share.id,
      hasPassword: !!share.password,
      expiresAt: share.expiresAt,
      image: share.image,
    };
  }

  async accessShare(token: string, password?: string) {
    const share = await this.prisma.shareLink.findUnique({
      where: { token },
      include: {
        image: true,
      },
    });

    if (!share) {
      throw new NotFoundException('Share link not found');
    }

    // Check expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      throw new ForbiddenException('Share link has expired');
    }

    // Check password if required
    if (share.password) {
      if (!password) {
        throw new UnauthorizedException('Password required');
      }
      const isValid = await bcrypt.compare(password, share.password);
      if (!isValid) {
        throw new UnauthorizedException('Invalid password');
      }
    }

    // Increment view count
    await this.prisma.shareLink.update({
      where: { id: share.id },
      data: { views: { increment: 1 } },
    });

    return {
      image: {
        ...share.image,
        url: `/i/${share.image.filename}`,
      },
    };
  }

  async getSharedImageBuffer(
    token: string,
    password?: string,
    options?: { width?: number; height?: number; thumb?: boolean },
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const share = await this.prisma.shareLink.findUnique({
      where: { token },
      include: {
        image: true,
      },
    });

    if (!share) {
      throw new NotFoundException('Share link not found');
    }

    // Check expiration
    if (share.expiresAt && new Date() > share.expiresAt) {
      throw new ForbiddenException('Share link has expired');
    }

    // Check password if required
    if (share.password) {
      if (!password) {
        throw new UnauthorizedException('Password required');
      }
      const isValid = await bcrypt.compare(password, share.password);
      if (!isValid) {
        throw new UnauthorizedException('Invalid password');
      }
    }

    const filePath = path.join(this.uploadDir, share.image.filename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Image file not found');
    }

    let buffer: Buffer;

    if (options?.thumb) {
      buffer = await this.imageProcessor.generateThumbnail(filePath);
    } else if (options?.width || options?.height) {
      buffer = await this.imageProcessor.resize(filePath, {
        width: options.width,
        height: options.height,
      });
    } else {
      buffer = fs.readFileSync(filePath);
    }

    return { buffer, mimeType: share.image.mimeType };
  }

  async delete(id: string, userId: string) {
    const share = await this.prisma.shareLink.findFirst({
      where: { id, userId },
    });

    if (!share) {
      throw new NotFoundException('Share link not found');
    }

    await this.prisma.shareLink.delete({
      where: { id },
    });

    return { message: 'Share link deleted successfully' };
  }
}

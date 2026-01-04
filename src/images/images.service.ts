import {
  Injectable,
  NotFoundException,
  ForbiddenException,
  BadRequestException,
} from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import { v4 as uuidv4 } from 'uuid';
import * as path from 'path';
import * as fs from 'fs';
import { PrismaService } from '../prisma/prisma.service';
import { ImageProcessorService } from './image-processor.service';
import { UploadImageDto } from './dto/upload-image.dto';

const ALLOWED_MIME_TYPES = [
  'image/jpeg',
  'image/png',
  'image/gif',
  'image/webp',
  'image/svg+xml',
];

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10MB

@Injectable()
export class ImagesService {
  private uploadDir: string;

  constructor(
    private prisma: PrismaService,
    private imageProcessor: ImageProcessorService,
    private configService: ConfigService,
  ) {
    this.uploadDir = this.configService.get<string>('UPLOAD_DIR') || './uploads';
    if (!fs.existsSync(this.uploadDir)) {
      fs.mkdirSync(this.uploadDir, { recursive: true });
    }
  }

  async upload(
    file: Express.Multer.File,
    userId: string,
    dto: UploadImageDto,
  ) {
    if (!file) {
      throw new BadRequestException('No file uploaded');
    }

    if (!ALLOWED_MIME_TYPES.includes(file.mimetype)) {
      throw new BadRequestException(
        `Invalid file type. Allowed: ${ALLOWED_MIME_TYPES.join(', ')}`,
      );
    }

    if (file.size > MAX_FILE_SIZE) {
      throw new BadRequestException(
        `File too large. Maximum size: ${MAX_FILE_SIZE / 1024 / 1024}MB`,
      );
    }

    // Check storage quota
    const user = await this.prisma.user.findUnique({
      where: { id: userId },
      select: { storageLimit: true },
    });

    const currentUsage = await this.prisma.image.aggregate({
      where: { userId },
      _sum: { size: true },
    });

    const usedStorage = currentUsage._sum.size || 0;
    if (usedStorage + file.size > (user?.storageLimit || 0)) {
      throw new BadRequestException(
        `Storage quota exceeded. Used: ${Math.round(usedStorage / 1024 / 1024)}MB, Limit: ${Math.round((user?.storageLimit || 0) / 1024 / 1024)}MB`,
      );
    }

    // Validate folder if provided
    if (dto.folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: dto.folderId, userId },
      });
      if (!folder) {
        throw new BadRequestException('Folder not found');
      }
    }

    const ext = path.extname(file.originalname).toLowerCase();
    const filename = `${uuidv4()}${ext}`;
    const filePath = path.join(this.uploadDir, filename);

    const metadata = await this.imageProcessor.processAndSave(
      file.buffer,
      filePath,
    );

    const image = await this.prisma.image.create({
      data: {
        filename,
        originalName: file.originalname,
        mimeType: file.mimetype,
        size: file.size,
        width: metadata.width,
        height: metadata.height,
        userId,
        folderId: dto.folderId,
        isPublic: dto.isPublic ?? true,
      },
      include: {
        folder: { select: { id: true, name: true, path: true } },
      },
    });

    return {
      id: image.id,
      filename: image.filename,
      originalName: image.originalName,
      mimeType: image.mimeType,
      size: image.size,
      width: image.width,
      height: image.height,
      isPublic: image.isPublic,
      folderId: image.folderId,
      folder: image.folder,
      url: `/i/${image.filename}`,
      createdAt: image.createdAt,
    };
  }

  async findAllByUser(
    userId: string,
    page: number = 1,
    limit: number = 20,
    folderId?: string | null,
    sortBy?: string,
    sortOrder: 'asc' | 'desc' = 'desc',
    search?: string,
    tagIds?: string[],
    cursor?: string,
  ) {
    const where: any = { userId };

    // If folderId is explicitly provided (including null for root)
    if (folderId !== undefined) {
      where.folderId = folderId || null;
    }

    // Search by originalName (SQLite LIKE is case-insensitive by default)
    if (search) {
      where.originalName = {
        contains: search,
      };
    }

    // Filter by tags
    if (tagIds && tagIds.length > 0) {
      where.tags = {
        some: {
          tagId: { in: tagIds },
        },
      };
    }

    // Build orderBy based on sortBy parameter
    let orderBy: any = { createdAt: 'desc' };
    if (sortBy === 'name') {
      orderBy = { originalName: sortOrder };
    } else if (sortBy === 'size') {
      orderBy = { size: sortOrder };
    } else if (sortBy === 'date') {
      orderBy = { createdAt: sortOrder };
    }

    // Cursor-based pagination
    const cursorConfig = cursor ? { id: cursor } : undefined;
    const skip = cursor ? 1 : (page - 1) * limit; // Skip the cursor itself when using cursor

    const [images, total] = await Promise.all([
      this.prisma.image.findMany({
        where,
        orderBy,
        skip,
        take: limit,
        cursor: cursorConfig,
        select: {
          id: true,
          filename: true,
          originalName: true,
          mimeType: true,
          size: true,
          width: true,
          height: true,
          isPublic: true,
          folderId: true,
          folder: { select: { id: true, name: true, path: true } },
          tags: {
            select: {
              tag: { select: { id: true, name: true, color: true } },
            },
          },
          createdAt: true,
        },
      }),
      this.prisma.image.count({ where }),
    ]);

    const nextCursor = images.length === limit ? images[images.length - 1]?.id : null;

    return {
      data: images.map((img) => ({
        ...img,
        tags: img.tags.map((t) => t.tag),
        url: `/i/${img.filename}`,
      })),
      meta: {
        total,
        page,
        limit,
        totalPages: Math.ceil(total / limit),
        nextCursor,
      },
    };
  }

  async findOne(id: string, userId?: string) {
    const image = await this.prisma.image.findUnique({
      where: { id },
      include: {
        folder: { select: { id: true, name: true, path: true } },
      },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (!image.isPublic && image.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return {
      ...image,
      url: `/i/${image.filename}`,
    };
  }

  async findByFilename(filename: string) {
    const image = await this.prisma.image.findUnique({
      where: { filename },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    return image;
  }

  async getImageBuffer(
    filename: string,
    options?: { width?: number; height?: number; thumb?: boolean },
  ): Promise<{ buffer: Buffer; mimeType: string }> {
    const image = await this.findByFilename(filename);
    const filePath = path.join(this.uploadDir, image.filename);

    if (!fs.existsSync(filePath)) {
      throw new NotFoundException('Image file not found');
    }

    let buffer: Buffer;
    let mimeType = image.mimeType;

    if (options?.thumb) {
      buffer = await this.imageProcessor.generateThumbnail(filePath);
      // Thumbnails are always PNG (sharp converts SVG/other formats to PNG)
      mimeType = 'image/png';
    } else if (options?.width || options?.height) {
      buffer = await this.imageProcessor.resize(filePath, {
        width: options.width,
        height: options.height,
      });
      // Resized images keep original format, except SVG becomes PNG
      if (image.mimeType === 'image/svg+xml') {
        mimeType = 'image/png';
      }
    } else {
      buffer = fs.readFileSync(filePath);
    }

    return { buffer, mimeType };
  }

  async delete(id: string, userId: string) {
    const image = await this.prisma.image.findUnique({
      where: { id },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    const filePath = path.join(this.uploadDir, image.filename);
    if (fs.existsSync(filePath)) {
      fs.unlinkSync(filePath);
    }

    await this.prisma.image.delete({
      where: { id },
    });

    return { message: 'Image deleted successfully' };
  }

  async updateVisibility(id: string, userId: string, isPublic: boolean) {
    const image = await this.prisma.image.findUnique({
      where: { id },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    return this.prisma.image.update({
      where: { id },
      data: { isPublic },
    });
  }

  async moveToFolder(id: string, userId: string, folderId: string | null) {
    const image = await this.prisma.image.findUnique({
      where: { id },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    if (image.userId !== userId) {
      throw new ForbiddenException('Access denied');
    }

    // Validate folder if provided
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: folderId, userId },
      });
      if (!folder) {
        throw new BadRequestException('Folder not found');
      }
    }

    return this.prisma.image.update({
      where: { id },
      data: { folderId },
      include: {
        folder: { select: { id: true, name: true, path: true } },
      },
    });
  }

  async bulkMoveToFolder(imageIds: string[], userId: string, folderId: string | null) {
    // Validate folder if provided
    if (folderId) {
      const folder = await this.prisma.folder.findFirst({
        where: { id: folderId, userId },
      });
      if (!folder) {
        throw new BadRequestException('Folder not found');
      }
    }

    // Verify all images belong to the user
    const images = await this.prisma.image.findMany({
      where: { id: { in: imageIds }, userId },
    });

    if (images.length !== imageIds.length) {
      throw new ForbiddenException('Some images not found or access denied');
    }

    await this.prisma.image.updateMany({
      where: { id: { in: imageIds } },
      data: { folderId },
    });

    return { message: `${images.length} images moved successfully` };
  }

  async bulkDelete(imageIds: string[], userId: string) {
    // Verify all images belong to the user
    const images = await this.prisma.image.findMany({
      where: { id: { in: imageIds }, userId },
    });

    if (images.length !== imageIds.length) {
      throw new ForbiddenException('Some images not found or access denied');
    }

    // Delete physical files
    for (const image of images) {
      const filePath = path.join(this.uploadDir, image.filename);
      if (fs.existsSync(filePath)) {
        fs.unlinkSync(filePath);
      }
    }

    // Delete database records
    await this.prisma.image.deleteMany({
      where: { id: { in: imageIds } },
    });

    return { message: `${images.length} images deleted successfully` };
  }
}

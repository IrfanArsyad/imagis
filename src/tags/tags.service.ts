import {
  Injectable,
  NotFoundException,
  ConflictException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateTagDto } from './dto/create-tag.dto';

@Injectable()
export class TagsService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateTagDto) {
    // Check if tag with same name exists
    const existing = await this.prisma.tag.findUnique({
      where: { userId_name: { userId, name: dto.name } },
    });

    if (existing) {
      throw new ConflictException('Tag already exists');
    }

    return this.prisma.tag.create({
      data: {
        name: dto.name,
        color: dto.color || '#6366f1',
        userId,
      },
    });
  }

  async findAll(userId: string) {
    return this.prisma.tag.findMany({
      where: { userId },
      include: {
        _count: { select: { images: true } },
      },
      orderBy: { name: 'asc' },
    });
  }

  async delete(id: string, userId: string) {
    const tag = await this.prisma.tag.findFirst({
      where: { id, userId },
    });

    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    await this.prisma.tag.delete({ where: { id } });

    return { message: 'Tag deleted successfully' };
  }

  async addTagToImage(imageId: string, tagId: string, userId: string) {
    // Verify ownership
    const [image, tag] = await Promise.all([
      this.prisma.image.findFirst({ where: { id: imageId, userId } }),
      this.prisma.tag.findFirst({ where: { id: tagId, userId } }),
    ]);

    if (!image) {
      throw new NotFoundException('Image not found');
    }
    if (!tag) {
      throw new NotFoundException('Tag not found');
    }

    // Check if already tagged
    const existing = await this.prisma.imageTag.findUnique({
      where: { imageId_tagId: { imageId, tagId } },
    });

    if (existing) {
      return existing;
    }

    return this.prisma.imageTag.create({
      data: { imageId, tagId },
      include: { tag: true },
    });
  }

  async removeTagFromImage(imageId: string, tagId: string, userId: string) {
    // Verify ownership
    const image = await this.prisma.image.findFirst({
      where: { id: imageId, userId },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    const imageTag = await this.prisma.imageTag.findUnique({
      where: { imageId_tagId: { imageId, tagId } },
    });

    if (!imageTag) {
      throw new NotFoundException('Tag not attached to image');
    }

    await this.prisma.imageTag.delete({
      where: { id: imageTag.id },
    });

    return { message: 'Tag removed from image' };
  }

  async getImageTags(imageId: string, userId: string) {
    const image = await this.prisma.image.findFirst({
      where: { id: imageId, userId },
      include: {
        tags: {
          include: { tag: true },
        },
      },
    });

    if (!image) {
      throw new NotFoundException('Image not found');
    }

    return image.tags.map((it) => it.tag);
  }
}

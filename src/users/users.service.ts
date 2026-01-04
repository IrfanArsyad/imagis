import { Injectable, NotFoundException } from '@nestjs/common';
import * as bcrypt from 'bcrypt';
import { PrismaService } from '../prisma/prisma.service';
import { UpdateUserDto } from './dto/update-user.dto';

@Injectable()
export class UsersService {
  constructor(private prisma: PrismaService) {}

  async findById(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        createdAt: true,
        _count: {
          select: {
            images: true,
            apiKeys: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    return user;
  }

  async update(id: string, dto: UpdateUserDto) {
    const data: any = {};

    if (dto.name !== undefined) {
      data.name = dto.name;
    }

    if (dto.password) {
      data.password = await bcrypt.hash(dto.password, 10);
    }

    const user = await this.prisma.user.update({
      where: { id },
      data,
      select: {
        id: true,
        email: true,
        name: true,
        updatedAt: true,
      },
    });

    return user;
  }

  async getStats(userId: string) {
    const [user, imageCount, totalSize] = await Promise.all([
      this.prisma.user.findUnique({
        where: { id: userId },
        select: { storageLimit: true },
      }),
      this.prisma.image.count({ where: { userId } }),
      this.prisma.image.aggregate({
        where: { userId },
        _sum: { size: true },
      }),
    ]);

    return {
      imageCount,
      totalSize: totalSize._sum.size || 0,
      storageLimit: user?.storageLimit || 0,
    };
  }
}

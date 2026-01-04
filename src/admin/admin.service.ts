import { Injectable, NotFoundException, ConflictException } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import * as bcrypt from 'bcrypt';
import { statfs } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  async createUser(data: {
    email: string;
    password: string;
    name?: string;
    isAdmin?: boolean;
    storageLimit?: number;
  }) {
    const existingUser = await this.prisma.user.findUnique({
      where: { email: data.email },
    });

    if (existingUser) {
      throw new ConflictException('Email already registered');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await this.prisma.user.create({
      data: {
        email: data.email,
        password: hashedPassword,
        name: data.name,
        isAdmin: data.isAdmin ?? false,
        storageLimit: data.storageLimit ?? 104857600, // 100MB default
      },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        storageLimit: true,
        createdAt: true,
      },
    });

    return user;
  }

  async getAllUsers() {
    const users = await this.prisma.user.findMany({
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        storageLimit: true,
        createdAt: true,
        _count: {
          select: {
            images: true,
            folders: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    });

    // Get storage usage for each user
    const usersWithUsage = await Promise.all(
      users.map(async (user) => {
        const usage = await this.prisma.image.aggregate({
          where: { userId: user.id },
          _sum: { size: true },
        });

        return {
          ...user,
          storageUsed: usage._sum.size || 0,
        };
      })
    );

    return usersWithUsage;
  }

  async getUser(id: string) {
    const user = await this.prisma.user.findUnique({
      where: { id },
      select: {
        id: true,
        email: true,
        name: true,
        isAdmin: true,
        storageLimit: true,
        createdAt: true,
        _count: {
          select: {
            images: true,
            folders: true,
            apiKeys: true,
          },
        },
      },
    });

    if (!user) {
      throw new NotFoundException('User not found');
    }

    const usage = await this.prisma.image.aggregate({
      where: { userId: id },
      _sum: { size: true },
    });

    return {
      ...user,
      storageUsed: usage._sum.size || 0,
    };
  }

  async updateStorageLimit(id: string, storageLimit: number) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: { storageLimit },
      select: {
        id: true,
        email: true,
        name: true,
        storageLimit: true,
      },
    });
  }

  async setAdminStatus(id: string, isAdmin: boolean) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    return this.prisma.user.update({
      where: { id },
      data: { isAdmin },
      select: {
        id: true,
        email: true,
        isAdmin: true,
      },
    });
  }

  async deleteUser(id: string) {
    const user = await this.prisma.user.findUnique({ where: { id } });
    if (!user) {
      throw new NotFoundException('User not found');
    }

    // Delete user and all related data (cascade)
    await this.prisma.user.delete({ where: { id } });

    return { message: 'User deleted successfully' };
  }

  async getSystemStats() {
    const [userCount, imageCount, totalStorage] = await Promise.all([
      this.prisma.user.count(),
      this.prisma.image.count(),
      this.prisma.image.aggregate({ _sum: { size: true } }),
    ]);

    return {
      userCount,
      imageCount,
      totalStorage: totalStorage._sum.size || 0,
    };
  }

  async getDiskStats() {
    const uploadsPath = join(process.cwd(), 'uploads');

    try {
      const stats = await statfs(uploadsPath);
      const blockSize = stats.bsize;
      const totalBlocks = stats.blocks;
      const freeBlocks = stats.bfree;
      const availableBlocks = stats.bavail;

      return {
        total: totalBlocks * blockSize,
        free: freeBlocks * blockSize,
        available: availableBlocks * blockSize,
        used: (totalBlocks - freeBlocks) * blockSize,
        usedPercent: Math.round(((totalBlocks - freeBlocks) / totalBlocks) * 100),
      };
    } catch {
      return {
        total: 0,
        free: 0,
        available: 0,
        used: 0,
        usedPercent: 0,
        error: 'Could not read disk stats',
      };
    }
  }
}

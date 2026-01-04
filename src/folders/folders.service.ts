import {
  Injectable,
  NotFoundException,
  ConflictException,
  ForbiddenException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { CreateFolderDto } from './dto/create-folder.dto';

@Injectable()
export class FoldersService {
  constructor(private prisma: PrismaService) {}

  async create(userId: string, dto: CreateFolderDto) {
    let parentPath = '';

    if (dto.parentId) {
      const parent = await this.prisma.folder.findFirst({
        where: { id: dto.parentId, userId },
      });

      if (!parent) {
        throw new NotFoundException('Parent folder not found');
      }

      parentPath = parent.path;
    }

    const path = parentPath ? `${parentPath}/${dto.name}` : `/${dto.name}`;

    const existing = await this.prisma.folder.findUnique({
      where: { userId_path: { userId, path } },
    });

    if (existing) {
      throw new ConflictException('Folder already exists at this path');
    }

    const folder = await this.prisma.folder.create({
      data: {
        name: dto.name,
        path,
        parentId: dto.parentId,
        userId,
      },
      include: {
        _count: { select: { images: true, children: true } },
      },
    });

    return folder;
  }

  async findAll(userId: string, parentId?: string) {
    const folders = await this.prisma.folder.findMany({
      where: {
        userId,
        parentId: parentId || null,
      },
      orderBy: { name: 'asc' },
      include: {
        _count: { select: { images: true, children: true } },
      },
    });

    return folders;
  }

  async findOne(id: string, userId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id, userId },
      include: {
        children: {
          orderBy: { name: 'asc' },
          include: {
            _count: { select: { images: true, children: true } },
          },
        },
        images: {
          orderBy: { createdAt: 'desc' },
          take: 50,
        },
        _count: { select: { images: true, children: true } },
      },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    return folder;
  }

  async findByPath(userId: string, path: string) {
    const folder = await this.prisma.folder.findUnique({
      where: { userId_path: { userId, path } },
      include: {
        children: {
          orderBy: { name: 'asc' },
          include: {
            _count: { select: { images: true, children: true } },
          },
        },
        images: {
          orderBy: { createdAt: 'desc' },
        },
        _count: { select: { images: true, children: true } },
      },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    return folder;
  }

  async rename(id: string, userId: string, newName: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id, userId },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    const parentPath = folder.path.substring(0, folder.path.lastIndexOf('/'));
    const newPath = parentPath ? `${parentPath}/${newName}` : `/${newName}`;

    const existing = await this.prisma.folder.findUnique({
      where: { userId_path: { userId, path: newPath } },
    });

    if (existing && existing.id !== id) {
      throw new ConflictException('Folder already exists at this path');
    }

    // Update this folder and all children paths
    const oldPath = folder.path;

    await this.prisma.$transaction(async (tx) => {
      // Update current folder
      await tx.folder.update({
        where: { id },
        data: { name: newName, path: newPath },
      });

      // Update all children paths
      const children = await tx.folder.findMany({
        where: {
          userId,
          path: { startsWith: oldPath + '/' },
        },
      });

      for (const child of children) {
        const updatedPath = child.path.replace(oldPath, newPath);
        await tx.folder.update({
          where: { id: child.id },
          data: { path: updatedPath },
        });
      }
    });

    return this.findOne(id, userId);
  }

  async delete(id: string, userId: string) {
    const folder = await this.prisma.folder.findFirst({
      where: { id, userId },
    });

    if (!folder) {
      throw new NotFoundException('Folder not found');
    }

    // Delete folder (cascade will delete children and set images.folderId to null)
    await this.prisma.folder.delete({
      where: { id },
    });

    return { message: 'Folder deleted successfully' };
  }

  async getTree(userId: string) {
    const folders = await this.prisma.folder.findMany({
      where: { userId },
      orderBy: { path: 'asc' },
      include: {
        _count: { select: { images: true } },
      },
    });

    return this.buildTree(folders);
  }

  private buildTree(folders: any[], parentId: string | null = null): any[] {
    return folders
      .filter((f) => f.parentId === parentId)
      .map((folder) => ({
        ...folder,
        children: this.buildTree(folders, folder.id),
      }));
  }
}

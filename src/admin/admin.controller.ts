import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { AdminService } from './admin.service';
import { AdminGuard } from '../common/guards/admin.guard';

@Controller('admin')
@UseGuards(AdminGuard)
export class AdminController {
  constructor(private adminService: AdminService) {}

  @Get('stats')
  async getSystemStats() {
    return this.adminService.getSystemStats();
  }

  @Get('disk')
  async getDiskStats() {
    return this.adminService.getDiskStats();
  }

  @Get('users')
  async getAllUsers() {
    return this.adminService.getAllUsers();
  }

  @Post('users')
  async createUser(
    @Body()
    data: {
      email: string;
      password: string;
      name?: string;
      isAdmin?: boolean;
      storageLimit?: number;
    },
  ) {
    return this.adminService.createUser(data);
  }

  @Get('users/:id')
  async getUser(@Param('id') id: string) {
    return this.adminService.getUser(id);
  }

  @Patch('users/:id/storage')
  async updateStorageLimit(
    @Param('id') id: string,
    @Body('storageLimit') storageLimit: number,
  ) {
    return this.adminService.updateStorageLimit(id, storageLimit);
  }

  @Patch('users/:id/admin')
  async setAdminStatus(
    @Param('id') id: string,
    @Body('isAdmin') isAdmin: boolean,
  ) {
    return this.adminService.setAdminStatus(id, isAdmin);
  }

  @Delete('users/:id')
  async deleteUser(@Param('id') id: string) {
    return this.adminService.deleteUser(id);
  }
}

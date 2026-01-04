import {
  Controller,
  Get,
  Post,
  Patch,
  Delete,
  Param,
  Query,
  Body,
  UseGuards,
} from '@nestjs/common';
import { FoldersService } from './folders.service';
import { CreateFolderDto } from './dto/create-folder.dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('folders')
@UseGuards(AuthGuard)
export class FoldersController {
  constructor(private foldersService: FoldersService) {}

  @Post()
  async create(
    @CurrentUser() user: CurrentUserData,
    @Body() dto: CreateFolderDto,
  ) {
    return this.foldersService.create(user.id, dto);
  }

  @Get()
  async findAll(
    @CurrentUser() user: CurrentUserData,
    @Query('parentId') parentId?: string,
  ) {
    return this.foldersService.findAll(user.id, parentId);
  }

  @Get('tree')
  async getTree(@CurrentUser() user: CurrentUserData) {
    return this.foldersService.getTree(user.id);
  }

  @Get(':id')
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.foldersService.findOne(id, user.id);
  }

  @Patch(':id/rename')
  async rename(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body('name') name: string,
  ) {
    return this.foldersService.rename(id, user.id, name);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.foldersService.delete(id, user.id);
  }
}

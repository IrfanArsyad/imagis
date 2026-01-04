import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Body,
  UseGuards,
} from '@nestjs/common';
import { TagsService } from './tags.service';
import { CreateTagDto } from './dto/create-tag.dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller('tags')
@UseGuards(AuthGuard)
export class TagsController {
  constructor(private tagsService: TagsService) {}

  @Post()
  async create(
    @CurrentUser() user: CurrentUserData,
    @Body() dto: CreateTagDto,
  ) {
    return this.tagsService.create(user.id, dto);
  }

  @Get()
  async findAll(@CurrentUser() user: CurrentUserData) {
    return this.tagsService.findAll(user.id);
  }

  @Delete(':id')
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.tagsService.delete(id, user.id);
  }

  @Post(':tagId/images/:imageId')
  async addToImage(
    @Param('tagId') tagId: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.tagsService.addTagToImage(imageId, tagId, user.id);
  }

  @Delete(':tagId/images/:imageId')
  async removeFromImage(
    @Param('tagId') tagId: string,
    @Param('imageId') imageId: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.tagsService.removeTagFromImage(imageId, tagId, user.id);
  }

  @Get('images/:imageId')
  async getImageTags(
    @Param('imageId') imageId: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.tagsService.getImageTags(imageId, user.id);
  }
}

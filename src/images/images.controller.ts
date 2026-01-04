import {
  Controller,
  Get,
  Post,
  Delete,
  Patch,
  Param,
  Query,
  Body,
  Res,
  UseGuards,
  UseInterceptors,
  UploadedFile,
  ParseIntPipe,
  DefaultValuePipe,
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import type { Response } from 'express';
import { ImagesService } from './images.service';
import { UploadImageDto } from './dto/upload-image.dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller()
export class ImagesController {
  constructor(private imagesService: ImagesService) {}

  @Post('images/upload')
  @UseGuards(AuthGuard)
  @UseInterceptors(
    FileInterceptor('file', {
      limits: { fileSize: 10 * 1024 * 1024 },
    }),
  )
  async upload(
    @UploadedFile() file: Express.Multer.File,
    @CurrentUser() user: CurrentUserData,
    @Body() dto: UploadImageDto,
  ) {
    return this.imagesService.upload(file, user.id, dto);
  }

  @Get('images')
  @UseGuards(AuthGuard)
  async findAll(
    @CurrentUser() user: CurrentUserData,
    @Query('page', new DefaultValuePipe(1), ParseIntPipe) page: number,
    @Query('limit', new DefaultValuePipe(20), ParseIntPipe) limit: number,
    @Query('folderId') folderId?: string,
    @Query('sortBy') sortBy?: string,
    @Query('sortOrder') sortOrder?: 'asc' | 'desc',
    @Query('search') search?: string,
    @Query('tagIds') tagIds?: string,
    @Query('cursor') cursor?: string,
  ) {
    // Handle special values
    const folderIdValue = folderId === 'root' ? null : folderId === 'all' ? undefined : folderId;
    const tagIdArray = tagIds ? tagIds.split(',').filter(Boolean) : undefined;
    return this.imagesService.findAllByUser(user.id, page, limit, folderIdValue, sortBy, sortOrder, search, tagIdArray, cursor);
  }

  @Get('images/:id')
  @UseGuards(AuthGuard)
  async findOne(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.imagesService.findOne(id, user.id);
  }

  @Delete('images/:id')
  @UseGuards(AuthGuard)
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.imagesService.delete(id, user.id);
  }

  @Patch('images/:id/visibility')
  @UseGuards(AuthGuard)
  async updateVisibility(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body('isPublic') isPublic: boolean,
  ) {
    return this.imagesService.updateVisibility(id, user.id, isPublic);
  }

  @Patch('images/:id/move')
  @UseGuards(AuthGuard)
  async moveToFolder(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
    @Body('folderId') folderId: string | null,
  ) {
    return this.imagesService.moveToFolder(id, user.id, folderId);
  }

  @Post('images/bulk-move')
  @UseGuards(AuthGuard)
  async bulkMove(
    @CurrentUser() user: CurrentUserData,
    @Body('imageIds') imageIds: string[],
    @Body('folderId') folderId: string | null,
  ) {
    return this.imagesService.bulkMoveToFolder(imageIds, user.id, folderId);
  }

  @Post('images/bulk-delete')
  @UseGuards(AuthGuard)
  async bulkDelete(
    @CurrentUser() user: CurrentUserData,
    @Body('imageIds') imageIds: string[],
  ) {
    return this.imagesService.bulkDelete(imageIds, user.id);
  }

  // Public image serving endpoint
  @Get('i/:filename')
  async serve(
    @Param('filename') filename: string,
    @Query('w') width: string,
    @Query('h') height: string,
    @Query('thumb') thumb: string,
    @Res() res: Response,
  ) {
    const options = {
      width: width ? parseInt(width, 10) : undefined,
      height: height ? parseInt(height, 10) : undefined,
      thumb: thumb === 'true' || thumb === '1',
    };

    const { buffer, mimeType } = await this.imagesService.getImageBuffer(
      filename,
      options,
    );

    res.set({
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000',
    });

    res.send(buffer);
  }
}

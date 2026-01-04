import {
  Controller,
  Get,
  Post,
  Delete,
  Param,
  Query,
  Body,
  Res,
  UseGuards,
} from '@nestjs/common';
import type { Response } from 'express';
import { SharesService } from './shares.service';
import { CreateShareDto } from './dto/create-share.dto';
import { AuthGuard } from '../common/guards/auth.guard';
import { CurrentUser } from '../common/decorators/current-user.decorator';
import type { CurrentUserData } from '../common/decorators/current-user.decorator';

@Controller()
export class SharesController {
  constructor(private sharesService: SharesService) {}

  @Post('shares')
  @UseGuards(AuthGuard)
  async create(
    @CurrentUser() user: CurrentUserData,
    @Body() dto: CreateShareDto,
  ) {
    return this.sharesService.create(user.id, dto);
  }

  @Get('shares')
  @UseGuards(AuthGuard)
  async findAll(@CurrentUser() user: CurrentUserData) {
    return this.sharesService.findAllByUser(user.id);
  }

  @Delete('shares/:id')
  @UseGuards(AuthGuard)
  async delete(
    @Param('id') id: string,
    @CurrentUser() user: CurrentUserData,
  ) {
    return this.sharesService.delete(id, user.id);
  }

  // Public share access - get info
  @Get('s/:token')
  async getShareInfo(@Param('token') token: string) {
    return this.sharesService.findByToken(token);
  }

  // Public share access - view with optional password
  @Post('s/:token/access')
  async accessShare(
    @Param('token') token: string,
    @Body('password') password?: string,
  ) {
    return this.sharesService.accessShare(token, password);
  }

  // Public image serving via share link
  @Get('s/:token/image')
  async serveSharedImage(
    @Param('token') token: string,
    @Query('w') width: string,
    @Query('h') height: string,
    @Query('thumb') thumb: string,
    @Query('password') password: string,
    @Res() res: Response,
  ) {
    const options = {
      width: width ? parseInt(width, 10) : undefined,
      height: height ? parseInt(height, 10) : undefined,
      thumb: thumb === 'true' || thumb === '1',
    };

    const { buffer, mimeType } = await this.sharesService.getSharedImageBuffer(
      token,
      password,
      options,
    );

    res.set({
      'Content-Type': mimeType,
      'Cache-Control': 'public, max-age=31536000',
    });

    res.send(buffer);
  }
}

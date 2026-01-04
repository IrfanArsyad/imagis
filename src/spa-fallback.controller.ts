import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { join } from 'path';

@Controller()
export class SpaFallbackController {
  @Get(['login', 'forgot-password', 'reset-password', 'keys', 'admin'])
  serveSpa(@Res() res: Response) {
    res.sendFile(join(__dirname, '..', 'web', 'dist', 'index.html'));
  }
}

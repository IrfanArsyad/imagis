import { Module } from '@nestjs/common';
import { MulterModule } from '@nestjs/platform-express';
import { JwtModule } from '@nestjs/jwt';
import { ConfigModule, ConfigService } from '@nestjs/config';
import { ImagesController } from './images.controller';
import { ImagesService } from './images.service';
import { ImageProcessorService } from './image-processor.service';
import { AuthGuard } from '../common/guards/auth.guard';

@Module({
  imports: [
    MulterModule.register({
      storage: undefined, // Use memory storage
    }),
    JwtModule.registerAsync({
      imports: [ConfigModule],
      useFactory: (configService: ConfigService) => ({
        secret: configService.get<string>('JWT_SECRET'),
      }),
      inject: [ConfigService],
    }),
  ],
  controllers: [ImagesController],
  providers: [ImagesService, ImageProcessorService, AuthGuard],
  exports: [ImagesService, ImageProcessorService],
})
export class ImagesModule {}

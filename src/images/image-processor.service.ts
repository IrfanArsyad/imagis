import { Injectable } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import sharp from 'sharp';
import * as path from 'path';
import * as fs from 'fs';

interface ImageMetadata {
  width: number;
  height: number;
  format: string;
}

interface ResizeOptions {
  width?: number;
  height?: number;
  fit?: 'cover' | 'contain' | 'fill' | 'inside' | 'outside';
}

@Injectable()
export class ImageProcessorService {
  private cacheDir: string;

  constructor(private configService: ConfigService) {
    const uploadDir = this.configService.get<string>('UPLOAD_DIR') || './uploads';
    this.cacheDir = path.join(uploadDir, '.cache');
    if (!fs.existsSync(this.cacheDir)) {
      fs.mkdirSync(this.cacheDir, { recursive: true });
    }
  }

  async getMetadata(filePath: string): Promise<ImageMetadata> {
    const metadata = await sharp(filePath).metadata();
    return {
      width: metadata.width || 0,
      height: metadata.height || 0,
      format: metadata.format || 'unknown',
    };
  }

  async resize(
    inputPath: string,
    options: ResizeOptions,
  ): Promise<Buffer> {
    // Check cache first
    const cacheKey = this.getCacheKey(path.basename(inputPath), options);
    const cachePath = path.join(this.cacheDir, cacheKey);

    if (fs.existsSync(cachePath)) {
      return fs.readFileSync(cachePath);
    }

    let pipeline = sharp(inputPath);

    if (options.width || options.height) {
      pipeline = pipeline.resize({
        width: options.width,
        height: options.height,
        fit: options.fit || 'inside',
        withoutEnlargement: true,
      });
    }

    const buffer = await pipeline.toBuffer();

    // Save to cache asynchronously
    fs.writeFile(cachePath, buffer, () => {});

    return buffer;
  }

  async generateThumbnail(
    inputPath: string,
    size: number = 200,
  ): Promise<Buffer> {
    // Check cache first
    const filename = path.basename(inputPath);
    const cacheKey = `thumb_${size}_${filename}`;
    const cachePath = path.join(this.cacheDir, cacheKey);

    if (fs.existsSync(cachePath)) {
      return fs.readFileSync(cachePath);
    }

    const buffer = await sharp(inputPath)
      .resize(size, size, {
        fit: 'cover',
        position: 'center',
      })
      .toBuffer();

    // Save to cache asynchronously
    fs.writeFile(cachePath, buffer, () => {});

    return buffer;
  }

  async processAndSave(
    inputBuffer: Buffer,
    outputPath: string,
  ): Promise<ImageMetadata> {
    const dir = path.dirname(outputPath);
    if (!fs.existsSync(dir)) {
      fs.mkdirSync(dir, { recursive: true });
    }

    await sharp(inputBuffer).toFile(outputPath);
    return this.getMetadata(outputPath);
  }

  getCacheKey(filename: string, options: ResizeOptions): string {
    const parts = [filename];
    if (options.width) parts.push(`w${options.width}`);
    if (options.height) parts.push(`h${options.height}`);
    if (options.fit) parts.push(options.fit);
    return parts.join('_');
  }
}

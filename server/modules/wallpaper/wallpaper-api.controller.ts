import { Controller, Get, Res } from '@nestjs/common';
import type { Response } from 'express';
import { WallpaperService } from './wallpaper.service';
import type { ApiRandomResponse } from '@shared/api.interface';

@Controller('api/wallpaper')
export class WallpaperApiController {
  constructor(private readonly wallpaperService: WallpaperService) {}

  /** 旧的 base64 版本，保留给设置页「测试连接」使用 */
  @Get('api-random')
  async getApiRandom(): Promise<ApiRandomResponse> {
    return this.wallpaperService.getApiRandomWallpaper();
  }

  /** 首页壁纸实际使用的接口：直接输出图片二进制 */
  @Get('image')
  async getImage(@Res() res: Response): Promise<void> {
    const image = await this.wallpaperService.getApiRandomImage();
    if (!image) {
      res.status(404).json({ fallback: true });
      return;
    }
    res.setHeader('Content-Type', image.contentType);
    res.setHeader('Cache-Control', 'public, max-age=120');
    res.setHeader('Content-Length', String(image.data.length));
    res.end(image.data);
  }
}

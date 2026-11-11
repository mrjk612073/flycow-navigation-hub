import { Controller, Get } from '@nestjs/common';
import { existsSync, readFileSync } from 'node:fs';
import { join } from 'node:path';

export interface AppInfoResponse {
  /** 应用版本号，来源优先级：环境变量 APP_VERSION > 镜像内 VERSION 文件 > unknown */
  version: string;
  appName: string;
  /** 数据库所在目录，用于界面里说明「数据保存在本机」 */
  dataDir: string;
}

function resolveVersion(): string {
  const fromEnv = (process.env.APP_VERSION ?? '').trim();
  if (fromEnv) return fromEnv;

  const candidates = [
    join(process.cwd(), 'VERSION'),
    join(process.cwd(), '..', 'VERSION'),
  ];
  for (const file of candidates) {
    try {
      if (existsSync(file)) {
        const value = readFileSync(file, 'utf8').trim();
        if (value) return value;
      }
    } catch {
      // 读不到就继续尝试下一个来源
    }
  }
  return 'unknown';
}

@Controller('api/meta')
export class MetaController {
  @Get('info')
  getInfo(): AppInfoResponse {
    return {
      version: resolveVersion(),
      appName: 'compass-nav',
      dataDir: process.env.DATA_DIR || '/app/data',
    };
  }
}

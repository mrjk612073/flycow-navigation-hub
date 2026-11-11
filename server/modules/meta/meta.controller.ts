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

export interface UpdateCheckResponse {
  /** 当前运行的版本 */
  current: string;
  /** 上游仓库 VERSION 文件里的版本（取不到时为 null） */
  latest: string | null;
  /** 是否有新版本 */
  hasUpdate: boolean;
  /** 版本信息来自哪里 */
  source: string;
  /** 检查失败原因，成功时为空 */
  error?: string;
}

const VERSION_URL =
  process.env.UPDATE_CHECK_URL ||
  'https://gitee.com/murong-junkun/flycow-navigation-hub/raw/master/VERSION';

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

  /**
   * 检查更新：拉取上游仓库里的 VERSION 文件与当前版本比较。
   * 只做「有没有新版本」的判断，不做自动下载/升级，升级仍走飞牛应用中心安装 fpk。
   */
  @Get('update')
  async checkUpdate(): Promise<UpdateCheckResponse> {
    const current = resolveVersion();
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), 8000);
    try {
      const res = await fetch(VERSION_URL, {
        signal: controller.signal,
        headers: { 'Cache-Control': 'no-cache' },
      });
      if (!res.ok) {
        return {
          current,
          latest: null,
          hasUpdate: false,
          source: VERSION_URL,
          error: `拉取版本文件失败（HTTP ${res.status}）`,
        };
      }
      const latest = (await res.text()).trim().split(/\r?\n/)[0].trim();
      return {
        current,
        latest: latest || null,
        hasUpdate: !!latest && compareVersion(latest, current) > 0,
        source: VERSION_URL,
      };
    } catch (err) {
      return {
        current,
        latest: null,
        hasUpdate: false,
        source: VERSION_URL,
        error: err instanceof Error ? err.message : '检查更新失败',
      };
    } finally {
      clearTimeout(timer);
    }
  }
}

/** 简单的点分版本比较，latest > current 时返回正数 */
function compareVersion(a: string, b: string): number {
  const pa = a.split('.');
  const pb = b.split('.');
  const len = Math.max(pa.length, pb.length);
  for (let i = 0; i < len; i += 1) {
    const na = Number.parseInt(pa[i] ?? '0', 10);
    const nb = Number.parseInt(pb[i] ?? '0', 10);
    if (Number.isNaN(na) || Number.isNaN(nb)) {
      return a.localeCompare(b);
    }
    if (na !== nb) return na - nb;
  }
  return 0;
}

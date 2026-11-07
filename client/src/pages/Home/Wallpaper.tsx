import { useEffect, useState, useCallback, useRef } from 'react';
import { useQuery } from '@tanstack/react-query';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { getPublicSettings } from '@client/src/api/settings';
import type { Wallpaper as WallpaperType } from '@shared/api.interface';

/**
 * 壁纸层
 *
 * 在线（API）模式不再走「后端 base64 → data URL」，
 * 因为几百 KB 以上的图片编码成 data URL 后浏览器侧解码会失败（naturalWidth=0），
 * 表现为壁纸层 opacity 一直为 0、页面只剩纯色底。
 * 现在改为后端直接以图片二进制响应，前端用 URL 交给浏览器自己下载与解码，
 * 并且先用 Image 预加载，加载成功才切换，避免换图瞬间黑屏。
 */
const WallpaperComponent = () => {
  const { data, isLoading, error } = useQuery({
    queryKey: ['publicSettings'],
    queryFn: getPublicSettings,
    staleTime: 60_000,
  });

  const [currentIndex, setCurrentIndex] = useState(0);
  const [apiImageUrl, setApiImageUrl] = useState<string | null>(null);
  const [localLoaded, setLocalLoaded] = useState(false);
  const reqSeq = useRef(0);

  const wallpapers: WallpaperType[] = data?.wallpapers ?? [];
  const interval = data?.settings?.wallpaperInterval ?? 30;
  const enabled = data?.settings?.wallpaperEnabled ?? true;
  const apiEnabled = data?.settings?.wallpaperApiEnabled ?? false;
  const apiRefreshOnLoad = data?.settings?.wallpaperApiRefreshOnLoad ?? true;

  const currentWallpaper = wallpapers[currentIndex];
  const bgUrl = currentWallpaper?.downloadUrl ?? null;

  const fetchApiWallpaper = useCallback(() => {
    const seq = ++reqSeq.current;
    const url = `/api/wallpaper/image?t=${Date.now()}`;
    const probe = new Image();
    probe.onload = () => {
      if (seq === reqSeq.current) {
        setApiImageUrl(url);
      }
    };
    probe.onerror = () => {
      logger.warn('在线壁纸获取失败，保留当前壁纸');
    };
    probe.src = url;
  }, []);

  const handleRefresh = useCallback(() => {
    if (apiEnabled) {
      fetchApiWallpaper();
    } else {
      setCurrentIndex((prev) => (prev + 1) % Math.max(wallpapers.length, 1));
    }
  }, [apiEnabled, fetchApiWallpaper, wallpapers.length]);

  // 暴露刷新方法到 window 供首页按钮调用
  useEffect(() => {
    const w = window as unknown as { __refreshWallpaper?: () => void };
    w.__refreshWallpaper = handleRefresh;
    return () => {
      if (w.__refreshWallpaper === handleRefresh) {
        delete w.__refreshWallpaper;
      }
    };
  }, [handleRefresh]);

  // 在线模式：挂载时拉一张
  useEffect(() => {
    if (!apiEnabled) {
      setApiImageUrl(null);
      return;
    }
    if (apiRefreshOnLoad) {
      fetchApiWallpaper();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [apiEnabled, apiRefreshOnLoad]);

  // 在线模式：按「自动刷新间隔」定时换图
  useEffect(() => {
    if (!enabled || !apiEnabled || interval <= 0) return;
    const timer = setInterval(fetchApiWallpaper, Math.max(interval, 1) * 1000);
    return () => clearInterval(timer);
  }, [enabled, apiEnabled, interval, fetchApiWallpaper]);

  // 本地壁纸轮播
  useEffect(() => {
    if (!enabled || apiEnabled || wallpapers.length <= 1 || interval <= 0) return;

    const timer = setInterval(() => {
      setCurrentIndex((prev) => (prev + 1) % wallpapers.length);
    }, interval * 1000);

    return () => clearInterval(timer);
  }, [enabled, apiEnabled, wallpapers.length, interval]);

  // 切换时重置本地加载态
  useEffect(() => {
    setLocalLoaded(false);
  }, [currentIndex]);

  if (error) {
    logger.error('壁纸加载失败', error);
  }

  const displayImage = apiEnabled ? apiImageUrl : bgUrl;
  const visible = apiEnabled ? Boolean(apiImageUrl) : localLoaded;

  if (isLoading || !enabled || (!apiEnabled && wallpapers.length === 0)) {
    return (
      <div
        className="wallpaper-bg"
        style={{ backgroundColor: 'hsl(220 30% 8%)' }}
      />
    );
  }

  return (
    <>
      <div
        className="wallpaper-bg"
        style={{
          backgroundImage: visible && displayImage ? `url(${displayImage})` : 'none',
          backgroundColor: 'hsl(220 30% 8%)',
          opacity: visible && displayImage ? 1 : 0,
          transition: 'opacity 1s ease-in-out',
        }}
      />
      {/* 本地壁纸模式：预加载以拿到加载完成信号 */}
      {!apiEnabled && displayImage ? (
        <img
          src={displayImage}
          alt=""
          onLoad={() => setLocalLoaded(true)}
          onError={() => setLocalLoaded(false)}
          className="hidden"
        />
      ) : null}
    </>
  );
};

export default WallpaperComponent;

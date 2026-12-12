import { axiosForBackend } from '@lark-apaas/client-toolkit/utils/getAxiosForBackend';
import type { NavUser, AuthResponse } from '@shared/api.interface';

const AUTH_TOKEN_KEY = 'compass_auth_token';
const AUTH_USER_KEY = 'compass_auth_user';

// 用户管理用的扩展类型（含 isActive，共享类型里可能还没加）
export interface NavUserExt extends NavUser {
  isActive?: boolean;
}

export function getAuthToken(): string | null {
  try {
    return localStorage.getItem(AUTH_TOKEN_KEY);
  } catch {
    return null;
  }
}

export function setAuthToken(token: string): void {
  localStorage.setItem(AUTH_TOKEN_KEY, token);
}

export function clearAuthToken(): void {
  localStorage.removeItem(AUTH_TOKEN_KEY);
  localStorage.removeItem(AUTH_USER_KEY);
}

export function getCachedUser(): NavUserExt | null {
  try {
    const raw = localStorage.getItem(AUTH_USER_KEY);
    return raw ? (JSON.parse(raw) as NavUserExt) : null;
  } catch {
    return null;
  }
}

export function setCachedUser(user: NavUserExt): void {
  localStorage.setItem(AUTH_USER_KEY, JSON.stringify(user));
}

export async function login(
  username: string,
  password: string,
): Promise<AuthResponse> {
  const res = await axiosForBackend.post('/api/auth/login', {
    username,
    password,
  });
  if (res.data.token) {
    setAuthToken(res.data.token);
    if (res.data.user) setCachedUser(res.data.user);
  }
  return res.data;
}

export async function register(
  username: string,
  password: string,
  displayName: string,
): Promise<AuthResponse> {
  const res = await axiosForBackend.post('/api/auth/register', {
    username,
    password,
    displayName,
  });
  if (res.data.token) {
    setAuthToken(res.data.token);
    if (res.data.user) setCachedUser(res.data.user);
  }
  return res.data;
}

export async function getMe(): Promise<{ user: NavUserExt | null }> {
  const token = getAuthToken();
  if (!token) {
    return { user: null };
  }
  try {
    const parts = token.split('.');
    if (parts.length !== 3) {
      clearAuthToken();
      return { user: null };
    }
    const payloadB64 = parts[1];
    const payload = JSON.parse(atob(payloadB64.replace(/-/g, '+').replace(/_/g, '/'))) as { exp?: number };
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      clearAuthToken();
      return { user: null };
    }
  } catch {
    clearAuthToken();
    return { user: null };
  }
  try {
    const res = await axiosForBackend.get('/api/auth/me', {
      headers: { 'x-app-auth': `Bearer ${token}` },
    });
    return res.data;
  } catch {
    return { user: null };
  }
}

const TOKEN_REFRESH_STAMP_KEY = 'compass_auth_refresh_at';
const TOKEN_REFRESH_INTERVAL_MS = 24 * 60 * 60 * 1000; // 一天最多续一次

/** 用当前登录态换一张新令牌（滑动续期） */
export async function refreshAuthToken(): Promise<boolean> {
  const token = getAuthToken();
  if (!token) return false;
  try {
    const res = await axiosForBackend.post(
      '/api/auth/refresh',
      {},
      { headers: { 'x-app-auth': `Bearer ${token}` } },
    );
    const next = res.data?.token;
    if (typeof next === 'string' && next.length > 0) {
      setAuthToken(next);
      localStorage.setItem(TOKEN_REFRESH_STAMP_KEY, String(Date.now()));
      return true;
    }
  } catch {
    // 网络异常或旧版服务端没有该接口：保留原令牌，不打扰用户
  }
  return false;
}

/**
 * 打开页面时调用：只要还带着有效登录态，就静默把有效期往后推，
 * 做到「一直不用重新登录」。一天最多续一次，失败不影响使用。
 */
export async function ensureFreshAuthToken(): Promise<boolean> {
  const token = getAuthToken();
  if (!token) return false;

  let exp = 0;
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return false;
    const payload = JSON.parse(
      atob(parts[1].replace(/-/g, '+').replace(/_/g, '/')),
    ) as { exp?: number };
    exp = payload.exp ?? 0;
  } catch {
    return false;
  }
  if (!exp || exp < Math.floor(Date.now() / 1000)) return false;

  const last = Number(localStorage.getItem(TOKEN_REFRESH_STAMP_KEY) || 0);
  if (Date.now() - last < TOKEN_REFRESH_INTERVAL_MS) return false;

  return refreshAuthToken();
}

export async function getUsers(): Promise<{ users: NavUserExt[] }> {
  const res = await axiosForBackend.get('/api/auth/users', {
    headers: { 'x-app-auth': `Bearer ${getAuthToken()}` },
  });
  return res.data;
}

export async function updateUser(
  id: string,
  data: {
    displayName?: string;
    role?: string;
    isActive?: boolean;
    password?: string;
  },
): Promise<{ user: NavUserExt }> {
  const res = await axiosForBackend.patch(`/api/auth/users/${id}`, data, {
    headers: { 'x-app-auth': `Bearer ${getAuthToken()}` },
  });
  return res.data;
}

export async function deleteUser(id: string): Promise<{ success: true }> {
  const res = await axiosForBackend.delete(`/api/auth/users/${id}`, {
    headers: { 'x-app-auth': `Bearer ${getAuthToken()}` },
  });
  return res.data;
}

export async function createUser(data: {
  username: string;
  password: string;
  displayName: string;
  role?: string;
}): Promise<{ user: NavUserExt }> {
  const res = await axiosForBackend.post('/api/auth/users', data, {
    headers: { 'x-app-auth': `Bearer ${getAuthToken()}` },
  });
  return res.data;
}

export function logout(): void {
  clearAuthToken();
}

/** 普通用户自助修改自己的密码（需登录，服务端会校验当前密码） */
export async function changeOwnPassword(
  currentPassword: string,
  newPassword: string,
): Promise<{ success: true }> {
  const res = await axiosForBackend.patch(
    '/api/auth/password',
    { currentPassword, newPassword },
    { headers: { 'x-app-auth': `Bearer ${getAuthToken()}` } },
  );
  return res.data;
}

export interface AppInfo {
  version: string;
  appName: string;
  dataDir: string;
}

/** 应用信息（版本号、数据目录） */
export async function getAppInfo(): Promise<AppInfo> {
  const res = await axiosForBackend.get('/api/meta/info');
  return res.data;
}

export interface UpdateCheck {
  current: string;
  latest: string | null;
  hasUpdate: boolean;
  source: string;
  error?: string;
}

/** 检查更新：对比上游仓库 VERSION 与当前版本（只提示，不自动升级） */
export async function checkUpdate(): Promise<UpdateCheck> {
  const res = await axiosForBackend.get('/api/meta/update');
  return res.data;
}

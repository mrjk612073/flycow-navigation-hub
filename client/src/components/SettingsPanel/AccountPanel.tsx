import { useState, type FormEvent } from 'react';
import { useMutation, useQueryClient } from '@tanstack/react-query';
import { logger } from '@lark-apaas/client-toolkit/logger';
import { User, UserCog, LogOut, KeyRound, HardDrive } from 'lucide-react';
import { toast } from 'sonner';
import { Button } from '@client/src/components/ui/button';
import { Input } from '@client/src/components/ui/input';
import {
  changeOwnPassword,
  logout as authLogout,
  type NavUserExt,
} from '@client/src/api/auth';
import { showConfirm } from '@lark-apaas/client-toolkit';

interface AccountPanelProps {
  currentUser: NavUserExt | null;
  /** 应用数据目录，用于说明账号密码保存在本机 */
  dataDir?: string;
  onLoggedOut: () => void;
}

interface PasswordForm {
  currentPassword: string;
  newPassword: string;
  confirmPassword: string;
}

const EMPTY_FORM: PasswordForm = {
  currentPassword: '',
  newPassword: '',
  confirmPassword: '',
};

export default function AccountPanel({
  currentUser,
  dataDir,
  onLoggedOut,
}: AccountPanelProps) {
  const queryClient = useQueryClient();
  const [showPasswordForm, setShowPasswordForm] = useState(false);
  const [form, setForm] = useState<PasswordForm>(EMPTY_FORM);
  const [error, setError] = useState('');

  const isAdmin = currentUser?.role === 'admin';

  const passwordMutation = useMutation({
    mutationFn: (values: PasswordForm) =>
      changeOwnPassword(values.currentPassword, values.newPassword),
    retry: false,
    onSuccess: () => {
      toast.success('密码已修改，下次登录请使用新密码');
      setForm(EMPTY_FORM);
      setShowPasswordForm(false);
      setError('');
    },
    onError: (err) => {
      logger.error('修改密码失败', err);
      const msg =
        (err as { response?: { data?: { error?: { message?: string } } } })
          .response?.data?.error?.message ?? '修改失败，请检查当前密码是否正确';
      setError(msg);
      toast.error(msg);
    },
  });

  const handleSubmit = (e: FormEvent<HTMLFormElement>) => {
    e.preventDefault();
    setError('');

    if (!form.currentPassword) {
      setError('请输入当前密码');
      return;
    }
    if (form.newPassword.length < 6) {
      setError('新密码至少 6 位');
      return;
    }
    if (form.newPassword !== form.confirmPassword) {
      setError('两次输入的新密码不一致');
      return;
    }
    if (form.newPassword === form.currentPassword) {
      setError('新密码不能与当前密码相同');
      return;
    }
    passwordMutation.mutate(form);
  };

  const handleLogout = async () => {
    const confirmed = await showConfirm('确定要退出登录吗？');
    if (!confirmed) return;
    authLogout();
    queryClient.removeQueries({ queryKey: ['authMe'] });
    queryClient.removeQueries({ queryKey: ['authUsers'] });
    logger.info('用户已退出登录');
    onLoggedOut();
  };

  return (
    <div className="space-y-4">
      <div className="glass-card rounded-lg p-4 space-y-3">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-full bg-primary/20 flex items-center justify-center">
            <User className="w-6 h-6 text-primary" />
          </div>
          <div>
            <div className="text-foreground font-medium">
              {currentUser?.displayName || currentUser?.username}
            </div>
            <div className="text-xs text-muted-foreground">
              @{currentUser?.username}
            </div>
          </div>
        </div>
        <div className="flex items-center gap-2 text-xs text-muted-foreground">
          <UserCog className="w-3.5 h-3.5" />
          <span>角色：{isAdmin ? '管理员' : '普通用户'}</span>
        </div>
        <div className="flex items-start gap-2 text-xs text-muted-foreground pt-2 border-t border-white/10">
          <HardDrive className="w-3.5 h-3.5 mt-0.5 shrink-0" />
          <span>
            账号与密码只保存在本机数据库
            {dataDir ? `（${dataDir}）` : ''}
            ，不经过任何云端服务；卸载应用时可在卸载向导中选择是否删除数据。
          </span>
        </div>
      </div>

      {!showPasswordForm ? (
        <Button
          variant="outline"
          size="sm"
          className="w-full"
          onClick={() => {
            setShowPasswordForm(true);
            setError('');
          }}
        >
          <KeyRound className="w-4 h-4" />
          修改我的密码
        </Button>
      ) : (
        <form
          onSubmit={handleSubmit}
          className="glass-card rounded-lg p-4 space-y-3"
        >
          <h4 className="text-sm font-medium text-foreground flex items-center gap-2">
            <KeyRound className="w-4 h-4" />
            修改我的密码
          </h4>
          <Input
            type="password"
            placeholder="当前密码"
            value={form.currentPassword}
            onChange={(e) =>
              setForm({ ...form, currentPassword: e.target.value })
            }
            className="bg-input/50 border-border text-sm"
            autoFocus
          />
          <Input
            type="password"
            placeholder="新密码（至少 6 位）"
            value={form.newPassword}
            onChange={(e) => setForm({ ...form, newPassword: e.target.value })}
            className="bg-input/50 border-border text-sm"
          />
          <Input
            type="password"
            placeholder="再次输入新密码"
            value={form.confirmPassword}
            onChange={(e) =>
              setForm({ ...form, confirmPassword: e.target.value })
            }
            className="bg-input/50 border-border text-sm"
          />
          {error && <p className="text-destructive text-xs">{error}</p>}
          <div className="flex gap-2">
            <Button
              type="submit"
              size="sm"
              className="flex-1"
              disabled={passwordMutation.isPending}
            >
              {passwordMutation.isPending ? '保存中...' : '保存'}
            </Button>
            <Button
              type="button"
              variant="outline"
              size="sm"
              onClick={() => {
                setShowPasswordForm(false);
                setForm(EMPTY_FORM);
                setError('');
              }}
              disabled={passwordMutation.isPending}
            >
              取消
            </Button>
          </div>
          {!isAdmin && (
            <p className="text-[11px] text-muted-foreground">
              普通用户只能修改自己的密码；其他账号的密码由管理员在「用户管理」中重置。
            </p>
          )}
        </form>
      )}

      <Button
        variant="destructive"
        size="sm"
        className="w-full"
        onClick={handleLogout}
      >
        <LogOut className="w-4 h-4" />
        退出登录
      </Button>
    </div>
  );
}

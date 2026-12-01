import React, { useEffect, useState } from 'react';
import { ArrowLeft, Eye, EyeOff, Lock, LogIn } from 'lucide-react';
import { getLockoutRemainingSeconds, verifyAdminLogin } from '../utils/adminAuth';

interface AdminLoginScreenProps {
  onSuccess: () => void;
  onBackHome: () => void;
}

export const AdminLoginScreen: React.FC<AdminLoginScreenProps> = ({
  onSuccess,
  onBackHome,
}) => {
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPassword, setShowPassword] = useState(false);
  const [remember, setRemember] = useState(true);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');
  const [lockSeconds, setLockSeconds] = useState(() => getLockoutRemainingSeconds());

  useEffect(() => {
    if (lockSeconds <= 0) return;
    const timer = window.setInterval(() => {
      const rem = getLockoutRemainingSeconds();
      setLockSeconds(rem);
      if (rem <= 0) {
        setError('');
      }
    }, 1000);
    return () => window.clearInterval(timer);
  }, [lockSeconds]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (loading || lockSeconds > 0) return;

    setLoading(true);
    setError('');
    try {
      const res = await verifyAdminLogin(username, password, remember);
      if (res.ok) {
        onSuccess();
      } else {
        setError(res.error || 'Đăng nhập không thành công.');
        if (res.lockedSeconds) {
          setLockSeconds(res.lockedSeconds);
        }
      }
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#f6f5f2] text-[#141518] flex flex-col justify-center items-center px-4 py-12">
      <div className="w-full max-w-[420px] space-y-6">
        <button
          type="button"
          onClick={onBackHome}
          className="inline-flex items-center gap-2 text-[13px] font-medium text-[#5e6066] hover:text-[#141518] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" /> Quay về trang chủ
        </button>

        <div className="bg-[#eceae6] border border-[#141518]/14 rounded-[4px] p-6 sm:p-8 shadow-sm space-y-6">
          <div className="space-y-2 border-b border-[#141518]/12 pb-5">
            <div className="inline-flex items-center gap-2 text-[11px] uppercase tracking-[0.08em] text-[#6b2230] font-semibold">
              <Lock className="w-3.5 h-3.5" /> Khu vực quản trị
            </div>
            <h1 className="halcy-heading text-[26px] sm:text-[30px] text-[#141518]">
              Đăng nhập The Mantis
            </h1>
            <p className="text-[13px] text-[#5e6066]">
              Vui lòng xác thực tài khoản quản trị để chỉnh sửa sản phẩm, danh mục và nội dung cửa hàng.
            </p>
          </div>

          <form onSubmit={handleSubmit} className="space-y-4">
            <div>
              <label
                htmlFor="admin-username"
                className="block text-[12px] font-medium text-[#141518] mb-1.5"
              >
                Tên đăng nhập
              </label>
              <input
                id="admin-username"
                type="text"
                autoComplete="username"
                autoFocus
                value={username}
                onChange={(e) => setUsername(e.target.value)}
                placeholder="Nhập tên đăng nhập"
                disabled={loading || lockSeconds > 0}
                className="w-full bg-[#f6f5f2] border border-[#141518]/18 rounded-[3px] px-3.5 py-2.5 text-[14px] text-[#141518] placeholder:text-[#5e6066]/70 focus:outline-none focus:border-[#6b2230] disabled:opacity-60"
              />
            </div>

            <div>
              <label
                htmlFor="admin-password"
                className="block text-[12px] font-medium text-[#141518] mb-1.5"
              >
                Mật khẩu
              </label>
              <div className="relative">
                <input
                  id="admin-password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  value={password}
                  onChange={(e) => setPassword(e.target.value)}
                  placeholder="Nhập mật khẩu"
                  disabled={loading || lockSeconds > 0}
                  className="w-full bg-[#f6f5f2] border border-[#141518]/18 rounded-[3px] pl-3.5 pr-10 py-2.5 text-[14px] text-[#141518] placeholder:text-[#5e6066]/70 focus:outline-none focus:border-[#6b2230] disabled:opacity-60"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  aria-label={showPassword ? 'Ẩn mật khẩu' : 'Hiện mật khẩu'}
                  className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#5e6066] hover:text-[#141518]"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <label className="flex items-center gap-2 text-[13px] text-[#5e6066] cursor-pointer select-none">
              <input
                type="checkbox"
                checked={remember}
                onChange={(e) => setRemember(e.target.checked)}
                className="rounded border-[#141518]/30 accent-[#6b2230]"
              />
              <span>Ghi nhớ đăng nhập trong 24 giờ</span>
            </label>

            {error && (
              <div
                role="alert"
                className="px-3.5 py-2.5 bg-[#6b2230]/10 border border-[#6b2230]/30 rounded-[3px] text-[13px] text-[#6b2230] font-medium"
              >
                {lockSeconds > 0
                  ? `Tài khoản tạm khoá do nhập sai nhiều lần. Vui lòng thử lại sau ${lockSeconds} giây.`
                  : error}
              </div>
            )}

            <button
              type="submit"
              disabled={loading || lockSeconds > 0}
              className="w-full py-3 bg-[#141518] hover:bg-[#6b2230] text-[#f6f5f2] text-[14px] font-semibold rounded-[4px] transition-colors inline-flex items-center justify-center gap-2 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <LogIn className="w-4 h-4" />
              {loading
                ? 'Đang kiểm tra...'
                : lockSeconds > 0
                  ? `Vui lòng đợi (${lockSeconds}s)`
                  : 'Đăng nhập'}
            </button>
          </form>
        </div>
      </div>
    </div>
  );
};

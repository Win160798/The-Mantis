const AUTH_CONFIG_KEY = 'halcy_admin_auth_v1';
const AUTH_SESSION_KEY = 'halcy_admin_session_v1';
const AUTH_ATTEMPTS_KEY = 'halcy_admin_attempts_v1';

const PASSWORD_SALT = 'themantis-salt-v1:';
const DEFAULT_USERNAME = 'admin';
// SHA-256 of `${PASSWORD_SALT}mantis2026`
const DEFAULT_PASSWORD_HASH = 'cc94f0d71afc256d29fdc43dd5d0baaff1d349aa52ba8ae72c9057012c22a666';

const MAX_FAILED_ATTEMPTS = 5;
const LOCKOUT_MS = 30 * 1000;
const REMEMBER_DURATION_MS = 24 * 60 * 60 * 1000;

interface StoredAuthConfig {
  username: string;
  passwordHash: string;
  updatedAt: string;
}

interface StoredSession {
  username: string;
  expiresAt: number;
}

interface FailedAttempts {
  count: number;
  lockedUntil: number;
}

// Pure-JS SHA-256 fallback for environments where crypto.subtle is unavailable
function pureSha256Hex(ascii: string): string {
  const utf8 = unescape(encodeURIComponent(ascii));
  const rightRotate = (value: number, amount: number) =>
    (value >>> amount) | (value << (32 - amount));

  const mathPow = Math.pow;
  const maxWord = mathPow(2, 32);
  let result = '';
  const words: number[] = [];
  const asciiBitLength = utf8.length * 8;

  const hash: number[] = [];
  const k: number[] = [];
  let primeCounter = 0;

  const isComposite: Record<number, boolean> = {};
  for (let candidate = 2; primeCounter < 64; candidate++) {
    if (!isComposite[candidate]) {
      for (let i = 0; i < 313; i += candidate) {
        isComposite[i] = true;
      }
      hash[primeCounter] = (mathPow(candidate, 0.5) * maxWord) | 0;
      k[primeCounter++] = (mathPow(candidate, 1 / 3) * maxWord) | 0;
    }
  }

  const padded = utf8 + '\x80';
  let paddedStr = padded;
  while ((paddedStr.length % 64) - 56) paddedStr += '\x00';

  for (let i = 0; i < paddedStr.length; i++) {
    const j = paddedStr.charCodeAt(i);
    if (j >> 8) return '';
    words[i >> 2] |= j << (((3 - i) % 4) * 8);
  }
  words[words.length] = (asciiBitLength / maxWord) | 0;
  words[words.length] = asciiBitLength;

  for (let j = 0; j < words.length; ) {
    const w = words.slice(j, (j += 16));
    const oldHash = hash.slice(0);

    for (let i = 0; i < 64; i++) {
      const w15 = w[i - 15];
      const w2 = w[i - 2];

      const a = hash[0];
      const e = hash[4];
      const temp1 =
        hash[7] +
        (rightRotate(e, 6) ^ rightRotate(e, 11) ^ rightRotate(e, 25)) +
        ((e & hash[5]) ^ (~e & hash[6])) +
        k[i] +
        (w[i] =
          i < 16
            ? w[i]
            : (w[i - 16] +
                (rightRotate(w15, 7) ^ rightRotate(w15, 18) ^ (w15 >>> 3)) +
                w[i - 7] +
                (rightRotate(w2, 17) ^ rightRotate(w2, 19) ^ (w2 >>> 10))) |
              0);

      const temp2 =
        (rightRotate(a, 2) ^ rightRotate(a, 13) ^ rightRotate(a, 22)) +
        ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));

      hash.unshift((temp1 + temp2) | 0);
      hash[4] = (hash[4] + temp1) | 0;
      hash.pop();
    }

    for (let i = 0; i < 8; i++) {
      hash[i] = (hash[i] + oldHash[i]) | 0;
    }
  }

  for (let i = 0; i < 8; i++) {
    for (let j = 3; j + 1; j--) {
      const b = (hash[i] >> (j * 8)) & 255;
      result += (b < 16 ? '0' : '') + b.toString(16);
    }
  }
  return result;
}

export async function hashPassword(password: string): Promise<string> {
  const input = `${PASSWORD_SALT}${password}`;
  if (typeof window !== 'undefined' && window.crypto?.subtle) {
    try {
      const buf = new TextEncoder().encode(input);
      const digest = await window.crypto.subtle.digest('SHA-256', buf);
      return Array.from(new Uint8Array(digest))
        .map((b) => b.toString(16).padStart(2, '0'))
        .join('');
    } catch {
      // fall through
    }
  }
  return pureSha256Hex(input);
}

function getStoredConfig(): StoredAuthConfig {
  try {
    const raw = localStorage.getItem(AUTH_CONFIG_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as Partial<StoredAuthConfig>;
      if (parsed.username && parsed.passwordHash) {
        return {
          username: parsed.username,
          passwordHash: parsed.passwordHash,
          updatedAt: parsed.updatedAt || '',
        };
      }
    }
  } catch {
    // ignore
  }
  return {
    username: DEFAULT_USERNAME,
    passwordHash: DEFAULT_PASSWORD_HASH,
    updatedAt: '',
  };
}

export function getAdminUsername(): string {
  return getStoredConfig().username;
}

export function getAdminAuthHeaders(): Record<string, string> {
  const cfg = getStoredConfig();
  return {
    'X-Admin-User': cfg.username,
    'X-Admin-Hash': cfg.passwordHash,
  };
}

export function isUsingDefaultCredentials(): boolean {
  const cfg = getStoredConfig();
  return cfg.username === DEFAULT_USERNAME && cfg.passwordHash === DEFAULT_PASSWORD_HASH;
}

function getAttempts(): FailedAttempts {
  try {
    const raw = localStorage.getItem(AUTH_ATTEMPTS_KEY);
    if (raw) return JSON.parse(raw) as FailedAttempts;
  } catch {
    // ignore
  }
  return { count: 0, lockedUntil: 0 };
}

function saveAttempts(attempts: FailedAttempts): void {
  try {
    localStorage.setItem(AUTH_ATTEMPTS_KEY, JSON.stringify(attempts));
  } catch {
    // ignore
  }
}

export function getLockoutRemainingSeconds(): number {
  const attempts = getAttempts();
  const diff = attempts.lockedUntil - Date.now();
  return diff > 0 ? Math.ceil(diff / 1000) : 0;
}

export function isAdminAuthenticated(): boolean {
  try {
    const sessRaw = sessionStorage.getItem(AUTH_SESSION_KEY);
    if (sessRaw) {
      const sess = JSON.parse(sessRaw) as StoredSession;
      if (sess.expiresAt > Date.now()) return true;
      sessionStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch {
    // ignore
  }

  try {
    const localRaw = localStorage.getItem(AUTH_SESSION_KEY);
    if (localRaw) {
      const sess = JSON.parse(localRaw) as StoredSession;
      if (sess.expiresAt > Date.now()) return true;
      localStorage.removeItem(AUTH_SESSION_KEY);
    }
  } catch {
    // ignore
  }

  return false;
}

export async function verifyAdminLogin(
  usernameInput: string,
  passwordInput: string,
  remember: boolean
): Promise<{ ok: boolean; error?: string; lockedSeconds?: number }> {
  const locked = getLockoutRemainingSeconds();
  if (locked > 0) {
    return {
      ok: false,
      lockedSeconds: locked,
      error: `Bạn đã nhập sai quá nhiều lần. Vui lòng thử lại sau ${locked} giây.`,
    };
  }

  const trimmedUser = usernameInput.trim();
  if (!trimmedUser || !passwordInput) {
    return { ok: false, error: 'Vui lòng nhập đầy đủ tên đăng nhập và mật khẩu.' };
  }

  const config = getStoredConfig();
  const inputHash = await hashPassword(passwordInput);

  if (trimmedUser === config.username && inputHash === config.passwordHash) {
    saveAttempts({ count: 0, lockedUntil: 0 });
    const session: StoredSession = {
      username: config.username,
      expiresAt: Date.now() + (remember ? REMEMBER_DURATION_MS : 8 * 60 * 60 * 1000),
    };
    try {
      sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      if (remember) {
        localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(session));
      } else {
        localStorage.removeItem(AUTH_SESSION_KEY);
      }
    } catch {
      // ignore
    }
    return { ok: true };
  }

  const prev = getAttempts();
  const nextCount = prev.count + 1;
  if (nextCount >= MAX_FAILED_ATTEMPTS) {
    saveAttempts({ count: 0, lockedUntil: Date.now() + LOCKOUT_MS });
    return {
      ok: false,
      lockedSeconds: Math.ceil(LOCKOUT_MS / 1000),
      error: `Sai thông tin quá ${MAX_FAILED_ATTEMPTS} lần. Tài khoản tạm khoá 30 giây.`,
    };
  }

  saveAttempts({ count: nextCount, lockedUntil: 0 });
  return {
    ok: false,
    error: `Tên đăng nhập hoặc mật khẩu chưa chính xác (còn ${MAX_FAILED_ATTEMPTS - nextCount} lần thử).`,
  };
}

export function logoutAdmin(): void {
  try {
    sessionStorage.removeItem(AUTH_SESSION_KEY);
    localStorage.removeItem(AUTH_SESSION_KEY);
  } catch {
    // ignore
  }
}

export async function updateAdminCredentials(
  currentPassword: string,
  newUsername: string,
  newPassword: string
): Promise<{ ok: boolean; error?: string }> {
  const config = getStoredConfig();
  const curHash = await hashPassword(currentPassword);
  if (curHash !== config.passwordHash) {
    return { ok: false, error: 'Mật khẩu hiện tại không đúng.' };
  }

  const cleanUser = newUsername.trim();
  if (cleanUser.length < 3) {
    return { ok: false, error: 'Tên đăng nhập phải có ít nhất 3 ký tự.' };
  }
  if (newPassword && newPassword.length < 6) {
    return { ok: false, error: 'Mật khẩu mới phải có ít nhất 6 ký tự.' };
  }

  const nextHash = newPassword ? await hashPassword(newPassword) : config.passwordHash;
  const nextConfig: StoredAuthConfig = {
    username: cleanUser,
    passwordHash: nextHash,
    updatedAt: new Date().toLocaleString('vi-VN'),
  };

  try {
    localStorage.setItem(AUTH_CONFIG_KEY, JSON.stringify(nextConfig));
    const sess: StoredSession = {
      username: cleanUser,
      expiresAt: Date.now() + REMEMBER_DURATION_MS,
    };
    sessionStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sess));
    if (localStorage.getItem(AUTH_SESSION_KEY)) {
      localStorage.setItem(AUTH_SESSION_KEY, JSON.stringify(sess));
    }
    return { ok: true };
  } catch {
    return { ok: false, error: 'Không thể lưu thông tin đăng nhập mới.' };
  }
}

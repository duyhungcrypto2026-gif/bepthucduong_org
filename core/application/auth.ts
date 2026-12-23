import { RateLimitError, UnauthorizedError, ValidationError } from '../domain/errors';

const MAX_FAILED_ATTEMPTS = 10; // 11th failed attempt returns HTTP 429
const WINDOW_MS = 15 * 60 * 1000;

interface AttemptWindow {
  count: number;
  resetAt: number;
}

/**
 * Constant-time string comparison that works in both Node.js and Cloudflare Workers.
 */
function timingSafeEqualString(a: string, b: string): boolean {
  const enc = new TextEncoder();
  const ab = enc.encode(a);
  const bb = enc.encode(b);
  const maxLen = Math.max(ab.length, bb.length);
  let diff = ab.length ^ bb.length;
  for (let i = 0; i < maxLen; i++) {
    diff |= (ab[i] ?? 0) ^ (bb[i] ?? 0);
  }
  return diff === 0;
}

/**
 * Hash a claimed admin password with PBKDF2-SHA256 using Web Crypto API
 * (works natively in both Node 22 and Cloudflare Workers).
 */
async function hashSecretWithSalt(secret: string, saltHex: string): Promise<string> {
  const enc = new TextEncoder();
  const keyMaterial = await crypto.subtle.importKey('raw', enc.encode(secret), 'PBKDF2', false, ['deriveBits']);
  const derivedBits = await crypto.subtle.deriveBits(
    {
      name: 'PBKDF2',
      salt: enc.encode(saltHex),
      iterations: 120_000,
      hash: 'SHA-256',
    },
    keyMaterial,
    256
  );
  return Array.from(new Uint8Array(derivedBits))
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

function randomHex(byteLength = 24): string {
  const buf = new Uint8Array(byteLength);
  crypto.getRandomValues(buf);
  return Array.from(buf)
    .map((b) => b.toString(16).padStart(2, '0'))
    .join('');
}

export class AdminAuthGuard {
  private readonly failedAttempts = new Map<string, AttemptWindow>();
  private claimedHash: { salt: string; digest: string } | null = null;
  private activeSessions = new Map<string, { createdAt: number }>();

  constructor(private readonly getEnvAdminToken: () => string | undefined) {}

  getAuthStatus(): { mode: 'env_token' | 'claimed' | 'needs_setup' } {
    const envToken = this.getEnvAdminToken()?.trim();
    if (envToken) return { mode: 'env_token' };
    if (this.claimedHash) return { mode: 'claimed' };
    return { mode: 'needs_setup' };
  }

  /**
   * One-time first-run admin setup when ADMIN_TOKEN is not configured yet in preview.
   * Locks automatically once claimed or whenever ADMIN_TOKEN env var is set.
   */
  async claimInitialPassword(password: string): Promise<{ sessionToken: string }> {
    const status = this.getAuthStatus();
    if (status.mode !== 'needs_setup') {
      throw new ValidationError('Quản trị viên đã được thiết lập; không thể khởi tạo lại.');
    }
    const clean = password.trim();
    if (clean.length < 8) {
      throw new ValidationError('Mật khẩu quản trị cần tối thiểu 8 ký tự.');
    }
    const salt = randomHex(16);
    const digest = await hashSecretWithSalt(clean, salt);
    this.claimedHash = { salt, digest };
    const sessionToken = randomHex(32);
    this.activeSessions.set(sessionToken, { createdAt: Date.now() });
    return { sessionToken };
  }

  private checkRateLimit(ip: string): void {
    const now = Date.now();
    const record = this.failedAttempts.get(ip);
    if (record && now > record.resetAt) {
      this.failedAttempts.delete(ip);
      return;
    }
    if (record && record.count >= MAX_FAILED_ATTEMPTS) {
      throw new RateLimitError('Quá số lần xác thực sai cho phép (tối đa 10 lần/15 phút).');
    }
  }

  private recordFailure(ip: string): void {
    const now = Date.now();
    const current = this.failedAttempts.get(ip);
    if (!current || now > current.resetAt) {
      this.failedAttempts.set(ip, { count: 1, resetAt: now + WINDOW_MS });
      return;
    }
    current.count += 1;
    if (current.count > MAX_FAILED_ATTEMPTS) {
      throw new RateLimitError('Quá số lần xác thực sai cho phép (tối đa 10 lần/15 phút).');
    }
  }

  private clearFailures(ip: string): void {
    this.failedAttempts.delete(ip);
  }

  /**
   * Exchange an ADMIN_TOKEN or claimed password for a short-lived in-memory Bearer token.
   */
  async login(credential: string, ip: string): Promise<{ sessionToken: string }> {
    this.checkRateLimit(ip);
    const envToken = this.getEnvAdminToken()?.trim();
    const clean = credential.trim();

    if (envToken) {
      if (!timingSafeEqualString(clean, envToken)) {
        this.recordFailure(ip);
        throw new UnauthorizedError('Mã quản trị không chính xác.');
      }
      this.clearFailures(ip);
      const sessionToken = randomHex(32);
      this.activeSessions.set(sessionToken, { createdAt: Date.now() });
      return { sessionToken };
    }

    if (this.claimedHash) {
      const digest = await hashSecretWithSalt(clean, this.claimedHash.salt);
      if (!timingSafeEqualString(digest, this.claimedHash.digest)) {
        this.recordFailure(ip);
        throw new UnauthorizedError('Mật khẩu quản trị không chính xác.');
      }
      this.clearFailures(ip);
      const sessionToken = randomHex(32);
      this.activeSessions.set(sessionToken, { createdAt: Date.now() });
      return { sessionToken };
    }

    throw new UnauthorizedError('Chưa thiết lập mật khẩu quản trị.');
  }

  /**
   * Verify Authorization: Bearer <token> header for every /api/admin/* write or private read.
   */
  verifyBearer(authHeader: string | undefined, ip: string): void {
    this.checkRateLimit(ip);
    if (!authHeader || !authHeader.startsWith('Bearer ')) {
      this.recordFailure(ip);
      throw new UnauthorizedError('Thiếu header Authorization: Bearer hợp lệ.');
    }
    const token = authHeader.slice('Bearer '.length).trim();
    if (!token) {
      this.recordFailure(ip);
      throw new UnauthorizedError('Token quản trị trống.');
    }

    // Direct match against configured ADMIN_TOKEN (for curl / CI / Worker scripts)
    const envToken = this.getEnvAdminToken()?.trim();
    if (envToken && timingSafeEqualString(token, envToken)) {
      this.clearFailures(ip);
      return;
    }

    // Match against issued server-side session token
    const session = this.activeSessions.get(token);
    if (session && Date.now() - session.createdAt < 12 * 60 * 60 * 1000) {
      this.clearFailures(ip);
      return;
    }

    this.recordFailure(ip);
    throw new UnauthorizedError('Token quản trị không hợp lệ hoặc đã hết hạn.');
  }
}

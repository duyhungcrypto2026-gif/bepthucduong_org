import type { YmylViolation } from './types';

/**
 * Normalize Vietnamese text for deterministic YMYL filtering and accent-insensitive FTS.
 * - Unicode NFC normalization
 * - Collapse whitespace
 * - Compact percentage spacing ("100 %" -> "100%")
 */
export function normalizeTextForYmyl(input: string): string {
  return input
    .normalize('NFC')
    .replace(/\u200B|\u200C|\u200D|\uFEFF/g, '')
    .replace(/\s+%/g, '%')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

/**
 * Fold Vietnamese diacritics into plain ASCII lowercase for accent-insensitive search & checks.
 */
export function toAsciiFold(input: string): string {
  return input
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/đ/g, 'd')
    .replace(/Đ/g, 'D')
    .replace(/\s+/g, ' ')
    .trim()
    .toLowerCase();
}

interface ProhibitedRule {
  label: string;
  pattern: RegExp;
  reason: string;
}

const PROHIBITED_YMYL_RULES: ProhibitedRule[] = [
  {
    label: 'chữa khỏi',
    pattern: /ch[uưũủụứừửữự]a\s+kh[oỏõọóò]i/i,
    reason: 'Không được khẳng định thực phẩm/món ăn có tác dụng "chữa khỏi" bệnh.',
  },
  {
    label: 'trị dứt điểm',
    pattern: /tr[iị]\s+d[uứ]t\s+[dđ]i[eể]m/i,
    reason: 'Không được cam kết "trị dứt điểm" bệnh mạn tính.',
  },
  {
    label: 'thay thế thuốc',
    pattern: /thay\s+(th[eế]\s+)?thu[oố]c/i,
    reason: 'Thức ăn thực dưỡng không thay thế thuốc hay phác đồ y khoa.',
  },
  {
    label: 'ngừng thuốc / bỏ thuốc',
    pattern: /(ng[uừ]ng|b[oỏ]|d[uừ]ng)\s+(u[oố]ng\s+)?thu[oố]c/i,
    reason: 'Nghiêm cấm khuyên người bệnh ngừng hoặc bỏ thuốc điều trị.',
  },
  {
    label: 'ung thư khỏi',
    pattern: /ung\s+th[uư].{0,35}(kh[oỏ]i|ti[eê]u\s+u|bi[eế]n\s+m[aấ]t)/i,
    reason: 'Nghiêm cấm tuyên bố thực dưỡng làm khỏi ung thư hoặc tiêu khối u.',
  },
  {
    label: 'cam kết 100%',
    pattern: /(cam\s+k[eế]t|b[aả]o\s+[dđ][aả]m|ch[aắ]c\s+ch[aắ]n).{0,25}(100%|kh[oỏ]i)/i,
    reason: 'Không được dùng ngôn ngữ cam kết hiệu quả tuyệt đối trong nội dung sức khoẻ.',
  },
  {
    label: 'chữa bách bệnh / thần dược',
    pattern: /(ch[uữ]a\s+b[aá]ch\s+b[eệ]nh|th[aầ]n\s+d[uư][oợ]c\s+ch[uữ]a)/i,
    reason: 'Ngôn ngữ phóng đại không phù hợp tiêu chuẩn biên tập sức khoẻ.',
  },
  {
    label: 'cổ vũ gạo lứt số 7 trị bệnh',
    pattern: /(s[oố]\s*7|ch[iỉ]\s+[aă]n\s+g[aạ]o\s+l[uứ]t).{0,35}(ch[uữ]a|tr[iị]|kh[oỏ]i|ph[aá]c\s+[dđ][oồ])/i,
    reason: 'Không cổ vũ chế độ ăn gạo lứt số 7 cực đoan như phác đồ chữa bệnh.',
  },
];

// Exempt defensive educational disclaimers that explicitly warn AGAINST a banned claim
const NEGATION_CONTEXT =
  /(không\s+thể|không\s+nên|không\s+dùng\s+để|không\s+khuyên|tuyệt\s+đối\s+không|không\s+được|không\s+tự\s+ý|cảnh\s+báo|không\s+thay)/i;

export function checkYmylSafety(fields: Record<string, string | undefined>): {
  passed: boolean;
  violations: YmylViolation[];
} {
  const violations: YmylViolation[] = [];

  for (const [fieldName, rawValue] of Object.entries(fields)) {
    if (!rawValue) continue;
    const normalized = normalizeTextForYmyl(rawValue);

    for (const rule of PROHIBITED_YMYL_RULES) {
      const match = rule.pattern.exec(normalized);
      if (!match) continue;

      const start = Math.max(0, match.index - 32);
      const end = Math.min(normalized.length, match.index + match[0].length + 32);
      const snippet = normalized.slice(start, end);
      const preceding = normalized.slice(Math.max(0, match.index - 28), match.index);

      // Allow explicit safety disclaimers such as "tuyệt đối không tự ý ngừng thuốc"
      if (NEGATION_CONTEXT.test(preceding)) {
        continue;
      }

      violations.push({
        phrase: match[0],
        context: `[${fieldName}] …${snippet}…`,
        reason: rule.reason,
      });
    }
  }

  return {
    passed: violations.length === 0,
    violations,
  };
}

/**
 * Verify binary magic bytes for uploaded image files (PNG, JPEG, WebP, GIF).
 * Prevents MIME spoofing and blocks SVG/HTML/script payloads.
 */
export function verifyImageMagicBytes(bytes: Uint8Array): {
  valid: boolean;
  mimeType?: string;
  extension?: string;
} {
  if (bytes.length < 12) {
    return { valid: false };
  }

  // PNG: 89 50 4E 47 0D 0A 1A 0A
  if (
    bytes[0] === 0x89 &&
    bytes[1] === 0x50 &&
    bytes[2] === 0x4e &&
    bytes[3] === 0x47 &&
    bytes[4] === 0x0d &&
    bytes[5] === 0x0a &&
    bytes[6] === 0x1a &&
    bytes[7] === 0x0a
  ) {
    return { valid: true, mimeType: 'image/png', extension: 'png' };
  }

  // JPEG: FF D8 FF
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return { valid: true, mimeType: 'image/jpeg', extension: 'jpg' };
  }

  // GIF: GIF87a or GIF89a
  if (
    bytes[0] === 0x47 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x38 &&
    (bytes[4] === 0x37 || bytes[4] === 0x39) &&
    bytes[5] === 0x61
  ) {
    return { valid: true, mimeType: 'image/gif', extension: 'gif' };
  }

  // WebP: RIFF....WEBP
  if (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  ) {
    return { valid: true, mimeType: 'image/webp', extension: 'webp' };
  }

  return { valid: false };
}

export function slugifyVietnamese(text: string): string {
  return toAsciiFold(text)
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
}

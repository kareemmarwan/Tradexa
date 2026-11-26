/**
 * Translate common Supabase auth errors into understandable Arabic
 * messages. Falls back to the original message for unknown errors.
 */
const AUTH_ERROR_MAP: Record<string, string> = {
  'invalid login credentials': 'البريد الإلكتروني أو كلمة المرور غير صحيحة',
  'email not confirmed': 'لم يتم توثيق البريد الإلكتروني بعد. تحقق من بريدك.',
  'user not found': 'لا يوجد حساب بهذا البريد الإلكتروني',
  'user already registered': 'هذا البريد مسجل مسبقًا. جرّب تسجيل الدخول.',
  'signups not allowed for this instance': 'التسجيل غير متاح حاليًا',
  'password should be at least 6 characters': 'كلمة المرور 6 أحرف على الأقل',
  'new password should be different from the old password': 'كلمة المرور الجديدة يجب أن تختلف عن القديمة',
  'email rate limit exceeded': 'محاولات كثيرة على هذا البريد. انتظر قليلًا.',
  'otp/expired_token': 'انتهت صلاحية الرابط. اطلب رابطًا جديدًا.',
  'invalid recovery token': 'رابط الاستعادة غير صالح أو منتهي الصلاحية',
  'session expired': 'انتهت الجلسة. سجّل دخولك من جديد.',
  'refresh token not found': 'انتهت الجلسة. سجّل دخولك من جديد.',
};

const PATTERN_MAP: { test: RegExp; message: string }[] = [
  { test: /invalid login credentials/i, message: 'البريد الإلكتروني أو كلمة المرور غير صحيحة' },
  { test: /email.?not.?confirmed/i, message: 'لم يتم توثيق البريد الإلكتروني بعد. تحقق من بريدك.' },
  { test: /user.?already.?registered/i, message: 'هذا البريد مسجل مسبقًا. جرّب تسجيل الدخول.' },
  { test: /rate.?limit/i, message: 'محاولات كثيرة. انتظر قليلًا ثم أعد المحاولة.' },
  { test: /expired/i, message: 'انتهت صلاحية الرابط. اطلب رابطًا جديدًا.' },
  { test: /fake|not.?real/i, message: 'لا يمكن استخدام بريد وهمي في التسجيل' },
];

export function mapAuthError(message: string | undefined | null): string {
  if (!message) return 'حدث خطأ غير متوقع. حاول مجددًا.';
  const exact = AUTH_ERROR_MAP[message.trim()];
  if (exact) return exact;
  for (const { test, message: msg } of PATTERN_MAP) {
    if (test.test(message)) return msg;
  }
  return message;
}

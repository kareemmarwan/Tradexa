import { describe, it, expect } from 'vitest';
import { phoneSchema, createAdminSchemas, createWithdrawalSchema } from '@/lib/validation';

const adminSchemas = createAdminSchemas();

describe('phoneSchema', () => {
  it('accepts valid phone numbers', () => {
    expect(phoneSchema.safeParse('0599123456').success).toBe(true);
    expect(phoneSchema.safeParse('+970599123456').success).toBe(true);
    expect(phoneSchema.safeParse('(059) 912-3456').success).toBe(true);
  });

  it('rejects too short numbers', () => {
    expect(phoneSchema.safeParse('123').success).toBe(false);
  });

  it('rejects empty string', () => {
    expect(phoneSchema.safeParse('').success).toBe(false);
  });
});

describe('planSchema (admin)', () => {
  const validPlan = {
    slug: 'gold-plan',
    nameAr: 'خطة ذهبية',
    nameEn: 'Gold plan',
    minCapital: '10000',
    feeMode: 'performance',
    performanceFeePct: '20',
    reportFrequency: 'monthly',
    featuresAr: ['ميزة'],
    featuresEn: ['feature'],
    isActive: true,
    isFeatured: false,
    sortOrder: '0',
  };

  it('accepts a valid plan', () => {
    const result = adminSchemas.planSchema.safeParse(validPlan);
    expect(result.success).toBe(true);
    if (result.success) {
      expect(result.data.minCapital).toBe(10000);
      expect(result.data.sortOrder).toBe(0);
    }
  });

  it('rejects invalid slug characters', () => {
    const result = adminSchemas.planSchema.safeParse({
      ...validPlan,
      slug: 'Gold Plan!',
    });
    expect(result.success).toBe(false);
  });

  it('rejects empty name', () => {
    const result = adminSchemas.planSchema.safeParse({
      ...validPlan,
      nameAr: '',
    });
    expect(result.success).toBe(false);
  });
});

describe('financialEntrySchema (admin)', () => {
  const deposit = {
    type: 'deposit' as const,
    userId: '550e8400-e29b-41d4-a716-446655440000',
    amount: 1000,
  };

  it('accepts a deposit entry', () => {
    const result = adminSchemas.financialEntrySchema.safeParse(deposit);
    expect(result.success).toBe(true);
  });

  it('accepts a withdrawal linked to a request', () => {
    const result = adminSchemas.financialEntrySchema.safeParse({
      type: 'withdrawal',
      userId: '550e8400-e29b-41d4-a716-446655440000',
      withdrawalRequestId: '550e8400-e29b-41d4-a716-446655440001',
      amount: 500,
    });
    expect(result.success).toBe(true);
  });

  it('rejects non-positive amounts', () => {
    const result = adminSchemas.financialEntrySchema.safeParse({
      ...deposit,
      amount: 0,
    });
    expect(result.success).toBe(false);
  });

  it('rejects unknown entry types', () => {
    const result = adminSchemas.financialEntrySchema.safeParse({
      ...deposit,
      type: 'bonus',
    });
    expect(result.success).toBe(false);
  });
});

describe('createWithdrawalSchema', () => {
  const valid = {
    tradingAccountId: '550e8400-e29b-41d4-a716-446655440000',
    amount: 250.5,
    method: 'bank_transfer',
    destinationDetails: 'PS92XABC1234567890',
  };

  it('accepts a valid withdrawal request', () => {
    const result = createWithdrawalSchema().safeParse(valid);
    expect(result.success).toBe(true);
  });

  it('rejects short destination details', () => {
    const result = createWithdrawalSchema().safeParse({
      ...valid,
      destinationDetails: 'ab',
    });
    expect(result.success).toBe(false);
  });

  it('rejects zero amount', () => {
    const result = createWithdrawalSchema().safeParse({ ...valid, amount: 0 });
    expect(result.success).toBe(false);
  });
});

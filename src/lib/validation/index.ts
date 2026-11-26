import { z } from 'zod';

export const localeSchema = z.enum(['ar', 'en']);

export const phoneSchema = z
  .string()
  .trim()
  .min(6, 'validation.phoneInvalid')
  .max(30, 'validation.phoneInvalid')
  .regex(/^[+\d(][\d\s()-]{5,29}$/, 'validation.phoneInvalid');

export function createAuthSchemas(t: (key: string) => string) {
  const email = z
    .string()
    .trim()
    .min(1, t('validation.emailRequired'))
    .email(t('validation.emailInvalid'));

  const password = z
    .string()
    .min(1, t('validation.passwordRequired'))
    .min(6, t('validation.passwordMin'));

  const loginSchema = z.object({
    email,
    password,
    rememberMe: z.boolean().optional(),
  });

  const registerSchema = z
    .object({
      fullName: z.string().trim().min(2, t('validation.nameRequired')).max(120),
      email,
      password,
      confirmPassword: z.string().min(1, t('validation.passwordRequired')),
      phone: z.union([phoneSchema, z.literal('')]).optional(),
      businessName: z.string().trim().max(120).optional(),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('validation.passwordMatch'),
      path: ['confirmPassword'],
    });

  const forgotPasswordSchema = z.object({ email });

  const resetPasswordSchema = z
    .object({
      password,
      confirmPassword: z.string().min(1, t('validation.passwordRequired')),
    })
    .refine((data) => data.password === data.confirmPassword, {
      message: t('validation.passwordMatch'),
      path: ['confirmPassword'],
    });

  const changePasswordSchema = z.object({
    currentPassword: z.string().min(1, t('validation.currentPasswordRequired')),
    newPassword: password,
  });

  const profileSchema = z.object({
    fullName: z.string().trim().min(2, t('validation.nameRequired')).max(120),
    phone: z.union([phoneSchema, z.literal('')]).optional(),
    businessName: z.string().trim().max(120).optional(),
    preferredLocale: localeSchema,
  });

  return {
    loginSchema,
    registerSchema,
    forgotPasswordSchema,
    resetPasswordSchema,
    changePasswordSchema,
    profileSchema,
  };
}

export type LoginInput = z.infer<ReturnType<typeof createAuthSchemas>['loginSchema']>;
export type RegisterInput = z.infer<ReturnType<typeof createAuthSchemas>['registerSchema']>;
export type ForgotPasswordInput = z.infer<
  ReturnType<typeof createAuthSchemas>['forgotPasswordSchema']
>;
export type ResetPasswordInput = z.infer<
  ReturnType<typeof createAuthSchemas>['resetPasswordSchema']
>;
export type ChangePasswordInput = z.infer<
  ReturnType<typeof createAuthSchemas>['changePasswordSchema']
>;
export type ProfileInput = z.infer<ReturnType<typeof createAuthSchemas>['profileSchema']>;

/* ============================================================
   Trading-platform domain schemas (server-enforced)
   ============================================================ */

const moneySchema = z.coerce
  .number()
  .refine((v) => Number.isFinite(v) && v > 0, 'validation.amountInvalid')
  .refine((v) => Math.round(v * 100) === Math.round(v * 100.0001), 'validation.amountInvalid');

const optionalCapitalSchema = z
  .union([z.coerce.number().min(0).max(100_000_000), z.literal(''), z.null()])
  .optional()
  .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number)));

/** Client: submit a subscription request */
export function createSubscriptionRequestSchema() {
  return z.object({
    planId: z.string().uuid('validation.planRequired'),
    requestedCapital: optionalCapitalSchema,
    brokerName: z.string().trim().max(120).optional(),
    accountPlatform: z.enum(['mt4', 'mt5', 'ctrader', 'other', 'unknown']).default('unknown'),
    contactPhone: z.union([phoneSchema, z.literal('')]).optional(),
    contactWhatsapp: z.union([phoneSchema, z.literal('')]).optional(),
    notes: z.string().trim().max(3000).optional(),
  });
}

export type SubscriptionRequestInput = z.infer<ReturnType<typeof createSubscriptionRequestSchema>>;

/** Client: submit a withdrawal request */
export function createWithdrawalSchema() {
  return z.object({
    tradingAccountId: z.string().uuid('validation.accountRequired'),
    amount: moneySchema,
    method: z.enum(['bank_transfer']).default('bank_transfer'),
    destinationDetails: z
      .string()
      .trim()
      .min(4, 'validation.destinationRequired')
      .max(500, 'validation.destinationRequired'),
    clientNotes: z.string().trim().max(1000).optional(),
  });
}

export type WithdrawalInput = z.infer<ReturnType<typeof createWithdrawalSchema>>;

/** Client: cancel own pending withdrawal (server verifies state) */
export const cancelWithdrawalSchema = z.object({
  id: z.string().uuid(),
});

/** Client: submit a review */
export function createReviewSchema() {
  return z.object({
    subscriptionId: z.string().uuid('validation.accountRequired'),
    rating: z.coerce
      .number()
      .int()
      .min(1, 'validation.ratingRequired')
      .max(5, 'validation.ratingRequired'),
    comment: z
      .string()
      .trim()
      .min(5, 'validation.commentRequired')
      .max(1000, 'validation.commentRequired'),
  });
}

export type ReviewInput = z.infer<ReturnType<typeof createReviewSchema>>;

/** Support */
export function createTicketSchema() {
  return z.object({
    subject: z.string().trim().min(3, 'validation.subjectRequired').max(200),
    message: z.string().trim().min(1, 'validation.messageRequired').max(4000),
  });
}

export type TicketInput = z.infer<ReturnType<typeof createTicketSchema>>;

export const replySchema = z.object({
  ticketId: z.string().uuid(),
  body: z.string().trim().min(1, 'validation.messageRequired').max(4000),
});

/* ============================================================
   Admin schemas
   ============================================================ */

export function createAdminSchemas() {
  const planSchema = z.object({
    slug: z
      .string()
      .trim()
      .min(1, 'validation.slugRequired')
      .max(80)
      .regex(/^[a-z0-9]+(?:-[a-z0-9]+)*$/, 'validation.slugInvalid'),
    nameAr: z.string().trim().min(1, 'validation.titleRequired').max(120),
    nameEn: z.string().trim().min(1, 'validation.titleRequired').max(120),
    descriptionAr: z.string().trim().max(2000).optional(),
    descriptionEn: z.string().trim().max(2000).optional(),
    minCapital: z
      .union([z.coerce.number().min(0).max(100_000_000), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    feeMode: z.enum(['fixed_monthly', 'performance', 'hybrid', 'custom']).default('custom'),
    managementFeeAmount: z
      .union([z.coerce.number().min(0).max(1_000_000), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    managementFeePeriod: z.enum(['monthly', 'quarterly', 'yearly']).nullable().optional(),
    performanceFeePct: z
      .union([z.coerce.number().min(0).max(100), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    reportFrequency: z.enum(['weekly', 'biweekly', 'monthly']).nullable().optional(),
    featuresAr: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
    featuresEn: z.array(z.string().trim().min(1).max(300)).max(20).default([]),
    isActive: z.boolean().default(false),
    isFeatured: z.boolean().default(false),
    sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  });

  const requestDecisionSchema = z.discriminatedUnion('decision', [
    z.object({
      decision: z.literal('approve'),
      feeTermsAr: z.string().trim().max(4000).optional(),
      feeTermsEn: z.string().trim().max(4000).optional(),
      agreedCapital: z
        .union([z.coerce.number().min(0).max(100_000_000), z.literal(''), z.null()])
        .optional()
        .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
      startDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
    }),
    z.object({
      decision: z.literal('needs_info'),
      statusReason: z.string().trim().min(1, 'validation.reasonRequired').max(2000),
    }),
    z.object({
      decision: z.literal('reject'),
      statusReason: z.string().trim().min(1, 'validation.reasonRequired').max(2000),
    }),
  ]);

  const subscriptionActionSchema = z.object({
    action: z.enum(['activate', 'pause', 'resume', 'end']),
  });

  const accountSchema = z.object({
    userId: z.string().uuid('validation.accountRequired'),
    subscriptionId: z.string().uuid().nullable().optional(),
    brokerName: z.string().trim().min(1, 'validation.titleRequired').max(120),
    accountRef: z.string().trim().min(1, 'validation.titleRequired').max(60),
    accountType: z.enum(['live', 'demo']).default('live'),
    platform: z.enum(['mt4', 'mt5', 'ctrader', 'other', 'unknown']).default('unknown'),
    currency: z.literal('USD').default('USD'),
    instruments: z.array(z.string().trim().min(1).max(20)).min(1).default(['XAUUSD', 'XAGUSD']),
    status: z.enum(['pending_setup', 'managed', 'paused', 'closed']).default('pending_setup'),
    linkedAt: z.string().datetime({ offset: true }).nullable().optional(),
    activatedAt: z.string().datetime({ offset: true }).nullable().optional(),
    notes: z.string().trim().max(2000).optional(),
  });

  const accountUpdateSchema = accountSchema
    .omit({ userId: true })
    .partial()
    .extend({ subscriptionId: z.string().uuid().nullable().optional() });

  const snapshotSchema = z.object({
    tradingAccountId: z.string().uuid('validation.accountRequired'),
    snapshotDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateRequired'),
    balance: z.coerce.number().refine(Number.isFinite, 'validation.amountInvalid'),
    equity: z
      .union([z.coerce.number(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    floatingPnl: z
      .union([z.coerce.number(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    notes: z.string().trim().max(1000).optional(),
  });

  const tradeSchema = z.object({
    tradingAccountId: z.string().uuid('validation.accountRequired'),
    ticketRef: z.string().trim().max(60).nullable().optional(),
    symbol: z.string().trim().min(1, 'validation.titleRequired').max(20),
    side: z.enum(['buy', 'sell']),
    volume: z.coerce.number().positive('validation.amountInvalid').max(100000),
    openedAt: z.string().datetime({ offset: true }).or(
      z.string().regex(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
    ),
    closedAt: z.string().datetime({ offset: true }).or(
      z.string().regex(/^\d{4}-\d{2}-\d{2}([T ]\d{2}:\d{2}(:\d{2})?)?$/)
    ),
    openPrice: z
      .union([z.coerce.number(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    closePrice: z
      .union([z.coerce.number(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
    pnl: z.coerce.number().refine(Number.isFinite, 'validation.amountInvalid'),
    commission: z.coerce.number().min(0).max(1_000_000).default(0),
    swap: z.coerce.number().min(-1_000_000).max(1_000_000).default(0),
    notes: z.string().trim().max(1000).optional(),
  });

  const financialEntrySchema = z.discriminatedUnion('type', [
    z.object({
      type: z.literal('deposit'),
      userId: z.string().uuid(),
      tradingAccountId: z.string().uuid().nullable().optional(),
      subscriptionId: z.string().uuid().nullable().optional(),
      amount: moneySchema,
      reference: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(1000).optional(),
    }),
    z.object({
      type: z.literal('withdrawal'),
      userId: z.string().uuid(),
      tradingAccountId: z.string().uuid().nullable().optional(),
      subscriptionId: z.string().uuid().nullable().optional(),
      withdrawalRequestId: z.string().uuid().nullable().optional(),
      amount: moneySchema,
      reference: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(1000).optional(),
    }),
    z.object({
      type: z.enum(['management_fee', 'performance_fee', 'subscription_fee', 'adjustment_debit']),
      userId: z.string().uuid(),
      tradingAccountId: z.string().uuid().nullable().optional(),
      subscriptionId: z.string().uuid().nullable().optional(),
      amount: moneySchema,
      reference: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(1000).optional(),
    }),
    z.object({
      type: z.literal('adjustment_credit'),
      userId: z.string().uuid(),
      tradingAccountId: z.string().uuid().nullable().optional(),
      subscriptionId: z.string().uuid().nullable().optional(),
      amount: moneySchema,
      reference: z.string().trim().max(200).optional(),
      notes: z.string().trim().max(1000).optional(),
    }),
  ]);

  const reversalSchema = z.object({
    originalEntryId: z.string().uuid(),
    notes: z.string().trim().max(1000).optional(),
  });

  const withdrawalTransitionSchema = z.discriminatedUnion('action', [
    z.object({
      action: z.literal('approve'),
      adminNotes: z.string().trim().max(2000).optional(),
    }),
    z.object({
      action: z.literal('reject'),
      statusReason: z.string().trim().min(1, 'validation.reasonRequired').max(2000),
    }),
    z.object({
      action: z.literal('processing'),
    }),
    z.object({
      action: z.literal('complete'),
      completionRef: z.string().trim().min(1, 'validation.completionRefRequired').max(200),
    }),
  ]);

  const reviewModerationSchema = z.discriminatedUnion('action', [
    z.object({
      action: z.literal('approve'),
      displayName: z.string().trim().min(2, 'validation.titleRequired').max(60),
    }),
    z.object({ action: z.literal('hide') }),
    z.object({ action: z.literal('reject') }),
  ]);

  const reportSchema = z.object({
    tradingAccountId: z.string().uuid('validation.accountRequired'),
    periodType: z.enum(['weekly', 'monthly', 'quarterly']),
    periodStart: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateRequired'),
    periodEnd: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'validation.dateRequired'),
    titleAr: z.string().trim().max(200).optional(),
    titleEn: z.string().trim().max(200).optional(),
    summaryAr: z.string().trim().max(4000).optional(),
    summaryEn: z.string().trim().max(4000).optional(),
    realizedPnl: z
      .union([z.coerce.number(), z.literal(''), z.null()])
      .optional()
      .transform((v) => (v === '' || v === null || v === undefined ? null : (v as number))),
  });

  const settingsSchema = z.object({
    entries: z
      .array(
        z.object({
          key: z.string().trim().min(1).max(80),
          valueAr: z.string().max(4000).default(''),
          valueEn: z.string().max(4000).default(''),
        })
      )
      .max(50),
  });

  const ticketStatusSchema = z.object({
    status: z.enum(['open', 'pending', 'answered', 'closed']),
  });

  return {
    planSchema,
    requestDecisionSchema,
    subscriptionActionSchema,
    accountSchema,
    accountUpdateSchema,
    snapshotSchema,
    tradeSchema,
    financialEntrySchema,
    reversalSchema,
    withdrawalTransitionSchema,
    reviewModerationSchema,
    reportSchema,
    settingsSchema,
    ticketStatusSchema,
  };
}

export type PlanInput = z.infer<ReturnType<typeof createAdminSchemas>['planSchema']>;
export type RequestDecisionInput = z.infer<
  ReturnType<typeof createAdminSchemas>['requestDecisionSchema']
>;
export type AccountInput = z.infer<ReturnType<typeof createAdminSchemas>['accountSchema']>;
export type SnapshotInput = z.infer<ReturnType<typeof createAdminSchemas>['snapshotSchema']>;
export type TradeInput = z.infer<ReturnType<typeof createAdminSchemas>['tradeSchema']>;
export type FinancialEntryInput = z.infer<
  ReturnType<typeof createAdminSchemas>['financialEntrySchema']
>;
export type WithdrawalTransitionInput = z.infer<
  ReturnType<typeof createAdminSchemas>['withdrawalTransitionSchema']
>;
export type ReviewModerationInput = z.infer<
  ReturnType<typeof createAdminSchemas>['reviewModerationSchema']
>;
export type ReportInput = z.infer<ReturnType<typeof createAdminSchemas>['reportSchema']>;

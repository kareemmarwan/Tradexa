import { describe, it, expect } from 'vitest';
import {
  summarizeLedger,
  summarizeTrades,
  monthlySummaries,
  latestPosition,
  accountOverview,
  canTransition,
  WITHDRAWAL_TRANSITIONS,
  SUBSCRIPTION_TRANSITIONS,
  maskAccountRef,
  maskDestination,
  round2,
  type EntryType,
  type Direction,
} from '@/lib/finance';

const entry = (
  type: EntryType,
  direction: Direction,
  amount: number,
  related_entry_id?: string | null
) => ({ type, direction, amount, currency: 'USD', related_entry_id: related_entry_id ?? null });

describe('summarizeLedger', () => {
  it('sums deposits positively and withdrawals negatively', () => {
    const ledger = summarizeLedger([
      entry('deposit', 'credit', 10000),
      entry('withdrawal', 'debit', 2000),
    ]);
    expect(ledger.deposits).toBe(10000);
    expect(ledger.withdrawals).toBe(-2000);
    expect(ledger.netFromLedger).toBe(8000);
  });

  it('buckets fee types separately', () => {
    const ledger = summarizeLedger([
      entry('management_fee', 'debit', 100),
      entry('performance_fee', 'debit', 50),
      entry('subscription_fee', 'debit', 25),
      entry('adjustment_credit', 'credit', 10),
      entry('trade_result', 'credit', 300),
    ]);
    expect(ledger.managementFees).toBe(-100);
    expect(ledger.performanceFees).toBe(-50);
    expect(ledger.subscriptionFees).toBe(-25);
    expect(ledger.totalFees).toBe(-175);
    expect(ledger.adjustments).toBe(10);
    expect(ledger.tradeResults).toBe(300);
  });

  it('excludes reversal entries from buckets but counts them', () => {
    const ledger = summarizeLedger([
      entry('deposit', 'credit', 1000),
      entry('deposit', 'debit', 1000, 'entry-1'),
    ]);
    expect(ledger.deposits).toBe(1000);
    expect(ledger.reversalCount).toBe(1);
  });
});

describe('summarizeTrades', () => {
  it('computes net realized pnl net of commission and swap', () => {
    const summary = summarizeTrades([
      { symbol: 'XAUUSD', pnl: 500, commission: 7, swap: -3 },
      { symbol: 'XAUUSD', pnl: -200, commission: 5, swap: 0 },
    ]);
    expect(summary.grossPnl).toBe(300);
    expect(summary.realizedPnl).toBe(291);
    expect(summary.commissions).toBe(12);
  });

  it('counts wins and losses by net figure', () => {
    const summary = summarizeTrades([
      { symbol: 'XAUUSD', pnl: 100, commission: 2, swap: 0 }, // net 98 → win
      { symbol: 'XAUUSD', pnl: 100, commission: 100, swap: 0 }, // net 0 → neither
      { symbol: 'XAUUSD', pnl: -50, commission: 0, swap: 0 }, // loss
    ]);
    expect(summary.wins).toBe(1);
    expect(summary.losses).toBe(1);
    expect(summary.tradeCount).toBe(3);
  });
});

describe('monthlySummaries', () => {
  it('returns null startBalance for a single-snapshot month', () => {
    const result = monthlySummaries([{ snapshot_date: '2025-01-15', balance: 5000, equity: null, floating_pnl: null }]);
    expect(result[0]).toMatchObject({ month: '2025-01', startBalance: null, endBalance: 5000 });
    expect(Number.isNaN(result[0]!.change)).toBe(true);
  });

  it('computes change across snapshots within a month', () => {
    const result = monthlySummaries([
      { snapshot_date: '2025-02-01', balance: 4000, equity: null, floating_pnl: null },
      { snapshot_date: '2025-02-10', balance: 4500, equity: null, floating_pnl: null },
      { snapshot_date: '2025-02-20', balance: 4200, equity: null, floating_pnl: null },
    ]);
    expect(result[0]).toMatchObject({ startBalance: 4000, endBalance: 4200, change: 200, snapshotCount: 3 });
  });

  it('chains months via previous end balance', () => {
    const result = monthlySummaries([
      { snapshot_date: '2025-02-20', balance: 4200, equity: null, floating_pnl: null },
      { snapshot_date: '2025-03-05', balance: 4400, equity: null, floating_pnl: null },
    ]);
    expect(result[1]).toMatchObject({ startBalance: 4200, endBalance: 4400, change: 200 });
  });
});

describe('latestPosition', () => {
  it('returns nulls for an empty list', () => {
    expect(latestPosition([])).toEqual({
      balance: null,
      equity: null,
      floatingPnl: null,
      snapshotDate: null,
    });
  });

  it('picks the latest snapshot after sorting', () => {
    const position = latestPosition([
      { snapshot_date: '2025-03-01', balance: 4000, equity: 4100, floating_pnl: 100 },
      { snapshot_date: '2025-03-05', balance: 4200, equity: 4300, floating_pnl: 100 },
    ]);
    expect(position.balance).toBe(4200);
    expect(position.equity).toBe(4300);
    expect(position.snapshotDate).toBe('2025-03-05');
  });
});

describe('accountOverview', () => {
  it('prefers realized pnl from trades over ledger trade_result', () => {
    const overview = accountOverview(
      [entry('trade_result', 'credit', 999)],
      [{ symbol: 'XAUUSD', pnl: 300, commission: 10, swap: 0 }],
      [{ snapshot_date: '2025-03-05', balance: 4000, equity: null, floating_pnl: null }]
    );
    expect(overview.realizedPnl).toBe(290);
  });

  it('falls back to ledger trade_result without trades', () => {
    const overview = accountOverview([entry('trade_result', 'credit', 300)], [], []);
    expect(overview.realizedPnl).toBe(300);
  });
});

describe('state machines', () => {
  it('allows valid withdrawal transitions', () => {
    expect(canTransition(WITHDRAWAL_TRANSITIONS, 'pending', 'approved')).toBe(true);
    expect(canTransition(WITHDRAWAL_TRANSITIONS, 'approved', 'processing')).toBe(true);
    expect(canTransition(WITHDRAWAL_TRANSITIONS, 'processing', 'completed')).toBe(true);
  });

  it('blocks terminal withdrawal states', () => {
    expect(canTransition(WITHDRAWAL_TRANSITIONS, 'completed', 'rejected')).toBe(false);
    expect(canTransition(WITHDRAWAL_TRANSITIONS, 'rejected', 'pending')).toBe(false);
  });

  it('blocks ended subscriptions from restarting', () => {
    expect(canTransition(SUBSCRIPTION_TRANSITIONS, 'ended', 'active')).toBe(false);
    expect(canTransition(SUBSCRIPTION_TRANSITIONS, 'paused', 'active')).toBe(true);
  });
});

describe('masking helpers', () => {
  it('masks account references keeping last 3 chars', () => {
    expect(maskAccountRef('1234567')).toBe('••••••567');
    expect(maskAccountRef('123')).toBe('•••');
  });

  it('masks destinations keeping scheme and last 4', () => {
    expect(maskDestination('PS92XABC1234567890')).toBe('PS••••••••7890');
    expect(maskDestination('1234')).toBe('••••');
  });
});

describe('round2', () => {
  it('rounds to two decimals avoiding float drift', () => {
    expect(round2(0.1 + 0.2)).toBe(0.3);
    expect(round2(1.005)).toBe(1.01);
  });
});

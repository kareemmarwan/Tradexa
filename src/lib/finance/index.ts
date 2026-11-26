/**
 * Unified financial metrics for the trading-account-management platform.
 *
 * Definitions (single source of truth — used by client dashboard, admin
 * panel and reports):
 *
 *  - A deposit is NOT profit. A withdrawal is NOT a trading loss.
 *  - Realized P&L comes from closed trades only.
 *  - Floating P&L comes from the latest snapshot (manual entry).
 *  - Balance differs from Equity (equity = balance + floating P&L).
 *  - Subscription/periodic fees differ from performance fees and are
 *    never double-counted (fees are summed once per entry type).
 *  - Different currencies are never summed (phase 1 is USD-only and
 *    the DB enforces currency = 'USD').
 *  - Return percentage requires time-weighted handling of flows; until
 *    that data pipeline exists we expose money-value P&L only.
 *  - Statistics like max drawdown / win-rate are NOT computed from
 *    insufficient data — callers must show "not available".
 *
 * All functions are pure and currency-agnostic within one account.
 * Amounts are plain numbers rounded to 2 decimals at the boundaries.
 */

export type EntryType =
  | 'deposit'
  | 'withdrawal'
  | 'management_fee'
  | 'performance_fee'
  | 'subscription_fee'
  | 'adjustment_credit'
  | 'adjustment_debit'
  | 'trade_result';

export type Direction = 'credit' | 'debit';

export interface LedgerEntryLike {
  type: EntryType;
  direction: Direction;
  amount: number;
  currency: string;
  related_entry_id?: string | null;
  id?: string;
}

export interface TradeLike {
  symbol: string;
  pnl: number;
  commission: number;
  swap: number;
}

export interface SnapshotLike {
  snapshot_date: string;
  balance: number;
  equity: number | null;
  floating_pnl: number | null;
}

export function round2(value: number): number {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

/**
 * Signed contribution of an entry to the account's cash balance.
 * Reversal entries are handled naturally: a reversal has the opposite
 * direction of its original, so summing all posted entries nets out.
 */
export function entrySignedAmount(entry: LedgerEntryLike): number {
  const sign = entry.direction === 'credit' ? 1 : -1;
  return round2(sign * entry.amount);
}

export function isReversalEntry(entry: LedgerEntryLike): boolean {
  return Boolean(entry.related_entry_id);
}

export interface LedgerTotals {
  deposits: number;
  withdrawals: number;
  managementFees: number;
  performanceFees: number;
  subscriptionFees: number;
  totalFees: number;
  adjustments: number;
  tradeResults: number;
  netFromLedger: number;
  reversalCount: number;
}

/**
 * Aggregate the ledger. Reversal entries are excluded from the type
 * buckets (they exist only to offset an original entry) and counted
 * separately so the UI can show them.
 */
export function summarizeLedger(entries: LedgerEntryLike[]): LedgerTotals {
  let deposits = 0;
  let withdrawals = 0;
  let managementFees = 0;
  let performanceFees = 0;
  let subscriptionFees = 0;
  let adjustments = 0;
  let tradeResults = 0;
  let reversalCount = 0;

  for (const entry of entries) {
    if (isReversalEntry(entry)) {
      reversalCount += 1;
      continue;
    }
    const signed = entrySignedAmount(entry);
    switch (entry.type) {
      case 'deposit':
        deposits += signed;
        break;
      case 'withdrawal':
        withdrawals += signed; // negative contribution
        break;
      case 'management_fee':
        managementFees += signed;
        break;
      case 'performance_fee':
        performanceFees += signed;
        break;
      case 'subscription_fee':
        subscriptionFees += signed;
        break;
      case 'adjustment_credit':
      case 'adjustment_debit':
        adjustments += signed;
        break;
      case 'trade_result':
        tradeResults += signed;
        break;
    }
  }

  const totalFees = round2(managementFees + performanceFees + subscriptionFees);

  return {
    deposits: round2(deposits),
    withdrawals: round2(withdrawals),
    managementFees: round2(managementFees),
    performanceFees: round2(performanceFees),
    subscriptionFees: round2(subscriptionFees),
    totalFees,
    adjustments: round2(adjustments),
    tradeResults: round2(tradeResults),
    netFromLedger: round2(
      deposits +
        withdrawals +
        managementFees +
        performanceFees +
        subscriptionFees +
        adjustments +
        tradeResults
    ),
    reversalCount,
  };
}

export interface TradeSummary {
  tradeCount: number;
  realizedPnl: number; // net of commission & swap
  grossPnl: number;
  commissions: number;
  swaps: number;
  wins: number;
  losses: number;
}

/**
 * Realized P&L per trade = pnl - commission - swap (broker convention).
 * Win/loss counts use the NET figure. A trade with net == 0 counts as
 * neither win nor loss.
 */
export function summarizeTrades(trades: TradeLike[]): TradeSummary {
  let grossPnl = 0;
  let commissions = 0;
  let swaps = 0;
  let wins = 0;
  let losses = 0;

  for (const trade of trades) {
    const gross = trade.pnl ?? 0;
    grossPnl += gross;
    commissions += trade.commission ?? 0;
    swaps += trade.swap ?? 0;
    const net = gross - (trade.commission ?? 0) - (trade.swap ?? 0);
    if (net > 0) wins += 1;
    else if (net < 0) losses += 1;
  }

  return {
    tradeCount: trades.length,
    realizedPnl: round2(grossPnl - commissions - swaps),
    grossPnl: round2(grossPnl),
    commissions: round2(commissions),
    swaps: round2(swaps),
    wins,
    losses,
  };
}

export interface InstrumentBreakdownRow {
  symbol: string;
  tradeCount: number;
  grossPnl: number;
  netPnl: number;
}

/** Group closed trades by instrument symbol (e.g. XAUUSD vs XAGUSD). */
export function breakdownByInstrument(trades: TradeLike[]): InstrumentBreakdownRow[] {
  const map = new Map<string, InstrumentBreakdownRow>();
  for (const trade of trades) {
    const row =
      map.get(trade.symbol) ??
      { symbol: trade.symbol, tradeCount: 0, grossPnl: 0, netPnl: 0 };
    row.tradeCount += 1;
    row.grossPnl = round2(row.grossPnl + (trade.pnl ?? 0));
    row.netPnl = round2(row.netPnl + (trade.pnl ?? 0) - (trade.commission ?? 0) - (trade.swap ?? 0));
    map.set(trade.symbol, row);
  }
  return [...map.values()].sort((a, b) => b.netPnl - a.netPnl);
}

export interface PeriodSummary {
  month: string; // 'YYYY-MM'
  startBalance: number | null;
  endBalance: number;
  change: number;
  snapshotCount: number;
}

/**
 * Monthly summaries from daily snapshots. Requires >= 2 snapshots in a
 * month to compute a change; otherwise startBalance stays null and the
 * UI must show "not available" rather than a misleading 0.
 */
export function monthlySummaries(snapshots: SnapshotLike[]): PeriodSummary[] {
  const byMonth = new Map<string, SnapshotLike[]>();
  for (const snap of snapshots) {
    const month = String(snap.snapshot_date).slice(0, 7);
    const list = byMonth.get(month) ?? [];
    list.push(snap);
    byMonth.set(month, list);
  }

  const months = [...byMonth.keys()].sort();
  const result: PeriodSummary[] = [];
  let previousEnd: number | null = null;

  for (const month of months) {
    const snaps = byMonth.get(month)!;
    const endBalance = snaps[snaps.length - 1]!.balance;
    const startBalance =
      snaps.length >= 2 ? snaps[0]!.balance : previousEnd !== null ? previousEnd : null;
    const change = startBalance === null ? NaN : round2(endBalance - startBalance);
    result.push({
      month,
      startBalance: startBalance === null ? null : round2(startBalance),
      endBalance: round2(endBalance),
      change,
      snapshotCount: snaps.length,
    });
    previousEnd = round2(endBalance);
  }

  return result;
}

export interface AccountPosition {
  balance: number | null;
  equity: number | null;
  floatingPnl: number | null;
  snapshotDate: string | null;
}

/** Latest snapshot position for an account (nulls when no data). */
export function latestPosition(snapshots: SnapshotLike[]): AccountPosition {
  if (snapshots.length === 0) {
    return { balance: null, equity: null, floatingPnl: null, snapshotDate: null };
  }
  const sorted = [...snapshots].sort((a, b) =>
    String(a.snapshot_date).localeCompare(String(b.snapshot_date))
  );
  const last = sorted[sorted.length - 1]!;
  return {
    balance: round2(last.balance),
    equity: last.equity === null || last.equity === undefined ? null : round2(last.equity),
    floatingPnl:
      last.floating_pnl === null || last.floating_pnl === undefined
        ? null
        : round2(last.floating_pnl),
    snapshotDate: String(last.snapshot_date),
  };
}

export interface AccountOverview extends LedgerTotals, TradeSummary {
  position: AccountPosition;
  /** realizedPnl from trades (preferred) falling back to ledger 'trade_result' */
  realizedPnl: number;
  /** snapshot-derived floating P&L */
  floatingPnl: number | null;
  /** Money-value change vs deposits: NOT a percentage return */
  netPnl: number;
}

/**
 * Combined overview for one account. `realizedPnl` prefers closed trades
 * and falls back to ledger trade_result entries; they should agree —
 * when both exist and disagree, trades are the source of truth and the
 * discrepancy should be fixed by admin via ledger adjustments, not
 * silently here.
 */
export function accountOverview(
  entries: LedgerEntryLike[],
  trades: TradeLike[],
  snapshots: SnapshotLike[]
): AccountOverview {
  const ledger = summarizeLedger(entries);
  const tradeSummary = summarizeTrades(trades);
  const position = latestPosition(snapshots);

  const realizedPnl =
    trades.length > 0 ? tradeSummary.realizedPnl : round2(ledger.tradeResults);

  const netPnl = round2(realizedPnl + ledger.adjustments + ledger.totalFees);

  return {
    ...ledger,
    ...tradeSummary,
    position,
    realizedPnl,
    floatingPnl: position.floatingPnl,
    netPnl,
  };
}

/* ============================================================
   State machines (client side mirrors of the DB guards)
   ============================================================ */

export const WITHDRAWAL_TRANSITIONS: Record<string, string[]> = {
  pending: ['approved', 'rejected', 'cancelled'],
  approved: ['processing', 'rejected'],
  processing: ['completed', 'rejected'],
  completed: [],
  rejected: [],
  cancelled: [],
};

export const SUBSCRIPTION_TRANSITIONS: Record<string, string[]> = {
  pending: ['active', 'ended', 'cancelled'],
  active: ['paused', 'ended'],
  paused: ['active', 'ended'],
  ended: [],
  cancelled: [],
};

export const SUBSCRIPTION_REQUEST_TRANSITIONS: Record<string, string[]> = {
  pending: ['needs_info', 'approved', 'rejected', 'cancelled'],
  needs_info: ['approved', 'rejected', 'cancelled'],
  approved: [],
  rejected: [],
  cancelled: [],
};

export function canTransition(
  transitions: Record<string, string[]>,
  from: string,
  to: string
): boolean {
  return (transitions[from] ?? []).includes(to);
}

/** Client may cancel a withdrawal only while still pending review. */
export function clientCanCancelWithdrawal(status: string): boolean {
  return status === 'pending';
}

/* ============================================================
   Masking helpers
   ============================================================ */

/** Mask an account reference: show last 3 chars only. */
export function maskAccountRef(accountRef: string): string {
  const trimmed = accountRef.trim();
  if (trimmed.length <= 3) return '•••';
  return '••••••' + trimmed.slice(-3);
}

/** Mask an IBAN/destination string: keep scheme + last 4. */
export function maskDestination(details: string): string {
  const trimmed = details.trim();
  if (trimmed.length <= 4) return '••••';
  return trimmed.slice(0, 2) + '••••••••' + trimmed.slice(-4);
}

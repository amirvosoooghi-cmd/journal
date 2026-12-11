import { pgTable, serial, varchar, timestamp, numeric, integer, text, jsonb, index } from 'drizzle-orm/pg-core';

export const trades = pgTable('trades', {
  id: serial('id').primaryKey(),
  market: varchar('market', { length: 10 }).notNull().default('CRYPTO'),
  tradeDate: timestamp('trade_date', { withTimezone: true }).notNull(),
  tag: varchar('tag', { length: 40 }),
  symbol: varchar('symbol', { length: 30 }).notNull(),
  session: varchar('session', { length: 20 }),
  move: varchar('move', { length: 80 }),
  position: varchar('position', { length: 10 }).notNull(),
  entry: varchar('entry', { length: 30 }),
  riskPct: numeric('risk_pct', { precision: 8, scale: 4 }).default('0.25'),
  pnl: numeric('pnl', { precision: 14, scale: 2 }),
  rr: numeric('rr', { precision: 10, scale: 3 }),
  mfe: numeric('mfe', { precision: 10, scale: 3 }),
  rangeTime: varchar('range_time', { length: 60 }),
  breakoutType: varchar('breakout_type', { length: 30 }),
  rangeQuality: varchar('range_quality', { length: 40 }),
  touches: integer('touches'),
  trendFollowing: varchar('trend_following', { length: 20 }),
  reactionFrom: varchar('reaction_from', { length: 30 }),
  emotions: jsonb('emotions').$type<string[]>().default([]),
  notes: text('notes'),
  createdAt: timestamp('created_at', { withTimezone: true }).defaultNow().notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).defaultNow().notNull()
}, t => [
  index('trades_date_idx').on(t.tradeDate),
  index('trades_symbol_idx').on(t.symbol),
  index('trades_market_date_idx').on(t.market, t.tradeDate)
]);

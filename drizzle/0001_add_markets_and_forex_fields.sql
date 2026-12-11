-- Additive, data-preserving migration for VOSOOGHI.
-- Existing rows remain CRYPTO unless their symbol is a well-known FX pair / metal.
BEGIN;

ALTER TABLE public.trades
  ADD COLUMN IF NOT EXISTS market varchar(10) NOT NULL DEFAULT 'CRYPTO',
  ADD COLUMN IF NOT EXISTS trend_following varchar(20),
  ADD COLUMN IF NOT EXISTS reaction_from varchar(30);

-- Classify recognizable existing Forex instruments without touching crypto symbols.
UPDATE public.trades
SET market = 'FOREX'
WHERE upper(symbol) IN (
  'EURUSD','GBPUSD','USDJPY','USDCHF','USDCAD','AUDUSD','NZDUSD',
  'EURGBP','EURJPY','EURCHF','EURCAD','EURAUD','EURNZD',
  'GBPJPY','GBPCHF','GBPCAD','GBPAUD','GBPNZD',
  'AUDJPY','AUDNZD','AUDCAD','AUDCHF','NZDJPY','NZDCAD','NZDCHF',
  'CADJPY','CADCHF','CHFJPY','XAUUSD','XAGUSD','GOLD','SILVER'
);

CREATE INDEX IF NOT EXISTS trades_market_date_idx ON public.trades (market, trade_date);
COMMIT;

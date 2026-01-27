-- Add legs column to store parlay legs as JSON
ALTER TABLE public.bets ADD COLUMN IF NOT EXISTS legs jsonb DEFAULT NULL;

-- Add comment to explain the structure
COMMENT ON COLUMN public.bets.legs IS 'Array of parlay legs: [{match_name, sport, league, bet_type, selection, odds}]';
import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Bet, BetFormData, BetStats, BetResult, ParlayLegData, LegResult } from '@/types/bet';
import { calculateProfit, calculateCLV } from '@/lib/odds';
import { useProfile } from './useProfile';
import type { Json } from '@/integrations/supabase/types';

export function useBets() {
  const { user } = useAuth();
  const { profile } = useProfile();
  const queryClient = useQueryClient();

  const { data: bets = [], isLoading, error } = useQuery({
    queryKey: ['bets', user?.id],
    queryFn: async () => {
      if (!user) return [];
      
      const { data, error } = await supabase
        .from('bets')
        .select('*')
        .eq('user_id', user.id)
        .order('bet_date', { ascending: false });

      if (error) throw error;
      
      // Transform the data to match our Bet type, parsing legs from JSON
      return (data || []).map(row => ({
        ...row,
        result: row.result as BetResult,
        profit: row.profit ?? 0,
        legs: row.legs ? (row.legs as unknown as ParlayLegData[]) : null,
      })) as Bet[];
    },
    enabled: !!user,
  });

  const addBet = useMutation({
    mutationFn: async (betData: BetFormData) => {
      if (!user) throw new Error('Not authenticated');

      // Calculate profit based on result
      let profit = 0;
      if (betData.result === 'WIN') {
        profit = calculateProfit(betData.units, betData.odds_taken);
      } else if (betData.result === 'LOSS') {
        profit = -betData.units;
      }

      // Prepare data for insert, handling legs for parlay bets
      const insertData: Record<string, unknown> = {
        ...betData,
        user_id: user.id,
        profit,
      };

      // Convert legs to JSON format for storage
      if (betData.legs && betData.legs.length > 0) {
        insertData.legs = betData.legs.map(leg => ({
          match_name: leg.match_name,
          sport: leg.sport,
          league: leg.league,
          bet_type: leg.bet_type,
          selection: leg.selection,
          odds: leg.odds,
        }));
      }

      const { error } = await supabase
        .from('bets')
        .insert(insertData as never);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', user?.id] });
    },
  });

  const updateBet = useMutation({
    mutationFn: async ({ id, data }: { id: string; data: Partial<BetFormData> }) => {
      if (!user) throw new Error('Not authenticated');

      // Recalculate profit if result or odds change
      let profit = undefined;
      if (data.result !== undefined && data.units !== undefined && data.odds_taken !== undefined) {
        if (data.result === 'WIN') {
          profit = calculateProfit(data.units, data.odds_taken);
        } else if (data.result === 'LOSS') {
          profit = -data.units;
        } else {
          profit = 0;
        }
      }

      // Prepare update data, handling legs conversion
      const updateData: Record<string, unknown> = profit !== undefined ? { ...data, profit } : { ...data };
      
      // Convert legs to JSON-compatible format
      if (updateData.legs && Array.isArray(updateData.legs)) {
        updateData.legs = (updateData.legs as Array<{match_name: string; sport: string; league: string; bet_type: string; selection: string; odds: number}>).map(leg => ({
          match_name: leg.match_name,
          sport: leg.sport,
          league: leg.league,
          bet_type: leg.bet_type,
          selection: leg.selection,
          odds: leg.odds,
        }));
      }

      const { error } = await supabase
        .from('bets')
        .update(updateData as never)
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', user?.id] });
    },
  });

  const deleteBet = useMutation({
    mutationFn: async (id: string) => {
      if (!user) throw new Error('Not authenticated');

      const { error } = await supabase
        .from('bets')
        .delete()
        .eq('id', id)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', user?.id] });
    },
  });

  // Update a single leg's result in a parlay and auto-calculate overall result + profit
  const updateLegResult = useMutation({
    mutationFn: async ({ betId, legIndex, legResult }: { betId: string; legIndex: number; legResult: LegResult }) => {
      if (!user) throw new Error('Not authenticated');
      
      const bet = bets.find(b => b.id === betId);
      if (!bet || !bet.legs) throw new Error('Bet not found or no legs');

      const updatedLegs = [...bet.legs];
      updatedLegs[legIndex] = { ...updatedLegs[legIndex], result: legResult };

      // Auto-calculate parlay result based on leg results
      const allResults = updatedLegs.map(l => l.result || 'PENDING');
      const hasLoss = allResults.includes('LOSS');
      const allSettled = allResults.every(r => r !== 'PENDING');
      const nonPushLegs = updatedLegs.filter(l => l.result !== 'PUSH');

      let parlayResult: BetResult = 'PENDING';
      let profit = 0;

      if (hasLoss) {
        parlayResult = 'LOSS';
        profit = -bet.units;
      } else if (allSettled) {
        if (nonPushLegs.length === 0) {
          parlayResult = 'PUSH';
          profit = 0;
        } else {
          parlayResult = 'WIN';
          // Recalculate odds excluding push legs (push = odds 1.00)
          const adjustedOdds = nonPushLegs.reduce((acc, l) => acc * l.odds, 1);
          profit = calculateProfit(bet.units, adjustedOdds);
        }
      }

      const legsJson = updatedLegs.map(leg => ({
        match_name: leg.match_name,
        sport: leg.sport,
        league: leg.league,
        bet_type: leg.bet_type,
        selection: leg.selection,
        odds: leg.odds,
        result: leg.result || 'PENDING',
      }));

      const { error } = await supabase
        .from('bets')
        .update({ 
          legs: legsJson as unknown as never,
          result: parlayResult,
          profit,
          odds_taken: nonPushLegs.length > 0 ? nonPushLegs.reduce((acc, l) => acc * l.odds, 1) : bet.odds_taken,
        } as never)
        .eq('id', betId)
        .eq('user_id', user.id);

      if (error) throw error;
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: ['bets', user?.id] });
    },
  });

  // Calculate stats
  const stats: BetStats = {
    totalBets: bets.length,
    wins: bets.filter(b => b.result === 'WIN').length,
    losses: bets.filter(b => b.result === 'LOSS').length,
    pushes: bets.filter(b => b.result === 'PUSH').length,
    pending: bets.filter(b => b.result === 'PENDING').length,
    totalProfit: bets.reduce((sum, b) => sum + b.profit, 0),
    totalUnits: bets.reduce((sum, b) => sum + b.units, 0),
    roi: 0,
    yield: 0,
    avgOdds: 0,
    currentBankroll: profile?.initial_bankroll ?? 1000,
    initialBankroll: profile?.initial_bankroll ?? 1000,
    winRate: 0,
    clvBeats: 0,
    clvBehind: 0,
    clvOnLine: 0,
  };

  // Calculate derived stats
  const settledBets = bets.filter(b => b.result !== 'PENDING');
  if (settledBets.length > 0) {
    stats.winRate = (stats.wins / settledBets.length) * 100;
    stats.roi = (stats.totalProfit / stats.totalUnits) * 100;
    stats.yield = stats.roi;
  }

  if (bets.length > 0) {
    stats.avgOdds = bets.reduce((sum, b) => sum + b.odds_taken, 0) / bets.length;
  }

  stats.currentBankroll = stats.initialBankroll + stats.totalProfit;

  // CLV stats
  bets.forEach(bet => {
    if (bet.odds_close_book) {
      const clv = calculateCLV(bet.odds_taken, bet.odds_close_book);
      if (clv > 0.5) stats.clvBeats++;
      else if (clv < -0.5) stats.clvBehind++;
      else stats.clvOnLine++;
    }
  });

  return {
    bets,
    stats,
    isLoading,
    error,
    addBet: addBet.mutate,
    updateBet: updateBet.mutate,
    deleteBet: deleteBet.mutate,
    updateLegResult: updateLegResult.mutate,
    isAdding: addBet.isPending,
    isUpdating: updateBet.isPending,
    isDeleting: deleteBet.isPending,
  };
}

import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { supabase } from '@/integrations/supabase/client';
import { useAuth } from './useAuth';
import { Bet, BetFormData, BetStats, BetResult } from '@/types/bet';
import { calculateProfit, calculateCLV } from '@/lib/odds';
import { useProfile } from './useProfile';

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
      return data as Bet[];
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

      const { error } = await supabase
        .from('bets')
        .insert({
          ...betData,
          user_id: user.id,
          profit,
        });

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

      const updateData = profit !== undefined ? { ...data, profit } : data;

      const { error } = await supabase
        .from('bets')
        .update(updateData)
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
    isAdding: addBet.isPending,
    isUpdating: updateBet.isPending,
    isDeleting: deleteBet.isPending,
  };
}

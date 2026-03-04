import { Bet } from '@/types/bet';
import { formatCurrency, formatPercent, formatOdds } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { 
  Target, 
  TrendingUp, 
  TrendingDown, 
  Layers,
  Trophy,
  BarChart3,
  Flame,
  Crown
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ParlayStatsProps {
  bets: Bet[];
  currency: string;
}

export function ParlayStats({ bets, currency }: ParlayStatsProps) {
  const { language } = useLanguage();
  
  const parlayBets = bets.filter(bet => bet.legs && Array.isArray(bet.legs) && bet.legs.length > 0);
  const singleBets = bets.filter(bet => !bet.legs || !Array.isArray(bet.legs) || bet.legs.length === 0);
  
  // Parlay stats
  const parlayWins = parlayBets.filter(b => b.result === 'WIN').length;
  const parlayLosses = parlayBets.filter(b => b.result === 'LOSS').length;
  const parlaySettled = parlayBets.filter(b => b.result !== 'PENDING');
  const parlayWinRate = parlaySettled.length > 0 ? (parlayWins / parlaySettled.length) * 100 : 0;
  const parlayProfit = parlayBets.reduce((sum, b) => sum + b.profit, 0);
  const parlayUnits = parlayBets.reduce((sum, b) => sum + b.units, 0);
  const parlayROI = parlayUnits > 0 ? (parlayProfit / parlayUnits) * 100 : 0;
  const avgParlayOdds = parlayBets.length > 0 
    ? parlayBets.reduce((sum, b) => sum + b.odds_taken, 0) / parlayBets.length 
    : 0;
  const avgLegsPerParlay = parlayBets.length > 0
    ? parlayBets.reduce((sum, b) => sum + (b.legs?.length || 0), 0) / parlayBets.length
    : 0;

  // Best & worst parlay
  const bestParlay = parlaySettled.length > 0 
    ? parlaySettled.reduce((best, b) => b.profit > best.profit ? b : best, parlaySettled[0])
    : null;
  const worstParlay = parlaySettled.length > 0
    ? parlaySettled.reduce((worst, b) => b.profit < worst.profit ? b : worst, parlaySettled[0])
    : null;

  // Win streak
  const sortedSettled = [...parlaySettled].sort((a, b) => new Date(a.bet_date).getTime() - new Date(b.bet_date).getTime());
  let currentStreak = 0;
  let maxStreak = 0;
  for (const bet of sortedSettled) {
    if (bet.result === 'WIN') {
      currentStreak++;
      maxStreak = Math.max(maxStreak, currentStreak);
    } else {
      currentStreak = 0;
    }
  }

  // Leg count distribution
  const legCounts: Record<number, { total: number; wins: number }> = {};
  parlayBets.forEach(b => {
    const count = b.legs?.length || 0;
    if (!legCounts[count]) legCounts[count] = { total: 0, wins: 0 };
    legCounts[count].total++;
    if (b.result === 'WIN') legCounts[count].wins++;
  });

  // Single bets stats for comparison
  const singleWins = singleBets.filter(b => b.result === 'WIN').length;
  const singleSettled = singleBets.filter(b => b.result !== 'PENDING');
  const singleWinRate = singleSettled.length > 0 ? (singleWins / singleSettled.length) * 100 : 0;
  const singleProfit = singleBets.reduce((sum, b) => sum + b.profit, 0);
  const singleUnits = singleBets.reduce((sum, b) => sum + b.units, 0);
  const singleROI = singleUnits > 0 ? (singleProfit / singleUnits) * 100 : 0;

  if (parlayBets.length === 0) {
    return (
      <Card className="border-dashed">
        <CardHeader>
          <CardTitle className="text-lg flex items-center gap-2">
            🎯 {language === 'fr' ? 'Statistiques Combinés' : 'Parlay Statistics'}
          </CardTitle>
        </CardHeader>
        <CardContent>
          <p className="text-muted-foreground text-center py-4">
            {language === 'fr' 
              ? 'Aucun pari combiné enregistré. Créez votre premier combiné !' 
              : 'No parlay bets recorded. Create your first parlay!'}
          </p>
        </CardContent>
      </Card>
    );
  }

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          🎯 {language === 'fr' ? 'Statistiques Combinés' : 'Parlay Statistics'}
          <Badge variant="secondary" className="ml-auto">
            {parlayBets.length} {language === 'fr' ? 'combinés' : 'parlays'}
          </Badge>
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {/* Main stats grid */}
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
          <div className="text-center p-3 bg-primary/5 rounded-lg">
            <Layers className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{parlayBets.length}</p>
            <p className="text-xs text-muted-foreground">
              {language === 'fr' ? 'Combinés joués' : 'Parlays played'}
            </p>
          </div>

          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <Target className="w-5 h-5 mx-auto mb-1 text-accent" />
            <p className="text-2xl font-bold">{parlayWinRate.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground">
              {language === 'fr' ? 'Taux de réussite' : 'Win rate'}
            </p>
          </div>

          <div className={cn(
            "text-center p-3 rounded-lg",
            parlayProfit >= 0 ? "bg-success/10" : "bg-destructive/10"
          )}>
            {parlayProfit >= 0 ? (
              <TrendingUp className="w-5 h-5 mx-auto mb-1 text-success" />
            ) : (
              <TrendingDown className="w-5 h-5 mx-auto mb-1 text-destructive" />
            )}
            <p className={cn(
              "text-2xl font-bold",
              parlayProfit >= 0 ? "text-success" : "text-destructive"
            )}>
              {formatCurrency(parlayProfit, currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              {language === 'fr' ? 'Profit combinés' : 'Parlay profit'}
            </p>
          </div>

          <div className={cn(
            "text-center p-3 rounded-lg",
            parlayROI >= 0 ? "bg-success/10" : "bg-destructive/10"
          )}>
            <BarChart3 className={cn(
              "w-5 h-5 mx-auto mb-1",
              parlayROI >= 0 ? "text-success" : "text-destructive"
            )} />
            <p className={cn(
              "text-2xl font-bold",
              parlayROI >= 0 ? "text-success" : "text-destructive"
            )}>
              {formatPercent(parlayROI)}
            </p>
            <p className="text-xs text-muted-foreground">
              ROI {language === 'fr' ? 'combinés' : 'parlays'}
            </p>
          </div>
        </div>

        {/* Details row */}
        <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="p-3 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {language === 'fr' ? 'Cote moy.' : 'Avg odds'}
              </span>
              <Badge variant="outline" className="font-mono">
                @{formatOdds(avgParlayOdds)}
              </Badge>
            </div>
          </div>

          <div className="p-3 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {language === 'fr' ? 'Legs / combiné' : 'Legs / parlay'}
              </span>
              <Badge variant="outline">
                ~{avgLegsPerParlay.toFixed(1)}
              </Badge>
            </div>
          </div>

          <div className="p-3 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                <Trophy className="w-3.5 h-3.5 inline mr-1 text-success" />
                {language === 'fr' ? 'Gagnés' : 'Won'}
              </span>
              <span className="font-bold text-success">{parlayWins}</span>
            </div>
          </div>

          <div className="p-3 border rounded-lg">
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                <Flame className="w-3.5 h-3.5 inline mr-1 text-warning" />
                {language === 'fr' ? 'Meilleure série' : 'Best streak'}
              </span>
              <span className="font-bold text-warning">{maxStreak}🔥</span>
            </div>
          </div>
        </div>

        {/* Best & worst parlay */}
        {bestParlay && (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="p-3 border rounded-lg border-success/30 bg-success/5">
              <div className="flex items-center gap-2 mb-2">
                <Crown className="w-4 h-4 text-success" />
                <span className="text-xs font-semibold uppercase tracking-wide text-success">
                  {language === 'fr' ? 'Meilleur combiné' : 'Best parlay'}
                </span>
              </div>
              <div className="flex items-center justify-between">
                <div className="text-sm truncate max-w-[60%]">
                  <span className="font-medium">{bestParlay.legs?.length || 0} legs</span>
                  <span className="text-muted-foreground ml-1">@{formatOdds(bestParlay.odds_taken)}</span>
                </div>
                <span className="font-bold text-success font-mono">
                  +{formatCurrency(bestParlay.profit, currency)}
                </span>
              </div>
            </div>

            {worstParlay && worstParlay.profit < 0 && (
              <div className="p-3 border rounded-lg border-destructive/30 bg-destructive/5">
                <div className="flex items-center gap-2 mb-2">
                  <TrendingDown className="w-4 h-4 text-destructive" />
                  <span className="text-xs font-semibold uppercase tracking-wide text-destructive">
                    {language === 'fr' ? 'Pire combiné' : 'Worst parlay'}
                  </span>
                </div>
                <div className="flex items-center justify-between">
                  <div className="text-sm truncate max-w-[60%]">
                    <span className="font-medium">{worstParlay.legs?.length || 0} legs</span>
                    <span className="text-muted-foreground ml-1">@{formatOdds(worstParlay.odds_taken)}</span>
                  </div>
                  <span className="font-bold text-destructive font-mono">
                    {formatCurrency(worstParlay.profit, currency)}
                  </span>
                </div>
              </div>
            )}
          </div>
        )}

        {/* Leg count distribution */}
        {Object.keys(legCounts).length > 1 && (
          <div className="pt-4 border-t">
            <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
              {language === 'fr' ? 'Performance par nombre de legs' : 'Performance by leg count'}
            </p>
            <div className="flex flex-wrap gap-2">
              {Object.entries(legCounts)
                .sort(([a], [b]) => Number(a) - Number(b))
                .map(([count, data]) => {
                  const winRate = data.total > 0 ? (data.wins / data.total) * 100 : 0;
                  return (
                    <div key={count} className="flex items-center gap-2 px-3 py-2 bg-muted/50 rounded-lg border">
                      <span className="text-sm font-medium">{count} legs</span>
                      <Badge variant="outline" className="text-[10px] h-5">
                        {data.total} {language === 'fr' ? 'paris' : 'bets'}
                      </Badge>
                      <Badge 
                        variant="outline" 
                        className={cn(
                          "text-[10px] h-5",
                          winRate > 50 ? "text-success border-success/30" : winRate > 0 ? "text-warning border-warning/30" : "text-destructive border-destructive/30"
                        )}
                      >
                        {winRate.toFixed(0)}% W
                      </Badge>
                    </div>
                  );
                })}
            </div>
          </div>
        )}

        {/* Comparison with singles */}
        <div className="pt-4 border-t">
          <p className="text-xs font-medium text-muted-foreground mb-3 uppercase tracking-wide">
            {language === 'fr' ? 'Comparaison Simples vs Combinés' : 'Singles vs Parlays Comparison'}
          </p>
          <div className="space-y-2">
            <div className="flex items-center justify-between text-sm">
              <span>{language === 'fr' ? 'Taux de réussite' : 'Win rate'}</span>
              <div className="flex items-center gap-4">
                <span className="text-muted-foreground">
                  🎲 {singleWinRate.toFixed(1)}%
                </span>
                <span className={cn(
                  "font-medium",
                  parlayWinRate > singleWinRate ? "text-success" : parlayWinRate < singleWinRate ? "text-destructive" : ""
                )}>
                  🎯 {parlayWinRate.toFixed(1)}%
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>ROI</span>
              <div className="flex items-center gap-4">
                <span className={cn(
                  "text-muted-foreground",
                  singleROI >= 0 ? "" : "text-destructive"
                )}>
                  🎲 {formatPercent(singleROI)}
                </span>
                <span className={cn(
                  "font-medium",
                  parlayROI >= 0 ? "text-success" : "text-destructive"
                )}>
                  🎯 {formatPercent(parlayROI)}
                </span>
              </div>
            </div>
            <div className="flex items-center justify-between text-sm">
              <span>{language === 'fr' ? 'Profit' : 'Profit'}</span>
              <div className="flex items-center gap-4">
                <span className={cn(
                  "text-muted-foreground",
                  singleProfit >= 0 ? "" : "text-destructive"
                )}>
                  🎲 {formatCurrency(singleProfit, currency)}
                </span>
                <span className={cn(
                  "font-medium",
                  parlayProfit >= 0 ? "text-success" : "text-destructive"
                )}>
                  🎯 {formatCurrency(parlayProfit, currency)}
                </span>
              </div>
            </div>
          </div>
          <p className="text-xs text-muted-foreground mt-2">
            🎲 = {language === 'fr' ? 'Paris simples' : 'Single bets'} ({singleBets.length}) • 
            🎯 = {language === 'fr' ? 'Combinés' : 'Parlays'} ({parlayBets.length})
          </p>
        </div>
      </CardContent>
    </Card>
  );
}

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
  BarChart3
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface ParlayStatsProps {
  bets: Bet[];
  currency: string;
}

export function ParlayStats({ bets, currency }: ParlayStatsProps) {
  const { language } = useLanguage();
  
  // Filter parlay bets (bets with legs)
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
          {/* Parlay count */}
          <div className="text-center p-3 bg-primary/5 rounded-lg">
            <Layers className="w-5 h-5 mx-auto mb-1 text-primary" />
            <p className="text-2xl font-bold">{parlayBets.length}</p>
            <p className="text-xs text-muted-foreground">
              {language === 'fr' ? 'Combinés joués' : 'Parlays played'}
            </p>
          </div>

          {/* Win rate */}
          <div className="text-center p-3 bg-muted/50 rounded-lg">
            <Target className="w-5 h-5 mx-auto mb-1 text-accent" />
            <p className="text-2xl font-bold">{parlayWinRate.toFixed(1)}%</p>
            <p className="text-xs text-muted-foreground">
              {language === 'fr' ? 'Taux de réussite' : 'Win rate'}
            </p>
          </div>

          {/* Profit */}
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

          {/* ROI */}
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

        {/* Additional details */}
        <div className="grid grid-cols-2 gap-4">
          <div className="p-3 border rounded-lg">
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">
                {language === 'fr' ? 'Cote moyenne' : 'Average odds'}
              </span>
              <Badge variant="outline" className="font-mono">
                @{formatOdds(avgParlayOdds)}
              </Badge>
            </div>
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
            <div className="flex items-center justify-between mb-2">
              <span className="text-sm text-muted-foreground">
                {language === 'fr' ? 'Gagnés' : 'Won'}
              </span>
              <div className="flex items-center gap-1">
                <Trophy className="w-4 h-4 text-success" />
                <span className="font-bold text-success">{parlayWins}</span>
              </div>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-sm text-muted-foreground">
                {language === 'fr' ? 'Perdus' : 'Lost'}
              </span>
              <span className="font-bold text-destructive">{parlayLosses}</span>
            </div>
          </div>
        </div>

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

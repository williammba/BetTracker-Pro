import { BetStats } from '@/types/bet';
import { formatCurrency, formatPercent, formatUnits } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { Card } from '@/components/ui/card';
import { 
  TrendingUp, 
  TrendingDown, 
  Target, 
  DollarSign, 
  BarChart3, 
  Trophy,
  MinusCircle,
  Clock
} from 'lucide-react';
import { cn } from '@/lib/utils';

interface StatsCardsProps {
  stats: BetStats;
  currency: string;
}

export function StatsCards({ stats, currency }: StatsCardsProps) {
  const { t } = useLanguage();
  const profitColor = stats.totalProfit >= 0 ? 'text-success' : 'text-destructive';
  const roiColor = stats.roi >= 0 ? 'text-success' : 'text-destructive';
  
  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      {/* Bankroll */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('bankroll')}</p>
            <p className={cn("text-2xl font-bold animate-number-up", profitColor)}>
              {formatCurrency(stats.currentBankroll, currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              Initial: {formatCurrency(stats.initialBankroll, currency)}
            </p>
          </div>
          <div className={cn("p-3 rounded-full", stats.totalProfit >= 0 ? 'bg-success/20' : 'bg-destructive/20')}>
            {stats.totalProfit >= 0 ? (
              <TrendingUp className="w-6 h-6 text-success" />
            ) : (
              <TrendingDown className="w-6 h-6 text-destructive" />
            )}
          </div>
        </div>
      </Card>

      {/* Profit */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('totalProfit')}</p>
            <p className={cn("text-2xl font-bold animate-number-up", profitColor)}>
              {formatCurrency(stats.totalProfit, currency)}
            </p>
            <p className="text-xs text-muted-foreground">
              {formatUnits(stats.totalProfit)} {t('units')}
            </p>
          </div>
          <div className={cn("p-3 rounded-full", stats.totalProfit >= 0 ? 'bg-success/20' : 'bg-destructive/20')}>
            <DollarSign className={cn("w-6 h-6", profitColor)} />
          </div>
        </div>
      </Card>

      {/* ROI / Yield */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('roiYield')}</p>
            <p className={cn("text-2xl font-bold animate-number-up", roiColor)}>
              {formatPercent(stats.roi)}
            </p>
            <p className="text-xs text-muted-foreground">
              {t('odds')}: {stats.avgOdds.toFixed(2)}
            </p>
          </div>
          <div className={cn("p-3 rounded-full", stats.roi >= 0 ? 'bg-success/20' : 'bg-destructive/20')}>
            <BarChart3 className={cn("w-6 h-6", roiColor)} />
          </div>
        </div>
      </Card>

      {/* Win Rate */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('winRate')}</p>
            <p className="text-2xl font-bold animate-number-up text-foreground">
              {stats.winRate.toFixed(1)}%
            </p>
            <p className="text-xs text-muted-foreground">
              {stats.totalBets} {t('bets')}
            </p>
          </div>
          <div className="p-3 rounded-full bg-accent/20">
            <Target className="w-6 h-6 text-accent" />
          </div>
        </div>
      </Card>

      {/* Wins */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('wins')}</p>
            <p className="text-2xl font-bold text-success animate-number-up">
              {stats.wins}
            </p>
          </div>
          <div className="p-3 rounded-full bg-success/20">
            <Trophy className="w-6 h-6 text-success" />
          </div>
        </div>
      </Card>

      {/* Losses */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('losses')}</p>
            <p className="text-2xl font-bold text-destructive animate-number-up">
              {stats.losses}
            </p>
          </div>
          <div className="p-3 rounded-full bg-destructive/20">
            <TrendingDown className="w-6 h-6 text-destructive" />
          </div>
        </div>
      </Card>

      {/* Push */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('pushes')}</p>
            <p className="text-2xl font-bold text-muted-foreground animate-number-up">
              {stats.pushes}
            </p>
          </div>
          <div className="p-3 rounded-full bg-muted">
            <MinusCircle className="w-6 h-6 text-muted-foreground" />
          </div>
        </div>
      </Card>

      {/* Pending */}
      <Card className="stat-card bg-card">
        <div className="flex items-center justify-between">
          <div>
            <p className="text-sm text-muted-foreground">{t('pending')}</p>
            <p className="text-2xl font-bold text-warning animate-number-up">
              {stats.pending}
            </p>
          </div>
          <div className="p-3 rounded-full bg-warning/20">
            <Clock className="w-6 h-6 text-warning" />
          </div>
        </div>
      </Card>
    </div>
  );
}

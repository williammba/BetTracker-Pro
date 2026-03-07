import { BetStats } from '@/types/bet';
import { formatCurrency, formatPercent, formatUnits } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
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

interface StatCardProps {
  label: string;
  value: string;
  subtitle?: string;
  icon: React.ReactNode;
  iconBgClass: string;
  valueClass?: string;
}

function StatCard({ label, value, subtitle, icon, iconBgClass, valueClass = 'text-foreground' }: StatCardProps) {
  return (
    <div className="group relative overflow-hidden rounded-xl border border-border/60 bg-card p-5 transition-all duration-300 hover:shadow-md hover:border-border">
      <div className="absolute top-0 left-0 right-0 h-[3px] gradient-primary opacity-0 group-hover:opacity-100 transition-opacity duration-300" />
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1 min-w-0">
          <p className="text-xs font-medium uppercase tracking-wider text-muted-foreground">{label}</p>
          <p className={cn("text-2xl font-bold tracking-tight animate-number-up", valueClass)}>
            {value}
          </p>
          {subtitle && (
            <p className="text-xs text-muted-foreground truncate">{subtitle}</p>
          )}
        </div>
        <div className={cn("flex-shrink-0 p-2.5 rounded-xl", iconBgClass)}>
          {icon}
        </div>
      </div>
    </div>
  );
}

export function StatsCards({ stats, currency }: StatsCardsProps) {
  const { t } = useLanguage();
  const profitColor = stats.totalProfit >= 0 ? 'text-success' : 'text-destructive';
  const roiColor = stats.roi >= 0 ? 'text-success' : 'text-destructive';
  
  return (
    <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
      <StatCard
        label={t('bankroll')}
        value={formatCurrency(stats.currentBankroll, currency)}
        subtitle={`Initial: ${formatCurrency(stats.initialBankroll, currency)}`}
        icon={stats.totalProfit >= 0 
          ? <TrendingUp className="w-5 h-5 text-success" /> 
          : <TrendingDown className="w-5 h-5 text-destructive" />}
        iconBgClass={stats.totalProfit >= 0 ? 'bg-success/10' : 'bg-destructive/10'}
        valueClass={profitColor}
      />

      <StatCard
        label={t('totalProfit')}
        value={formatCurrency(stats.totalProfit, currency)}
        subtitle={formatUnits(stats.totalProfit, currency)}
        icon={<DollarSign className={cn("w-5 h-5", profitColor)} />}
        iconBgClass={stats.totalProfit >= 0 ? 'bg-success/10' : 'bg-destructive/10'}
        valueClass={profitColor}
      />

      <StatCard
        label={t('roiYield')}
        value={formatPercent(stats.roi)}
        subtitle={`${t('odds')}: ${stats.avgOdds.toFixed(2)}`}
        icon={<BarChart3 className={cn("w-5 h-5", roiColor)} />}
        iconBgClass={stats.roi >= 0 ? 'bg-success/10' : 'bg-destructive/10'}
        valueClass={roiColor}
      />

      <StatCard
        label={t('winRate')}
        value={`${stats.winRate.toFixed(1)}%`}
        subtitle={`${stats.totalBets} ${t('bets')}`}
        icon={<Target className="w-5 h-5 text-accent" />}
        iconBgClass="bg-accent/10"
      />

      <StatCard
        label={t('wins')}
        value={`${stats.wins}`}
        icon={<Trophy className="w-5 h-5 text-success" />}
        iconBgClass="bg-success/10"
        valueClass="text-success"
      />

      <StatCard
        label={t('losses')}
        value={`${stats.losses}`}
        icon={<TrendingDown className="w-5 h-5 text-destructive" />}
        iconBgClass="bg-destructive/10"
        valueClass="text-destructive"
      />

      <StatCard
        label={t('pushes')}
        value={`${stats.pushes}`}
        icon={<MinusCircle className="w-5 h-5 text-muted-foreground" />}
        iconBgClass="bg-muted"
        valueClass="text-muted-foreground"
      />

      <StatCard
        label={t('pending')}
        value={`${stats.pending}`}
        icon={<Clock className="w-5 h-5 text-warning" />}
        iconBgClass="bg-warning/10"
        valueClass="text-warning"
      />
    </div>
  );
}

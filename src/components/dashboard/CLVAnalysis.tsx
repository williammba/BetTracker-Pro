import { BetStats } from '@/types/bet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/hooks/useLanguage';
import { TrendingUp, TrendingDown, Minus, Crosshair, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

interface CLVAnalysisProps {
  stats: BetStats;
}

export function CLVAnalysis({ stats }: CLVAnalysisProps) {
  const { t, language } = useLanguage();
  const totalWithCLV = stats.clvBeats + stats.clvBehind + stats.clvOnLine;
  
  const beatPercent = totalWithCLV > 0 ? (stats.clvBeats / totalWithCLV) * 100 : 0;
  const behindPercent = totalWithCLV > 0 ? (stats.clvBehind / totalWithCLV) * 100 : 0;
  const onLinePercent = totalWithCLV > 0 ? (stats.clvOnLine / totalWithCLV) * 100 : 0;

  const clvExplanation = language === 'fr' 
    ? "Le CLV mesure si vous obtenez de meilleures cotes que le marché à la clôture. Battre la ligne régulièrement indique un avantage à long terme."
    : "CLV measures whether you get better odds than the market at closing. Consistently beating the line indicates long-term edge.";

  const addClvMessage = language === 'fr'
    ? "Ajoutez des cotes de clôture à vos paris pour voir l'analyse CLV"
    : "Add closing odds to your bets to see CLV analysis";

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <Crosshair className="w-4 h-4 text-primary" />
          {t('clvAnalysis')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-5">
        {totalWithCLV === 0 ? (
          <div className="flex flex-col items-center justify-center py-8 text-center">
            <div className="p-3 rounded-full bg-muted mb-3">
              <Crosshair className="w-6 h-6 text-muted-foreground" />
            </div>
            <p className="text-sm text-muted-foreground max-w-[260px]">
              {addClvMessage}
            </p>
          </div>
        ) : (
          <>
            {/* CLV Summary - Compact Cards */}
            <div className="grid grid-cols-3 gap-3">
              <div className="text-center p-3 rounded-xl bg-success/5 border border-success/15">
                <TrendingUp className="w-4 h-4 text-success mx-auto mb-1.5" />
                <p className="text-xl font-bold text-success">{stats.clvBeats}</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-success/70 mt-0.5">{t('beatLine')}</p>
                <p className="text-xs text-muted-foreground">{beatPercent.toFixed(1)}%</p>
              </div>

              <div className="text-center p-3 rounded-xl bg-muted/50 border border-border/60">
                <Minus className="w-4 h-4 text-muted-foreground mx-auto mb-1.5" />
                <p className="text-xl font-bold text-foreground">{stats.clvOnLine}</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-muted-foreground mt-0.5">{t('onLine')}</p>
                <p className="text-xs text-muted-foreground">{onLinePercent.toFixed(1)}%</p>
              </div>

              <div className="text-center p-3 rounded-xl bg-destructive/5 border border-destructive/15">
                <TrendingDown className="w-4 h-4 text-destructive mx-auto mb-1.5" />
                <p className="text-xl font-bold text-destructive">{stats.clvBehind}</p>
                <p className="text-[10px] font-medium uppercase tracking-wider text-destructive/70 mt-0.5">{t('behindLine')}</p>
                <p className="text-xs text-muted-foreground">{behindPercent.toFixed(1)}%</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-1.5">
              <div className="flex justify-between text-[10px] font-medium uppercase tracking-wider text-muted-foreground">
                <span className="text-success">{t('beatLine')}</span>
                <span className="text-destructive">{t('behindLine')}</span>
              </div>
              <div className="h-2.5 rounded-full overflow-hidden flex bg-muted/50">
                <div 
                  className="h-full bg-success rounded-l-full transition-all duration-700" 
                  style={{ width: `${beatPercent}%` }}
                />
                <div 
                  className="h-full bg-muted-foreground/20 transition-all duration-700" 
                  style={{ width: `${onLinePercent}%` }}
                />
                <div 
                  className="h-full bg-destructive rounded-r-full transition-all duration-700" 
                  style={{ width: `${behindPercent}%` }}
                />
              </div>
            </div>

            {/* Explanation */}
            <div className="flex gap-2.5 text-xs text-muted-foreground bg-muted/30 rounded-lg p-3 border border-border/40">
              <Info className="w-3.5 h-3.5 flex-shrink-0 mt-0.5" />
              <p className="leading-relaxed">{clvExplanation}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

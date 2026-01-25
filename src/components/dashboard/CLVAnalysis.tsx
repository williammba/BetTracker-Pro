import { BetStats } from '@/types/bet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { useLanguage } from '@/hooks/useLanguage';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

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
    ? "Le Closing Line Value mesure si vous obtenez de meilleures cotes que le marché au moment de la clôture. Battre régulièrement la ligne de clôture est un indicateur fort d'un avantage à long terme."
    : "Closing Line Value measures whether you get better odds than the market at closing time. Consistently beating the closing line is a strong indicator of long-term edge.";

  const addClvMessage = language === 'fr'
    ? "Ajoutez des cotes de clôture à vos paris pour voir l'analyse CLV"
    : "Add closing odds to your bets to see CLV analysis";

  const whatIsCLV = language === 'fr' ? "Qu'est-ce que le CLV ?" : "What is CLV?";

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          🎯 {t('clvAnalysis')}
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-6">
        {totalWithCLV === 0 ? (
          <p className="text-muted-foreground text-center py-4">
            {addClvMessage}
          </p>
        ) : (
          <>
            {/* CLV Summary */}
            <div className="grid grid-cols-3 gap-4">
              <div className="text-center p-4 rounded-lg bg-success/10 border border-success/20">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <TrendingUp className="w-5 h-5 text-success" />
                  <span className="text-sm font-medium text-success">{t('beatLine')}</span>
                </div>
                <p className="text-2xl font-bold text-success">{stats.clvBeats}</p>
                <p className="text-xs text-muted-foreground">{beatPercent.toFixed(1)}%</p>
              </div>

              <div className="text-center p-4 rounded-lg bg-muted border border-border">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <Minus className="w-5 h-5 text-muted-foreground" />
                  <span className="text-sm font-medium text-muted-foreground">{t('onLine')}</span>
                </div>
                <p className="text-2xl font-bold text-foreground">{stats.clvOnLine}</p>
                <p className="text-xs text-muted-foreground">{onLinePercent.toFixed(1)}%</p>
              </div>

              <div className="text-center p-4 rounded-lg bg-destructive/10 border border-destructive/20">
                <div className="flex items-center justify-center gap-2 mb-2">
                  <TrendingDown className="w-5 h-5 text-destructive" />
                  <span className="text-sm font-medium text-destructive">{t('behindLine')}</span>
                </div>
                <p className="text-2xl font-bold text-destructive">{stats.clvBehind}</p>
                <p className="text-xs text-muted-foreground">{behindPercent.toFixed(1)}%</p>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="space-y-2">
              <div className="flex justify-between text-sm">
                <span className="text-success">{t('beatLine')}</span>
                <span className="text-destructive">{t('behindLine')}</span>
              </div>
              <div className="h-4 rounded-full overflow-hidden flex bg-muted">
                <div 
                  className="h-full bg-success transition-all duration-500" 
                  style={{ width: `${beatPercent}%` }}
                />
                <div 
                  className="h-full bg-muted-foreground/30 transition-all duration-500" 
                  style={{ width: `${onLinePercent}%` }}
                />
                <div 
                  className="h-full bg-destructive transition-all duration-500" 
                  style={{ width: `${behindPercent}%` }}
                />
              </div>
            </div>

            {/* Explanation */}
            <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-4">
              <p className="font-medium mb-2">💡 {whatIsCLV}</p>
              <p>{clvExplanation}</p>
            </div>
          </>
        )}
      </CardContent>
    </Card>
  );
}

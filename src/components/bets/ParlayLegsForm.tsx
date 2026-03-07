import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Badge } from '@/components/ui/badge';
import { SPORTS } from '@/types/bet';
import { useLanguage } from '@/hooks/useLanguage';
import { Plus, Trash2, Copy, TrendingUp } from 'lucide-react';
import { cn } from '@/lib/utils';

export interface ParlayLeg {
  id: string;
  match_name: string;
  sport: string;
  league: string;
  bet_type: string;
  selection: string;
  odds: number;
}

const SPORT_EXAMPLES: Record<string, { match: string; selection: string; betType: string }> = {
  baseball: { match: 'Yankees vs Red Sox', selection: 'Yankees ML', betType: 'Moneyline' },
  basketball: { match: 'Lakers vs Celtics', selection: 'Lakers -5.5', betType: 'Spread -5.5' },
  football: { match: 'Chiefs vs 49ers', selection: 'Over 45.5', betType: 'Over/Under 45.5' },
  hockey: { match: 'Canadiens vs Bruins', selection: 'Bruins ML', betType: 'Puck Line' },
  soccer: { match: 'PSG vs OM', selection: 'PSG Win', betType: '1X2' },
  tennis: { match: 'Nadal vs Djokovic', selection: 'Nadal +1.5 sets', betType: 'Handicap Sets' },
  mma: { match: 'Jones vs Miocic', selection: 'Jones by KO', betType: 'Method of Victory' },
  golf: { match: 'PGA Championship', selection: 'Scheffler Top 5', betType: 'Top 5 Finish' },
  esports: { match: 'T1 vs Gen.G', selection: 'T1 ML', betType: 'Map Winner' },
  other: { match: 'Event name', selection: 'Your pick', betType: 'Custom' },
};

interface ParlayLegsFormProps {
  legs: ParlayLeg[];
  onLegsChange: (legs: ParlayLeg[]) => void;
  maxLegs?: number;
  stake?: number;
  currency?: string;
}

export function ParlayLegsForm({ legs, onLegsChange, maxLegs = 10, stake, currency }: ParlayLegsFormProps) {
  const { t, language } = useLanguage();

  const createEmptyLeg = (): ParlayLeg => ({
    id: crypto.randomUUID(),
    match_name: '',
    sport: '',
    league: '',
    bet_type: '',
    selection: '',
    odds: 0,
  });

  const addLeg = () => {
    if (legs.length < maxLegs) {
      onLegsChange([...legs, createEmptyLeg()]);
    }
  };

  const removeLeg = (id: string) => {
    if (legs.length > 1) {
      onLegsChange(legs.filter(leg => leg.id !== id));
    }
  };

  const updateLeg = (id: string, field: keyof ParlayLeg, value: string | number) => {
    onLegsChange(
      legs.map(leg => {
        if (leg.id === id) {
          const updated = { ...leg, [field]: value };
          if (field === 'sport') updated.league = '';
          return updated;
        }
        return leg;
      })
    );
  };

  const duplicateLeg = (leg: ParlayLeg) => {
    if (legs.length < maxLegs) {
      onLegsChange([...legs, { ...leg, id: crypto.randomUUID() }]);
    }
  };

  const getExamples = (sport: string) => SPORT_EXAMPLES[sport] || { match: '', selection: '', betType: '' };

  const validLegs = legs.filter(l => l.odds > 0);
  const combinedOdds = validLegs.reduce((acc, leg) => acc * leg.odds, 1);
  const potentialPayout = stake && combinedOdds > 1 ? stake * combinedOdds : 0;
  const potentialProfit = stake && combinedOdds > 1 ? stake * (combinedOdds - 1) : 0;
  const impliedProbability = combinedOdds > 1 ? (1 / combinedOdds) * 100 : 0;

  return (
    <div className="space-y-3">
      {/* Header */}
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold text-foreground">
            {language === 'fr' ? 'Événements' : 'Legs'}
          </span>
          <Badge variant="secondary" className="text-[10px] h-5 font-mono">
            {legs.length}/{maxLegs}
          </Badge>
        </div>
        <div className="flex items-center gap-2">
          {combinedOdds > 1 && (
            <Badge className="bg-primary/10 text-primary border-primary/20 font-mono text-xs">
              <TrendingUp className="w-3 h-3 mr-1" />
              {combinedOdds.toFixed(2)}
            </Badge>
          )}
          {impliedProbability > 0 && (
            <Badge variant="outline" className="font-mono text-[10px] h-5 text-muted-foreground">
              {impliedProbability.toFixed(1)}%
            </Badge>
          )}
        </div>
      </div>

      {/* Payout summary */}
      {potentialPayout > 0 && (
        <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-success/10 border border-success/20 text-xs">
          <span className="text-muted-foreground">
            {language === 'fr' ? 'Gain:' : 'Payout:'}
            <span className="ml-1 font-bold text-success">{potentialPayout.toFixed(2)} {currency}</span>
          </span>
          <span className="text-muted-foreground">
            {language === 'fr' ? 'Profit:' : 'Profit:'}
            <span className="ml-1 font-bold text-success">+{potentialProfit.toFixed(2)} {currency}</span>
          </span>
        </div>
      )}

      {/* Legs */}
      <div className="space-y-2">
        {legs.map((leg, index) => {
          const examples = getExamples(leg.sport);
          const isComplete = leg.match_name && leg.selection && leg.odds > 0;

          return (
            <div
              key={leg.id}
              className={cn(
                "rounded-lg border p-3 transition-all duration-200",
                isComplete 
                  ? "border-success/25 bg-success/[0.03]" 
                  : "border-border/40 bg-muted/20"
              )}
            >
              {/* Leg header */}
              <div className="flex items-center justify-between mb-2.5">
                <div className="flex items-center gap-2">
                  <span className={cn(
                    "flex items-center justify-center w-6 h-6 rounded-md text-[10px] font-bold",
                    isComplete 
                      ? "bg-success/15 text-success" 
                      : "bg-muted text-muted-foreground"
                  )}>
                    {isComplete ? '✓' : index + 1}
                  </span>
                  <span className="text-xs font-medium text-muted-foreground">
                    {language === 'fr' ? `Événement ${index + 1}` : `Leg ${index + 1}`}
                  </span>
                </div>
                <div className="flex items-center gap-0.5">
                  {isComplete && legs.length < maxLegs && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => duplicateLeg(leg)}
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-foreground">
                      <Copy className="w-3 h-3" />
                    </Button>
                  )}
                  {legs.length > 1 && (
                    <Button type="button" variant="ghost" size="sm" onClick={() => removeLeg(leg.id)}
                      className="h-6 w-6 p-0 text-muted-foreground hover:text-destructive">
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  )}
                </div>
              </div>

              {/* Leg fields - compact 3-column layout */}
              <div className="grid grid-cols-2 md:grid-cols-3 gap-2">
                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('sport')}</Label>
                  <Select value={leg.sport} onValueChange={(v) => updateLeg(leg.id, 'sport', v)}>
                    <SelectTrigger className="h-8 text-xs bg-background/50 border-border/40">
                      <SelectValue placeholder={t('selectSport')} />
                    </SelectTrigger>
                    <SelectContent>
                      {SPORTS.map(sport => (
                        <SelectItem key={sport.value} value={sport.value}>{sport.label}</SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('matchTeams')}</Label>
                  <Input value={leg.match_name} onChange={(e) => updateLeg(leg.id, 'match_name', e.target.value)}
                    placeholder={examples.match || 'Team A vs B'} className="h-8 text-xs bg-background/50 border-border/40" />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('selection')}</Label>
                  <Input value={leg.selection} onChange={(e) => updateLeg(leg.id, 'selection', e.target.value)}
                    placeholder={examples.selection || 'Pick'} className="h-8 text-xs bg-background/50 border-border/40" />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('league')}</Label>
                  <Input value={leg.league} onChange={(e) => updateLeg(leg.id, 'league', e.target.value)}
                    placeholder="NBA, Ligue 1..." className="h-8 text-xs bg-background/50 border-border/40" />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('betType')}</Label>
                  <Input value={leg.bet_type} onChange={(e) => updateLeg(leg.id, 'bet_type', e.target.value)}
                    placeholder={examples.betType || 'ML'} className="h-8 text-xs bg-background/50 border-border/40" />
                </div>

                <div className="space-y-1">
                  <Label className="text-[10px] uppercase tracking-wider text-muted-foreground">{t('oddsTaken')}</Label>
                  <Input type="number" step="0.01" min="1.01" value={leg.odds || ''}
                    onChange={(e) => updateLeg(leg.id, 'odds', parseFloat(e.target.value) || 0)}
                    placeholder="1.90" className="h-8 text-xs bg-background/50 border-border/40 font-mono" />
                </div>
              </div>
            </div>
          );
        })}
      </div>

      {/* Add leg button */}
      {legs.length < maxLegs && (
        <Button type="button" variant="ghost" size="sm" onClick={addLeg}
          className="w-full h-8 text-xs border border-dashed border-primary/30 text-primary hover:bg-primary/5 hover:border-primary/50">
          <Plus className="w-3.5 h-3.5 mr-1.5" />
          {language === 'fr' ? 'Ajouter un événement' : 'Add leg'}
        </Button>
      )}
    </div>
  );
}

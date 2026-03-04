import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { SPORTS } from '@/types/bet';
import { useLanguage } from '@/hooks/useLanguage';
import { Plus, Trash2, GripVertical } from 'lucide-react';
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
          if (field === 'sport') {
            updated.league = '';
          }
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

  const getExamples = (sport: string) => {
    return SPORT_EXAMPLES[sport] || { match: '', selection: '', betType: '' };
  };

  const validLegs = legs.filter(l => l.odds > 0);
  const combinedOdds = validLegs.reduce((acc, leg) => acc * leg.odds, 1);
  const potentialPayout = stake && combinedOdds > 1 ? stake * combinedOdds : 0;
  const potentialProfit = stake && combinedOdds > 1 ? stake * (combinedOdds - 1) : 0;
  const impliedProbability = combinedOdds > 1 ? (1 / combinedOdds) * 100 : 0;

  return (
    <div className="space-y-4">
      {/* Header with stats */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <Label className="text-base font-semibold">
          {language === 'fr' ? 'Événements du combiné' : 'Parlay Legs'} ({legs.length}/{maxLegs})
        </Label>
        <div className="flex items-center gap-3 flex-wrap">
          {combinedOdds > 1 && (
            <Badge variant="outline" className="font-mono text-primary border-primary/30">
              {language === 'fr' ? 'Cote' : 'Odds'}: {combinedOdds.toFixed(2)}
            </Badge>
          )}
          {impliedProbability > 0 && (
            <Badge variant="outline" className="font-mono text-muted-foreground">
              {impliedProbability.toFixed(1)}% {language === 'fr' ? 'prob.' : 'prob.'}
            </Badge>
          )}
        </div>
      </div>

      {/* Potential payout bar */}
      {potentialPayout > 0 && (
        <div className="flex items-center justify-between p-3 rounded-lg bg-success/10 border border-success/20">
          <div className="text-sm">
            <span className="text-muted-foreground">{language === 'fr' ? 'Gain potentiel:' : 'Potential payout:'}</span>
            <span className="ml-2 font-bold text-success">
              {potentialPayout.toFixed(2)} {currency || 'EUR'}
            </span>
          </div>
          <div className="text-sm">
            <span className="text-muted-foreground">{language === 'fr' ? 'Profit:' : 'Profit:'}</span>
            <span className="ml-2 font-bold text-success">
              +{potentialProfit.toFixed(2)} {currency || 'EUR'}
            </span>
          </div>
        </div>
      )}

      {/* Legs */}
      <div className="space-y-3 relative">
        {/* Connector line */}
        {legs.length > 1 && (
          <div className="absolute left-5 top-8 bottom-8 w-0.5 bg-gradient-to-b from-primary/40 via-primary/20 to-primary/40 hidden md:block" />
        )}

        {legs.map((leg, index) => {
          const examples = getExamples(leg.sport);
          const isComplete = leg.match_name && leg.selection && leg.odds > 0;

          return (
            <Card key={leg.id} className={cn(
              "border transition-all",
              isComplete 
                ? "border-success/30 bg-success/5" 
                : "border-border/50 bg-muted/30"
            )}>
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <div className="flex items-center gap-2">
                    <div className={cn(
                      "flex items-center justify-center w-7 h-7 rounded-full text-xs font-bold",
                      isComplete 
                        ? "bg-success/20 text-success" 
                        : "bg-muted text-muted-foreground"
                    )}>
                      {index + 1}
                    </div>
                    <span className="text-sm font-medium text-muted-foreground">
                      {language === 'fr' ? `Événement ${index + 1}` : `Leg ${index + 1}`}
                    </span>
                    {isComplete && (
                      <Badge variant="outline" className="text-[10px] h-5 border-success/30 text-success">
                        ✓
                      </Badge>
                    )}
                  </div>
                  <div className="flex items-center gap-1">
                    {legs.length < maxLegs && isComplete && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => duplicateLeg(leg)}
                        className="h-7 px-2 text-xs text-muted-foreground hover:text-foreground"
                      >
                        {language === 'fr' ? 'Dupliquer' : 'Duplicate'}
                      </Button>
                    )}
                    {legs.length > 1 && (
                      <Button
                        type="button"
                        variant="ghost"
                        size="sm"
                        onClick={() => removeLeg(leg.id)}
                        className="h-7 w-7 p-0 text-destructive hover:text-destructive"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </Button>
                    )}
                  </div>
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  <div className="space-y-1">
                    <Label className="text-xs">{t('sport')}</Label>
                    <Select
                      value={leg.sport}
                      onValueChange={(value) => updateLeg(leg.id, 'sport', value)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder={t('selectSport')} />
                      </SelectTrigger>
                      <SelectContent>
                        {SPORTS.map(sport => (
                          <SelectItem key={sport.value} value={sport.value}>
                            {sport.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('league')}</Label>
                    <Input
                      value={leg.league}
                      onChange={(e) => updateLeg(leg.id, 'league', e.target.value)}
                      placeholder={language === 'fr' ? 'Ex: Ligue 1...' : 'Ex: NBA...'}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('betType')}</Label>
                    <Input
                      value={leg.bet_type}
                      onChange={(e) => updateLeg(leg.id, 'bet_type', e.target.value)}
                      placeholder={examples.betType || (language === 'fr' ? 'Ex: Moneyline...' : 'Ex: Moneyline...')}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('matchTeams')}</Label>
                    <Input
                      value={leg.match_name}
                      onChange={(e) => updateLeg(leg.id, 'match_name', e.target.value)}
                      placeholder={examples.match || t('matchPlaceholder')}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('selection')}</Label>
                    <Input
                      value={leg.selection}
                      onChange={(e) => updateLeg(leg.id, 'selection', e.target.value)}
                      placeholder={examples.selection || t('selectionPlaceholder')}
                      className="h-9"
                    />
                  </div>

                  <div className="space-y-1">
                    <Label className="text-xs">{t('oddsTaken')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      min="1.01"
                      value={leg.odds || ''}
                      onChange={(e) => updateLeg(leg.id, 'odds', parseFloat(e.target.value) || 0)}
                      placeholder="1.90"
                      className="h-9"
                    />
                  </div>
                </div>
              </CardContent>
            </Card>
          );
        })}
      </div>

      {legs.length < maxLegs && (
        <Button
          type="button"
          variant="outline"
          size="sm"
          onClick={addLeg}
          className="w-full border-dashed"
        >
          <Plus className="w-4 h-4 mr-2" />
          {language === 'fr' ? 'Ajouter un événement' : 'Add Leg'} ({legs.length}/{maxLegs})
        </Button>
      )}
    </div>
  );
}

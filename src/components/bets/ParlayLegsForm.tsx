import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Card, CardContent } from '@/components/ui/card';
import { SPORTS, BET_TYPES, LEAGUES } from '@/types/bet';
import { useLanguage } from '@/hooks/useLanguage';
import { Plus, Trash2 } from 'lucide-react';

export interface ParlayLeg {
  id: string;
  match_name: string;
  sport: string;
  league: string;
  bet_type: string;
  selection: string;
  odds: number;
}

const SPORT_EXAMPLES: Record<string, { match: string; selection: string }> = {
  baseball: { match: 'Yankees vs Red Sox', selection: 'Yankees ML' },
  basketball: { match: 'Lakers vs Celtics', selection: 'Lakers -5.5' },
  football: { match: 'Chiefs vs 49ers', selection: 'Over 45.5' },
  hockey: { match: 'Canadiens vs Bruins', selection: 'Bruins ML' },
  soccer: { match: 'PSG vs OM', selection: 'PSG Win' },
  tennis: { match: 'Nadal vs Djokovic', selection: 'Nadal +1.5 sets' },
  mma: { match: 'Jones vs Miocic', selection: 'Jones by KO' },
  golf: { match: 'PGA Championship', selection: 'Scheffler Top 5' },
  esports: { match: 'T1 vs Gen.G', selection: 'T1 ML' },
  other: { match: 'Event name', selection: 'Your pick' },
};

interface ParlayLegsFormProps {
  legs: ParlayLeg[];
  onLegsChange: (legs: ParlayLeg[]) => void;
  maxLegs?: number;
}

export function ParlayLegsForm({ legs, onLegsChange, maxLegs = 5 }: ParlayLegsFormProps) {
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
          // Reset league when sport changes
          if (field === 'sport') {
            updated.league = '';
          }
          return updated;
        }
        return leg;
      })
    );
  };

  const getLeagues = (sport: string) => {
    return sport ? LEAGUES[sport as keyof typeof LEAGUES] || [] : [];
  };

  const getExamples = (sport: string) => {
    return SPORT_EXAMPLES[sport] || { match: '', selection: '' };
  };

  const combinedOdds = legs.reduce((acc, leg) => {
    return leg.odds > 0 ? acc * leg.odds : acc;
  }, 1);

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <Label className="text-base font-semibold">
          {language === 'fr' ? 'Événements du combiné' : 'Parlay Legs'} ({legs.length}/{maxLegs})
        </Label>
        {combinedOdds > 1 && (
          <div className="text-sm font-medium text-primary">
            {language === 'fr' ? 'Cote combinée' : 'Combined Odds'}: {combinedOdds.toFixed(2)}
          </div>
        )}
      </div>

      <div className="space-y-3">
        {legs.map((leg, index) => {
          const examples = getExamples(leg.sport);
          const leagues = getLeagues(leg.sport);

          return (
            <Card key={leg.id} className="border border-border/50 bg-muted/30">
              <CardContent className="p-3">
                <div className="flex items-center justify-between mb-3">
                  <span className="text-sm font-medium text-muted-foreground">
                    {language === 'fr' ? `Événement ${index + 1}` : `Leg ${index + 1}`}
                  </span>
                  {legs.length > 1 && (
                    <Button
                      type="button"
                      variant="ghost"
                      size="sm"
                      onClick={() => removeLeg(leg.id)}
                      className="h-8 w-8 p-0 text-destructive hover:text-destructive"
                    >
                      <Trash2 className="w-4 h-4" />
                    </Button>
                  )}
                </div>

                <div className="grid grid-cols-2 md:grid-cols-3 gap-3">
                  {/* Sport */}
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

                  {/* League */}
                  <div className="space-y-1">
                    <Label className="text-xs">{t('league')}</Label>
                    <Select
                      value={leg.league}
                      onValueChange={(value) => updateLeg(leg.id, 'league', value)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder={t('selectLeague')} />
                      </SelectTrigger>
                      <SelectContent>
                        {leagues.map(league => (
                          <SelectItem key={league} value={league}>
                            {league}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Bet Type */}
                  <div className="space-y-1">
                    <Label className="text-xs">{t('betType')}</Label>
                    <Select
                      value={leg.bet_type}
                      onValueChange={(value) => updateLeg(leg.id, 'bet_type', value)}
                    >
                      <SelectTrigger className="h-9">
                        <SelectValue placeholder={t('selectBetType')} />
                      </SelectTrigger>
                      <SelectContent>
                        {BET_TYPES.filter(type => type.value !== 'PARLAY').map(type => (
                          <SelectItem key={type.value} value={type.value}>
                            {type.label}
                          </SelectItem>
                        ))}
                      </SelectContent>
                    </Select>
                  </div>

                  {/* Match */}
                  <div className="space-y-1">
                    <Label className="text-xs">{t('matchTeams')}</Label>
                    <Input
                      value={leg.match_name}
                      onChange={(e) => updateLeg(leg.id, 'match_name', e.target.value)}
                      placeholder={examples.match || t('matchPlaceholder')}
                      className="h-9"
                    />
                  </div>

                  {/* Selection */}
                  <div className="space-y-1">
                    <Label className="text-xs">{t('selection')}</Label>
                    <Input
                      value={leg.selection}
                      onChange={(e) => updateLeg(leg.id, 'selection', e.target.value)}
                      placeholder={examples.selection || t('selectionPlaceholder')}
                      className="h-9"
                    />
                  </div>

                  {/* Odds */}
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
          className="w-full"
        >
          <Plus className="w-4 h-4 mr-2" />
          {language === 'fr' ? 'Ajouter un événement' : 'Add Leg'}
        </Button>
      )}
    </div>
  );
}

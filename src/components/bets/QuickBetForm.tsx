import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { SPORTS, LEAGUES, BetFormData, BetResult, ParlayLegData } from '@/types/bet';
import { usToEu } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { useProfile } from '@/hooks/useProfile';
import { Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';
import { ParlayLegsForm, ParlayLeg } from './ParlayLegsForm';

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

const betSchema = z.object({
  bet_date: z.string().min(1, 'Date requise'),
  match_name: z.string().max(200).optional().or(z.literal('')),
  sport: z.string().optional().or(z.literal('')),
  league: z.string(),
  bet_type: z.string().min(1, 'Type requis'),
  selection: z.string().max(200).optional().or(z.literal('')),
  odds_taken: z.number().min(1.01, 'Cote minimum 1.01').optional(),
  units: z.number().min(0.01, 'Mise minimum 0.01'),
  odds_open: z.number().optional(),
  odds_close_book: z.number().optional(),
  odds_close_fair: z.number().optional(),
  result: z.enum(['WIN', 'LOSS', 'PUSH', 'PENDING']),
  notes: z.string().optional(),
});

interface QuickBetFormProps {
  onSubmit: (data: BetFormData) => void;
  isLoading?: boolean;
}

export function QuickBetForm({ onSubmit, isLoading }: QuickBetFormProps) {
  const { t, language } = useLanguage();
  const { profile } = useProfile();
  const [showAdvanced, setShowAdvanced] = useState(false);
  const [useUsOdds, setUseUsOdds] = useState(false);
  const [selectedSport, setSelectedSport] = useState('');
  const [isParlay, setIsParlay] = useState(false);
  const [parlayLegs, setParlayLegs] = useState<ParlayLeg[]>([{
    id: crypto.randomUUID(),
    match_name: '',
    sport: '',
    league: '',
    bet_type: '',
    selection: '',
    odds: 0,
  }]);

  const { register, handleSubmit, setValue, watch, reset, formState: { errors } } = useForm<BetFormData>({
    resolver: zodResolver(betSchema),
    defaultValues: {
      bet_date: new Date().toISOString().split('T')[0],
      result: 'PENDING',
      units: 1,
      league: '',
      notes: '',
    },
  });

  // Toggle parlay mode function
  const handleParlayToggle = (enabled: boolean) => {
    setIsParlay(enabled);
    if (enabled) {
      setValue('bet_type', language === 'fr' ? 'Combiné' : 'Parlay');
      if (parlayLegs.length === 0 || (parlayLegs.length === 1 && !parlayLegs[0].match_name)) {
        setParlayLegs([{
          id: crypto.randomUUID(),
          match_name: '',
          sport: '',
          league: '',
          bet_type: '',
          selection: '',
          odds: 0,
        }]);
      }
    } else {
      setValue('bet_type', '');
    }
  };

  // Calculate combined odds from parlay legs
  const combinedOdds = parlayLegs.reduce((acc, leg) => {
    return leg.odds > 0 ? acc * leg.odds : acc;
  }, 1);

  // Update odds_taken when parlay legs change
  useEffect(() => {
    if (isParlay && combinedOdds > 1) {
      setValue('odds_taken', parseFloat(combinedOdds.toFixed(2)));
    }
  }, [combinedOdds, isParlay, setValue]);

  const watchedSport = watch('sport');

  const handleOddsChange = (value: string, field: 'odds_taken' | 'odds_open' | 'odds_close_book' | 'odds_close_fair') => {
    const numValue = parseFloat(value);
    if (isNaN(numValue)) return;

    if (useUsOdds) {
      setValue(field, usToEu(numValue));
    } else {
      setValue(field, numValue);
    }
  };

  const onFormSubmit = (data: BetFormData) => {
    // For parlay bets, add the legs and create summary for main fields
    if (isParlay && parlayLegs.length > 0) {
      const validLegs = parlayLegs.filter(leg => leg.match_name && leg.selection && leg.odds > 0);
      if (validLegs.length === 0) {
        toast.error(language === 'fr' ? 'Ajoutez au moins un événement valide' : 'Add at least one valid leg');
        return;
      }
      
      // Create summary for main fields from first leg or combined info
      const sports = [...new Set(validLegs.map(l => l.sport))];
      const leagues = [...new Set(validLegs.map(l => l.league).filter(Boolean))];
      
      data.match_name = validLegs.map(l => l.match_name).join(' + ');
      data.sport = sports.length === 1 ? sports[0] : 'other';
      data.league = leagues.length === 1 ? leagues[0] : '';
      data.selection = validLegs.map(l => l.selection).join(' + ');
      data.legs = validLegs.map(leg => ({
        id: leg.id,
        match_name: leg.match_name,
        sport: leg.sport,
        league: leg.league,
        bet_type: leg.bet_type,
        selection: leg.selection,
        odds: leg.odds,
      }));
    }
    
    onSubmit(data);
    reset({
      bet_date: new Date().toISOString().split('T')[0],
      result: 'PENDING',
      units: 1,
      league: '',
      notes: '',
      match_name: '',
      sport: '',
      bet_type: '',
      selection: '',
      odds_taken: undefined,
    });
    
    // Reset parlay legs
    setParlayLegs([{
      id: crypto.randomUUID(),
      match_name: '',
      sport: '',
      league: '',
      bet_type: '',
      selection: '',
      odds: 0,
    }]);
    setIsParlay(false);
    
    const successMsg = language === 'fr' ? 'Pari ajouté avec succès !' : 'Bet added successfully!';
    toast.success(successMsg);
  };

  const leagues = selectedSport ? LEAGUES[selectedSport as keyof typeof LEAGUES] || [] : [];
  const sportExamples = SPORT_EXAMPLES[selectedSport] || { match: '', selection: '', betType: '' };

  return (
    <Card className="border-2 border-primary/20">
      <CardHeader className="pb-4">
        <CardTitle className="text-lg flex items-center gap-2">
          <Plus className="w-5 h-5 text-primary" />
          {t('addNewBet')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-4">
          {/* Parlay Toggle */}
          <div className="flex items-center justify-between p-3 rounded-lg bg-muted/50 border border-border/50">
            <div className="flex items-center gap-3">
              <span className="text-lg">🎯</span>
              <div>
                <Label htmlFor="parlay-toggle" className="font-medium cursor-pointer">
                  {language === 'fr' ? 'Pari Combiné' : 'Parlay Bet'}
                </Label>
                <p className="text-xs text-muted-foreground">
                  {language === 'fr' 
                    ? 'Combinez plusieurs événements en un seul pari' 
                    : 'Combine multiple events into one bet'}
                </p>
              </div>
            </div>
            <Switch
              id="parlay-toggle"
              checked={isParlay}
              onCheckedChange={handleParlayToggle}
            />
          </div>

          {/* Row 1: Date and Bet Type (always visible) */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label htmlFor="bet_date">{t('matchDate')}</Label>
              <Input
                id="bet_date"
                type="date"
                {...register('bet_date')}
                className={errors.bet_date ? 'border-destructive' : ''}
              />
            </div>

            <div className="space-y-2">
              <Label htmlFor="bet_type">{t('betType')}</Label>
              <Input
                id="bet_type"
                placeholder={sportExamples.betType || (language === 'fr' ? 'Ex: Moneyline, Spread...' : 'Ex: Moneyline, Spread...')}
                {...register('bet_type')}
                className={errors.bet_type ? 'border-destructive' : ''}
                disabled={isParlay}
              />
            </div>

            {!isParlay && (
              <div className="space-y-2">
                <Label>{t('sport')}</Label>
                <Select 
                  onValueChange={(value) => {
                    setValue('sport', value);
                    setSelectedSport(value);
                    setValue('league', '');
                  }}
                >
                  <SelectTrigger className={errors.sport ? 'border-destructive' : ''}>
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
            )}
          </div>

          {/* Parlay Legs Form - shown when PARLAY is selected */}
          {isParlay && (
            <div className="border border-primary/30 rounded-lg p-4 bg-primary/5">
              <ParlayLegsForm
                legs={parlayLegs}
                onLegsChange={setParlayLegs}
                maxLegs={10}
                stake={watch('units')}
                currency={profile?.currency || 'EUR'}
              />
            </div>
          )}

          {/* Row 2: Match details - only shown for non-parlay bets */}
          {!isParlay && (
            <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
              <div className="space-y-2">
                <Label htmlFor="match_name">{t('matchTeams')}</Label>
                <Input
                  id="match_name"
                  placeholder={sportExamples.match || t('matchPlaceholder')}
                  {...register('match_name')}
                  className={errors.match_name ? 'border-destructive' : ''}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="league">{t('league')}</Label>
                <Input
                  id="league"
                  placeholder={language === 'fr' ? 'Ex: Ligue 1, NBA...' : 'Ex: Premier League, NBA...'}
                  {...register('league')}
                />
              </div>

              <div className="space-y-2">
                <Label htmlFor="selection">{t('selection')}</Label>
                <Input
                  id="selection"
                  placeholder={sportExamples.selection || t('selectionPlaceholder')}
                  {...register('selection')}
                  className={errors.selection ? 'border-destructive' : ''}
                />
              </div>
            </div>
          )}

          {/* Row 3: Odds, Units, Result */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t('oddsTaken')}</Label>
                {!isParlay && (
                  <div className="flex items-center gap-2">
                    <span className="text-xs text-muted-foreground">US</span>
                    <Switch
                      checked={useUsOdds}
                      onCheckedChange={setUseUsOdds}
                    />
                  </div>
                )}
              </div>
              {isParlay ? (
                <div className="flex h-10 w-full items-center rounded-md border border-input bg-muted px-3 py-2 text-sm font-medium">
                  {combinedOdds > 1 ? combinedOdds.toFixed(2) : '-'}
                  <span className="ml-2 text-xs text-muted-foreground">
                    {language === 'fr' ? '(calculée)' : '(calculated)'}
                  </span>
                </div>
              ) : (
                <Input
                  type="number"
                  step="0.01"
                  placeholder={useUsOdds ? "-110 or +150" : "1.90"}
                  onChange={(e) => handleOddsChange(e.target.value, 'odds_taken')}
                  className={errors.odds_taken ? 'border-destructive' : ''}
                />
              )}
            </div>

            <div className="space-y-2">
              <Label htmlFor="units">
                {t('unitsBet')} ({profile?.currency === 'XAF' || profile?.currency === 'XOF' ? 'FCFA' : profile?.currency || 'EUR'})
              </Label>
              <Input
                id="units"
                type="number"
                step="0.1"
                {...register('units', { valueAsNumber: true })}
                className={errors.units ? 'border-destructive' : ''}
              />
            </div>

            <div className="space-y-2">
              <Label>{t('result')}</Label>
              <Select 
                defaultValue="PENDING"
                onValueChange={(value) => setValue('result', value as BetResult)}
              >
                <SelectTrigger>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="PENDING">⏳ {t('pending')}</SelectItem>
                  <SelectItem value="WIN">✅ {t('won')}</SelectItem>
                  <SelectItem value="LOSS">❌ {t('lost')}</SelectItem>
                  <SelectItem value="PUSH">➖ {t('push')}</SelectItem>
                </SelectContent>
              </Select>
            </div>

            <div className="flex items-end">
              <Button 
                type="submit" 
                className="w-full gradient-primary text-white"
                disabled={isLoading}
              >
                {isLoading ? t('adding') : t('addBet')}
              </Button>
            </div>
          </div>

          {/* Advanced Options */}
          <div>
            <Button
              type="button"
              variant="ghost"
              size="sm"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="text-muted-foreground"
            >
              {showAdvanced ? <ChevronUp className="w-4 h-4 mr-1" /> : <ChevronDown className="w-4 h-4 mr-1" />}
              {t('advancedClvOptions')}
            </Button>

            {showAdvanced && (
              <div className="mt-4 p-4 bg-muted/50 rounded-lg space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                  <div className="space-y-2">
                    <Label>{t('openingOdds')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-110" : "1.90"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_open')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('closingOddsBook')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-115" : "1.85"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_close_book')}
                    />
                  </div>
                  <div className="space-y-2">
                    <Label>{t('closingOddsFair')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-105" : "1.95"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_close_fair')}
                    />
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="notes">{t('notes')}</Label>
                  <Textarea
                    id="notes"
                    placeholder={t('notesPlaceholder')}
                    {...register('notes')}
                    className="h-20"
                  />
                </div>
              </div>
            )}
          </div>
        </form>
      </CardContent>
    </Card>
  );
}

import { useState, useEffect } from 'react';
import { useForm } from 'react-hook-form';
import { zodResolver } from '@hookform/resolvers/zod';
import { z } from 'zod';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Card, CardContent } from '@/components/ui/card';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Textarea } from '@/components/ui/textarea';
import { Switch } from '@/components/ui/switch';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { SPORTS, BetFormData, BetResult } from '@/types/bet';
import { usToEu } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { useProfile } from '@/hooks/useProfile';
import { Plus, ChevronDown, ChevronUp, Zap, TrendingUp, Calendar, Target, DollarSign, BarChart3 } from 'lucide-react';
import { toast } from 'sonner';
import { ParlayLegsForm, ParlayLeg } from './ParlayLegsForm';
import { cn } from '@/lib/utils';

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

  const combinedOdds = parlayLegs.reduce((acc, leg) => {
    return leg.odds > 0 ? acc * leg.odds : acc;
  }, 1);

  useEffect(() => {
    if (isParlay && combinedOdds > 1) {
      setValue('odds_taken', parseFloat(combinedOdds.toFixed(2)));
    }
  }, [combinedOdds, isParlay, setValue]);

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
    if (isParlay && parlayLegs.length > 0) {
      const validLegs = parlayLegs.filter(leg => leg.match_name && leg.selection && leg.odds > 0);
      if (validLegs.length === 0) {
        toast.error(language === 'fr' ? 'Ajoutez au moins un événement valide' : 'Add at least one valid leg');
        return;
      }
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
    toast.success(language === 'fr' ? 'Pari ajouté avec succès !' : 'Bet added successfully!');
  };

  const sportExamples = SPORT_EXAMPLES[selectedSport] || { match: '', selection: '', betType: '' };
  const currencyLabel = profile?.currency === 'XAF' || profile?.currency === 'XOF' ? 'FCFA' : profile?.currency || 'EUR';

  return (
    <Card className="relative overflow-hidden border-0 shadow-xl bg-card">
      {/* Top gradient accent */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gradient-to-r from-primary via-accent to-primary" />
      
      {/* Header */}
      <div className="px-6 pt-6 pb-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-xl gradient-primary shadow-lg">
              <Plus className="w-5 h-5 text-primary-foreground" />
            </div>
            <div>
              <h3 className="text-lg font-bold text-foreground tracking-tight">
                {t('addNewBet')}
              </h3>
              <p className="text-xs text-muted-foreground">
                {language === 'fr' ? 'Enregistrez votre nouveau pari' : 'Record your new bet'}
              </p>
            </div>
          </div>

          {/* Parlay Toggle - compact pill */}
          <div className={cn(
            "flex items-center gap-2.5 px-4 py-2 rounded-full border transition-all duration-300",
            isParlay 
              ? "bg-primary/10 border-primary/30 shadow-sm shadow-primary/10" 
              : "bg-muted/50 border-border/50 hover:border-border"
          )}>
            <Zap className={cn("w-4 h-4 transition-colors", isParlay ? "text-primary" : "text-muted-foreground")} />
            <Label htmlFor="parlay-toggle" className={cn(
              "text-sm font-medium cursor-pointer select-none transition-colors",
              isParlay ? "text-primary" : "text-muted-foreground"
            )}>
              {language === 'fr' ? 'Combiné' : 'Parlay'}
            </Label>
            <Switch
              id="parlay-toggle"
              checked={isParlay}
              onCheckedChange={handleParlayToggle}
              className="scale-90"
            />
          </div>
        </div>
      </div>

      <CardContent className="px-6 pb-6 pt-0">
        <form onSubmit={handleSubmit(onFormSubmit)} className="space-y-5">
          
          {/* Section 1: Essentials */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <Calendar className="w-3.5 h-3.5" />
              {language === 'fr' ? 'Informations' : 'Details'}
            </div>
            
            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              <div className="space-y-1.5">
                <Label htmlFor="bet_date" className="text-xs font-medium text-muted-foreground">
                  {t('matchDate')}
                </Label>
                <Input
                  id="bet_date"
                  type="date"
                  {...register('bet_date')}
                  className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.bet_date && 'border-destructive')}
                />
              </div>

              <div className="space-y-1.5">
                <Label htmlFor="bet_type" className="text-xs font-medium text-muted-foreground">
                  {t('betType')}
                </Label>
                <Input
                  id="bet_type"
                  placeholder={sportExamples.betType || 'Moneyline, Spread...'}
                  {...register('bet_type')}
                  className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.bet_type && 'border-destructive')}
                  disabled={isParlay}
                />
              </div>

              {!isParlay && (
                <>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">{t('sport')}</Label>
                    <Select 
                      onValueChange={(value) => {
                        setValue('sport', value);
                        setSelectedSport(value);
                        setValue('league', '');
                      }}
                    >
                      <SelectTrigger className={cn("h-9 text-sm bg-muted/30 border-border/50", errors.sport && 'border-destructive')}>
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

                  <div className="space-y-1.5">
                    <Label htmlFor="league" className="text-xs font-medium text-muted-foreground">{t('league')}</Label>
                    <Input
                      id="league"
                      placeholder={language === 'fr' ? 'Ligue 1, NBA...' : 'Premier League, NBA...'}
                      {...register('league')}
                      className="h-9 text-sm bg-muted/30 border-border/50 focus:bg-background"
                    />
                  </div>
                </>
              )}
            </div>
          </div>

          {/* Parlay Legs */}
          {isParlay && (
            <div className="rounded-xl border border-primary/20 bg-primary/[0.03] p-4">
              <ParlayLegsForm
                legs={parlayLegs}
                onLegsChange={setParlayLegs}
                maxLegs={10}
                stake={watch('units')}
                currency={profile?.currency || 'EUR'}
              />
            </div>
          )}

          {/* Section 2: Match & Selection (single bet only) */}
          {!isParlay && (
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
                <Target className="w-3.5 h-3.5" />
                {language === 'fr' ? 'Sélection' : 'Selection'}
              </div>
              
              <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                <div className="space-y-1.5">
                  <Label htmlFor="match_name" className="text-xs font-medium text-muted-foreground">
                    {t('matchTeams')}
                  </Label>
                  <Input
                    id="match_name"
                    placeholder={sportExamples.match || t('matchPlaceholder')}
                    {...register('match_name')}
                    className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.match_name && 'border-destructive')}
                  />
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="selection" className="text-xs font-medium text-muted-foreground">
                    {t('selection')}
                  </Label>
                  <Input
                    id="selection"
                    placeholder={sportExamples.selection || t('selectionPlaceholder')}
                    {...register('selection')}
                    className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.selection && 'border-destructive')}
                  />
                </div>
              </div>
            </div>
          )}

          {/* Section 3: Odds, Stake, Result */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-muted-foreground">
              <DollarSign className="w-3.5 h-3.5" />
              {language === 'fr' ? 'Mise & Résultat' : 'Stake & Result'}
            </div>

            <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
              {/* Odds */}
              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <Label className="text-xs font-medium text-muted-foreground">{t('oddsTaken')}</Label>
                  {!isParlay && (
                    <button
                      type="button"
                      onClick={() => setUseUsOdds(!useUsOdds)}
                      className={cn(
                        "text-[10px] font-bold px-1.5 py-0.5 rounded transition-colors",
                        useUsOdds 
                          ? "bg-accent/20 text-accent" 
                          : "bg-muted text-muted-foreground hover:text-foreground"
                      )}
                    >
                      {useUsOdds ? 'US' : 'EU'}
                    </button>
                  )}
                </div>
                {isParlay ? (
                  <div className="flex h-9 w-full items-center rounded-md border border-primary/20 bg-primary/5 px-3 text-sm font-semibold text-primary">
                    {combinedOdds > 1 ? combinedOdds.toFixed(2) : '—'}
                    <span className="ml-auto text-[10px] font-normal text-muted-foreground">
                      {language === 'fr' ? 'auto' : 'auto'}
                    </span>
                  </div>
                ) : (
                  <Input
                    type="number"
                    step="0.01"
                    placeholder={useUsOdds ? "-110 / +150" : "1.90"}
                    onChange={(e) => handleOddsChange(e.target.value, 'odds_taken')}
                    className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.odds_taken && 'border-destructive')}
                  />
                )}
              </div>

              {/* Stake */}
              <div className="space-y-1.5">
                <Label htmlFor="units" className="text-xs font-medium text-muted-foreground">
                  {t('unitsBet')} <span className="text-primary font-semibold">({currencyLabel})</span>
                </Label>
                <Input
                  id="units"
                  type="number"
                  step="0.1"
                  {...register('units', { valueAsNumber: true })}
                  className={cn("h-9 text-sm bg-muted/30 border-border/50 focus:bg-background", errors.units && 'border-destructive')}
                />
              </div>

              {/* Result */}
              <div className="space-y-1.5">
                <Label className="text-xs font-medium text-muted-foreground">{t('result')}</Label>
                <Select 
                  defaultValue="PENDING"
                  onValueChange={(value) => setValue('result', value as BetResult)}
                >
                  <SelectTrigger className="h-9 text-sm bg-muted/30 border-border/50">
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

              {/* Submit */}
              <div className="flex items-end">
                <Button 
                  type="submit" 
                  className="w-full h-9 gradient-primary text-primary-foreground font-semibold shadow-lg shadow-primary/20 hover:shadow-primary/30 transition-all"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <span className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-primary-foreground/30 border-t-primary-foreground rounded-full animate-spin" />
                      {t('adding')}
                    </span>
                  ) : (
                    <span className="flex items-center gap-1.5">
                      <Plus className="w-4 h-4" />
                      {t('addBet')}
                    </span>
                  )}
                </Button>
              </div>
            </div>
          </div>

          {/* Advanced Options */}
          <Separator className="bg-border/30" />
          
          <div>
            <button
              type="button"
              onClick={() => setShowAdvanced(!showAdvanced)}
              className="flex items-center gap-2 text-xs font-medium text-muted-foreground hover:text-foreground transition-colors group"
            >
              <BarChart3 className="w-3.5 h-3.5" />
              <span>{t('advancedClvOptions')}</span>
              {showAdvanced 
                ? <ChevronUp className="w-3.5 h-3.5 transition-transform" /> 
                : <ChevronDown className="w-3.5 h-3.5 transition-transform" />
              }
            </button>

            {showAdvanced && (
              <div className="mt-3 p-4 rounded-xl bg-muted/30 border border-border/30 space-y-4">
                <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">{t('openingOdds')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-110" : "1.90"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_open')}
                      className="h-9 text-sm bg-background border-border/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">{t('closingOddsBook')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-115" : "1.85"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_close_book')}
                      className="h-9 text-sm bg-background border-border/50"
                    />
                  </div>
                  <div className="space-y-1.5">
                    <Label className="text-xs font-medium text-muted-foreground">{t('closingOddsFair')}</Label>
                    <Input
                      type="number"
                      step="0.01"
                      placeholder={useUsOdds ? "-105" : "1.95"}
                      onChange={(e) => handleOddsChange(e.target.value, 'odds_close_fair')}
                      className="h-9 text-sm bg-background border-border/50"
                    />
                  </div>
                </div>

                <div className="space-y-1.5">
                  <Label htmlFor="notes" className="text-xs font-medium text-muted-foreground">{t('notes')}</Label>
                  <Textarea
                    id="notes"
                    placeholder={t('notesPlaceholder')}
                    {...register('notes')}
                    className="h-16 text-sm bg-background border-border/50 resize-none"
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

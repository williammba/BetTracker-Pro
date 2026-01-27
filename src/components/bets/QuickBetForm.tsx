import { useState } from 'react';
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
import { SPORTS, BET_TYPES, LEAGUES, BetFormData, BetResult } from '@/types/bet';
import { usToEu } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { useProfile } from '@/hooks/useProfile';
import { Plus, ChevronDown, ChevronUp } from 'lucide-react';
import { toast } from 'sonner';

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

const betSchema = z.object({
  bet_date: z.string().min(1, 'Date requise'),
  match_name: z.string().min(1, 'Match requis').max(200),
  sport: z.string().min(1, 'Sport requis'),
  league: z.string(),
  bet_type: z.string().min(1, 'Type requis'),
  selection: z.string().min(1, 'Sélection requise').max(200),
  odds_taken: z.number().min(1.01, 'Cote minimum 1.01'),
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
    const successMsg = language === 'fr' ? 'Pari ajouté avec succès !' : 'Bet added successfully!';
    toast.success(successMsg);
  };

  const leagues = selectedSport ? LEAGUES[selectedSport as keyof typeof LEAGUES] || [] : [];
  const sportExamples = SPORT_EXAMPLES[selectedSport] || { match: '', selection: '' };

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
          {/* Row 1: Date, Match, Sport */}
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
              <Label htmlFor="match_name">{t('matchTeams')}</Label>
              <Input
                id="match_name"
                placeholder={sportExamples.match || t('matchPlaceholder')}
                {...register('match_name')}
                className={errors.match_name ? 'border-destructive' : ''}
              />
            </div>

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
          </div>

          {/* Row 2: League, Type, Selection */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="space-y-2">
              <Label>{t('league')}</Label>
              <Select onValueChange={(value) => setValue('league', value)}>
                <SelectTrigger>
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

            <div className="space-y-2">
              <Label>{t('betType')}</Label>
              <Select onValueChange={(value) => setValue('bet_type', value)}>
                <SelectTrigger className={errors.bet_type ? 'border-destructive' : ''}>
                  <SelectValue placeholder={t('selectBetType')} />
                </SelectTrigger>
                <SelectContent>
                  {BET_TYPES.map(type => (
                    <SelectItem key={type.value} value={type.value}>
                      {type.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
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

          {/* Row 3: Odds, Units, Result */}
          <div className="grid grid-cols-1 md:grid-cols-4 gap-4">
            <div className="space-y-2">
              <div className="flex items-center justify-between">
                <Label>{t('oddsTaken')}</Label>
                <div className="flex items-center gap-2">
                  <span className="text-xs text-muted-foreground">US</span>
                  <Switch
                    checked={useUsOdds}
                    onCheckedChange={setUseUsOdds}
                  />
                </div>
              </div>
              <Input
                type="number"
                step="0.01"
                placeholder={useUsOdds ? "-110 or +150" : "1.90"}
                onChange={(e) => handleOddsChange(e.target.value, 'odds_taken')}
                className={errors.odds_taken ? 'border-destructive' : ''}
              />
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

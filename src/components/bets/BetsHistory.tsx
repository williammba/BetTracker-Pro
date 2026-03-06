import { useState } from 'react';
import { Bet, SPORTS, BetResult, LegResult } from '@/types/bet';
import { formatOdds, formatCurrency, formatUnits } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

import { Badge } from '@/components/ui/badge';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Search, Trash2, ArrowUpDown, Edit2, Mail, Loader2, ChevronDown, ChevronUp } from 'lucide-react';
import { Collapsible, CollapsibleContent, CollapsibleTrigger } from '@/components/ui/collapsible';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { cn } from '@/lib/utils';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';

interface BetsHistoryProps {
  bets: Bet[];
  currency: string;
  onUpdateBet: (params: { id: string; data: Partial<Bet> }) => void;
  onDeleteBet: (id: string) => void;
  onUpdateLegResult: (params: { betId: string; legIndex: number; legResult: LegResult }) => void;
}

type SortField = 'bet_date' | 'profit' | 'odds_taken' | 'units';
type SortOrder = 'asc' | 'desc';

export function BetsHistory({ bets, currency, onUpdateBet, onDeleteBet, onUpdateLegResult }: BetsHistoryProps) {
  const { t, language } = useLanguage();
  const { user } = useAuth();
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSport, setFilterSport] = useState<string>('all');
  const [filterResult, setFilterResult] = useState<string>('all');
  const [filterBetType, setFilterBetType] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('bet_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [isExporting, setIsExporting] = useState(false);
  const [expandedBets, setExpandedBets] = useState<Set<string>>(new Set());

  const toggleBetExpansion = (betId: string) => {
    setExpandedBets(prev => {
      const next = new Set(prev);
      if (next.has(betId)) {
        next.delete(betId);
      } else {
        next.add(betId);
      }
      return next;
    });
  };

  const hasLegs = (bet: Bet) => {
    return bet.legs && Array.isArray(bet.legs) && bet.legs.length > 0;
  };

  const getSportIcon = (sport: string) => {
    return SPORTS.find(s => s.value === sport)?.icon || '🏅';
  };

  const getResultBadge = (result: BetResult) => {
    switch (result) {
      case 'WIN':
        return <Badge className="bg-success text-success-foreground">✅ {t('won')}</Badge>;
      case 'LOSS':
        return <Badge variant="destructive">❌ {t('lost')}</Badge>;
      case 'PUSH':
        return <Badge variant="secondary">➖ {t('push')}</Badge>;
      case 'PENDING':
        return <Badge variant="outline" className="border-warning text-warning">⏳ {t('pending')}</Badge>;
    }
  };

  const handleSort = (field: SortField) => {
    if (sortField === field) {
      setSortOrder(sortOrder === 'asc' ? 'desc' : 'asc');
    } else {
      setSortField(field);
      setSortOrder('desc');
    }
  };

  const filteredBets = bets
    .filter(bet => {
      const matchesSearch = bet.match_name.toLowerCase().includes(searchTerm.toLowerCase()) ||
                           bet.selection.toLowerCase().includes(searchTerm.toLowerCase());
      const matchesSport = filterSport === 'all' || bet.sport === filterSport;
      const matchesResult = filterResult === 'all' || bet.result === filterResult;
      const isParlay = bet.legs && Array.isArray(bet.legs) && bet.legs.length > 0;
      const matchesBetType = filterBetType === 'all' || 
                             (filterBetType === 'parlay' && isParlay) || 
                             (filterBetType === 'single' && !isParlay);
      return matchesSearch && matchesSport && matchesResult && matchesBetType;
    })
    .sort((a, b) => {
      let comparison = 0;
      switch (sortField) {
        case 'bet_date':
          comparison = new Date(a.bet_date).getTime() - new Date(b.bet_date).getTime();
          break;
        case 'profit':
          comparison = a.profit - b.profit;
          break;
        case 'odds_taken':
          comparison = a.odds_taken - b.odds_taken;
          break;
        case 'units':
          comparison = a.units - b.units;
          break;
      }
      return sortOrder === 'asc' ? comparison : -comparison;
    });

  const handleQuickResult = (bet: Bet, result: BetResult) => {
    let profit = 0;
    if (result === 'WIN') {
      profit = bet.units * (bet.odds_taken - 1);
    } else if (result === 'LOSS') {
      profit = -bet.units;
    }
    onUpdateBet({ id: bet.id, data: { result, profit } });
  };

  const handleExportEmail = async () => {
    if (!user?.email) {
      toast.error(language === 'fr' ? 'Email utilisateur non trouvé' : 'User email not found');
      return;
    }

    if (bets.length === 0) {
      toast.error(language === 'fr' ? 'Aucun pari à exporter' : 'No bets to export');
      return;
    }

    setIsExporting(true);
    try {
      const { data, error } = await supabase.functions.invoke('send-history-email', {
        body: {
          email: user.email,
          bets: bets.map(bet => ({
            id: bet.id,
            bet_date: bet.bet_date,
            match_name: bet.match_name,
            sport: bet.sport,
            selection: bet.selection,
            odds_taken: bet.odds_taken,
            units: bet.units,
            result: bet.result,
            profit: bet.profit,
          })),
          currency,
          language,
        },
      });

      if (error) throw error;
      toast.success(t('exportSuccess'));
    } catch (error) {
      console.error('Export error:', error);
      toast.error(t('exportError'));
    } finally {
      setIsExporting(false);
    }
  };

  const displayedText = language === 'fr' 
    ? `${filteredBets.length} paris affichés sur ${bets.length} au total`
    : `${filteredBets.length} bets displayed out of ${bets.length} total`;

  return (
    <Card>
      <CardHeader className="flex flex-row items-center justify-between">
        <CardTitle className="text-lg flex items-center gap-2">
          📋 {t('betsHistory')}
        </CardTitle>
        <Button
          variant="outline"
          size="sm"
          onClick={handleExportEmail}
          disabled={isExporting || bets.length === 0}
          className="gap-2"
        >
          {isExporting ? (
            <>
              <Loader2 className="w-4 h-4 animate-spin" />
              {t('exporting')}
            </>
          ) : (
            <>
              <Mail className="w-4 h-4" />
              {t('exportEmail')}
            </>
          )}
        </Button>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder={t('searchBets')}
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={filterSport} onValueChange={setFilterSport}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder={t('sport')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allSports')}</SelectItem>
              {SPORTS.map(sport => (
                <SelectItem key={sport.value} value={sport.value}>
                  {sport.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterResult} onValueChange={setFilterResult}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder={t('result')} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{t('allResults')}</SelectItem>
              <SelectItem value="WIN">✅ {t('wins')}</SelectItem>
              <SelectItem value="LOSS">❌ {t('losses')}</SelectItem>
              <SelectItem value="PUSH">➖ {t('pushes')}</SelectItem>
              <SelectItem value="PENDING">⏳ {t('pending')}</SelectItem>
            </SelectContent>
          </Select>

          <Select value={filterBetType} onValueChange={setFilterBetType}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder={language === 'fr' ? 'Type' : 'Type'} />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">{language === 'fr' ? 'Tous les types' : 'All types'}</SelectItem>
              <SelectItem value="single">🎲 {language === 'fr' ? 'Paris simples' : 'Single bets'}</SelectItem>
              <SelectItem value="parlay">🎯 {language === 'fr' ? 'Combinés' : 'Parlays'}</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Sort controls */}
        <div className="flex items-center gap-2 flex-wrap">
          <span className="text-sm text-muted-foreground">{language === 'fr' ? 'Trier par:' : 'Sort by:'}</span>
          {([
            { field: 'bet_date' as SortField, label: t('date') },
            { field: 'profit' as SortField, label: t('profit') },
            { field: 'odds_taken' as SortField, label: t('odds') },
            { field: 'units' as SortField, label: t('units') },
          ]).map(({ field, label }) => (
            <Button
              key={field}
              variant={sortField === field ? 'default' : 'outline'}
              size="sm"
              className="h-7 text-xs gap-1"
              onClick={() => handleSort(field)}
            >
              {label}
              <ArrowUpDown className="w-3 h-3" />
            </Button>
          ))}
        </div>

        {/* Cards grid */}
        <div className="space-y-3">
          {filteredBets.length === 0 ? (
            <div className="text-center py-12 text-muted-foreground">
              {t('noBetsFound')}
            </div>
          ) : (
            filteredBets.map(bet => {
              const betHasLegs = hasLegs(bet);
              const isExpanded = expandedBets.has(bet.id);
              const legs = betHasLegs ? (bet.legs as Array<{ match_name: string; sport: string; league: string; bet_type: string; selection: string; odds: number; result?: LegResult }>) : [];

              return betHasLegs ? (
                /* ===== PARLAY CARD ===== */
                <Collapsible key={bet.id} open={isExpanded} onOpenChange={() => toggleBetExpansion(bet.id)}>
                  <div className="rounded-xl border-2 border-primary/20 bg-gradient-to-br from-primary/5 via-card to-card overflow-hidden shadow-sm hover:shadow-md transition-all">
                    {/* Parlay accent bar */}
                    <div className="h-1 bg-gradient-to-r from-primary via-accent to-primary" />
                    
                    <div className="p-4">
                      {/* Header row */}
                      <div className="flex items-start justify-between gap-3 mb-3">
                        <div className="flex items-center gap-2 flex-wrap">
                          <Badge className="bg-primary/15 text-primary border-primary/25 font-bold text-sm px-3 py-1">
                            🎯 {legs.length}x {language === 'fr' ? 'Combiné' : 'Parlay'}
                          </Badge>
                          {getResultBadge(bet.result)}
                          <span className="text-xs text-muted-foreground">
                            {new Date(bet.bet_date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
                          </span>
                        </div>
                        <div className="flex items-center gap-1">
                          {/* Quick result */}
                          <DropdownMenu>
                            <DropdownMenuTrigger asChild>
                              <Button variant="ghost" size="sm" className="h-7 w-7 p-0">
                                <Edit2 className="w-3.5 h-3.5 text-muted-foreground" />
                              </Button>
                            </DropdownMenuTrigger>
                            <DropdownMenuContent align="end">
                              <DropdownMenuItem onClick={() => handleQuickResult(bet, 'WIN')} className="text-success">✅ {t('won')}</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleQuickResult(bet, 'LOSS')} className="text-destructive">❌ {t('lost')}</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleQuickResult(bet, 'PUSH')}>➖ {t('push')}</DropdownMenuItem>
                              <DropdownMenuItem onClick={() => handleQuickResult(bet, 'PENDING')} className="text-warning">⏳ {t('pending')}</DropdownMenuItem>
                            </DropdownMenuContent>
                          </DropdownMenu>
                          <AlertDialog>
                            <AlertDialogTrigger asChild>
                              <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive">
                                <Trash2 className="w-3.5 h-3.5" />
                              </Button>
                            </AlertDialogTrigger>
                            <AlertDialogContent>
                              <AlertDialogHeader>
                                <AlertDialogTitle>{t('confirmDelete')}</AlertDialogTitle>
                                <AlertDialogDescription>{t('deleteWarning')}</AlertDialogDescription>
                              </AlertDialogHeader>
                              <AlertDialogFooter>
                                <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                                <AlertDialogAction onClick={() => onDeleteBet(bet.id)} className="bg-destructive text-destructive-foreground">{t('delete')}</AlertDialogAction>
                              </AlertDialogFooter>
                            </AlertDialogContent>
                          </AlertDialog>
                        </div>
                      </div>

                      {/* Parlay preview legs */}
                      <div className="flex flex-wrap gap-1.5 mb-3">
                        {legs.slice(0, 4).map((leg, idx) => {
                          const lr = leg.result || 'PENDING';
                          return (
                            <div key={idx} className={cn(
                              "flex items-center gap-1 rounded-md px-2 py-1 text-xs border",
                              lr === 'WIN' ? 'bg-success/10 border-success/30' : lr === 'LOSS' ? 'bg-destructive/10 border-destructive/30' : lr === 'PUSH' ? 'bg-secondary/10 border-secondary/30' : 'bg-muted/60 border-transparent'
                            )}>
                              <span>{lr === 'WIN' ? '✅' : lr === 'LOSS' ? '❌' : lr === 'PUSH' ? '➖' : (SPORTS.find(s => s.value === leg.sport)?.icon || '🏅')}</span>
                              <span className="font-medium truncate max-w-[100px]">{leg.selection}</span>
                              <span className="text-muted-foreground font-mono">@{formatOdds(leg.odds)}</span>
                            </div>
                          );
                        })}
                        {legs.length > 4 && (
                          <div className="flex items-center bg-muted/60 rounded-md px-2 py-1 text-xs text-muted-foreground">
                            +{legs.length - 4}
                          </div>
                        )}
                      </div>

                      {/* Stats row */}
                      <div className="flex items-center justify-between gap-4 flex-wrap">
                        <div className="flex items-center gap-4 text-sm">
                          <div className="flex flex-col items-center">
                            <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{language === 'fr' ? 'Cote' : 'Odds'}</span>
                            <span className="font-bold font-mono text-primary">{formatOdds(bet.odds_taken)}</span>
                          </div>
                          <div className="w-px h-8 bg-border" />
                          <div className="flex flex-col items-center">
                            <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{language === 'fr' ? 'Mise' : 'Stake'}</span>
                            <span className="font-semibold font-mono">{formatUnits(bet.units, currency)}</span>
                          </div>
                          <div className="w-px h-8 bg-border" />
                          <div className="flex flex-col items-center">
                            <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{t('profit')}</span>
                            <span className={cn("font-bold font-mono", bet.profit > 0 ? 'text-success' : bet.profit < 0 ? 'text-destructive' : '')}>
                              {formatUnits(bet.profit, currency)}
                            </span>
                          </div>
                        </div>
                        <CollapsibleTrigger asChild>
                          <Button variant="outline" size="sm" className="gap-1 text-xs h-7">
                            {isExpanded ? <ChevronUp className="w-3 h-3" /> : <ChevronDown className="w-3 h-3" />}
                            {language === 'fr' ? 'Détails' : 'Details'}
                          </Button>
                        </CollapsibleTrigger>
                      </div>
                    </div>

                    {/* Expanded parlay legs */}
                    <CollapsibleContent>
                      <div className="border-t border-primary/10 bg-muted/20 px-4 py-3">
                        <div className="relative">
                          {legs.length > 1 && (
                            <div className="absolute left-5 top-5 bottom-5 w-0.5 bg-gradient-to-b from-primary/30 via-primary/10 to-primary/30" />
                          )}
                          <div className="grid gap-2">
                            {legs.map((leg, index) => {
                              const legRes = leg.result || 'PENDING';
                              const legBorderColor = legRes === 'WIN' ? 'border-success/50 bg-success/5' : legRes === 'LOSS' ? 'border-destructive/50 bg-destructive/5' : legRes === 'PUSH' ? 'border-secondary/50 bg-secondary/5' : 'border-border/50';
                              
                              return (
                                <div key={index} className={cn("flex items-center gap-3 p-3 rounded-lg border shadow-sm relative transition-colors", legBorderColor)}>
                                  <div className="relative z-10 flex items-center justify-center w-8 h-8 rounded-full bg-primary/10 border-2 border-primary/20 shrink-0">
                                    <span className="text-xs font-bold text-primary">{index + 1}</span>
                                  </div>
                                  <div className="flex items-center justify-center w-7 h-7 rounded-md bg-muted text-base shrink-0">
                                    {SPORTS.find(s => s.value === leg.sport)?.icon || '🏅'}
                                  </div>
                                  <div className="flex-1 min-w-0">
                                    <div className="flex items-center gap-2 flex-wrap">
                                      <p className="font-semibold text-sm truncate">{leg.match_name}</p>
                                      {leg.league && <Badge variant="outline" className="text-[10px] h-4">{leg.league}</Badge>}
                                    </div>
                                    <p className="text-xs text-muted-foreground">{leg.bet_type}: <span className="text-foreground font-medium">{leg.selection}</span></p>
                                  </div>
                                  <Badge className="bg-primary/10 text-primary border-primary/20 font-mono text-xs shrink-0">
                                    @{formatOdds(leg.odds)}
                                  </Badge>
                                  {/* Leg result buttons */}
                                  <div className="flex items-center gap-1 shrink-0">
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onUpdateLegResult({ betId: bet.id, legIndex: index, legResult: 'WIN' }); }}
                                      className={cn(
                                        "w-7 h-7 rounded-md text-sm transition-all border",
                                        legRes === 'WIN' ? 'bg-success text-success-foreground border-success scale-110 shadow-md' : 'bg-muted/50 border-border/50 hover:bg-success/20 hover:border-success/50'
                                      )}
                                      title={language === 'fr' ? 'Gagné' : 'Won'}
                                    >✅</button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onUpdateLegResult({ betId: bet.id, legIndex: index, legResult: 'LOSS' }); }}
                                      className={cn(
                                        "w-7 h-7 rounded-md text-sm transition-all border",
                                        legRes === 'LOSS' ? 'bg-destructive text-destructive-foreground border-destructive scale-110 shadow-md' : 'bg-muted/50 border-border/50 hover:bg-destructive/20 hover:border-destructive/50'
                                      )}
                                      title={language === 'fr' ? 'Perdu' : 'Lost'}
                                    >❌</button>
                                    <button
                                      onClick={(e) => { e.stopPropagation(); onUpdateLegResult({ betId: bet.id, legIndex: index, legResult: 'PUSH' }); }}
                                      className={cn(
                                        "w-7 h-7 rounded-md text-sm transition-all border",
                                        legRes === 'PUSH' ? 'bg-secondary text-secondary-foreground border-secondary scale-110 shadow-md' : 'bg-muted/50 border-border/50 hover:bg-secondary/20 hover:border-secondary/50'
                                      )}
                                      title="Push"
                                    >➖</button>
                                    {legRes !== 'PENDING' && (
                                      <button
                                        onClick={(e) => { e.stopPropagation(); onUpdateLegResult({ betId: bet.id, legIndex: index, legResult: 'PENDING' }); }}
                                        className="w-7 h-7 rounded-md text-sm transition-all border bg-muted/50 border-border/50 hover:bg-warning/20 hover:border-warning/50"
                                        title={language === 'fr' ? 'Réinitialiser' : 'Reset'}
                                      >↩️</button>
                                    )}
                                  </div>
                                </div>
                              );
                            })}
                          </div>
                        </div>
                        {/* Parlay summary with live status */}
                        <div className="mt-3 pt-3 border-t border-border/30 space-y-2">
                          <div className="flex items-center justify-between text-xs text-muted-foreground">
                            <span>{language === 'fr' ? 'Progression:' : 'Progress:'} <strong>{legs.filter(l => l.result && l.result !== 'PENDING').length}/{legs.length}</strong> {language === 'fr' ? 'legs résolues' : 'legs settled'}</span>
                            <span>{language === 'fr' ? 'Cote ajustée:' : 'Adjusted odds:'} <strong className="text-primary font-mono">{formatOdds(legs.filter(l => l.result !== 'PUSH').reduce((acc, l) => acc * (l.odds || 1), 1))}</strong></span>
                          </div>
                          <div className="flex items-center justify-between text-xs">
                            <div className="flex gap-2">
                              <span className="text-success">✅ {legs.filter(l => l.result === 'WIN').length}</span>
                              <span className="text-destructive">❌ {legs.filter(l => l.result === 'LOSS').length}</span>
                              <span className="text-muted-foreground">➖ {legs.filter(l => l.result === 'PUSH').length}</span>
                              <span className="text-warning">⏳ {legs.filter(l => !l.result || l.result === 'PENDING').length}</span>
                            </div>
                            <span>{language === 'fr' ? 'Gain potentiel:' : 'Potential:'} <strong className="text-success font-mono">{formatCurrency(bet.units * legs.filter(l => l.result !== 'PUSH').reduce((acc, l) => acc * (l.odds || 1), 1), currency)}</strong></span>
                          </div>
                        </div>
                      </div>
                    </CollapsibleContent>
                  </div>
                </Collapsible>
              ) : (
                /* ===== SINGLE BET CARD ===== */
                <div key={bet.id} className="rounded-xl border bg-card overflow-hidden shadow-sm hover:shadow-md transition-all">
                  {/* Result accent bar */}
                  <div className={cn("h-1", 
                    bet.result === 'WIN' ? 'bg-success' : 
                    bet.result === 'LOSS' ? 'bg-destructive' : 
                    bet.result === 'PUSH' ? 'bg-secondary' : 'bg-warning'
                  )} />
                  
                  <div className="p-4">
                    <div className="flex items-start justify-between gap-3">
                      {/* Left: sport icon + info */}
                      <div className="flex items-start gap-3 flex-1 min-w-0">
                        <div className="flex items-center justify-center w-10 h-10 rounded-lg bg-muted text-xl shrink-0">
                          {getSportIcon(bet.sport)}
                        </div>
                        <div className="flex-1 min-w-0">
                          <div className="flex items-center gap-2 flex-wrap mb-0.5">
                            <p className="font-semibold text-sm truncate">{bet.match_name}</p>
                            {bet.league && <Badge variant="outline" className="text-[10px] h-4">{bet.league}</Badge>}
                          </div>
                          <p className="text-xs text-muted-foreground">
                            {bet.bet_type}: <span className="text-foreground font-medium">{bet.selection}</span>
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            {new Date(bet.bet_date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
                            {bet.notes && <span className="ml-2 italic">— {bet.notes}</span>}
                          </p>
                        </div>
                      </div>

                      {/* Right: result + actions */}
                      <div className="flex items-center gap-1 shrink-0">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" className="h-auto p-1 flex items-center gap-1">
                              {getResultBadge(bet.result)}
                              <Edit2 className="w-3 h-3 text-muted-foreground" />
                            </Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => handleQuickResult(bet, 'WIN')} className="text-success">✅ {t('won')}</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleQuickResult(bet, 'LOSS')} className="text-destructive">❌ {t('lost')}</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleQuickResult(bet, 'PUSH')}>➖ {t('push')}</DropdownMenuItem>
                            <DropdownMenuItem onClick={() => handleQuickResult(bet, 'PENDING')} className="text-warning">⏳ {t('pending')}</DropdownMenuItem>
                          </DropdownMenuContent>
                        </DropdownMenu>
                        <AlertDialog>
                          <AlertDialogTrigger asChild>
                            <Button size="sm" variant="ghost" className="h-7 w-7 p-0 text-destructive">
                              <Trash2 className="w-3.5 h-3.5" />
                            </Button>
                          </AlertDialogTrigger>
                          <AlertDialogContent>
                            <AlertDialogHeader>
                              <AlertDialogTitle>{t('confirmDelete')}</AlertDialogTitle>
                              <AlertDialogDescription>{t('deleteWarning')}</AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                              <AlertDialogAction onClick={() => onDeleteBet(bet.id)} className="bg-destructive text-destructive-foreground">{t('delete')}</AlertDialogAction>
                            </AlertDialogFooter>
                          </AlertDialogContent>
                        </AlertDialog>
                      </div>
                    </div>

                    {/* Stats row */}
                    <div className="flex items-center gap-4 mt-3 pt-3 border-t border-border/50">
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{language === 'fr' ? 'Cote' : 'Odds'}</span>
                        <span className="font-bold font-mono text-sm">{formatOdds(bet.odds_taken)}</span>
                      </div>
                      <div className="w-px h-8 bg-border" />
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{language === 'fr' ? 'Mise' : 'Stake'}</span>
                        <span className="font-semibold font-mono text-sm">{formatUnits(bet.units, currency)}</span>
                      </div>
                      <div className="w-px h-8 bg-border" />
                      <div className="flex flex-col">
                        <span className="text-[10px] uppercase text-muted-foreground tracking-wide">{t('profit')}</span>
                        <span className={cn("font-bold font-mono text-sm", bet.profit > 0 ? 'text-success' : bet.profit < 0 ? 'text-destructive' : '')}>
                          {formatUnits(bet.profit, currency)}
                        </span>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })
          )}
        </div>

        <p className="text-sm text-muted-foreground text-center">
          {displayedText}
        </p>
      </CardContent>
    </Card>
  );
}

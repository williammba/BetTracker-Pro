import { useState } from 'react';
import { Bet, SPORTS, BetResult } from '@/types/bet';
import { formatOdds, formatCurrency, formatUnits } from '@/lib/odds';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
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
}

type SortField = 'bet_date' | 'profit' | 'odds_taken' | 'units';
type SortOrder = 'asc' | 'desc';

export function BetsHistory({ bets, currency, onUpdateBet, onDeleteBet }: BetsHistoryProps) {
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

        {/* Table */}
        <div className="rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12">{t('sport')}</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary"
                    onClick={() => handleSort('bet_date')}
                  >
                    <div className="flex items-center gap-1">
                      {t('date')}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead>{t('match')}</TableHead>
                  <TableHead>{t('selection')}</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('odds_taken')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {t('odds')}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('units')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {t('units')}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead>{t('result')}</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('profit')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      {t('profit')}
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead className="text-right">Actions</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {filteredBets.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={9} className="text-center py-8 text-muted-foreground">
                      {t('noBetsFound')}
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBets.map(bet => {
                    const betHasLegs = hasLegs(bet);
                    const isExpanded = expandedBets.has(bet.id);
                    const legs = betHasLegs ? (bet.legs as Array<{ match_name: string; sport: string; league: string; bet_type: string; selection: string; odds: number }>) : [];

                    return (
                      <Collapsible key={bet.id} open={isExpanded} onOpenChange={() => betHasLegs && toggleBetExpansion(bet.id)}>
                        <TableRow className="hover:bg-muted/30">
                          <TableCell className="text-xl">
                            <div className="flex items-center gap-1">
                              {getSportIcon(bet.sport)}
                              {betHasLegs && (
                                <CollapsibleTrigger asChild>
                                  <Button variant="ghost" size="sm" className="h-6 w-6 p-0">
                                    {isExpanded ? (
                                      <ChevronUp className="w-4 h-4 text-muted-foreground" />
                                    ) : (
                                      <ChevronDown className="w-4 h-4 text-muted-foreground" />
                                    )}
                                  </Button>
                                </CollapsibleTrigger>
                              )}
                            </div>
                          </TableCell>
                          <TableCell className="text-sm">
                            {new Date(bet.bet_date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
                          </TableCell>
                          <TableCell className="font-medium max-w-[250px]">
                            {betHasLegs ? (
                              <div className="space-y-1">
                                <div className="flex items-center gap-2">
                                  <Badge className="bg-primary/20 text-primary border-primary/30 text-xs font-semibold">
                                    🎯 {legs.length}x {language === 'fr' ? 'Combiné' : 'Parlay'}
                                  </Badge>
                                </div>
                                {/* Mini preview of legs */}
                                <div className="flex flex-wrap gap-1">
                                  {legs.slice(0, 3).map((leg, idx) => (
                                    <span key={idx} className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                      {SPORTS.find(s => s.value === leg.sport)?.icon || '🏅'} {leg.match_name.split(' vs ')[0]?.substring(0, 8) || leg.match_name.substring(0, 8)}
                                    </span>
                                  ))}
                                  {legs.length > 3 && (
                                    <span className="text-xs text-muted-foreground bg-muted px-1.5 py-0.5 rounded">
                                      +{legs.length - 3}
                                    </span>
                                  )}
                                </div>
                              </div>
                            ) : (
                              <span className="truncate block">{bet.match_name}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-sm text-muted-foreground max-w-[150px]">
                            {betHasLegs ? (
                              <span className="text-xs italic truncate block">
                                {legs.map(l => l.selection).slice(0, 2).join(', ')}
                                {legs.length > 2 && '...'}
                              </span>
                            ) : (
                              <span className="truncate block">{bet.selection}</span>
                            )}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            {formatOdds(bet.odds_taken)}
                          </TableCell>
                          <TableCell className="text-right font-mono">
                            {bet.units.toFixed(2)} {currency === 'XAF' || currency === 'XOF' ? 'FCFA' : currency}
                          </TableCell>
                          <TableCell>
                            <DropdownMenu>
                              <DropdownMenuTrigger asChild>
                                <Button variant="ghost" className="h-8 px-2 flex items-center gap-1 hover:bg-muted">
                                  {getResultBadge(bet.result)}
                                  <Edit2 className="w-3 h-3 ml-1 text-muted-foreground" />
                                </Button>
                              </DropdownMenuTrigger>
                              <DropdownMenuContent align="start">
                                <DropdownMenuItem 
                                  onClick={() => handleQuickResult(bet, 'WIN')}
                                  className="text-success"
                                >
                                  ✅ {t('won')}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleQuickResult(bet, 'LOSS')}
                                  className="text-destructive"
                                >
                                  ❌ {t('lost')}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleQuickResult(bet, 'PUSH')}
                                >
                                  ➖ {t('push')}
                                </DropdownMenuItem>
                                <DropdownMenuItem 
                                  onClick={() => handleQuickResult(bet, 'PENDING')}
                                  className="text-warning"
                                >
                                  ⏳ {t('pending')}
                                </DropdownMenuItem>
                              </DropdownMenuContent>
                            </DropdownMenu>
                          </TableCell>
                          <TableCell className={cn(
                            "text-right font-mono font-medium",
                            bet.profit > 0 ? 'text-success' : bet.profit < 0 ? 'text-destructive' : ''
                          )}>
                            {formatUnits(bet.profit, currency)}
                          </TableCell>
                          <TableCell className="text-right">
                            <AlertDialog>
                              <AlertDialogTrigger asChild>
                                <Button size="sm" variant="ghost" className="h-8 w-8 p-0 text-destructive">
                                  <Trash2 className="w-4 h-4" />
                                </Button>
                              </AlertDialogTrigger>
                              <AlertDialogContent>
                                <AlertDialogHeader>
                                  <AlertDialogTitle>{t('confirmDelete')}</AlertDialogTitle>
                                  <AlertDialogDescription>
                                    {t('deleteWarning')}
                                  </AlertDialogDescription>
                                </AlertDialogHeader>
                                <AlertDialogFooter>
                                  <AlertDialogCancel>{t('cancel')}</AlertDialogCancel>
                                  <AlertDialogAction
                                    onClick={() => onDeleteBet(bet.id)}
                                    className="bg-destructive text-destructive-foreground"
                                  >
                                    {t('delete')}
                                  </AlertDialogAction>
                                </AlertDialogFooter>
                              </AlertDialogContent>
                            </AlertDialog>
                          </TableCell>
                        </TableRow>
                        
                        {/* Expanded legs details */}
                        {betHasLegs && (
                          <CollapsibleContent asChild>
                            <TableRow className="bg-gradient-to-r from-primary/5 to-transparent hover:from-primary/10">
                              <TableCell colSpan={9} className="p-0">
                                <div className="px-6 py-4">
                                  <div className="flex items-center gap-2 mb-3">
                                    <div className="h-px flex-1 bg-gradient-to-r from-primary/30 to-transparent"></div>
                                    <span className="text-xs font-semibold text-primary uppercase tracking-wide">
                                      {language === 'fr' ? 'Détails du combiné' : 'Parlay Breakdown'} — {legs.length} {language === 'fr' ? 'événements' : 'legs'}
                                    </span>
                                    <div className="h-px flex-1 bg-gradient-to-l from-primary/30 to-transparent"></div>
                                  </div>
                                  <div className="relative">
                                    {/* Visual connector line */}
                                    {legs.length > 1 && (
                                      <div className="absolute left-5 top-6 bottom-6 w-0.5 bg-gradient-to-b from-primary/30 via-primary/15 to-primary/30 hidden sm:block" />
                                    )}
                                    <div className="grid gap-2">
                                      {legs.map((leg, index) => (
                                        <div 
                                          key={index} 
                                          className="flex items-center gap-3 p-3 bg-card rounded-lg border border-border/50 shadow-sm hover:shadow-md transition-shadow relative"
                                        >
                                          {/* Step number */}
                                          <div className="relative z-10 flex items-center justify-center w-10 h-10 rounded-full bg-primary/10 border-2 border-primary/20 shrink-0">
                                            <span className="text-xs font-bold text-primary">{index + 1}</span>
                                          </div>
                                          {/* Sport icon */}
                                          <div className="flex items-center justify-center w-8 h-8 rounded-md bg-muted text-lg shrink-0">
                                            {SPORTS.find(s => s.value === leg.sport)?.icon || '🏅'}
                                          </div>
                                          <div className="flex-1 min-w-0">
                                            <div className="flex items-center gap-2 mb-0.5 flex-wrap">
                                              <p className="font-semibold truncate text-sm">{leg.match_name}</p>
                                              {leg.league && (
                                                <Badge variant="outline" className="text-[10px] h-5 shrink-0">
                                                  {leg.league}
                                                </Badge>
                                              )}
                                            </div>
                                            <div className="flex items-center gap-2 text-xs">
                                              {leg.bet_type && (
                                                <span className="text-muted-foreground">{leg.bet_type}:</span>
                                              )}
                                              <span className="font-medium text-foreground">{leg.selection}</span>
                                            </div>
                                          </div>
                                          <div className="text-right shrink-0">
                                            <Badge className="bg-primary/10 text-primary border-primary/20 font-mono text-sm">
                                              @{formatOdds(leg.odds)}
                                            </Badge>
                                          </div>
                                        </div>
                                      ))}
                                    </div>
                                  </div>
                                  {/* Footer with combined odds and potential payout */}
                                  <div className="mt-3 pt-3 border-t border-border/50 flex flex-wrap items-center justify-between gap-2">
                                    <div className="flex items-center gap-4 text-sm">
                                      <div>
                                        <span className="text-muted-foreground">{language === 'fr' ? 'Cote combinée:' : 'Combined odds:'}</span>
                                        <span className="ml-2 font-bold text-primary font-mono">
                                          @{formatOdds(legs.reduce((acc, leg) => acc * (leg.odds || 1), 1))}
                                        </span>
                                      </div>
                                      <div>
                                        <span className="text-muted-foreground">{language === 'fr' ? 'Mise:' : 'Stake:'}</span>
                                        <span className="ml-2 font-medium font-mono">
                                          {formatCurrency(bet.units, currency)}
                                        </span>
                                      </div>
                                    </div>
                                    <div className="text-sm">
                                      <span className="text-muted-foreground">{language === 'fr' ? 'Gain potentiel:' : 'Potential payout:'}</span>
                                      <span className="ml-2 font-bold text-success font-mono">
                                        {formatCurrency(bet.units * legs.reduce((acc, leg) => acc * (leg.odds || 1), 1), currency)}
                                      </span>
                                    </div>
                                  </div>
                                </div>
                              </TableCell>
                            </TableRow>
                          </CollapsibleContent>
                        )}
                      </Collapsible>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </div>
        </div>

        <p className="text-sm text-muted-foreground text-center">
          {displayedText}
        </p>
      </CardContent>
    </Card>
  );
}

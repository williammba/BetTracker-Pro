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
import { Search, Trash2, ArrowUpDown, Edit2, Mail, Loader2 } from 'lucide-react';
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
  const [sortField, setSortField] = useState<SortField>('bet_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');
  const [isExporting, setIsExporting] = useState(false);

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
      return matchesSearch && matchesSport && matchesResult;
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
                  filteredBets.map(bet => (
                    <TableRow key={bet.id} className="hover:bg-muted/30">
                      <TableCell className="text-xl">{getSportIcon(bet.sport)}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(bet.bet_date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US')}
                      </TableCell>
                      <TableCell className="font-medium max-w-[200px] truncate">
                        {bet.match_name}
                      </TableCell>
                      <TableCell className="text-sm text-muted-foreground">
                        {bet.selection}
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
                  ))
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

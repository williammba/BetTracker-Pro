import { useState } from 'react';
import { Bet, SPORTS, BetResult } from '@/types/bet';
import { formatOdds, formatCurrency, formatUnits } from '@/lib/odds';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription, AlertDialogFooter, AlertDialogHeader, AlertDialogTitle, AlertDialogTrigger } from '@/components/ui/alert-dialog';
import { Search, Filter, Trash2, Edit, Calendar, ArrowUpDown } from 'lucide-react';
import { cn } from '@/lib/utils';

interface BetsHistoryProps {
  bets: Bet[];
  currency: string;
  onUpdateBet: (params: { id: string; data: Partial<Bet> }) => void;
  onDeleteBet: (id: string) => void;
}

type SortField = 'bet_date' | 'profit' | 'odds_taken' | 'units';
type SortOrder = 'asc' | 'desc';

export function BetsHistory({ bets, currency, onUpdateBet, onDeleteBet }: BetsHistoryProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [filterSport, setFilterSport] = useState<string>('all');
  const [filterResult, setFilterResult] = useState<string>('all');
  const [sortField, setSortField] = useState<SortField>('bet_date');
  const [sortOrder, setSortOrder] = useState<SortOrder>('desc');

  const getSportIcon = (sport: string) => {
    return SPORTS.find(s => s.value === sport)?.icon || '🏅';
  };

  const getResultBadge = (result: BetResult) => {
    switch (result) {
      case 'WIN':
        return <Badge className="bg-success text-success-foreground">✅ Gagné</Badge>;
      case 'LOSS':
        return <Badge variant="destructive">❌ Perdu</Badge>;
      case 'PUSH':
        return <Badge variant="secondary">➖ Push</Badge>;
      case 'PENDING':
        return <Badge variant="outline" className="border-warning text-warning">⏳ En attente</Badge>;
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

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          📋 Historique des Paris
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        {/* Filters */}
        <div className="flex flex-col md:flex-row gap-4">
          <div className="relative flex-1">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-muted-foreground" />
            <Input
              placeholder="Rechercher un match..."
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              className="pl-9"
            />
          </div>

          <Select value={filterSport} onValueChange={setFilterSport}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder="Sport" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous sports</SelectItem>
              {SPORTS.map(sport => (
                <SelectItem key={sport.value} value={sport.value}>
                  {sport.label}
                </SelectItem>
              ))}
            </SelectContent>
          </Select>

          <Select value={filterResult} onValueChange={setFilterResult}>
            <SelectTrigger className="w-full md:w-40">
              <SelectValue placeholder="Résultat" />
            </SelectTrigger>
            <SelectContent>
              <SelectItem value="all">Tous</SelectItem>
              <SelectItem value="WIN">✅ Gagnés</SelectItem>
              <SelectItem value="LOSS">❌ Perdus</SelectItem>
              <SelectItem value="PUSH">➖ Push</SelectItem>
              <SelectItem value="PENDING">⏳ En attente</SelectItem>
            </SelectContent>
          </Select>
        </div>

        {/* Table */}
        <div className="rounded-lg border overflow-hidden">
          <div className="overflow-x-auto">
            <Table>
              <TableHeader>
                <TableRow className="bg-muted/50">
                  <TableHead className="w-12">Sport</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary"
                    onClick={() => handleSort('bet_date')}
                  >
                    <div className="flex items-center gap-1">
                      Date
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead>Match</TableHead>
                  <TableHead>Sélection</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('odds_taken')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Cote
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('units')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Unités
                      <ArrowUpDown className="w-3 h-3" />
                    </div>
                  </TableHead>
                  <TableHead>Résultat</TableHead>
                  <TableHead 
                    className="cursor-pointer hover:text-primary text-right"
                    onClick={() => handleSort('profit')}
                  >
                    <div className="flex items-center justify-end gap-1">
                      Profit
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
                      Aucun pari trouvé
                    </TableCell>
                  </TableRow>
                ) : (
                  filteredBets.map(bet => (
                    <TableRow key={bet.id} className="hover:bg-muted/30">
                      <TableCell className="text-xl">{getSportIcon(bet.sport)}</TableCell>
                      <TableCell className="text-sm">
                        {new Date(bet.bet_date).toLocaleDateString('fr-FR')}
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
                        {bet.units}u
                      </TableCell>
                      <TableCell>
                        {bet.result === 'PENDING' ? (
                          <div className="flex gap-1">
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-success hover:bg-success/20"
                              onClick={() => handleQuickResult(bet, 'WIN')}
                            >
                              ✅
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2 text-destructive hover:bg-destructive/20"
                              onClick={() => handleQuickResult(bet, 'LOSS')}
                            >
                              ❌
                            </Button>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="h-7 px-2"
                              onClick={() => handleQuickResult(bet, 'PUSH')}
                            >
                              ➖
                            </Button>
                          </div>
                        ) : (
                          getResultBadge(bet.result)
                        )}
                      </TableCell>
                      <TableCell className={cn(
                        "text-right font-mono font-medium",
                        bet.profit > 0 ? 'text-success' : bet.profit < 0 ? 'text-destructive' : ''
                      )}>
                        {formatUnits(bet.profit)}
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
                              <AlertDialogTitle>Supprimer ce pari ?</AlertDialogTitle>
                              <AlertDialogDescription>
                                Cette action est irréversible. Le pari sera définitivement supprimé.
                              </AlertDialogDescription>
                            </AlertDialogHeader>
                            <AlertDialogFooter>
                              <AlertDialogCancel>Annuler</AlertDialogCancel>
                              <AlertDialogAction
                                onClick={() => onDeleteBet(bet.id)}
                                className="bg-destructive text-destructive-foreground"
                              >
                                Supprimer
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
          {filteredBets.length} paris affichés sur {bets.length} au total
        </p>
      </CardContent>
    </Card>
  );
}

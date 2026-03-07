import { Bet } from '@/types/bet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { useMemo } from 'react';
import { SPORTS } from '@/types/bet';
import { useLanguage } from '@/hooks/useLanguage';
import { TrendingUp, PieChart as PieIcon, BarChart3 } from 'lucide-react';

interface BankrollChartProps {
  bets: Bet[];
  initialBankroll: number;
}

export function BankrollChart({ bets, initialBankroll }: BankrollChartProps) {
  const { t, language } = useLanguage();
  
  const chartData = useMemo(() => {
    const sortedBets = [...bets]
      .filter(b => b.result !== 'PENDING')
      .sort((a, b) => new Date(a.bet_date).getTime() - new Date(b.bet_date).getTime());
    
    let cumulative = initialBankroll;
    const startLabel = language === 'fr' ? 'Début' : 'Start';
    const data = [{ date: startLabel, bankroll: initialBankroll }];
    
    sortedBets.forEach(bet => {
      cumulative += bet.profit;
      data.push({
        date: new Date(bet.bet_date).toLocaleDateString(language === 'fr' ? 'fr-FR' : 'en-US', { day: '2-digit', month: '2-digit' }),
        bankroll: Number(cumulative.toFixed(2)),
      });
    });

    return data;
  }, [bets, initialBankroll, language]);

  const trend = chartData.length > 1 ? chartData[chartData.length - 1].bankroll - chartData[0].bankroll : 0;

  return (
    <Card className="col-span-2 overflow-hidden">
      <CardHeader className="pb-2">
        <div className="flex items-center justify-between">
          <CardTitle className="text-base font-semibold flex items-center gap-2">
            <TrendingUp className="w-4 h-4 text-primary" />
            {t('bankrollEvolution')}
          </CardTitle>
          <Badge variant={trend >= 0 ? 'default' : 'destructive'} className="text-xs font-mono">
            {trend >= 0 ? '+' : ''}{trend.toFixed(2)}
          </Badge>
        </div>
      </CardHeader>
      <CardContent className="pt-2">
        <ResponsiveContainer width="100%" height={280}>
          <LineChart data={chartData}>
            <defs>
              <linearGradient id="bankrollGradient" x1="0" y1="0" x2="0" y2="1">
                <stop offset="5%" stopColor="hsl(var(--primary))" stopOpacity={0.2}/>
                <stop offset="95%" stopColor="hsl(var(--primary))" stopOpacity={0}/>
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="date" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} width={60} />
            <Tooltip 
              formatter={(value: number) => [`${value.toFixed(2)}`, t('bankroll')]}
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '10px',
                boxShadow: '0 4px 12px hsl(var(--foreground) / 0.08)',
                fontSize: '13px',
              }}
            />
            <Line 
              type="monotone" 
              dataKey="bankroll" 
              stroke="hsl(var(--primary))" 
              strokeWidth={2.5}
              dot={false}
              activeDot={{ r: 5, fill: 'hsl(var(--primary))', stroke: 'hsl(var(--card))', strokeWidth: 2 }}
              fill="url(#bankrollGradient)"
            />
          </LineChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

interface SportsPieChartProps {
  bets: Bet[];
}

export function SportsPieChart({ bets }: SportsPieChartProps) {
  const { t } = useLanguage();
  
  const chartData = useMemo(() => {
    const sportCounts: Record<string, number> = {};
    bets.forEach(bet => {
      sportCounts[bet.sport] = (sportCounts[bet.sport] || 0) + 1;
    });

    return Object.entries(sportCounts).map(([sport, count]) => {
      const sportInfo = SPORTS.find(s => s.value === sport);
      return {
        name: sportInfo?.icon || '🏅',
        fullName: sportInfo?.label || sport,
        value: count,
      };
    });
  }, [bets]);

  const COLORS = [
    'hsl(var(--chart-1))',
    'hsl(var(--chart-2))',
    'hsl(var(--chart-3))',
    'hsl(var(--chart-4))',
    'hsl(var(--chart-5))',
  ];

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <PieIcon className="w-4 h-4 text-accent" />
          {t('distributionBySport')}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={55}
              outerRadius={80}
              paddingAngle={4}
              dataKey="value"
              strokeWidth={0}
              label={({ name, percent }) => `${name} ${(percent * 100).toFixed(0)}%`}
            >
              {chartData.map((_, index) => (
                <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
              ))}
            </Pie>
            <Tooltip 
              formatter={(value: number, _, props) => [value, props.payload.fullName]}
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '10px',
                boxShadow: '0 4px 12px hsl(var(--foreground) / 0.08)',
                fontSize: '13px',
              }}
            />
          </PieChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

interface BetTypeBarChartProps {
  bets: Bet[];
}

export function BetTypeBarChart({ bets }: BetTypeBarChartProps) {
  const { t } = useLanguage();
  
  const chartData = useMemo(() => {
    const typeStats: Record<string, { wins: number; losses: number; profit: number }> = {};
    
    bets.filter(b => b.result !== 'PENDING').forEach(bet => {
      if (!typeStats[bet.bet_type]) {
        typeStats[bet.bet_type] = { wins: 0, losses: 0, profit: 0 };
      }
      if (bet.result === 'WIN') typeStats[bet.bet_type].wins++;
      if (bet.result === 'LOSS') typeStats[bet.bet_type].losses++;
      typeStats[bet.bet_type].profit += bet.profit;
    });

    return Object.entries(typeStats).map(([type, stats]) => ({
      name: type,
      [t('wins')]: stats.wins,
      [t('losses')]: stats.losses,
      Profit: Number(stats.profit.toFixed(2)),
    }));
  }, [bets, t]);

  return (
    <Card className="overflow-hidden">
      <CardHeader className="pb-2">
        <CardTitle className="text-base font-semibold flex items-center gap-2">
          <BarChart3 className="w-4 h-4 text-secondary" />
          {t('performanceByType')}
        </CardTitle>
      </CardHeader>
      <CardContent className="pt-2">
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData} barGap={4}>
            <CartesianGrid strokeDasharray="3 3" stroke="hsl(var(--border))" opacity={0.4} />
            <XAxis dataKey="name" tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <YAxis tick={{ fontSize: 11, fill: 'hsl(var(--muted-foreground))' }} axisLine={false} tickLine={false} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '10px',
                boxShadow: '0 4px 12px hsl(var(--foreground) / 0.08)',
                fontSize: '13px',
              }}
            />
            <Legend wrapperStyle={{ fontSize: '12px' }} />
            <Bar dataKey={t('wins')} fill="hsl(var(--success))" radius={[6, 6, 0, 0]} />
            <Bar dataKey={t('losses')} fill="hsl(var(--destructive))" radius={[6, 6, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

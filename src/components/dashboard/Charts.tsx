import { Bet } from '@/types/bet';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { LineChart, Line, XAxis, YAxis, CartesianGrid, Tooltip, ResponsiveContainer, PieChart, Pie, Cell, BarChart, Bar, Legend } from 'recharts';
import { useMemo } from 'react';
import { SPORTS } from '@/types/bet';
import { useLanguage } from '@/hooks/useLanguage';

interface BankrollChartProps {
  bets: Bet[];
  initialBankroll: number;
}

export function BankrollChart({ bets, initialBankroll }: BankrollChartProps) {
  const { t, language } = useLanguage();
  
  const chartData = useMemo(() => {
    // Sort bets by date
    const sortedBets = [...bets]
      .filter(b => b.result !== 'PENDING')
      .sort((a, b) => new Date(a.bet_date).getTime() - new Date(b.bet_date).getTime());
    
    // Calculate cumulative bankroll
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

  return (
    <Card className="col-span-2">
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          📈 {t('bankrollEvolution')}
        </CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={300}>
          <LineChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis dataKey="date" tick={{ fontSize: 12 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip 
              formatter={(value: number) => [`${value.toFixed(2)}`, t('bankroll')]}
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
            />
            <Line 
              type="monotone" 
              dataKey="bankroll" 
              stroke="hsl(var(--primary))" 
              strokeWidth={3}
              dot={{ fill: 'hsl(var(--primary))', strokeWidth: 2, r: 4 }}
              activeDot={{ r: 6, fill: 'hsl(var(--primary))' }}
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">🏆 {t('distributionBySport')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <PieChart>
            <Pie
              data={chartData}
              cx="50%"
              cy="50%"
              innerRadius={60}
              outerRadius={80}
              paddingAngle={5}
              dataKey="value"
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
                borderRadius: '8px',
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
    <Card>
      <CardHeader>
        <CardTitle className="text-lg">📊 {t('performanceByType')}</CardTitle>
      </CardHeader>
      <CardContent>
        <ResponsiveContainer width="100%" height={250}>
          <BarChart data={chartData}>
            <CartesianGrid strokeDasharray="3 3" className="opacity-30" />
            <XAxis dataKey="name" tick={{ fontSize: 11 }} />
            <YAxis tick={{ fontSize: 12 }} />
            <Tooltip 
              contentStyle={{ 
                backgroundColor: 'hsl(var(--card))', 
                border: '1px solid hsl(var(--border))',
                borderRadius: '8px',
              }}
            />
            <Legend />
            <Bar dataKey={t('wins')} fill="hsl(var(--success))" radius={[4, 4, 0, 0]} />
            <Bar dataKey={t('losses')} fill="hsl(var(--destructive))" radius={[4, 4, 0, 0]} />
          </BarChart>
        </ResponsiveContainer>
      </CardContent>
    </Card>
  );
}

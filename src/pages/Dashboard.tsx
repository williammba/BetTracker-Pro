import { useState } from 'react';
import { useAuth } from '@/hooks/useAuth';
import { useProfile } from '@/hooks/useProfile';
import { useBets } from '@/hooks/useBets';
import { useLanguage } from '@/hooks/useLanguage';
import { useTheme } from 'next-themes';
import { Button } from '@/components/ui/button';
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs';
import { StatsCards } from '@/components/dashboard/StatsCards';
import { BankrollChart, SportsPieChart, BetTypeBarChart } from '@/components/dashboard/Charts';
import { CLVAnalysis } from '@/components/dashboard/CLVAnalysis';
import { ParlayStats } from '@/components/dashboard/ParlayStats';
import { QuickBetForm } from '@/components/bets/QuickBetForm';
import { BetsHistory } from '@/components/bets/BetsHistory';
import { SettingsPage } from '@/components/settings/SettingsPage';
import { Badge } from '@/components/ui/badge';
import { LogOut, LayoutDashboard, PlusCircle, List, Settings, Loader2, Moon, Sun, Activity } from 'lucide-react';

export default function Dashboard() {
  const { user, signOut } = useAuth();
  const { profile } = useProfile();
  const { bets, stats, isLoading, addBet, updateBet, deleteBet, updateLegResult, isAdding } = useBets();
  const { t } = useLanguage();
  const { theme, setTheme } = useTheme();
  const [activeTab, setActiveTab] = useState('dashboard');

  const currency = profile?.currency || 'EUR';

  const toggleTheme = () => {
    setTheme(theme === 'dark' ? 'light' : 'dark');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <div className="relative">
            <div className="w-16 h-16 rounded-full border-4 border-muted animate-pulse" />
            <Loader2 className="w-8 h-8 animate-spin text-primary absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2" />
          </div>
          <p className="text-sm text-muted-foreground font-medium animate-pulse">Loading...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Professional Header */}
      <header className="sticky top-0 z-50 border-b border-border/50 bg-card/90 backdrop-blur-xl pt-[env(safe-area-inset-top)]">
        <div className="container mx-auto px-4 md:px-6">
          <div className="flex items-center justify-between h-16">
            {/* Logo & Brand */}
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg gradient-primary">
                <Activity className="w-5 h-5 text-primary-foreground" />
              </div>
              <div className="hidden sm:block">
                <h1 className="text-lg font-bold tracking-tight text-foreground">
                  BetTracker <span className="text-primary">Pro</span>
                </h1>
              </div>
            </div>

            {/* Right Actions */}
            <div className="flex items-center gap-2">
              {stats.totalBets > 0 && (
                <Badge variant="outline" className="hidden md:flex gap-1.5 px-3 py-1 text-xs font-medium">
                  <span className="w-1.5 h-1.5 rounded-full bg-success animate-pulse" />
                  {stats.totalBets} {t('bets')}
                </Badge>
              )}
              <span className="text-xs text-muted-foreground hidden lg:block max-w-[200px] truncate">
                {user?.email}
              </span>
              <div className="h-6 w-px bg-border hidden md:block" />
              <Button
                variant="ghost"
                size="icon"
                onClick={toggleTheme}
                className="h-9 w-9 rounded-lg"
              >
                {theme === 'dark' ? (
                  <Sun className="w-4 h-4" />
                ) : (
                  <Moon className="w-4 h-4" />
                )}
              </Button>
              <Button variant="ghost" size="icon" onClick={signOut} className="h-9 w-9 rounded-lg text-muted-foreground hover:text-destructive">
                <LogOut className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 md:px-6 py-6 max-w-7xl">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-8">
          {/* Professional Tab Navigation */}
          <div className="flex items-center gap-4">
            <TabsList className="h-11 p-1 bg-muted/60 backdrop-blur-sm rounded-xl">
              <TabsTrigger value="dashboard" className="gap-2 rounded-lg px-4 data-[state=active]:bg-card data-[state=active]:shadow-sm">
                <LayoutDashboard className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">{t('dashboard')}</span>
              </TabsTrigger>
              <TabsTrigger value="new-bet" className="gap-2 rounded-lg px-4 data-[state=active]:bg-card data-[state=active]:shadow-sm">
                <PlusCircle className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">{t('newBet')}</span>
              </TabsTrigger>
              <TabsTrigger value="history" className="gap-2 rounded-lg px-4 data-[state=active]:bg-card data-[state=active]:shadow-sm">
                <List className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">{t('history')}</span>
              </TabsTrigger>
              <TabsTrigger value="settings" className="gap-2 rounded-lg px-4 data-[state=active]:bg-card data-[state=active]:shadow-sm">
                <Settings className="w-4 h-4" />
                <span className="hidden sm:inline text-sm">{t('settings')}</span>
              </TabsTrigger>
            </TabsList>
          </div>

          <TabsContent value="dashboard" className="space-y-8 animate-fade-in">
            {/* Stats Overview */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  {t('dashboard')}
                </h2>
                <div className="flex-1 h-px bg-border" />
              </div>
              <StatsCards stats={stats} currency={currency} />
            </section>

            {/* Charts Section */}
            <section>
              <div className="flex items-center gap-2 mb-4">
                <h2 className="text-sm font-semibold uppercase tracking-wider text-muted-foreground">
                  📊 Analytics
                </h2>
                <div className="flex-1 h-px bg-border" />
              </div>
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                <BankrollChart bets={bets} initialBankroll={stats.initialBankroll} />
                <SportsPieChart bets={bets} />
              </div>
            </section>

            {/* Performance Section */}
            <section>
              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                <BetTypeBarChart bets={bets} />
                <CLVAnalysis stats={stats} />
              </div>
            </section>

            {/* Parlay Section */}
            <section>
              <div className="grid grid-cols-1 gap-6">
                <ParlayStats bets={bets} currency={currency} />
              </div>
            </section>
          </TabsContent>

          <TabsContent value="new-bet" className="animate-fade-in">
            <QuickBetForm onSubmit={addBet} isLoading={isAdding} />
          </TabsContent>

          <TabsContent value="history" className="animate-fade-in">
            <BetsHistory 
              bets={bets} 
              currency={currency}
              onUpdateBet={updateBet}
              onDeleteBet={deleteBet}
              onUpdateLegResult={updateLegResult}
            />
          </TabsContent>

          <TabsContent value="settings" className="space-y-6 animate-fade-in">
            <SettingsPage />
          </TabsContent>
        </Tabs>
      </main>
    </div>
  );
}

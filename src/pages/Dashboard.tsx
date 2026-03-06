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
import { LogOut, LayoutDashboard, PlusCircle, List, Settings, Loader2, Moon, Sun } from 'lucide-react';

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
        <Loader2 className="w-8 h-8 animate-spin text-primary" />
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-background">
      {/* Header */}
      <header className="sticky top-0 z-50 border-b bg-card/80 backdrop-blur-lg pt-[env(safe-area-inset-top)]">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-xl md:text-2xl font-bold text-primary flex items-center gap-2">
            🎯 BetTracker Pro
          </h1>
          <div className="flex items-center gap-2 md:gap-4">
            <span className="text-sm text-muted-foreground hidden md:block">
              {user?.email}
            </span>
            <Button
              variant="ghost"
              size="icon"
              onClick={toggleTheme}
              className="h-9 w-9"
            >
              {theme === 'dark' ? (
                <Sun className="w-4 h-4" />
              ) : (
                <Moon className="w-4 h-4" />
              )}
            </Button>
            <Button variant="outline" size="sm" onClick={signOut}>
              <LogOut className="w-4 h-4 mr-2" />
              <span className="hidden md:inline">{t('logout')}</span>
            </Button>
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-6">
        <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-6">
          <TabsList className="grid w-full grid-cols-4 md:w-auto md:inline-grid">
            <TabsTrigger value="dashboard" className="gap-2">
              <LayoutDashboard className="w-4 h-4" />
              <span className="hidden md:inline">{t('dashboard')}</span>
            </TabsTrigger>
            <TabsTrigger value="new-bet" className="gap-2">
              <PlusCircle className="w-4 h-4" />
              <span className="hidden md:inline">{t('newBet')}</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="gap-2">
              <List className="w-4 h-4" />
              <span className="hidden md:inline">{t('history')}</span>
            </TabsTrigger>
            <TabsTrigger value="settings" className="gap-2">
              <Settings className="w-4 h-4" />
              <span className="hidden md:inline">{t('settings')}</span>
            </TabsTrigger>
          </TabsList>

          <TabsContent value="dashboard" className="space-y-6 animate-fade-in">
            <StatsCards stats={stats} currency={currency} />
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <BankrollChart bets={bets} initialBankroll={stats.initialBankroll} />
              <SportsPieChart bets={bets} />
            </div>
            <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
              <BetTypeBarChart bets={bets} />
              <CLVAnalysis stats={stats} />
            </div>
            <div className="grid grid-cols-1 gap-6">
              <ParlayStats bets={bets} currency={currency} />
            </div>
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

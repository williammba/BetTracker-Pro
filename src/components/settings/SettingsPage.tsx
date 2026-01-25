import { useState, useEffect } from 'react';
import { useProfile } from '@/hooks/useProfile';
import { useLanguage } from '@/hooks/useLanguage';
import { useTheme } from 'next-themes';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import { Button } from '@/components/ui/button';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Switch } from '@/components/ui/switch';
import { Settings, DollarSign, Globe, Calculator, Save, Loader2, Moon } from 'lucide-react';
import { toast } from 'sonner';

const CURRENCIES = [
  { value: 'EUR', label: '€ Euro (EUR)', symbol: '€' },
  { value: 'USD', label: '$ Dollar US (USD)', symbol: '$' },
  { value: 'GBP', label: '£ Livre Sterling (GBP)', symbol: '£' },
  { value: 'CAD', label: '$ Dollar Canadien (CAD)', symbol: 'C$' },
  { value: 'CHF', label: 'CHF Franc Suisse (CHF)', symbol: 'CHF' },
  { value: 'XAF', label: 'FCFA Franc CFA CEMAC (XAF)', symbol: 'FCFA' },
  { value: 'XOF', label: 'FCFA Franc CFA UEMOA (XOF)', symbol: 'CFA' },
];

const LANGUAGES = [
  { value: 'fr', label: '🇫🇷 Français' },
  { value: 'en', label: '🇬🇧 English' },
];

export function SettingsPage() {
  const { profile, updateProfile, isUpdating } = useProfile();
  const { t, language, setLanguage: setAppLanguage } = useLanguage();
  const { theme, setTheme } = useTheme();
  
  const [initialBankroll, setInitialBankroll] = useState<string>('');
  const [currency, setCurrency] = useState<string>('EUR');
  const [oddsFormat, setOddsFormat] = useState<string>('EU');
  const [selectedLanguage, setSelectedLanguage] = useState<string>('fr');

  useEffect(() => {
    if (profile) {
      setInitialBankroll(profile.initial_bankroll?.toString() || '1000');
      setCurrency(profile.currency || 'EUR');
      setOddsFormat(profile.preferred_odds_format || 'EU');
    }
    setSelectedLanguage(language);
  }, [profile, language]);

  const handleSave = () => {
    const bankrollValue = parseFloat(initialBankroll);
    
    if (isNaN(bankrollValue) || bankrollValue <= 0) {
      toast.error(t('invalidBankroll'));
      return;
    }

    updateProfile({
      initial_bankroll: bankrollValue,
      currency,
      preferred_odds_format: oddsFormat as 'EU' | 'US',
    });

    // Update app language
    setAppLanguage(selectedLanguage as 'fr' | 'en');
    
    toast.success(t('settingsSaved'));
  };

  const currencySymbol = CURRENCIES.find(c => c.value === currency)?.symbol || '€';

  const oddsFormats = [
    { value: 'EU', label: t('european'), example: '2.50' },
    { value: 'US', label: t('american'), example: '+150' },
  ];

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Settings className="w-5 h-5 text-primary" />
            {t('settingsTitle')}
          </CardTitle>
          <CardDescription>
            {t('settingsDescription')}
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Capital Initial */}
          <div className="space-y-2">
            <Label htmlFor="bankroll" className="flex items-center gap-2 text-sm font-medium">
              <DollarSign className="w-4 h-4 text-primary" />
              {t('initialCapital')}
            </Label>
            <div className="relative">
              <Input
                id="bankroll"
                type="number"
                min="0"
                step="0.01"
                value={initialBankroll}
                onChange={(e) => setInitialBankroll(e.target.value)}
                className="pr-12"
                placeholder="1000"
              />
              <span className="absolute right-3 top-1/2 -translate-y-1/2 text-muted-foreground font-medium">
                {currencySymbol}
              </span>
            </div>
            <p className="text-xs text-muted-foreground">
              {t('initialCapitalDescription')}
            </p>
          </div>

          {/* Devise */}
          <div className="space-y-2">
            <Label htmlFor="currency" className="flex items-center gap-2 text-sm font-medium">
              <Globe className="w-4 h-4 text-primary" />
              {t('currency')}
            </Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency">
                <SelectValue placeholder={t('selectCurrency')} />
              </SelectTrigger>
              <SelectContent>
                {CURRENCIES.map((curr) => (
                  <SelectItem key={curr.value} value={curr.value}>
                    {curr.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {t('currencyDescription')}
            </p>
          </div>

          {/* Format de cotes */}
          <div className="space-y-2">
            <Label htmlFor="odds-format" className="flex items-center gap-2 text-sm font-medium">
              <Calculator className="w-4 h-4 text-primary" />
              {t('oddsFormat')}
            </Label>
            <Select value={oddsFormat} onValueChange={setOddsFormat}>
              <SelectTrigger id="odds-format">
                <SelectValue placeholder={t('selectFormat')} />
              </SelectTrigger>
              <SelectContent>
                {oddsFormats.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    <span className="flex items-center gap-2">
                      {format.label}
                      <span className="text-muted-foreground text-xs">
                        ({t('example')}: {format.example})
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {t('oddsFormatDescription')}
            </p>
          </div>

          {/* Langue */}
          <div className="space-y-2">
            <Label htmlFor="language" className="flex items-center gap-2 text-sm font-medium">
              <Globe className="w-4 h-4 text-primary" />
              {t('language')}
            </Label>
            <Select value={selectedLanguage} onValueChange={setSelectedLanguage}>
              <SelectTrigger id="language">
                <SelectValue placeholder={t('selectLanguage')} />
              </SelectTrigger>
              <SelectContent>
                {LANGUAGES.map((lang) => (
                  <SelectItem key={lang.value} value={lang.value}>
                    {lang.label}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              {t('languageDescription')}
            </p>
          </div>

          {/* Mode Sombre */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="dark-mode" className="flex items-center gap-2 text-sm font-medium">
                <Moon className="w-4 h-4 text-primary" />
                {t('darkMode')}
              </Label>
              <Switch
                id="dark-mode"
                checked={theme === 'dark'}
                onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              {t('darkModeDescription')}
            </p>
          </div>

          {/* Bouton Sauvegarder */}
          <div className="pt-4 border-t border-border/50">
            <Button 
              onClick={handleSave} 
              disabled={isUpdating}
              className="w-full bg-primary hover:bg-primary/90"
            >
              {isUpdating ? (
                <>
                  <Loader2 className="w-4 h-4 mr-2 animate-spin" />
                  {t('saving')}
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  {t('saveSettings')}
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

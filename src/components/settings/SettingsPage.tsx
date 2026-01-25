import { useState, useEffect } from 'react';
import { useProfile } from '@/hooks/useProfile';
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

const ODDS_FORMATS = [
  { value: 'EU', label: 'Européen (Décimal)', example: '2.50' },
  { value: 'US', label: 'Américain', example: '+150' },
];

export function SettingsPage() {
  const { profile, updateProfile, isUpdating } = useProfile();
  const { theme, setTheme } = useTheme();
  
  const [initialBankroll, setInitialBankroll] = useState<string>('');
  const [currency, setCurrency] = useState<string>('EUR');
  const [oddsFormat, setOddsFormat] = useState<string>('EU');
  const [language, setLanguage] = useState<string>('fr');

  useEffect(() => {
    if (profile) {
      setInitialBankroll(profile.initial_bankroll?.toString() || '1000');
      setCurrency(profile.currency || 'EUR');
      setOddsFormat(profile.preferred_odds_format || 'EU');
    }
    // Load language from localStorage
    const savedLang = localStorage.getItem('app_language') || 'fr';
    setLanguage(savedLang);
  }, [profile]);

  const handleSave = () => {
    const bankrollValue = parseFloat(initialBankroll);
    
    if (isNaN(bankrollValue) || bankrollValue <= 0) {
      toast.error('Le capital initial doit être un nombre positif');
      return;
    }

    updateProfile({
      initial_bankroll: bankrollValue,
      currency,
      preferred_odds_format: oddsFormat as 'EU' | 'US',
    });

    // Save language to localStorage
    localStorage.setItem('app_language', language);
    
    toast.success('Paramètres sauvegardés avec succès !');
  };

  const currencySymbol = CURRENCIES.find(c => c.value === currency)?.symbol || '€';

  return (
    <div className="max-w-2xl mx-auto space-y-6">
      <Card className="border-border/50 bg-card/50 backdrop-blur-sm">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-xl">
            <Settings className="w-5 h-5 text-primary" />
            Paramètres
          </CardTitle>
          <CardDescription>
            Configurez votre application selon vos préférences
          </CardDescription>
        </CardHeader>
        <CardContent className="space-y-6">
          {/* Capital Initial */}
          <div className="space-y-2">
            <Label htmlFor="bankroll" className="flex items-center gap-2 text-sm font-medium">
              <DollarSign className="w-4 h-4 text-primary" />
              Capital Initial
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
              Montant de départ de votre bankroll pour le calcul des statistiques
            </p>
          </div>

          {/* Devise */}
          <div className="space-y-2">
            <Label htmlFor="currency" className="flex items-center gap-2 text-sm font-medium">
              <Globe className="w-4 h-4 text-primary" />
              Devise
            </Label>
            <Select value={currency} onValueChange={setCurrency}>
              <SelectTrigger id="currency">
                <SelectValue placeholder="Sélectionner une devise" />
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
              Devise utilisée pour afficher vos montants
            </p>
          </div>

          {/* Format de cotes */}
          <div className="space-y-2">
            <Label htmlFor="odds-format" className="flex items-center gap-2 text-sm font-medium">
              <Calculator className="w-4 h-4 text-primary" />
              Format des cotes
            </Label>
            <Select value={oddsFormat} onValueChange={setOddsFormat}>
              <SelectTrigger id="odds-format">
                <SelectValue placeholder="Sélectionner un format" />
              </SelectTrigger>
              <SelectContent>
                {ODDS_FORMATS.map((format) => (
                  <SelectItem key={format.value} value={format.value}>
                    <span className="flex items-center gap-2">
                      {format.label}
                      <span className="text-muted-foreground text-xs">
                        (ex: {format.example})
                      </span>
                    </span>
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
            <p className="text-xs text-muted-foreground">
              Format d'affichage des cotes dans l'application
            </p>
          </div>

          {/* Langue */}
          <div className="space-y-2">
            <Label htmlFor="language" className="flex items-center gap-2 text-sm font-medium">
              <Globe className="w-4 h-4 text-primary" />
              Langue
            </Label>
            <Select value={language} onValueChange={setLanguage}>
              <SelectTrigger id="language">
                <SelectValue placeholder="Sélectionner une langue" />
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
              Langue de l'interface utilisateur
            </p>
          </div>

          {/* Mode Sombre */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <Label htmlFor="dark-mode" className="flex items-center gap-2 text-sm font-medium">
                <Moon className="w-4 h-4 text-primary" />
                Mode Sombre
              </Label>
              <Switch
                id="dark-mode"
                checked={theme === 'dark'}
                onCheckedChange={(checked) => setTheme(checked ? 'dark' : 'light')}
              />
            </div>
            <p className="text-xs text-muted-foreground">
              Activer le thème sombre pour réduire la fatigue oculaire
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
                  Sauvegarde...
                </>
              ) : (
                <>
                  <Save className="w-4 h-4 mr-2" />
                  Sauvegarder les paramètres
                </>
              )}
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

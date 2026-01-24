import { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { euToUs, usToEu, euToProb } from '@/lib/odds';
import { ArrowRightLeft, Calculator } from 'lucide-react';

export function OddsConverter() {
  const [euOdds, setEuOdds] = useState<string>('');
  const [usOdds, setUsOdds] = useState<string>('');
  const [probability, setProbability] = useState<string>('');

  const handleEuChange = (value: string) => {
    setEuOdds(value);
    const num = parseFloat(value);
    if (!isNaN(num) && num >= 1.01) {
      const us = euToUs(num);
      setUsOdds(us > 0 ? `+${us}` : `${us}`);
      setProbability((euToProb(num) * 100).toFixed(2));
    } else {
      setUsOdds('');
      setProbability('');
    }
  };

  const handleUsChange = (value: string) => {
    setUsOdds(value);
    const num = parseFloat(value);
    if (!isNaN(num) && num !== 0) {
      const eu = usToEu(num);
      setEuOdds(eu.toFixed(2));
      setProbability((euToProb(eu) * 100).toFixed(2));
    } else {
      setEuOdds('');
      setProbability('');
    }
  };

  return (
    <Card>
      <CardHeader>
        <CardTitle className="text-lg flex items-center gap-2">
          <ArrowRightLeft className="w-5 h-5 text-primary" />
          Convertisseur de Cotes
        </CardTitle>
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
          <div className="space-y-2">
            <Label htmlFor="eu-odds" className="flex items-center gap-2">
              🇪🇺 Cotes Européennes (Décimal)
            </Label>
            <Input
              id="eu-odds"
              type="number"
              step="0.01"
              min="1.01"
              placeholder="Ex: 2.50"
              value={euOdds}
              onChange={(e) => handleEuChange(e.target.value)}
            />
          </div>

          <div className="flex justify-center py-2">
            <ArrowRightLeft className="w-6 h-6 text-muted-foreground" />
          </div>

          <div className="space-y-2">
            <Label htmlFor="us-odds" className="flex items-center gap-2">
              🇺🇸 Cotes Américaines
            </Label>
            <Input
              id="us-odds"
              type="number"
              placeholder="Ex: +150 ou -110"
              value={usOdds}
              onChange={(e) => handleUsChange(e.target.value)}
            />
          </div>
        </div>

        {probability && (
          <div className="p-4 bg-muted rounded-lg text-center">
            <p className="text-sm text-muted-foreground mb-1">Probabilité implicite</p>
            <p className="text-2xl font-bold text-primary">{probability}%</p>
          </div>
        )}

        <div className="text-sm text-muted-foreground bg-muted/50 rounded-lg p-4">
          <p className="font-medium mb-2">💡 Comment ça marche ?</p>
          <ul className="space-y-1">
            <li>• <strong>Cotes EU:</strong> 2.00 = mise x2 en cas de victoire</li>
            <li>• <strong>Cotes US+:</strong> +150 = gain de 150€ pour 100€ misés</li>
            <li>• <strong>Cotes US-:</strong> -110 = miser 110€ pour gagner 100€</li>
          </ul>
        </div>
      </CardContent>
    </Card>
  );
}

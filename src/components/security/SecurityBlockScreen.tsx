import { ShieldX, AlertTriangle } from 'lucide-react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';

interface SecurityBlockScreenProps {
  title: string;
  message: string;
  details: string;
}

export function SecurityBlockScreen({ title, message, details }: SecurityBlockScreenProps) {
  return (
    <div className="min-h-screen bg-background flex items-center justify-center p-4">
      <Card className="max-w-md w-full border-destructive/50 bg-destructive/5">
        <CardHeader className="text-center">
          <div className="mx-auto mb-4 w-16 h-16 rounded-full bg-destructive/10 flex items-center justify-center">
            <ShieldX className="w-8 h-8 text-destructive" />
          </div>
          <CardTitle className="text-destructive">{title}</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-center text-foreground">{message}</p>
          
          <div className="flex items-start gap-2 p-3 rounded-lg bg-muted/50">
            <AlertTriangle className="w-5 h-5 text-warning shrink-0 mt-0.5" />
            <p className="text-sm text-muted-foreground">{details}</p>
          </div>

          <div className="pt-4 text-center">
            <p className="text-xs text-muted-foreground">
              Error Code: SEC-001
            </p>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

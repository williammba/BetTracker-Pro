import { useState, useEffect } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { useAuth } from '@/hooks/useAuth';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Loader2, CheckCircle, Lock } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';
import { useNavigate } from 'react-router-dom';

export function ResetPasswordForm() {
  const { language } = useLanguage();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (password !== confirmPassword) {
      const errorMsg = language === 'fr'
        ? 'Les mots de passe ne correspondent pas'
        : 'Passwords do not match';
      toast.error(errorMsg);
      return;
    }

    if (password.length < 6) {
      const errorMsg = language === 'fr'
        ? 'Le mot de passe doit contenir au moins 6 caractères'
        : 'Password must be at least 6 characters';
      toast.error(errorMsg);
      return;
    }

    setIsLoading(true);

    try {
      const { error } = await supabase.auth.updateUser({ password });

      if (error) throw error;

      setIsSuccess(true);
      const successMsg = language === 'fr'
        ? 'Mot de passe mis à jour avec succès !'
        : 'Password updated successfully!';
      toast.success(successMsg);

      // Redirect to dashboard after a short delay
      setTimeout(() => {
        navigate('/');
      }, 2000);
    } catch (error: any) {
      console.error('Password update error:', error);
      const errorMsg = language === 'fr'
        ? 'Erreur lors de la mise à jour du mot de passe'
        : 'Error updating password';
      toast.error(error.message || errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const title = language === 'fr' ? 'Nouveau mot de passe' : 'New Password';
  const description = language === 'fr'
    ? 'Entrez votre nouveau mot de passe'
    : 'Enter your new password';
  const passwordLabel = language === 'fr' ? 'Nouveau mot de passe' : 'New Password';
  const confirmLabel = language === 'fr' ? 'Confirmer le mot de passe' : 'Confirm Password';
  const updateButton = language === 'fr' ? 'Mettre à jour' : 'Update Password';
  const updating = language === 'fr' ? 'Mise à jour...' : 'Updating...';

  const successTitle = language === 'fr' ? 'Mot de passe mis à jour !' : 'Password Updated!';
  const successDesc = language === 'fr'
    ? 'Vous allez être redirigé vers le tableau de bord...'
    : 'You will be redirected to the dashboard...';

  if (isSuccess) {
    return (
      <div className="space-y-6 text-center">
        <div className="w-16 h-16 mx-auto bg-primary/20 rounded-full flex items-center justify-center">
          <CheckCircle className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h3 className="text-xl font-semibold mb-2">{successTitle}</h3>
          <p className="text-muted-foreground">{successDesc}</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <div className="w-12 h-12 mx-auto bg-primary/10 rounded-full flex items-center justify-center mb-4">
          <Lock className="w-6 h-6 text-primary" />
        </div>
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="new-password">{passwordLabel}</Label>
          <Input
            id="new-password"
            type="password"
            placeholder="••••••••"
            value={password}
            onChange={(e) => setPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>

        <div className="space-y-2">
          <Label htmlFor="confirm-password">{confirmLabel}</Label>
          <Input
            id="confirm-password"
            type="password"
            placeholder="••••••••"
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            required
            minLength={6}
            autoComplete="new-password"
          />
        </div>

        <Button
          type="submit"
          className="w-full gradient-primary text-white"
          disabled={isLoading}
        >
          {isLoading ? (
            <>
              <Loader2 className="w-4 h-4 mr-2 animate-spin" />
              {updating}
            </>
          ) : (
            updateButton
          )}
        </Button>
      </form>
    </div>
  );
}

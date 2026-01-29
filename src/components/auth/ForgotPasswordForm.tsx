import { useState } from 'react';
import { useLanguage } from '@/hooks/useLanguage';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { ArrowLeft, Mail, Loader2 } from 'lucide-react';
import { toast } from 'sonner';
import { supabase } from '@/integrations/supabase/client';

interface ForgotPasswordFormProps {
  onBack: () => void;
}

export function ForgotPasswordForm({ onBack }: ForgotPasswordFormProps) {
  const { language } = useLanguage();
  const [email, setEmail] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [emailSent, setEmailSent] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsLoading(true);

    try {
      const { data, error } = await supabase.functions.invoke('reset-password', {
        body: { email, language },
      });

      if (error) throw error;

      setEmailSent(true);
      const successMsg = language === 'fr' 
        ? 'Si un compte existe, un email de réinitialisation a été envoyé.'
        : 'If an account exists, a reset email has been sent.';
      toast.success(successMsg);
    } catch (error) {
      console.error('Password reset error:', error);
      const errorMsg = language === 'fr'
        ? 'Erreur lors de l\'envoi de l\'email. Veuillez réessayer.'
        : 'Error sending email. Please try again.';
      toast.error(errorMsg);
    } finally {
      setIsLoading(false);
    }
  };

  const title = language === 'fr' ? 'Mot de passe oublié' : 'Forgot Password';
  const description = language === 'fr'
    ? 'Entrez votre email pour recevoir un lien de réinitialisation'
    : 'Enter your email to receive a reset link';
  const emailLabel = language === 'fr' ? 'Email' : 'Email';
  const sendButton = language === 'fr' ? 'Envoyer le lien' : 'Send Reset Link';
  const sending = language === 'fr' ? 'Envoi...' : 'Sending...';
  const backToLogin = language === 'fr' ? 'Retour à la connexion' : 'Back to Login';
  
  const emailSentTitle = language === 'fr' ? 'Email envoyé !' : 'Email Sent!';
  const emailSentDesc = language === 'fr'
    ? 'Si un compte existe avec cet email, vous recevrez un lien de réinitialisation dans quelques minutes.'
    : 'If an account exists with this email, you will receive a reset link within a few minutes.';
  const checkSpam = language === 'fr'
    ? 'N\'oubliez pas de vérifier votre dossier spam.'
    : 'Don\'t forget to check your spam folder.';

  if (emailSent) {
    return (
      <div className="space-y-6 text-center">
        <div className="w-16 h-16 mx-auto bg-primary/10 rounded-full flex items-center justify-center">
          <Mail className="w-8 h-8 text-primary" />
        </div>
        <div>
          <h3 className="text-xl font-semibold mb-2">{emailSentTitle}</h3>
          <p className="text-muted-foreground">{emailSentDesc}</p>
          <p className="text-sm text-muted-foreground mt-2">{checkSpam}</p>
        </div>
        <Button
          variant="ghost"
          onClick={onBack}
          className="gap-2"
        >
          <ArrowLeft className="w-4 h-4" />
          {backToLogin}
        </Button>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="text-center">
        <h3 className="text-xl font-semibold mb-2">{title}</h3>
        <p className="text-muted-foreground text-sm">{description}</p>
      </div>

      <form onSubmit={handleSubmit} className="space-y-4">
        <div className="space-y-2">
          <Label htmlFor="reset-email">{emailLabel}</Label>
          <Input
            id="reset-email"
            type="email"
            placeholder="your@email.com"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
            autoComplete="email"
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
              {sending}
            </>
          ) : (
            sendButton
          )}
        </Button>
      </form>

      <Button
        variant="ghost"
        onClick={onBack}
        className="w-full gap-2"
      >
        <ArrowLeft className="w-4 h-4" />
        {backToLogin}
      </Button>
    </div>
  );
}

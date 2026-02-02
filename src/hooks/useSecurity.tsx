import { useEffect, useState } from 'react';
import { performSecurityCheck, SecurityCheckResult } from '@/lib/security';
import { useLanguage } from './useLanguage';

export function useSecurity() {
  const { language } = useLanguage();
  const [securityStatus, setSecurityStatus] = useState<SecurityCheckResult | null>(null);
  const [isBlocked, setIsBlocked] = useState(false);

  useEffect(() => {
    const runSecurityCheck = async () => {
      try {
        const result = await performSecurityCheck();
        setSecurityStatus(result);

        // Block access for critical threats
        if (result.riskLevel === 'critical') {
          setIsBlocked(true);
          console.error('Security violation detected:', result.threats);
        }
      } catch (error) {
        console.error('Security check failed:', error);
      }
    };

    // Run initial check
    runSecurityCheck();

    // Run periodic checks every 30 seconds
    const interval = setInterval(runSecurityCheck, 30000);

    // Add visibility change listener to check when app regains focus
    const handleVisibilityChange = () => {
      if (document.visibilityState === 'visible') {
        runSecurityCheck();
      }
    };
    document.addEventListener('visibilitychange', handleVisibilityChange);

    return () => {
      clearInterval(interval);
      document.removeEventListener('visibilitychange', handleVisibilityChange);
    };
  }, []);

  const getBlockMessage = () => {
    if (language === 'fr') {
      return {
        title: 'Accès refusé',
        message: 'Cette application ne peut pas fonctionner sur un appareil modifié ou avec des outils de piratage installés.',
        details: 'Veuillez désinstaller les outils de modification (Lucky Patcher, Xposed, Magisk, etc.) et réessayer.',
      };
    }
    return {
      title: 'Access Denied',
      message: 'This application cannot run on a modified device or with hacking tools installed.',
      details: 'Please uninstall modification tools (Lucky Patcher, Xposed, Magisk, etc.) and try again.',
    };
  };

  return {
    securityStatus,
    isBlocked,
    blockMessage: getBlockMessage(),
  };
}

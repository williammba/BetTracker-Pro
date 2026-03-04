import { Capacitor } from '@capacitor/core';
import { Browser } from '@capacitor/browser';
import { App as CapApp } from '@capacitor/app';
import { supabase } from '@/integrations/supabase/client';

/**
 * Detects if running inside a Capacitor native app
 */
export function isNativePlatform(): boolean {
  return Capacitor.isNativePlatform();
}

/**
 * Gets the platform: 'android', 'ios', or 'web'
 */
export function getPlatform(): string {
  return Capacitor.getPlatform();
}

/**
 * The custom URL scheme for deep linking back to the app
 */
const APP_SCHEME = 'app.lovable.4f9002ca4f684415bfcecf5369933832';
const REDIRECT_URL = `${APP_SCHEME}://auth/callback`;
const WEB_REDIRECT_URL = typeof window !== 'undefined' ? window.location.origin : '';

/**
 * Handles Google OAuth sign-in for both web and native platforms.
 * On native (Android/iOS), opens the system browser and listens for deep link callback.
 * On web, uses the standard redirect flow.
 */
export async function signInWithGoogleNative(): Promise<{ error: Error | null }> {
  try {
    if (!isNativePlatform()) {
      // Web: use standard Lovable OAuth
      const { lovable } = await import('@/integrations/lovable');
      const result = await lovable.auth.signInWithOAuth('google', {
        redirect_uri: window.location.origin,
      });
      if (result.error) {
        return { error: result.error instanceof Error ? result.error : new Error(String(result.error)) };
      }
      return { error: null };
    }

    // Native: Use Supabase OAuth with PKCE flow via system browser
    const { data, error } = await supabase.auth.signInWithOAuth({
      provider: 'google',
      options: {
        redirectTo: REDIRECT_URL,
        skipBrowserRedirect: true, // Don't redirect in WebView
      },
    });

    if (error) throw error;
    if (!data?.url) throw new Error('No OAuth URL returned');

    // Open the OAuth URL in the system browser
    await Browser.open({ url: data.url, windowName: '_self' });

    return { error: null };
  } catch (error) {
    return { error: error instanceof Error ? error : new Error(String(error)) };
  }
}

/**
 * Sets up a listener for deep link callbacks from OAuth.
 * Should be called once at app startup.
 * Returns a cleanup function.
 */
export function setupOAuthDeepLinkListener(): () => void {
  if (!isNativePlatform()) {
    return () => {};
  }

  const handler = CapApp.addListener('appUrlOpen', async ({ url }) => {
    // Check if this is our OAuth callback
    if (url.startsWith(APP_SCHEME + '://auth/callback')) {
      // Close the browser
      try {
        await Browser.close();
      } catch {
        // Browser might already be closed
      }

      // Extract tokens from the URL fragment
      const urlObj = new URL(url);
      
      // Try hash fragment first (implicit flow)
      const hashParams = new URLSearchParams(urlObj.hash.substring(1));
      const accessToken = hashParams.get('access_token');
      const refreshToken = hashParams.get('refresh_token');
      
      if (accessToken && refreshToken) {
        try {
          await supabase.auth.setSession({
            access_token: accessToken,
            refresh_token: refreshToken,
          });
        } catch (e) {
          console.error('Failed to set session from OAuth callback:', e);
        }
        return;
      }

      // Try query params (PKCE flow with code)
      const code = urlObj.searchParams.get('code');
      if (code) {
        try {
          await supabase.auth.exchangeCodeForSession(code);
        } catch (e) {
          console.error('Failed to exchange code for session:', e);
        }
      }
    }
  });

  return () => {
    handler.then(h => h.remove());
  };
}

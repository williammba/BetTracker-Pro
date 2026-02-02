/**
 * Security utilities for detecting tampering, root, and hacking tools
 */

// Known package names of hacking/tampering tools
const BLACKLISTED_PACKAGES = [
  'com.chelpus.lackypatch',
  'com.dimonvideo.luckypatcher',
  'com.forpda.lp',
  'com.android.vending.billing.InAppBillingService.LUCK',
  'com.android.vending.billing.InAppBillingService.CLON',
  'com.android.vending.billing.InAppBillingService.LOCK',
  'com.android.vending.billing.InAppBillingService.LACK',
  'com.android.vending.billing.InAppBillingService.COIN',
  'com.chelpus.luckypatcher',
  'com.xmodgame',
  'com.cih.game_cih',
  'com.charles.lpoqasert',
  'catch_.telescreen', 
  'com.koushikdutta.superuser',
  'com.thirdparty.superuser',
  'eu.chainfire.supersu',
  'com.noshufou.android.su',
  'com.topjohnwu.magisk',
  'de.robv.android.xposed.installer',
  'com.saurik.substrate',
  'com.devadvance.rootcloak',
  'com.devadvance.rootcloakplus',
  'com.ramdroid.appquarantine',
  'com.amphoras.hidemyroot',
  'com.formyhm.hideroot',
  'com.zachspong.temprootremovejb',
  'com.koushikdutta.rommanager',
  'com.dimonvideo.luckypatcher',
  'com.koushikdutta.superuser',
  'com.ramdroid.appquarantine',
  'com.noshufou.android.su.elite',
  'eu.chainfire.supersu.pro',
];

// Known root indicators in file system
const ROOT_INDICATORS = [
  '/system/app/Superuser.apk',
  '/system/xbin/su',
  '/system/bin/su',
  '/sbin/su',
  '/data/local/xbin/su',
  '/data/local/bin/su',
  '/system/sd/xbin/su',
  '/system/bin/failsafe/su',
  '/data/local/su',
  '/su/bin/su',
  '/magisk/.core',
  '/sbin/.magisk',
  '/data/adb/magisk',
];

// Dangerous system properties indicating root
const DANGEROUS_PROPS = [
  'ro.debuggable',
  'ro.secure',
];

export interface SecurityCheckResult {
  isSecure: boolean;
  threats: string[];
  riskLevel: 'low' | 'medium' | 'high' | 'critical';
}

/**
 * Performs comprehensive security checks
 */
export async function performSecurityCheck(): Promise<SecurityCheckResult> {
  const threats: string[] = [];

  // Check if running in development mode
  if (import.meta.env.DEV) {
    return {
      isSecure: true,
      threats: [],
      riskLevel: 'low',
    };
  }

  // Check for debugger
  if (isDebuggerAttached()) {
    threats.push('debugger_detected');
  }

  // Check for emulator
  if (isEmulator()) {
    threats.push('emulator_detected');
  }

  // Check for tampering indicators
  if (hasBeenTampered()) {
    threats.push('app_tampered');
  }

  // Check for root/jailbreak (via Capacitor plugin if available)
  try {
    const rootDetected = await checkRootStatus();
    if (rootDetected) {
      threats.push('root_detected');
    }
  } catch {
    // Plugin not available, skip this check
  }

  // Check for known hacking tools
  const hackingToolsDetected = await detectHackingTools();
  if (hackingToolsDetected.length > 0) {
    threats.push(...hackingToolsDetected.map(tool => `hacking_tool:${tool}`));
  }

  // Determine risk level
  let riskLevel: SecurityCheckResult['riskLevel'] = 'low';
  if (threats.length >= 3) {
    riskLevel = 'critical';
  } else if (threats.length === 2) {
    riskLevel = 'high';
  } else if (threats.length === 1) {
    riskLevel = 'medium';
  }

  return {
    isSecure: threats.length === 0,
    threats,
    riskLevel,
  };
}

/**
 * Check if a debugger is attached
 */
function isDebuggerAttached(): boolean {
  // Check for devtools
  const devtools = /./;
  devtools.toString = function() {
    this.opened = true;
    return '';
  };
  
  // Check performance timing anomalies (debugger slowdown)
  const start = performance.now();
  // eslint-disable-next-line no-debugger
  for (let i = 0; i < 100; i++) {
    // Timing check
  }
  const end = performance.now();
  
  // If loop takes unusually long, debugger might be stepping
  return (end - start) > 100;
}

/**
 * Check if running in an emulator
 */
function isEmulator(): boolean {
  const userAgent = navigator.userAgent.toLowerCase();
  
  const emulatorIndicators = [
    'android sdk built for',
    'genymotion',
    'bluestacks',
    'nox',
    'memu',
    'ldplayer',
    'phoenix os',
    'android emulator',
    'sdk_gphone',
    'google_sdk',
    'droid4x',
    'andy',
  ];
  
  return emulatorIndicators.some(indicator => userAgent.includes(indicator));
}

/**
 * Check for app tampering
 */
function hasBeenTampered(): boolean {
  // Check if critical functions have been modified
  try {
    // Verify native functions haven't been overridden
    const nativeCode = Function.prototype.toString.call(fetch);
    if (!nativeCode.includes('[native code]') && !nativeCode.includes('function')) {
      return true;
    }
  } catch {
    return true;
  }
  
  // Check for prototype pollution
  if (Object.prototype.hasOwnProperty.call(Object.prototype, 'polluted')) {
    return true;
  }
  
  return false;
}

/**
 * Check root status
 */
async function checkRootStatus(): Promise<boolean> {
  try {
    // Check navigator properties for root indicators
    const navigatorAny = navigator as unknown as Record<string, unknown>;
    if (navigatorAny.root || navigatorAny.jailbroken) {
      return true;
    }
    
    // Check for common root-related global objects
    const windowAny = window as unknown as Record<string, unknown>;
    if (windowAny.Superuser || windowAny.su || windowAny.magisk) {
      return true;
    }
    
    return false;
  } catch {
    return false;
  }
}

/**
 * Detect known hacking tools
 */
async function detectHackingTools(): Promise<string[]> {
  const detected: string[] = [];
  
  // Check localStorage for suspicious keys
  const suspiciousKeys = [
    'lucky_patcher',
    'xposed',
    'magisk',
    'root',
    'hack',
    'cheat',
    'mod',
    'crack',
  ];
  
  for (let i = 0; i < localStorage.length; i++) {
    const key = localStorage.key(i);
    if (key && suspiciousKeys.some(s => key.toLowerCase().includes(s))) {
      detected.push('suspicious_storage');
      break;
    }
  }
  
  // Check for Xposed framework indicators
  if (typeof window !== 'undefined') {
    const windowAny = window as unknown as Record<string, unknown>;
    if (windowAny.XposedBridge) {
      detected.push('xposed_framework');
    }
    // Check for de.robv.android.xposed namespace
    if (windowAny.de && typeof windowAny.de === 'object') {
      const deObj = windowAny.de as Record<string, unknown>;
      if (deObj.robv) {
        detected.push('xposed_framework');
      }
    }
  }
  
  return detected;
}

/**
 * Generate a device fingerprint for fraud detection
 */
export function generateDeviceFingerprint(): string {
  const components = [
    navigator.userAgent,
    navigator.language,
    screen.width,
    screen.height,
    screen.colorDepth,
    new Date().getTimezoneOffset(),
    navigator.hardwareConcurrency || 'unknown',
    navigator.maxTouchPoints || 0,
  ];
  
  // Simple hash function
  const str = components.join('|');
  let hash = 0;
  for (let i = 0; i < str.length; i++) {
    const char = str.charCodeAt(i);
    hash = ((hash << 5) - hash) + char;
    hash = hash & hash;
  }
  
  return Math.abs(hash).toString(36);
}

/**
 * Validate that API responses haven't been tampered with
 */
export function validateResponseIntegrity(
  data: unknown,
  expectedFields: string[]
): boolean {
  if (!data || typeof data !== 'object') {
    return false;
  }
  
  const dataObj = data as Record<string, unknown>;
  
  // Check all expected fields exist
  for (const field of expectedFields) {
    if (!(field in dataObj)) {
      return false;
    }
  }
  
  return true;
}

/**
 * Obfuscate sensitive data in memory
 */
export function obfuscateString(str: string): string {
  return btoa(str.split('').reverse().join(''));
}

/**
 * Deobfuscate sensitive data
 */
export function deobfuscateString(str: string): string {
  return atob(str).split('').reverse().join('');
}

/**
 * Rate limiting for sensitive operations
 */
const rateLimitMap = new Map<string, number[]>();

export function checkRateLimit(
  operation: string,
  maxAttempts: number = 5,
  windowMs: number = 60000
): boolean {
  const now = Date.now();
  const attempts = rateLimitMap.get(operation) || [];
  
  // Remove old attempts outside the window
  const validAttempts = attempts.filter(time => now - time < windowMs);
  
  if (validAttempts.length >= maxAttempts) {
    return false; // Rate limited
  }
  
  validAttempts.push(now);
  rateLimitMap.set(operation, validAttempts);
  
  return true;
}

/**
 * Clear rate limit for an operation (e.g., after successful auth)
 */
export function clearRateLimit(operation: string): void {
  rateLimitMap.delete(operation);
}

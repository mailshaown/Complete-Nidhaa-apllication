import React, { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { useLanguage } from '../lib/i18n';

export function OfflineToast() {
  const { t } = useLanguage();
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      aria-live="polite"
      className="fixed bottom-20 md:bottom-5 start-4 z-40 ios-glass inline-flex items-center gap-2 px-3.5 py-2 rounded-full text-xs font-semibold text-[#8F5E14] dark:text-[#E6B65C]"
    >
      <WifiOff className="w-3.5 h-3.5 shrink-0" strokeWidth={2.2} aria-hidden="true" />
      <span>{t.pwa.offlineNotice}</span>
    </div>
  );
}

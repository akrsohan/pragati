import { useEffect, useState } from 'react';
import { PragatiiLogo } from '../../../components/PragatiiLogo';
import { cn } from '../lib/utils';

export function BotAvatar({
  size = 36,
  className,
  theme,
}: {
  size?: number;
  className?: string;
  theme?: 'light' | 'dark';
}) {
  const [domDark, setDomDark] = useState<boolean>(() =>
    typeof document !== 'undefined' ? document.documentElement.classList.contains('dark') : false,
  );

  useEffect(() => {
    if (theme) return;
    const observer = new MutationObserver(() => {
      setDomDark(document.documentElement.classList.contains('dark'));
    });
    observer.observe(document.documentElement, { attributes: true, attributeFilter: ['class'] });
    return () => observer.disconnect();
  }, [theme]);

  const resolvedTheme: 'light' | 'dark' = theme ?? (domDark ? 'dark' : 'light');

  return (
    <div
      className={cn('relative inline-flex shrink-0 items-center justify-center select-none', className)}
      style={{ width: size, height: size }}
    >
      <PragatiiLogo size={size} theme={resolvedTheme} />
    </div>
  );
}

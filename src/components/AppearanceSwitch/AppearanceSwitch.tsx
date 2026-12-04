import { useId, type ReactNode } from 'react';
import { setTheme, useTheme } from '../../data/theme';
import type { Theme } from '../../data/types';
import styles from './AppearanceSwitch.module.css';

type ThemeOption = {
  theme: Theme;
  label: string;
  icon: ReactNode;
};

const options: ThemeOption[] = [
  {
    theme: 'dark',
    label: 'Dark',
    icon: <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z" />,
  },
  {
    theme: 'light',
    label: 'Light',
    icon: (
      <>
        <circle cx="12" cy="12" r="4" />
        <path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
      </>
    ),
  },
];

/** "Appearance" (N5): a Dark / Light segmented control. The pressed button is the active theme. */
export function AppearanceSwitch() {
  const activeTheme = useTheme();
  // A unique id for aria-labelledby, so the switch can appear more than once on a page.
  const labelId = useId();

  return (
    <section className={styles.section} aria-labelledby={labelId}>
      <h2 id={labelId} className={styles.label}>
        Appearance
      </h2>
      <div className={styles.segments}>
        {options.map(({ theme, label, icon }) => (
          <button
            key={theme}
            type="button"
            className={styles.segment}
            aria-pressed={theme === activeTheme}
            onClick={() => setTheme(theme)}
          >
            <svg
              width="18"
              height="18"
              viewBox="0 0 24 24"
              fill="none"
              stroke="currentColor"
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              aria-hidden="true"
            >
              {icon}
            </svg>
            {label}
          </button>
        ))}
      </div>
    </section>
  );
}

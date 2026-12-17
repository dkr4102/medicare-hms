import React from 'react';
import { Sun, Moon } from 'lucide-react';
import { useTheme } from '../context/ThemeContext';

const ThemeToggle = ({ compact = false }) => {
    const { theme, setTheme } = useTheme();
    const isDark = theme === 'dark';

    return (
        <div
            role="group"
            aria-label="Color theme switcher"
            className={`liquid-theme-toggle ${compact ? 'compact' : ''}`}
        >
            <button
                type="button"
                onClick={() => setTheme('light')}
                aria-pressed={!isDark}
                className={`liquid-theme-btn ${!isDark ? 'active' : ''}`}
                title="Clinical White Theme"
            >
                <Sun size={14} />
                {!compact && <span>White</span>}
            </button>
            <button
                type="button"
                onClick={() => setTheme('dark')}
                aria-pressed={isDark}
                className={`liquid-theme-btn ${isDark ? 'active' : ''}`}
                title="Midnight Dark Theme"
            >
                <Moon size={14} />
                {!compact && <span>Dark</span>}
            </button>
        </div>
    );
};

export default ThemeToggle;

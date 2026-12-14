import { useEffect, useState } from "react";

const TEXT_SIZES = [
  { value: "small", label: "A-", name: "Small text" },
  { value: "medium", label: "A", name: "Standard text" },
  { value: "large", label: "A+", name: "Large text" },
];

/** Theme and text size, remembered on the reader's device. */
export function useDisplayPreferences() {
  const [theme, setTheme] = useState(() => (localStorage.getItem("ahnn-theme") === "dark" ? "dark" : "light"));
  const [textSize, setTextSize] = useState(() => {
    const saved = localStorage.getItem("ahnn-text-size");
    return saved === "small" || saved === "large" ? saved : "medium";
  });

  useEffect(() => {
    document.documentElement.dataset.theme = theme;
    document.documentElement.dataset.textSize = textSize;
    localStorage.setItem("ahnn-theme", theme);
    localStorage.setItem("ahnn-text-size", textSize);
  }, [theme, textSize]);

  return { theme, setTheme, textSize, setTextSize };
}

export default function DisplayPreferences({ theme, setTheme, textSize, setTextSize }: ReturnType<typeof useDisplayPreferences>) {
  const other = theme === "light" ? "dark" : "light";
  return (
    <div className="flex items-center gap-1 text-xs font-sans">
      <div className="flex items-center" role="group" aria-label="Text size">
        {TEXT_SIZES.map(({ value, label, name }) => (
          <button
            key={value}
            type="button"
            aria-label={name}
            aria-pressed={textSize === value}
            onClick={() => setTextSize(value)}
            className={`min-w-8 h-8 transition-colors duration-150 ${textSize === value ? "font-semibold text-ink underline underline-offset-4" : "text-muted hover:text-ink"}`}
          >
            {label}
          </button>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setTheme(other)}
        aria-label={`Switch to ${other} mode`}
        className="w-8 h-8 grid place-items-center text-muted hover:text-ink transition-colors duration-150"
      >
        <svg aria-hidden="true" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.6" strokeLinecap="round" strokeLinejoin="round">
          {theme === "light" ? (
            <path d="M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5Z" />
          ) : (
            <><circle cx="12" cy="12" r="4" /><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" /></>
          )}
        </svg>
      </button>
    </div>
  );
}

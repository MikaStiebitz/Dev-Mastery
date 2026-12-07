import { useI18n } from "~/contexts/LanguageContext";
import { formatMultiplier } from "~/lib/seasonalEvents";

interface CoinMultiplierMarkProps {
    multiplier: number;
    /** What the mark means, in words: read by screen readers and shown on hover. */
    label: string;
    className?: string;
}

/**
 * The little "2×" keycap that sits next to a coin amount while coins pay double. Gold, because it is
 * about coins and only about coins. Small and static on purpose: a mark that blinked would be noise,
 * not news. The number is the visible signal; the label carries the meaning for anyone who cannot
 * see it.
 */
export function CoinMultiplierMark({ multiplier, label, className = "" }: CoinMultiplierMarkProps) {
    const { language } = useI18n();
    return (
        <span
            title={label}
            className={`border-gm-gold-edge text-gm-gold inline-flex shrink-0 items-center rounded-md border-2 px-1 text-[0.6875rem] leading-[1.1rem] font-bold tabular-nums ${className}`}>
            <span aria-hidden="true">{formatMultiplier(multiplier, language)}</span>
            <span className="sr-only">{label}</span>
        </span>
    );
}

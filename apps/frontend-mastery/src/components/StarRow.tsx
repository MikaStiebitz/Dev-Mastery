import { Star } from "lucide-react";

/** One to three stars, filled or empty. Decorative: the count is given in words next to it. */
export function StarRow({
    stars,
    size = "h-4 w-4",
    className = "",
}: {
    stars: number;
    size?: string;
    className?: string;
}) {
    return (
        <span className={`inline-flex items-center gap-0.5 ${className}`} aria-hidden="true">
            {[1, 2, 3].map(n => (
                <Star key={n} className={`${size} ${n <= stars ? "fill-gm-gold text-gm-gold" : "text-gm-line"}`} />
            ))}
        </span>
    );
}

import { Star } from "lucide-react";

export function StarRow({ stars, label, className = "" }: { stars: number; label: string; className?: string }) {
    return (
        <span className={`inline-flex items-center gap-0.5 ${className}`} role="img" aria-label={label}>
            {[1, 2, 3].map(n => (
                <Star
                    key={n}
                    className={`h-4 w-4 ${n <= stars ? "fill-gm-gold text-gm-gold" : "text-gm-line"}`}
                    aria-hidden="true"
                />
            ))}
        </span>
    );
}

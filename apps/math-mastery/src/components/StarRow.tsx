import { Star } from "lucide-react";

export function StarRow({ stars, size = "h-4 w-4", label }: { stars: number; size?: string; label?: string }) {
    return (
        <span className="inline-flex items-center gap-0.5" role="img" aria-label={label ?? `${stars}/3`}>
            {[1, 2, 3].map(position => (
                <Star
                    key={position}
                    aria-hidden="true"
                    className={`${size} ${position <= stars ? "fill-gm-gold text-gm-gold" : "text-gm-line"}`}
                />
            ))}
        </span>
    );
}

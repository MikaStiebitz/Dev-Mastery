import { Gamepad2 } from "lucide-react";

/** The hub's mark: a magenta keycap with a joypad, the way Git Mastery's is a grape keycap. */
export function Mark({ size = "md" }: { size?: "md" | "lg" }) {
    const box = size === "lg" ? "h-11 w-11 rounded-[0.8rem]" : "h-9 w-9 rounded-[0.7rem]";
    const icon = size === "lg" ? "h-6 w-6" : "h-5 w-5";
    return (
        <span
            aria-hidden="true"
            className={`border-gm-grape-edge bg-gm-grape text-gm-ink group-hover:border-gm-lime-edge group-hover:bg-gm-lime group-hover:text-gm-void flex shrink-0 items-center justify-center border-2 shadow-[0_3px_0_var(--color-gm-grape-edge)] transition-colors duration-150 group-hover:shadow-[0_3px_0_var(--color-gm-lime-edge)] ${box}`}>
            <Gamepad2 className={icon} />
        </span>
    );
}

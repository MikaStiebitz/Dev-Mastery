"use client";

import { useEffect, useState } from "react";

/** The path, kept current across client-side navigation (which fires no event of its own). */
export function usePathname(): string {
    const [path, setPath] = useState("");
    useEffect(() => {
        const read = () => setPath(window.location.pathname);
        read();
        const timer = window.setInterval(read, 800);
        window.addEventListener("popstate", read);
        return () => {
            window.clearInterval(timer);
            window.removeEventListener("popstate", read);
        };
    }, []);
    return path;
}

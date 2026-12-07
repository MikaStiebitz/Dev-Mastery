"use client";

import { useEffect, useRef, useState } from "react";

/** True once the element has come near the viewport; stays true. For previews that are costly to build. */
export function useInView<T extends Element>(margin = "200px"): [React.RefObject<T | null>, boolean] {
    const ref = useRef<T>(null);
    const [seen, setSeen] = useState(false);
    useEffect(() => {
        const element = ref.current;
        if (!element || seen) return;
        if (typeof IntersectionObserver === "undefined") {
            setSeen(true);
            return;
        }
        const observer = new IntersectionObserver(
            entries => {
                if (entries.some(entry => entry.isIntersecting)) {
                    setSeen(true);
                    observer.disconnect();
                }
            },
            { rootMargin: margin },
        );
        observer.observe(element);
        return () => observer.disconnect();
    }, [seen, margin]);
    return [ref, seen];
}

"use client";

import { useMemo } from "react";

import type { Files } from "~/content/types";

import { useHydrated } from "./progress";
import { sceneDataUrl } from "./scene";

/**
 * A scene as an image address. Making it needs the browser's DOM parser, which the static export's
 * server render does not have, so the first render is empty and the picture follows right after mount.
 */
export function useSceneUrl(files: Files): string {
    const hydrated = useHydrated();
    return useMemo(() => (hydrated ? sceneDataUrl(files) : ""), [hydrated, files]);
}

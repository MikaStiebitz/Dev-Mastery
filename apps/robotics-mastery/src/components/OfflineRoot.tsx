"use client";

import { PwaRoot } from "@mastery/pwa/PwaRoot";

import { useI18n } from "~/contexts/LanguageContext";

/** Registers the service worker, so Robotics Mastery works without a connection, and reports updates. */
export function OfflineRoot() {
    const { language } = useI18n();
    return <PwaRoot appId="robotics" appName="Robotics Mastery" language={language} />;
}

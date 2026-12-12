"use client";

import { ShareTrigger, type ShareTriggerProps } from "@mastery/ui/share/ShareTrigger";

import { useI18n, useLanguage } from "~/contexts/LanguageContext";
import { networkShareAdapter } from "~/lib/share/adapter";
import { buildCertificateCard, buildProgressCard } from "~/lib/share/buildCards";
import type { NetworkShareCard } from "~/lib/share/kinds";
import { progressStore } from "~/lib/progress";

type ButtonProps = Omit<ShareTriggerProps<NetworkShareCard>, "adapter" | "t" | "language" | "label" | "build">;

/** The shared trigger with Network Mastery's adapter and language already in. */
function NetworkShareTrigger(props: Omit<ShareTriggerProps<NetworkShareCard>, "adapter" | "t" | "language">) {
    const { t, language } = useLanguage();
    return <ShareTrigger {...props} adapter={networkShareAdapter} t={t} language={language} />;
}

/** "Share progress": levels, stars, XP and the three courses. Built when pressed, from the device's progress then. */
export function ShareProgressButton(props: ButtonProps) {
    const { t, pick } = useI18n();
    return (
        <NetworkShareTrigger
            {...props}
            label={t("share.button.progress")}
            build={() => buildProgressCard(progressStore.read(), pick)}
        />
    );
}

/** "Share certificate" for a passed course; `name` is what the learner typed on the certificate page. */
export function ShareCertificateButton({ courseId, name, ...props }: ButtonProps & { courseId: string; name: string }) {
    const { t, pick } = useI18n();
    return (
        <NetworkShareTrigger
            {...props}
            label={t("share.button.certificate")}
            build={() => buildCertificateCard(progressStore.read(), courseId, name.trim(), pick)}
        />
    );
}

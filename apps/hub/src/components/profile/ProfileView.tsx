"use client";

import { createAccountClient } from "@mastery/account";
import { Flag, Pencil } from "lucide-react";
import Link from "next/link";
import { useEffect, useState } from "react";

import { useAccount } from "~/components/account/HubAccountProvider";
import { useI18n } from "~/contexts/LanguageContext";
import { readLinks, type PublicProfile } from "~/lib/profile";

import { PlayerCard } from "./PlayerCard";

const SUPPORT = "support@devmastery.org";

/** /u?name=…: a published profile. */
export function ProfileView() {
    const { t } = useI18n();
    const { baseUrl, session } = useAccount();
    const [profile, setProfile] = useState<PublicProfile | "loading" | "gone" | "failed">("loading");

    useEffect(() => {
        const name = new URLSearchParams(window.location.search).get("name")?.trim() ?? "";
        if (!name) {
            setProfile("gone");
            return;
        }
        let live = true;
        void createAccountClient({ baseUrl, app: "hub" })
            .call<PublicProfile>(`/v1/profiles/${encodeURIComponent(name)}`)
            .then(result => {
                if (!live) return;
                if (result.ok) setProfile({ ...result, links: readLinks(result.links) });
                else setProfile(result.status === 404 ? "gone" : "failed");
            });
        return () => {
            live = false;
        };
    }, [baseUrl]);

    if (typeof profile === "string") {
        return (
            <div className="mx-auto max-w-2xl px-4 py-24 text-center">
                <p className="text-gm-ink-soft" role="status">
                    {t(
                        profile === "loading"
                            ? "profile.loading"
                            : profile === "gone"
                              ? "profile.gone"
                              : "profile.failed",
                    )}
                </p>
                {profile === "loading" ? null : (
                    <Link href="/" className="btn-arcade btn-arcade-sm btn-arcade-night mt-6">
                        {t("profile.home")}
                    </Link>
                )}
            </div>
        );
    }

    const own = session?.username === profile.username;
    const report = `mailto:${SUPPORT}?subject=${encodeURIComponent(`Profile: ${profile.username}`)}`;
    return (
        <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
            <PlayerCard player={profile} />
            <div className="mt-7 flex flex-wrap items-center justify-between gap-4">
                {own ? (
                    <Link href="/profile/" className="btn-arcade btn-arcade-sm btn-arcade-lime">
                        <Pencil className="h-4 w-4" aria-hidden="true" />
                        {t("profile.edit")}
                    </Link>
                ) : (
                    <Link href="/pro/" className="btn-arcade btn-arcade-sm btn-arcade-night">
                        {t("profile.getOwn")}
                    </Link>
                )}
                {own ? null : (
                    <a
                        href={report}
                        className="text-gm-ink-dim hover:text-gm-ink inline-flex min-h-10 items-center gap-2 text-sm underline underline-offset-4">
                        <Flag className="h-4 w-4" aria-hidden="true" />
                        {t("profile.report")}
                    </a>
                )}
            </div>
        </div>
    );
}

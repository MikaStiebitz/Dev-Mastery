"use client";

import { useAppProgress } from "@mastery/app/store";
import { Swords } from "lucide-react";
import Link from "next/link";

import { StarRow } from "~/components/StarRow";
import { useI18n } from "~/contexts/LanguageContext";
import { BATTLES } from "~/content";
import { BATTLE_STARS } from "~/content/types";
import { levelPath } from "~/lib/levels";
import { progressStore, useHydrated } from "~/lib/progress";
import { useSceneUrl } from "~/lib/useScene";

import { PageLayout } from "../layout/PageLayout";

function Thumb({ battle }: { battle: (typeof BATTLES)[number] }) {
    const src = useSceneUrl(battle.target);
    return (
        // eslint-disable-next-line @next/next/no-img-element -- a data URL made on this device
        <img
            src={src || undefined}
            alt=""
            width={400}
            height={300}
            className="gm-inset block h-auto w-full"
            style={{ aspectRatio: "4 / 3", background: "#fff" }}
        />
    );
}

/** Every battle with a picture of its target, its best stars and whether it is open. */
export function BattleIndex() {
    const { t, pick, num } = useI18n();
    const progress = useAppProgress(progressStore);
    const hydrated = useHydrated();
    return (
        <PageLayout>
            <section className="container mx-auto px-4 py-8">
                <h1 className="font-display text-gm-ink flex items-center gap-3 text-3xl sm:text-4xl">
                    <Swords className="text-gm-cyan h-8 w-8" aria-hidden="true" />
                    {t("battles.title")}
                </h1>
                <p className="text-gm-ink-soft mt-2 max-w-2xl leading-relaxed">
                    {t("battles.lead", { one: BATTLE_STARS.one, three: BATTLE_STARS.three })}
                </p>
                <ul className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
                    {BATTLES.map((battle, index) => {
                        const record = hydrated ? progress.levels[battle.id] : undefined;
                        // Battles are separate puzzles, not a course to walk through: every one is open from the start.
                        return (
                            <li key={battle.id}>
                                <Link
                                    href={levelPath(battle.id)}
                                    className={`gm-panel focus-visible:outline-gm-cyan hover:border-gm-cyan grid gap-3 p-3 focus-visible:outline-3`}>
                                    <Thumb battle={battle} />
                                    <span className="flex items-center gap-2">
                                        <span className="text-gm-ink-dim text-xs font-bold tabular-nums">
                                            {num(index + 1)}
                                        </span>
                                        <span className="text-gm-ink font-semibold">{pick(battle.title)}</span>
                                        <StarRow stars={record?.stars ?? 0} className="ms-auto shrink-0" />
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            </section>
        </PageLayout>
    );
}

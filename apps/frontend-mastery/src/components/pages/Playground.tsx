"use client";

import { RotateCcw } from "lucide-react";
import { useRef, useState } from "react";

import { Workspace } from "~/components/editor/Workspace";
import type { PreviewHandle } from "~/components/editor/Preview";
import { useI18n } from "~/contexts/LanguageContext";
import type { Engine, Files } from "~/content/types";
import { useDraft } from "~/lib/drafts";

import { PageLayout } from "../layout/PageLayout";

const STARTERS: Record<Engine, Files> = {
    css: {
        html: '<main class="card">\n  <h1>Hello, CSS</h1>\n  <p>Change the code on the left and watch the page.</p>\n  <button>Click me</button>\n</main>',
        css: "body {\n  margin: 0;\n  display: grid;\n  min-height: 100vh;\n  place-items: center;\n  font-family: system-ui, sans-serif;\n  background: #f4f1ec;\n}\n\n.card {\n  padding: 2rem;\n  max-width: 24rem;\n  border-radius: 1rem;\n  background: white;\n  box-shadow: 0 10px 30px rgb(0 0 0 / 0.12);\n}\n\nbutton {\n  padding: 0.6rem 1rem;\n  border: 0;\n  border-radius: 999px;\n  background: #e2468f;\n  color: white;\n  font: inherit;\n}\n",
    },
    tailwind: {
        html: '<main class="grid min-h-screen place-items-center bg-stone-100 font-sans">\n  <div class="max-w-sm rounded-2xl bg-white p-8 shadow-xl">\n    <h1 class="text-2xl font-bold">Hello, Tailwind</h1>\n    <p class="mt-2 text-stone-600">Edit the classes and watch the page.</p>\n    <button class="mt-4 rounded-full bg-pink-600 px-4 py-2 text-white hover:bg-pink-700">Click me</button>\n  </div>\n</main>',
        css: "/* Extra CSS: @theme, @apply, @utility */\n",
    },
};

/** A free editor: HTML + CSS or HTML + Tailwind v4, with the same live preview as the lessons. */
export function Playground() {
    const { t } = useI18n();
    const [engine, setEngine] = useState<Engine>("css");
    const css = useDraft("playground-css", STARTERS.css);
    const tailwind = useDraft("playground-tailwind", STARTERS.tailwind);
    const active = engine === "css" ? css : tailwind;
    const preview = useRef<PreviewHandle>(null);

    return (
        <PageLayout>
            <section className="container mx-auto grid gap-4 px-4 py-8">
                <header className="flex flex-wrap items-end gap-3">
                    <div className="min-w-0 flex-1">
                        <h1 className="font-display text-gm-ink text-3xl sm:text-4xl">{t("playground.title")}</h1>
                        <p className="text-gm-ink-soft mt-1 max-w-2xl text-sm">{t("playground.lead")}</p>
                    </div>
                    <div
                        role="group"
                        aria-label={t("playground.engine")}
                        className="gm-inset flex items-center gap-0.5 rounded-full p-0.5">
                        {(["css", "tailwind"] as const).map(option => (
                            <button
                                key={option}
                                type="button"
                                aria-pressed={engine === option}
                                onClick={() => setEngine(option)}
                                className={`focus-visible:outline-gm-cyan min-h-9 cursor-pointer rounded-full px-4 text-sm font-bold focus-visible:outline-2 ${
                                    engine === option ? "bg-gm-grape text-gm-ink" : "text-gm-ink-dim hover:text-gm-ink"
                                }`}>
                                {option === "css" ? "CSS" : "Tailwind v4"}
                            </button>
                        ))}
                    </div>
                    <button type="button" onClick={active.reset} className="btn-arcade btn-arcade-sm btn-arcade-night">
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        {t("level.reset")}
                    </button>
                </header>
                <Workspace
                    key={engine}
                    engine={engine}
                    files={active.files}
                    onFiles={active.setFiles}
                    editable={["html", "css"]}
                    previewWidth={900}
                    responsive
                    previewRef={preview}
                    editorHeight={360}
                    previewHeight={420}
                />
            </section>
        </PageLayout>
    );
}

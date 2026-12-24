"use client";

import { plainValue } from "@mastery/i18n/typing";
import * as Dialog from "@radix-ui/react-dialog";
import { Save, X } from "lucide-react";
import { useState, type KeyboardEvent } from "react";

import { RichText } from "~/components/RichText";
import { useI18n } from "~/contexts/LanguageContext";

import { shortcutLetter } from "./TerminalView";

/**
 * `nano` in the page: a plain text area in a dialog. Tab inserts four spaces, Ctrl+S (or ⌘S) saves.
 * The text goes into the simulated filesystem, never to the visitor's disk.
 */
export function ScriptEditor({
    path,
    initial,
    onSave,
    onCancel,
}: {
    path: string;
    initial: string;
    onSave: (content: string) => string | null;
    onCancel: () => void;
}) {
    const { t } = useI18n();
    const [text, setText] = useState(initial);
    const [error, setError] = useState<string | null>(null);

    function save() {
        const message = onSave(text);
        setError(message);
    }

    function onKeyDown(event: KeyboardEvent<HTMLTextAreaElement>) {
        if ((event.ctrlKey || event.metaKey) && shortcutLetter(event) === "s") {
            event.preventDefault();
            save();
        } else if (event.key === "Tab" && !event.shiftKey) {
            event.preventDefault();
            const target = event.currentTarget;
            const { selectionStart, selectionEnd } = target;
            const next = `${text.slice(0, selectionStart)}    ${text.slice(selectionEnd)}`;
            setText(next);
            requestAnimationFrame(() => target.setSelectionRange(selectionStart + 4, selectionStart + 4));
        }
    }

    return (
        <Dialog.Root open onOpenChange={open => !open && onCancel()}>
            <Dialog.Portal>
                <Dialog.Overlay className="fixed inset-0 z-(--z-overlay) bg-black/70" />
                <Dialog.Content
                    aria-describedby={undefined}
                    className="gm-panel fixed start-1/2 top-1/2 z-(--z-modal) flex max-h-[90vh] w-[min(52rem,calc(100vw-1.5rem))] -translate-x-1/2 -translate-y-1/2 flex-col gap-3 p-4 rtl:translate-x-1/2">
                    <div className="flex items-center gap-3">
                        <Dialog.Title className="text-gm-ink min-w-0 flex-1 truncate text-sm font-semibold">
                            <RichText text={t("editor.title", { file: `\`${path.replace("/home/user/", "~/")}\`` })} />
                        </Dialog.Title>
                        <Dialog.Close className="text-gm-ink-dim hover:text-gm-ink focus-visible:outline-gm-cyan cursor-pointer rounded-lg p-1.5 focus-visible:outline-3" aria-label={t("editor.cancel")}>
                            <X className="h-5 w-5" aria-hidden="true" />
                        </Dialog.Close>
                    </div>
                    <textarea
                        dir="ltr"
                        autoFocus
                        value={text}
                        onChange={event => setText(plainValue(event.target))}
                        onKeyDown={onKeyDown}
                        spellCheck={false}
                        autoCapitalize="off"
                        autoCorrect="off"
                        aria-label={t("editor.area")}
                        className="gm-field min-h-[18rem] flex-1 resize-none [font-family:var(--font-code)] text-sm leading-6"
                        style={{ fontVariantLigatures: "none" }}
                    />
                    {error ? (
                        <p dir="ltr" className="text-gm-coral text-sm">
                            {error}
                        </p>
                    ) : null}
                    <div className="flex flex-wrap items-center gap-3">
                        <p className="text-gm-ink-dim me-auto text-xs">{t("editor.hint")}</p>
                        <button type="button" onClick={onCancel} className="btn-arcade btn-arcade-night btn-arcade-sm">
                            {t("editor.cancel")}
                        </button>
                        <button
                            type="button"
                            onClick={() => {
                                const message = onSave(text);
                                setError(message);
                                if (message === null) onCancel();
                            }}
                            className="btn-arcade btn-arcade-lime btn-arcade-sm">
                            <Save className="h-4 w-4" aria-hidden="true" />
                            {t("editor.save")}
                        </button>
                    </div>
                </Dialog.Content>
            </Dialog.Portal>
        </Dialog.Root>
    );
}

"use client";

import { useEffect, useState, type ReactNode } from "react";
import { Loader2 } from "lucide-react";

import { cn } from "@mastery/ui/cn";

import { OAUTH_PROVIDERS, OAUTH_PROVIDER_NAMES, type BillingClient, type OAuthProvider } from "../billing";
import { useAccountServices, useOptionalAccountServices } from "../services";
import { describeAccountError } from "../strings";

/**
 * "Continue with Google / Apple / GitHub": the top of every signed-out view (the shared dialog, Git
 * Mastery's own and the hub's), and the marks the account settings reuse.
 */

const APPLE_PATH =
    "M12.152 6.896c-.948 0-2.415-1.078-3.96-1.04-2.04.027-3.91 1.183-4.961 3.014-2.117 3.675-.546 9.103 1.519 12.09 1.013 1.454 2.208 3.09 3.792 3.039 1.52-.065 2.09-.987 3.935-.987 1.831 0 2.35.987 3.96.948 1.637-.026 2.676-1.48 3.676-2.948 1.156-1.688 1.636-3.325 1.662-3.415-.039-.013-3.182-1.221-3.22-4.857-.026-3.04 2.48-4.494 2.597-4.559-1.429-2.09-3.623-2.324-4.39-2.376-2-.156-3.675 1.09-4.61 1.09zM15.53 3.83c.843-1.012 1.4-2.427 1.245-3.83-1.207.052-2.662.805-3.532 1.818-.78.896-1.454 2.338-1.273 3.714 1.338.104 2.715-.688 3.559-1.701";
const GITHUB_PATH =
    "M12 .297c-6.63 0-12 5.373-12 12 0 5.303 3.438 9.8 8.205 11.385.6.113.82-.258.82-.577 0-.285-.01-1.04-.015-2.04-3.338.724-4.042-1.61-4.042-1.61C4.422 18.07 3.633 17.7 3.633 17.7c-1.087-.744.084-.729.084-.729 1.205.084 1.838 1.236 1.838 1.236 1.07 1.835 2.809 1.305 3.495.998.108-.776.417-1.305.76-1.605-2.665-.3-5.466-1.332-5.466-5.93 0-1.31.465-2.38 1.235-3.22-.135-.303-.54-1.523.105-3.176 0 0 1.005-.322 3.3 1.23.96-.267 1.98-.399 3-.405 1.02.006 2.04.138 3 .405 2.28-1.552 3.285-1.23 3.285-1.23.645 1.653.24 2.873.12 3.176.765.84 1.23 1.91 1.23 3.22 0 4.61-2.805 5.625-5.475 5.92.42.36.81 1.096.81 2.22 0 1.606-.015 2.896-.015 3.286 0 .315.21.69.825.57C20.565 22.092 24 17.592 24 12.297c0-6.627-5.373-12-12-12";
const GOOGLE_PATHS: readonly (readonly [string, string])[] = [
    [
        "#4285F4",
        "M17.64 9.2c0-.64-.06-1.25-.16-1.84H9v3.48h4.84a4.14 4.14 0 0 1-1.8 2.72v2.26h2.92c1.7-1.57 2.68-3.88 2.68-6.62z",
    ],
    [
        "#34A853",
        "M9 18c2.43 0 4.47-.8 5.96-2.18l-2.92-2.26c-.8.54-1.84.86-3.04.86-2.34 0-4.32-1.58-5.03-3.7H.96v2.33A9 9 0 0 0 9 18z",
    ],
    ["#FBBC05", "M3.97 10.72a5.4 5.4 0 0 1 0-3.44V4.95H.96a9 9 0 0 0 0 8.1l3.01-2.33z"],
    ["#EA4335", "M9 3.58c1.32 0 2.5.45 3.44 1.35l2.58-2.58A9 9 0 0 0 .96 4.95l3.01 2.33C4.68 5.16 6.66 3.58 9 3.58z"],
];

export function ProviderMark({ provider, className }: { provider: OAuthProvider; className?: string }) {
    const size = cn("h-4 w-4 shrink-0", className);
    if (provider === "google") {
        return (
            <svg viewBox="0 0 18 18" className={size} aria-hidden="true">
                {GOOGLE_PATHS.map(([fill, d]) => (
                    <path key={fill} fill={fill} d={d} />
                ))}
            </svg>
        );
    }
    return (
        <svg viewBox="0 0 24 24" className={size} fill="currentColor" aria-hidden="true">
            <path d={provider === "apple" ? APPLE_PATH : GITHUB_PATH} />
        </svg>
    );
}

/** What the Worker said last, so a reopened dialog shows the right buttons at once. */
const known = new Map<string, readonly OAuthProvider[]>();
/** A Worker from before the list existed, or one that cannot be reached: Google, as it always was. */
const FALLBACK: readonly OAuthProvider[] = ["google"];

/** The providers this Worker has set up, in the order the buttons are shown. */
export function useAuthProviders(billing: BillingClient): readonly OAuthProvider[] {
    const [providers, setProviders] = useState<readonly OAuthProvider[]>(() => known.get(billing.baseUrl) ?? FALLBACK);
    useEffect(() => {
        let live = true;
        void billing.providers().then(result => {
            if (!live || !result.ok) return;
            const list = OAUTH_PROVIDERS.filter(id => result.providers.includes(id));
            known.set(billing.baseUrl, list);
            setProviders(list);
        });
        return () => {
            live = false;
        };
    }, [billing]);
    return providers;
}

/** Each provider's own colours, as their brand rules ask; the key shape is the arcade's. */
const KEY: Readonly<Record<OAuthProvider, string>> = {
    google: "border-[#dadce0] bg-white text-[#1f1f1f] [--key-edge:#9aa0a6]",
    apple: "border-white bg-white text-black [--key-edge:#a1a1aa]",
    github: "border-[#57606a] bg-[#24292f] text-white [--key-edge:#0d1117]",
};

/** Where each branch of the picture starts, for one, two or three providers. */
const ROWS: readonly (readonly number[])[] = [[32], [16, 48], [11, 32, 53]];
const BRANCH: Readonly<Record<OAuthProvider, string>> = {
    google: "text-gm-cyan",
    apple: "text-gm-ink",
    github: "text-gm-grape-hi",
};

/**
 * The sign-ins drawn as what they are here: branches that merge into one save. Decoration only, so
 * screen readers skip the graph and get the caption. It stays left to right in Persian too, like the
 * commit graphs in the apps.
 */
function MergeGraph({ providers, caption }: { providers: readonly OAuthProvider[]; caption: string }) {
    const rows = ROWS[providers.length - 1] ?? ROWS[2]!;
    return (
        <figure className="gm-inset overflow-hidden px-4 py-3" dir="ltr">
            <svg viewBox="0 0 280 64" className="mx-auto block h-16 w-full max-w-[280px]" aria-hidden="true">
                {providers.map((provider, index) => {
                    const y = rows[index]!;
                    return (
                        <g key={provider} className={BRANCH[provider]}>
                            <path
                                d={`M30 ${y} H92 C130 ${y} 132 32 170 32`}
                                fill="none"
                                stroke="currentColor"
                                strokeWidth="3"
                                strokeLinecap="round"
                            />
                            <circle cx="70" cy={y} r="4" fill="currentColor" />
                            <svg x="6" y={y - 8} width="16" height="16" viewBox="0 0 16 16" className="text-gm-ink">
                                <ProviderMark provider={provider} />
                            </svg>
                        </g>
                    );
                })}
                <path d="M170 32 H228" className="text-gm-lime" stroke="currentColor" strokeWidth="4" />
                <circle cx="170" cy="32" r="7" className="fill-gm-void stroke-gm-lime" strokeWidth="4" />
                <circle cx="228" cy="32" r="7" className="fill-gm-lime" />
                <text x="242" y="36" className="fill-gm-lime font-mono text-[11px] font-bold">
                    HEAD
                </text>
            </svg>
            <figcaption className="text-gm-ink-soft mt-1.5 text-center text-xs font-semibold" dir="auto">
                {caption}
            </figcaption>
        </figure>
    );
}

/** Hidden when the dialog is wide and puts the buttons beside the username form. */
function Divider({ children }: { children: ReactNode }) {
    return (
        <p className="text-gm-ink-dim flex items-center gap-3 text-xs @xl:hidden" aria-hidden="true">
            <span className="bg-gm-line h-px flex-1" />
            {children}
            <span className="bg-gm-line h-px flex-1" />
        </p>
    );
}

function ProviderSignInBody() {
    const { billing, signInWith, t } = useAccountServices();
    const providers = useAuthProviders(billing);
    const [busy, setBusy] = useState<OAuthProvider | null>(null);
    const [error, setError] = useState<string | null>(null);
    if (providers.length === 0) return null;

    const start = async (provider: OAuthProvider) => {
        setBusy(provider);
        setError(null);
        const result = await signInWith(provider);
        // On success the browser is already leaving for the provider.
        if (!result.ok) {
            setBusy(null);
            setError(describeAccountError(t, result.code));
        }
    };

    return (
        <div className="mb-4 space-y-3 @xl:mb-0">
            <MergeGraph providers={providers} caption={t("signInArtCaption")} />
            <div role="group" aria-label={t("providersLabel")} className="space-y-2.5 pb-1">
                {providers.map(provider => (
                    <button
                        key={provider}
                        type="button"
                        disabled={busy !== null}
                        onClick={() => void start(provider)}
                        className={cn(
                            "focus-visible:outline-gm-cyan relative flex min-h-11 w-full cursor-pointer items-center justify-center gap-2.5 rounded-[0.85rem] border-2 px-10 py-2 text-sm font-semibold",
                            "shadow-[0_4px_0_var(--key-edge)] transition-[transform,box-shadow] duration-100 hover:-translate-y-0.5 hover:shadow-[0_6px_0_var(--key-edge)]",
                            "focus-visible:outline-3 focus-visible:outline-offset-4 active:translate-y-[3px] active:shadow-[0_1px_0_var(--key-edge)]",
                            "disabled:cursor-default disabled:opacity-60 disabled:hover:translate-y-0 motion-reduce:transform-none motion-reduce:transition-none",
                            KEY[provider],
                        )}>
                        {busy === provider ? (
                            <Loader2
                                className="h-4 w-4 shrink-0 animate-spin motion-reduce:animate-none"
                                aria-hidden="true"
                            />
                        ) : (
                            <ProviderMark provider={provider} />
                        )}
                        {t("providerSignIn", { provider: OAUTH_PROVIDER_NAMES[provider] })}
                    </button>
                ))}
            </div>
            {error && (
                <p role="alert" className="text-gm-coral text-sm leading-relaxed">
                    {error}
                </p>
            )}
            <Divider>{t("orDivider")}</Divider>
        </div>
    );
}

/** The provider buttons, or nothing outside an account provider (or in a build without accounts). */
export function ProviderSignIn() {
    const services = useOptionalAccountServices();
    return services?.enabled ? <ProviderSignInBody /> : null;
}

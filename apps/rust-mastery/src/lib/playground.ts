/**
 * An optional link to the Rust Playground (https://play.rust-lang.org), where a learner can run a
 * program with the real compiler. Nothing is sent anywhere until they follow the link, and then only
 * the program of the lesson or task they are looking at.
 */
export const PLAYGROUND_URL = "https://play.rust-lang.org/";

export function playgroundHref(code: string): string {
    const params = new URLSearchParams({ version: "stable", mode: "debug", edition: "2024", code });
    return `${PLAYGROUND_URL}?${params.toString()}`;
}

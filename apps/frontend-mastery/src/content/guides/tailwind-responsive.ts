import type { Guide } from "@mastery/app/guide";

export const tailwindResponsiveGuide: Guide = {
    slug: "tailwind-responsive-design-breakpoints",
    title: "Tailwind responsive design: breakpoints, mobile first and container queries",
    description:
        "How Tailwind responsive classes work: mobile first, the sm md lg xl breakpoints in pixels, max- variants, custom breakpoints and container queries with @md.",
    levelId: "tw-responsive",
    intro: [
        "**In Tailwind you style the phone first and add a prefix for bigger screens.** A class without a prefix applies at every width. A class with a breakpoint prefix such as `md:` applies from that width upwards. So `grid-cols-1 md:grid-cols-3` means one column on a phone and three columns from 768px on.",
        "This guide lists the default breakpoints, shows the patterns you will use most, and then covers the two things people search for next: how to target only small screens and how to change a layout by the width of its container instead of the window.",
    ],
    sections: [
        {
            id: "breakpoints",
            heading: "The default breakpoints",
            blocks: [
                {
                    kind: "p",
                    text: "Tailwind v4 ships five breakpoints. Each prefix is a `min-width` media query, so it keeps applying on every larger screen.",
                },
                {
                    kind: "list",
                    items: [
                        "`sm:` from 40rem (640px)",
                        "`md:` from 48rem (768px)",
                        "`lg:` from 64rem (1024px)",
                        "`xl:` from 80rem (1280px)",
                        "`2xl:` from 96rem (1536px)",
                    ],
                },
                {
                    kind: "p",
                    text: 'There is no prefix for the smallest size, because the unprefixed class is the smallest size. That is what **mobile first** means: `sm:` does not mean "on small screens", it means "from the small breakpoint upwards".',
                },
            ],
        },
        {
            id: "mobile-first",
            heading: "Write the phone layout first",
            blocks: [
                {
                    kind: "p",
                    text: "Start with the classes for the narrowest screen and override them where the layout should change. A card list that stacks on a phone, shows two columns on a tablet and three on a desktop:",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<ul class="grid grid-cols-1 gap-4 p-4 sm:grid-cols-2 lg:grid-cols-3 lg:p-8">
  <li class="rounded-lg bg-white p-4 shadow">One</li>
  <li class="rounded-lg bg-white p-4 shadow">Two</li>
  <li class="rounded-lg bg-white p-4 shadow">Three</li>
</ul>`,
                },
                {
                    kind: "p",
                    text: "A common mistake is to write `sm:hidden` and expect the element to disappear only on phones. It disappears from 640px up. To hide something on phones only, write `hidden sm:block`: hidden by default, shown from `sm:` upwards.",
                },
            ],
        },
        {
            id: "max-range",
            heading: "Only small screens, or a range",
            blocks: [
                {
                    kind: "p",
                    text: "Sometimes you want the opposite direction. The `max-*` variants apply below a breakpoint: `max-md:hidden` hides the element under 768px. You can combine both ends to target one range, for example `md:max-xl:flex` applies from 768px up to, but not including, 1280px.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<nav class="max-md:hidden">Desktop navigation</nav>
<button class="md:hidden">Menu</button>
<aside class="md:max-xl:w-48">Only on tablets and small laptops</aside>`,
                },
                {
                    kind: "tip",
                    text: "Prefer the mobile-first form (`hidden md:block`) when you can. It keeps the default small and adds rules as there is room.",
                },
            ],
        },
        {
            id: "custom",
            heading: "Your own breakpoints",
            blocks: [
                {
                    kind: "p",
                    text: "In v4 you change breakpoints in CSS with the `@theme` block. A variable named `--breakpoint-*` becomes a prefix.",
                },
                {
                    kind: "code",
                    lang: "css",
                    code: `@import "tailwindcss";

@theme {
  --breakpoint-xs: 30rem;
  --breakpoint-3xl: 120rem;
}`,
                },
                {
                    kind: "p",
                    text: "Now `xs:` and `3xl:` work like the built-in prefixes. For a single use, an arbitrary value is enough: `min-[900px]:flex` or `max-[600px]:p-2`.",
                },
            ],
        },
        {
            id: "container",
            heading: "Container queries: respond to the parent",
            blocks: [
                {
                    kind: "p",
                    text: "Breakpoints look at the window. A card in a narrow sidebar needs to look at its own space instead. Mark the parent with `@container` and use `@`-prefixed variants on the children, such as `@md:`, which applies when the container is at least 28rem wide. Container queries are built into Tailwind v4, so no plugin is needed.",
                },
                {
                    kind: "code",
                    lang: "html",
                    code: `<div class="@container">
  <div class="flex flex-col gap-2 @md:flex-row @md:items-center">
    <img class="size-16 rounded-full" src="avatar.jpg" alt="">
    <p>The row layout starts when the parent is wide enough.</p>
  </div>
</div>`,
                },
            ],
        },
    ],
    faq: [
        {
            q: "What are the Tailwind breakpoints in pixels?",
            a: "`sm` 640px, `md` 768px, `lg` 1024px, `xl` 1280px and `2xl` 1536px. They are defined in rem, so they follow the user's font size.",
        },
        {
            q: "Why does sm: not work on small screens?",
            a: 'Because `sm:` means "from 640px upwards". Put the small-screen style without a prefix and use `sm:` for the larger one.',
        },
        {
            q: "How do I hide an element only on mobile?",
            a: "Use `hidden md:block` (or `max-md:hidden`). The first is mobile first: hidden by default, visible from 768px.",
        },
        {
            q: "Can I use Tailwind responsive classes without a build step?",
            a: "Yes, with the Play CDN script for experiments. For a real site, use the build step so that unused classes are removed.",
        },
        {
            q: "What is the difference between a breakpoint and a container query?",
            a: "A breakpoint compares the width of the browser window. A container query compares the width of a parent element, so one component can fit a sidebar and a wide page alike.",
        },
    ],
    related: ["media-queries-responsive-breakpoints", "tailwind-flexbox-utilities", "tailwind-width-height-size"],
    updated: "2026-12-27",
};

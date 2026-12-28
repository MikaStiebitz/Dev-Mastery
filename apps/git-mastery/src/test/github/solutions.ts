import { CI_BASIC, CI_PATH } from "~/github/lessons/project";

/** One step of a lesson's solution: a command, or saving a file in the editor. */
export type SolutionStep = string | { file: string; content: string | ((old: string) => string) };

const edit = (file: string, from: string | RegExp, to: string): SolutionStep => ({
    file,
    content: old => old.replace(from, to),
});

const NARROW = CI_BASIC.replace(
    "    branches: [main]\n",
    "    branches: [main]\n    paths-ignore: ['**.md', 'docs/**']\n",
);

export const JOBS = `name: CI
on:
  push:
    branches: [main]
  pull_request:
    branches: [main]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm test
  build:
    needs: test
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm run build
      - uses: actions/upload-artifact@v7
        with:
          name: dist
          path: dist
  deploy:
    needs: build
    if: github.ref == 'refs/heads/main'
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - uses: actions/download-artifact@v8
        with:
          name: dist
          path: dist
      - run: ./scripts/deploy.sh
`;

export const RELEASE = `name: Release
on:
  push:
    tags: ['v*']
permissions:
  contents: write
jobs:
  release:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: gh release create "$GITHUB_REF_NAME" --generate-notes
        env:
          GH_TOKEN: \${{ github.token }}
`;

export const RESOLVED = "export const FREE_SHIPPING_FROM = 30;\nexport const SHIPPING_COST = 5.9;\n";

export const CACHED = CI_BASIC.replace("node-version: 24\n", "node-version: 24\n          cache: npm\n");

export const DEPLOY = `name: Deploy
on:
  workflow_dispatch:
    inputs:
      environment:
        type: choice
        options: [staging, production]
        default: staging
jobs:
  deploy:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v7
      - run: npm ci
      - run: npm run build
      - run: ./scripts/deploy.sh "$TARGET"
        env:
          TARGET: \${{ inputs.environment }}
`;

export const RELEASE_FILES = RELEASE.replace(
    /      - run: gh release create[\s\S]*$/,
    `      - run: npm ci
      - run: npm run build
      - uses: softprops/action-gh-release@v3
        with:
          files: dist/*
          generate_release_notes: true
`,
);

export const SOLUTIONS: Record<string, SolutionStep[]> = {
    "merge-conflict": [
        "git fetch",
        "git merge origin/main",
        { file: "src/shipping.js", content: RESOLVED },
        "git add src/shipping.js",
        'git commit -m "Merge main"',
        "git push",
        "gh pr checks",
        "gh pr merge --merge",
    ],
    fork: [
        "gh repo fork --remote",
        "git switch -c fix-greeting",
        edit("src/greeting.js", "Welcom ", "Welcome "),
        'git commit -am "Fix the greeting"',
        "git push -u origin fix-greeting",
        'gh pr create --title "Fix the greeting" --body "Welcome was misspelled"',
        "gh repo sync you/shop",
    ],
    cache: [
        { file: CI_PATH, content: CACHED },
        'git commit -am "Cache the npm download"',
        "git push",
        "gh run list",
        "gh run rerun 101",
        "gh run view 101 --log",
    ],
    "manual-run": [
        { file: ".github/workflows/deploy.yml", content: DEPLOY },
        "git add .github",
        'git commit -m "Add manual deploy"',
        "git push",
        "gh workflow run deploy.yml -f environment=staging",
        "gh run view",
        "gh workflow run deploy.yml -f environment=production",
    ],
    "release-files": [
        { file: ".github/workflows/release.yml", content: RELEASE_FILES },
        'git commit -am "Attach the build to releases"',
        "git push",
        "git tag v1.1.0",
        "git push origin v1.1.0",
    ],
    "first-pull-request": [
        "git switch -c free-shipping",
        edit("src/shipping.js", "50", "30"),
        "git add src/shipping.js",
        'git commit -m "Free shipping from 30"',
        "git push -u origin free-shipping",
        'gh pr create --title "Free shipping from 30" --body "Lena asked for it"',
        "gh pr merge --merge",
    ],
    "review-feedback": [
        "gh pr view 1",
        "git switch discount-codes",
        edit("src/discount.js", "CODES[code]", "CODES[code.toUpperCase()]"),
        'git commit -am "Accept codes in any case"',
        "git push",
        "gh pr merge 1 --squash",
    ],
    "first-workflow": [
        { file: CI_PATH, content: CI_BASIC.replace(/on:\n[\s\S]*?\njobs:/, "on: [push]\n\njobs:") },
        "git add .github",
        'git commit -m "Add CI"',
        "git push",
        "gh run list",
        "gh run view",
    ],
    issues: [
        "gh issue list",
        "gh issue view 12",
        "git switch -c fix-cart-total",
        edit("src/cart.js", "sum + item.price", "sum + item.price * item.quantity"),
        'git commit -am "Count the quantity"',
        "git push -u origin fix-cart-total",
        'gh pr create --title "Count the quantity" --body "Closes #12"',
        "gh pr merge --squash",
    ],
    "review-teammate": [
        "gh pr list",
        "gh pr diff 7",
        'gh pr review 7 --request-changes --body "That charges 10%"',
        "gh pr diff 7",
        "gh pr review 7 --approve",
        "gh pr merge 7 --squash",
    ],
    "protected-main": [
        "git push",
        "git switch -c fix-typo",
        "git push -u origin fix-typo",
        "gh pr create --fill",
        "gh pr checks",
        "gh pr merge --squash",
        "git switch main",
        "git fetch",
        "git reset --hard origin/main",
    ],
    "red-build": [
        "gh pr checks",
        "gh run view --log-failed",
        edit("src/price.js", "1.9", "1.19"),
        'git commit -am "Tax is 19%"',
        "git push",
        "gh pr merge --squash",
    ],
    triggers: [
        { file: CI_PATH, content: NARROW },
        'git commit -am "Narrow CI triggers"',
        "git push",
        "git switch -c greeting",
        "touch src/hello.js",
        "git add .",
        'git commit -m "Add greeting"',
        "git push -u origin greeting",
        "gh pr create --fill",
    ],
    matrix: [
        {
            file: CI_PATH,
            content: CI_BASIC.replace(
                "    steps:",
                "    strategy:\n      matrix:\n        node: [22, 24, 26]\n    steps:",
            ).replace("node-version: 24", "node-version: ${{ matrix.node }}"),
        },
        'git commit -am "Matrix"',
        "git push",
    ],
    jobs: [{ file: CI_PATH, content: JOBS }, 'git commit -am "Build and deploy"', "git push"],
    secrets: [
        'gh secret set DEPLOY_TOKEN --body "shp_live_q7m4x9"',
        edit(CI_PATH, /DEPLOY_TOKEN: \S+/, "DEPLOY_TOKEN: ${{ secrets.DEPLOY_TOKEN }}"),
        'git commit -am "Read the deploy token from a secret"',
        "git push",
    ],
    release: [
        { file: ".github/workflows/release.yml", content: RELEASE },
        "git add .github",
        'git commit -m "Add release workflow"',
        "git push",
        "git tag v1.0.0",
        "git push origin v1.0.0",
    ],
};

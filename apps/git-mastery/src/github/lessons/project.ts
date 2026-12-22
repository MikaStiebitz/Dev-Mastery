import type { LessonBuilder } from "../session";
import type { Project } from "../types";

/** The shop the fictional team works on, and the helpers the lessons share. */

export const PACKAGE_JSON = `{
  "name": "shop",
  "version": "1.0.0",
  "scripts": {
    "test": "node --test",
    "build": "vite build"
  }
}
`;

export const BASE_FILES: Record<string, string> = {
    "README.md": "# Lumo Shop\n\nThe online shop of the Lumo team.\n",
    "package.json": PACKAGE_JSON,
    "package-lock.json": '{ "name": "shop", "lockfileVersion": 3 }\n',
    "src/shipping.js": "export const FREE_SHIPPING_FROM = 50;\n",
    "scripts/deploy.sh": '#!/bin/sh\n./upload dist/ --token "$DEPLOY_TOKEN"\n',
};

export const CI_PATH = ".github/workflows/ci.yml";

export const CI_BASIC = `name: CI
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
      - uses: actions/setup-node@v7
        with:
          node-version: 24
      - run: npm ci
      - run: npm test
`;

/** A clone of the team repository with `files` on top of the shop, already on GitHub. */
export function team(b: LessonBuilder, files: Record<string, string> = {}, project: Project = {}): void {
    b.init({ user: "you", repo: "shop" });
    b.commit("Start the shop", { author: "Lena", hoursAgo: 72, files: { ...BASE_FILES, ...files } });
    b.publish();
    b.github.project = project;
    b.live();
    b.fact("start", b.repo.getHeadCommitId());
}

/** Commit on a branch and put it on GitHub, leaving the player on `back`. */
export function pushedBranch(
    b: LessonBuilder,
    branch: string,
    message: string,
    author: string,
    files: Record<string, string>,
    back = "main",
): void {
    b.branch(branch).switch(branch);
    b.commit(message, { author, hoursAgo: 3, files });
    b.type(`git push -u origin ${branch}`);
    b.scrollback.length = 0;
    b.switch(back);
}

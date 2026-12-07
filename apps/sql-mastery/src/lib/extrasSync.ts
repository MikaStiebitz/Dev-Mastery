import {
    emptyExtras,
    type ArcadeRecord,
    type Extras,
    type ExtrasApp,
    type ExtrasSource,
} from "@mastery/account/extras";

import { COURSES } from "~/content";
import { ARCADE_GAMES, type ArcadeGameId, type ArcadeState } from "~/lib/arcade/games";
import { adoptArcade, readArcade, subscribeArcade } from "~/lib/arcade/store";
import { adoptCertificates, readIssuedDates, readKeptCourses, subscribeCertificates } from "~/lib/certificate";
import { adoptExamResults, readExamResults, subscribeExamResults } from "~/lib/exam/results";
import { SHOP_ITEMS } from "~/lib/shop";
import { adoptOwned, readShop, subscribeShop } from "~/lib/shopStore";
import { LIMITED_ITEMS } from "~/lib/seasonalShop";

/**
 * What SQL Mastery keeps on this device besides level progress, as the account sync sees it: exam
 * results, earned certificates, the shop's bought items and the arcade's scores. The rules (which
 * ids exist, how two copies merge) are the account package's and the Worker's; this file only says
 * where each part lives here. `<AccountRoot>` runs the sync.
 *
 * Two things stay on the device on purpose: the name a certificate was issued to (a real name does not
 * belong in an account that holds none), and which theme or extra is switched on (a per-device choice).
 */

/** The ids the Worker's registry must name too: `test/extrasSync.test.ts` and the account package's parity test. */
export const SQL_EXTRAS_APP: ExtrasApp = {
    id: "sql",
    courses: COURSES.map(course => course.id),
    shopItems: [...SHOP_ITEMS, ...LIMITED_ITEMS].map(item => item.id),
    arcadeGames: ARCADE_GAMES.map(game => game.id),
};

function readArcadeRecords(): Record<string, ArcadeRecord> {
    const records: Record<string, ArcadeRecord> = {};
    for (const [id, record] of Object.entries(readArcade().games)) if (record) records[id] = { ...record };
    return records;
}

export const sqlExtrasSource: ExtrasSource = {
    read(): Extras {
        const extras = emptyExtras();
        for (const [course, record] of Object.entries(readExamResults())) {
            extras.exams[course] = { ...record, lastTaskIds: [...record.lastTaskIds] };
        }
        extras.certificates = { kept: readKeptCourses(), issued: readIssuedDates() };
        extras.shop = { owned: [...readShop().owned] };
        extras.arcade = readArcadeRecords();
        return extras;
    },

    write(merged) {
        adoptExamResults(
            Object.fromEntries(
                Object.entries(merged.exams).map(([course, record]) => [
                    course,
                    {
                        passed: record.passed,
                        bestSolved: record.bestSolved,
                        total: record.total,
                        attempts: record.attempts,
                        lastTaskIds: [...record.lastTaskIds],
                        ...(record.passedAt === undefined ? {} : { passedAt: record.passedAt }),
                    },
                ]),
            ),
        );
        adoptCertificates(merged.certificates.kept, merged.certificates.issued);
        adoptOwned(merged.shop.owned);
        const games: Partial<Record<ArcadeGameId, ArcadeRecord>> = {};
        for (const [id, record] of Object.entries(merged.arcade)) games[id as ArcadeGameId] = { ...record };
        const state: ArcadeState = { version: 1, games };
        adoptArcade(state);
    },

    subscribe(onChange) {
        const stops = [
            subscribeExamResults(onChange),
            subscribeCertificates(onChange),
            subscribeShop(onChange),
            subscribeArcade(onChange),
        ];
        return () => stops.forEach(stop => stop());
    },
};

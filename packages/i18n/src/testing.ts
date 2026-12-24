import { registerCatalog, type Catalog } from "./text";

/**
 * Loads an app's catalogs at once, for tests that read or grade its content in every language:
 *
 *     beforeAll(() => loadCatalogs(catalogs)); // catalogs from "~/locales"
 */
export async function loadCatalogs(
    catalogs: Readonly<Record<string, () => Promise<{ default: Catalog }>>>,
): Promise<void> {
    await Promise.all(
        Object.entries(catalogs).map(async ([language, load]) => registerCatalog(language, (await load()).default)),
    );
}

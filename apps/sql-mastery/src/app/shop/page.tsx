import type { Metadata } from "next";

import { ShopPage } from "~/components/shop/ShopPage";
import { PageTitle } from "~/contexts/LanguageContext";
import { en } from "~/translations/en";

export const metadata: Metadata = {
    title: `${en["shop.title"]} · SQL Mastery`,
    description: en["shop.lead"],
};

export default function Shop() {
    return (
        <>
            <PageTitle id="shop.title" />
            <ShopPage />
        </>
    );
}

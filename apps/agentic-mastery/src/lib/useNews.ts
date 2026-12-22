"use client";

import { useEffect, useState } from "react";

import { ACCOUNT_API_URL } from "~/env";
import { fetchNews, type NewsItem } from "~/lib/news";

/** `undefined` while loading, null when the feed cannot be reached. */
export function useNews(): NewsItem[] | null | undefined {
    const [items, setItems] = useState<NewsItem[] | null | undefined>(undefined);
    useEffect(() => {
        let live = true;
        void fetchNews(ACCOUNT_API_URL).then(result => {
            if (live) setItems(result);
        });
        return () => {
            live = false;
        };
    }, []);
    return items;
}

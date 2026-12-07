import type { ReactNode } from "react";

import { Footer } from "./Footer";
import { Navbar } from "./Navbar";
import { UpdateNotice } from "./UpdateNotice";

export function PageLayout({ children }: { children: ReactNode }) {
    return (
        <div className="bg-gm-void text-gm-ink flex min-h-screen flex-col">
            <Navbar />
            <UpdateNotice />
            <main className="flex-1">{children}</main>
            <Footer />
        </div>
    );
}

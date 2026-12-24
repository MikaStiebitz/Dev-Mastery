import { Home } from "~/components/home/Home";
import { PageLayout } from "~/components/layout/PageLayout";
import { PageTitle } from "~/contexts/LanguageContext";

export default function HomePage() {
    return (
        <PageLayout>
            <PageTitle id="meta.title" />
            <Home />
        </PageLayout>
    );
}

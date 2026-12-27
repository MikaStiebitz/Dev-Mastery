import { Home } from "~/components/home/Home";
import { PageTitle } from "~/contexts/LanguageContext";

export default function HomePage() {
    return (
        <>
            <PageTitle id="meta.title" />
            <Home />
        </>
    );
}

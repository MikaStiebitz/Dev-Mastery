import { HomePage } from "~/components/home/HomePage";
import { PageTitle } from "~/contexts/LanguageContext";

export default function Page() {
    return (
        <>
            <PageTitle id="meta.title" />
            <HomePage />
        </>
    );
}

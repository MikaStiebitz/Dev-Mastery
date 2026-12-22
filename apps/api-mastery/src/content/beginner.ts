import { followed, got, L, listIds, objective, responseHeader, sameList, sameSet, sent, truth, unchanged } from "./dsl";
import type { CourseDef } from "./types";

/**
 * Beginner: HTTP and REST from the first request. Fourteen levels in the Shelf library's API:
 * reading, the status codes, query parameters, headers, and the four verbs that change data.
 */

const JSON_HEADER = [["Content-Type", "application/json"]] as const;

export const beginner: CourseDef = {
    id: "beginner",
    tier: "beginner",
    title: L("HTTP & REST basics", "HTTP- & REST-Grundlagen"),
    description: L(
        "Send your first request, read status codes, filter lists and change data with POST, PATCH and DELETE.",
        "Schick deinen ersten Request, lies Statuscodes, filtere Listen und ändere Daten mit POST, PATCH und DELETE.",
    ),
    levels: [
        {
            kind: "challenge",
            id: "first-request",
            title: L("Your first request", "Dein erster Request"),
            story: L(
                "The Shelf library has an API. Before you can use it, say hello.",
                "Die Shelf-Bibliothek hat eine API. Bevor du sie benutzen kannst, sag erst einmal Hallo.",
            ),
            lesson: [
                L(
                    "An **API** is how one program asks another for data. The program that asks is the **client**; here, that is you. The one that answers is the **server**. They talk in **HTTP**: the client sends a **request** and the server sends back one **response**.",
                    "Eine **API** ist der Weg, auf dem ein Programm ein anderes um Daten bittet. Das fragende Programm ist der **Client**, hier bist das du. Das antwortende ist der **Server**. Sie sprechen **HTTP**: Der Client schickt einen **Request**, der Server schickt eine **Response** zurück.",
                ),
                L(
                    "A request has a **method** (what to do) and a **URL** (what to do it to). `GET` means: give me this. It only reads and never changes anything.",
                    "Ein Request hat eine **Methode** (was zu tun ist) und eine **URL** (womit). `GET` heißt: gib mir das. Es liest nur und ändert nie etwas.",
                ),
                L(
                    "The response starts with a **status code**. `200 OK` means it worked. After that come headers and the **body**, here as JSON.",
                    "Die Response beginnt mit einem **Statuscode**. `200 OK` heißt: hat geklappt. Danach kommen Header und der **Body**, hier als JSON.",
                ),
            ],
            goal: L("Send the request in the editor and read the response.", "Schick den Request im Editor ab und lies die Response."),
            hints: [
                L("Press the **Send** button.", "Drück auf **Senden**."),
                L("The method is `GET` and the path is `/books`.", "Die Methode ist `GET`, der Pfad ist `/books`."),
            ],
            docs: ["list-books"],
            starter: { method: "GET", url: "/books" },
            objectives: [
                objective("got-list", L("A GET /books request was answered with 200", "Ein GET-/books-Request wurde mit 200 beantwortet"), c => got(c, "GET", "/books", 200).length > 0),
            ],
            solve: api => void api.send("GET", "/books"),
        },
        {
            kind: "challenge",
            id: "one-book",
            title: L("One book by its id", "Ein Buch über seine ID"),
            story: L(
                "A reader wants book number 3, not the whole shelf.",
                "Eine Leserin will Buch Nummer 3, nicht das ganze Regal.",
            ),
            lesson: [
                L(
                    "In REST, everything the API knows about is a **resource** with its own address. `/books` is the whole collection; `/books/3` is one book in it, the one whose **id** is 3.",
                    "In REST ist alles, was die API kennt, eine **Ressource** mit eigener Adresse. `/books` ist die ganze Sammlung; `/books/3` ist ein einzelnes Buch darin, das mit der **ID** 3.",
                ),
                L(
                    "The id is part of the **path**. Paths are nouns (`/books`), and the method is the verb (`GET`).",
                    "Die ID gehört zum **Pfad**. Pfade sind Substantive (`/books`), die Methode ist das Verb (`GET`).",
                ),
            ],
            goal: L("Get the book with id 3.", "Hol das Buch mit der ID 3."),
            hints: [
                L("Change the path in the editor: add `/3` after `/books`.", "Ändere den Pfad im Editor: häng `/3` hinter `/books`."),
                L("The full path is `/books/3`.", "Der ganze Pfad ist `/books/3`."),
            ],
            docs: ["get-book"],
            starter: { method: "GET", url: "/books" },
            objectives: [
                objective("got-book", L("GET /books/3 was answered with 200", "GET /books/3 wurde mit 200 beantwortet"), c => got(c, "GET", "/books/3", 200).length > 0),
            ],
            solve: api => void api.send("GET", "/books/3"),
        },
        {
            kind: "challenge",
            id: "not-found",
            title: L("When it does not exist", "Wenn es das nicht gibt"),
            story: L(
                "Someone shared a link to book 99. The library only has 14 books.",
                "Jemand hat einen Link zu Buch 99 geteilt. Die Bibliothek hat nur 14 Bücher.",
            ),
            lesson: [
                L(
                    "Status codes come in families. **2xx** means success. **3xx** means look somewhere else. **4xx** means the **client** made a mistake: a wrong address, a missing login, a bad value. **5xx** means the **server** failed.",
                    "Statuscodes kommen in Familien. **2xx** heißt Erfolg. **3xx** heißt: schau woanders. **4xx** heißt: Der **Client** hat etwas falsch gemacht, etwa eine falsche Adresse, ein fehlender Login oder ein ungültiger Wert. **5xx** heißt: Der **Server** hat versagt.",
                ),
                L(
                    "A resource that does not exist gives `404 Not Found`. That is not a crash. The server understood you perfectly and says there is nothing there.",
                    "Eine Ressource, die es nicht gibt, ergibt `404 Not Found`. Das ist kein Absturz. Der Server hat dich völlig richtig verstanden und sagt, dass dort nichts ist.",
                ),
            ],
            goal: L(
                "Request book 99 and read the status. Then request book 7, which exists.",
                "Frag Buch 99 an und lies den Status. Frag dann Buch 7 an, das es gibt.",
            ),
            hints: [
                L("Use the path `/books/99`, then `/books/7`.", "Nimm den Pfad `/books/99`, dann `/books/7`."),
                L("A 404 here is expected. It does not cost you a star.", "Eine 404 ist hier gewollt. Sie kostet dich keinen Stern."),
            ],
            docs: ["get-book"],
            starter: { method: "GET", url: "/books/99" },
            expected: [404],
            objectives: [
                objective("missing", L("Book 99 answered 404", "Buch 99 antwortete mit 404"), c => got(c, "GET", "/books/99", 404).length > 0),
                objective("exists", L("Book 7 answered 200", "Buch 7 antwortete mit 200"), c => got(c, "GET", "/books/7", 200).length > 0),
            ],
            solve: api => {
                api.send("GET", "/books/99");
                api.send("GET", "/books/7");
            },
        },
        {
            kind: "quiz",
            id: "status-families",
            title: L("Status codes quiz", "Quiz: Statuscodes"),
            story: L("Five quick questions on what the numbers mean.", "Fünf kurze Fragen dazu, was die Zahlen bedeuten."),
            lesson: [
                L(
                    "The first digit tells you who to blame and what to do: **2xx** done, **3xx** go elsewhere, **4xx** fix your request, **5xx** the server has a problem, so try later.",
                    "Die erste Ziffer sagt, wer schuld ist und was zu tun ist: **2xx** erledigt, **3xx** geh woandershin, **4xx** korrigiere deinen Request, **5xx** der Server hat ein Problem, versuch es später.",
                ),
                L(
                    "Two you will meet soon: `201 Created` means the server made something new for you. With a `3xx`, the `Location` header names the other address.",
                    "Zwei, die dir bald begegnen: `201 Created` heißt, der Server hat etwas Neues für dich angelegt. Bei einem `3xx` nennt der Header `Location` die andere Adresse.",
                ),
            ],
            questions: [
                {
                    id: "four-oh-four",
                    prompt: L("A request comes back with `404 Not Found`. What does that say?", "Ein Request kommt mit `404 Not Found` zurück. Was heißt das?"),
                    options: [
                        { text: L("The server crashed", "Der Server ist abgestürzt") },
                        { text: L("The server works, but there is nothing at that address", "Der Server läuft, aber unter dieser Adresse ist nichts"), correct: true },
                        { text: L("The internet connection is down", "Die Internetverbindung ist weg") },
                        { text: L("You are not logged in", "Du bist nicht eingeloggt") },
                    ],
                    explain: L(
                        "A 404 is an answer, so the server and the connection are fine. Missing login would be a 401.",
                        "Eine 404 ist eine Antwort, also sind Server und Verbindung in Ordnung. Ein fehlender Login wäre eine 401.",
                    ),
                },
                {
                    id: "success-family",
                    prompt: L("Which family of status codes means \"it worked\"?", "Welche Familie von Statuscodes heißt \"hat geklappt\"?"),
                    options: [
                        { text: L("1xx", "1xx") },
                        { text: L("2xx", "2xx"), correct: true },
                        { text: L("4xx", "4xx") },
                        { text: L("5xx", "5xx") },
                    ],
                    explain: L("200 OK, 201 Created and 204 No Content are all 2xx.", "200 OK, 201 Created und 204 No Content sind alle 2xx."),
                },
                {
                    id: "five-hundred",
                    prompt: L("An API answers `500 Internal Server Error`. Whose problem is it?", "Eine API antwortet mit `500 Internal Server Error`. Wessen Problem ist das?"),
                    options: [
                        { text: L("The client's: the request was wrong", "Das des Clients: der Request war falsch") },
                        { text: L("The server's: something broke on its side", "Das des Servers: bei ihm ist etwas kaputtgegangen"), correct: true },
                        { text: L("Nobody's: 500 is a normal success", "Niemandes: 500 ist ein normaler Erfolg") },
                    ],
                    explain: L(
                        "5xx means the server failed. Fixing your request will not help; waiting and retrying might.",
                        "5xx heißt: Der Server hat versagt. Deinen Request zu ändern hilft nicht, warten und es noch einmal versuchen vielleicht schon.",
                    ),
                },
                {
                    id: "created",
                    prompt: L("Which status does a server send after it created something for you?", "Welchen Status schickt ein Server, nachdem er etwas für dich angelegt hat?"),
                    options: [
                        { text: L("200 OK", "200 OK") },
                        { text: L("201 Created", "201 Created"), correct: true },
                        { text: L("302 Found", "302 Found") },
                        { text: L("404 Not Found", "404 Not Found") },
                    ],
                    explain: L(
                        "201 says: yes, it worked, and there is a new resource now (its address is in the Location header).",
                        "201 sagt: Ja, es hat geklappt, und es gibt jetzt eine neue Ressource (ihre Adresse steht im Location-Header).",
                    ),
                },
                {
                    id: "redirect",
                    prompt: L("A response has status `301` and a `Location` header. What should the client do?", "Eine Response hat den Status `301` und einen `Location`-Header. Was soll der Client tun?"),
                    options: [
                        { text: L("Give up: it failed", "Aufgeben: es ist fehlgeschlagen") },
                        { text: L("Send the same request again to the same address", "Denselben Request noch einmal an dieselbe Adresse schicken") },
                        { text: L("Send the request to the address in Location", "Den Request an die Adresse in Location schicken"), correct: true },
                    ],
                    explain: L(
                        "3xx means the resource is somewhere else, and Location says where. Browsers follow it automatically; here you will do it by hand.",
                        "3xx heißt: Die Ressource ist woanders, und Location sagt wo. Browser folgen dem automatisch, hier machst du es von Hand.",
                    ),
                },
            ],
        },
        {
            kind: "challenge",
            id: "filter-genre",
            title: L("Filter with a query", "Mit einer Query filtern"),
            story: L(
                "A reader only wants fantasy. Do not send them the whole library.",
                "Eine Leserin will nur Fantasy. Schick ihr nicht die ganze Bibliothek.",
            ),
            lesson: [
                L(
                    "Extra options for a request go in the **query string**, after a `?` at the end of the URL. Each option is `name=value`, and several are joined with `&`:",
                    "Zusätzliche Angaben zu einem Request stehen im **Query-String**, nach einem `?` am Ende der URL. Jede Angabe ist `name=wert`, mehrere werden mit `&` verbunden:",
                ),
                L("`/books?genre=fantasy`", "`/books?genre=fantasy`"),
                L(
                    "Which names an endpoint understands is in its **docs**. They are open next to the task. An API that does not know a name usually just ignores it, so a typo gives you everything instead of an error.",
                    "Welche Namen ein Endpunkt versteht, steht in seiner **Doku**. Sie ist neben der Aufgabe aufgeklappt. Eine API, die einen Namen nicht kennt, ignoriert ihn meistens, ein Tippfehler liefert dir also alles statt eines Fehlers.",
                ),
            ],
            goal: L("List all the fantasy books.", "Liste alle Fantasy-Bücher auf."),
            hints: [
                L("Add `?genre=fantasy` to `/books`.", "Häng `?genre=fantasy` an `/books`."),
                L("Look at the `meta.total` in the response: it counts the books that match.", "Schau in der Response auf `meta.total`: Es zählt die passenden Bücher."),
            ],
            docs: ["list-books"],
            starter: { method: "GET", url: "/books" },
            objectives: [
                objective(
                    "fantasy",
                    L("The response lists exactly the fantasy books", "Die Response listet genau die Fantasy-Bücher auf"),
                    c => {
                        const wanted = truth(c, book => book.genre === "fantasy");
                        return sent(c, "GET", "/books").some(entry => entry.status === 200 && sameSet(listIds(entry), wanted));
                    },
                ),
            ],
            solve: api => void api.send("GET", "/books?genre=fantasy"),
        },
        {
            kind: "challenge",
            id: "combine-filters",
            title: L("Combine filters", "Filter kombinieren"),
            story: L(
                "The book club wants modern, well-loved fantasy.",
                "Der Buchclub will moderne, beliebte Fantasy.",
            ),
            lesson: [
                L(
                    "Parameters combine with `&`, and the server applies **all** of them: a book must match every filter to be in the result.",
                    "Parameter werden mit `&` kombiniert, und der Server wendet **alle** an: Ein Buch muss jeden Filter erfüllen, um im Ergebnis zu sein.",
                ),
                L(
                    "Values with special characters must be **encoded** (a space becomes `%20`). The editor's **Params** tab does that for you.",
                    "Werte mit Sonderzeichen müssen **kodiert** werden (aus einem Leerzeichen wird `%20`). Der Reiter **Params** im Editor macht das für dich.",
                ),
            ],
            goal: L(
                "Find the fantasy books published in 1980 or later with a rating of at least 4.4.",
                "Finde die Fantasy-Bücher, die 1980 oder später erschienen sind und mindestens 4,4 bewertet wurden.",
            ),
            hints: [
                L("The docs list `min_year` and `min_rating`.", "Die Doku nennt `min_year` und `min_rating`."),
                L("`/books?genre=fantasy&min_year=1980&min_rating=4.4`", "`/books?genre=fantasy&min_year=1980&min_rating=4.4`"),
            ],
            docs: ["list-books"],
            starter: { method: "GET", url: "/books?genre=fantasy" },
            objectives: [
                objective(
                    "modern-fantasy",
                    L("With all three filters set, the response lists exactly the matching books", "Mit allen drei Filtern listet die Response genau die passenden Bücher auf"),
                    c => {
                        const wanted = truth(c, book => book.genre === "fantasy" && book.year >= 1980 && book.rating >= 4.4);
                        // The filters themselves count too: on this data two of them happen to give the same list.
                        const filtered = sent(c, "GET", "/books").filter(
                            entry => entry.query.genre === "fantasy" && Number(entry.query.min_year) === 1980 && Number(entry.query.min_rating) === 4.4,
                        );
                        return wanted.length > 0 && filtered.some(entry => entry.status === 200 && sameSet(listIds(entry), wanted));
                    },
                ),
            ],
            solve: api => void api.send("GET", "/books?genre=fantasy&min_year=1980&min_rating=4.4"),
        },
        {
            kind: "challenge",
            id: "sort-limit",
            title: L("Sort and limit", "Sortieren und begrenzen"),
            story: L(
                "The front window needs the three best-rated books.",
                "Das Schaufenster braucht die drei am besten bewerteten Bücher.",
            ),
            lesson: [
                L(
                    "Let the **server** do the work. `sort=rating` orders by rating, ascending. A `-` in front reverses it: `sort=-rating` puts the best first.",
                    "Lass den **Server** die Arbeit machen. `sort=rating` sortiert aufsteigend nach Bewertung. Ein `-` davor kehrt um: `sort=-rating` stellt die besten nach vorn.",
                ),
                L(
                    "Lists come in **pages**. `per_page` says how many items you want on one page (the default is 5), `page` says which page.",
                    "Listen kommen in **Seiten**. `per_page` sagt, wie viele Einträge du auf einer Seite willst (Standard ist 5), `page` sagt, welche Seite.",
                ),
            ],
            goal: L("List the 3 books with the best rating, best first.", "Liste die 3 am besten bewerteten Bücher auf, das beste zuerst."),
            hints: [
                L("Use `sort=-rating` and `per_page=3`.", "Nimm `sort=-rating` und `per_page=3`."),
                L("`/books?sort=-rating&per_page=3`", "`/books?sort=-rating&per_page=3`"),
            ],
            docs: ["list-books"],
            starter: { method: "GET", url: "/books" },
            objectives: [
                objective(
                    "top-three",
                    L("The response has the 3 best-rated books, best first", "Die Response enthält die 3 am besten bewerteten Bücher, das beste zuerst"),
                    c => {
                        // Compared by rating, so books with the same rating may come in either order.
                        const wanted = c.world.books
                            .map(book => book.rating)
                            .sort((a, b) => b - a)
                            .slice(0, 3);
                        const ratingOf = (id: number) => c.world.books.find(book => book.id === id)?.rating ?? -1;
                        return sent(c, "GET", "/books").some(entry => {
                            const ids = listIds(entry);
                            return entry.status === 200 && new Set(ids).size === ids.length && sameList(ids.map(ratingOf), wanted);
                        });
                    },
                ),
            ],
            solve: api => void api.send("GET", "/books?sort=-rating&per_page=3"),
        },
        {
            kind: "challenge",
            id: "accept-csv",
            title: L("Ask for another format", "Ein anderes Format erbitten"),
            story: L(
                "The accountant wants the whole catalogue as a spreadsheet.",
                "Der Buchhalter will den ganzen Katalog als Tabelle.",
            ),
            lesson: [
                L(
                    "Besides the first line, a request and a response carry **headers**: `Name: value` lines with extra information about the message. Header names do not care about upper or lower case.",
                    "Neben der ersten Zeile tragen Request und Response **Header**: Zeilen der Form `Name: Wert` mit Zusatzinformationen zur Nachricht. Bei Header-Namen ist Groß- und Kleinschreibung egal.",
                ),
                L(
                    "The `Accept` request header says which format you can read. A server that can speak several formats picks the one you ask for, and says what it chose in the `Content-Type` **response** header.",
                    "Der Request-Header `Accept` sagt, welches Format du lesen kannst. Ein Server, der mehrere Formate beherrscht, wählt das gewünschte und sagt in der **Response** im Header `Content-Type`, was er genommen hat.",
                ),
                L("Open the **Headers** tab in the editor to add one.", "Öffne im Editor den Reiter **Headers**, um einen hinzuzufügen."),
            ],
            goal: L("Get the book list as CSV: send `Accept: text/csv`.", "Hol die Bücherliste als CSV: Sende `Accept: text/csv`."),
            hints: [
                L("Headers tab, add the name `Accept` and the value `text/csv`.", "Reiter Headers, Name `Accept`, Wert `text/csv` hinzufügen."),
                L("In raw view, add the line `Accept: text/csv` under the request line.", "In der Rohansicht die Zeile `Accept: text/csv` unter die Request-Zeile setzen."),
            ],
            docs: ["list-books"],
            starter: { method: "GET", url: "/books" },
            objectives: [
                objective(
                    "csv",
                    L("A CSV list came back with Content-Type text/csv", "Eine CSV-Liste kam mit Content-Type text/csv zurück"),
                    c =>
                        sent(c, "GET", "/books").some(
                            entry => entry.status === 200 && (responseHeader(entry, "content-type") ?? "").startsWith("text/csv"),
                        ),
                ),
            ],
            solve: api => void api.send("GET", "/books", { headers: { Accept: "text/csv" } }),
        },
        {
            kind: "challenge",
            id: "create-book",
            title: L("Create with POST", "Anlegen mit POST"),
            story: L(
                "A new book arrived and has to go into the catalogue.",
                "Ein neues Buch ist angekommen und muss in den Katalog.",
            ),
            lesson: [
                L(
                    "`POST` sends data to the server so it creates something. The data goes in the **body**. Most APIs speak JSON, so the body is JSON and you must say so with the header `Content-Type: application/json`. Without it the server does not know how to read the body.",
                    "`POST` schickt Daten an den Server, damit er etwas anlegt. Die Daten stehen im **Body**. Die meisten APIs sprechen JSON, der Body ist also JSON, und du musst das mit dem Header `Content-Type: application/json` sagen. Ohne ihn weiß der Server nicht, wie er den Body lesen soll.",
                ),
                L(
                    "**JSON** is a way to write data as text: `{ \"title\": \"Dune\", \"year\": 1965 }`. Field names and texts go in double quotes, numbers do not.",
                    "**JSON** ist eine Schreibweise für Daten als Text: `{ \"title\": \"Dune\", \"year\": 1965 }`. Feldnamen und Texte stehen in doppelten Anführungszeichen, Zahlen nicht.",
                ),
                L(
                    "On success the server answers **201 Created** and puts the address of the new resource in the `Location` header.",
                    "Bei Erfolg antwortet der Server mit **201 Created** und trägt die Adresse der neuen Ressource in den Header `Location` ein.",
                ),
            ],
            goal: L(
                "Add the book \"Hyperion\": genre scifi, published 1989, by the author with id 2.",
                "Lege das Buch \"Hyperion\" an: Genre scifi, erschienen 1989, vom Autor mit der ID 2.",
            ),
            hints: [
                L("Method `POST`, path `/books`, header `Content-Type: application/json`.", "Methode `POST`, Pfad `/books`, Header `Content-Type: application/json`."),
                L(
                    "Body: `{ \"title\": \"Hyperion\", \"author_id\": 2, \"genre\": \"scifi\", \"year\": 1989 }`",
                    "Body: `{ \"title\": \"Hyperion\", \"author_id\": 2, \"genre\": \"scifi\", \"year\": 1989 }`",
                ),
                L("A 415 means the Content-Type header is missing or wrong.", "Eine 415 heißt: Der Content-Type-Header fehlt oder ist falsch."),
            ],
            docs: ["create-book"],
            starter: { method: "POST", url: "/books" },
            objectives: [
                objective("created", L("A POST to /books answered 201", "Ein POST an /books antwortete mit 201"), c => got(c, "POST", "/books", 201).length > 0),
                objective(
                    "exists",
                    L("\"Hyperion\" (scifi, 1989, author 2) is in the catalogue", "\"Hyperion\" (scifi, 1989, Autor 2) steht im Katalog"),
                    c => c.world.books.some(book => book.title === "Hyperion" && book.genre === "scifi" && book.year === 1989 && book.author_id === 2),
                ),
            ],
            solve: api => void api.send("POST", "/books", { json: { title: "Hyperion", author_id: 2, genre: "scifi", year: 1989 } }),
        },
        {
            kind: "challenge",
            id: "fix-422",
            title: L("Read the error, fix the request", "Fehler lesen, Request reparieren"),
            story: L(
                "The request below was copied from a colleague's script. It does not work.",
                "Der Request unten stammt aus dem Skript eines Kollegen. Er funktioniert nicht.",
            ),
            lesson: [
                L(
                    "A good API does not just say no, it says **why**. `400` means the request itself is broken (for example, the JSON cannot be parsed). `422` means the JSON is fine, but a **value** is not valid.",
                    "Eine gute API sagt nicht nur nein, sie sagt **warum**. `400` heißt: Der Request selbst ist kaputt (zum Beispiel lässt sich das JSON nicht lesen). `422` heißt: Das JSON ist in Ordnung, aber ein **Wert** ist ungültig.",
                ),
                L(
                    "Read the response body. The `details` list names every field that failed and what is wrong with it. Fix them all, then send again.",
                    "Lies den Response-Body. Die Liste `details` nennt jedes Feld, das durchgefallen ist, und was daran falsch ist. Behebe alle und schick noch einmal.",
                ),
            ],
            goal: L("Make the request succeed so that the book \"Wolf's Daughter\" is created.", "Bring den Request zum Erfolg, sodass das Buch \"Wolf's Daughter\" angelegt wird."),
            hints: [
                L("Send it once as it is and read `details`.", "Schick ihn einmal unverändert ab und lies `details`."),
                L("`year` must be a number (no quotes), `genre` must be one of the listed values, `author_id` must be an existing author.", "`year` muss eine Zahl sein (ohne Anführungszeichen), `genre` einer der genannten Werte, `author_id` ein vorhandener Autor."),
            ],
            docs: ["create-book", "authors"],
            starter: {
                method: "POST",
                url: "/books",
                headers: JSON_HEADER,
                body: '{\n  "title": "Wolf\'s Daughter",\n  "author_id": 9,\n  "genre": "sci-fi",\n  "year": "1999"\n}',
            },
            expected: [422],
            objectives: [
                objective(
                    "created",
                    L("\"Wolf's Daughter\" was created (201)", "\"Wolf's Daughter\" wurde angelegt (201)"),
                    c => got(c, "POST", "/books", 201).length > 0 && c.world.books.some(book => book.title === "Wolf's Daughter"),
                ),
            ],
            solve: api => {
                api.send("POST", "/books", { json: { title: "Wolf's Daughter", author_id: 9, genre: "sci-fi", year: "1999" } });
                api.send("POST", "/books", { json: { title: "Wolf's Daughter", author_id: 5, genre: "scifi", year: 1999 } });
            },
        },
        {
            kind: "challenge",
            id: "patch-book",
            title: L("Change one field with PATCH", "Ein Feld ändern mit PATCH"),
            story: L(
                "The year of book 4 is wrong. It should be 1935.",
                "Das Erscheinungsjahr von Buch 4 stimmt nicht. Es soll 1935 sein.",
            ),
            lesson: [
                L(
                    "To change something that exists you have two verbs. `PATCH` changes only the fields you send. `PUT` **replaces** the whole resource with what you send: whatever you leave out falls back to its default.",
                    "Um etwas Vorhandenes zu ändern, gibt es zwei Verben. `PATCH` ändert nur die Felder, die du sendest. `PUT` **ersetzt** die ganze Ressource durch das, was du sendest: Was du weglässt, fällt auf seinen Standard zurück.",
                ),
                L(
                    "For a small fix, `PATCH` is the safe one: you cannot wipe out a field by forgetting it.",
                    "Für eine kleine Korrektur ist `PATCH` die sichere Wahl: Du kannst kein Feld löschen, indem du es vergisst.",
                ),
            ],
            goal: L("Set the year of book 4 to 1935 and change nothing else.", "Setz das Jahr von Buch 4 auf 1935 und ändere sonst nichts."),
            hints: [
                L("Method `PATCH`, path `/books/4`, JSON body, Content-Type header.", "Methode `PATCH`, Pfad `/books/4`, JSON-Body, Content-Type-Header."),
                L("Body: `{ \"year\": 1935 }`", "Body: `{ \"year\": 1935 }`"),
            ],
            docs: ["patch-book", "put-book"],
            starter: { method: "GET", url: "/books/4" },
            objectives: [
                objective("patched", L("A PATCH to /books/4 answered 200", "Ein PATCH an /books/4 antwortete mit 200"), c => got(c, "PATCH", "/books/4", 200).length > 0),
                objective("year", L("Book 4 has the year 1935", "Buch 4 hat das Jahr 1935"), c => c.world.books.find(book => book.id === 4)?.year === 1935),
                objective(
                    "rest",
                    L("Everything else about book 4 is unchanged", "Alles andere an Buch 4 ist unverändert"),
                    c => unchanged(c, 4, ["year"]),
                ),
            ],
            solve: api => void api.send("PATCH", "/books/4", { json: { year: 1935 } }),
        },
        {
            kind: "challenge",
            id: "delete-book",
            title: L("Delete and check", "Löschen und prüfen"),
            story: L(
                "Book 6 was lost in a flood. Remove it from the catalogue.",
                "Buch 6 ist einem Wasserschaden zum Opfer gefallen. Nimm es aus dem Katalog.",
            ),
            lesson: [
                L(
                    "`DELETE` removes a resource. It needs no body. The usual answer is **204 No Content**: it worked, and there is nothing to send back.",
                    "`DELETE` entfernt eine Ressource. Es braucht keinen Body. Die übliche Antwort ist **204 No Content**: hat geklappt, und es gibt nichts zurückzuschicken.",
                ),
                L(
                    "Do not trust, verify: after a delete, ask for the resource again. If the delete worked, you get a 404.",
                    "Vertrauen ist gut, Prüfen ist besser: Frag die Ressource nach dem Löschen noch einmal an. Hat das Löschen geklappt, bekommst du eine 404.",
                ),
            ],
            goal: L("Delete book 6, then request it to see that it is gone.", "Lösch Buch 6 und frag es dann an, um zu sehen, dass es weg ist."),
            hints: [
                L("`DELETE /books/6`, then `GET /books/6`.", "`DELETE /books/6`, dann `GET /books/6`."),
                L("The 404 at the end is the proof. It is expected.", "Die 404 am Ende ist der Beweis. Sie ist gewollt."),
            ],
            docs: ["delete-book", "get-book"],
            starter: { method: "DELETE", url: "/books/6" },
            expected: [404],
            objectives: [
                objective("deleted", L("DELETE /books/6 answered 204", "DELETE /books/6 antwortete mit 204"), c => got(c, "DELETE", "/books/6", 204).length > 0),
                objective(
                    "checked",
                    L("Afterwards GET /books/6 answered 404", "Danach antwortete GET /books/6 mit 404"),
                    c => {
                        const removal = got(c, "DELETE", "/books/6", 204)[0];
                        return Boolean(removal) && got(c, "GET", "/books/6", 404).some(entry => entry.id > removal!.id);
                    },
                ),
            ],
            solve: api => {
                api.send("DELETE", "/books/6");
                api.send("GET", "/books/6");
            },
        },
        {
            kind: "challenge",
            id: "follow-redirect",
            title: L("Follow a redirect", "Einer Weiterleitung folgen"),
            story: L(
                "An old mobile app still asks for /v1/books/2, an address the API no longer uses.",
                "Eine alte Mobile-App fragt noch /v1/books/2 an, eine Adresse, die die API nicht mehr benutzt.",
            ),
            lesson: [
                L(
                    "When a resource moves, the server can answer with a **redirect**: a `3xx` status and a `Location` header with the new address. `301` means the move is permanent, `302` means it is only temporary.",
                    "Zieht eine Ressource um, kann der Server mit einer **Weiterleitung** antworten: einem `3xx`-Status und einem `Location`-Header mit der neuen Adresse. `301` heißt: dauerhaft, `302` heißt: nur vorübergehend.",
                ),
                L(
                    "Browsers follow redirects without asking. Your client here does not, so you can see what happens: read `Location`, then send a new request there.",
                    "Browser folgen Weiterleitungen ohne zu fragen. Dein Client hier tut das nicht, damit du siehst, was passiert: Lies `Location` und schick dann einen neuen Request dorthin.",
                ),
            ],
            goal: L("Request /v1/books/2, then follow the redirect to its new address.", "Frag /v1/books/2 an und folge der Weiterleitung zur neuen Adresse."),
            hints: [
                L("Send the request in the editor and look at the `Location` header.", "Schick den Request im Editor ab und schau auf den `Location`-Header."),
                L("Then send `GET` to the path in `Location`.", "Schick dann `GET` an den Pfad aus `Location`."),
            ],
            docs: ["old-address"],
            starter: { method: "GET", url: "/v1/books/2" },
            objectives: [
                objective("moved", L("/v1/books/2 answered 301", "/v1/books/2 antwortete mit 301"), c => got(c, "GET", "/v1/books/2", 301).length > 0),
                objective(
                    "followed",
                    L("Afterwards the address from Location answered 200", "Danach antwortete die Adresse aus Location mit 200"),
                    c => got(c, "GET", "/v1/books/2", 301).some(move => followed(c, move)),
                ),
            ],
            solve: api => {
                const moved = api.send("GET", "/v1/books/2");
                api.send("GET", moved.response.headers["location"]!);
            },
        },
        {
            kind: "quiz",
            id: "basics-quiz",
            title: L("HTTP basics quiz", "Quiz: HTTP-Grundlagen"),
            story: L("Six questions to see that the pieces fit together.", "Sechs Fragen, um zu sehen, dass die Teile zusammenpassen."),
            lesson: [
                L(
                    "Method, URL, headers, body: that is a request. Status, headers, body: that is a response. You have used all of them.",
                    "Methode, URL, Header, Body: Das ist ein Request. Status, Header, Body: Das ist eine Response. Du hast alles davon benutzt.",
                ),
                L(
                    "One method you have not used yet: `HEAD` is a `GET` that answers with the status and headers only, without the body.",
                    "Eine Methode fehlt dir noch: `HEAD` ist ein `GET`, das nur mit Status und Headern antwortet, ohne Body.",
                ),
            ],
            questions: [
                {
                    id: "read-method",
                    prompt: L("Which method reads data without changing anything?", "Welche Methode liest Daten, ohne etwas zu ändern?"),
                    options: [
                        { text: L("GET", "GET"), correct: true },
                        { text: L("POST", "POST") },
                        { text: L("DELETE", "DELETE") },
                    ],
                    explain: L("GET is \"safe\": calling it again and again changes nothing.", "GET ist \"sicher\": Es immer wieder aufzurufen ändert nichts."),
                },
                {
                    id: "json-header",
                    prompt: L("Which header tells the server that the body you send is JSON?", "Welcher Header sagt dem Server, dass der Body, den du sendest, JSON ist?"),
                    options: [
                        { text: L("Accept: application/json", "Accept: application/json") },
                        { text: L("Content-Type: application/json", "Content-Type: application/json"), correct: true },
                        { text: L("Location: application/json", "Location: application/json") },
                    ],
                    explain: L(
                        "`Content-Type` describes the body of the message it is on. `Accept` is about the answer you want back.",
                        "`Content-Type` beschreibt den Body der Nachricht, auf der er steht. `Accept` betrifft die Antwort, die du zurückhaben willst.",
                    ),
                },
                {
                    id: "put-patch",
                    prompt: L("What is the difference between PUT and PATCH?", "Was ist der Unterschied zwischen PUT und PATCH?"),
                    options: [
                        { text: L("There is none, they are two names for one thing", "Keiner, es sind zwei Namen für dasselbe") },
                        { text: L("PUT replaces the whole resource, PATCH changes only the fields you send", "PUT ersetzt die ganze Ressource, PATCH ändert nur die gesendeten Felder"), correct: true },
                        { text: L("PUT creates, PATCH deletes", "PUT legt an, PATCH löscht") },
                    ],
                    explain: L(
                        "A PUT that forgets a field resets it to the default. That is why small fixes use PATCH.",
                        "Ein PUT, das ein Feld vergisst, setzt es auf den Standard zurück. Darum nimmt man für kleine Korrekturen PATCH.",
                    ),
                },
                {
                    id: "query-string",
                    prompt: L("What does `/books?genre=scifi&per_page=3` ask for?", "Was verlangt `/books?genre=scifi&per_page=3`?"),
                    options: [
                        { text: L("The book with id 3", "Das Buch mit der ID 3") },
                        { text: L("Sci-fi books, three per page", "Science-Fiction-Bücher, drei pro Seite"), correct: true },
                        { text: L("Three sci-fi books, then delete them", "Drei Science-Fiction-Bücher, die dann gelöscht werden") },
                    ],
                    explain: L(
                        "Everything after `?` is the query string: options joined by `&`.",
                        "Alles nach dem `?` ist der Query-String: Angaben, mit `&` verbunden.",
                    ),
                },
                {
                    id: "delete-answer",
                    prompt: L("You `DELETE` a book and the server answers `204`. What is in the body?", "Du schickst `DELETE` für ein Buch und der Server antwortet mit `204`. Was steht im Body?"),
                    options: [
                        { text: L("The deleted book", "Das gelöschte Buch") },
                        { text: L("Nothing: 204 means No Content", "Nichts: 204 heißt No Content"), correct: true },
                        { text: L("An error message", "Eine Fehlermeldung") },
                    ],
                    explain: L("204 is a success without a body.", "204 ist ein Erfolg ohne Body."),
                },
                {
                    id: "post-twice",
                    prompt: L("Which of these changes data on the server?", "Welche dieser Methoden ändert Daten auf dem Server?"),
                    options: [
                        { text: L("GET and HEAD", "GET und HEAD") },
                        { text: L("POST, PUT, PATCH and DELETE", "POST, PUT, PATCH und DELETE"), correct: true },
                        { text: L("Only POST", "Nur POST") },
                    ],
                    explain: L(
                        "GET and HEAD only read (HEAD is GET without the body). POST, PUT, PATCH and DELETE change data.",
                        "GET und HEAD lesen nur (HEAD ist GET ohne Body). POST, PUT, PATCH und DELETE ändern Daten.",
                    ),
                },
            ],
        },
    ],
};

# Persian (fa) glossary

One word per meaning in all ten apps. **Bold**: differs from part of Git Mastery. "Latin": keep the English word.

## Voice

1. **Always شما** with polite verbs, also where Git Mastery says تو. Good: رمز عبور خود را وارد کنید. Bad: رمزت را وارد کن.
2. **Buttons and titles are nouns**, instructions are imperatives. "Start the exam": شروع آزمون. Bad: آزمون را شروع کنید.
3. **Short sentences, no calques.** "The prompt tells you where you are": پرامپت نشان می‌دهد کجا هستید. Bad: پرامپت به شما می‌گوید که شما کجا هستید.
4. **Plain verbs**, no می‌باشد، می‌گردد، توسط. "`c` is dropped at the end of its block": `c` در پایان بلوکش آزاد می‌شود. Bad: رها می‌گردد.
5. **Loanwords**: Persian letters where the spelling is settled (سرور، کامیت), else Latin, lower case even at the start. ها joins Latin directly, ezafe is not written: pull requestها. Bad: pull requests. A lesson's new term shows the English once: کلید خارجی (foreign key).
6. **No ending on code**, put a noun before it: ستون `price`. Bad: `price`ها. Punctuation goes outside the backticks. Keep every `**`.
7. **«…»** for labels and speech. Press “Reset the folder”: «بازنشانی پوشه» را بزنید. Bad: "Reset the folder" را بزنید.
8. **Digits**: counts Persian, technical values Latin: ۳ مرحله، ۶۰٪، `{percent}٪`; پورت 443، 0.5. Bad: پورت ۴۴۳.
9. **Bare maths and units** (−3، 5 V، 2 · 3 = 6) are written as they are: `npm run i18n -- apply` sets the invisible marks that keep them from flipping. Never type such marks (U+2066 … U+2069) yourself.
10. **Spelling**: می‌شود، همهٔ, plural always ها. Good: همهٔ دستورها. Bad: همه‌ی دستورات، سطوح، مخازن.
11. **Calm**: one "!" and only where English has it; no emoji, no "—" (use ، ؛ :). "Correct!": درست! Bad: آفرین!! عالی!

<!-- prettier-ignore-start -->

## Interface

|en|fa|
|-|-|
|course / lesson|دوره / درس|
|level|**مرحله**, never سطح|
|tier, "your level"|سطح|
|Beginner / Advanced / Pro (tier)|مبتدی / پیشرفته / حرفه‌ای|
|Pro (paid)|Pro، مرحلهٔ Pro|
|chapter / section, stage|فصل / بخش|
|task: level / exam|**تمرین** / مسئله|
|question / answer|پرسش / پاسخ|
|quiz / capstone|کوییز / پروژهٔ پایانی|
|exam / final exam|آزمون / آزمون نهایی|
|hint / solution|راهنمایی / راه‌حل|
|run / check|اجرا / بررسی|
|reset / start over|بازنشانی / شروع دوباره|
|try again / hand in|دوباره تلاش کنید / تحویل|
|correct / wrong / mistake|درست / نادرست / اشتباه|
|not quite|کاملاً درست نیست|
|passed / not yet|قبول شدید / هنوز قبول نشده‌اید|
|score, points / XP|امتیاز / XP|
|star / coin|ستاره / سکه|
|streak|روزهای پیاپی|
|achievement / badge|دستاورد / نشان|
|certificate|گواهینامه, not گواهی|
|locked / unlocked|قفل / باز شد|
|solved / done|حل شد / انجام شد|
|continue / skip / back|ادامه / رد کردن / بازگشت|
|cancel|لغو|
|share / search|اشتراک‌گذاری / جست‌وجو|
|account / password|حساب کاربری / رمز عبور|
|sign in / out|ورود / خروج|
|sync / reload|همگام‌سازی / بارگذاری دوباره|
|app|**اپ** (برنامه is a program)|
|playground|محوطهٔ بازی|
|cheat sheet|**تقلب‌نامه**, not راهنمای تقلب|
|match / order (exercise)|وصل کردن / مرتب کردن|
|click, tap, press / drag|بزنید / بکشید|
|got it / watch out|متوجه شدم / حواستان باشد|

## Programming

|en|fa|
|-|-|
|method / argument|متد / آرگومان|
|return value / recursive|مقدار برگشتی / بازگشتی|
|integer / float|عدد صحیح / اعشاری|
|string / object|رشته / شیء|
|expression / statement|عبارت / دستور|
|scope|محدوده|
|library / framework|کتابخانه / فریم‌ورک|
|package|پکیج (بسته is a packet)|
|keyword / syntax|کلیدواژه / سینتکس|
|() / [] / {}|پرانتز / کروشه / آکولاد|
|repository / branch|مخزن / شاخه|
|commit / merge|کامیت / ادغام|
|Latin|push، pull request، diff، issue|

## SQL

|en|fa|
|-|-|
|row / query / subquery|ردیف (matrix row: سطر) / کوئری / زیرکوئری|
|primary / foreign / composite key|کلید اصلی / خارجی / مرکب|
|constraint / alias|محدودیت / نام مستعار|
|aggregate / window function|تابع تجمعی / پنجره‌ای|
|group / sort|گروه‌بندی / مرتب‌سازی|
|ascending / descending|صعودی / نزولی|
|index / view / trigger|ایندکس / ویو / تریگر|
|transaction / schema|تراکنش / اسکیما|
|one-to-many / junction table|یک‌به‌چند / جدول واسط|
|stock / shipped|موجودی / ارسال‌شده|
|case-sensitive|حساس به بزرگی و کوچکی حروف|
|Latin|join (join کنید)، NULL، CTE|

## Terminal

|en|fa|
|-|-|
|command / command line|دستور / خط فرمان|
|shell / prompt|شل / پرامپت|
|folder, directory|پوشه|
|home / current / parent|خانگی / فعلی / بالاتر|
|absolute / relative path|مسیر مطلق / نسبی|
|option, flag|گزینه|
|pipe / redirect|پایپ / هدایت خروجی|
|error output|خروجی خطا|
|permission / owner / others|مجوز / مالک / دیگران|
|process / background|فرایند / پس‌زمینه|
|kill a process|بستن, never کشتن|
|exit status|کد خروج|
|environment variable|متغیر محیطی|
|regex / wildcard|عبارت منظم / وایلدکارد|

## HTTP and APIs

|en|fa|
|-|-|
|request / response|درخواست / پاسخ|
|header / body|هدر / بدنه|
|endpoint / resource|اندپوینت / منبع|
|status code|کد وضعیت|
|query parameter|پارامتر کوئری|
|authentication / authorization|احراز هویت / بررسی مجوز|
|cache / redirect|کش / ریدایرکت|
|rate limit / retry|سقف درخواست / تلاش دوباره|
|webhook / delivery|وب‌هوک / ارسال|
|pagination|صفحه‌بندی|
|expired / deprecated|منقضی / منسوخ|
|origin (CORS)|مبدأ|
|loan, to borrow (a book)|امانت، امانت گرفتن, never وام|
|Latin|idempotent (تکرارش نتیجه را عوض نمی‌کند)، preflight، payload، ETag|

## CSS

|en|fa|
|-|-|
|property / selector / rule|خاصیت / سلکتور / قاعده|
|padding / margin / border|پدینگ / مارجین / بوردر|
|layout / container|چیدمان / کانتینر|
|main / cross axis|محور اصلی / متقاطع|
|align / centre|تراز کردن / وسط‌چین کردن|
|responsive|واکنش‌گرا|
|state / transition|حالت / ترنزیشن|
|fully opaque|کاملاً مات|
|dark mode|حالت تاریک|
|screen reader|صفحه‌خوان|
|CSS battle|نبرد CSS|
|Latin|flexbox، grid، cascade، specificity (وزن سلکتور)، viewport، breakpoint، media query، hover، focus|

## Python

|en|fa|
|-|-|
|list / dict / tuple / set|لیست / دیکشنری / تاپل / مجموعه|
|instance / attribute|نمونه / ویژگی|
|subclass / override|زیرکلاس / بازنویسی|
|exception|استثنا|
|raises `X`|خطای `X` می‌دهد|
|mutable / immutable|تغییرپذیر / تغییرناپذیر|
|slice / unpack|برش / باز کردن|
|iterable / iterator|پیمایش‌پذیر / پیمایشگر|
|decorator / generator|دکوراتور / تولیدگر|
|indentation|تورفتگی|
|Latin|comprehension، closure، lambda، f-string، context manager، docstring، type hint، dunder|

## Rust

|en|fa|
|-|-|
|ownership / borrow|مالکیت / قرض گرفتن|
|shared reference|ارجاع اشتراکی|
|lifetime / move|طول عمر / انتقال|
|is dropped|آزاد می‌شود|
|heap / stack|هیپ / استک|
|smart / raw pointer|اشاره‌گر هوشمند / خام|
|match arm|شاخهٔ `match`|
|generic / macro|جنریک / ماکرو|
|thread / concurrency|ترد / هم‌روندی|
|overflow|سرریز|
|Latin|borrow checker، trait، struct، enum، variant، crate، slice، closure، unsafe، panic (panic می‌کند)|

## AI and agents

|en|fa|
|-|-|
|agent / subagent|ایجنت / ساب‌ایجنت|
|agentic coding|کدنویسی با ایجنت|
|language model|مدل زبانی|
|prompt injection|تزریق پرامپت|
|context window|پنجرهٔ کانتکست|
|token / hallucination|توکن / توهم|
|tool call|فراخوانی ابزار|
|instructions|دستورالعمل|
|chat / session|چت / نشست|
|permission / approve|مجوز / تأیید کردن|
|review / evidence|بازبینی / شواهد|
|sandbox / plugin|سندباکس / افزونه|
|secret|اطلاعات محرمانه|
|untrusted|نامطمئن|
|Latin|skill، hook، few-shot، scope، worker|

## Maths (school-book words)

|en|fa|
|-|-|
|numerator / denominator|صورت / مخرج|
|common denominator|مخرج مشترک|
|mixed number / decimal|عدد مخلوط / اعشاری|
|simplify, cancel|ساده کردن|
|factor: divisor / in a product|شمارنده / عامل|
|to factor / expand|تجزیه / باز کردن پرانتز|
|multiple / divisible|مضرب / بخش‌پذیر|
|gcd / lcm|ب.م.م / ک.م.م|
|power / exponent|توان / نما|
|reciprocal / opposite number|معکوس / قرینه|
|term / coefficient|جمله / ضریب|
|solution / no solution|جواب / جواب ندارد|
|infinitely many|بی‌شمار جواب|
|slope / y-intercept|شیب / عرض از مبدأ|
|x-axis / y-axis|محور طول‌ها / عرض‌ها|
|parabola / vertex / discriminant|سهمی / رأس / دلتا (Δ)|
|zero (function) / root (equation)|صفر / ریشه|
|domain / interval|دامنه / بازه|
|mean / median / mode|میانگین / میانه / مُد|
|expected value / event|امید ریاضی / پیشامد|
|tangent: line / tan|خط مماس / تانژانت|
|hypotenuse / opposite / adjacent|وتر / ضلع مقابل / مجاور|
|antiderivative / chain rule|تابع اولیه / قاعدهٔ زنجیری|

## Robotics, electronics, control

|en|fa|
|-|-|
|resistor, resistance|مقاومت|
|supply / ground|تغذیه / زمین (GND)|
|short circuit|اتصال کوتاه|
|voltage divider / pull-up|مقسم ولتاژ / مقاومت پول‌آپ|
|duty cycle / H-bridge|چرخهٔ کاری / پل H|
|pin / coil|پایه / سیم‌پیچ|
|torque / gearbox|گشتاور / گیربکس|
|joint / link / gripper|مفصل / رابط / گریپر|
|forward / inverse kinematics|سینماتیک مستقیم / معکوس|
|pose|موقعیت و جهت|
|singularity|تکینگی|
|setpoint|نقطهٔ تنظیم|
|overshoot / windup|فراجهش / انباشت انتگرال|
|steady-state error|خطای حالت ماندگار|
|drift|رانش|

## Networking

|en|fa|
|-|-|
|address / host|آدرس / هاست|
|router / switch|روتر / سوییچ|
|packet|بسته|
|port / interface|پورت / اینترفیس|
|gateway / prefix|گیت‌وی / پیشوند|
|subnet mask|ماسک زیرشبکه|
|wildcard mask|وایلدکارد ماسک|
|broadcast|برودکست|
|static / default route|مسیر استاتیک / پیش‌فرض|
|next hop / hop|هاپ بعدی / هاپ|
|trunk / tag|ترانک / تگ|
|permit / deny / implicit deny|اجازه / رد / رد ضمنی|
|lease / pool|اجارهٔ آدرس / محدودهٔ آدرس|
|Latin|VLAN، access port، root bridge، spanning tree، ACL، NAT|

## Several meanings

|word|reading|
|-|-|
|table / key|جدول / کلید everywhere|
|set|data مجموعه, verb تنظیم کردن|
|order|shop سفارش, else ترتیب|
|range|values بازه, function برد, statistics دامنهٔ تغییرات|
|mean|average میانگین, verb یعنی|
|branch|code شاخه, office شعبه|
|field|form, JSON فیلد, magnetic میدان|
|match|condition برقرار بودن, pattern تطابق|
|frame|network فریم, robot چارچوب مختصات|
|current|electric جریان, else فعلی|
|gain|control بهره, else به دست آوردن|
|base|power پایه, triangle قاعده|
|index|database ایندکس, list اندیس|
|product|shop محصول, maths حاصل‌ضرب|
|statement|code دستور, maths گزاره|
|heads / tails|شیر / خط|

## Traps

|English|right (not)|
|-|-|
|by hand|دستی (با دست)|
|comes for free|خودبه‌خود (رایگان)|
|free space|فضای خالی (رایگان)|
|on purpose|آگاهانه|
|from scratch|از صفر|
|until it sits|تا مسلط شوید (بنشیند)|
|human in the loop|تصمیم با انسان است (در حلقه)|
|in the red|بدهکار (قرمز)|
|longest prefix wins|انتخاب می‌شود (می‌برد)|
|in a row|CSS در یک ردیف, else پشت سر هم|
|sold out|ناموجود (فروخته‌شده)|
|fair die|تاس سالم (عادلانه)|
|3 times as large|۳ برابر (۳ بار)|
|burned in (MAC)|ثابت روی کارت (سوخته)|
|leaked token|توکن لو رفته (نشت)|

<!-- prettier-ignore-end -->

## Formulas

- Numbers, `2.5`, `(2, 5)`, `\sin`, `\tan`, `\ln`, `\text{cm}` stay. So do `\gcd` (the check refuses a change) and `\operatorname{lcm}`; prose says ب.م.م and ک.م.م.
- Translate `\text{…}`: and و, or یا, if اگر, no solution جواب ندارد, both هر دو, none هیچ‌کدام, at least one دست‌کم یکی, favourable حالت‌های مطلوب, possible همهٔ حالت‌ها, distance فاصله.

## Stays English

Dev Mastery, SQL Mastery, all app names, Pro (product), GitHub, Claude Code, Tailwind CSS, Python, Rust; commands, keywords, file and column names, data (`shipped`), keys (Enter), terminal output, error messages, `404 Not Found`, people's names.

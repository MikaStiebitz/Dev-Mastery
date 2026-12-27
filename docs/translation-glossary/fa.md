# Persian (fa) glossary

One word per meaning in all ten apps. **Bold**: differs from part of Git Mastery. "Latin": keep the English word.

## Voice

1. **Always شما** with polite verbs, also where Git Mastery says تو. Good: رمز عبور خود را وارد کنید. Bad: رمزت را وارد کن. Only prompts to an AI agent say تست را درست کن.
2. **Buttons and titles are nouns**, instructions are imperatives. "Start the exam": شروع آزمون. Bad: آزمون را شروع کنید.
3. **Short sentences, no calques.** "The prompt tells you where you are": پرامپت نشان می‌دهد کجا هستید. Bad: پرامپت به شما می‌گوید که …
4. **Plain verbs**, no می‌باشد، می‌گردد، توسط. "`c` is dropped at the end of its block": `c` در پایان بلوکش آزاد می‌شود.
5. **Loanwords**: Persian letters where the spelling is settled (سرور، کامیت), else Latin, lower case even at the start. ها joins Latin directly, ezafe is not written: pull requestها. Bad: pull requests. A lesson's new term shows the English once: کلید خارجی (foreign key).
6. **No ending on code**, put a noun before it: ستون `price`. Bad: `price`ها. Punctuation goes outside the backticks. Keep every `**`.
7. **«…»** for labels and speech. Press “Reset the folder”: «بازنشانی پوشه» را بزنید.
8. **Digits**: counts Persian, technical values Latin: ۳ مرحله، ۶۰٪، `{percent}٪`; پورت 443، 0.5 (always a point), contrast 4.5:1, robotics 90%. Bad: پورت ۴۴۳.
9. **Bare maths and units** (−3، 5 V، 2 · 3 = 6) are written as they are: the page sets invisible marks against flipping when it shows a text. Never type them (U+2066 … U+2069), `npm run i18n -- apply` takes them out. A console line starts with a Persian word. The page is mirrored, so name no side of it (first list: فهرست اول); drawings, previews and code are not.
10. **Spelling**: می‌شود، همهٔ, plural always ها (people also ان: دانش‌آموزان). Good: همهٔ دستورها. Bad: همه‌ی دستورات، سطوح، مخازن.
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
|“Check: X”, “X check” (quiz title)|خودآزمایی: X|
|exam / final exam|آزمون / آزمون نهایی|
|hint / solution|راهنمایی / راه‌حل|
|run / check|اجرا / بررسی|
|reset / start over|بازنشانی / شروع دوباره|
|try again / hand in|دوباره تلاش کنید / تحویل|
|correct / wrong / mistake|درست / نادرست / اشتباه|
|not quite|کاملاً درست نیست|
|passed / not yet|قبول شدید / هنوز قبول نشده‌اید|
|score, points / XP|امتیاز / XP|
|streak|روزهای پیاپی|
|achievement / badge|دستاورد / نشان|
|certificate / “Certified: Pro”|گواهینامه, not گواهی / گواهینامه: حرفه‌ای|
|“Star collector” / “Earn 50 stars.”|ستاره‌جمع‌کن / ۵۰ ستاره بگیرید.|
|“Pass the Pro exam.”|در آزمون دورهٔ حرفه‌ای قبول شوید.|
|locked / unlocked|قفل / باز شد|
|solved / done|حل شد / انجام شد|
|continue / skip / back|ادامه / رد کردن / بازگشت|
|share / search|اشتراک‌گذاری / جست‌وجو|
|account / password|حساب کاربری / رمز عبور|
|sign in / out|ورود / خروج|
|sync / reload|همگام‌سازی / بارگذاری دوباره|
|app|**اپ** (برنامه is a program)|
|playground|محوطهٔ بازی|
|cheat sheet|**تقلب‌نامه**, not راهنمای تقلب|
|match / order (exercise)|وصل کردن / مرتب کردن|
|click, tap / drag|بزنید, a place: روی … بزنید / با کشیدن جابه‌جا کنید (بکشید alone: draw)|
|got it / watch out|متوجه شدم / حواستان باشد|
|note: callout / written|توجه / یادداشت|
|step / step by step|گام / گام‌به‌گام|
|attempt / stuck|تلاش / گیر کرده|
|pass mark / deadline|حد قبولی / مهلت|
|best score / round|رکورد / دور|
|leaderboard / rank|**جدول امتیازها** / رتبه|
|learner, student / teacher|دانش‌آموز / معلم|
|hidden|پنهان|
|character (text)|نویسه|
|editor / slider / lab|ویرایشگر / لغزنده / آزمایشگاه|
|preset / most used|فایل آماده / پرکاربرد|
|theme / skin|تم / پوسته|
|supporter / AI tutor|حامی / مربی هوش مصنوعی|
|hub / profile|هاب / پروفایل|
|arrow keys / shortcut / tab|کلیدهای جهت‌نما / میان‌بر / تب, not زبانه|
|the arrow in a picture, a vector|پیکان|
|stays as it is|همان‌طور که هست می‌ماند|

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
|, / ; / :|ویرگول, not کاما / نقطه‌ویرگول / دونقطه|
|_ / - / '…' / "…"|زیرخط / خط تیره / کوتیشن تکی / کوتیشن دوتایی|
|array / module / item of a list|آرایه / ماژول / عنصر|
|default / placeholder / comment|پیش‌فرض / جای‌نگهدار / کامنت|
|a test passes / fails|پاس می‌شود / شکست می‌خورد|
|conflict (merge, upsert)|تداخل, not تعارض|
|environment variable|متغیر محیطی|
|repository / branch|مخزن / شاخه|
|commit / merge|کامیت / ادغام|
|Latin|push، pull request، diff، issue|

## SQL

|en|fa|
|-|-|
|row / query / subquery|ردیف (matrix row: سطر) / کوئری / زیرکوئری|
|database / query builder|پایگاه داده / کوئری‌ساز|
|clause / condition|بند / شرط|
|relationship / cardinality|رابطه / کاردینالیتی|
|entity / crow's foot|موجودیت / پای کلاغ|
|optional / mandatory / unique|اختیاری / الزامی / یکتا|
|running total|جمع انباشته|
|primary / foreign / composite key|کلید اصلی / خارجی / مرکب|
|constraint / alias|محدودیت / نام مستعار|
|aggregate / window function|تابع تجمعی / پنجره‌ای|
|index / view / trigger|ایندکس / ویو / تریگر|
|transaction / schema|تراکنش / اسکیما|
|one-to-many / junction table|یک‌به‌چند / جدول واسط|
|many-to-many|چندبه‌چند|
|correlated subquery / query plan|زیرکوئری همبسته / طرح اجرای کوئری|
|partition / tie / unknown (NULL)|پارتیشن / مساوی / نامعلوم|
|an arbitrary row|معلوم نیست کدام ردیف, not دلخواه|
|rounded to 2 decimals|گردشده تا ۲ رقم اعشار|
|category / department|دسته / بخش|
|review / rating|نظر / امتیاز|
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
|to print|نشان دادن (Python, Rust: چاپ کردن)|
|executable / symbolic link|اجراشدنی / لینک نمادین|
|background job / file size|کار پس‌زمینه / حجم|
|regex / wildcard|عبارت منظم / وایلدکارد|

## HTTP and APIs

|en|fa|
|-|-|
|request / response|درخواست / پاسخ|
|header / body|هدر / بدنه|
|endpoint / resource|اندپوینت / منبع|
|query parameter / status code|پارامتر کوئری / کد وضعیت|
|authentication / authorization|احراز هویت / بررسی مجوز|
|cache / redirect|کش / ریدایرکت|
|rate limit / retry|سقف درخواست / تلاش دوباره|
|webhook / delivery|وب‌هوک / ارسال|
|pagination|صفحه‌بندی|
|expired / deprecated|منقضی / منسوخ|
|access token / refresh token / API key|توکن دسترسی / توکن تمدید / کلید API|
|event / receiver|رویداد / گیرنده|
|conditional request / lost update|درخواست شرطی / تغییر ازدست‌رفته|
|reliability: API / TCP|پایداری / قابلیت اطمینان|
|origin (CORS)|مبدأ|
|loan, to borrow (a book)|امانت، امانت گرفتن, never وام|
|Latin|idempotent (تکرارش نتیجه را عوض نمی‌کند)، preflight، payload، ETag، polling، backoff، cursor|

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
|component|کامپوننت|
|element / declaration / shorthand|المان / دستور / شکل کوتاه|
|parent / child / sibling / ancestor|والد / فرزند / هم‌والد / المان بالادستی|
|box model / logical property|مدل جعبه‌ای / خاصیت منطقی|
|border width, font weight / outline|ضخامت / خط دور|
|solid (border) / pill / gradient|یکپارچه / کپسولی / گرادیان|
|shadow: offset / blur / spread|جابه‌جایی / محوشدگی / گسترش|
|design token|توکن طراحی|
|accessibility / screen reader|دسترس‌پذیری / صفحه‌خوان|
|CSS battle / match % / par|نبرد CSS / تطابق / سقف|
|Latin|flexbox، grid، cascade، specificity (وزن سلکتور)، viewport، breakpoint، media query، container query، custom property، utility، variant، track، hover، focus|

## Python

|en|fa|
|-|-|
|list / dict / tuple / set|لیست / دیکشنری / تاپل / مجموعه|
|instance / attribute|نمونه / ویژگی|
|subclass / override|زیرکلاس / بازنویسی|
|exception / raises `X`|استثنا / خطای `X` می‌دهد|
|mutable / immutable|تغییرپذیر / تغییرناپذیر|
|slice / unpack|برش / باز کردن|
|iterable / iterator|پیمایش‌پذیر / پیمایشگر|
|decorator / generator|دکوراتور / تولیدگر|
|indentation|تورفتگی|
|positional / keyword argument|آرگومان موقعیتی / کلیدواژه‌ای|
|decorator factory / pattern matching|دکوراتورساز / تطابق الگو|
|inheritance / base case|ارث‌بری / حالت پایه|
|Latin|comprehension، closure، lambda، f-string، context manager، docstring، type hint، dunder، wrapper، dataclass، traceback|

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
|overflow / wraps around|سرریز / دور می‌زند|
|exclusive borrow / dangling|قرض انحصاری / معلق|
|trait bound / channel|قید trait / کانال|
|reference cycle / undefined behaviour|چرخهٔ ارجاع‌ها, not دور / رفتار تعریف‌نشده|
|a pattern matches|جور است|
|Latin|borrow checker، trait، struct، enum، variant، crate، slice، closure، unsafe، trait object، binding، guard، deadlock، invariant، panic (panic می‌کند)|

## AI and agents

|en|fa|
|-|-|
|agent / subagent|ایجنت / ساب‌ایجنت|
|agentic coding|کدنویسی با ایجنت|
|prompt injection|تزریق پرامپت|
|context window|پنجرهٔ کانتکست|
|token / hallucination|توکن / توهم|
|tool call|فراخوانی ابزار|
|instructions|دستورالعمل|
|chat / session|چت / نشست|
|permission / approve|مجوز / تأیید کردن|
|evidence / transcript|شواهد / رونوشت|
|workflow|روال کار|
|validator / criteria, rubric|اعتبارسنج / معیارها|
|sandbox / plugin|سندباکس / افزونه|
|secret / credentials|اطلاعات محرمانه / اطلاعات دسترسی|
|allowlist / least privilege|فهرست مجاز, not مجازی / کمترین دسترسی|
|guardrail / human review|حفاظ / بازبینی انسانی|
|spec / brief / template|مشخصات فنی / شرح کار / الگو|
|transport / primitive (MCP)|روش انتقال / مؤلفهٔ پایه|
|eval / grader / baseline|ارزیابی / نمره‌دهنده / خط پایه|
|regression / regression test|پسرفت / تست رگرسیون|
|scope: of a task / of a token, a config|محدوده / Latin scope|
|to hardcode / to paste|در کد ثابت کردن / جای‌گذاری کردن (in a prompt: بچسبان)|
|production|پروداکشن|
|untrusted|نامطمئن|
|Latin|skill، hook، few-shot، worker|

## Maths (school-book words)

|en|fa|
|-|-|
|numerator / denominator|صورت / مخرج|
|mixed number / decimal|عدد مخلوط / اعشاری|
|simplify, cancel|ساده کردن|
|factor: divisor / in a product|شمارنده / عامل|
|to factor / expand|تجزیه / باز کردن پرانتز|
|multiple / divisible|مضرب / بخش‌پذیر|
|gcd / lcm|ب.م.م / ک.م.م|
|power / exponent|توان / نما|
|reciprocal / opposite number|معکوس / قرینه|
|expression / term (summand)|عبارت / جمله|
|like terms / coefficient|جمله‌های متشابه / ضریب|
|square root / √ sign|ریشهٔ دوم / رادیکال|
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
|leg (right triangle)|ضلع قائمه, not ساق|
|calculus / rate of change|حسابان / آهنگ تغییر|
|antiderivative / chain rule|تابع اولیه / قاعدهٔ زنجیری|
|amplitude / period|دامنهٔ نوسان / دورهٔ تناوب|
|eigenvalue / trace|مقدار ویژه / اثر|
|coordinate plane / grade 5|صفحهٔ مختصات / پایهٔ پنجم|
|prime number / absolute value|عدد اول, never اول alone / قدر مطلق|
|improper fraction / expand a fraction|کسر بزرگ‌تر از واحد / نوشتن کسر مساوی|
|binomial formula / intercept theorem|اتحاد / قضیهٔ تالس|
|scale factor / solid / volume|نسبت تشابه / جسم / حجم|
|unit circle (robotics too)|دایرهٔ مثلثاتی, not دایرهٔ واحد|
|touches the axis|بر محور مماس است, not لمس می‌کند|
|pole / normal (line) / stretch|مجانب قائم / خط قائم / کشیدگی|
|mixing up (typical mistake)|اشتباه گرفتن, not قاطی کردن|
|matrix entry / inverse / transpose|درایه / وارون / ترانهاده|
|contour line / direction vector|منحنی تراز / بردار هادی|
|quartile / outlier / lottery|چارک / دادهٔ دورافتاده / بخت‌آزمایی|
|implication / quantifier / proof by contradiction|گزارهٔ شرطی / سور / برهان خلف|

## Robotics, electronics, control

|en|fa|
|-|-|
|resistor, resistance|مقاومت|
|supply / ground|تغذیه / زمین (GND)|
|voltage divider / pull-up|مقسم ولتاژ / مقاومت پول‌آپ|
|duty cycle / H-bridge|چرخهٔ کاری / پل H|
|pin / coil / switch|پایه / سیم‌پیچ / کلید|
|torque / gearbox|گشتاور / گیربکس|
|joint / link / gripper|مفصل / رابط / گریپر|
|forward / inverse kinematics|سینماتیک مستقیم / معکوس|
|pose|موقعیت و جهت|
|singularity|تکینگی|
|differential drive|ربات دیفرانسیلی|
|controller / sensor|کنترلر / سنسور|
|setpoint / plant|نقطهٔ تنظیم / سیستم تحت کنترل|
|step response|پاسخ پله|
|rise / settling time|زمان خیز / نشست|
|overshoot / windup|فراجهش / انباشت انتگرال|
|steady-state error|خطای حالت ماندگار|
|complementary filter|فیلتر مکمل|
|drift / tilt|رانش / کج‌شدگی|
|resolution (ADC)|دقت تفکیک|
|coast (motor) / stall torque|خلاص بودن / گشتاور توقف|
|clockwise / counter-clockwise|ساعتگرد / پادساعتگرد|
|open loop / closed loop|حلقهٔ باز / بسته, adjective حلقه‌باز / حلقه‌بسته|
|saturated / damping / I term|اشباع / میرایی / بخش I|
|actuator / encoder / odometry|عملگر / انکودر / اودومتری|
|gear ratio / wheel base|نسبت تبدیل / فاصلهٔ چرخ‌ها|
|forward voltage / debouncing|ولتاژ هدایت / حذف لرزش کلید|
|trajectory / hobby servo|مسیر زمانی / سرووی آماتوری|

## Networking

|en|fa|
|-|-|
|address / host|آدرس / هاست|
|router / switch|روتر / سوییچ|
|port / interface|پورت / اینترفیس|
|gateway / prefix|گیت‌وی / پیشوند|
|binary / decimal|دودویی / دهدهی|
|subnetting / address plan|زیرشبکه‌بندی / طرح آدرس‌دهی|
|subnet mask|ماسک زیرشبکه|
|wildcard mask|وایلدکارد ماسک|
|broadcast|برودکست|
|static / default route|مسیر استاتیک / پیش‌فرض|
|next hop / hop|هاپ بعدی / هاپ|
|trunk / tag|ترانک / تگ|
|permit / deny / implicit deny|اجازه / رد / رد ضمنی|
|lease / pool|اجارهٔ آدرس / محدودهٔ آدرس|
|packet / is dropped / is refused|بسته / دور انداخته می‌شود / پذیرفته نمی‌شود|
|reaches / up / shut down|به … دسترسی دارد / فعال / خاموش|
|source / destination|مبدأ / مقصد|
|inbound / outbound|در جهت ورودی / خروجی|
|longest prefix match / administrative distance|تطابق طولانی‌ترین پیشوند / فاصلهٔ مدیریتی|
|the first match decides|اولین تطابق تعیین می‌کند|
|encapsulation / hardening / violation|کپسوله‌سازی / ایمن‌سازی / نقض|
|layer 2 / department / site|لایهٔ 2 / واحد / دفتر|
|Latin|VLAN، access port، root bridge، root port، spanning tree، native VLAN، SVI، ACL، NAT|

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
|match|condition برقرار بودن, pattern تطابق (verb با … جور است), join partner جفت|
|open|file, joining باز, task هنوز حل نشده|
|review|code بازبینی, repeat مرور|
|rule|exam, class قانون, CSS, project, ACL, maths قاعده|
|plan|agent طرح, class برنامه|
|frame|network فریم, robot چارچوب مختصات, window قاب|
|current|electric جریان, else فعلی|
|gain|control بهره, else به دست آوردن|
|base|power پایه, triangle قاعده|
|index|database ایندکس, list اندیس|
|product|shop محصول, maths حاصل‌ضرب|
|statement|code دستور, maths گزاره|
|heads / tails|شیر / خط|
|answer|quiz پاسخ, result of a calculation جواب|
|→ in a sentence|← between Persian words, → inside Latin and formulas|

## Traps

|English|right (not)|
|-|-|
|not every command is safe|هر دستوری امن نیست (همهٔ دستورها امن نیستند)|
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

- Copy `$…$` as it is: `2.5` (Persian keeps the point), `(2, 5)`, `\sin`, `\operatorname{tr}`, `\text{cm}`.
- The app puts in the Persian word for `\gcd`, `\operatorname{lcm}`, `\text{opposite}`, `\text{adjacent}`, `\text{hypotenuse}`, `\text{distance}` and `\text{ of }`: leave these. As texts of their own (note "in the formula …") and in prose use the words above; distance فاصله. The formula's "of" is ·.
- Translate other words in `\text{…}`: and و, or یا, if اگر, both هر دو, none هیچ‌کدام, at least one دست‌کم یکی, not red قرمز نباشد, no head شیر نیاید, favourable حالت‌های مطلوب, possible همهٔ حالت‌ها, payout جایزه.

## Stays English

Dev Mastery, SQL Mastery, all app names, Pro (product), GitHub, Claude Code, Tailwind CSS, Python, Rust; commands, keywords, file and column names, data (`shipped`), keys (Enter), terminal output, error messages, `404 Not Found`, people's names.

# Hindi (hi)

One word per meaning, one spelling, one gender in all ten apps. **Nouns are masculine unless marked f.** `/` separates parallel terms. “Loanwords” lines fix the spelling and gender of English words.

## Voice

1. **आप with करें/-एँ**, never तुम/करो or कीजिए. “Use a while loop for the countdown.” ✓ उलटी गिनती के लिए while लूप इस्तेमाल करें। ✗ while लूप का उपयोग कीजिए।
2. **Short spoken Hindi**, no द्वारा, हेतु, के माध्यम से. “Everything runs in your browser.” ✓ सब कुछ आपके ब्राउज़र में चलता है। ✗ …ब्राउज़र द्वारा निष्पादित होता है।
3. **No gendered “I”.** “I can rotate and chain coordinate frames” ✓ फ़्रेम घुमाना और जोड़ना आता है ✗ मैं फ़्रेम घुमा सकता हूँ
4. **Loanwords in Devanagari.** Latin only for code, acronyms (API, VLAN), names and what this page prints in Latin. “A request comes back with 404.” ✓ रिक्वेस्ट के जवाब में 404 आता है। ✗ Request 404 return करती है।
5. **Endings stand apart**, no hyphen, no English -s: VLAN में, `JOIN` से. Masculine loans keep their plural (3 कॉलम), feminine take -ें/-याँ (फ़ाइलें, क्वेरियाँ), both -ों before में/को/से. “two VLANs talking” ✓ दो VLAN आपस में बात करते हैं ✗ दो VLANs
6. **Give code a noun**, it decides the gender. “Average `price`” ✓ `price` कॉलम का औसत ✗ `price` की औसत
7. **Reorder placeholders.** “{done} of {total} levels” ✓ {total} में से {done} लेवल ✗ {done} का {total} लेवल. Counts that can be 1: “{count} of 3 stars” ✓ सितारे: 3 में से {count}
8. **Danda touches the last word**, code or formula. “Check with `show vlan brief`.” ✓ जाँचें: `show vlan brief`। ✗ `show vlan brief` . None where English has no full stop. Quotes “…”. No em dash.
9. **Digits 0-9 as in the source.** “5 million” ✓ पचास लाख (in words, the check compares digits), billion अरब ✗ ५०,००,०००
10. **Spelling**: dot only in ज़ फ़ ड़ ढ़ (फ़ाइल; but गलत, खत्म, बाकी, खाली); ँ in बनाएँ, यहाँ, जाँच; नई, गई. “Show a hint” ✓ संकेत दिखाएँ ✗ संकेत दिखायें
11. **Titles are nouns or -ना, buttons are commands.** “Sorting with key and lambda” ✓ key और lambda से सॉर्ट करना ✗ …सॉर्ट करें
12. **Calm praise.** “Not quite.” ✓ अभी सही नहीं। ✗ ओह! लगभग!

**Git Mastery** says “{total} में से {done} लेवल”, “फिर कोशिश करें”, “परीक्षा शुरू करें”: copy that. Where it wavers: लेवल not स्तर, हटाना not डिलीट, एडवांस्ड not उन्नत, इस्तेमाल not उपयोग, खाता not अकाउंट, कमिट/ब्रांच not commit/branch, रिफ़्रेश not रीफ़्रेश, डिबग not डीबग, सिम्युलेशन not सिमुलेशन, मेन्यू not मेनू, अगर not यदि (formulas: यदि). Its करो, -एं and — are mistakes.

<!-- prettier-ignore-start -->

## Interface

|English|hi|note|
|-|-|-|
|level|लेवल||
|course / chapter / stage|कोर्स / अध्याय / स्टेज||
|lesson / exercise|पाठ / अभ्यास||
|task / goal / hint|टास्क / लक्ष्य / संकेत||
|solution|समाधान|of an equation हल|
|explanation / example|व्याख्या f / उदाहरण||
|Beginner / Advanced|बिगिनर / एडवांस्ड|tier Pro: Pro|
|progress / streak|प्रगति f / स्ट्रीक f||
|points / coins / stars|अंक / सिक्के / सितारे|GitHub star: स्टार|
|achievement / leaderboard|उपलब्धि f / लीडरबोर्ड||
|certificate / exam|सर्टिफ़िकेट / परीक्षा f|Final exam: अंतिम परीक्षा|
|Hand in|जमा करें||
|Passed / Not passed yet|पास / अभी पास नहीं हुए||
|attempt / Try again|कोशिश f / फिर कोशिश करें||
|quiz / question / answer|क्विज़ f / सवाल / जवाब||
|Correct / Wrong|सही / गलत||
|solved / Done|हल हो गया / हो गया||
|locked / unlock|लॉक / अनलॉक करें||
|sign in / sign out|साइन इन / साइन आउट|sentence: साइन इन करें|
|account|खाता||
|playground / cheat sheet|प्लेग्राउंड / चीट शीट f||
|Home / settings / skin|होम / सेटिंग्स f / स्किन f||
|Get Pro / purchase|Pro लें / खरीद f||
|Run / Check|चलाएँ / जाँचें||
|Start / Continue|शुरू करें / जारी रखें||
|Start over / Reset|फिर से शुरू करें / रीसेट करें||
|Next / Previous / Back|आगे / पिछला / वापस|Next level: अगला लेवल|
|Skip / Finish|छोड़ें / पूरा करें||
|Save / Delete, Remove|सहेजें / हटाएँ|a person: निकालें|
|Copy / Copied|कॉपी करें / कॉपी हो गया||
|Close / Cancel|बंद करें / रद्द करें||
|Show / Hide|दिखाएँ / छिपाएँ||
|Try it|आज़माएँ||
|Match / Order (exercise)|जोड़े मिलाएँ / क्रम में लगाएँ||
|Tip / Note / Watch out|टिप f / ध्यान दें / सावधान||
|teacher / student, learner|शिक्षक / विद्यार्थी|account: शिक्षार्थी खाता|
|step / step by step|चरण / चरण दर चरण||
|type, kind|प्रकार|in code: टाइप|
|on / off|चालू / बंद||
|failed try / stuck|असफल कोशिश f / अटके||
|best result / high score|सबसे अच्छा नतीजा / हाई स्कोर||
|join a class / joining|शामिल होना / प्रवेश||
|review an exam / a course|समीक्षा f / दोहराएँ|code: रिव्यू|
|capstone|फ़ाइनल प्रोजेक्ट|Certified: X: सर्टिफ़ाइड: X|
|option (to choose)|विकल्प||
|message / error message|मैसेज / एरर मैसेज|Rust compiler, channel: संदेश|
|by default|डिफ़ॉल्ट रूप से|never डिफ़ॉल्ट में|
|arrow keys|तीर वाले बटन||

Loanwords: इमेज f, प्रीव्यू, शॉर्टकट, लैब f, डेडलाइन f, रैंक f, थीम f, शॉप f (in the app; Byte Shop: दुकान), मेन्यू, यूज़र, साइज़, एंट्री f, एनिमेशन, पिक्सल, रिफ़्रेश, सिम्युलेट, सिम्युलेशन; धुँधला (dimmed) with ँ.

## Programming

|English|hi|
|-|-|
|value|मान|
|integer, whole number / character|पूर्णांक / वर्ण|
|calculation|गणना f|
|condition|शर्त f|
|return / run / print|लौटाना / चलाना / प्रिंट करना|
|error / bug / mistake|एरर / बग / गलती f|
|raise / catch|उठाना / पकड़ना|
|sort|सॉर्ट करना, बढ़ते / घटते क्रम में|
|even / odd|सम / विषम|
|negative / positive number|ऋणात्मक / धनात्मक|
|uppercase / lowercase letters|बड़े / छोटे अक्षर|
|round, curly, square brackets|गोल, कर्ली, चौकोर ब्रैकेट|
|round of a loop|चक्कर|
|at runtime / at compile time|रनटाइम पर / कंपाइल टाइम पर|
|idiomatic|प्रचलित तरीके का|
|repo|रिपॉज़िटरी f|
|diff|diff|

Loanwords: वैरिएबल, कॉन्स्टेंट, फ़ंक्शन, मेथड, आर्ग्युमेंट, पैरामीटर, टाइप, स्ट्रिंग f, ऐरे, एलिमेंट, इंडेक्स, लूप, एक्सप्रेशन, स्टेटमेंट, कीवर्ड, एक्सेप्शन, ऑब्जेक्ट, क्लास f, मॉड्यूल, लाइब्रेरी f, डिफ़ॉल्ट, डेटा, ब्रैकेट, फ़ाइल f, फ़ोल्डर, पाथ, कमिट, ब्रांच f, मर्ज, कॉन्फ्लिक्ट, वर्ज़न, पुल रिक्वेस्ट f, पुश, फ़ेच, रीबेस, डिप्लॉय, इम्पोर्ट, डिबग, डॉक्यूमेंटेशन (docs: डॉक्स), डिपेंडेंसी f, कन्वेंशन, फ़ॉर्मेट, प्लेसहोल्डर, फ़ॉलबैक, टाइमस्टैंप, सिंगल / डबल कोट.

## SQL

|English|hi|
|-|-|
|row / column|पंक्ति f / कॉलम|
|result|नतीजा|
|primary, foreign key|primary key f, foreign key f|
|to join tables|टेबलें जोड़ना|
|sum / average / count|योग / औसत / गिनती f|
|running total|रनिंग टोटल|
|`NULL`|`NULL`, never शून्य or खाली|
|tie|बराबरी f|
|insert / update|पंक्ति जोड़ना / बदलना|
|round to 2 places|2 दशमलव स्थान तक राउंड करना|
|case-sensitive|बड़े-छोटे अक्षर अलग माने जाते हैं|
|customer / shop / price|ग्राहक / दुकान f / कीमत f|
|relationship / one to many|संबंध / एक से अनेक|
|optional / mandatory|वैकल्पिक / ज़रूरी|
|unique (value, index)|यूनीक|
|sold out|जिसका स्टॉक खत्म है|
|pending / shipped / cancelled order|पेंडिंग / भेजा जा चुका / रद्द ऑर्डर|
|revenue|बिक्री की रकम f|
|category / department|कैटेगरी f / विभाग|
|review / rating (of a product)|रिव्यू / रेटिंग f|
|row without a partner|बिना मेल वाली पंक्ति f|
|chain of command|रिपोर्टिंग की कड़ी f|

Loanwords: डेटाबेस, टेबल f, क्वेरी f, सबक्वेरी f, क्वेरी बिल्डर, क्लॉज़, जॉइन, सेल्फ़ जॉइन, सॉर्टिंग f, कार्डिनैलिटी f, ER डायग्राम, क्रो फ़ुट, ग्रुप, फ़िल्टर, एग्रीगेट, एलियस, डुप्लिकेट, कंस्ट्रेंट, स्कीमा, व्यू, ट्रांज़ैक्शन, रोलबैक, विंडो फ़ंक्शन, प्रॉडक्ट, यूनिट f, आइटम, क्वेरी प्लान, अपसर्ट, ट्रिगर, पार्टिशन.

## Terminal

|English|hi|
|-|-|
|line|लाइन f|
|directory|डायरेक्टरी f|
|current / parent directory|मौजूदा / पैरेंट डायरेक्टरी f|
|absolute / relative path|एब्सोल्यूट / रिलेटिव पाथ|
|option (`-l`)|ऑप्शन|
|hidden file|छिपी फ़ाइल f|
|owner / group / others|मालिक / ग्रुप / बाकी सब|
|permission|अनुमति f|
|executable|चलाने लायक|
|kill a process|प्रोसेस बंद करना|
|recursively|अंदर के सभी फ़ोल्डरों समेत|
|globbing, wildcard|वाइल्डकार्ड|
|regular file|सामान्य फ़ाइल f|
|overwrite / append|ओवरराइट करना / अंत में जोड़ना|
|success / failure (exit status)|सफलता / असफलता f|
|practice shell|अभ्यास शेल|

Loanwords: टर्मिनल, शेल, कमांड f, इनपुट, आउटपुट, पाइप, रीडायरेक्ट, एग्ज़िट स्टेटस, स्क्रिप्ट f, प्रोसेस, जॉब, बैकग्राउंड, सिग्नल, फ़ील्ड, पैटर्न, एनवायरनमेंट वैरिएबल, स्ट्रीम f, पाइपलाइन f, हिस्ट्री f.

## HTTP and APIs

|English|hi|
|-|-|
|authentication|ऑथेंटिकेशन (आप कौन हैं)|
|authorization|ऑथराइज़ेशन (क्या अनुमति है)|
|log in (in a task)|लॉगिन करना|
|API key|API key f|
|expire|एक्सपायर होना|
|retry|दोबारा भेजना|
|follow (a redirect, the next link)|फ़ॉलो करना|
|copy of a book|प्रति f, प्रतियाँ|
|borrow / loan (library)|उधार लेना / उधार|

Loanwords: एंडपॉइंट, रिक्वेस्ट f, रिस्पॉन्स, हेडर, बॉडी f, स्टेटस कोड, रिसोर्स, क्लाइंट, सर्वर, क्वेरी पैरामीटर, एक्सेस टोकन, सीक्रेट, सिग्नेचर, रेट लिमिट f, कैश, आइडेम्पोटेंट, प्रीफ़्लाइट, ओरिजिन, वेबहुक, इवेंट, पोलिंग f, पेज, पेजिंग f, कर्सर, म्यूटेशन, रॉ (raw), कंडीशनल रिक्वेस्ट f, लॉस्ट अपडेट, डिलीवरी f, रिसीवर, पेलोड, बैकऑफ़.

## CSS

|English|hi|
|-|-|
|rule|नियम|
|width / height|चौड़ाई f / ऊँचाई f|
|centred|बीच में|
|main / cross axis|मुख्य / क्रॉस अक्ष|
|rounded corners|गोल कोने|
|weight (font)|मोटाई f|
|on hover|होवर करने पर|
|checked (state)|चेक किया हुआ|
|horizontal / vertical|हॉरिज़ॉन्टल / वर्टिकल|
|negative (margin, offset)|नेगेटिव|
|smooth|बिना झटके के|
|reduced motion|कम मोशन|
|arbitrary value (Tailwind)|मनचाहा मान|

Loanwords: प्रॉपर्टी f, सिलेक्टर, यूटिलिटी क्लास f, पैडिंग f, मार्जिन, बॉर्डर, बॉक्स, कॉन्टेंट, गैप, स्पेसिंग f, कंटेनर, पैरेंट, चाइल्ड, ग्रिड, लेआउट, व्यूपोर्ट, ब्रेकपॉइंट, मीडिया क्वेरी f, रिस्पॉन्सिव, स्पेसिफ़िसिटी f, कैस्केड, शैडो, ग्रेडिएंट, फ़ॉन्ट, फ़ोकस, ट्रांज़िशन, कंपोनेंट, कॉन्ट्रास्ट, एक्सेसिबिलिटी f, स्क्रीन रीडर, बैटल, स्यूडो-क्लास f, कस्टम प्रॉपर्टी f, लॉजिकल प्रॉपर्टी f, कंटेनर क्वेरी f, कैस्केड लेयर f, व्यू ट्रांज़िशन, चिप f, ऑफ़सेट, ब्लर, स्प्रेड.

## Python

|English|hi|
|-|-|
|key and value|key f और मान|
|yields|(एक-एक करके) देता है|
|loop over|पर लूप चलाना|
|in place (sort)|उसी लिस्ट में|
|remainder|शेषफल|
|whitespace|खाली जगह f|
|hidden tests|छिपे टेस्ट|

Loanwords: लिस्ट f, टपल, डिक्शनरी f, सेट, कॉम्प्रिहेंशन, जनरेटर, इटरेटर, डेकोरेटर, रैपर, स्लाइस, अनपैक, इंडेंटेशन, कोलन, ऐट्रिब्यूट, सबक्लास f, इनहेरिट, डंडर मेथड, कॉन्टेक्स्ट मैनेजर, रिकर्शन, बेस केस, म्यूटेबल, इम्यूटेबल, लेज़ी, स्टैंडर्ड लाइब्रेरी f, f-स्ट्रिंग f, टाइप हिंट, लैम्ब्डा, डेटाक्लास f, इनहेरिटेंस, ओवरराइड, इटरेबल, नोड.

## Rust

|English|hi|
|-|-|
|borrow|बॉरो, बॉरो करना|
|is moved / is dropped|मूव / ड्रॉप हो जाता है|
|panics|पैनिक करता है|
|was moved (state)|मूव हो चुका है|
|`x` owns `y` / shared ownership|`x`, `y` का ओनर है / साझा ओनरशिप|
|lives, is alive / outlives|ज़िंदा रहता है / से ज़्यादा देर ज़िंदा रहता है|
|concrete type|असली टाइप|
|thread-safe|थ्रेड के लिए सुरक्षित|
|struct / enum|struct / enum|
|match arm|`match` की आर्म f|

Loanwords: ओनरशिप f, ओनर, बॉरो चेकर, रेफ़रेंस, शेयर्ड, एक्सक्लूसिव, लाइफ़टाइम, कंपाइलर, वेरिएंट, ट्रेट, ट्रेट ऑब्जेक्ट, बाउंड, जेनेरिक, क्लोज़र, थ्रेड, लॉक, हीप, स्टैक, पॉइंटर, बाइंडिंग f, शैडोइंग f, क्रेट, मैक्रो, वेक्टर, मेमोरी लीक, डिस्पैच, कॉनकरेंसी f, डैंगलिंग रेफ़रेंस, डेटा रेस f, डेडलॉक, कैप्चर / कंज़्यूम करना.

## LLMs and agents

|English|hi|
|-|-|
|instructions (file)|निर्देश (निर्देश फ़ाइल f)|
|untrusted|जिस पर भरोसा न हो|
|hallucinate|मनगढ़ंत जवाब देना|
|verify / evidence|जाँचना / सबूत|
|source / claim|स्रोत / दावा|
|scope (of a plan)|दायरा|
|approve / reject / approval|मंज़ूर / नामंज़ूर करना / मंज़ूरी f|
|least privilege / minimal scope|सिर्फ़ ज़रूरी अनुमति / स्कोप, never कम से कम (“at least”)|
|constraint (in a prompt / a subagent’s brief)|शर्त f / पाबंदी f|
|summary / tone|सारांश / लहजा|
|rubric / model answer|कसौटी f / नमूना जवाब|
|agentic coding|एजेंट से कोडिंग|
|The agent toolbox (course)|एजेंट टूलबॉक्स|
|fetched content / injected instruction|बाहर से लाया गया कॉन्टेंट / घुसाया गया निर्देश|
|approval prompt / trust prompt|मंज़ूरी का सवाल / भरोसे का सवाल|
|permission mode / permission rule|अनुमति मोड / अनुमति का नियम|
|allowlist / deny rule|अनुमति सूची f / रोक का नियम|
|scope creep|दायरे से बाहर के बदलाव|
|definition of done|काम कब पूरा माना जाएगा|
|gotcha|फँसाने वाली बात f|
|lethal trifecta|घातक तिकड़ी f|
|human in the loop|लूप में इंसान|
|unattended|बिना निगरानी के|
|deprecated|पुराना घोषित|

Loanwords: मॉडल, प्रॉम्प्ट, एजेंट, सबएजेंट, कॉन्टेक्स्ट, कॉन्टेक्स्ट विंडो f, टोकन, टूल, टूल कॉल f, स्किल f, प्लगइन, हुक, MCP सर्वर, प्रॉम्प्ट इंजेक्शन, सैंडबॉक्स, क्रेडेंशियल, सेशन, चैट f, प्लान, रिव्यू, स्पेसिफ़िकेशन, ड्राफ़्ट, प्रोडक्शन, रिलीज़ f, इश्यू, प्रीसेट, कैटलॉग, वैलिडेटर, फ़्यू-शॉट, ब्रीफ़, इवैल, साइड इफ़ेक्ट, चेकपॉइंट, वर्कट्री, हेडलेस.

## Maths

NCERT words. Instructions: ज्ञात करें, हल करें, सरल करें.

|English|hi|
|-|-|
|place value / tenths, hundredths|स्थानीय मान / दशांश, शतांश|
|numerator / denominator|अंश / हर|
|common denominator|समान हर|
|expand / reduce a fraction|समतुल्य भिन्न बनाना / सरल करना|
|factor / multiple / divisor|गुणनखंड / गुणज / भाजक|
|prime / divisible by|अभाज्य संख्या f / से विभाज्य|
|proportional / inversely proportional|समानुपाती / व्युत्क्रमानुपाती|
|power / base / exponent|घात f / आधार / घातांक|
|highest power / power laws|सबसे बड़ी घात (never ऊँची) / घातांक के नियम (घात का नियम: derivative)|
|fraction / rule of three|भिन्न f / ऐकिक नियम|
|reciprocal|व्युत्क्रम|
|round to|तक सन्निकटित करना|
|expression / formula|व्यंजक / सूत्र|
|term / like terms / coefficient|पद / समान पद / गुणांक|
|variable / constant|चर / अचर|
|expand a bracket / factor|कोष्ठक खोलना / गुणनखंड करना|
|factor out / binomial formula|उभयनिष्ठ बाहर लेना / सर्वसमिका f|
|inequality / system of equations|असमिका f / समीकरण निकाय|
|substitution / elimination|प्रतिस्थापन / विलोपन विधि f|
|exactly one / infinitely many solutions|ठीक एक हल / अनंत हल|
|function / domain / range|फलन / प्रांत / परिसर|
|graph / curve|ग्राफ़ / वक्र|
|coordinate plane / coordinate|निर्देशांक तल / निर्देशांक|
|unit circle|इकाई वृत्त|
|origin / quadrant|मूल बिंदु / चतुर्थांश|
|intersection point|प्रतिच्छेद बिंदु|
|horizontal / vertical|क्षैतिज / ऊर्ध्वाधर|
|reflection / rotation / translation|परावर्तन / घूर्णन / स्थानांतरण|
|image (of a point)|प्रतिबिंब|
|degree (angle)|डिग्री f, never अंश (numerator)|
|slope / y-intercept|ढाल f / y-अंतःखंड|
|linear / quadratic / pq formula|रैखिक / द्विघात / pq-सूत्र|
|parabola / vertex|परवलय / शीर्ष|
|standard parabola|मानक परवलय|
|discriminant / root / zero|विविक्तकर / मूल / शून्यक|
|interval, open / closed|अंतराल, विवृत / संवृत|
|hypotenuse / leg|कर्ण / समकोण वाली भुजा f|
|opposite / adjacent side|सम्मुख / संलग्न भुजा f|
|sine, cosine, tangent|Latin: $x$ का sine|
|perimeter / circumference|परिमाप / परिधि f|
|limit / continuous|सीमा f / संतत|
|gap / pole|छिद्र / ध्रुव|
|derivative / differentiate|अवकलज / अवकलन करना|
|tangent / secant / normal|स्पर्श रेखा f / छेदक रेखा f / अभिलंब|
|maximum / minimum|उच्चतम / निम्नतम|
|increasing / decreasing|वर्धमान / ह्रासमान|
|inflection point|नति परिवर्तन बिंदु|
|saddle point|पल्याण बिंदु|
|integral / antiderivative|समाकल / प्रतिअवकलज|
|sequence / geometric series|अनुक्रम / गुणोत्तर श्रेणी f|
|growth factor|वृद्धि गुणक|
|convergent / divergent|अभिसारी / अपसारी|
|vector / matrix / determinant|सदिश / आव्यूह / सारणिक|
|column / entry / inverse / transpose (of a matrix)|स्तंभ / अवयव / व्युत्क्रम / परिवर्त|
|dot / cross product|अदिश / सदिश गुणनफल|
|eigenvalue|आइगेन मान|
|probability / conditional probability|प्रायिकता f / सप्रतिबंध प्रायिकता f|
|expected value|अपेक्षित मान|
|fair die; heads / tails|निष्पक्ष पासा; चित / पट|
|trial / success|परीक्षण / सफलता f|
|payout / stake / marble|इनाम / दाँव / गेंद f|
|data / positive (test)|आँकड़े / पॉज़िटिव|
|mean / median|माध्य / माध्यक (never माध्यिका)|
|variance / standard deviation / outlier|प्रसरण / मानक विचलन / बाहरी मान|
|set / proof / induction|समुच्चय / उपपत्ति f / गणितीय आगमन|
|calculus / linear algebra|कलन / रैखिक बीजगणित|

## Robotics, electronics, control

|English|hi|
|-|-|
|resistance / resistor|प्रतिरोध / रेज़िस्टर|
|in series / in parallel|सीरीज़ में / पैरेलल में|
|speed / velocity / acceleration|गति f / वेग / त्वरण|
|elbow / shoulder / wrist|कोहनी f / कंधा / कलाई f|
|rotation / translation|रोटेशन / ट्रांसलेशन|
|vector / matrix (here)|वेक्टर / मैट्रिक्स|
|counter-clockwise|घड़ी की उलटी दिशा में|
|obstacle|रुकावट f|
|target / heading|लक्ष्य / दिशा f|
|measurement|माप f|
|position of the gripper / of a servo|स्थिति f / पोज़िशन f|
|oscillation|दोलन|
|small / large resistor|छोटे / बड़े मान वाला रेज़िस्टर|
|closed switch|चालू स्विच, never बंद|
|wheel base|पहियों के बीच की दूरी f|
|part (component)|पुर्ज़ा|

Loanwords: वोल्टेज, करंट, सर्किट, शॉर्ट सर्किट, पिन f, कैपेसिटर, डायोड, सेंसर, मोटर f, गियरबॉक्स, एनकोडर, ड्यूटी साइकिल, टॉर्क, लोड, कंट्रोलर, सेटपॉइंट, स्टेप रिस्पॉन्स, राइज़ टाइम, सेटलिंग टाइम, ओवरशूट, स्टेडी-स्टेट एरर, टाइम कॉन्स्टेंट, सप्लाई f, रिज़ॉल्यूशन, एक्सेलेरोमीटर, जाइरो, कॉम्प्लिमेंटरी फ़िल्टर, डिफ़रेंशियल ड्राइव, नॉइज़, ड्रिफ़्ट, रोबोट आर्म f, लिंक, जॉइंट, ग्रिपर, फ़ॉरवर्ड / इनवर्स काइनेमैटिक्स f, पोज़, ओपन / क्लोज़्ड लूप, इंटीग्रल / डेरिवेटिव (PID), डैंपिंग f, सैचुरेटेड, वाइंडअप, ट्रैजेक्टरी f, जैकोबियन, इनवर्स, ट्रांसपोज़.

## Networking

|English|hi|
|-|-|
|IP, MAC address|IP एड्रेस, MAC एड्रेस|
|usable hosts|इस्तेमाल लायक होस्ट|
|root bridge / root port|Latin, because रूट is “route”|
|tagged / untagged|टैग वाला / बिना टैग|
|flood|सभी पोर्ट पर भेजना|
|permit / deny (ACL)|अनुमति देना / रोकना|
|inbound / outbound|अंदर आने वाला / बाहर जाने वाला; on an interface: अंदर आने / बाहर जाने की दिशा में|
|up / down (port)|चालू / बंद|
|plain text|सादा टेक्स्ट|
|headquarters / branch|मुख्यालय / शाखा f|
|implicit deny|छिपा हुआ deny|
|fault|गड़बड़ी f|
|violation (port security)|उल्लंघन|

Loanwords: राउटर, स्विच, होस्ट, इंटरफ़ेस, पोर्ट, केबल f, सबनेट, मास्क, बाइनरी f, डेस्टिनेशन, पिंग, स्पैनिंग ट्री, प्रीफ़िक्स, ऑक्टेट, ब्रॉडकास्ट, डिफ़ॉल्ट गेटवे, रूट, राउटिंग टेबल f, नेक्स्ट हॉप, पैकेट, सेगमेंट, लेयर f, ट्रंक, एक्सेस पोर्ट, नेबर, लीज़ f, पूल, प्रिविलेज्ड मोड, पब्लिक / प्राइवेट एड्रेस, एन्क्रिप्टेड, सोर्स, कॉस्ट f, प्रायोरिटी f, कॉन्फ़िगरेशन, ACL f, ब्लॉक साइज़, लॉन्गेस्ट प्रीफ़िक्स मैच, वाइल्डकार्ड मास्क.

## One word, several meanings

|English|hi|
|-|-|
|table|SQL टेबल f; maths सारणी f|
|key|database, API, dict: key f in Latin (की is “of”); keyboard: बटन|
|set|Python सेट; maths समुच्चय; verb सेट करना|
|order|shop ऑर्डर; sequence क्रम|
|range|function, statistics परिसर; numbers रेंज f|
|mean|average माध्य; “this means” मतलब|
|branch|git ब्रांच f; `if`, tree, office शाखा f|
|match|मेल खाना; Rust `match`|
|scope|code, token स्कोप; plan दायरा|
|frame|network, robot, SQL फ़्रेम; wood चौखट f|
|ground|electric ग्राउंड; earth ज़मीन f; “ground answers” स्रोत पर टिकाना|
|gain|control गेन; money लाभ|
|base|power आधार; robot बेस|
|power|$x^n$ घात f; watts पावर f; “power cut” बिजली जाना|
|root|equation मूल; $\sqrt{x}$ वर्गमूल; user, bridge root|
|term|algebra पद, a whole expression व्यंजक; PID टर्म; word शब्द|
|open|not solved yet बाकी; for joining खुला; button खोलें|
|free|no cost मुफ़्त; free play खुला|
|class|group, code, CSS क्लास f; school grade कक्षा f|
|decimal|2.5 दशमलव; number system डेसिमल|
|maximum|of a function उच्चतम; a limit अधिकतम|
|address|network, memory एड्रेस; e-mail पता|
|left / right|बायाँ / दायाँ; remaining बाकी; correct सही|
|हर|also “every”: write प्रत्येक next to a denominator|

## Traps

|English|right reading|
|-|-|
|moved for good / on purpose|हमेशा के लिए बदला / जान-बूझकर|
|turning in place (robot)|अपनी जगह पर घूमना|
|“looks done”|“लगता है काम हो गया”|
|closes the loop|एजेंट खुद देख लेता है कि काम हुआ या नहीं|
|a lead, not proof|सुराग, सबूत नहीं|
|untrusted content|never अविश्वसनीय (“unbelievable”)|
|X belongs in Y|X को Y में रखें, not X की जगह Y में है|
|NAT translates addresses|एड्रेस बदलता है, never अनुवाद|
|the server answers 304|सर्वर 304 लौटाता है|
|first match wins|जो नियम पहले मेल खाए, वही लागू होता है|
|the rule holds|नियम लागू होता है|
|the exponent drops by one|घातांक 1 कम हो जाता है|
|3 V drop across R|R पर 3 V का वोल्टेज ड्रॉप होता है|
|where $f$ is heading|$f$ किस मान की ओर बढ़ता है|
|at least / at most|कम से कम / ज़्यादा से ज़्यादा|

<!-- prettier-ignore-end -->

## Words in formulas, decimals

- **Leave as in the English formula**, the app writes the Hindi word: `\gcd`, `\operatorname{lcm}`, `\text{opposite}`, `\text{adjacent}`, `\text{hypotenuse}`, `\text{distance}`, `\text{ of }`. Their own entries in the catalog: HCF, LCM, सम्मुख, संलग्न, कर्ण, दूरी, `·`.
- Any other word in `\text{…}` is yours: and और, or या, if यदि, otherwise अन्यथा, no solution कोई हल नहीं, at least one कम से कम एक, both दोनों, none कोई नहीं, no head कोई चित नहीं, favourable अनुकूल, possible संभव, payout इनाम. Units and `\sin`, `\ln`, `\lim` stay.
- In prose gcd is HCF (महत्तम समापवर्तक), lcm is LCM (लघुत्तम समापवर्त्य); `gcd()` in code stays.
- Hindi keeps the decimal point everywhere, in formulas and prose: 2.5, contrast 4.5:1.

## Stays English

Dev Mastery, SQL Mastery and all app names, Pro, XP, Byte Shop, Shelf, Claude Code, GitHub, Tailwind; people (Anna, Ben); commands, keywords, file, header and column names, terminal output, quoted error messages; Enter, Ctrl+C; V, Ω, px, kg.

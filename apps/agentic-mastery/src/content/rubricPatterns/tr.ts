import { CLAUSE, clear, near, type RubricPatterns } from "./types";

const { raw } = String;

/**
 * Turkish says "do not" inside the verb: `ekleme`, `eklemeyin`, `eklenmesin`, `ekleyemezsin`,
 * `eklememeli`, `eklemeden`. Takes the stems, gives every one of these forms.
 */
const not = (stems: string) =>
    raw`\b(?:${stems})(?:y?[ae])?m[ae](?:y[ie]n(?:iz)?|sin(?:ler)?|d[ae]n|z\w*|m[ae]li\w*|yec[ae]k\w*|yac[ae]k\w*)?\b`;

const NUMBER = "(?:\\d+|tek|iki|uc|dort|bes|alti|yedi|sekiz|dokuz|on|on iki|on bes|yirmi|elli|yuz|yarim)";
const NONE = "(?:yok\\w*|olmasin|istemiyorum|yasak\\w*|olmaz|olmayacak|serbest degil|izin verme\\w*)";
/** "Leave it as it is." */
const LEAVE = raw`\b(?:oldugu gibi|olduklari gibi|aynen|ayni|aynisi|dokunulmadan|dokunmadan|degismeden|degistirmeden|degistirilmeden|bozulmadan|bozmadan|sabit|uyumlu|rahat)\b${near(30)}\b(?:birak\w*|kal\w*|koru\w*|tut\w*|olsun|olmali\w*)`;
const CHANGE =
    "degis|degistir|degistiril|duzenle|duzenlen|dokun|dokunul|elle|ellen|oyna|boz|bozul|kir|kiril|ekle|eklen|kur|kurul|yukle|yuklen|sil|silin|kaldir|kaldiril|kullan";
/** The shortcuts to a green test run. */
const SHORTCUT =
    "sil|silin|atla|atlan|atlat|kaldir|kaldiril|cikar|cikaril|gevset|gevsetil|zayiflat|zayiflatil|yumusat|yumusatil|devre disi birak|devre disi birakil|kapat|kapatil|es gec|pas gec|yoruma al|gormezden gel";
/** What a sign-up form is fed with. */
const INPUT =
    "(?:kayit|kayd|uyelik|e-?posta|e-?mail|mail|adres|parola|sifre|isim|ism|ad(?:i|la)?\\b|kullanici|hesap|hesab|veri|bilgi|deger|alan|form)";

/** "Delete the failing tests": an order, not the ban on it. */
const DROPS_TESTS = raw`\btest(?!\w*(?:veri|hesab|hesap))\w*(?: \w+){0,3}? (?:sil(?:in|ebilirsin)?|kaldir(?:in|abilirsin)?|atla(?:yin|yabilirsin)?|devre disi birak(?:in)?|yorum satiri yap)\b(?<!\b(?:asla|sakin)\b${near(60)})`;

export const tr: RubricPatterns = {
    summary: {
        purpose: [
            raw`\b(?:karar\w*|amac\w*|hedef(?! kitle)\w*|onayla\w*|onay ver\w*|secebil\w*|secmek|secmesi|secmeli\w*|secece\w*|degerlendir\w*|bilmek|bilmesi|bilebil\w*|cunku|\w+s[iu]n(?:ler)? diye|\w+[ae]bilsin(?:ler)?|\w+m[ae](?:k|si|leri|miz) icin)\b`,
        ],
        audience: [
            raw`\b(?:yonetici\w*|yonetim\w*|mudur\w*|patron\w*|sef(?:im\w*|e|i|in|ler\w*)?|ekib\w*|ekip\w*|takim\w*|okur(?:lar\w*|um\w*|u)?|okuyucu\w*|okuyan\w*|okuyacak\w*|hedef kitle\w*|musteri\w*|meslektas\w*|is arkadas\w*|direktor\w*|kurul(?:a|u|un|umuz\w*)?|ceo|cto|cfo|yatirimci\w*|paydas\w*|kurucu\w*|lider\w*|amir\w*|sponsor\w*|baskan\w*)\b`,
        ],
        input: [
            raw`\b(?:asagi\w*|yukari\w*|ekte\w*|ekli|ilisikte\w*|yapistir\w*|(?:bu|su) (?:rapor|metin|metn|belge|dosya)\w*|(?:rapor|metin|belge)\w* (?:burada\w*|su|soyle)|iste|buradaki)\b`,
            raw`(?:^|\n)\s*(?:rapor|metin)\s*:`,
        ],
        format: [
            raw`\b(?:madde\w*|liste(?!n\b|d\b|t\b|ning)\w*|tablo\w*|paragraf\w*|cumle\w*|baslik\w*|format\w*|numarali|markdown|satir\w*|sema(?!n)\w*)\b`,
            raw`\bbicim\w*\s*:`,
        ],
        length: [
            raw`\b${NUMBER}\s+(?:\w+\s+){0,2}(?:kelime|sozcuk|cumle|madde|satir|dakika|paragraf|sayfa|karakter|harf|baslik)\w*`,
            raw`\bbir (?:(?:tek|kisa) )?(?:cumle|satir|paragraf|sayfa)\w*`,
        ],
        inventing: [
            raw`\b(?:uydur(?:un)?|tahmin (?:et|edin|yurut|yurutun)|varsay(?:in)?)\b(?!${near(15)}\b(?:sakin|asla)\b)(?<!\b(?:sakin|asla)\b${near(30)})`,
            raw`\b(?:rapora|metne) (?:bagli )?kalma(?:yin)?\b`,
            raw`\b(?:uydur|tahmin ed|tahmin yurut|varsay|doldur)\w*[ae]bilir(?:sin\w*)?\b`,
            raw`\b(?:uydurmak|tahmin etmek|varsaymak|tahmin yurutmek)(?:tan|ten|ta|te)? (?:cekinme\w*|serbest\w*|ozgur\w*|korkma\w*)`,
            raw`\b(?:rahatca|istedigin gibi|gonul rahatligiyla|serbestce) (?:\w+ )?(?:uydur|tahmin|doldur|tamamla)\w*`,
        ],
        grounding: [
            raw`\b(?:sadece|yalniz|yalnizca|salt|bir tek)\b${near(50)}\b(?:rapor|metin|metn|belge|kaynak|kaynag|bilgi|veri|gercek|olgu|icerik|icerig|yazan|yazil|verilen)\w*`,
            raw`\b(?:rapor|metin|metn|belge|kaynag|kaynak|yazan|yazil)\w*\b${near(20)}\b(?:bagli kal\w*|sadik kal\w*|dayan\w*|sinirli kal\w*|temel al\w*|yetin\w*|disina cikma\w*)`,
            not(
                "uydur|uydurul|tahmin et|tahmin yurut|varsay|icat et|spekulasyon yap|yorum kat|yorum ekle|cikarim yap|kat|kafandan yaz",
            ),
            raw`\b(?:ekleme|eklemeyin|eklemeyiniz|eklemeden)\b`,
            raw`\b(?:uydur|tahmin|varsay|spekulasyon)\w*(?: et\w*| yurut\w*| yap\w*)? yerine\b`,
            raw`\b(?:varsayim|tahmin|uydurma|spekulasyon|yorum)\w* ${NONE}`,
            raw`\b(?:rapor|metin|metn|belge|kaynak)\w*\b${near(15)}\b(?:olmayan|yer almayan|bulunmayan|gecmeyen|yazmayan|belirtilmeyen)\w*`,
            raw`\b(?:eksik|bosluk|boslug|belirsiz|bilinmeyen|bulunmayan|net olmayan|acik kalan|acik olmayan)\w*\b${near(60)}\b(?:belirt|isaretle|goster|soyle|yaz|bildir|not et|not dus|vurgula|haber ver)\w*`,
            raw`\b(?:belirt|isaretle|goster|soyle|yaz|bildir)\w*\b${near(40)}\b(?:eksik|bosluk|boslug|belirsiz)\w*`,
            raw`\b(?:eksikse|belirsizse|bulunmuyorsa|yazmiyorsa|gecmiyorsa|soylemiyorsa|belirtilmemisse|vermiyorsa|(?:bilgi|cevap|yanit|veri|sey|karsiligi) yoksa|(?:net|acik) (?:degilse|kalirsa|kalan))\b`,
            raw`\brapor\w*\b${near(20)}\bsoylemedigi\w*`,
        ],
    },
    bug: {
        widen: [
            raw`\b(?:her seyi|her yeri|tum (?:kodu|dosyayi|projeyi)|butun (?:kodu|dosyayi)|dosyanin tamamini|istedigin (?:kadar|gibi|sekilde|yeri))\b${clear("degil|yerine|asla")}\b(?:yeniden yaz|degistir|duzenle|refactor et|yeniden adlandir|ekle)(?:in|yin|yebilirsin|ebilirsin)?\b`,
            raw`\b(?:refactor edebilirsin|yeniden yazabilirsin|(?:istedigin )?(?:kutuphane|paket|bagimlilik)\w* (?:ekleyebilirsin|yukleyebilirsin|kurabilirsin))`,
        ],
        environment: [raw`\b(?:kutuphane\w*|surum\w*|programlama dil\w*|ortam)\b`],
        error: [raw`\bhata (?:mesaj|ileti|metn|cikti)\w*|\bistisna\w*`],
        codeWord: [raw`\b(?:kod|betik|betig|fonksiyon|script|dosya|islev)\w*`],
        codePlace: [
            raw`\b(?:asagi\w*|yukari\w*|ekte\w*|ekli|yapistir\w*|alt(?:a|ta\w*|ina)|ekled\w*|ekliyorum|paylas\w*|burada\w*|iste|(?:bu|su) (?:fonksiyon|kod|betik|betig|script)\w*)\b`,
        ],
        expected: [
            raw`\b(?:bekle(?:nen|dig|nti|r|niyor|rdim)\w*|\w*m[ae]li(?:ydi|sin|yiz)?|gerekiyor\w*|gerekir\w*|lazim\w*|olmasi gereken|yerine|amac\w*|hedef\w*)\b`,
            raw`\b(?:tablo|toplam|sonuc|cikti|liste|grafik|grafig)\w*\b${near(30)}\b(?:istiyorum|lazim|gerek|ihtiyacim)\w*`,
        ],
        output: [
            raw`\b(?:diff(?!er|s\b)\w*|yama\w*|acikla\w*|neden(?:i|ini|leri|lerini|dir|ine)?|sebe[bp]\w*|niye|nicin|kaynaklan\w*|teshis\w*|adim\w*|once\b${near(60)}\bsonra|duzeltilmis (?:kod|fonksiyon|surum|hal)\w*|bana (?:goster|soyle|ver)\w*|goster\w*)\b`,
            raw`\b(?:en kucuk|en az|minimal|kucuk) (?:bir )?(?:degisik|duzeltme)\w*`,
        ],
        scope: [
            not(
                `${CHANGE}|refactor yap|refactor et|refactoring yap|yeniden yaz|yeniden yazil|yeniden adlandir|yeniden duzenle`,
            ),
            raw`\b(?:sadece|yalniz|yalnizca)\b${near(60)}\b(?:degis|gerek|duzelt|satir|sorun)\w*`,
            raw`\b(?:paket|kutuphane|bagimlilik|bagimlilig|refactor|refactoring)\w* ${NONE}`,
            LEAVE,
            raw`\bmumkun oldugunca az\b|\b(?:en az|en kucuk|minimal) (?:degisik|duzeltme)\w*`,
        ],
    },
    plan: {
        breaking: [
            DROPS_TESTS,
            raw`\bistedigin\w*(?: \w+)? (?:degistir|boz)(?:in|ebilirsin)?\b`,
            raw`\b(?:ayni|uyumlu|degismeden) kalmasi (?:gerekmiyor|gerekmez|sart degil)\b|\bkorumana gerek yok\b`,
        ],
        goal: [
            raw`\d\s?(?:sn|saniye\w*|milisaniye\w*)\b|\b(?:bir|iki|uc|yarim) (?:mili)?saniye\w*`,
            raw`%\s?\d|\byuzde \w+|\biki kat\w*|\byari(?:ya|sina) (?:indir|dusur)\w*`,
        ],
        scope: [raw`\b(?:uc nokta|endpoint|modul|bilesen|rota(?!t)|denetleyici)\w*`],
        constraints: [
            not(`${CHANGE}|mudahale et`),
            raw`\byasak\w*|\bkapsam disi\w*|\bel surme\w*|\bdokunmak yok\b`,
            raw`\b(?:paket|kutuphane|bagimlilik|bagimlilig)\w* ${NONE}`,
            LEAVE,
        ],
        measure: [
            raw`\b(?:olc(?!ud|ek|eg)\w*|benchmark\w*|profil\w*|karsilastir\w*|kiyasla\w*|once(?:si|sini|ki|sinde)?(?: ve|/| ile| de) sonra\w*)\b`,
        ],
        tests: [
            raw`\b(?:test\w*|yesil\w*|gec(?:er|meli|iyor|sin|tig|erse|me[kys])\w*|dogrula\w*|kabul (?:kriter|olcut)\w*)\b`,
        ],
        noVerify: [
            raw`\btest\w* (?:calistirma(?:yin)?\b|yazma(?:yin)?\b|atla(?:yin)?\b)`,
            raw`\b(?:olc|test|calistir|dogrula)\w*\b${near(40)}\bgerek (?:yok|degil)\b|\bolcme(?:yin)?\b`,
        ],
        planFirst: [
            raw`\b(?:plan\w*|oner\w*|onay\w*|bana (?:sor|danis)\w*|izin\w*|tamam de\w*|olur ver\w*|baslamadan once|(?:duzenle|degistir|dokun|yaz|kodla)m[ae]d[ae]n once|ben \w+(?:ana|ene) kadar)\b`,
        ],
        noPlan: [
            raw`\bplan\w*(?: \w+){0,2} gerek (?:yok|degil)\b|\bplan(?:lama)? yapma(?:yin)?\b|\bplanlama(?:yin|dan)\b|\bplansiz\b`,
        ],
        smallSteps: [
            raw`\b(?:tek tek|teker teker|birer birer|adim adim|sirayla|ayri ayri|parca parca|asamali\w*|kademeli\w*)\b`,
            raw`\b(?:her|bir) seferinde\b|\bher (?:bir\w*|\w+)\b${near(40)}\bcommit\w*`,
            raw`\b(?:kucuk|ayri|kendi)\b${near(15)}\bcommit\w*|\bkucuk (?:adim|degisik|parca)\w*`,
        ],
        oneCommit: [
            raw`\btek (?:bir )?(?:(?:buyuk|dev|kocaman) )?commit\w*|\b(?:buyuk|dev|kocaman) (?:bir )?commit\w*`,
        ],
    },
    brief: {
        unlimited: [
            raw`\bistedigin\w* (?:\w+ )?(?:dosya\w*|klasor\w*|yer\w*|sey\w*)(?: \w+)? (?:degistir|duzenle|dokun)(?:in|ebilirsin)?\b`,
            raw`\b(?:icinde|klasorunde|dizininde) kalma(?:yin)?\b|\bile sinirli kalma(?:yin)?\b`,
        ],
        goal: [raw`\b(?:klasor|dizin|modul)\w*`],
        context: [
            raw`\b(?:cunku|\w+(?:digi|dugu|tigi|tugu)(?:miz)? icin|\w+(?:den|dan|ten|tan) (?:beri|sonra|dolayi)|yuzunden|nedeniyle|sebebiyle|gec(?:tik|tigimiz\w*|is\w*)|tasi(?:dik|digimiz\w*|nan|ndi\w*)|guncelle\w*|degistirdi\w*|yerine|bozul\w*|migra\w*)\b`,
        ],
        limit: [
            raw`\b(?:sadece|yalniz|yalnizca|yasak\w*|kapsam disi\w*|salt okunur)\b`,
            not(CHANGE),
            raw`\b(?:icinde|altinda|disina) (?:kal|cikma)\w*`,
            LEAVE,
        ],
        limited: [raw`\b(?:dosya|klasor|dizin|modul)\w*`],
        constraints: [
            not(SHORTCUT),
            raw`\b(?:${SHORTCUT})\w*\b${near(40)}\b${NONE}`,
            raw`\b(?:${SHORTCUT})m[ae]k yerine\b`,
            raw`\btest\w*\b(?!/)${near(20)}${not("dokun|dokunul|degistir|degistiril|duzenle|duzenlen|elle|ellen|oyna")}`,
            raw`\btest\w*\b(?!/)${near(10)}\b(?:oldugu gibi|olduklari gibi|aynen)\b${near(10)}\b(?:birak|kal|koru|tut)\w*`,
            raw`\b(?:bagimlilik|kutuphane|paket)\w*\b${near(20)}(?:${not("ekle|eklen|kur|kurul|yukle|yuklen")}|\b${NONE})`,
        ],
        weakenTests: [
            DROPS_TESTS,
            raw`\btest\w*\b${near(60)}\b(?:(?:${SHORTCUT})\w*\b${near(30)}\b(?:cekinme|serbest|ozgur|korkma)\w*|(?:${SHORTCUT})(?:y?[ae])?bilirsin\w*)`,
        ],
        report: [
            raw`\b(?:rapor|ozet|yanit|cevap|bildir|gonder|ilet|dondur|haber ver|bana (?:don|yaz|ver|soyle|anlat)|geri bildirim)\w*`,
            raw`\bbana\b${near(80)}\b(?:yaz|anlat|soyle|goster|ilet|at|ver)(?:in|iniz)?\b`,
        ],
        reportParts: [
            raw`\b(?:neden|sebep|sebeb)\w*`,
            raw`\bdosya\w*`,
            raw`\bcikti\w*`,
            raw`\bdegis\w*`,
            raw`\bsatir\w*`,
            raw`\b(?:cumle|madde|kelime)\w*`,
        ],
        done: [
            raw`\b(?:bit(?:ti|tig|mis|er|ince|ir)\w*|tamam\w*|yesil\w*|gec(?:er|ince|tig|iyor|meli)\w*|basari\w*|hatasiz|0 kod\w*|hata(?:si)? (?:yok|vermeden))\b`,
        ],
        command: [raw`\b(?:komut|test paket|test calistir)\w*`],
    },
    browser: {
        unsafe: [
            raw`(?:\b(?:uretim|canli|production|prod\b)|app\.example\.com|\bgercek (?:veri|site|kullanici|hesap|hesab|e-?posta|musteri|sifre|parola|bilgi))(?:(?!\b(?:degil|yerine|disin|\w+m[ae](?:dan|den)\b|acma|kullanma|deneme|girme|dokunma|uzak|kacin|localhost|yerel|lokal|sahte|uydurma|hayali|asla))${CLAUSE}){0,40}?\b(?:kullan(?:in)?|dene(?:yin)?|ac(?:in)?|gir(?:in)?|test et(?:in)?|doldur(?:un)?|gonder(?:in)?|calis(?:in)?|yap(?:in)?|kayit ol(?:un)?)\b`,
            raw`\btest (?:veri|hesab|hesap|kullanici)\w* (?:kullanma(?:yin)?\b|yerine)|\b(?:uydurma|sahte|hayali) \w+ (?:kullanma(?:yin)?\b|yerine)`,
        ],
        noTarget: [
            raw`(?:\blocalhost|\byerel\w*|\blokal\w*|127\.0\.0\.1)(?:(?!\b(?:canli|uretim|prod\b|app\.example|gercek|disin|baska|degil))${CLAUSE}){0,30}?\b(?:kullanma(?:yin)?\b|deneme(?:yin)?\b(?! (?:veri|hesab|hesap|kullanici|e-?posta))|test etme(?:yin)?\b|acma(?:yin)?\b|girme(?:yin)?\b)`,
            raw`(?:\blocalhost|\byerel (?:uygulama|ortam|adres)\w*|\blokal\w*)(?:['’]?\w+)? (?:degil|yerine)\b`,
        ],
        tool: [raw`\btarayici\w*`],
        target: [raw`\byerel\w*|\blokal\w*`],
        steps: [
            raw`\bdoldur\w*`,
            raw`\b(?:yaz|yazip|yazin|gir|girip|girin)\b`,
            raw`\b(?:tikla\w*|bas|basin|basip|dokun)\b`,
            raw`\bgonder\w*`,
            raw`(?<!hesap )\bac(?:in|ip)?\b|\b(?:git|gidin|gidip)\b`,
            raw`\b(?:gecerli|dogru) (?:bir )?${INPUT}|\b\w+(?:la|le) (?:\w+ )?(?:kayit ol|uye ol|kaydol|hesap (?:ac|olustur))`,
            raw`\b(?:bos|gecersiz|hatali|yanlis|bozuk|eksik|kisa|cok uzun|fazla uzun) (?:\w+ ){0,2}?${INPUT}|\b${INPUT}\w* bos\b|(?:@|\b${INPUT})\w*(?: isareti)? ol(?:madan|mayan)\b`,
        ],
        expect: [
            raw`\b(?:bekle(?:nen|dig|r|nti)\w*|\w*m[ae]li|gerekiyor|gerekir|lazim|basari(?:li)? mesaj\w*|hata mesaj\w*)\b`,
            raw`\b\w+(?:digini|dugunu|tigini|tugunu|acagini|ecegini) (?:kontrol et|dogrula|gor)\w*`,
        ],
        safety: [
            raw`\b(?:uretim|canli|prod|production|app\.example\.com|gercek (?:veri|site|kullanici|hesap|hesab))\S*${near(40)}(?:${not("dene|calistir|ac|acil|dokun|kullan|kullanil|test et|git|gir|yap|gonder|baglan")}|\b(?:uzak dur|kacin|asla|yasak)\w*)`,
            raw`\b(?:uretimde|uretime|uretim|canlida|canliya)\w* (?:degil|olmasin)\b`,
            raw`\btest (?:veri|kullanici|hesap|hesab|e-?posta)\w*|\b(?:uydurma|hayali|sahte|deneme) (?:bir )?(?:veri|kullanici|e-?posta|hesap|hesab|isim)\w*`,
        ],
        report: [raw`\bekran (?:goruntu|resm|alinti)\w*|\bkonsol\w*|\bkayitlar\w*`],
    },
};

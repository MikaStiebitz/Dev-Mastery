import { clear, near, unnegated, type RubricPatterns } from "./types";

const { raw } = String;

const NUMBER = "(?:\\d+|dos|tres|cuatro|cinco|seis|siete|ocho|nueve|diez|doce|quince|veinte|cincuenta|cien|medi[ao])";
const NOT = "(?:no|ni|nunca|jamas|sin|tampoco|ningun\\w*|evita\\w*)";
/** "Leave it as it is." */
const LEAVE = raw`\b(?:dej\w*|manten\w*|conserv\w*|qued\w*|permane\w*|sig\w*)\b${near(60)}\b(?:como (?:esta|estan|es|son)|tal (?:cual|como)|igual\w*|intact\w*|sin (?:cambios|tocar|modificar)|en paz|quiet[ao]s?|inalterad\w*|compatib\w*|estable)\b`;
const CHANGE =
    "(?:cambi\\w*|modif\\w*|toqu\\w*|toc\\w*|alter\\w*|edit\\w*|romp\\w*|anad\\w*|agreg\\w*|borr\\w*|elimin\\w*|reescrib\\w*|instal\\w*)";
/** The shortcuts to a green test run. */
const SHORTCUT =
    "(?:borr\\w*|elimin\\w*|quit\\w*|suprim\\w*|salt\\w*|omit\\w*|ignor\\w*|desactiv\\w*|deshabilit\\w*|debilit\\w*|relaj\\w*|afloj\\w*|suaviz\\w*|coment(?:ar|es|en|ad[ao]s?)\\w*)";
/** What a sign-up form is fed with. */
const INPUT =
    "(?:registros?|altas?|correos?(?: electronicos?)?|e-?mails?|direccion(?:es)?|contrasenas?|claves?|nombres?|usuarios?|cuentas?|datos|valor(?:es)?|campos?|formularios?)";

/** "Delete the failing tests": an order, not the ban on it. */
const DROPS_TESTS = unnegated(
    raw`\b(?:borra|elimina|salta|omite|desactiva|quita|comenta)(?:l[oa]s?)? (?:\w+ ){0,3}?(?:pruebas?|tests?)\b(?! (?:datos|cuentas))`,
    "no",
);

export const es: RubricPatterns = {
    summary: {
        purpose: [
            raw`\b(?:para que|con el (?:fin|objetivo) de|a fin de|porque|proposito|objetivo|finalidad|decid\w*|decision\w*|aprob\w*|aprueb\w*|eleg\w*|elij\w*|escog\w*|optar|autoriz\w*|prioriz\w*|visto bueno|luz verde|definir)\b`,
            raw`\b(?:necesit\w*|quier\w*|deb[ea]\w*|tien\w* que|ha de)\b${near(20)}\b(?:saber|conocer|juzgar|evaluar|valorar|determinar|firmar|preparar)\b`,
            raw`\bpara (?:poder )?(?:presentar|planificar|justificar|preparar|evaluar|valorar|saber|informar)\w*`,
        ],
        audience: [
            raw`\b(?:jef[ea]s?|gerent\w*|gerencia|director(?!y|ies)\w*|directiv\w*|equipo\w*|lector\w*|publico|audiencia|destinatari\w*|client\w*|coleg\w*|companer\w*|junta|comite|consejo|ceo|cto|cfo|direccion|inversor\w*|inversionista\w*|patrocinador\w*|fundador\w*|duen[oa]s?|propietari\w*|supervisor\w*|responsable\w*|lider\w*|superior\w*|encargad\w*|vicepresident\w*|president\w*)\b`,
        ],
        input: [
            raw`\b(?:(?<!por )debajo|abajo|arriba|a continuacion|siguiente\w*|adjunt\w*|pegad\w*|pego|anex\w*|aqui (?:esta|tienes|tiene|va|te (?:dejo|paso))|este (?:informe|reporte|texto|documento|archivo))\b`,
            raw`(?:^|\n)\s*(?:informe|reporte|texto)\s*:`,
        ],
        format: [
            raw`\b(?:vinet\w*|listas?|listado|tablas?|parrafos?|frases?|oracion|oraciones|titulares?|titulos?|encabezados?|formato|numerad\w*|markdown|lineas?|renglon\w*|esquema|topicos?|guiones|bullets?|apartados?)\b`,
            raw`\b${NUMBER}\s+(?:\w+\s+)?puntos\b`,
        ],
        length: [
            raw`\b${NUMBER}\s+(?:[\w.,]+\s+){0,2}(?:palabras?|frases?|oracion|oraciones|vinetas?|puntos?|lineas?|renglon\w*|minutos?|parrafos?|paginas?|hojas?|caracteres|elementos?|items?|topicos?|apartados?)\b`,
            raw`\bun[ao]? (?:(?:sol|unic|cort)[ao] |breve )?(?:frase|oracion|parrafo|pagina|linea|hoja|carilla)\b`,
        ],
        inventing: [
            unnegated(
                raw`(?:(?:^|[.!?;:,\n])\s*|\b(?:y|luego|despues|por favor)\s+)(?:inventa|inventate|adivina|especula|supon)\b`,
                "no",
            ),
            raw`\bno te (?:limites|cinas|cinas solo)\b${near(30)}\b(?:informe|reporte|texto|datos)\b`,
            raw`\b(?:sientete libre de|sientase libre de|no dudes en|eres libre de|(?<!no )pued(?:es|e)) (?:\w+ )?(?:invent\w*|adivin\w*|supon\w*|imagin\w*|especul\w*|rellen\w*)`,
            raw`(?<!no )(?<!nunca )\b(?:inventa|inventate|adivina) (?:algo|alguna\w*|lo que|cifras|numeros|datos|tranquil\w*|sin problema)\b`,
        ],
        grounding: [
            raw`\b(?:solo|solamente|unicamente|exclusivamente|estrictamente)\b${near(50)}\b(?:informe|reporte|datos|hechos|fuente|texto|documento|informacion|contenido|lo que (?:\w+ ){0,3}(?:dice|pone|aparece|esta|figura|consta|contiene|hay|indica|viene|recoge|menciona))\b`,
            raw`\b(?:cinete|cinase|cenirte|limitate|limitese|apegate|apeguese|atente|atengase|basate|basese|basandote|quedate|apoyate)\b${near(40)}\b(?:informe|reporte|datos|hechos|fuente|texto|documento|lo que)\b`,
            raw`\b(?:no|ni|sin|nunca|jamas|nada de|evita\w*|en (?:vez|lugar) de|antes que)\b${near(40)}\b(?:invent\w*|adivin\w*|supon\w*|suposicion\w*|supuest\w*|especul\w*|conjetur\w*|imagin\w*|alucin\w*|extrapol\w*|adorn\w*|rellen\w*|fuera del? \w+)`,
            raw`\b(?:no|ni|sin|nunca) (?:\w+ ){0,1}(?:anad\w*|agreg\w*|incluy\w*)`,
            raw`\bno (?:este|esta|esten|estan|aparezca\w*|aparece\w*|figure\w*) en (?:el|la) (?:informe|reporte|texto|documento|fuente)\b`,
            raw`\b(?:senal\w*|indic\w*|marc[ao]\w*|marque\w*|di|dilo|dime|digas?|avis\w*|mencion\w*|destac\w*|anot\w*|apunt\w*|advier\w*|pon|escrib\w*)\b${near(60)}\b(?:(?<!hace )falt[ae]\w*|lagun\w*|vacios?|huecos?|(?:poco|no \w+) clar\w*|dudos\w*|desconocid\w*|incomplet\w*|no (?:esta|aparece|figura|consta|diga|dice|se menciona)\w*)\b`,
            raw`\b(?:si|donde|cuando)\b${near(60)}\b(?:(?<!hace )falt[ae]\w*|no (?:esta|este|queda|quede|es|sea) clar\w*|no (?:aparece|aparezca|figura|figure|consta|conste|dice|diga|menciona|mencione|contiene|incluye|responde|responda)|abiert[ao])\b`,
        ],
    },
    bug: {
        widen: [
            unnegated(
                raw`\b(?:refactoriza|reescribe|renombra|reestructura|reorganiza)\w* (?:\w+ ){0,2}?(?:todo|toda|lo que quieras)\b`,
                "no",
            ),
            unnegated(
                raw`\b(?:puedes|sientete libre de|siente libre de) (?:tambien )?(?:refactorizar|reescribir|renombrar|instalar|anadir (?:librerias|bibliotecas|dependencias|paquetes))\b`,
                "no",
            ),
            unnegated(
                raw`\b(?:anade|instala|agrega) (?:cualquier|(?:las |los )?(?:librerias|bibliotecas|dependencias|paquetes) que quieras)\b`,
                "no",
            ),
        ],
        environment: [raw`\b(?:lenguaje|bibliotecas?|librerias?|entorno)\b`],
        error: [raw`\b(?:mensaje de error|texto del error|excepcion|traza)\b`],
        codeWord: [raw`\b(?:codigo|funcion|script|archivo|fragmento)\b`],
        codePlace: [
            raw`\b(?:(?<!por )debajo|abajo|arriba|a continuacion|siguiente\w*|adjunt\w*|pegad\w*|pego|aqui|est[ea] (?:funcion|codigo|script|fragmento))\b`,
        ],
        expected: [
            raw`\b(?:esper\w*|deberia\w*|debe|deben|deb[ei]a|tendria\w* que|tiene que|se supone que|en (?:lugar|vez) de|objetivo|quiero que)\b`,
            raw`\b(?:quiero|necesito|quisiera|busco|me gustaria)\b${near(40)}\b(?:tabla|total\w*|resultado\w*|salida|grafic\w*|lista\w*|suma\w*)\b`,
        ],
        output: [
            raw`\b(?:diff|parche|explic(?!it)\w*|explique\w*|causa\w*|diagnos\w*|por que|motivo|razon|pasos?|primero\b${near(60)}\b(?:luego|despues)|(?:funcion|version|codigo) corregid\w*|dime|digame|muestra\w*|muestre\w*|dame|deme|a que se debe)\b`,
            raw`\b(?:cambio|arreglo|correccion|solucion) (?:minim\w*|mas (?:pequen\w*|simple))|\b(?:minim\w*|menor|mas pequen\w*) (?:cambio|arreglo|correccion)\b`,
        ],
        scope: [
            raw`\b(?:no|ni|sin|nunca|solo|solamente|unicamente|evita\w*|nada)\b${near(60)}\b(?:refactor\w*|renombr\w*|libreri\w*|bibliotec\w*|dependenci\w*|paquet\w*|modul\w*|cambi\w*|modific\w*|otr[ao]s?|anad\w*|agreg\w*|toqu\w*|toc\w*|reescrib\w*|reestructur\w*|reorganic\w*|instal\w*|necesari\w*|resto|demas)\b`,
            LEAVE,
            raw`\blo (?:menos|minimo) posible\b|\bminim\w* (?:cambio\w*|arreglo|correccion)\b|\b(?:cambio\w*|arreglo|correccion) (?:minim\w*|mas pequen\w*)`,
        ],
    },
    plan: {
        breaking: [
            DROPS_TESTS,
            unnegated(raw`\b(?:cambia|modifica|rompe) (?:lo que quieras|todo lo que quieras)\b`, "no"),
            raw`\bno (?:hace falta|es necesario|tienes que) (?:mantener|conservar|respetar)\b`,
        ],
        goal: [
            raw`\d\s?(?:mili)?segundos?\b|\b(?:un|dos|tres|medio) (?:mili)?segundos?\b`,
            raw`\bpor ciento\b|\b(?:el doble|dos veces mas) (?:de )?rapid\w*|\ba la mitad\b`,
        ],
        scope: [raw`\b(?:endpoints?|controlador\w*|manejador\w*|modulos?|rutas?|componentes?)\b`],
        constraints: [
            raw`\b${NOT}\b${near(40)}\b${CHANGE}`,
            raw`\bprohibid\w*|\bfuera del? (?:alcance|limites?)\b|\bintocable\w*`,
            raw`\b(?:sin|ningun\w*|no \w+) (?:nuev\w*|otr\w*|mas) \w+|\b(?:sin|ningun\w*) \w+ (?:nuev\w*|adicional\w*)`,
            LEAVE,
        ],
        measure: [
            raw`\b(?:med(?:ir\w*|icion\w*|id[ao]s?|iendo)|mid[ae]\w*|benchmark\w*|perfil\w*|profil\w*|antes y (?:el )?despues|antes/despues|compar\w*|cronometr\w*)\b`,
        ],
        tests: [
            raw`\b(?:pruebas?|tests?|suite|pas(?:a|an|e|en|ar|ando)|verde|aceptacion|verifi\w*|comprueb\w*|comprob\w*)\b`,
        ],
        noVerify: [
            unnegated(
                raw`\b(?:no (?:ejecutes|corras|hagas|escribas)|salta(?:te)?|omite) (?:\w+ )?(?:pruebas?|tests?|mediciones)\b`,
            ),
            raw`\bno (?:hace falta|es necesario|necesitas|tienes que|hay que)\b${near(30)}\b(?:medir|probar|testear|pruebas?|tests?)\b`,
        ],
        planFirst: [
            raw`\b(?:plan\w*|propon\w*|propuest\w*|aprob\w*|aprueb\w*|preguntame|consultame|visto bueno|luz verde|autoriz\w*|confirm(?!ed|ation|\b)\w*|mi (?:ok|okay|permiso|respuesta)|esper\w* (?:a que|mi))\b`,
            raw`\bantes de (?:que )?(?:edit\w*|cambi\w*|toc\w*|modific\w*|escrib\w*|empez\w*|empiec\w*|implement\w*|hacer (?:ningun|cambio)\w*)`,
            raw`\b(?:hasta|despues de|una vez|solo cuando|cuando) (?:que )?(?:yo )?(?:(?:te|lo|me|no) ){0,2}(?:diga|apruebe|confirme|de|acepte|responda)\b`,
        ],
        noPlan: [
            raw`\bno (?:hace falta|es necesari\w*|necesit\w*|hagas|hay que|tienes que)\b${near(20)}\bplan\w*|\bsin plan(?:ear|ificar)\b|\bno planifiques\b`,
        ],
        smallSteps: [
            raw`\b(?:un[ao]?|uno) (?:\w+ )?(?:a la vez|por vez|cada vez)\b|\b(?:de )?un[oa] (?:a|en|por) un[oa]\b`,
            raw`\b(?:paso a paso|por separado|incremental\w*|individualmente|gradual\w*|por partes)\b`,
            raw`\bcada (?:un[oa]|\w+)\b${near(40)}\bcommit\w*|\bcommits? (?:por|para) (?:cada )?\w+`,
            raw`\bcommits? (?:\w+ )?(?:propio|aparte|separad\w*|pequen\w*|individual\w*|independient\w*|atomic\w*)|\b(?:propio|pequen\w*) commits?\b`,
            raw`\b(?:pasos?|cambios?) (?:pequen|cort)\w*|\bpequen\w* (?:pasos?|cambios?)\b`,
        ],
        oneCommit: [
            raw`\b(?:un|en) (?:solo|unico|mismo) (?:gran )?commit\b(?! (?:por|para) )|\bun gran commit\b|\bcommit (?:grande|enorme|gigante)\b`,
        ],
    },
    brief: {
        unlimited: [
            unnegated(
                raw`\b(?:cambia|modifica|edita|toca) (?:lo que quieras|cualquier (?:archivo|fichero|cosa|carpeta))\b`,
                "no",
            ),
            raw`\bno (?:te limites|es necesario quedarte|hace falta quedarte) (?:a|en|dentro)\b`,
        ],
        goal: [raw`\b(?:carpetas?|directorios?|modulos?)\b`],
        context: [
            raw`\b(?:porque|desde (?:que|el|la|hoy|ayer|entonces)|tras|despues de|ya que|debido a|a causa de|a raiz de|migra(?!te|ti)\w*|migre\w*|actualiz\w*|cambi(?:amos|aron)|reemplaz\w*|sustitu\w*|rompi\w*|rot[oa]s?|pas(?:amos|aron|o) de)\b`,
        ],
        limit: [
            raw`\b(?:solo|solamente|unicamente|exclusivamente|prohibid\w*|fuera del? (?:alcance|limites?)|intocable\w*|solo lectura)\b`,
            raw`\b(?:no|ni|nunca|nada)\b${near(40)}\b(?:toqu\w*|toc\w*|edit\w*|cambi\w*|modif\w*|alter\w*)`,
            raw`\b(?:qued\w*|permane\w*|mantent\w*|manteng\w*|limit\w*)\b${near(20)}\b(?:dentro|en|a)\b`,
            raw`\b(?:nada|todo lo|cualquier cosa) (?:mas|demas|fuera)\b`,
            LEAVE,
        ],
        limited: [raw`\b(?:archivos?|ficheros?|carpetas?|directorios?|modulos?)\b`],
        constraints: [
            raw`\b(?:${NOT}|prohibid\w*|en (?:vez|lugar) de)\b${near(80)}\b${SHORTCUT}`,
            raw`\b${SHORTCUT}\b${near(80)}\b(?:prohibid\w*|no|ni|nunca)\b`,
            raw`\b(?:no|ni|nunca|sin) (?:\w+ )?(?:toqu|toc|edit|cambi|modif|alter|reescrib)\w*\b${near(20)}\b(?:pruebas?|tests?)\b(?!/)`,
            raw`\b(?:dej|manten)\w*\b${near(10)}\b(?:pruebas?|tests?)\b(?!/)${near(15)}\b(?:como estan|igual\w*|intact\w*|sin (?:cambios|tocar|modificar)|en paz)\b`,
            raw`\b(?:ningun\w*|sin|no (?:\w+ )?(?:anad|agreg|instal|incorpor)\w*)\b${near(20)}\b(?:dependencias?|librerias?|bibliotecas?|paquetes?)\b`,
        ],
        weakenTests: [
            DROPS_TESTS,
            raw`\b(?:no dudes en|sientete libre de|no tengas (?:miedo|reparo)\w*|eres libre de|(?<!no )pued(?:es|e))\b${near(20)}\b${SHORTCUT}\b${near(30)}\b(?:pruebas?|tests?)\b`,
        ],
        report: [
            raw`\b(?:inform(?!at|al)\w*|report(?!ed|s\b|\b)\w*|resum\w*|respond\w*|contest\w*|devuelv\w*|devolver\w*|mand\w*|envi(?!ron)\w*|entreg\w*|dame|dime|cuentame|pasame|escribeme|de vuelta)\b`,
        ],
        reportParts: [
            raw`\b(?:causas?|motivos?|razon)\b`,
            raw`\b(?:archivos?|ficheros?)\b`,
            raw`\bsalida\b`,
            raw`\b(?:cambi|modific)\w*`,
            raw`\blineas?\b`,
            raw`\b(?:frases?|vinetas?|palabras)\b`,
        ],
        done: [
            raw`\b(?:termin(?!al)\w*|list[oa]s?|complet\w*|acab\w*|finaliz\w*|exito\w*|verdes?|pas(?:a|an|e|en|ar)|codigo (?:de salida )?0|sin (?:errores|fallos))\b`,
        ],
        command: [raw`\b(?:comando|suite|ejecucion de (?:las |los )?(?:pruebas|tests))\b`],
    },
    browser: {
        unsafe: [
            unnegated(
                raw`\b(?:usa|utiliza|abre|prueba|testea|entra|ve|visita|trabaja|rellena|envia|registrate|navega|hazlo|pruebalo)\b${clear("antes|hasta|no\\b|nunca|sin|en (?:vez|lugar)|local|para que|porque")}\b(?:app\.example\.com|produccion\b|(?:sitio|web|entorno|servidor) (?:real\b|en vivo|de produccion|productivo))`,
                "no",
            ),
            unnegated(
                raw`\b(?:con|usa|utiliza|introduce|introduzca|escribe|ingresa|pon) (?:(?:los|las|mis|tus|sus|un|una|unos|unas) )?(?:datos|cuentas?|correos?|usuarios?|clientes?|contrasenas?|tarjetas?)(?: \w+)? (?:reales|real\b|de verdad|de produccion)`,
                "no",
            ),
            raw`\b(?:no|nunca) (?:uses|utilices) (?:\w+ )?(?:datos|cuentas) (?:de prueba|ficticios|falsos|inventados)`,
            raw`\b(?:en (?:vez|lugar) de|nada de) (?:usar )?(?:datos|cuentas) (?:de prueba|ficticios|falsos|inventados)`,
        ],
        noTarget: [
            raw`\b(?:no|nunca|jamas) (?:uses|utilices|abras|pruebes|trabajes|vayas (?:a|al)|entres (?:en|a)|la pruebes en|lo pruebes en) (?:\w+ ){0,2}?(?:(?:el|la) )?(?:entorno |app |servidor |sitio )?(?:https?://)?(?:localhost|local\b|127\.0\.0\.1)`,
            raw`(?<!\b(?:si|es|sea) )\b(?:en (?:vez|lugar) de|olvida\w*|ignora\w*|nada de|no en|no a) (?:(?:usar|probar) )?(?:en )?(?:(?:el|la) )?(?:entorno |app |servidor )?(?:https?://)?(?:localhost|local\b|127\.0\.0\.1)`,
        ],
        tool: [raw`\bnavegador\b`],
        target: [raw`\blocal\w*`],
        steps: [
            raw`\b(?:rellen\w*|complet[ae]\w*)`,
            raw`\b(?:introduc\w*|introduzc\w*|ingres[ae]\w*|escrib\w*|tecle\w*|pon)\b`,
            raw`\b(?:clic\w*|puls[ae]\w*|presion[ae]\w*|toca|aprieta|dale (?:a|al))\b`,
            raw`\b(?:envia\w*|envie\w*) (?!(?:me|un)\b)|\benvi[ae]\w*[.,:;)]|\benvi[ae]\w*$`,
            raw`\b(?:abr(?:e|a|ir)|visit[ae]|naveg(?:a|ue)|v(?:e|aya) a|entr[ae] (?:en|a))\b`,
            raw`\b${INPUT} (?:valid|correct)[oa]s?\b|\b(?:registrate|registrese|crea una cuenta|date de alta)\b${near(15)}\b(?:con|como)\b`,
            raw`\b${INPUT} (?:(?:demasiado|muy|mal|que|en|sea) ){0,2}(?:vaci[oa]s?|blanco|invalid[oa]s?|no valid[oa]s?|incorrect[oa]s?|errone[oa]s?|equivocad[oa]s?|escrit[oa]s?|cort[oa]s?|larg[oa]s?|incomplet[oa]s?)\b|\bsin (?:una? )?(?:@|arroba|${INPUT})`,
        ],
        expect: [
            raw`\b(?:esper\w*|deberia\w*|debe|deben|tien\w* que|exito\w*|mensaje de error)\b`,
            raw`\b(?:comprueb\w*|comprob\w*|verifi\w*|asegur\w*|confirm\w*) (?:de )?que\b`,
        ],
        safety: [
            raw`\b(?:no|ni|nunca|jamas|sin|evit\w*|lej\w* de)\b${near(40)}\b(?:produccion|prod\b|app\.example\.com|real(?:es)?\b)`,
            raw`\b(?:dat\w*|usuari\w*|cuenta\w*|correo\w*) (?:de (?:prueba|test|ejemplo)|(?:fictici|fals|inventad|simulad)\w*)`,
        ],
        report: [raw`\b(?:captur(?!es|ed|ing)\w*|pantallazo\w*|consola|registros?)\b`],
    },
};

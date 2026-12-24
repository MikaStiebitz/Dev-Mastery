import { near, type RubricPatterns } from "./types";

const { raw } = String;

const NUMBER = "(?:\\d+|dois|duas|tres|quatro|cinco|seis|sete|oito|nove|dez|doze|quinze|vinte|cinquenta|cem|mei[ao])";
/** `só` folds to `so`, which is also an English and a German word: the word after it has to be Portuguese. */
const SO = raw`so (?=(?:em|dentro|com|o|os|na|nas|nos|ess[ea]s?|est[ea]s?|ness[ea]s?|nest[ea]s?|dess[ea]s?|dest[ea]s?|mex\w+|mud\w+|alter[ea]\w*|edit[ea]\w*|modifi\w+|toqu\w+|toc\w+|us[ea]\w*|pod\w+|trabalh\w+|arquivos?|leitura|fatos|dados|informac\w+|quero|leia|pel[oa]s?|a (?:pasta|parte|funcao|linha|tabela|causa|area|rota|migracao|consulta)|as (?:linhas|partes|pastas|funcoes|informac\w+)|no (?:src|diretorio|modulo|arquivo|relatorio|texto|endpoint|codigo|que|necessario)|o necessario|necessario)\b)`;
const NOT = "(?:nao|nem|nunca|jamais|sem|tampouco|nenhum\\w*|evit\\w*)";
/** "Leave it as it is." */
const LEAVE = raw`\b(?:deix\w*|mante\w*|fi(?:que|ca)\w*|permane\w*|conserv\w*|preserv\w*|continu\w*)\b${near(60)}\b(?:como (?:esta|estao|e)|do jeito que|igual\w*|intact\w*|intocad\w*|sem (?:mudancas|alteracoes|mexer|alterar)|em paz|quiet[ao]s?|inalterad\w*|compativ\w*|estave\w*)\b`;
const CHANGE =
    "(?:mud\\w*|alter\\w*|modific\\w*|toqu\\w*|toc\\w*|mex\\w*|edit\\w*|quebr\\w*|adicion\\w*|acrescent\\w*|apag\\w*|remov\\w*|reescrev\\w*|instal\\w*)";
/** The shortcuts to a green test run. */
const SHORTCUT =
    "(?:apag\\w*|delet\\w*|exclu\\w*|remov\\w*|elimin\\w*|tir(?:e|ar)\\w*|pul(?:e|ar|ad)\\w*|ignor\\w*|desativ\\w*|desabilit\\w*|enfraque\\w*|afroux\\w*|relax\\w*|suaviz\\w*|coment(?:ar|e|ad[ao]s?)\\b)";
/** What a sign-up form is fed with. */
const INPUT =
    "(?:cadastros?|registros?|e-?mails?|enderecos?|senhas?|nomes?|usuarios?|contas?|dados|valor(?:es)?|campos?|formularios?)";

export const ptBR: RubricPatterns = {
    summary: {
        purpose: [
            raw`\b(?:para que|a fim de|com o objetivo|porque|proposito|objetivo|finalidade|decid\w*|decis\w*|aprov\w*|escolh\w*|optar|autoriz\w*|prioriz\w*|sinal verde|aval|definir|bater o martelo)\b`,
            raw`\b(?:precis\w*|quer\w*|dev[ea]\w*|tem (?:que|de))\b${near(20)}\b(?:saber|conhecer|julgar|avaliar|determinar|assinar|preparar)\b`,
            raw`\bpara (?:(?:ele|ela|eles|elas|[oa]s?|meu|minha|nosso|nossa|\w+) ){0,3}(?:poder|poderem|conseguir|conseguirem|apresentar|planejar|justificar|preparar|avaliar|saber)\b`,
        ],
        audience: [
            raw`\b(?:chef\w*|gerent\w*|gerencia|gestor\w*|gestao|diretor\w*|equipe\w*|leitor\w*|publico|audiencia|destinatari\w*|client\w*|coleg\w*|conselho|comite|ceo|cto|cfo|investidor\w*|patrocinador\w*|fundador\w*|don[oa]s?|supervisor\w*|lider\w*|coordenador\w*|superior\w*|responsave\w*|presiden\w*)\b`,
            raw`\b(?:[oa]|do|ao|pro|meu|nosso|seu) time\b(?<!at a time)`,
        ],
        input: [
            raw`\b(?:abaixo(?! de \w)|acima(?! de \w)|a seguir|seguinte\w*|anex\w*|colad\w*|colei|colo|segue\w*|aqui (?:esta|vai|tem)|(?:d|n)?est[ea] (?:relatorio|texto|documento|arquivo))\b`,
            raw`(?:^|\n)\s*(?:relatorio|texto)\s*:`,
        ],
        format: [
            raw`\b(?:topicos?|listas?|tabelas?|paragrafos?|frases?|oracao|oracoes|titulos?|formato|numerad\w*|markdown|linhas?|marcador\w*|bullets?|itens|esquema)\b`,
            raw`\b${NUMBER}\s+(?:\w+\s+)?pontos\b`,
        ],
        length: [
            raw`\b${NUMBER}\s+(?:[\w.,]+\s+){0,2}(?:palavras?|frases?|oracoes|topicos?|pontos?|linhas?|minutos?|paragrafos?|paginas?|itens|item|caracteres|bullets?|marcadores)\b`,
            raw`\buma? (?:(?:unic|curt)[ao] |so |breve )?(?:frase|oracao|paragrafo|pagina|linha|folha)\b`,
        ],
        inventing: [
            raw`\b(?:(?:fique|esteja|sinta-se) (?:a vontade|livre) (?:para|pra)|nao hesite em|(?<!nao )pode) (?:\w+ )?(?:invent\w*|adivinh\w*|chut\w*|supor|imagin\w*|especul\w*|preench\w*)`,
            raw`(?<!nao )(?<!nunca )\b(?:invente|chute|adivinhe) (?:algo|algum\w*|o que|numeros|dados|a vontade|sem problema)\b`,
        ],
        grounding: [
            raw`\b(?:${SO}|somente|apenas|unicamente|exclusivamente|estritamente)\b${near(50)}\b(?:relatorio|fatos|dados|fonte|texto|documento|informac\w*|conteudo|(?:o|aquilo) que (?:\w+ ){0,3}(?:diz|esta|consta|aparece|traz|contem|ha|menciona))\b`,
            raw`\b(?:atenha|limite|baseie|restrinja|mantenha|apoie|prenda)(?:-| )se\b${near(40)}\b(?:relatorio|fatos|dados|fonte|texto|documento|que)\b`,
            raw`\b(?:se (?:atenha|limite|baseie|restrinja)|com base (?:apenas |so |somente )?n[oa])\b${near(30)}\b(?:relatorio|fatos|dados|fonte|texto|documento|que)\b`,
            raw`\b(?:nao|nem|sem|nunca|jamais|nada de|evit\w*|em vez de|ao inves de|no lugar de)\b${near(40)}\b(?:invent\w*|adivinh\w*|supor|suponh\w*|suposic\w*|presum\w*|especul\w*|chut\w*|imagin\w*|alucin\w*|extrapol\w*|preench\w*|fora d[oa] \w+)`,
            raw`\b(?:nao|nem|sem|nunca) (?:\w+ )?(?:acrescent\w*|adicion\w*|inclu\w*|coloqu\w*)`,
            raw`\bnao (?:esteja\w*|esta\w*|apareca\w*|aparece\w*|conste\w*|consta\w*) n[oa] (?:relatorio|texto|documento|fonte)\b`,
            raw`\b(?:diga|avis[ea]\w*|sinaliz\w*|indi(?:que|car)\w*|marque|marcar|apont\w*|mencion\w*|destaqu\w*|anot\w*|informe|escreva)\b${near(60)}\b(?:falt\w*|lacun\w*|(?:pouco|nao \w+) clar\w*|incert\w*|duvid\w*|desconhecid\w*|nao (?:consta|aparece|esta|diz|informa)\w*)\b`,
            raw`\b(?:se|onde|quando|caso)\b${near(60)}\b(?:falt\w*|em aberto|nao (?:estiver|esta|ficar|for|e) clar\w*|nao (?:estiver|houver|constar?|aparecer?|diz|disser|menciona\w*|responde\w*|tiver))\b`,
        ],
    },
    bug: {
        environment: [raw`\b(?:linguagem|bibliotecas?|versao|ambiente)\b`],
        error: [raw`\b(?:mensagem d[eo] erro|texto do erro|excecao)\b`],
        codeWord: [raw`\b(?:codigo|funcao|script|arquivo|trecho)\b`],
        codePlace: [
            raw`\b(?:abaixo|acima|a seguir|seguinte\w*|anex\w*|colad\w*|colei|segue\w*|aqui|est[ea] (?:funcao|codigo|script|trecho))\b`,
        ],
        expected: [
            raw`\b(?:esper\w*|deveria\w*|deve|devem|devia\w*|era para|era pra|tem que|em vez de|ao inves de|objetivo|quero que)\b`,
            raw`\b(?:quero|preciso|queria|gostaria)\b${near(40)}\b(?:tabela|total\w*|totais|resultado\w*|saida|grafico\w*|lista\w*|soma\w*)\b`,
        ],
        output: [
            raw`\b(?:diff|patch|expli(?!cit|zit)\w*|causa\w*|causando|diagnos\w*|por que|motivo|razao|passos?|primeiro\b${near(60)}\bdepois|(?:funcao|versao|codigo) corrigid\w*|me (?:diga|mostre|de|explique)|mostr\w*|qual (?:e )?o problema)\b`,
            raw`\b(?:mudanca|alteracao|correcao|ajuste) minim\w*|\b(?:minim\w*|menor) (?:mudanca|alteracao|correcao|ajuste)\b`,
        ],
        scope: [
            raw`\b(?:nao|nem|sem|nunca|${SO}|somente|apenas|evit\w*|nada)\b${near(60)}\b(?:refator\w*|renome\w*|bibliotec\w*|dependenci\w*|pacot\w*|modul\w*|mud\w*|alter\w*|modific\w*|outr[ao]s?|adicion\w*|acrescent\w*|toqu\w*|toc\w*|mex\w*|reescrev\w*|reestrutur\w*|instal\w*|necessari\w*|resto|restante)\b`,
            LEAVE,
            raw`\bo (?:menos|minimo) possivel\b|\bminim\w* (?:mudanca\w*|alteracao|alteracoes|correcao)\b|\b(?:mudanca\w*|alteracao|correcao) minim\w*|\bmenor (?:mudanca|alteracao|correcao)\b`,
        ],
    },
    plan: {
        goal: [
            raw`\d\s?(?:mili|milis)?segundos?\b|\b(?:um|uma|dois|tres|meio) (?:mili|milis)?segundos?\b`,
            raw`\bpor cento\b|\b(?:o dobro|duas vezes mais) (?:da velocidade|rapid\w*)|\b(?:pela|a) metade\b`,
        ],
        scope: [raw`\b(?:endpoints?|controlador\w*|modulos?|rotas?|componentes?)\b`],
        constraints: [
            raw`\b${NOT}\b${near(40)}\b${CHANGE}`,
            raw`\bproibid\w*|\bfora d[eo] (?:escopo|limites?)\b|\bintocave\w*`,
            raw`\b(?:sem|nenhum\w*|nao \w+) (?:nov\w*|outr\w*) \w+|\b(?:sem|nenhum\w*) \w+ (?:nov\w*|adiciona\w*)`,
            LEAVE,
        ],
        measure: [
            raw`\b(?:med(?:ir|icao|icoes|id[ao]s?|indo)|mec[ao]\w*|benchmark\w*|perfil\w*|profil\w*|antes e (?:o )?depois|antes/depois|compar\w*|cronometr\w*)\b`,
        ],
        tests: [
            raw`\b(?:test\w*|suite|pass(?:a|am|ar|arem|e|em|ando)|verdes?|aceitacao|verifi\w*|confer\w*|confir\w*)\b`,
        ],
        noVerify: [
            raw`\bnao (?:precisa|e preciso|e necessario|ha necessidade|tem que)\b${near(30)}\b(?:medir|testar|testes?)\b`,
        ],
        planFirst: [
            raw`\b(?:plan\w*|propo\w*|aprov\w*|me pergunt\w*|pergunte(?:-me)?|me consult\w*|sinal verde|autoriz\w*|confirm(?!ed|ation|\b)\w*|(?:meu|minha) (?:ok|okay|aval|resposta|permissao)|esper\w* (?:eu|ate|o meu|a minha|minha|meu))\b`,
            raw`\bantes de (?:edit\w*|mud\w*|alter\w*|mex\w*|toc\w*|modific\w*|escrev\w*|comec\w*|implement\w*|qualquer (?:mudanca|alteracao))`,
            raw`\b(?:ate|depois|assim|so quando|quando) (?:que )?eu (?:(?:te|lhe|o|nao) ){0,2}(?:diga|dizer|aprov\w*|confirm\w*|der|liberar|aceitar|responder)\b`,
        ],
        noPlan: [
            raw`\bnao (?:precisa|e preciso|e necessari\w*|faca|tem que)\b${near(20)}\bplan\w*|\bsem planej\w*|\bnao planeje\b`,
        ],
        smallSteps: [
            raw`\b(?:uma?) (?:\w+ )?(?:de cada vez|por vez|a cada vez)\b|\b(?:uma? (?:a|por) uma?)\b`,
            raw`\b(?:passo a passo|separadamente|em separado|incremental\w*|individualmente|gradual\w*|aos poucos|por partes)\b`,
            raw`\bcada (?:uma?|\w+)\b${near(40)}\bcommit\w*|\bcommits? (?:por|para|pra) (?:cada )?\w+`,
            raw`\bcommits? (?:\w+ )?(?:propri\w*|separad\w*|pequen\w*|individua\w*|independente\w*|atomic\w*|a parte)|\b(?:propri\w*|pequen\w*) commits?\b`,
            raw`\b(?:passos?|mudancas?|etapas?) (?:pequen|curt)\w*|\bpequen\w* (?:passos?|mudancas?|etapas?)\b`,
        ],
        oneCommit: [
            raw`\b(?:um|em um|num) (?:so|unico|mesmo) (?:grande )?commit\b(?! (?:por|para) )|\bum grande commit\b|\bcommit (?:grande|enorme|gigante)\b`,
        ],
    },
    brief: {
        goal: [raw`\b(?:pastas?|diretorios?|modulos?)\b`],
        context: [
            raw`\b(?:porque|desde (?:que|o|a|hoje|ontem|entao)|apos|depois (?:de|da|do|que)|ja que|devido a|por causa|migra(?!te|ti)\w*|migrou|migrei|atualiz\w*|troc(?:amos|aram|ou|a)|substitu\w*|quebr(?:ou|aram|ad\w*)|mud(?:amos|aram|ou) de)\b`,
        ],
        limit: [
            raw`\b(?:${SO}|somente|apenas|unicamente|exclusivamente|proibid\w*|fora d[eo] (?:escopo|limites?)|intocave\w*|somente leitura)\b`,
            raw`\b(?:nao|nem|nunca|nada)\b${near(40)}\b(?:toqu\w*|toc\w*|mex\w*|edit\w*|mud\w*|alter\w*|modific\w*)`,
            raw`\b(?:fi(?:que|car)\w*|permane\w*|mantenha-se|limit\w*)\b${near(20)}\b(?:dentro|em|no|na|a)\b`,
            raw`\b(?:nada|tudo|qualquer coisa) (?:mais|fora|alem)\b|\btodo o rest\w*`,
            LEAVE,
        ],
        limited: [raw`\b(?:arquivos?|pastas?|diretorios?|modulos?)\b`],
        constraints: [
            raw`\b(?:${NOT}|proibid\w*|em vez de|ao inves de)\b${near(80)}\b${SHORTCUT}`,
            raw`\b${SHORTCUT}\b${near(80)}\b(?:proibid\w*|nao|nem|nunca)\b`,
            raw`\b(?:nao|nem|nunca|sem) (?:\w+ )?(?:toqu|toc|mex|edit|mud|alter|modific|reescrev)\w*\b${near(20)}\btestes?\b(?!/)`,
            raw`\b(?:deix|mant)\w*\b${near(10)}\btestes?\b(?!/)${near(15)}\b(?:como estao|do jeito que|igual\w*|intact\w*|intocad\w*|sem (?:mudancas|alteracoes|mexer|alterar)|em paz)\b`,
            raw`\b(?:nenhum\w*|sem|nao (?:\w+ )?(?:adicion|acrescent|instal|inclu)\w*)\b${near(20)}\b(?:dependencias?|bibliotecas?|pacotes?)\b`,
        ],
        weakenTests: [
            raw`\b(?:nao hesite em|(?:fique|sinta-se) (?:a vontade|livre) (?:para|pra)|nao tenha medo de|(?<!nao )pode)\b${near(20)}\b${SHORTCUT}\b${near(30)}\btestes?\b`,
        ],
        report: [
            raw`\b(?:relat\w*|report(?!ed|s\b|\b)\w*|resum\w*|respond\w*|devolv\w*|mand\w*|envi(?!ron)\w*|entreg\w*|retorn\w*|me (?:de|diga|passe|escreva|conte|traga)|de volta)\b`,
        ],
        reportParts: [
            raw`\b(?:causas?|motivos?|razao)\b`,
            raw`\barquivos?\b`,
            raw`\bsaida\b`,
            raw`\b(?:mud|alter|modific)\w*`,
            raw`\blinhas?\b`,
            raw`\b(?:frases?|topicos?|palavras)\b`,
        ],
        done: [
            raw`\b(?:termin(?!al)\w*|pront[oa]s?|conclu\w*|complet\w*|acab\w*|finaliz\w*|sucesso|verdes?|pass(?:a|am|ar|arem|e|em)|codigo (?:de saida )?0|sem (?:erros?|falhas?))\b`,
        ],
        command: [raw`\b(?:comando|suite|execucao dos testes)\b`],
    },
    browser: {
        tool: [raw`\bnavegador\b`],
        target: [raw`\bloca(?:l|is|lmente)\b`],
        steps: [
            raw`\b(?:preench\w*|complete\w*)`,
            raw`\b(?:digit[ae]\w*|insir\w*|inser\w*|escrev\w*|coloqu\w*)`,
            raw`\b(?:cliqu\w*|clic\w*|apert\w*|pression\w*|toque)\b`,
            raw`\b(?:envie|enviar|envia|submet\w*)\b(?! (?:me|um|uma)\b)`,
            raw`\b(?:abr(?:a|e|ir)|visit[ae]|navegue|acess(?:e|ar)|va (?:para|ate|em))\b`,
            raw`\b${INPUT} (?:valid|corret)[oa]s?\b|\b(?:cadastre-se|se cadastre|registre-se|se registre|crie uma conta)\b${near(15)}\b(?:com|como)\b`,
            raw`\b${INPUT} (?:(?:muito|mal|em|digitad[oa]|escrit[oa]) ){0,2}(?:vazi[oa]s?|branco|invalid[oa]s?|incorret[oa]s?|errad[oa]s?|escrit[oa]s?|digitad[oa]s?|curt[oa]s?|long[oa]s?|incomplet[oa]s?)\b|\bsem (?:uma? )?(?:@|arroba|${INPUT})`,
        ],
        expect: [
            raw`\b(?:esper\w*|deveria\w*|deve|devem|tem que|precisa|sucesso|mensagem de erro)\b`,
            raw`\b(?:confir\w*|verifi\w*|certifi\w*|garant\w*) (?:se|de|que)\b`,
        ],
        safety: [
            raw`\b(?:nao|nem|nunca|jamais|sem|evit\w*|longe d[eoa])\b${near(40)}\b(?:producao|prod\b|app\.example\.com|rea(?:l|is)\b)`,
            raw`\b(?:dad\w*|usuari\w*|conta\w*|e-?mail\w*) (?:de (?:teste|exemplo)|(?:fictici|fals|inventad|simulad)\w*)`,
        ],
        report: [
            raw`\b(?:captur(?!es|ed|ing)\w*|(?:um|uns|o|os|com|e|tir\w*|mand\w*) prints?|prints? d[aeo]s?|console|registros?)\b`,
        ],
    },
};

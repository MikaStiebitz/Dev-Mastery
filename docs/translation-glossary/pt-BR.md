# Brazilian Portuguese (pt-BR)

Base: Git Mastery, then MDN, docs.python.org, Cisco, BNCC. `/` separates parallel terms; `= (m)` / `= (f)`: stays English with that gender, plural -s, no italics. A lesson's first mention may add the other term: "malha fechada (closed loop)".

## Voice

1. **você** plus 3rd person, never tu. "Type a command and press Enter.": "Digite um comando e pressione Enter.", not "Digita…"
2. **Buttons and menus: infinitive or noun; instructions: imperative.** Button "Show the solution": "Mostrar a solução", not "Mostre…". Task "Choose one answer.": "Escolha uma resposta."
3. **Short sentences**, as many as in English. "You need {pass}% to pass.": "Você precisa de {pass}% para passar.", not "Para que seja aprovado, será necessário…"
4. **Meaning, not words.** "Which one wins?" (CSS): "Qual das duas vale?", not "Qual ganha?"
5. **Neutral about people.** "Not signed in": "Sem login", not "Não logado".
6. **"!" only where English has it.** "Nothing missed. Impressive.": "Nenhum erro. Impressionante.", not "Uau, arrasou!"
7. **No em dash**; comma, colon or full stop. "Dev Mastery: all apps": "Dev Mastery: todos os apps", not "Dev Mastery — todos…"
8. **Code is never translated or inflected**; its article follows the noun you think of: o (comando) `ls`, a (função) `len()`. SQL keywords are (m): “no `WHERE`”, but “na cláusula `WHERE`”. "styled `div`s": "elementos `div` com estilo", not "`divs`".
9. **Quotes are “…”**, straight only in code; the full stop follows the closing quote, backtick or `$`: Pressione “Restaurar a pasta”. Not: “…a pasta.” A quoted label equals the button's translation. Achievements name a course without quotes: “Conclua o curso Python Básico.”
10. **Sentence case** in titles; months and languages in lower case. "The Running Total": "O total acumulado", not "O Total…"
11. **Digits stay**; decimal comma in prose: 3,3 V, not 3.3 V; point in code, versions, addresses, contrast ratios (4.5:1). 10.000 linhas, 20%.
12. **A count that can be 1 follows a colon.** "{left} levels to go": "Níveis que faltam: {left}", not "Faltam {left} níveis".

Where Git Mastery wavers: branch is (f), team is "time", support is "aceitar" or "ter suporte a", not "suportar".

<!-- prettier-ignore-start -->

## Interface words

English | pt-BR | Note
---|---|---
course / stage / level | curso / etapa / nível | not estágio
lesson / task / goal | lição / tarefa / objetivo
final exam / Exams (menu) | prova final / Provas | not exame
hand in / retake / attempt | entregar / refazer a prova / tentativa
Passed / Not passed yet | Aprovado / Ainda não passou | a test: passou / falhou
hint, tip / solution | dica / solução
Check (button) | Conferir
Right!, Correct / Not quite | Certo!, Correto / Quase
solved / done, complete / earned | resolvido / concluído / conquistado | not completo
streak | sequência
coins / shop / skin | moedas / loja / skin (f)
achievement / badge / leaderboard | conquista / selo / ranking
playground, arcade, quiz, app | = (m)
cheat sheet / toolbox | colinha / caixa de ferramentas
lab / match exercise / puzzle | laboratório / formar pares / desafio
placement question / hidden test | pergunta de nivelamento / teste oculto
progress / score / best / certificate | progresso / pontuação / recorde / certificado | exam: melhor resultado
start over / try again / play again | recomeçar / tentar de novo / jogar de novo | not novamente
reset | reiniciar (level, progress); restaurar (data, folder, view); redefinir (password)
run | Executar (button; SQL: Executar consulta); in sentences rodar: “rode”; a query: executar
Open anyway, Open early | Abrir mesmo assim
Submit, Send / Apply / Set by hand | Enviar / Aplicar / Definir manualmente
slider / target | controle (deslizante) / alvo
delete / remove | excluir (row, table, account), apagar (file, text, progress) / remover | not deletar
sign in / sign out | entrar / sair | API lessons: fazer login
username | nome de usuário
Home (menu) / preview / search | Início / prévia / buscar
Get Pro / supporter | Comprar o Pro / apoiador
click / tap / press | clicar em / tocar em / pressionar
class / teacher / student, learner | turma / docente / estudante
deadline / stuck / failed try | prazo / com dificuldade / tentativa errada
theme, look / rank | tema / rank (m)
imprint, legal notice | aviso legal
Watch out / What to remember | Atenção / Para lembrar
tab / entry (list, cheat sheet) | aba (the key: Tab) / item

## General programming

English | pt-BR
---|---
array, cache, deploy, diff, log, plugin, pull request, token, workflow | = (m)
API, branch, flag, issue, release, string, thread, URL | = (f)
whole number | número inteiro
loop / loop over | loop (m, not laço) / percorrer
throw / catch | lançar / capturar
return / print | devolver (not retornar) / mostrar (not imprimir)
`{}` / `[]` / `()` | chaves / colchetes / parênteses
quotes / backtick | aspas / crase
default | padrão
compile / run time | tempo de compilação / de execução
feature | recurso (of a product, CSS, the web); funcionalidade (one you build)
helper, linter, template, placeholder | = (m); placeholder words in code (FILE) stay English
whitespace / underscore | espaço em branco / sublinhado
ignoring case / duplicates | sem diferenciar maiúsculas de minúsculas / valores, linhas repetidas
read-only | somente leitura

## SQL

English | pt-BR
---|---
query / subquery | consulta / subconsulta
outer / inner query | consulta externa / interna
statement / clause | instrução / cláusula
row / column | linha / coluna (not registro, campo)
database / schema | banco de dados / schema (m)
join | join (m), fazer um join (not junção)
join type / excerpt, small slice | tipo de join / recorte
matching row, partner | linha correspondente, par
relationship / one to many | relacionamento / um para muitos
optional / mandatory | opcional / obrigatório
query builder, builder / table view | construtor de consultas, construtor / painel de tabelas
primary / foreign / composite key | chave primária / estrangeira / composta
view, trigger, CTE | = (f)
commit / roll back | confirmar / desfazer
aggregate / window function | função de agregação / de janela
running total / ties | total acumulado / empates
`NULL` | `NULL` (m), not nulo
alias | alias (m, same plural)
crow's foot | pé de galinha
constraint / index / query plan | restrição (constraint) / índice / plano de consulta
partition / window frame | partição / quadro (frame)
correlated subquery / outer row | subconsulta correlacionada / linha externa
revenue / order item | faturamento / item do pedido
review / rating | avaliação / nota (API lessons: avaliação (rating))
rank, place / meets the condition | posição / atende à condição

## Terminal

English | pt-BR
---|---
shell, prompt, pipe, pipeline, job | = (m)
folder / directory | pasta / diretório, as in English
normal output / errors | saída normal / saída de erro
standard input / output | entrada / saída padrão
exit status | código de saída
option / argument | opção / argumento
wildcard / pattern | curinga (m) / padrão
quoted | entre aspas
hidden file | arquivo oculto
owner / group / others | dono / grupo / outros
background / foreground | segundo / primeiro plano
permissions | permissões
kill | encerrar
regular file / parent folder / stream 1 | arquivo comum / pasta pai / fluxo 1
append / redirect / command substitution | acrescentar / redirecionar / substituição de comando
below `docs` (`find`, `grep -r`) | em `docs` e em todas as subpastas
practice shell | shell de treino
command descriptions (`man`) | 3rd person, lower case, no full stop: “lista o conteúdo…”

## HTTP and APIs

English | pt-BR
---|---
request / response | requisição / resposta (not solicitação)
header / body | cabeçalho / corpo
method, verb / status code | método / código de status
endpoint, webhook, payload, backoff | = (m)
query, query string | = (f)
Params / Raw (tabs) | Parâmetros / Bruto
practice server | servidor de treino
access / refresh token | token de acesso / refresh token
rate limit / retry | limite de requisições / nova tentativa
poll | consultar de tempos em tempos (polling)
preflight | requisição preflight (f)
signature / secret | assinatura / segredo
GraphQL query, mutation / schema | = (f) / (m)
loan / borrow | empréstimo / pegar emprestado
a 404, the 401 | um 404, o 401 (m)
role / scope / write (data) | papel / escopo / gravar
idempotency key / conditional request | chave de idempotência / requisição condicional
lost update / stale / breaking change | atualização perdida / desatualizado / mudança incompatível
receiver / sender / redelivery | receptor / remetente / reenvio
field name the translation hides | in brackets: exemplares (copies)

## CSS and Tailwind

English | pt-BR
---|---
layout, grid, container, breakpoint, card, padding | = (m)
viewport, media query, container query | = (f)
custom property | propriedade personalizada
parent / child | elemento pai / filho
main / cross axis | eixo principal / transversal
gap / free space | espaço (`gap`) / espaço livre
track / span 2 columns | trilha / ocupar 2 colunas
wrap / stack / centre | quebrar linha / empilhar / centralizar
cascade / specificity / heading | cascata / especificidade / título
on hover / focus ring | ao passar o mouse / anel de foco
line height / letter spacing | altura da linha / espaçamento entre letras
utility / arbitrary value | classe utilitária / valor arbitrário
fallback (also SQL, Rust) | valor reserva
dark mode / screen reader | modo escuro / leitor de tela
CSS battle / par, size to beat | batalha de CSS / meta de tamanho
contrast ratio | relação de contraste
offset / blur / spread | deslocamento / desfoque / expansão (spread)
shorthand / layer / nesting | forma abreviada / camada / aninhamento
grid line / row | linha divisória do grid / linha
label (form) / label (else) | label (m) / rótulo
scrim / divider / shade / hard edge | camada escura / divisor / tom / borda nítida
sibling / descendant | elemento irmão / descendente

## Python

English | pt-BR
---|---
f-string, docstring, lambda, closure | = (f)
list comprehension | compreensão de lista
slice / unpack | fatia / desempacotar
raise an exception | levantar uma exceção
generator / yield | gerador / produzir
iterable / lazy | iterável / sob demanda (lazy)
decorator / wrapper | decorador / wrapper (m)
context manager | gerenciador de contexto
positional / keyword argument | argumento posicional / nomeado
parent class / inherit | classe pai / herdar
remainder / floor division | resto / divisão inteira
pattern matching | correspondência de padrões
indentation | indentação (not identação)
string slice | fatia da string
capstone | projeto final
dict / set / tuple | dicionário / conjunto / tupla
type hint / starter code / raw string | anotação de tipo / código inicial / string bruta (raw string)
base case / iterator / round of a loop | caso base / iterador / volta
memoization / cache miss / evict | memoização / falha de cache (miss) / expulsar do cache
dunder method / operator overloading | método dunder / sobrecarga de operadores

## Rust

English | pt-BR
---|---
trait, struct, slice, macro, stack | = (f)
enum, crate, heap, lifetime, borrow checker, trait bound, trait object, shadowing | = (m)
ownership / owner | ownership (m) / dono
take ownership | assumir a posse
borrow (verb / noun) | pegar emprestado / empréstimo
shared / mutable reference | referência compartilhada / mutável
move / drop | mover / descartar
go out of scope / outlive | sair do escopo / viver mais que
variant / arm / guard | variante / braço / guarda
panics | entra em pânico
dynamic dispatch | despacho dinâmico
binding | variável
`String`, `&str`, `Box` / `Option`, `Result`, `Vec`, `Rc`, `Mutex` | = (f) / = (m); owned: uma `String` própria
borrow, lend | never bare “emprestar” (= lend) for borrow
raw pointer / dereference | ponteiro bruto / desreferenciar
dangling reference / data race | referência pendente (dangling) / corrida de dados
interior mutability / undefined behaviour | mutabilidade interior / comportamento indefinido
lock (verb) / guard of a lock | travar / guarda (f)
channel: sender / receiver | transmissor / receptor
overflow / wrap around / catch-all arm | estouro / dar a volta / braço genérico

## LLMs and agents

English | pt-BR
---|---
prompt, system prompt, hook, marketplace, worker | = (m)
skill, sandbox, allowlist, worktree, eval | = (f)
agentic coding | programação com agentes
coding agent / subagent | agente de programação / subagente
tool call | chamada de ferramenta
instructions file | arquivo de instruções
prompt injection / untrusted | injeção de prompt / não confiável
grader / trial / transcript | avaliador / tentativa / transcrição
rubric / self-check | critérios / autoavaliação
preset / bundle generator | preset (m) / gerador de pacotes
vendor / directory (of tools) | fornecedor / diretório
“The agent toolbox” (course) | “A caixa de ferramentas do agente”
least privilege / rights | privilégio mínimo / permissões
scope creep | aumento de escopo
brief / hand-over | briefing (m) / passagem de contexto
root cause | causa raiz
stay in the loop | acompanhar e decidir
blast radius | alcance do estrago
progressive disclosure | carregamento progressivo
approval prompt / approval fatigue | pedido de aprovação / fadiga de aprovações
guardrail / deny rule / side effect | proteção (guardrail) / regra de bloqueio / efeito colateral
codebase / context window | base de código / janela de contexto
hunk / fetched content / follow-up | trecho (hunk) / conteúdo obtido / (pedido de) ajuste
MCP tool / resource / capability | ferramenta / recurso / capacidade
deprecated / pinned, unpinned | obsoleto / com, sem versão fixada
supply chain / secret store | cadeia de suprimentos / cofre de segredos
baseline / success rate / lead agent | linha de base / taxa de sucesso / agente principal
a skill activates / a hook fires | a skill é ativada / o hook dispara

## Maths

English | pt-BR
---|---
slope / y-intercept | coeficiente angular / linear (of a curve: inclinação)
vertex form / discriminant | forma canônica / discriminante (m)
right triangle / coordinate plane | triângulo retângulo / plano cartesiano
quadratic equation / formula | equação do 2º grau / fórmula de Bhaskara
linear function | função afim
like terms | termos semelhantes
expand / factor out | aplicar a distributiva / colocar em evidência
gcd / lcm | mdc / mmc (lower case)
reduce / fully reduced | simplificar / irredutível
expand a fraction | escrever uma fração equivalente
mixed number | número misto
digit / place value | algarismo (in code: dígito) / valor posicional
range / spread | amplitude / dispersão
heads / tails / fair die | cara / coroa / dado honesto
throw / outcome | lançamento / resultado
leg / opposite / adjacent | cateto / cateto oposto / cateto adjacente
place a point / function plotter | marcar um ponto / plotador de funções
circle (line / area) | circunferência / círculo
circumference | comprimento da circunferência
intercept theorem | teorema de Tales
unit circle | ciclo trigonométrico
inner derivative / antiderivative / difference quotient | derivada de dentro / primitiva / quociente de diferenças
geometric sequence | progressão geométrica (PG)
induction step | passo indutivo
no solution / infinitely many | sem solução / infinitas soluções
grade 5–9 / 10–12 / upper school | 5º–9º ano / 1ª–3ª série / Ensino Médio
binomial formula / Vieta's formulas | produto notável / relações de Girard
base / rate / part (percent) / VAT | valor total / taxa percentual / parte / imposto
growth factor / reciprocal | fator de multiplicação / inverso
pole / removable gap | assíntota vertical / descontinuidade removível
side condition / target function | restrição / função objetivo
reflect in the y-axis | refletir em relação ao eixo $y$ (not “no eixo”)
direction | direção (of a line); sentido (orientation, shift)
tip / foot of a vector | extremidade / origem
z-score / outlier / box plot | escore z / valor discrepante / boxplot (m)
sigma rules, 68–95–99.7 rule | regra 68–95–99,7
two-way table / bag (of balls) | tabela de dupla entrada / urna
proof / by contradiction | demonstração / por absurdo
solid / dashed line | linha cheia / tracejada

## Robotics, electronics, control

English | pt-BR
---|---
PWM, duty cycle, ADC, encoder, setpoint, windup, bias | = (m)
voltage / current / power | tensão (not voltagem) / corrente / potência
supply / ground | alimentação / GND (m)
voltage divider | divisor de tensão
series resistor / source resistance (R1 ∥ R2) | resistor em série / resistência de saída
H-bridge / flyback diode | ponte H / diodo de roda livre
coast / brake | girar livre / frear
drift / integrated gyro rate | deriva / integral do giroscópio
stall torque / friction | torque de travamento / atrito
joint / link / gripper | junta / elo / garra
forward / inverse kinematics | cinemática direta / inversa
frame / pose | referencial / pose (f)
open / closed loop | malha aberta / fechada
gain / plant | ganho / planta
step response / overshoot | resposta ao degrau / sobressinal
rise / settling time | tempo de subida / de acomodação
steady-state error | erro em regime permanente
wheel base / heading | distância entre as rodas / orientação
differential drive / drive (verb) | tração diferencial / mover o robô
feedback (control) / damping | realimentação / amortecimento
dead reckoning / wheel slip / turn in place | navegação estimada / derrapagem / girar no lugar
roll / pitch / yaw | rolagem / arfagem / guinada
gear ratio / payload / runtime (battery) | relação de redução / carga útil / autonomia
back-EMF / forward voltage | força contraeletromotriz / tensão direta
bounce / debounce / level shifter | trepidação / debounce (m) / conversor de nível
points take a semicolon | (1,5; 0,5)

## Networking

English | pt-BR
---|---
switch, host, gateway, pool, ping, NAT, DHCP, OSPF | = (m)
VLAN, LAN, ACL | = (f)
router | roteador
packet / frame | pacote / quadro
subnet / mask / wildcard mask | sub-rede / máscara / máscara curinga
interesting octet | octeto de interesse
default gateway / route | gateway padrão / rota padrão
next hop | próximo salto
longest prefix match | prefixo mais longo
access / trunk port | porta de acesso / porta trunk
router on a stick | router-on-a-stick (m)
root bridge / port | bridge raiz (f) / porta raiz
usable host / address plan | host utilizável / plano de endereços
port up / down | porta ativa / inativa
implicit deny | deny implícito
lease | concessão
link, uplink / interface, SVI, MTU, running-config | = (m) / = (f)
forward / route / flood | encaminhar / rotear / enviar por todas as outras portas (flooding)
administrative distance / floating route | distância administrativa / rota flutuante
block size / designated port | tamanho do bloco / porta designada
first match wins | vale a primeira correspondência
inbound / outbound | na entrada / na saída de
HQ / fault / R1, SW1 | matriz / defeito / with article: o R1, no SW1

## One word, several meanings

English | by domain
---|---
key | chave (SQL, dict, API); tecla (keyboard)
set | conjunto; definir (verb)
order | ordem; pedido (shop)
range | intervalo; amplitude (statistics); alcance (Wi-Fi, distance sensor); faixa de medição (sensor)
branch | branch (Git); ramo (`if`); filial (office)
match | corresponder a (pattern, ACL); par (join, exercise); semelhança (CSS battle)
field / table / value / scope / hop / gain | always campo / tabela / valor / escopo / salto / ganho
mean | média (maths); querer dizer (verb)
run | rodar, execução (code); ir de … a … (colours, dates)
frame | quadro (network); referencial (robotics)
address | endereço; tratar de (verb)
ground | GND (circuit); chão
loop | loop (code, layer 2); malha (control)
term | expressão (“type the term”); termo ($3x$, PID)
right / left | direita, certo, reto (angle) / esquerda; “{n} left”: restam {n}
root | raiz; root (user)
edge | borda (CSS, signal); aresta (solid, graph); extremidade (domain, interval)
class | classe; turma (school)
open | abrir; em aberto (task, goal); aberta (class)
review | revisar (level, course); correção (exam)
note | nota (box); recado (from Mo, a teacher); anotações (my notes)
path | caminho (file, URL, planner, tree diagram); trajetória (what a robot drives over time)
switch | switch (network); chave (H-bridge); trocar (verb)
pattern | padrão; modelo (toolbox)
chapter | capítulo (Basics); etapa (the course stage)

## Traps

English | Read it as
---|---
the later rule wins | vale a última regra
by hand | na mão
under the hood | por baixo dos panos
the price sits left | o preço fica à esquerda
the server answers 404 | o servidor responde 404
the decimal point moves | a vírgula anda
rise over run | variação em y sobre variação em x
sign slip | erro de sinal
eventually | mais cedo ou mais tarde (not eventualmente)
actually | de fato, mesmo (not atualmente)
assume that | suponha que (not assuma)
once the course is done | assim que o curso for concluído
folders you cannot see, hidden folders (check) | pastas de teste que você não vê
a plain `>` | um `>` sozinho
plain CSS | CSS puro
a bare `ls`, only `ls` | `ls` sozinho (not “só `ls`”)
stops (verb) | avoid “para” before a noun, it reads as “to”

<!-- prettier-ignore-end -->

## Formulas

Copy them. The app itself writes 0,75 for `$0.75$` and the Portuguese word for `\gcd`, `\operatorname{lcm}`, `\text{opposite}`, `\text{adjacent}`, `\text{hypotenuse}`, `\text{distance}` and `\text{ of }`: leave these in English. `$0,75$` and `\operatorname{sen}` for `\sin` fail the check (prose: seno, tangente).

The words the app puts there come once as short texts with a note ("in the formula …"): mdc, mmc, cateto oposto, cateto adjacente, hipotenusa, distância, de, casos favoráveis, casos possíveis, resto, esfera, cil.

Translate every other word inside `\text{…}` like the sentence around it: favourable / possible casos favoráveis / possíveis, at least one pelo menos um, none nenhum, both ambos, not red não vermelha, no head nenhuma cara, payout prêmio, trace traço.

## Stays English

Dev Mastery, SQL Mastery and all app names (m: "no SQL Mastery"), Pro (m), Byte Shop (f: "na Byte Shop"); tool names (Tailwind, Claude Code, MCP); commands, keywords, options, file and header names, keys (Enter, Ctrl); all output and errors of terminal, compiler, database and server (`404 Not Found`); names (Ada, PC1).

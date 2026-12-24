# Spanish (es)

Neutral Latin American Spanish that reads well in Spain. Git Mastery (GM, `apps/git-mastery/src/translations/es/`) is the model; where the two differ, follow this page. In the tables `=` keeps the English word.

## Voice

1. **Tú**, never usted, vos, vosotros. "Finish the level before it first." → "Completa primero el nivel anterior.", not "Complete", "Completá".
2. **Buttons: infinitive. Instructions: imperative.** Button "Check" → "Comprobar", not "Comprueba". "Drag the tips of $a$ and $b$." → "Arrastra las puntas de $a$ y $b$.", not "Arrastrar".
3. **Short, active.** "The server is not set up correctly yet." → "El servidor todavía no está bien configurado.", not "La configuración no ha sido realizada".
4. **Meaning, not words.** "Maths that" + "answers back" → "Matemáticas que" + "te responden", not "contestan de vuelta".
5. **No gender for the learner.** "Welcome to Byte Shop!" → "¡Te damos la bienvenida a Byte Shop!", not "Bienvenido" (GM). "Finish when you are ready." → "Termina cuando quieras.", not "estés listo".
6. **¡…! only where English has "!".** "Level complete!" → "¡Nivel completado!"; "Correct" → "Correcto", not "¡Correcto!".
7. **English nouns** take an article, no italics; acronyms take no plural s. "VLANs and trunks" → "VLAN y enlaces troncales", not "VLANs".
8. **Code never changes.** "Open the editor with `nano {file}`" → "Abre el editor con `nano {file}`", not "Haz un nano". Punctuation follows the closing backtick or `$`.
9. **Quotes: «…»**. Press “Reset the folder” → Pulsa «Reiniciar la carpeta», not "…". The full stop comes after the closing mark: «Camina 2 km al norte». A quoted button matches its translation; quotes in code stay. A course title after "curso" also takes «…»: el curso «CSS moderno», but el curso Principiante.
10. **Sentence case.** "Next level" → "Siguiente nivel", not "Siguiente Nivel" (GM has both).
11. **Numbers.** Digits stay digits. In `$…$` leave `2.5`: the app itself shows 2,5 there, and a typed `2,5` fails the check. In prose write the comma: "0.2 m/s" → "0,2 m/s", "(0.4, 0.2)" → "(0,4; 0,2)"; thousands with a space: 20 000, but 1284. Code, IP addresses, versions, CSS values, contrast ratios (4.5:1) and every value the learner types into a query, a request or code (`rating` 4.5, price 19.99) keep the point. The space before % follows the English text.
12. **Placeholders move.** "Reset {app} progress" → "Reiniciar el progreso de {app}", not "Reiniciar {app} progreso".

## Interface

<!-- prettier-ignore-start -->

en|es|note
-|-|-
course / level / lesson|curso / nivel / lección
stage / chapter|etapa / capítulo
Basics (course, heading)|Fundamentos
the Beginner course|el curso Principiante
task / exercise|tarea / ejercicio
puzzle|reto
quiz|cuestionario
goal, objective|objetivo
hint|pista
Watch out|Cuidado
Run|Ejecutar|never correr
Check|Comprobar
Reset (level, progress)|Reiniciar
reset (search, password)|restablecer
Start over|Empezar de nuevo
Try again|Reintentar|prose: vuelve a intentarlo
Start / Continue|Comenzar / Continuar
Back to…|Volver a…
Done|Listo|state: hecho
Skip|Omitir
Add|Añadir|not agregar; maths: sumar
Delete / Remove|Eliminar / Quitar|files: borrar
press (key, button)|pulsar|not presionar
click / tap / drag|hacer clic / tocar / arrastrar
locked / unlock|bloqueado / desbloquear
open (task)|pendiente
solved|resuelto|tarea: resuelta
finish, complete (level)|completar
Passed / Not passed yet|Aprobado / Aún sin aprobar
Right, Correct / Wrong|Correcto / Incorrecto
Not quite|No del todo
Something went wrong|Algo salió mal|not ha salido
instant feedback|respuesta al instante
final exam|examen final
Capstone|Proyecto final
Hand in (exam) / Submit (answer)|Entregar / Enviar
take / retake the exam|hacer / repetir el examen
grade, grading|evaluar, evaluación|not calificar
pass mark|nota mínima
Review (exam / course)|Revisión / Repasar
Time left|Tiempo restante
score|puntuación|not puntaje
best (score)|récord|exam: mejor resultado
streak|racha|not in GM
achievement|logro
earned|conseguido
badge|insignia
leaderboard|clasificación
rank (title) / place|rango / puesto
Playground, Arcade|=|m.: en el Playground
free sandbox, playground (in a text)|espacio libre
cheat sheet|hoja de referencia|GM home: Guía rápida
Sign in / Sign out|Iniciar / Cerrar sesión|not loguearse
username / password|nombre de usuario / contraseña
email|correo|label: Correo electrónico
teacher / student, learner|docente / estudiante|not profesor, alumno
join / joining (a class)|unirse / inscripción
due, deadline|fecha límite
settings|ajustes|network, files: configuración
app|=|f. (Git Mastery está guardada); not aplicación
every Mastery app|todas las apps de Mastery
offline|sin conexión
skin / colour scheme|aspecto / esquema de colores
News|Novedades
one-time purchase|pago único
supporter|patrocinador
Beginner / Advanced / Pro|Principiante / Avanzado / Pro|not Profesional
Imprint, Legal notice|Aviso legal

## General programming

en|es|note
-|-|-
file|archivo|not fichero
folder / directory|carpeta / directorio|follow the English
run, execute|ejecutar
string|cadena
whole number|número entero
array|=|m.
loop|bucle|not ciclo
statement|sentencia
call|llamar, llamada
return|devolver|not retornar
return value / type|valor / tipo de retorno
argument / parameter|argumento / parámetro
default|predeterminado
bug|=|m.
test|prueba|the tests pass: las pruebas pasan
passed / failed (test)|superada / fallida|exam: aprobado
helper (function)|función auxiliar
computer|computadora|not ordenador (GM)
cost|costo|not coste
deploy|desplegar, despliegue
library|biblioteca|not librería
support|admitir|not soportar
fix|corregir, corrección
branch|rama
commit|=|m.; hacer commit, not confirmar
push / merge|subir / fusionar|not hacer push
pull request|=|m.
repo|repositorio
log|=|m.; not registro
typo|errata
placeholder|marcador de posición
fallback|valor de reserva
override, overwrite|sobrescribir
feedback|=|m.; control loop: retroalimentación
deprecated|obsoleto
gotchas|posibles tropiezos

## SQL

en|es|note
-|-|-
table / index|tabla / índice
query / subquery|consulta / subconsulta
row / column|fila / columna|not registro
primary key|clave primaria|not llave
foreign key|clave foránea
JOIN|=|m.; verb: unir
partner (row)|fila correspondiente
order (purchase)|pedido
order (sorting)|orden|m.
sort|ordenar
group / per group|grupo / por grupo
NULL|=|el valor NULL, not nulo
empty text|texto vacío
average|promedio
window function|función de ventana
running total|total acumulado
CTE|=|f.
query plan|plan de ejecución
transaction|transacción
schema|esquema
query builder|constructor de consultas
stock|existencias
sold out|agotado
department (shop)|sección|with employees: departamento
review / rating|reseña / valoración
count (the number)|recuento|cantidad = quantity
tie / place|empate / puesto
constraint / view|restricción / vista
trigger, upsert, self join|=|m.
crow's foot|pata de gallo
the Byte Shop|Byte Shop|no article

## Terminal

en|es|note
-|-|-
terminal|la terminal|GM mixes el/la
shell|el shell
command line|línea de comandos
option|opción
to print|mostrar|not imprimir
pipe|tubería
redirect|redirigir, redirección
standard input|entrada estándar
exit status|código de salida
path|ruta
home directory|directorio personal
parent directory|directorio superior
current directory|directorio actual
hidden file|archivo oculto
entry (in a folder)|elemento
permission|permiso
owner / others|propietario / otros
executable|ejecutable
wildcard|comodín
background job|trabajo en segundo plano
kill|terminar
signal|señal
symbolic link|enlace simbólico
quotes|comillas simples, dobles
ignoring case|sin distinguir mayúsculas

## HTTP and APIs

en|es|note
-|-|-
API|=|f.
request|solicitud|not petición
response, answer|respuesta|the server answers: responde
header|encabezado|not cabecera
body|cuerpo
endpoint|=|m.
query parameter|parámetro de consulta
API key|clave de API
token|=|m.
access / refresh token|token de acceso / de actualización
log in|iniciar sesión
expire|expirar
rate limit|límite de solicitudes
paging|paginación
cache|caché|f.
ETag|=|m.
retry|reintentar, reintento
preflight|solicitud preflight
cross-origin|de origen cruzado
webhook|=|m.
delivery (webhook)|entrega
receiver / redelivery|receptor / reenvío
raw|en bruto
loan / borrow a book|préstamo / tomar prestado
flaky|inestable
stale|desactualizado
lost update|actualización perdida

## CSS and Tailwind

en|es|note
-|-|-
layout|=|m.; diseño = design
rule / property|regla / propiedad
custom property|propiedad personalizada
padding|=|m.
gap / spacing|separación / espaciado
main / cross axis|eje principal / transversal
grid|cuadrícula|the CSS feature: Grid
track|fila o columna|pista = hint
wrap|pasar a otra línea
grow / shrink|crecer / encogerse
media query|=|f.
breakpoint|=|m.
viewport|=|m.
responsive|=
utility|clase de utilidad
shade (`500`)|intensidad
variant / theme|variante / tema
hover|=|m.
focus ring|anillo de foco
screen reader|lector de pantalla
hit area, target|zona de clic
wrapper (element)|elemento envolvente
shorthand|forma abreviada
span (columns)|abarcar
specificity / nesting|especificidad / anidamiento
lazy loading|carga diferida
heading / header|encabezado / cabecera
CSS battle / par|batalla CSS / par (golf)

## Python

en|es|note
-|-|-
list comprehension|comprensión de listas
tuple / dict / set|tupla / diccionario / conjunto
slice|rebanada
unpack|desempaquetar
f-string|=|f.
keyword argument|argumento nombrado
positional argument|argumento posicional
to print|imprimir
raise / catch|lanzar / capturar
context manager|administrador de contextos
generator / iterator|generador / iterador
yield|producir
dunder method|método dunder
decorator / wrapper|decorador / el wrapper
type hint|indicador de tipo
indentation|indentación
whitespace|espacio en blanco
pattern matching|coincidencia de patrones
standard library|biblioteca estándar
hidden test|prueba oculta
remainder|resto
brackets / braces|corchetes / llaves
sort in place|ordenar la propia lista

## Rust

en|es|note
-|-|-
ownership|propiedad|first time: propiedad (ownership)
borrow|tomar prestado; préstamo
borrow checker|=|m.
move|mover|was moved: se movió
lifetime|tiempo de vida
outlive|vivir más que
binding|variable|in a pattern: vinculación
shadowing|=|m.
shared / mutable reference|referencia compartida / mutable
dangle / dangling reference|quedar colgante / referencia colgante
trait|=|m.
trait bound|límite del trait
trait object|objeto de trait
static / dynamic dispatch|despacho estático / dinámico
closure|=|m.
struct / enum|=|m.
match arm|rama del `match`
wildcard arm|rama comodín
guard|guarda|`MutexGuard`: el guard
panic|entrar en pánico; pánico
drop|liberar
scope|ámbito
slice|=|m.; not rebanada
heap / stack|=|m.
thread|hilo
crate|=|m.
compile / run time|tiempo de compilación / ejecución
interior mutability|mutabilidad interior
raw / smart pointer|puntero crudo / inteligente
lock / data race|cerrojo / carrera de datos
wrap around (overflow)|dar la vuelta

## LLMs and agents

en|es|note
-|-|-
prompt|=|m.
system prompt|prompt del sistema
coding agent|agente de programación
agentic coding|programación con agentes
tool call|llamada a herramienta
context window|ventana de contexto
skill|=|f.
hook / plugin|=|m.
marketplace|=|m.
permission mode|modo de permisos
plan mode / bypass mode|modo de planificación / sin barreras
approval prompt|confirmación|not prompt
allowlist / deny rule|lista de permitidos / regla de denegación
guardrails|barreras de seguridad
checkpoint|punto de control
read-only|solo lectura
scope (of a change)|alcance
least privilege|mínimo privilegio
prompt injection|inyección de prompts
untrusted|no confiable|unreliable: poco fiable
few-shot prompting|=|m.
ground in a source|basar en una fuente
human in the loop|supervisión humana
diff|=|m.
review|revisar, revisión
sandbox / worktree|=|m.
preset / bundle|preajuste / paquete
trigger (a skill)|activar
root cause|causa raíz
subagent / transcript|subagente / transcripción
lead / worker agent|agente principal / trabajador
brief|encargo
rubric / model answer|criterios / respuesta modelo
eval|=|f.: la eval, las evals
trial / grader|ensayo / evaluador
issue / issue tracker|incidencia / gestor de incidencias
leak (data)|filtrar
Filesystem (MCP server)|=|el servidor Filesystem
The agent toolbox (course)|La caja de herramientas del agente

## Maths

en|es|note
-|-|-
expression, term (3x + 2)|expresión
term (one summand)|término|like terms: términos semejantes
graph (of a function)|gráfica|f.; not gráfico
zero (of a function)|cero|raíz = root (√)
coordinate plane|plano cartesiano
plotter / slider|graficador / control deslizante
heads / tails|cara / cruz
grade 5 / upper school|5.º grado / bachillerato
slope|pendiente
y-intercept|ordenada al origen|Spain: en el origen
vertex / vertex form|vértice / forma canónica
quadratic formula|fórmula general
normal form (equation)|forma reducida
normal form (plane)|forma normal
discriminant|discriminante
no solution|sin solución
common denominator|denominador común
reduce / reduced|simplificar / irreducible
expand (a fraction)|amplificar
expand (brackets)|desarrollar
factor out|sacar factor común
a factor cancels|se simplifica
terms cancel|se anulan
brackets|paréntesis|not corchetes
digit / digit sum|cifra / suma de las cifras
gcd / lcm|MCD / mcm
divided by, divisible by|dividido entre, divisible entre|not por
reciprocal|recíproco
decimal places|cifras decimales
binomial formulas|productos notables
right triangle|triángulo rectángulo
opposite / adjacent side|cateto opuesto / adyacente
intercept theorem|teorema de Tales
sine / cosine rule|teorema del seno / del coseno
circle|circunferencia (line), círculo (area)
circumference|perímetro del círculo
round solid|cuerpo redondo
mean / median / mode|media / mediana / moda
standard deviation|desviación estándar
fair die|dado equilibrado
hit / miss|acierto / fallo|probabilidad de acierto, not éxito
payout / stake / profit|premio / apuesta / ganancia
complement (event)|suceso contrario
expected value / z-score|valor esperado / puntuación z
inner / outer derivative|derivada interna / externa
antiderivative|antiderivada
hole / pole|hueco / polo
average rate of change|tasa de cambio media
half-life|semivida
sequence / series|sucesión / serie
dot / cross product|producto escalar / vectorial
linear map|transformación lineal
tip / foot (vector)|punta / cola

## Robotics, electronics, control

en|es|note
-|-|-
voltage / current|voltaje / corriente
resistance / resistor|resistencia / resistor
ground|GND, tierra|not masa, suelo
flyback diode|diodo de rueda libre
high / low (pin)|en alto / en bajo
button (part) / debounce|pulsador / antirrebote
forward voltage|voltaje directo
capacitor|=|m.; not condensador
duty cycle|ciclo de trabajo
motor driver|driver de motor|controller: controlador
gearbox|caja reductora
torque|=|m.; not par
gyro / drift / noise|giroscopio / deriva / ruido
joint / link|articulación / eslabón
elbow up / down|codo arriba / abajo
gripper|pinza
frame|sistema de referencia
forward / inverse kinematics|cinemática directa / inversa
wheel base|distancia entre ruedas
dead reckoning|navegación por estima
roll, pitch, yaw|alabeo, cabeceo, guiñada
gimbal lock|bloqueo de cardán
(counter-)clockwise|en sentido horario / antihorario
loop|lazo|closed: cerrado
setpoint|=|m.
overshoot|sobreimpulso
rise / settling time|tiempo de subida / de establecimiento
steady-state error|error estacionario|not en estado estacionario
step response / plant|respuesta al escalón / planta
tune|ajustar
encoder, pull-up, windup|=|m.
tick (encoder)|pulso
clamp (output)|recortar
differential drive|tracción diferencial
heading|orientación
segment (of a path)|tramo
coast (motor)|girar por inercia

## Networking

en|es|note
-|-|-
router / switch / host|=|m.
PC|=|f.
default gateway|gateway predeterminado
subnet / subnetting|subred / división en subredes|title: Subredes
routing / switching|enrutamiento / switching (m.)
next hop|siguiente salto
lab|laboratorio
up / down (port, cable)|activo / caído
wildcard mask|máscara wildcard
broadcast|=|m.
frame / packet|trama / paquete
forward / drop / flood|reenviar / descartar / inundar
VLAN, LAN, ACL, SVI, NAT|=|f.
trunk|enlace troncal
access port|puerto de acceso
spanning tree|=|m.
root bridge / port|puente raíz / puerto raíz
link|enlace
static / default route|ruta estática / predeterminada
lease / pool|concesión / pool (m.)
implicit deny|denegación implícita
privileged mode|modo privilegiado
running / startup config|la running-config / startup-config
interface / layer|interfaz / capa
leading zeros|ceros a la izquierda
encrypt|cifrar|not encriptar
handshake|=|m.

## Traps

en|es
-|-
by doing, hands-on|practicando
Worth knowing by heart.|Conviene saberlo de memoria.
Take it again|Repetir el examen
Nothing matches.|No hay resultados.
Star on GitHub|Danos una estrella en GitHub
Wide / Feeds / Story|Horizontal / Publicaciones / Historia
This certifies that|Se certifica que
no e-mail address on file|sin correo registrado
short the motor's terminals|pon en cortocircuito los bornes del motor
Remote login in plain text|inicio de sesión remoto sin cifrar
the first branch is taken|se ejecuta la primera rama
a smell in library code|mala señal en una biblioteca
equal rank from left to right|misma prioridad, de izquierda a derecha
break even|cubrir gastos
turned in place|giró sobre sí mismo

One English word, several Spanish ones:

word|es
-|-
key|clave (SQL, dict, API, SSH); tecla (keyboard)
set|conjunto; verb: definir, configurar
order|pedido (shop); orden
range|intervalo (values); rango (max − min, addresses, `range`)
mean|media; verb: significar
average|promedio; medio (speed, voltage)
branch|rama; sucursal (office, shop)
field|campo; terreno (geometry)
match|coincidir (pattern); relacionar (exercise); coincidencia (battle %)
run|ejecutar; partida (game); secuencia (of zeros)
scope|ámbito (code); alcance (task, plan); scope (OAuth)
frame|trama (network); sistema de referencia (robot); marco (window, picture)
ground|tierra (circuit); suelo (floor); basar (LLM)
gain|ganancia; ganar
power|potencia; alimentación (supply)
path|ruta (file, A*); camino (network, probability tree); trayectoria (robot)
direction|dirección; sentido (ACL, rotation, both ways)
digit|cifra (maths); dígito (a character)
event|evento; suceso (probability)
statement|sentencia (code); afirmación (logic, claim)
backup|copia de seguridad; de respaldo (route)
leak|filtrar(se) (data, keys); colarse (traffic between VLANs)
step|paso; escalón (control input)
right|correcto; derecha; recto (angle)
open|pendiente (task); abierta (joining a class); abrir
On / Off|activado / desactivado; agrees with its noun: pistas desactivadas
language|idioma (English, Spanish); lenguaje (Rust, CSS)
print|mostrar (terminal); imprimir (Python, Rust, paper)
gap|hueco (exercise); separación (CSS)
table, value, address, hop|tabla, valor, dirección, salto

<!-- prettier-ignore-end -->

## Words in formulas

Leave `\gcd`, `\operatorname{lcm}`, `\text{opposite}`, `\text{adjacent}`, `\text{hypotenuse}`, `\text{distance}` and `\text{ of }` as in the English formula: the app puts the Spanish word there, as it writes the decimal comma. Each of these words is also a text of its own: gcd → MCD, lcm → mcm, opposite → cateto opuesto, adjacent → cateto adyacente, hypotenuse → hipotenusa, distance → distancia, of → de, remainder → resto.

Translate every other word in `\text{…}`, with the word of the sentence around it: and → y, or → o, if → si, otherwise → en otro caso, no solution → sin solución, both → ambos, none → ninguno, at least one → al menos uno, favourable / possible → favorables / posibles.

`\sin`, `\tan`, `\ln` and `\lim` stay. Prose says seno, MCD, mcm.

## Always English

Dev Mastery, SQL Mastery and the other app names, Pro, XP, Byte Shop; commands, keywords (`SELECT`), code, file, table and column names; terminal, IOS and compiler output; HTTP methods and statuses (`404 Not Found`); keys (Ctrl, Tab, Enter); acronyms (JSON, DHCP, PWM).

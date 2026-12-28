import { l, percentage, same, value } from "./l";
import type { CourseContent } from "./types";

/**
 * Beginner: the electronics a robot is made of. From voltage and Ohm's law to sensors, motors,
 * the H-bridge and the battery. Calculations here are small enough for mental arithmetic until the
 * sensor and battery levels, which bring the calculator in.
 */
export const BEGINNER: CourseContent = {
    id: "beginner",
    tier: "beginner",
    title: l("Electronics for robots", "Elektronik für Roboter"),
    description: l(
        "Voltage, current and resistance, LEDs and dividers, capacitors, microcontrollers, PWM, sensors, motors, the H-bridge and the battery.",
        "Spannung, Strom und Widerstand, LEDs und Teiler, Kondensatoren, Mikrocontroller, PWM, Sensoren, Motoren, die H-Brücke und der Akku.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "what-is-a-robot",
            title: l("What makes a robot a robot", "Was einen Roboter ausmacht"),
            summary: l("Sense, think, act: the loop every robot runs.", "Messen, denken, handeln: die Schleife, die jeder Roboter fährt."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A robot is a machine that **senses** its surroundings, **decides** what to do and **acts** on the world, over and over, many times a second. A washing machine follows a fixed program; a robot vacuum notices the wall and turns. That feedback is the difference.",
                        "Ein Roboter ist eine Maschine, die ihre Umgebung **misst**, **entscheidet**, was zu tun ist, und auf die Welt **einwirkt**, immer wieder, viele Male pro Sekunde. Eine Waschmaschine spult ein festes Programm ab; ein Saugroboter bemerkt die Wand und dreht ab. Diese Rückkopplung ist der Unterschied.",
                    ),
                },
                { type: "formula", tex: l("Sense → Think → Act → (Sense …)", "Sense → Think → Act → (Sense …)"), note: l("The sense–think–act loop. Everything in this app is a piece of it.", "Die Sense-Think-Act-Schleife. Alles in dieser App ist ein Stück davon.") },
                {
                    type: "table",
                    head: [l("Part", "Teil", "a part of the robot, table heading"), l("Job", "Aufgabe", "what a part of the robot is there for, table heading"), l("Examples", "Beispiele")],
                    rows: [
                        [l("Sensors", "Sensoren"), l("Measure the world and the robot itself", "Messen die Welt und den Roboter selbst"), l("Button, encoder, ultrasonic, IMU, camera, LiDAR", "Taster, Encoder, Ultraschall, IMU, Kamera, LiDAR")],
                        [l("Controller", "Steuerung", "the robot's computer, the part that thinks"), l("Turns measurements into commands", "Macht aus Messwerten Befehle"), l("Microcontroller (Arduino, ESP32), single-board computer (Raspberry Pi)", "Mikrocontroller (Arduino, ESP32), Einplatinencomputer (Raspberry Pi)")],
                        [l("Actuators", "Aktoren"), l("Move something", "Bewegen etwas"), l("DC motor, servo, stepper, pneumatic cylinder", "Gleichstrommotor, Servo, Schrittmotor, Pneumatikzylinder")],
                        [l("Power", "Energie", "the battery and power supply of the robot"), l("Supplies everything", "Versorgt alles"), l("LiPo battery, power supply, voltage regulator", "LiPo-Akku, Netzteil, Spannungsregler")],
                        [l("Mechanics", "Mechanik"), l("Holds it together, transmits force", "Hält alles zusammen, überträgt Kraft"), l("Frame, gears, wheels, joints, links", "Rahmen, Getriebe, Räder, Gelenke, Glieder")],
                    ],
                },
                { type: "h", text: l("Three kinds of knowledge", "Drei Arten von Wissen") },
                {
                    type: "list",
                    items: [
                        l("**Electronics** (this course): how sensors, controllers and motors are wired and powered without smoke.", "**Elektronik** (dieser Kurs): wie Sensoren, Steuerung und Motoren verdrahtet und versorgt werden, ohne dass es raucht."),
                        l("**Mathematics and kinematics** (Advanced): where the robot and its parts are, and which joint angles reach a point.", "**Mathematik und Kinematik** (Fortgeschritten): wo der Roboter und seine Teile sind und welche Gelenkwinkel einen Punkt erreichen."),
                        l("**Control** (Pro): how a robot reaches a target quickly and holds it, even when something pushes back.", "**Regelung** (Profi): wie ein Roboter ein Ziel schnell erreicht und hält, auch wenn etwas dagegen drückt."),
                    ],
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "You need no hardware for this app. Every circuit, arm and controller here is simulated with the same formulas real engineers use, so what you learn transfers one to one.",
                        "Für diese App brauchst du keine Hardware. Jede Schaltung, jeder Arm und jeder Regler hier wird mit denselben Formeln simuliert, die echte Ingenieurinnen nutzen. Was du lernst, gilt eins zu eins.",
                    ),
                },
                {
                    type: "links",
                    items: [
                        { label: l("Modern Robotics (Lynch & Park), free textbook and videos", "Modern Robotics (Lynch & Park), freies Lehrbuch mit Videos"), href: "https://hades.mech.northwestern.edu/index.php/Modern_Robotics", note: l("The reference for kinematics and control later on.", "Das Standardwerk für Kinematik und Regelung später.") },
                    ],
                },
            ],
            takeaways: [
                l("A robot senses, thinks and acts in a loop.", "Ein Roboter misst, denkt und handelt in einer Schleife."),
                l("Sensors, controller, actuators, power and mechanics are its five parts.", "Sensoren, Steuerung, Aktoren, Energie und Mechanik sind seine fünf Teile."),
                l("Electronics, maths and control are the three skills this app teaches.", "Elektronik, Mathe und Regelung sind die drei Fähigkeiten, die diese App lehrt."),
            ],
        },
        {
            kind: "lesson",
            id: "voltage-current-resistance",
            title: l("Voltage, current, resistance", "Spannung, Strom, Widerstand"),
            summary: l("Ohm's law and power: the two formulas you use every day.", "Ohmsches Gesetz und Leistung: die zwei Formeln für jeden Tag."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "**Voltage** U (volts, V) is the electrical pressure between two points. **Current** I (amperes, A) is how much charge flows per second. **Resistance** R (ohms, Ω) is how hard a part makes it for the current. Think of a water pipe: pressure, flow and a narrow section.",
                        "**Spannung** U (Volt, V) ist der elektrische Druck zwischen zwei Punkten. **Strom** I (Ampere, A) ist die Ladung, die pro Sekunde fließt. **Widerstand** R (Ohm, Ω) sagt, wie schwer ein Bauteil es dem Strom macht. Denk an ein Wasserrohr: Druck, Durchfluss und eine enge Stelle.",
                    ),
                },
                { type: "formula", tex: "U = R · I      I = U / R      R = U / I", note: l("Ohm's law, written in three ways. Take the one that begins with what you are looking for.", "Das ohmsche Gesetz in drei Schreibweisen. Nimm die, die mit der gesuchten Größe beginnt.") },
                { type: "formula", tex: "P = U · I = I² · R", note: l("Power P in watts (W): how much energy per second turns into heat, light or motion.", "Leistung P in Watt (W): wie viel Energie pro Sekunde zu Wärme, Licht oder Bewegung wird.") },
                { type: "demo", demo: "ohm", caption: l("Change the voltage and pick a resistor: the current follows Ohm's law.", "Ändere die Spannung und wähle einen Widerstand: Der Strom folgt dem ohmschen Gesetz.") },
                { type: "h", text: l("Prefixes you will meet constantly", "Vorsilben, die dir ständig begegnen") },
                {
                    type: "table",
                    head: [l("Prefix", "Vorsilbe", "unit prefix such as milli and kilo, table heading"), l("Factor", "Faktor"), l("Example", "Beispiel")],
                    rows: [
                        [l("m (milli)", "m (Milli)"), l("÷ 1000", "÷ 1000"), value("20 mA = 0.02 A", "20 mA = 0,02 A")],
                        [l("µ (micro)", "µ (Mikro)"), l("÷ 1 000 000", "÷ 1 000 000"), l("100 µF capacitor", "Kondensator mit 100 µF")],
                        [l("k (kilo)", "k (Kilo)"), l("× 1000", "× 1000"), value("4.7 kΩ = 4700 Ω", "4,7 kΩ = 4700 Ω")],
                        [l("M (mega)", "M (Mega)"), l("× 1 000 000", "× 1 000 000"), same("1 MΩ")],
                    ],
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Always convert to base units before you calculate: 5 V across 220 Ω gives 5 / 220 = 0.0227 A = 22.7 mA. Calculating with the wrong prefix is the most common beginner slip.",
                        "Rechne immer in Grundeinheiten: 5 V an 220 Ω ergibt 5 / 220 = 0,0227 A = 22,7 mA. Der häufigste Anfängerfehler ist, mit falschen Vorsilben zu rechnen.",
                    ),
                },
                { type: "h", text: l("Why robots care", "Warum das für Roboter zählt") },
                {
                    type: "list",
                    items: [
                        l("An LED without a resistor draws far too much current and dies.", "Eine LED ohne Vorwiderstand zieht viel zu viel Strom und stirbt."),
                        l("A microcontroller pin can deliver only a few milliamperes, never a motor's amperes.", "Ein Mikrocontroller-Pin liefert nur ein paar Milliampere, nie die Ampere eines Motors."),
                        l("Every watt in a resistor or a driver becomes heat that has to go somewhere.", "Jedes Watt in einem Widerstand oder Treiber wird zu Wärme, die irgendwo hin muss."),
                    ],
                },
                {
                    type: "links",
                    items: [{ label: "SparkFun: Voltage, Current, Resistance, and Ohm's Law", href: "https://learn.sparkfun.com/tutorials/voltage-current-resistance-and-ohms-law" }],
                },
            ],
            takeaways: [
                l("U = R · I. Know two, get the third.", "U = R · I. Kennst du zwei, hast du die dritte."),
                l("P = U · I is the power that turns into heat, light or motion.", "P = U · I ist die Leistung, die zu Wärme, Licht oder Bewegung wird."),
                l("Convert mA and kΩ to A and Ω before calculating.", "Rechne mA und kΩ vor dem Rechnen in A und Ω um."),
            ],
        },
        {
            kind: "exercise",
            id: "ohms-law-practice",
            title: l("Ohm's law by hand", "Ohmsches Gesetz von Hand"),
            summary: l("Four quick calculations without a calculator.", "Vier schnelle Rechnungen ohne Taschenrechner."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "You are checking the parts list of a small robot. Work out each value. Round sensibly; a small tolerance is allowed.",
                    "Du prüfst die Stückliste eines kleinen Roboters. Berechne jeden Wert. Runde sinnvoll, eine kleine Toleranz ist erlaubt.",
                ),
                parts: [
                    {
                        id: "current",
                        prompt: l("A 100 Ω resistor sits across 5 V. What current flows?", "Ein 100-Ω-Widerstand liegt an 5 V. Welcher Strom fließt?"),
                        answer: 50,
                        tolerance: 0.5,
                        unit: "mA",
                        hint: l("I = U / R = 5 V / 100 Ω, then turn amperes into milliamperes (× 1000).", "I = U / R = 5 V / 100 Ω, dann Ampere in Milliampere umrechnen (× 1000)."),
                    },
                    {
                        id: "voltage",
                        prompt: l("20 mA flow through a 150 Ω resistor. What voltage drops across it?", "Durch einen 150-Ω-Widerstand fließen 20 mA. Welche Spannung fällt an ihm ab?"),
                        answer: 3,
                        tolerance: 0.05,
                        unit: "V",
                        hint: l("U = R · I with I = 0.02 A.", "U = R · I mit I = 0,02 A."),
                    },
                    {
                        id: "resistance",
                        prompt: l("A heater draws 0.5 A at 12 V. What is its resistance?", "Ein Heizelement zieht 0,5 A an 12 V. Welchen Widerstand hat es?"),
                        answer: 24,
                        tolerance: 0.2,
                        unit: "Ω",
                    },
                    {
                        id: "power",
                        prompt: l("And how much power does that heater turn into heat?", "Und wie viel Leistung setzt dieses Heizelement in Wärme um?"),
                        answer: 6,
                        tolerance: 0.05,
                        unit: "W",
                        hint: l("P = U · I.", "P = U · I."),
                    },
                ],
                explain: l(
                    "5 / 100 = 0.05 A = 50 mA. 150 · 0.02 = 3 V. 12 / 0.5 = 24 Ω. 12 · 0.5 = 6 W. The trick is always the same: base units first, then one of the three forms of U = R · I.",
                    "5 / 100 = 0,05 A = 50 mA. 150 · 0,02 = 3 V. 12 / 0,5 = 24 Ω. 12 · 0,5 = 6 W. Der Trick ist immer derselbe: erst Grundeinheiten, dann eine der drei Formen von U = R · I.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "series-and-parallel",
            title: l("Series, parallel and the voltage divider", "Reihe, parallel und der Spannungsteiler"),
            summary: l("How resistors combine, and how two of them make any lower voltage.", "Wie sich Widerstände verbinden und wie zwei von ihnen jede kleinere Spannung erzeugen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "In **series** the same current flows through every part, and the voltages add up. In **parallel** every part sees the same voltage, and the currents add up.",
                        "In **Reihe** fließt durch jedes Bauteil derselbe Strom, die Spannungen addieren sich. **Parallel** liegt an jedem Bauteil dieselbe Spannung, die Ströme addieren sich.",
                    ),
                },
                { type: "formula", tex: l("Series: R = R1 + R2\nParallel: R = (R1 · R2) / (R1 + R2)", "Reihe: R = R1 + R2\nParallel: R = (R1 · R2) / (R1 + R2)"), note: l("Two equal resistors in parallel give half the value. The parallel result is always smaller than the smallest resistor.", "Zwei gleiche Widerstände parallel ergeben den halben Wert. Das Ergebnis ist immer kleiner als der kleinste Einzelwiderstand.") },
                { type: "h", text: l("The voltage divider", "Der Spannungsteiler") },
                {
                    type: "p",
                    text: l(
                        "Two resistors in series split the supply voltage in the ratio of their values. The point between them is the output. Robots use dividers everywhere: to bring a 5 V sensor signal down to a 3.3 V input, to measure a battery's 12 V with a 3.3 V ADC, or to read a potentiometer.",
                        "Zwei Widerstände in Reihe teilen die Versorgungsspannung im Verhältnis ihrer Werte. Der Punkt dazwischen ist der Ausgang. Roboter nutzen Teiler überall: um ein 5-V-Sensorsignal auf einen 3,3-V-Eingang zu bringen, um die 12 V eines Akkus mit einem 3,3-V-ADC zu messen oder um ein Potentiometer auszulesen.",
                    ),
                },
                { type: "formula", tex: "Vout = Vin · R2 / (R1 + R2)", note: l("R1 sits between the supply and the output, R2 between the output and ground.", "R1 liegt zwischen Versorgung und Ausgang, R2 zwischen Ausgang und Masse.") },
                { type: "demo", demo: "divider", caption: l("Make R2 twice as big as R1 and the output is two thirds of 5 V. Make both large and the current drops.", "Mach R2 doppelt so groß wie R1, und der Ausgang liegt bei zwei Dritteln von 5 V. Mach beide groß, und der Strom sinkt.") },
                {
                    type: "list",
                    items: [
                        l("**Small resistors** waste current all the time (a battery-powered robot hates that).", "**Kleine Widerstände** verschwenden ständig Strom (ein Akku-Roboter hasst das)."),
                        l("**Large resistors** make a weak output: whatever is connected pulls the voltage down. An ADC usually wants a source resistance below about 10 kΩ.", "**Große Widerstände** machen einen schwachen Ausgang: Was angeschlossen ist, zieht die Spannung herunter. Ein ADC möchte meist einen Quellwiderstand unter etwa 10 kΩ."),
                        l("The divider's source resistance is R1 and R2 in parallel, written R1 ∥ R2.", "Der Quellwiderstand des Teilers ist R1 parallel R2, geschrieben R1 ∥ R2."),
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "Real resistors come in standard series. The **E12** series has twelve values per decade: 1.0, 1.2, 1.5, 1.8, 2.2, 2.7, 3.3, 3.9, 4.7, 5.6, 6.8, 8.2 (× 10, × 100, …). You will pick from it in the next exercises.",
                        "Echte Widerstände gibt es in Normreihen. Die **E12**-Reihe hat zwölf Werte pro Dekade: 1,0 1,2 1,5 1,8 2,2 2,7 3,3 3,9 4,7 5,6 6,8 8,2 (× 10, × 100, …). In den nächsten Übungen wählst du daraus.",
                    ),
                },
                { type: "links", items: [{ label: "SparkFun: Voltage Dividers", href: "https://learn.sparkfun.com/tutorials/voltage-dividers" }] },
            ],
            takeaways: [
                l("Series: resistances add. Parallel: the result is smaller than the smallest.", "Reihe: Widerstände addieren sich. Parallel: das Ergebnis ist kleiner als der kleinste."),
                same("Vout = Vin · R2 / (R1 + R2)."),
                l("Too small wastes current, too large makes a weak output.", "Zu klein verschwendet Strom, zu groß macht einen schwachen Ausgang."),
            ],
        },
        {
            kind: "exercise",
            id: "voltage-divider",
            title: l("Divide 5 V for a 3.3 V pin", "5 V für einen 3,3-V-Pin teilen"),
            summary: l("Pick two E12 resistors that meet three requirements at once.", "Wähle zwei E12-Widerstände, die drei Anforderungen zugleich erfüllen."),
            exercise: {
                kind: "circuit",
                scenario: l(
                    "A distance sensor puts out up to 5 V, but your ESP32's ADC pin tolerates only 3.3 V. Build a divider that turns 5 V into 3.2 to 3.4 V, draws no more than 1 mA and keeps its source resistance at 10 kΩ or below.",
                    "Ein Abstandssensor gibt bis zu 5 V aus, aber der ADC-Pin deines ESP32 verträgt nur 3,3 V. Baue einen Teiler, der 5 V in 3,2 bis 3,4 V verwandelt, höchstens 1 mA zieht und einen Quellwiderstand von höchstens 10 kΩ hat.",
                ),
                circuit: { type: "divider", vin: 5, vout: [3.2, 3.4], maxCurrentMa: 1, maxSourceOhms: 10_000, start: [1000, 1000] },
                liveReadout: true,
                explain: l(
                    "You need R2 / (R1 + R2) ≈ 0.66, so R2 about twice R1. 1.8 kΩ and 3.3 kΩ give 5 · 3.3 / 5.1 = 3.24 V at 0.98 mA, and 1.8 kΩ ∥ 3.3 kΩ = 1.16 kΩ. 3.3 kΩ with 6.8 kΩ works too (3.37 V, 0.5 mA). 1 kΩ with 2.2 kΩ would draw too much current.",
                    "Du brauchst R2 / (R1 + R2) ≈ 0,66, also R2 etwa doppelt so groß wie R1. 1,8 kΩ und 3,3 kΩ ergeben 5 · 3,3 / 5,1 = 3,24 V bei 0,98 mA, und 1,8 kΩ ∥ 3,3 kΩ = 1,16 kΩ. 3,3 kΩ mit 6,8 kΩ geht auch (3,37 V, 0,5 mA). 1 kΩ mit 2,2 kΩ würde zu viel Strom ziehen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "diodes-and-leds",
            title: l("Diodes and LEDs", "Dioden und LEDs"),
            summary: l("One-way valves for current, and why every LED needs a resistor.", "Einbahnstraßen für Strom und warum jede LED einen Vorwiderstand braucht."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A **diode** lets current through in one direction only, from the anode to the cathode (the side with the bar). In the forward direction a roughly fixed voltage drops across it, the **forward voltage** Uf: about 0.7 V for a silicon diode.",
                        "Eine **Diode** lässt Strom nur in eine Richtung durch, von der Anode zur Kathode (der Seite mit dem Strich). In Durchlassrichtung fällt an ihr eine ungefähr feste Spannung ab, die **Durchlassspannung** Uf: etwa 0,7 V bei einer Siliziumdiode.",
                    ),
                },
                {
                    type: "table",
                    head: [l("LED colour", "LED-Farbe"), l("Typical Uf", "Typische Uf"), l("Typical current", "Typischer Strom")],
                    rows: [
                        [l("Red", "Rot", "colour of an LED"), l("1.8 to 2.2 V", "1,8 bis 2,2 V"), l("10 to 20 mA", "10 bis 20 mA")],
                        [l("Yellow, green (old)", "Gelb, Grün (alt)"), l("2.0 to 2.4 V", "2,0 bis 2,4 V"), l("10 to 20 mA", "10 bis 20 mA")],
                        [l("Blue, white, bright green", "Blau, Weiß, helles Grün"), l("2.8 to 3.4 V", "2,8 bis 3,4 V"), l("10 to 20 mA", "10 bis 20 mA")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "An LED behaves almost like a closed switch once its forward voltage is reached: a tiny bit more voltage means a lot more current. So you never connect it straight to a supply. A **series resistor** takes up the rest of the voltage and sets the current.",
                        "Eine LED verhält sich fast wie ein geschlossener Schalter, sobald ihre Durchlassspannung erreicht ist: Ein kleines bisschen mehr Spannung bedeutet viel mehr Strom. Deshalb schließt du sie nie direkt an eine Versorgung an. Ein **Vorwiderstand** nimmt den Rest der Spannung auf und legt den Strom fest.",
                    ),
                },
                { type: "formula", tex: l("R = (U_supply − Uf) / I_LED", "R = (U_Versorgung − Uf) / I_LED"), note: l("If the result is not an E12 value, round up to the next one: a larger resistor means less current, so the LED stays below its limit. Then check P = I² · R.", "Ist das Ergebnis kein E12-Wert, runde auf den nächsten auf: Ein größerer Widerstand bedeutet weniger Strom, so bleibt die LED unter ihrer Grenze. Dann P = I² · R prüfen.") },
                { type: "demo", demo: "led", caption: l("5 V supply, red LED with Uf = 2 V. Small resistors make it glow brighter until it is overloaded.", "5-V-Versorgung, rote LED mit Uf = 2 V. Kleine Widerstände lassen sie heller leuchten, bis sie überlastet ist.") },
                { type: "h", text: l("Diodes in robots", "Dioden im Roboter") },
                {
                    type: "list",
                    items: [
                        l("**Flyback diode** across a motor or relay coil: catches the voltage spike when the current is switched off.", "**Freilaufdiode** parallel zu Motor oder Relaisspule: fängt die Spannungsspitze beim Abschalten ab."),
                        l("**Reverse-polarity protection**: a diode (or a MOSFET) in the supply line stops a battery plugged in backwards.", "**Verpolschutz**: Eine Diode (oder ein MOSFET) in der Versorgungsleitung schützt vor einem falsch herum eingesteckten Akku."),
                        l("**Status LEDs**: the cheapest debugging tool there is.", "**Status-LEDs**: das billigste Debugging-Werkzeug überhaupt."),
                    ],
                },
                { type: "links", items: [{ label: "SparkFun: Light-Emitting Diodes (LEDs)", href: "https://learn.sparkfun.com/tutorials/light-emitting-diodes-leds" }] },
            ],
            takeaways: [
                l("Current flows from anode to cathode only.", "Strom fließt nur von der Anode zur Kathode."),
                l("Every LED needs a series resistor: R = (U − Uf) / I.", "Jede LED braucht einen Vorwiderstand: R = (U − Uf) / I."),
                l("A flyback diode protects against the spike of a switched coil.", "Eine Freilaufdiode schützt vor der Spitze einer geschalteten Spule."),
            ],
        },
        {
            kind: "exercise",
            id: "led-series-resistor",
            title: l("Pick the LED resistor", "Den LED-Vorwiderstand wählen"),
            summary: l("Calculate first, then choose. The values appear only after checking.", "Erst rechnen, dann wählen. Die Werte erscheinen erst nach dem Prüfen."),
            exercise: {
                kind: "circuit",
                scenario: l(
                    "A red status LED (Uf = 2.0 V) should light at 10 to 20 mA from the robot's 5 V rail. The resistor may burn at most 0.125 W (a small 1/8 W part). Which E12 value do you solder in?",
                    "Eine rote Status-LED (Uf = 2,0 V) soll an der 5-V-Schiene des Roboters mit 10 bis 20 mA leuchten. Der Widerstand darf höchstens 0,125 W verheizen (ein kleines 1/8-W-Bauteil). Welchen E12-Wert lötest du ein?",
                ),
                circuit: { type: "led", supply: 5, forward: 2, currentMa: [10, 20], maxPowerW: 0.125, start: 47 },
                liveReadout: false,
                explain: l(
                    "3 V must drop across the resistor. For 20 mA that is 3 / 0.02 = 150 Ω, for 10 mA 300 Ω. 150, 180, 220 and 270 Ω all work; 220 Ω gives 13.6 mA and burns 0.04 W. 47 Ω would push 64 mA through the LED.",
                    "Am Widerstand müssen 3 V abfallen. Für 20 mA sind das 3 / 0,02 = 150 Ω, für 10 mA 300 Ω. 150, 180, 220 und 270 Ω passen alle; 220 Ω ergibt 13,6 mA und verheizt 0,04 W. 47 Ω würden 64 mA durch die LED drücken.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "capacitors",
            title: l("Capacitors: a small store of charge", "Kondensatoren: ein kleiner Ladungsspeicher"),
            summary: l("Charge, time constant, filtering and decoupling.", "Ladung, Zeitkonstante, Filtern und Abblocken."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A **capacitor** is two conducting plates with an insulator in between. Connect a voltage and charge collects on the plates; disconnect it and the charge stays. Its **capacitance** C, measured in farads (F), says how much charge it holds per volt. Real parts are tiny fractions of a farad.",
                        "Ein **Kondensator** besteht aus zwei leitenden Platten mit einem Isolator dazwischen. Leg eine Spannung an, und auf den Platten sammelt sich Ladung; trenn sie ab, und die Ladung bleibt. Seine **Kapazität** C, gemessen in Farad (F), sagt, wie viel Ladung er pro Volt speichert. Echte Bauteile haben nur winzige Bruchteile eines Farads.",
                    ),
                },
                { type: "formula", tex: "Q = C · U", note: l("The charge Q is measured in coulombs: one coulomb is 1 A flowing for 1 s. C is the capacitance in farads, U the voltage.", "Die Ladung Q misst man in Coulomb: Ein Coulomb ist 1 A, das 1 s lang fließt. C ist die Kapazität in Farad, U die Spannung.") },
                {
                    type: "table",
                    head: [l("Prefix", "Vorsilbe", "unit prefix such as milli and kilo, table heading"), l("Factor", "Faktor"), l("Typical job", "Typische Aufgabe", "what a capacitor of this size is used for, table heading")],
                    rows: [
                        [same("pF"), l("÷ 1 000 000 000 000", "÷ 1 000 000 000 000"), l("Radio circuits, the clock crystal of a chip", "Funkschaltungen, der Taktquarz eines Chips")],
                        [same("nF"), l("÷ 1 000 000 000", "÷ 1 000 000 000"), l("100 nF next to every chip", "100 nF neben jedem Chip")],
                        [same("µF"), l("÷ 1 000 000", "÷ 1 000 000"), l("10 to 1000 µF at motor drivers and power inputs", "10 bis 1000 µF an Motortreibern und Stromeingängen")],
                    ],
                },
                { type: "h", text: l("Charging takes time", "Laden braucht Zeit") },
                {
                    type: "p",
                    text: l(
                        "Charge a capacitor through a resistor: at first the current is large, then it shrinks as the capacitor fills. So the voltage rises fast, then ever more slowly. The **time constant** τ = R · C sets the pace; ohms times farads gives seconds. e ≈ 2.718 is a fixed number, and the calculator knows it (`e`, or `exp(x)` for eˣ).",
                        "Lade einen Kondensator über einen Widerstand: Anfangs ist der Strom groß, dann wird er kleiner, je voller der Kondensator ist. Die Spannung steigt also erst schnell, dann immer langsamer. Die **Zeitkonstante** τ = R · C gibt das Tempo vor; Ohm mal Farad ergibt Sekunden. e ≈ 2,718 ist eine feste Zahl, und der Taschenrechner kennt sie (`e`, oder `exp(x)` für eˣ).",
                    ),
                },
                { type: "formula", tex: l("τ = R · C\ncharging:   U_C = U · (1 − e^(−t/τ))\ndischarging:   U_C = U0 · e^(−t/τ)", "τ = R · C\nLaden:   U_C = U · (1 − e^(−t/τ))\nEntladen:   U_C = U0 · e^(−t/τ)"), note: l("U_C is the capacitor's voltage, U the supply, U0 the voltage at the start of the discharge, t the time.", "U_C ist die Spannung am Kondensator, U die Versorgung, U0 die Spannung zu Beginn des Entladens, t die Zeit.") },
                {
                    type: "table",
                    head: [l("Time", "Zeit"), l("Charging has reached", "Beim Laden erreicht"), l("Discharging is down to", "Beim Entladen übrig")],
                    rows: [
                        [same("1 τ"), percentage("63 %"), percentage("37 %")],
                        [same("2 τ"), percentage("86 %"), percentage("14 %")],
                        [same("3 τ"), percentage("95 %"), percentage("5 %")],
                        [same("5 τ"), percentage("99 %"), percentage("1 %")],
                    ],
                },
                { type: "demo", demo: "rc", caption: l("5 V charges C through R. Double R or C and the curve takes twice as long.", "5 V laden C über R. Verdopple R oder C, und die Kurve braucht doppelt so lange.") },
                { type: "h", text: l("Filtering", "Filtern") },
                {
                    type: "p",
                    text: l(
                        "Put the resistor in the signal line and the capacitor from its far end to ground, and you have an **RC low-pass filter**. Slow changes get through; fast wiggles are swallowed, because the capacitor has no time to follow them. The border between the two is the cutoff frequency: there a sine wave comes out at about 71 % of its size.",
                        "Setz den Widerstand in die Signalleitung und den Kondensator von ihrem anderen Ende nach Masse, und du hast einen **RC-Tiefpass**. Langsame Änderungen kommen durch; schnelles Zappeln wird geschluckt, weil der Kondensator nicht so schnell folgen kann. Die Grenze dazwischen ist die Grenzfrequenz: Dort kommt eine Sinusschwingung noch mit etwa 71 % ihrer Größe heraus.",
                    ),
                },
                { type: "formula", tex: "f_c = 1 / (2 · π · R · C)", note: l("f_c in hertz (Hz, per second). A bigger R or C means a lower cutoff: stronger smoothing, but a slower response.", "f_c in Hertz (Hz, pro Sekunde). Größeres R oder C heißt niedrigere Grenzfrequenz: stärkeres Glätten, aber trägere Antwort.") },
                {
                    type: "list",
                    items: [
                        l("**Smoothing PWM** into a nearly steady voltage: choose f_c far below the PWM frequency.", "**PWM glätten** zu einer fast gleichmäßigen Spannung: f_c weit unter der PWM-Frequenz wählen."),
                        l("**Calming a sensor line** before the ADC: f_c above the changes you care about, below the noise.", "**Eine Sensorleitung beruhigen**, bevor der ADC misst: f_c über den Änderungen, die dich interessieren, unter dem Rauschen."),
                        l("**Debouncing a button**: a τ of a few milliseconds rides out the bouncing contact.", "**Einen Taster entprellen**: Ein τ von ein paar Millisekunden überbrückt das Prellen des Kontakts."),
                    ],
                },
                { type: "h", text: l("Decoupling", "Abblocken", "buffering a chip's supply with a capacitor next to it") },
                {
                    type: "p",
                    text: l(
                        "A chip draws its current in very short bursts, too short for the long wires back to the battery to follow. A **100 nF** ceramic capacitor right at its supply pins hands over the charge from next door. A larger capacitor (100 to 1000 µF) at the motor driver covers the longer dips when motors start. While a capacitor alone delivers the current I for a time Δt, its voltage sags by:",
                        "Ein Chip zieht seinen Strom in sehr kurzen Stößen, zu kurz, als dass die langen Leitungen zum Akku folgen könnten. Ein **100-nF**-Keramikkondensator direkt an seinen Versorgungspins liefert die Ladung von nebenan. Ein größerer Kondensator (100 bis 1000 µF) am Motortreiber fängt die längeren Einbrüche beim Anlaufen der Motoren ab. Liefert ein Kondensator allein den Strom I für die Zeit Δt, sinkt seine Spannung um:",
                    ),
                },
                { type: "formula", tex: "ΔU = I · Δt / C" },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Electrolytic capacitors (the larger can-shaped ones) have a plus and a minus side. Fitted backwards or run above their voltage rating they can burst, so take a rating well above the supply, such as 25 V on a 12 V rail. A big capacitor can still be charged after you switch off.",
                        "Elektrolytkondensatoren (die größeren, becherförmigen) haben eine Plus- und eine Minusseite. Verkehrt herum eingebaut oder über ihrer Spannungsfestigkeit können sie platzen, nimm also deutlich mehr als die Versorgung, etwa 25 V an einer 12-V-Schiene. Ein großer Kondensator kann nach dem Ausschalten noch geladen sein.",
                    ),
                },
                { type: "links", items: [{ label: "SparkFun: Capacitors", href: "https://learn.sparkfun.com/tutorials/capacitors" }] },
            ],
            takeaways: [
                l("Q = C · U: capacitance is charge per volt.", "Q = C · U: Kapazität ist Ladung pro Volt."),
                l("τ = R · C: 63 % after one τ, 95 % after three.", "τ = R · C: 63 % nach einem τ, 95 % nach drei."),
                l("An RC low-pass cuts off at f_c = 1 / (2πRC).", "Ein RC-Tiefpass hat die Grenzfrequenz f_c = 1 / (2πRC)."),
                l("100 nF at every chip, a large capacitor at the motors.", "100 nF an jedem Chip, ein großer Kondensator bei den Motoren."),
            ],
        },
        {
            kind: "exercise",
            id: "rc-practice",
            title: l("Charge, time, filter", "Laden, Zeit, Filter"),
            summary: l("Six capacitor calculations from one robot board.", "Sechs Kondensator-Rechnungen von einer Roboterplatine."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Your robot's board has capacitors in three places: a soft start that switches on gently, a sensor filter and the motor supply. Work out what each one does. The calculator knows `exp()` and `pi`.",
                    "Auf der Platine deines Roboters sitzen Kondensatoren an drei Stellen: ein Sanftanlauf, der behutsam einschaltet, ein Sensorfilter und die Motorversorgung. Berechne, was jeder tut. Der Taschenrechner kennt `exp()` und `pi`.",
                ),
                given: [
                    { label: l("Soft start", "Sanftanlauf", "circuit that switches something on gently"), value: value("4.7 kΩ, 100 µF, 5 V", "4,7 kΩ, 100 µF, 5 V") },
                    { label: l("Sensor filter", "Sensorfilter"), value: same("1 kΩ, 100 nF") },
                    { label: l("Motor supply", "Motorversorgung"), value: same("1000 µF") },
                ],
                calculator: true,
                parts: [
                    {
                        id: "charge",
                        prompt: l("Soft start: how much charge is on the 100 µF capacitor when it is full (5 V)?", "Sanftanlauf: Wie viel Ladung sitzt auf dem 100-µF-Kondensator, wenn er voll ist (5 V)?"),
                        answer: 500,
                        tolerance: 1,
                        unit: "µC",
                        hint: l("Q = C · U. Microfarads times volts give microcoulombs.", "Q = C · U. Mikrofarad mal Volt ergibt Mikrocoulomb."),
                    },
                    {
                        id: "tau",
                        prompt: l("Soft start: what is the time constant τ?", "Sanftanlauf: Wie groß ist die Zeitkonstante τ?"),
                        answer: 0.47,
                        tolerance: 0.005,
                        unit: "s",
                        hint: value("τ = 4700 Ω · 0.0001 F.", "τ = 4700 Ω · 0,0001 F."),
                    },
                    {
                        id: "one-tau",
                        prompt: l("What is the voltage after exactly one τ?", "Welche Spannung liegt nach genau einem τ an?"),
                        answer: 3.16,
                        tolerance: 0.02,
                        unit: "V",
                        hint: l("After one τ a charging capacitor has reached 63 % of the supply.", "Nach einem τ hat ein ladender Kondensator 63 % der Versorgung erreicht."),
                    },
                    {
                        id: "one-second",
                        prompt: l("And 1 s after switching on?", "Und 1 s nach dem Einschalten?"),
                        answer: 4.404,
                        tolerance: 0.02,
                        unit: "V",
                        hint: value("U_C = 5 · (1 − exp(−1 / 0.47)).", "U_C = 5 · (1 − exp(−1 / 0,47))."),
                    },
                    {
                        id: "cutoff",
                        prompt: l("Sensor filter: what is the cutoff frequency?", "Sensorfilter: Wie hoch ist die Grenzfrequenz?"),
                        answer: 1592,
                        tolerance: 10,
                        unit: "Hz",
                        hint: l("f_c = 1 / (2 · π · R · C) with 100 nF = 0.0000001 F.", "f_c = 1 / (2 · π · R · C) mit 100 nF = 0,0000001 F."),
                    },
                    {
                        id: "dip",
                        prompt: l("Motor supply: by how much does the voltage sag if the capacitor alone delivers 0.2 A for 1 ms?", "Motorversorgung: Um wie viel sinkt die Spannung, wenn der Kondensator allein 1 ms lang 0,2 A liefert?"),
                        answer: 0.2,
                        tolerance: 0.005,
                        unit: "V",
                        hint: value("ΔU = I · Δt / C = 0.2 · 0.001 / 0.001.", "ΔU = I · Δt / C = 0,2 · 0,001 / 0,001."),
                    },
                ],
                explain: l(
                    "Q = 100 µF · 5 V = 500 µC. τ = 4700 Ω · 100 µF = 0.47 s. After one τ: 63 % of 5 V = 3.16 V; after 1 s (about 2.1 τ): 5 · (1 − e^(−2.13)) = 4.40 V. Filter: 1 / (2π · 1000 · 0.0000001) = 1592 Hz. Motor supply: 0.2 A · 1 ms / 1000 µF = 0.2 V, small enough that the microcontroller does not notice.",
                    "Q = 100 µF · 5 V = 500 µC. τ = 4700 Ω · 100 µF = 0,47 s. Nach einem τ: 63 % von 5 V = 3,16 V; nach 1 s (etwa 2,1 τ): 5 · (1 − e^(−2,13)) = 4,40 V. Filter: 1 / (2π · 1000 · 0,0000001) = 1592 Hz. Motorversorgung: 0,2 A · 1 ms / 1000 µF = 0,2 V, klein genug, dass der Mikrocontroller nichts merkt.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "digital-signals",
            title: l("Digital signals, buttons and pull-ups", "Digitale Signale, Taster und Pull-ups"),
            summary: l("HIGH, LOW and the floating pin nobody warned you about.", "HIGH, LOW und der schwebende Pin, vor dem dich keiner gewarnt hat."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A digital pin knows two states: **HIGH** (near the supply voltage, 3.3 V or 5 V) and **LOW** (near 0 V). In between is a grey zone where the reading is undefined. Your robot's logic lives in these two states.",
                        "Ein digitaler Pin kennt zwei Zustände: **HIGH** (nahe der Versorgungsspannung, 3,3 V oder 5 V) und **LOW** (nahe 0 V). Dazwischen liegt eine Grauzone, in der der Wert undefiniert ist. Die Logik deines Roboters lebt in diesen zwei Zuständen.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Logic family", "Logikfamilie"), same("HIGH"), l("Careful with", "Vorsicht bei", "what can go wrong with it, table heading")],
                    rows: [
                        [same("5 V (Arduino Uno)"), l("above about 3 V", "über etwa 3 V"), l("feeding 5 V into a 3.3 V board", "5 V in eine 3,3-V-Platine geben")],
                        [value("3.3 V (ESP32, RP2040, Raspberry Pi)", "3,3 V (ESP32, RP2040, Raspberry Pi)"), l("above about 2 to 2.5 V", "über etwa 2 bis 2,5 V"), l("pins are not 5 V tolerant: use a divider or level shifter", "Pins sind nicht 5-V-fest: Teiler oder Pegelwandler nutzen")],
                    ],
                },
                { type: "h", text: l("The floating input", "Der schwebende Eingang") },
                {
                    type: "p",
                    text: l(
                        "A button connects a pin to ground when pressed. When it is not pressed, the pin is connected to nothing and picks up noise: it reads HIGH, LOW, HIGH at random. A **pull-up resistor** (often 10 kΩ, or the chip's internal one) gently pulls the pin to HIGH; the pressed button wins and pulls it LOW.",
                        "Ein Taster verbindet einen Pin beim Drücken mit Masse. Ungedrückt ist der Pin mit nichts verbunden und fängt Störungen ein: Er liest zufällig HIGH, LOW, HIGH. Ein **Pull-up-Widerstand** (oft 10 kΩ oder der eingebaute des Chips) zieht den Pin sanft auf HIGH; der gedrückte Taster gewinnt und zieht ihn auf LOW.",
                    ),
                },
                {
                    type: "code",
                    label: "Arduino C++",
                    comments: [
                        l("internal pull-up: idle = HIGH", "interner Pull-up: Ruhe = HIGH"),
                        l("pressed pulls it LOW", "gedrückt zieht ihn auf LOW"),
                    ],
                    code: "const int BUTTON = 4;\n\nvoid setup() {\n  pinMode(BUTTON, INPUT_PULLUP);   // internal pull-up: idle = HIGH\n}\n\nvoid loop() {\n  bool pressed = digitalRead(BUTTON) == LOW;   // pressed pulls it LOW\n}",
                },
                { type: "h", text: l("Bouncing", "Prellen") },
                {
                    type: "p",
                    text: l(
                        "A mechanical contact does not close cleanly; it bounces for a few milliseconds, so one press can look like ten. **Debouncing** accepts a new state only after it was stable for, say, 20 ms, in software or with a small RC filter (a resistor plus a capacitor, a part that stores a little charge and so smooths quick changes).",
                        "Ein mechanischer Kontakt schließt nicht sauber, er prellt einige Millisekunden lang. Ein Druck kann so wie zehn aussehen. **Entprellen** übernimmt einen neuen Zustand erst, wenn er etwa 20 ms stabil war, in Software oder mit einem kleinen RC-Glied (ein Widerstand plus ein Kondensator, ein Bauteil, das etwas Ladung speichert und so schnelle Wechsel glättet).",
                    ),
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Bumper switches on a robot are buttons too. An undebounced bumper makes the robot reverse three times for one bump.",
                        "Bumper-Schalter am Roboter sind auch Taster. Ein nicht entprellter Bumper lässt den Roboter bei einem Stoß dreimal zurücksetzen.",
                    ),
                },
                { type: "links", items: [{ label: "Wikipedia: Pull-up resistor", href: "https://en.wikipedia.org/wiki/Pull-up_resistor" }] },
            ],
            takeaways: [
                l("HIGH and LOW depend on the logic voltage: 3.3 V pins are not 5 V tolerant.", "HIGH und LOW hängen von der Logikspannung ab: 3,3-V-Pins sind nicht 5-V-fest."),
                l("An open input floats; a pull-up or pull-down gives it a defined idle state.", "Ein offener Eingang schwebt; ein Pull-up oder Pull-down gibt ihm einen festen Ruhezustand."),
                l("Debounce every mechanical contact.", "Entprelle jeden mechanischen Kontakt."),
            ],
        },
        {
            kind: "lesson",
            id: "microcontrollers",
            title: l("Microcontrollers: the robot's brain", "Mikrocontroller: das Gehirn des Roboters"),
            summary: l("GPIO, ADC, PWM, timers, interrupts and buses on one chip.", "GPIO, ADC, PWM, Timer, Interrupts und Busse auf einem Chip."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A **microcontroller** (MCU) is a small computer on one chip: processor, memory and lots of input/output pins. It starts in milliseconds, runs one program forever and reacts within microseconds. A **single-board computer** like a Raspberry Pi runs a full operating system: great for cameras and maps, worse for exact timing. Many robots use both.",
                        "Ein **Mikrocontroller** (MCU) ist ein kleiner Computer auf einem Chip: Prozessor, Speicher und viele Ein- und Ausgänge. Er startet in Millisekunden, läuft für immer mit einem Programm und reagiert in Mikrosekunden. Ein **Einplatinencomputer** wie ein Raspberry Pi hat ein ganzes Betriebssystem: gut für Kameras und Karten, schlechter für genaues Timing. Viele Roboter nutzen beides.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Peripheral", "Peripherie"), l("What it does", "Was sie tut"), l("Robot use", "Einsatz im Roboter", "what the robot uses it for, table heading")],
                    rows: [
                        [same("GPIO"), l("Digital in/out", "Digitaler Ein-/Ausgang"), l("Buttons, LEDs, enable pins", "Taster, LEDs, Enable-Pins")],
                        [same("ADC"), l("Turns a voltage into a number", "Macht aus einer Spannung eine Zahl"), l("Battery voltage, potentiometers, analog sensors", "Akkuspannung, Potis, analoge Sensoren")],
                        [same("PWM"), l("Fast on/off with an adjustable ratio", "Schnelles An/Aus mit einstellbarem Verhältnis"), l("Motor speed, servo position, LED brightness", "Motordrehzahl, Servostellung, LED-Helligkeit")],
                        [l("Timers and interrupts", "Timer und Interrupts"), l("Exact timing, react to edges", "Genaues Timing, auf Flanken reagieren"), l("Encoder counting, a fixed control loop rate", "Encoder zählen, feste Regeltakt-Rate")],
                        [same("UART, I²C, SPI"), l("Talk to other chips", "Mit anderen Chips sprechen"), l("IMU, motor drivers, a Raspberry Pi", "IMU, Motortreiber, ein Raspberry Pi")],
                    ],
                },
                { type: "h", text: l("The ADC turns volts into numbers", "Der ADC macht aus Volt Zahlen") },
                {
                    type: "p",
                    text: l(
                        "An n-bit ADC splits the range from 0 V to its reference voltage into 2ⁿ steps. A 10-bit ADC at 3.3 V has 1024 steps of 3.3 / 1024 ≈ 3.2 mV each.",
                        "Ein n-Bit-ADC teilt den Bereich von 0 V bis zu seiner Referenzspannung in 2ⁿ Stufen. Ein 10-Bit-ADC an 3,3 V hat 1024 Stufen zu je 3,3 / 1024 ≈ 3,2 mV.",
                    ),
                },
                { type: "formula", tex: l("value = ⌊ U / Uref · 2ⁿ ⌋        U ≈ value · Uref / 2ⁿ", "Wert = ⌊ U / Uref · 2ⁿ ⌋        U ≈ Wert · Uref / 2ⁿ"), note: l("⌊ ⌋ means: round down to a whole number.", "⌊ ⌋ heißt: auf eine ganze Zahl abrunden.") },
                { type: "demo", demo: "adc", caption: l("More bits mean finer steps. The value is always a whole number.", "Mehr Bits bedeuten feinere Stufen. Der Wert ist immer eine ganze Zahl.") },
                {
                    type: "code",
                    label: "Arduino C++",
                    comments: [
                        l("The skeleton of almost every robot program", "Das Gerüst fast jedes Roboterprogramms"),
                        l("configure pins, start serial, init sensors", "Pins einstellen, serielle Schnittstelle starten, Sensoren vorbereiten"),
                        l("sense", "messen", "the first step of the robot loop"),
                        l("think", "denken", "the second step of the robot loop"),
                        l("act", "handeln", "the third step of the robot loop"),
                    ],
                    code: "// The skeleton of almost every robot program\nvoid setup() {\n  // configure pins, start serial, init sensors\n}\n\nvoid loop() {\n  int raw = analogRead(A0);          // sense\n  float volts = raw * 5.0 / 1024.0;\n  bool tooClose = volts > 2.0;       // think\n  digitalWrite(LED_BUILTIN, tooClose); // act\n}",
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "Never block the loop with long `delay()` calls in a robot: while it waits, it neither senses nor reacts. Use timers or check `millis()` instead.",
                        "Blockiere die Schleife in einem Roboter nie mit langen `delay()`-Aufrufen: Während er wartet, misst und reagiert er nicht. Nutze Timer oder prüfe `millis()`.",
                    ),
                },
                { type: "links", items: [{ label: "SparkFun: Analog to Digital Conversion", href: "https://learn.sparkfun.com/tutorials/analog-to-digital-conversion" }] },
            ],
            takeaways: [
                l("An MCU does real-time I/O; a single-board computer does heavy computing.", "Ein MCU macht Echtzeit-Ein/Ausgabe, ein Einplatinencomputer die schwere Rechenarbeit."),
                l("An n-bit ADC has 2ⁿ steps from 0 to Uref.", "Ein n-Bit-ADC hat 2ⁿ Stufen von 0 bis Uref."),
                l("Sense, think, act is literally the loop() of a robot.", "Messen, denken, handeln ist wörtlich die loop() eines Roboters."),
            ],
        },
        {
            kind: "exercise",
            id: "adc-readings",
            title: l("Read the ADC", "Den ADC auslesen"),
            summary: l("From volts to counts and back.", "Von Volt zu Zählwerten und zurück."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Your robot reads its sensors with a **10-bit ADC** and a reference of **3.3 V**. Work out the values. The calculator is open if you want it.",
                    "Dein Roboter liest seine Sensoren mit einem **10-Bit-ADC** und **3,3 V** Referenz. Berechne die Werte. Der Taschenrechner ist offen, falls du ihn magst.",
                ),
                given: [
                    { label: l("Resolution", "Auflösung", "number of bits of an analog-digital converter"), value: l("10 bit = 1024", "10 Bit = 1024") },
                    { label: l("Reference", "Referenz", "reference voltage of an analog-digital converter"), value: value("3.3 V", "3,3 V") },
                ],
                calculator: true,
                parts: [
                    { id: "steps", prompt: l("How big is one step (1 LSB)?", "Wie groß ist eine Stufe (1 LSB)?"), answer: 3.22, tolerance: 0.02, unit: "mV" },
                    {
                        id: "half",
                        prompt: l("Which value does the ADC report for 1.65 V?", "Welchen Wert meldet der ADC bei 1,65 V?"),
                        answer: 512,
                        tolerance: 1,
                        hint: l("1.65 V is half the reference, so half of 1024.", "1,65 V ist die halbe Referenz, also die Hälfte von 1024."),
                    },
                    {
                        id: "back",
                        prompt: l("The ADC reports 300. Which voltage is that, roughly?", "Der ADC meldet 300. Welche Spannung ist das ungefähr?"),
                        answer: 0.967,
                        tolerance: 0.01,
                        unit: "V",
                        hint: l("U ≈ value · 3.3 / 1024.", "U ≈ Wert · 3,3 / 1024."),
                    },
                ],
                explain: l(
                    "3.3 V / 1024 = 3.22 mV per step. 1.65 V is exactly half the range: 512. 300 · 3.3 / 1024 = 0.967 V. Notice that the ADC is never more exact than one step: 0.967 V might really be anything from 0.967 to just under 0.970 V.",
                    "3,3 V / 1024 = 3,22 mV pro Stufe. 1,65 V ist genau der halbe Bereich: 512. 300 · 3,3 / 1024 = 0,967 V. Beachte: Genauer als eine Stufe ist der ADC nie. 0,967 V kann in Wahrheit irgendwo zwischen 0,967 und knapp 0,970 V liegen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "pwm-basics",
            title: l("PWM: analog from digital", "PWM: analog aus digital"),
            summary: l("Switch fast enough and the average is all that counts.", "Schalte schnell genug, und nur der Mittelwert zählt."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A pin can only be on or off. **Pulse-width modulation** switches it on and off very fast, thousands of times per second. A motor or an LED is too slow to follow and only feels the average. The share of each period that the pin is on is the **duty cycle**.",
                        "Ein Pin kann nur an oder aus. **Pulsweitenmodulation** schaltet ihn sehr schnell an und aus, tausende Male pro Sekunde. Ein Motor oder eine LED ist zu träge, um zu folgen, und spürt nur den Mittelwert. Der Anteil jeder Periode, in dem der Pin an ist, ist der **Tastgrad** (Duty Cycle).",
                    ),
                },
                { type: "formula", tex: l("U_avg = duty · U_supply", "U_avg = Tastgrad · U_Versorgung"), note: l("At 25 % duty a 12 V supply averages 3 V. analogWrite(pin, 64) on an 8-bit Arduino PWM is 64/255 ≈ 25 %.", "Bei 25 % Tastgrad ergibt eine 12-V-Versorgung im Mittel 3 V. analogWrite(pin, 64) bei 8-Bit-PWM auf dem Arduino sind 64/255 ≈ 25 %.") },
                { type: "demo", demo: "pwm", caption: l("Slide the duty cycle and watch the average line.", "Verschiebe den Tastgrad und beobachte die Mittelwertlinie.") },
                {
                    type: "table",
                    head: [l("Load", "Last", "what the PWM signal drives (LED, motor, servo), table heading"), l("Typical PWM frequency", "Typische PWM-Frequenz"), l("Why", "Warum", "why this frequency, table heading")],
                    rows: [
                        [same("LED"), l("500 Hz to a few kHz", "500 Hz bis einige kHz"), l("Fast enough not to flicker on camera", "Schnell genug, um auf Kamera nicht zu flackern")],
                        [l("DC motor", "Gleichstrommotor"), l("20 to 30 kHz", "20 bis 30 kHz"), l("Above hearing: no whining", "Über dem Hörbereich: kein Pfeifen")],
                        [l("Hobby servo", "Modellbau-Servo"), same("50 Hz"), l("The pulse width (1 to 2 ms) encodes the angle, not the power", "Die Pulsbreite (1 bis 2 ms) codiert den Winkel, nicht die Leistung")],
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "A servo is the odd one out: it reads the pulse width as a position command. About 1 ms means one end, 1.5 ms the middle, 2 ms the other end, repeated every 20 ms.",
                        "Ein Servo ist der Sonderfall: Er liest die Pulsbreite als Stellbefehl. Etwa 1 ms heißt ein Ende, 1,5 ms die Mitte, 2 ms das andere Ende, alle 20 ms wiederholt.",
                    ),
                },
                { type: "links", items: [{ label: "SparkFun: Pulse Width Modulation", href: "https://learn.sparkfun.com/tutorials/pulse-width-modulation" }] },
            ],
            takeaways: [
                l("PWM switches fast; the load feels the average.", "PWM schaltet schnell; die Last spürt den Mittelwert."),
                l("U_avg = duty · U_supply.", "U_avg = Tastgrad · U_Versorgung."),
                l("Servos read the pulse width (1 to 2 ms) as a position.", "Servos lesen die Pulsbreite (1 bis 2 ms) als Position."),
            ],
        },
        {
            kind: "exercise",
            id: "pwm-motor-speed",
            title: l("Run a 7.2 V motor from 12 V", "Einen 7,2-V-Motor an 12 V betreiben"),
            summary: l("Set the duty cycle. The meter shows the result only after checking.", "Stelle den Tastgrad ein. Das Messgerät zeigt das Ergebnis erst nach dem Prüfen."),
            exercise: {
                kind: "pwm",
                scenario: l(
                    "Your gear motor is rated for 7.2 V, but the robot runs on a 12 V battery. Set the motor driver's duty cycle so the motor sees an average of 7.1 to 7.3 V.",
                    "Dein Getriebemotor ist für 7,2 V ausgelegt, der Roboter läuft aber mit einem 12-V-Akku. Stelle den Tastgrad des Motortreibers so ein, dass der Motor im Mittel 7,1 bis 7,3 V sieht.",
                ),
                supply: 12,
                target: [7.1, 7.3],
                liveReadout: false,
                explain: l(
                    "duty = 7.2 / 12 = 0.6, so 60 %. On an 8-bit PWM that is analogWrite(pin, 153). Keep in mind that the duty cycle must shrink as the battery is charged fuller: 60 % of 12.6 V is already 7.6 V. Good robots measure the battery and correct for it.",
                    "Tastgrad = 7,2 / 12 = 0,6, also 60 %. Bei 8-Bit-PWM ist das analogWrite(pin, 153). Bedenke: Bei vollerem Akku muss der Tastgrad sinken, 60 % von 12,6 V sind schon 7,6 V. Gute Roboter messen den Akku und gleichen das aus.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "sensors",
            title: l("Sensors: how a robot perceives", "Sensoren: wie ein Roboter wahrnimmt"),
            summary: l("Encoders, distance sensors, IMUs and cameras, and what limits each.", "Encoder, Abstandssensoren, IMUs und Kameras und was jeden begrenzt."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Sensors fall into two groups: **proprioceptive** ones measure the robot itself (wheel turns, joint angles, battery, tilt), **exteroceptive** ones measure the world (distance, light, images). Every sensor has a range, a resolution, noise and a rate.",
                        "Sensoren teilen sich in zwei Gruppen: **propriozeptive** messen den Roboter selbst (Radumdrehungen, Gelenkwinkel, Akku, Neigung), **exterozeptive** die Welt (Abstand, Licht, Bilder). Jeder Sensor hat einen Messbereich, eine Auflösung, Rauschen und eine Rate.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Sensor", "Sensor"), l("Measures", "Misst", "what the sensor measures, table heading"), l("Watch out for", "Achte auf")],
                    rows: [
                        [l("Rotary encoder", "Drehgeber (Encoder)"), l("How far a wheel or joint has turned, in ticks", "Wie weit sich ein Rad oder Gelenk gedreht hat, in Ticks"), l("Wheel slip: ticks count, the robot does not move", "Radschlupf: Die Ticks laufen weiter, aber der Roboter bewegt sich nicht")],
                        [l("Potentiometer", "Potentiometer"), l("An angle as a voltage (servos have one inside)", "Einen Winkel als Spannung (Servos haben eins eingebaut)"), l("Wear, noise", "Verschleiß, Rauschen")],
                        [l("Ultrasonic (HC-SR04)", "Ultraschall (HC-SR04)"), l("Distance from the echo time, 2 cm to 4 m", "Abstand aus der Echolaufzeit, 2 cm bis 4 m"), l("Soft or slanted surfaces swallow the echo", "Weiche oder schräge Flächen schlucken das Echo")],
                        [l("Infrared / time-of-flight laser", "Infrarot / Laser-Laufzeit (ToF)"), l("Distance with light", "Abstand mit Licht"), l("Sunlight, black or glass surfaces", "Sonnenlicht, schwarze oder gläserne Flächen")],
                        [l("IMU (gyro + accelerometer)", "IMU (Gyro + Beschleunigungssensor)"), l("Rotation rate and acceleration (incl. gravity)", "Drehrate und Beschleunigung (inkl. Schwerkraft)"), l("Gyro drift, accelerometer noise", "Gyro-Drift, Rauschen des Beschleunigungssensors")],
                        [l("LiDAR, camera", "LiDAR, Kamera"), l("Whole scans or images", "Ganze Scans oder Bilder"), l("Heavy data: needs a stronger computer", "Viele Daten: braucht einen stärkeren Rechner")],
                    ],
                },
                { type: "h", text: l("Time of flight", "Laufzeitmessung") },
                {
                    type: "p",
                    text: l(
                        "An ultrasonic sensor sends a chirp and times the echo. The sound travels to the object **and back**, so the distance is half the path.",
                        "Ein Ultraschallsensor sendet einen Piep und misst die Zeit bis zum Echo. Der Schall läuft zum Objekt **und zurück**, der Abstand ist also der halbe Weg.",
                    ),
                },
                { type: "formula", tex: l("d = v_sound · t / 2      (v_sound ≈ 343 m/s at 20 °C)", "d = v_Schall · t / 2      (v_Schall ≈ 343 m/s bei 20 °C)") },
                { type: "h", text: l("Encoders and wheels", "Encoder und Räder") },
                { type: "formula", tex: l("distance = ticks / ticks_per_rev · π · d_wheel", "Strecke = Ticks / Ticks_pro_Umdrehung · π · d_Rad"), note: l("One wheel revolution moves the robot by the wheel's circumference π · d.", "Eine Radumdrehung bewegt den Roboter um den Radumfang π · d.") },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "No sensor is perfect. Robots combine several, for example the gyro (smooth but drifting) with the accelerometer (noisy but drift-free). You will build exactly that fusion in the Pro course.",
                        "Kein Sensor ist perfekt. Roboter kombinieren mehrere, etwa das Gyro (glatt, aber driftend) mit dem Beschleunigungssensor (verrauscht, aber driftfrei). Genau diese Fusion baust du im Profi-Kurs.",
                    ),
                },
            ],
            takeaways: [
                l("Proprioceptive sensors measure the robot, exteroceptive ones the world.", "Propriozeptive Sensoren messen den Roboter, exterozeptive die Welt."),
                l("Echo distance is half the path: d = v · t / 2.", "Echoabstand ist der halbe Weg: d = v · t / 2."),
                l("Encoder ticks become distance through the wheel circumference.", "Encoder-Ticks werden über den Radumfang zu Strecke."),
            ],
        },
        {
            kind: "exercise",
            id: "sensor-math",
            title: l("Sensor maths", "Sensor-Mathe"),
            summary: l("Echo times and encoder ticks, with the calculator.", "Echozeiten und Encoder-Ticks, mit Taschenrechner."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Turn raw sensor readings into distances. From here on the calculator is part of the job; fields also take calculations like `343*0.0058/2`.",
                    "Mach aus rohen Sensorwerten Strecken. Ab hier gehört der Taschenrechner dazu; die Felder nehmen auch Rechnungen wie `343*0,0058/2`.",
                ),
                given: [
                    { label: l("Speed of sound", "Schallgeschwindigkeit"), value: "343 m/s" },
                    { label: l("Encoder", "Encoder"), value: l("360 ticks/rev", "360 Ticks/Umdr.", "encoder ticks per wheel revolution, a short value in a table") },
                    { label: l("Wheel diameter", "Raddurchmesser"), value: "65 mm" },
                ],
                calculator: true,
                parts: [
                    {
                        id: "echo",
                        prompt: l("The echo returns after 5.8 ms. How far away is the wall?", "Das Echo kommt nach 5,8 ms zurück. Wie weit ist die Wand entfernt?"),
                        answer: 0.995,
                        tolerance: 0.01,
                        unit: "m",
                        hint: l("Don't forget the division by 2: the sound went there and back.", "Vergiss nicht das Teilen durch 2: Der Schall lief hin und zurück."),
                    },
                    {
                        id: "ticks",
                        prompt: l("The wheel encoder counted 1000 ticks. How far did the wheel roll?", "Der Rad-Encoder hat 1000 Ticks gezählt. Wie weit ist das Rad gerollt?"),
                        answer: 0.567,
                        tolerance: 0.005,
                        unit: "m",
                        hint: l("1000 / 360 revolutions times the circumference π · 0.065 m.", "1000 / 360 Umdrehungen mal Umfang π · 0,065 m."),
                    },
                    {
                        id: "resolution",
                        prompt: l("How far does the wheel roll per single tick?", "Wie weit rollt das Rad pro einzelnem Tick?"),
                        answer: 0.567,
                        tolerance: 0.005,
                        unit: "mm",
                    },
                ],
                explain: l(
                    "343 · 0.0058 / 2 = 0.995 m. 1000 / 360 · π · 0.065 = 0.567 m. One tick: π · 65 mm / 360 = 0.567 mm. That last number is the encoder's resolution: finer than you will ever need, but slip on a dusty floor makes it lie anyway.",
                    "343 · 0,0058 / 2 = 0,995 m. 1000 / 360 · π · 0,065 = 0,567 m. Ein Tick: π · 65 mm / 360 = 0,567 mm. Die letzte Zahl ist die Auflösung des Encoders: feiner als je nötig, aber Schlupf auf staubigem Boden lässt ihn trotzdem lügen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "motors-and-drivers",
            title: l("Motors, transistors and the H-bridge", "Motoren, Transistoren und die H-Brücke"),
            summary: l("Why a pin cannot drive a motor, and the four switches that can.", "Warum ein Pin keinen Motor treiben kann und welche vier Schalter es können."),
            blocks: [
                {
                    type: "table",
                    head: [l("Motor", "Motor"), l("Strength", "Stärke", "what this motor is good at, table heading"), l("Typical use", "Typischer Einsatz")],
                    rows: [
                        [l("Brushed DC motor (with gearbox)", "Bürsten-Gleichstrommotor (mit Getriebe)"), l("Cheap, simple, speed via PWM", "Billig, einfach, Drehzahl über PWM"), l("Wheels of small robots", "Räder kleiner Roboter")],
                        [l("Hobby servo", "Modellbau-Servo"), l("Built-in position control, about 180°", "Eingebaute Lageregelung, etwa 180°"), l("Grippers, small arms, steering", "Greifer, kleine Arme, Lenkung")],
                        [l("Stepper motor", "Schrittmotor"), l("Exact steps without a sensor", "Genaue Schritte ohne Sensor"), l("3D printers, CNC, slow precise axes", "3D-Drucker, CNC, langsame genaue Achsen")],
                        [l("Brushless DC (BLDC)", "Bürstenloser Motor (BLDC)"), l("Powerful, efficient, needs a special driver", "Kraftvoll, effizient, braucht speziellen Treiber"), l("Drones, robot joints, fast wheels", "Drohnen, Robotergelenke, schnelle Räder")],
                    ],
                },
                { type: "h", text: l("The transistor as a switch", "Der Transistor als Schalter") },
                {
                    type: "p",
                    text: l(
                        "A microcontroller pin gives about 10 to 20 mA; a small motor wants 0.5 to 2 A. A **MOSFET** is an electronic switch: a few volts on its gate let amperes flow between drain and source. The pin only controls, the battery delivers. With a 3.3 V pin you need a **logic-level** MOSFET, one that switches fully on at that voltage.",
                        "Ein Mikrocontroller-Pin liefert etwa 10 bis 20 mA, ein kleiner Motor will 0,5 bis 2 A. Ein **MOSFET** ist ein elektronischer Schalter: Ein paar Volt am Gate lassen Ampere zwischen Drain und Source fließen. Der Pin steuert nur, der Akku liefert. Für einen 3,3-V-Pin brauchst du einen **Logic-Level**-MOSFET, der schon bei dieser Spannung ganz durchschaltet.",
                    ),
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "A motor is a coil. Switching it off makes a voltage spike that kills the transistor. A **flyback diode** across the motor catches it. Most modern motor driver chips have these built in; the old L298N needs external ones.",
                        "Ein Motor ist eine Spule. Beim Abschalten entsteht eine Spannungsspitze, die den Transistor tötet. Eine **Freilaufdiode** parallel zum Motor fängt sie ab. Die meisten modernen Motortreiber-Chips haben die eingebaut; der alte L298N braucht externe.",
                    ),
                },
                { type: "h", text: l("The H-bridge: both directions", "Die H-Brücke: beide Richtungen") },
                {
                    type: "p",
                    text: l(
                        "To reverse a DC motor you reverse the current through it. Four switches arranged like the letter H do it: switch S1 and S4 on and the current flows from A to B (forward); S3 and S2 on and it flows from B to A (backward). Both low switches on short the motor's terminals: it **brakes**. All off: it **coasts**.",
                        "Um einen Gleichstrommotor umzukehren, kehrst du den Strom durch ihn um. Vier Schalter in Form eines H machen das: S1 und S4 an, und der Strom fließt von A nach B (vorwärts); S3 und S2 an, und er fließt von B nach A (rückwärts). Beide unteren Schalter an schließen den Motor kurz: Er **bremst**. Alle aus: Er **läuft frei aus**.",
                    ),
                },
                { type: "demo", demo: "hbridge", caption: l("Try every combination. Two switches on the same side is a short circuit: the supply flows straight to ground.", "Probiere jede Kombination. Zwei Schalter auf derselben Seite sind ein Kurzschluss: Die Versorgung fließt direkt nach Masse.") },
                {
                    type: "p",
                    text: l(
                        "Ready-made H-bridge drivers (DRV8833, TB6612FNG, the old L298N) take two logic signals per motor, set the speed with PWM, and make the short circuit (\"shoot-through\") impossible by design.",
                        "Fertige H-Brücken-Treiber (DRV8833, TB6612FNG, der alte L298N) nehmen zwei Logiksignale pro Motor, stellen die Drehzahl per PWM ein und machen den Kurzschluss (\"Shoot-through\") konstruktiv unmöglich.",
                    ),
                },
            ],
            takeaways: [
                l("Pins control, drivers deliver: never power a motor from a pin.", "Pins steuern, Treiber liefern: Versorge nie einen Motor aus einem Pin."),
                l("Coils need a flyback diode.", "Spulen brauchen eine Freilaufdiode."),
                l("H-bridge: S1+S4 forward, S3+S2 backward, both low ones brake, never both on one side.", "H-Brücke: S1+S4 vorwärts, S3+S2 rückwärts, beide unteren bremsen, nie beide auf einer Seite."),
            ],
        },
        {
            kind: "exercise",
            id: "h-bridge",
            title: l("Drive the H-bridge", "Die H-Brücke schalten"),
            summary: l("Four goals, four switches, no short circuit.", "Vier Ziele, vier Schalter, kein Kurzschluss."),
            exercise: {
                kind: "hbridge",
                scenario: l(
                    "You are writing the motor driver code by hand. Set the switches for each goal in turn and check. Every check with the wrong state, or a short circuit, counts as a mistake.",
                    "Du schreibst den Motortreiber-Code von Hand. Stelle die Schalter für jedes Ziel der Reihe nach und prüfe. Jede Prüfung mit falschem Zustand oder Kurzschluss zählt als Fehler.",
                ),
                goals: ["forward", "brake", "reverse", "coast"],
                explain: l(
                    "Forward: S1 and S4 (A on +, B on ground). Brake: S2 and S4, the motor's own back-EMF (the voltage a spinning motor generates) drives a current that slows it hard. Reverse: S3 and S2. Coast: everything off. Going straight from forward to reverse is rough on the gears: brake or coast in between, like you just did.",
                    "Vorwärts: S1 und S4 (A an +, B an Masse). Bremsen: S2 und S4, die Gegenspannung des Motors (die Spannung, die ein drehender Motor selbst erzeugt) treibt einen Strom, der ihn stark abbremst. Rückwärts: S3 und S2. Auslaufen: alles aus. Direkt von vorwärts auf rückwärts ist hart fürs Getriebe: Dazwischen bremsen oder auslaufen lassen, so wie du es gerade gemacht hast.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "power-and-batteries",
            title: l("Power: batteries, regulators, ground", "Energie: Akkus, Regler, Masse"),
            summary: l("Where the robot's energy comes from and how long it lasts.", "Woher die Energie des Roboters kommt und wie lange sie reicht."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Most mobile robots run on **lithium polymer (LiPo)** or lithium-ion cells: 3.7 V nominal, 4.2 V full, never below about 3.0 V. Cells in series add their voltages: a \"3S\" pack has 11.1 V nominal and 12.6 V full.",
                        "Die meisten mobilen Roboter laufen mit **Lithium-Polymer- (LiPo)** oder Lithium-Ionen-Zellen: 3,7 V nominal, 4,2 V voll, nie unter etwa 3,0 V. Zellen in Reihe addieren ihre Spannungen: Ein \"3S\"-Pack hat 11,1 V nominal und 12,6 V voll.",
                    ),
                },
                { type: "formula", tex: l("runtime [h] ≈ capacity [Ah] · usable share / current [A]", "Laufzeit [h] ≈ Kapazität [Ah] · nutzbarer Anteil / Strom [A]"), note: l("A 2200 mAh pack at 1.1 A lasts about 2 hours in theory. Plan with 80 % usable capacity to spare the cells.", "Ein 2200-mAh-Pack hält bei 1,1 A theoretisch etwa 2 Stunden. Plane mit 80 % nutzbarer Kapazität, um die Zellen zu schonen.") },
                {
                    type: "table",
                    head: [l("Part", "Bauteil", "an electronic component, table heading"), l("Does", "Macht", "what the component does, table heading"), l("Note", "Hinweis", "a remark about the component, table heading")],
                    rows: [
                        [l("Linear regulator (e.g. AMS1117)", "Linearregler (z. B. AMS1117)"), l("Turns a higher into a lower, clean voltage", "Macht aus höherer eine niedrigere, saubere Spannung"), l("Burns the difference as heat: (Uin − Uout) · I", "Verheizt die Differenz: (Uin − Uout) · I")],
                        [l("Buck converter", "Abwärtswandler (Buck)"), l("Same job by switching", "Dieselbe Aufgabe durch Schalten"), l("About 90 % efficient, a little noisier", "Etwa 90 % Wirkungsgrad, etwas mehr Störungen")],
                        [l("Decoupling capacitor (100 nF)", "Abblockkondensator (100 nF)"), l("Buffers short current peaks", "Puffert kurze Stromspitzen"), l("One next to every chip", "Einer neben jedem Chip")],
                        [l("Fuse, switch", "Sicherung, Schalter"), l("Cuts the power", "Trennt die Energie"), l("A LiPo short circuit can start a fire", "Ein LiPo-Kurzschluss kann einen Brand auslösen")],
                    ],
                },
                {
                    type: "callout",
                    tone: "warn",
                    title: l("Common ground", "Gemeinsame Masse"),
                    text: l(
                        "All parts that exchange signals must share the same ground (0 V reference). A motor driver on its own battery still needs its GND connected to the microcontroller's GND, or the signals mean nothing.",
                        "Alle Teile, die Signale austauschen, brauchen dieselbe Masse (0-V-Bezug). Ein Motortreiber mit eigenem Akku braucht trotzdem eine Verbindung seiner GND zur GND des Mikrocontrollers, sonst bedeuten die Signale nichts.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("Motors starting up pull several times their running current: the voltage dips and the microcontroller may reset. Separate supplies or big capacitors help.", "Anlaufende Motoren ziehen ein Vielfaches ihres Laufstroms: Die Spannung bricht ein und der Mikrocontroller startet vielleicht neu. Getrennte Versorgungen oder große Kondensatoren helfen."),
                        l("Measure the battery with a divider and an ADC, and stop before the cells drop below 3.0 V each.", "Miss den Akku mit Teiler und ADC und hör auf, bevor die Zellen unter je 3,0 V fallen."),
                    ],
                },
            ],
            takeaways: [
                l("LiPo cell: 3.7 V nominal, 4.2 V full, 3.0 V empty.", "LiPo-Zelle: 3,7 V nominal, 4,2 V voll, 3,0 V leer."),
                l("Runtime ≈ capacity · usable share / current.", "Laufzeit ≈ Kapazität · nutzbarer Anteil / Strom."),
                l("Everything that talks shares one ground.", "Alles, was miteinander spricht, teilt eine Masse."),
            ],
        },
        {
            kind: "exercise",
            id: "battery-runtime",
            title: l("How long does the battery last?", "Wie lange hält der Akku?"),
            summary: l("Add up the currents, then budget the capacity.", "Ströme addieren, dann die Kapazität einteilen."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Your line-following robot has two drive motors drawing 0.8 A each while driving, plus 0.4 A for the microcontroller, sensors and LEDs. It runs on a 2200 mAh LiPo pack. You plan to use 80 % of the capacity.",
                    "Dein Linienfolger hat zwei Antriebsmotoren, die beim Fahren je 0,8 A ziehen, dazu 0,4 A für Mikrocontroller, Sensoren und LEDs. Er läuft mit einem 2200-mAh-LiPo. Du willst 80 % der Kapazität nutzen.",
                ),
                given: [
                    { label: l("Motors", "Motoren"), value: value("2 × 0.8 A", "2 × 0,8 A") },
                    { label: l("Electronics", "Elektronik"), value: value("0.4 A", "0,4 A") },
                    { label: l("Battery", "Akku"), value: percentage("2200 mAh, 80 %") },
                ],
                calculator: true,
                parts: [
                    { id: "total", prompt: l("Total current while driving?", "Gesamtstrom beim Fahren?"), answer: 2, tolerance: 0.01, unit: "A" },
                    {
                        id: "minutes",
                        prompt: l("Driving time with 80 % of the capacity?", "Fahrzeit mit 80 % der Kapazität?"),
                        answer: 52.8,
                        tolerance: 0.8,
                        unit: "min",
                        hint: l("2.2 Ah · 0.8 / 2 A gives hours; multiply by 60.", "2,2 Ah · 0,8 / 2 A ergibt Stunden; mal 60."),
                    },
                    {
                        id: "power",
                        prompt: l("Power drawn at the nominal 11.1 V of the pack?", "Aufgenommene Leistung bei den nominalen 11,1 V des Packs?"),
                        answer: 22.2,
                        tolerance: 0.2,
                        unit: "W",
                    },
                ],
                explain: l(
                    "0.8 + 0.8 + 0.4 = 2.0 A. 2.2 Ah · 0.8 / 2.0 A = 0.88 h = 52.8 min. P = 11.1 V · 2 A = 22.2 W. Real runtimes are shorter: motors draw more when they start, climb or get blocked.",
                    "0,8 + 0,8 + 0,4 = 2,0 A. 2,2 Ah · 0,8 / 2,0 A = 0,88 h = 52,8 min. P = 11,1 V · 2 A = 22,2 W. Echte Laufzeiten sind kürzer: Motoren ziehen beim Anfahren, Bergauf oder Blockieren mehr.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "parts-match",
            title: l("Which part does what?", "Welches Bauteil macht was?"),
            summary: l("Match six components to their job.", "Ordne sechs Bauteile ihrer Aufgabe zu."),
            exercise: {
                kind: "match",
                prompt: l("Match each component to the job it does in a robot.", "Ordne jedes Bauteil der Aufgabe zu, die es im Roboter erfüllt."),
                pairs: [
                    { id: "resistor", left: l("Resistor", "Widerstand"), right: l("Limits the current through an LED", "Begrenzt den Strom durch eine LED") },
                    { id: "flyback", left: l("Flyback diode", "Freilaufdiode"), right: l("Catches the spike when a motor is switched off", "Fängt die Spitze beim Abschalten eines Motors ab") },
                    { id: "mosfet", left: same("MOSFET"), right: l("Lets a 3.3 V pin switch amperes", "Lässt einen 3,3-V-Pin Ampere schalten") },
                    { id: "hbridge", left: l("H-bridge driver", "H-Brücken-Treiber"), right: l("Runs a DC motor in both directions", "Betreibt einen Gleichstrommotor in beide Richtungen") },
                    { id: "regulator", left: l("Buck converter", "Abwärtswandler"), right: l("Makes 5 V from the 12 V battery efficiently", "Macht effizient 5 V aus dem 12-V-Akku") },
                    { id: "encoder", left: l("Encoder", "Encoder"), right: l("Counts how far a wheel has turned", "Zählt, wie weit sich ein Rad gedreht hat") },
                ],
                explain: l(
                    "Resistors set currents, diodes guard against spikes, MOSFETs and H-bridges let tiny signals command big currents, regulators make the voltages, encoders report motion back.",
                    "Widerstände legen Ströme fest, Dioden schützen vor Spitzen, MOSFETs und H-Brücken lassen kleine Signale große Ströme steuern, Regler machen die Spannungen, Encoder melden Bewegung zurück.",
                ),
            },
        },
        {
            kind: "quiz",
            id: "electronics-quiz",
            title: l("Electronics check", "Elektronik-Check"),
            summary: l("Eight questions across the whole course.", "Acht Fragen quer durch den Kurs."),
            questions: [
                {
                    id: "led-no-resistor",
                    prompt: l("What happens to an LED connected straight to 5 V without a resistor?", "Was passiert mit einer LED, die ohne Widerstand direkt an 5 V hängt?"),
                    choices: [
                        { text: l("It glows normally, LEDs regulate themselves", "Sie leuchtet normal, LEDs regeln sich selbst") },
                        { text: l("A far too large current flows and destroys it", "Es fließt ein viel zu großer Strom und zerstört sie"), correct: true },
                        { text: l("Nothing, 5 V is below its forward voltage", "Nichts, 5 V liegen unter ihrer Durchlassspannung") },
                    ],
                    explain: l("Above its forward voltage, an LED's current rises steeply. Only the series resistor limits it.", "Über der Durchlassspannung steigt der Strom einer LED steil an. Nur der Vorwiderstand begrenzt ihn."),
                },
                {
                    id: "divider-out",
                    prompt: l("Vin = 9 V, R1 = 2 kΩ, R2 = 1 kΩ. What is Vout?", "Vin = 9 V, R1 = 2 kΩ, R2 = 1 kΩ. Wie groß ist Vout?"),
                    choices: [
                        { text: l("3 V", "3 V"), correct: true },
                        { text: l("6 V", "6 V"), why: l("That is the voltage across R1.", "Das ist die Spannung an R1.") },
                        { text: value("4.5 V", "4,5 V") },
                        { text: l("1 V", "1 V") },
                    ],
                    explain: l("9 · 1 / (2 + 1) = 3 V. The output is across R2, the resistor to ground.", "9 · 1 / (2 + 1) = 3 V. Der Ausgang liegt über R2, dem Widerstand nach Masse."),
                },
                {
                    id: "pull-up",
                    prompt: l("Why does a button input need a pull-up (or pull-down) resistor?", "Warum braucht ein Taster-Eingang einen Pull-up- (oder Pull-down-)Widerstand?"),
                    choices: [
                        { text: l("To limit the current through the button", "Um den Strom durch den Taster zu begrenzen") },
                        { text: l("So the pin has a defined state while the button is open", "Damit der Pin bei offenem Taster einen festen Zustand hat"), correct: true },
                        { text: l("To debounce the contact", "Um den Kontakt zu entprellen") },
                    ],
                    explain: l("An unconnected input floats and reads random values. The resistor sets the idle level.", "Ein unbeschalteter Eingang schwebt und liest Zufallswerte. Der Widerstand legt den Ruhepegel fest."),
                },
                {
                    id: "pwm-avg",
                    prompt: l("A 12 V motor supply runs at 25 % PWM duty cycle. What average voltage does the motor see?", "Eine 12-V-Motorversorgung läuft mit 25 % Tastgrad. Welche mittlere Spannung sieht der Motor?"),
                    choices: [{ text: l("3 V", "3 V"), correct: true }, { text: l("9 V", "9 V") }, { text: l("12 V, PWM does not change the voltage", "12 V, PWM ändert die Spannung nicht") }],
                    explain: l("0.25 · 12 V = 3 V on average.", "0,25 · 12 V = 3 V im Mittel."),
                },
                {
                    id: "adc-bits",
                    prompt: l("How many different values can a 12-bit ADC report?", "Wie viele verschiedene Werte kann ein 12-Bit-ADC melden?"),
                    choices: [{ text: l("12", "12") }, { text: l("1024", "1024") }, { text: l("4096", "4096"), correct: true }, { text: l("65536", "65536") }],
                    explain: l("2¹² = 4096 values, from 0 to 4095.", "2¹² = 4096 Werte, von 0 bis 4095."),
                },
                {
                    id: "shoot-through",
                    prompt: l("In an H-bridge, which combination must never happen?", "Welche Kombination darf in einer H-Brücke nie vorkommen?"),
                    choices: [
                        { text: l("Both low switches on", "Beide unteren Schalter an"), why: l("That brakes the motor; it is allowed.", "Das bremst den Motor; das ist erlaubt.") },
                        { text: l("High and low switch of the same side on", "Oberer und unterer Schalter derselben Seite an"), correct: true },
                        { text: l("All switches off", "Alle Schalter aus") },
                    ],
                    explain: l("High and low on one side connect the supply straight to ground: shoot-through, a short circuit.", "Oben und unten auf einer Seite verbinden die Versorgung direkt mit Masse: Shoot-through, ein Kurzschluss."),
                },
                {
                    id: "ground",
                    prompt: l("Motors run on their own battery, the microcontroller on USB. The driver ignores the pins. What is most likely missing?", "Motoren laufen am eigenen Akku, der Mikrocontroller an USB. Der Treiber ignoriert die Pins. Was fehlt am wahrscheinlichsten?"),
                    choices: [
                        { text: l("A connection between the two grounds", "Eine Verbindung zwischen den beiden Massen"), correct: true },
                        { text: l("A bigger battery", "Ein größerer Akku") },
                        { text: l("A pull-up on every pin", "Ein Pull-up an jedem Pin") },
                    ],
                    explain: l("A signal is a voltage relative to ground. Without a common ground the driver cannot tell HIGH from LOW.", "Ein Signal ist eine Spannung gegenüber Masse. Ohne gemeinsame Masse kann der Treiber HIGH und LOW nicht unterscheiden."),
                },
                {
                    id: "sensors-proprio",
                    prompt: l("Which of these sensors are proprioceptive (they measure the robot itself)?", "Welche dieser Sensoren sind propriozeptiv (sie messen den Roboter selbst)?"),
                    multiple: true,
                    choices: [
                        { text: l("Wheel encoder", "Rad-Encoder"), correct: true },
                        { text: l("Battery voltage measurement", "Akkuspannungsmessung"), correct: true },
                        { text: l("Ultrasonic distance sensor", "Ultraschall-Abstandssensor") },
                        { text: l("Camera", "Kamera") },
                    ],
                    explain: l("Encoders and the battery measure the robot's own state; distance sensors and cameras look outward.", "Encoder und Akku messen den eigenen Zustand; Abstandssensoren und Kameras schauen nach außen."),
                },
            ],
        },
    ],
    exam: [
        {
            id: "ex-ohm-current",
            prompt: l("12 V across 480 Ω. What current flows?", "12 V an 480 Ω. Welcher Strom fließt?"),
            choices: [{ text: same("25 mA"), correct: true }, { text: same("40 mA") }, { text: value("2.5 A", "2,5 A") }, { text: value("5.76 A", "5,76 A") }],
            explain: value("12 / 480 = 0.025 A = 25 mA.", "12 / 480 = 0,025 A = 25 mA."),
        },
        {
            id: "ex-power",
            prompt: l("A resistor carries 0.1 A at 10 V across it. How much power does it turn into heat?", "Ein Widerstand führt 0,1 A bei 10 V. Wie viel Leistung wird zu Wärme?"),
            choices: [{ text: l("1 W", "1 W"), correct: true }, { text: value("0.01 W", "0,01 W") }, { text: l("100 W", "100 W") }],
            explain: l("P = U · I = 10 · 0.1 = 1 W. A small 1/4 W resistor would burn up.", "P = U · I = 10 · 0,1 = 1 W. Ein kleiner 1/4-W-Widerstand würde verbrennen."),
        },
        {
            id: "ex-series",
            prompt: l("330 Ω and 470 Ω in series. Total resistance?", "330 Ω und 470 Ω in Reihe. Gesamtwiderstand?"),
            choices: [{ text: l("800 Ω", "800 Ω"), correct: true }, { text: l("194 Ω", "194 Ω") }, { text: l("140 Ω", "140 Ω") }],
            explain: l("In series the resistances add.", "In Reihe addieren sich die Widerstände."),
        },
        {
            id: "ex-parallel",
            prompt: l("Two 10 kΩ resistors in parallel. Total resistance?", "Zwei 10-kΩ-Widerstände parallel. Gesamtwiderstand?"),
            choices: [{ text: same("5 kΩ"), correct: true }, { text: same("20 kΩ") }, { text: same("10 kΩ") }],
            explain: l("Two equal resistors in parallel give half the value.", "Zwei gleiche Widerstände parallel ergeben den halben Wert."),
        },
        {
            id: "ex-divider-design",
            prompt: l("You want half of the input voltage at a divider's output. Which pair works?", "Du willst am Ausgang eines Teilers die halbe Eingangsspannung. Welches Paar passt?"),
            choices: [
                { text: value("R1 = R2 = 4.7 kΩ", "R1 = R2 = 4,7 kΩ"), correct: true },
                { text: same("R1 = 1 kΩ, R2 = 2 kΩ") },
                { text: same("R1 = 2 kΩ, R2 = 1 kΩ") },
            ],
            explain: l("Equal resistors split the voltage in half.", "Gleiche Widerstände teilen die Spannung in der Mitte."),
        },
        {
            id: "ex-led-resistor",
            prompt: l("A blue LED (Uf = 3.0 V) at 15 mA from 5 V. Which resistor do you use?", "Eine blaue LED (Uf = 3,0 V) mit 15 mA an 5 V. Welchen Widerstand nimmst du?"),
            choices: [{ text: l("About 133 Ω, so 150 Ω from E12", "Etwa 133 Ω, also 150 Ω aus E12"), correct: true }, { text: l("330 Ω", "330 Ω") }, { text: l("20 Ω", "20 Ω") }],
            explain: l("(5 − 3) / 0.015 = 133 Ω; round up to the next E12 value, 150 Ω.", "(5 − 3) / 0,015 = 133 Ω; aufgerundet auf den nächsten E12-Wert: 150 Ω."),
        },
        {
            id: "ex-capacitor-tau",
            prompt: l("A 10 kΩ resistor charges a 100 µF capacitor. What is the time constant?", "Ein 10-kΩ-Widerstand lädt einen 100-µF-Kondensator. Wie groß ist die Zeitkonstante?"),
            choices: [{ text: same("1 s"), correct: true }, { text: same("10 s") }, { text: value("0.1 s", "0,1 s") }, { text: same("1 ms") }],
            explain: value("τ = R · C = 10 000 Ω · 0.0001 F = 1 s.", "τ = R · C = 10 000 Ω · 0,0001 F = 1 s."),
        },
        {
            id: "ex-rc-filter",
            prompt: l("A sensor signal carries fast noise. What helps?", "Ein Sensorsignal ist von schnellem Rauschen überlagert. Was hilft?"),
            choices: [
                { text: l("A resistor in the line and a capacitor from its end to ground", "Ein Widerstand in der Leitung und ein Kondensator von ihrem Ende nach Masse"), correct: true },
                { text: l("A capacitor in series with the signal line", "Ein Kondensator in Reihe in der Signalleitung"), why: l("That blocks the slow signal and lets the fast noise through.", "Das sperrt das langsame Signal und lässt das schnelle Rauschen durch.") },
                { text: l("A diode across the sensor", "Eine Diode parallel zum Sensor") },
            ],
            explain: l("This RC low-pass lets slow changes through and swallows fast ones.", "Dieser RC-Tiefpass lässt langsame Änderungen durch und schluckt schnelle."),
        },
        {
            id: "ex-decoupling",
            prompt: l("Why is a 100 nF capacitor placed right next to a chip's supply pins?", "Warum sitzt ein 100-nF-Kondensator direkt neben den Versorgungspins eines Chips?"),
            choices: [
                { text: l("It delivers the chip's short bursts of current from close by", "Er liefert die kurzen Stromstöße des Chips aus nächster Nähe"), correct: true },
                { text: l("It limits the chip's current", "Er begrenzt den Strom des Chips") },
                { text: l("It protects against a battery plugged in backwards", "Er schützt vor einem falsch herum eingesteckten Akku") },
                { text: l("It makes 3.3 V out of 5 V", "Er macht aus 5 V 3,3 V") },
            ],
            explain: l("The long wires to the battery are too slow for such bursts; the capacitor next door is not.", "Die langen Leitungen zum Akku sind für solche Stöße zu träge, der Kondensator nebenan nicht."),
        },
        {
            id: "ex-flyback",
            prompt: l("Why does a relay coil or motor get a diode across it?", "Warum bekommt eine Relaisspule oder ein Motor eine Diode parallel?"),
            choices: [
                { text: l("To catch the voltage spike when it is switched off", "Um die Spannungsspitze beim Abschalten abzufangen"), correct: true },
                { text: l("To make it run in one direction only", "Damit er nur in eine Richtung läuft") },
                { text: l("To show that it is on", "Um anzuzeigen, dass er an ist") },
            ],
            explain: l("A coil keeps its current flowing when switched off; the diode gives that current a safe path.", "Eine Spule hält ihren Strom beim Abschalten aufrecht; die Diode gibt ihm einen sicheren Weg."),
        },
        {
            id: "ex-3v3-pin",
            prompt: l("A 5 V sensor output goes straight into an ESP32 pin. What is the problem?", "Ein 5-V-Sensorausgang geht direkt an einen ESP32-Pin. Was ist das Problem?"),
            choices: [
                { text: l("ESP32 pins are 3.3 V parts and are not 5 V tolerant", "ESP32-Pins sind 3,3-V-Bauteile und nicht 5-V-fest"), correct: true },
                { text: l("None, a pin accepts any voltage", "Keins, ein Pin nimmt jede Spannung") },
                { text: l("The sensor will read too little", "Der Sensor misst zu wenig") },
            ],
            explain: l("Use a divider or a level shifter between 5 V signals and 3.3 V inputs.", "Nutze einen Teiler oder Pegelwandler zwischen 5-V-Signalen und 3,3-V-Eingängen."),
        },
        {
            id: "ex-debounce",
            prompt: l("A bumper switch triggers three reversals for one bump. What fixes it?", "Ein Bumper löst bei einem Stoß dreimal Zurücksetzen aus. Was hilft?"),
            choices: [
                { text: l("Debouncing: accept a new state only once it is stable", "Entprellen: neuen Zustand erst übernehmen, wenn er stabil ist"), correct: true },
                { text: l("A larger pull-up resistor", "Ein größerer Pull-up-Widerstand") },
                { text: l("A faster microcontroller", "Ein schnellerer Mikrocontroller") },
            ],
            explain: l("The contact bounces for milliseconds. Debounce it in software or with an RC filter.", "Der Kontakt prellt Millisekunden lang. Entprelle in Software oder mit RC-Glied."),
        },
        {
            id: "ex-adc-value",
            prompt: l("10-bit ADC, 5 V reference, input 2.5 V. Which value?", "10-Bit-ADC, 5 V Referenz, Eingang 2,5 V. Welcher Wert?"),
            choices: [{ text: l("512", "512"), correct: true }, { text: l("250", "250") }, { text: l("1023", "1023") }],
            explain: l("Half the reference is half of 1024.", "Die halbe Referenz ist die Hälfte von 1024."),
        },
        {
            id: "ex-servo",
            prompt: l("How does a hobby servo learn its target angle?", "Woran erkennt ein Modellbau-Servo seinen Zielwinkel?"),
            choices: [
                { text: l("From the width of a pulse repeated every 20 ms", "An der Breite eines Pulses, der alle 20 ms wiederholt wird"), correct: true },
                { text: l("From the supply voltage", "An der Versorgungsspannung") },
                { text: l("From the number of pulses", "An der Anzahl der Pulse") },
            ],
            explain: l("About 1 ms means one end position, about 2 ms the other.", "Etwa 1 ms heißt die eine Endlage, etwa 2 ms die andere."),
        },
        {
            id: "ex-ultrasonic",
            prompt: l("An echo returns after 2 ms (sound: 343 m/s). How far away is the object?", "Ein Echo kommt nach 2 ms zurück (Schall: 343 m/s). Wie weit ist das Objekt weg?"),
            choices: [{ text: l("About 34 cm", "Etwa 34 cm"), correct: true }, { text: l("About 69 cm", "Etwa 69 cm"), why: l("That forgets the way back.", "Da fehlt der Rückweg.") }, { text: l("About 3.4 cm", "Etwa 3,4 cm") }],
            explain: value("343 · 0.002 / 2 = 0.343 m.", "343 · 0,002 / 2 = 0,343 m."),
        },
        {
            id: "ex-stepper",
            prompt: l("Which motor moves in exact steps without a position sensor?", "Welcher Motor bewegt sich ohne Lagesensor in genauen Schritten?"),
            choices: [{ text: l("Stepper motor", "Schrittmotor"), correct: true }, { text: l("Brushed DC motor", "Bürsten-Gleichstrommotor") }, { text: l("Brushless motor", "Bürstenloser Motor") }],
            explain: l("A stepper advances by a fixed angle per pulse, as long as it is not overloaded.", "Ein Schrittmotor dreht pro Puls um einen festen Winkel weiter, solange er nicht überlastet wird."),
        },
        {
            id: "ex-lipo",
            prompt: l("A \"3S\" LiPo pack is fully charged. Which voltage do you measure?", "Ein \"3S\"-LiPo-Pack ist voll geladen. Welche Spannung misst du?"),
            choices: [{ text: value("12.6 V", "12,6 V"), correct: true }, { text: value("11.1 V", "11,1 V"), why: l("That is the nominal voltage.", "Das ist die Nennspannung.") }, { text: l("9 V", "9 V") }],
            explain: l("Three cells at 4.2 V each.", "Drei Zellen zu je 4,2 V."),
        },
        {
            id: "ex-runtime",
            prompt: l("A 5000 mAh battery, 2.5 A load, all of the capacity used. Runtime?", "Akku mit 5000 mAh, 2,5 A Last, ganze Kapazität genutzt. Laufzeit?"),
            choices: [{ text: l("2 hours", "2 Stunden"), correct: true }, { text: l("12.5 hours", "12,5 Stunden") }, { text: l("0.5 hours", "0,5 Stunden") }],
            explain: value("5 Ah / 2.5 A = 2 h.", "5 Ah / 2,5 A = 2 h."),
        },
        {
            id: "ex-linear-reg",
            prompt: l("A linear regulator makes 5 V from 12 V at 0.5 A. How much heat does it produce?", "Ein Linearregler macht aus 12 V 5 V bei 0,5 A. Wie viel Wärme entsteht?"),
            choices: [{ text: value("3.5 W", "3,5 W"), correct: true }, { text: value("2.5 W", "2,5 W") }, { text: l("6 W", "6 W") }],
            explain: l("(12 − 5) · 0.5 = 3.5 W: a buck converter would waste far less.", "(12 − 5) · 0,5 = 3,5 W: Ein Abwärtswandler würde viel weniger verschwenden."),
        },
        {
            id: "ex-mosfet",
            prompt: l("What lets a 3.3 V pin switch a 2 A motor?", "Womit schaltet ein 3,3-V-Pin einen 2-A-Motor?"),
            choices: [{ text: l("A logic-level MOSFET or a motor driver", "Mit einem Logic-Level-MOSFET oder Motortreiber"), correct: true }, { text: l("A bigger resistor", "Mit einem größeren Widerstand") }, { text: l("Directly, with PWM", "Direkt, mit PWM") }],
            explain: l("The pin only controls the gate; the current flows from the battery through the transistor.", "Der Pin steuert nur das Gate; der Strom fließt vom Akku durch den Transistor."),
        },
    ],
};

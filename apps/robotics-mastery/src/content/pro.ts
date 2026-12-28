import { DEFAULT_IMU } from "~/lib/robotics";

import { l, percentage, same, value } from "./l";
import type { CourseContent } from "./types";

/**
 * Pro: making robots move well. Feedback control and PID tuning on a simulated motor, the Jacobian,
 * trajectory profiles, torque and gearing, sensor fusion, localisation and planning.
 */
export const PRO: CourseContent = {
    id: "pro",
    tier: "pro",
    title: l("Control, dynamics, planning", "Regelung, Dynamik, Planung"),
    description: l(
        "Feedback control and PID tuning on a simulated motor, velocity kinematics, motion profiles, torque and gearing, sensor fusion, localisation and path planning.",
        "Regelung und PID-Tuning an einem simulierten Motor, Geschwindigkeitskinematik, Bewegungsprofile, Drehmoment und Getriebe, Sensorfusion, Lokalisierung und Pfadplanung.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "feedback-control",
            title: l("Feedback: measure, compare, correct", "Regelung: messen, vergleichen, korrigieren"),
            summary: l("Why robots need closed loops.", "Warum Roboter geschlossene Regelkreise brauchen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Tell a motor \"50 % power for 2 seconds\" and the arm ends up somewhere different every time: the battery is fuller or emptier, the load heavier, the gearbox colder. That is **open-loop** control. It only works when nothing changes.",
                        "Sag einem Motor \"50 % Leistung für 2 Sekunden\", und der Arm landet jedes Mal woanders: Der Akku ist voller oder leerer, die Last schwerer, das Getriebe kälter. Das ist **Steuerung** (offener Kreis). Sie funktioniert nur, wenn sich nichts ändert.",
                    ),
                },
                {
                    type: "p",
                    text: l(
                        "**Closed-loop** control measures where the robot actually is, compares it with where it should be, and corrects. The difference is the **error** e = setpoint − measurement. The controller turns the error into a motor command, many times per second.",
                        "**Regelung** (geschlossener Kreis) misst, wo der Roboter wirklich ist, vergleicht das mit dem Soll und korrigiert. Die Differenz ist der **Fehler** e = Sollwert − Messwert. Der Regler macht aus dem Fehler einen Motorbefehl, viele Male pro Sekunde.",
                    ),
                },
                {
                    type: "loop",
                    chain: [l("setpoint", "Sollwert"), l("controller", "Regler", "the part of a control loop that computes the command"), l("motor", "Motor"), l("robot", "Roboter"), l("sensor", "Sensor")],
                    note: l("The loop: the sensor's value is subtracted from the setpoint.", "Der Kreis: Der Sensorwert wird vom Sollwert abgezogen."),
                },
                {
                    type: "table",
                    head: [l("Term", "Begriff", "word to learn, table heading"), l("Meaning", "Bedeutung")],
                    rows: [
                        [l("Setpoint", "Sollwert"), l("Where it should be", "Wo es sein soll")],
                        [l("Plant", "Strecke", "control engineering: the system that is controlled"), l("What is controlled: motor, arm, robot", "Was geregelt wird: Motor, Arm, Roboter")],
                        [l("Rise time", "Anstiegszeit"), l("Time to reach 90 % of the setpoint", "Zeit bis 90 % des Sollwerts")],
                        [l("Overshoot", "Überschwingen"), l("How far it shoots past the setpoint, in %", "Wie weit es über den Sollwert hinausschießt, in %")],
                        [l("Settling time", "Einschwingzeit"), l("Time until it stays within ±5 %", "Zeit, bis es innerhalb ±5 % bleibt")],
                        [l("Steady-state error", "Bleibende Regelabweichung"), l("What is left of the error at the end", "Was am Ende vom Fehler übrig bleibt")],
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "Feedback is everywhere: a thermostat, cruise control, your hand reaching for a cup. In robots, loops are often stacked: a fast current loop inside a velocity loop inside a position loop.",
                        "Regelkreise sind überall: Thermostat, Tempomat, deine Hand, die nach einer Tasse greift. In Robotern sind sie oft geschachtelt: ein schneller Stromregler in einem Geschwindigkeitsregler in einem Positionsregler.",
                    ),
                },
            ],
            takeaways: [
                l("Open loop guesses; closed loop measures and corrects.", "Steuerung rät; Regelung misst und korrigiert."),
                l("Error e = setpoint − measurement.", "Fehler e = Sollwert − Messwert."),
                l("Judge a response by rise time, overshoot, settling time and steady-state error.", "Bewerte eine Antwort nach Anstiegszeit, Überschwingen, Einschwingzeit und bleibender Abweichung."),
            ],
        },
        {
            kind: "lesson",
            id: "pid-explained",
            title: l("PID: present, past and future", "PID: Gegenwart, Vergangenheit und Zukunft"),
            summary: l("Three terms, three jobs.", "Drei Terme, drei Aufgaben."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "The PID controller is the workhorse of robotics. Its command is the sum of three terms, each looking at the error differently:",
                        "Der PID-Regler ist das Arbeitspferd der Robotik. Sein Befehl ist die Summe dreier Terme, die den Fehler jeweils anders betrachten:",
                    ),
                },
                { type: "formula", tex: "u = Kp·e + Ki·∫e dt + Kd·de/dt" },
                {
                    type: "table",
                    head: [l("Term", "Term", "the P, I or D part of the controller, table heading"), l("Looks at", "Schaut auf", "which side of the error the term looks at, table heading"), l("Effect", "Wirkung"), l("Too much", "Zu viel", "what happens when the term is too large, table heading")],
                    rows: [
                        [l("P", "P"), l("The error now", "Den Fehler jetzt"), l("Pushes towards the setpoint; faster with more Kp", "Drückt zum Sollwert; schneller mit mehr Kp"), l("Overshoot, oscillation", "Überschwingen, Schwingen")],
                        [l("I", "I"), l("The error summed up over time", "Den aufsummierten Fehler"), l("Removes the steady-state error against a constant load", "Beseitigt die bleibende Abweichung gegen eine konstante Last"), l("Slow overshoot, windup (the sum grows far too big)", "Langsames Überschwingen, Windup (die Summe wird viel zu groß)")],
                        [l("D", "D"), l("How fast the error changes", "Wie schnell sich der Fehler ändert"), l("Brakes before arriving: damping", "Bremst vor dem Ankommen: Dämpfung"), l("Amplifies sensor noise", "Verstärkt Sensorrauschen")],
                    ],
                },
                { type: "demo", demo: "pid", caption: l("The simulated motor moves a mass with friction. Switch the load on and watch P alone fall short.", "Der simulierte Motor bewegt eine Masse mit Reibung. Schalte die Last ein und sieh, wie P allein zu kurz bleibt.") },
                {
                    type: "list",
                    items: [
                        l("**Why P alone leaves an error under load**: to hold against a force F, the motor needs u = F. With P only that means e = F / Kp, never zero.", "**Warum P allein unter Last einen Fehler lässt**: Um gegen eine Kraft F zu halten, braucht der Motor u = F. Mit nur P heißt das e = F / Kp, nie null."),
                        l("**The I term** keeps growing while any error remains, until it supplies that force on its own.", "**Der I-Anteil** wächst weiter, solange ein Fehler bleibt, bis er diese Kraft allein liefert."),
                        l("**The D term** reacts to speed, so it damps the swing before the overshoot happens.", "**Der D-Anteil** reagiert auf Geschwindigkeit und dämpft den Schwung, bevor das Überschwingen passiert."),
                    ],
                },
                { type: "links", items: [{ label: "Wikipedia: PID controller", href: "https://en.wikipedia.org/wiki/Proportional%E2%80%93integral%E2%80%93derivative_controller" }] },
            ],
            takeaways: [
                same("u = Kp·e + Ki·∫e + Kd·de/dt."),
                l("P drives, I removes the remaining error, D damps.", "P treibt, I beseitigt den Restfehler, D dämpft."),
                l("Under a constant load, P alone always leaves an error.", "Unter konstanter Last lässt P allein immer einen Fehler."),
            ],
        },
        {
            kind: "exercise",
            id: "tune-p",
            title: l("Tune a P controller", "Einen P-Regler einstellen"),
            summary: l("Fast enough, but no big overshoot.", "Schnell genug, aber ohne großes Überschwingen."),
            exercise: {
                kind: "pid",
                scenario: l(
                    "A conveyor slide with a lot of friction has to move 1 m. Right now it creeps there. Raise Kp until it reaches 90 % within 1 s, but without overshooting more than 10 %.",
                    "Ein Förderschlitten mit viel Reibung soll 1 m fahren. Gerade kriecht er dorthin. Erhöhe Kp, bis er 90 % innerhalb 1 s erreicht, aber ohne mehr als 10 % Überschwingen.",
                ),
                plant: { mass: 1, friction: 4, load: 0, maxForce: 20 },
                setpoint: 1,
                duration: 5,
                terms: ["kp"],
                start: { kp: 2, ki: 0, kd: 0 },
                criteria: { rise: 1, overshoot: 10 },
                reference: { kp: 9, ki: 0, kd: 0 },
                explain: l(
                    "Somewhere around Kp = 8 to 11 both criteria hold. Lower is too slow, higher overshoots. Here the friction itself damps the motion, so P alone is enough. That is often true for slow, geared joints.",
                    "Etwa bei Kp = 8 bis 11 gelten beide Kriterien. Darunter zu langsam, darüber schießt es über. Hier dämpft die Reibung selbst die Bewegung, deshalb reicht P allein. Bei langsamen Gelenken mit Getriebe ist das oft so.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "tune-pd",
            title: l("Add damping with D", "Mit D Dämpfung hinzufügen"),
            summary: l("A slippery axis oscillates. Calm it down.", "Eine leichtgängige Achse schwingt. Beruhige sie."),
            exercise: {
                kind: "pid",
                scenario: l(
                    "This axis runs on smooth bearings with hardly any friction. With Kp = 20 it shoots far past the target and rings. Keep Kp and add Kd until the overshoot stays below 5 % and it settles within 1 s.",
                    "Diese Achse läuft auf glatten Lagern mit kaum Reibung. Mit Kp = 20 schießt sie weit übers Ziel und schwingt nach. Lass Kp und gib Kd dazu, bis das Überschwingen unter 5 % bleibt und sie innerhalb 1 s einschwingt.",
                ),
                plant: { mass: 1, friction: 0.5, load: 0, maxForce: 20 },
                setpoint: 1,
                duration: 5,
                terms: ["kp", "kd"],
                start: { kp: 20, ki: 0, kd: 0 },
                criteria: { overshoot: 5, settling: 1 },
                reference: { kp: 20, ki: 0, kd: 6 },
                explain: l(
                    "Kd around 6 to 8 does it. The D term pushes against the velocity, like a shock absorber. Too much Kd makes the response sluggish again; on a real robot it also amplifies encoder noise, so D is often filtered.",
                    "Kd etwa 6 bis 8 schafft es. Der D-Anteil drückt gegen die Geschwindigkeit, wie ein Stoßdämpfer. Zu viel Kd macht die Antwort wieder träge; am echten Roboter verstärkt es außerdem Encoder-Rauschen, deshalb wird D oft gefiltert.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "tune-pid-load",
            title: l("Hold against gravity", "Gegen die Schwerkraft halten"),
            summary: l("A constant load: now you need I.", "Eine konstante Last: Jetzt brauchst du I."),
            exercise: {
                kind: "pid",
                scenario: l(
                    "Now the axis lifts a weight: a constant 5 N pulls against the motor. Your PD tuning stops short of the target. Add Ki (and adjust the others if needed): overshoot ≤ 5 %, settled within 1.5 s, and a final error of at most 0.01 m.",
                    "Jetzt hebt die Achse ein Gewicht: Konstante 5 N ziehen gegen den Motor. Dein PD-Tuning bleibt vor dem Ziel stehen. Gib Ki dazu (und passe die anderen bei Bedarf an): Überschwingen ≤ 5 %, eingeschwungen innerhalb 1,5 s und am Ende höchstens 0,01 m Fehler.",
                ),
                plant: { mass: 1, friction: 0.5, load: 5, maxForce: 20 },
                setpoint: 1,
                duration: 5,
                terms: ["kp", "ki", "kd"],
                start: { kp: 20, ki: 0, kd: 6 },
                criteria: { overshoot: 5, settling: 1.5, steadyError: 0.01 },
                reference: { kp: 25, ki: 15, kd: 8 },
                explain: l(
                    "Without I the error stays at 5 N / Kp = 0.25 m. A moderate Ki (about 10 to 14 with Kp = 20 and Kd = 6, a bit more with stronger P and D) builds up exactly the 5 N the motor needs. Too much Ki and it overshoots slowly and badly: the integral keeps pushing after the target is reached. This simulation stops integrating while the motor is at its limit (anti-windup), as good controllers do.",
                    "Ohne I bleibt der Fehler bei 5 N / Kp = 0,25 m. Ein mäßiges Ki (etwa 10 bis 14 bei Kp = 20 und Kd = 6, mit stärkerem P und D etwas mehr) baut genau die 5 N auf, die der Motor braucht. Zu viel Ki und es schießt langsam und kräftig über: Das Integral drückt weiter, auch wenn das Ziel erreicht ist. Diese Simulation hört auf zu integrieren, solange der Motor am Limit ist (Anti-Windup), wie es gute Regler tun.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "pid-in-code",
            title: l("PID in code", "PID im Code"),
            summary: l("A discrete loop, and the three traps.", "Eine diskrete Schleife und die drei Fallen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A microcontroller does not integrate or differentiate continuously. It runs a loop with a fixed time step Δt (1 ms to 20 ms is common) and approximates: the integral becomes a running sum, the derivative a difference.",
                        "Ein Mikrocontroller integriert und differenziert nicht kontinuierlich. Er läuft in einer Schleife mit festem Zeitschritt Δt (1 ms bis 20 ms sind üblich) und nähert an: Das Integral wird eine laufende Summe, die Ableitung eine Differenz.",
                    ),
                },
                {
                    type: "code",
                    label: "Arduino C++",
                    comments: [
                        l("derivative on measurement", "Ableitung der Messung"),
                        l("anti-windup: only integrate when not saturated", "Anti-Windup: nur integrieren, wenn die Ausgabe nicht gesättigt ist"),
                        l("better: a timer interrupt", "besser: ein Timer-Interrupt"),
                    ],
                    code: "const float dt = 0.01;            // 100 Hz\nfloat kp = 20, ki = 10, kd = 6;\nfloat integral = 0, lastPos = 0;\n\nvoid loop() {\n  float pos = readEncoder();\n  float error = setpoint - pos;\n\n  float deriv = -(pos - lastPos) / dt;   // derivative on measurement\n  lastPos = pos;\n\n  float u = kp * error + ki * integral + kd * deriv;\n  float out = constrain(u, -MAX, MAX);\n\n  if (out == u) integral += error * dt;  // anti-windup: only integrate when not saturated\n\n  setMotor(out);\n  delay(dt * 1000);                      // better: a timer interrupt\n}",
                },
                { type: "h", text: l("Three classic traps", "Drei klassische Fallen") },
                {
                    type: "list",
                    items: [
                        l("**Integral windup**: while the motor is saturated, the integral keeps growing and later causes a huge overshoot. Fix: stop integrating while saturated, or clamp the integral.", "**Integral-Windup**: Solange der Motor in der Sättigung ist, wächst das Integral weiter und sorgt später für riesiges Überschwingen. Lösung: in der Sättigung nicht integrieren oder das Integral begrenzen."),
                        l("**Derivative kick**: when the setpoint jumps, de/dt is huge for one step. Fix: differentiate the measurement instead of the error (−d(pos)/dt).", "**Derivative Kick**: Springt der Sollwert, ist de/dt für einen Schritt riesig. Lösung: die Messung statt den Fehler ableiten (−d(pos)/dt)."),
                        l("**Uneven timing**: if Δt jitters, I and D are wrong. Use a timer, or measure Δt each loop.", "**Ungleichmäßiges Timing**: Schwankt Δt, stimmen I und D nicht. Nutze einen Timer oder miss Δt in jeder Runde."),
                    ],
                },
                {
                    type: "callout",
                    tone: "tip",
                    title: l("A tuning recipe", "Ein Tuning-Rezept"),
                    text: l(
                        "Start with Ki = Kd = 0. Raise Kp until it is quick but oscillates a little. Add Kd until the oscillation is gone. Add a small Ki to remove the remaining error. Then fine-tune. (Ziegler–Nichols gives formulas, but this manual way works on most hobby robots.)",
                        "Starte mit Ki = Kd = 0. Erhöhe Kp, bis es schnell ist, aber leicht schwingt. Gib Kd dazu, bis das Schwingen weg ist. Gib ein kleines Ki dazu, um den Restfehler zu beseitigen. Dann feinjustieren. (Ziegler-Nichols liefert Formeln, aber dieser Handweg klappt bei den meisten Hobby-Robotern.)",
                    ),
                },
            ],
            takeaways: [
                l("Integral becomes a sum, derivative a difference, at a fixed Δt.", "Integral wird Summe, Ableitung Differenz, bei festem Δt."),
                l("Anti-windup: do not integrate while saturated.", "Anti-Windup: in der Sättigung nicht integrieren."),
                l("Differentiate the measurement to avoid the derivative kick.", "Leite die Messung ab, um den Derivative Kick zu vermeiden."),
            ],
        },
        {
            kind: "exercise",
            id: "pid-loop-order",
            title: l("One control cycle", "Ein Regelzyklus"),
            summary: l("Order the steps of a PID loop iteration.", "Bring die Schritte eines PID-Durchlaufs in Reihenfolge."),
            exercise: {
                kind: "order",
                prompt: l("Your 100 Hz timer fires. In which order does the loop from the last lesson do these steps?", "Dein 100-Hz-Timer löst aus. In welcher Reihenfolge führt die Schleife aus der letzten Lektion diese Schritte aus?"),
                items: [
                    { id: "read", text: l("Read the encoder position", "Encoder-Position lesen") },
                    { id: "error", text: l("Compute the error: setpoint − position", "Fehler berechnen: Sollwert − Position") },
                    { id: "terms", text: l("Compute P, I and D terms and add them", "P-, I- und D-Anteil berechnen und addieren") },
                    { id: "clamp", text: l("Clamp the command to the motor's limit", "Befehl auf das Motorlimit begrenzen") },
                    { id: "integrate", text: l("Update the integral, unless the output was clamped", "Integral aktualisieren, außer die Ausgabe wurde begrenzt") },
                    { id: "write", text: l("Write the PWM duty cycle to the motor driver", "PWM-Tastgrad an den Motortreiber schreiben") },
                ],
                explain: l(
                    "Measure first, then decide, then act. The integral update comes after clamping so the anti-windup check knows whether the output was saturated.",
                    "Erst messen, dann entscheiden, dann handeln. Das Integral wird nach dem Begrenzen aktualisiert, damit die Anti-Windup-Prüfung weiß, ob die Ausgabe gesättigt war.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "velocity-kinematics",
            title: l("Velocity kinematics: the Jacobian", "Geschwindigkeitskinematik: die Jacobi-Matrix"),
            summary: l("How joint speeds become gripper speed.", "Wie aus Gelenkgeschwindigkeiten Greifergeschwindigkeit wird."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Forward kinematics maps angles to a position. Differentiate it and you get how **joint velocities** map to the **gripper's velocity**. That linear map is the **Jacobian** J: a matrix of partial derivatives.",
                        "Die Vorwärtskinematik bildet Winkel auf eine Position ab. Leite sie ab, und du bekommst, wie **Gelenkgeschwindigkeiten** zur **Greifergeschwindigkeit** werden. Diese lineare Abbildung ist die **Jacobi-Matrix** J: eine Matrix partieller Ableitungen.",
                    ),
                },
                { type: "formula", tex: "ẋ = J(θ) · θ̇\n\nJ = | −L1·sin θ1 − L2·sin(θ1+θ2)   −L2·sin(θ1+θ2) |\n    |  L1·cos θ1 + L2·cos(θ1+θ2)    L2·cos(θ1+θ2) |", note: l("Two-link arm, joint speeds in rad/s. A dot over a letter means its rate of change: θ̇ are the joint speeds, ẋ is the gripper's velocity.", "Zweigelenkarm, Gelenkgeschwindigkeiten in rad/s. Ein Punkt über einem Buchstaben heißt Änderungsrate: θ̇ sind die Gelenkgeschwindigkeiten, ẋ ist die Geschwindigkeit des Greifers.") },
                {
                    type: "list",
                    items: [
                        l("**Column k** of J is the gripper velocity when only joint k turns at 1 rad/s.", "**Spalte k** von J ist die Greifergeschwindigkeit, wenn nur Gelenk k mit 1 rad/s dreht."),
                        l("**Inverse**: to move the gripper at a desired ẋ, solve θ̇ = J⁻¹ · ẋ. That is how a robot moves its tool in a straight line.", "**Inverse**: Um den Greifer mit gewünschtem ẋ zu bewegen, löse θ̇ = J⁻¹ · ẋ. So fährt ein Roboter sein Werkzeug auf einer geraden Linie."),
                        l("**Singularity**: when det J = 0 (for two links: det J = L1·L2·sin θ2, so θ2 = 0° or 180°), the arm cannot move in some direction, and J⁻¹ blows up. (det of a 2×2 matrix [[a, b], [c, d]] is a·d − b·c.)", "**Singularität**: Wenn det J = 0 (bei zwei Gliedern: det J = L1·L2·sin θ2, also θ2 = 0° oder 180°), kann der Arm sich in eine Richtung nicht bewegen, und J⁻¹ explodiert. (det einer 2×2-Matrix [[a, b], [c, d]] ist a·d − b·c.)"),
                        l("**Statics**: the same J tells which joint torques (turning forces) hold a force at the tip: τ = Jᵀ · F.", "**Statik**: Dieselbe J sagt, welche Gelenkmomente (Drehkräfte) eine Kraft an der Spitze halten: τ = Jᵀ · F."),
                    ],
                },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Near a singularity tiny tool motions need huge joint speeds. Industrial controllers slow down or refuse paths that pass close to one. A stretched-out arm is the classic case.",
                        "Nahe einer Singularität brauchen winzige Werkzeugbewegungen riesige Gelenkgeschwindigkeiten. Industriesteuerungen bremsen dort oder lehnen Bahnen ab, die nah vorbeiführen. Ein ausgestreckter Arm ist der klassische Fall.",
                    ),
                },
                { type: "links", items: [{ label: "Modern Robotics, chapter 5: Velocity Kinematics and Statics", href: "https://hades.mech.northwestern.edu/index.php/Modern_Robotics" }] },
            ],
            takeaways: [
                l("ẋ = J · θ̇; θ̇ = J⁻¹ · ẋ for tool-space motion.", "ẋ = J · θ̇; θ̇ = J⁻¹ · ẋ für Bewegung im Werkzeugraum."),
                l("Singular when det J = 0: stretched or folded arm.", "Singulär bei det J = 0: gestreckter oder gefalteter Arm."),
                l("τ = Jᵀ · F gives the torques for a tip force.", "τ = Jᵀ · F liefert die Momente für eine Kraft an der Spitze."),
            ],
        },
        {
            kind: "exercise",
            id: "jacobian-practice",
            title: l("Compute a Jacobian", "Eine Jacobi-Matrix berechnen"),
            summary: l("Entries, a tip velocity and the determinant.", "Einträge, eine Spitzengeschwindigkeit und die Determinante."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Arm with L1 = 2 m, L2 = 1.5 m at θ1 = 30°, θ2 = 60° (so θ1 + θ2 = 90°). Fill in the Jacobian, then use it.",
                    "Arm mit L1 = 2 m, L2 = 1,5 m bei θ1 = 30°, θ2 = 60° (also θ1 + θ2 = 90°). Füll die Jacobi-Matrix aus und benutze sie.",
                ),
                calculator: true,
                parts: [
                    { id: "j11", prompt: same("J₁₁ = −L1·sin θ1 − L2·sin(θ1+θ2)"), answer: -2.5, tolerance: 0.01 },
                    { id: "j12", prompt: same("J₁₂ = −L2·sin(θ1+θ2)"), answer: -1.5, tolerance: 0.01 },
                    { id: "j21", prompt: same("J₂₁ = L1·cos θ1 + L2·cos(θ1+θ2)"), answer: 1.732, tolerance: 0.01 },
                    { id: "j22", prompt: same("J₂₂ = L2·cos(θ1+θ2)"), answer: 0, tolerance: 0.01 },
                    {
                        id: "vx",
                        prompt: l("Only the shoulder turns, at 0.5 rad/s. What is the tip's velocity along x (ẋ)?", "Nur die Schulter dreht sich, mit 0,5 rad/s. Welche Geschwindigkeit hat die Spitze in x-Richtung (ẋ)?"),
                        answer: -1.25,
                        tolerance: 0.01,
                        unit: "m/s",
                        hint: value("ẋ = J₁₁ · 0.5 + J₁₂ · 0.", "ẋ = J₁₁ · 0,5 + J₁₂ · 0."),
                    },
                    { id: "vy", prompt: l("And ẏ?", "Und ẏ?"), answer: 0.866, tolerance: 0.01, unit: "m/s" },
                    {
                        id: "det",
                        prompt: l("det J? (Far from zero means far from a singularity.)", "det J? (Weit weg von null heißt weit weg von einer Singularität.)"),
                        answer: 2.598,
                        tolerance: 0.01,
                    },
                ],
                explain: l(
                    "sin 30° = 0.5, sin 90° = 1, cos 30° = 0.866, cos 90° = 0. So J = [[−2.5, −1.5], [1.732, 0]]. With θ̇ = (0.5, 0): (ẋ, ẏ) = (−1.25, 0.866). det J = (−2.5)(0) − (−1.5)(1.732) = 2.598, which equals L1·L2·sin θ2 = 3·sin 60°.",
                    "sin 30° = 0,5, sin 90° = 1, cos 30° = 0,866, cos 90° = 0. Also J = [[−2,5; −1,5]; [1,732; 0]]. Mit θ̇ = (0,5; 0): (ẋ, ẏ) = (−1,25; 0,866). det J = (−2,5)(0) − (−1,5)(1,732) = 2,598, und das ist genau L1·L2·sin θ2 = 3·sin 60°.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "trajectory-planning",
            title: l("Smooth motion: trajectories", "Sanfte Bewegung: Trajektorien"),
            summary: l("Not just where, but when: speed and acceleration limits.", "Nicht nur wohin, sondern wann: Geschwindigkeits- und Beschleunigungsgrenzen."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Jumping the setpoint straight to the goal makes the controller slam the motor at full power. Real robots follow a **trajectory**: a setpoint that moves smoothly over time, within the motor's speed and acceleration limits.",
                        "Springt der Sollwert direkt ins Ziel, haut der Regler den Motor mit voller Kraft an. Echte Roboter folgen einer **Trajektorie**: einem Sollwert, der sich sanft über die Zeit bewegt, innerhalb der Geschwindigkeits- und Beschleunigungsgrenzen des Motors.",
                    ),
                },
                { type: "h", text: l("Trapezoidal velocity profile", "Trapezförmiges Geschwindigkeitsprofil") },
                {
                    type: "p",
                    text: l(
                        "Accelerate at a to the top speed v, cruise, decelerate at a. Plotted, the velocity is a trapezoid. The most common profile in 3D printers, CNC and stepper drivers.",
                        "Mit a auf die Höchstgeschwindigkeit v beschleunigen, fahren, mit a abbremsen. Als Diagramm ist die Geschwindigkeit ein Trapez. Das häufigste Profil in 3D-Druckern, CNC und Schrittmotortreibern.",
                    ),
                },
                { type: "formula", tex: l("t_acc = v / a        s_acc = v² / (2a)\nt_cruise = (s − 2·s_acc) / v\nT = 2·t_acc + t_cruise", "t_acc = v / a        s_acc = v² / (2a)\nt_Fahrt = (s − 2·s_acc) / v\nT = 2·t_acc + t_Fahrt"), note: l("If s < 2·s_acc there is no cruise phase: the trapezoid becomes a triangle.", "Ist s < 2·s_acc, gibt es keine Fahrphase: Aus dem Trapez wird ein Dreieck.") },
                { type: "h", text: l("Cubic polynomial", "Kubisches Polynom") },
                {
                    type: "p",
                    text: l(
                        "For a joint going from θ0 to θf in time T, starting and ending at rest, a cubic gives smooth position and velocity:",
                        "Für ein Gelenk, das in der Zeit T von θ0 nach θf fährt und dabei in Ruhe startet und endet, liefert ein kubisches Polynom glatte Position und Geschwindigkeit:",
                    ),
                },
                { type: "formula", tex: "θ(t) = θ0 + a2·t² + a3·t³\na2 = 3·(θf − θ0) / T²      a3 = −2·(θf − θ0) / T³", note: l("Peak velocity at t = T/2: 1.5·(θf − θ0) / T.", "Höchstgeschwindigkeit bei t = T/2: 1,5·(θf − θ0) / T.") },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "With several joints, scale every profile to the slowest joint so they all arrive together. The tool then moves along a clean path instead of one joint finishing early.",
                        "Bei mehreren Gelenken skaliert man alle Profile auf das langsamste Gelenk, damit alle gleichzeitig ankommen. Das Werkzeug bewegt sich dann auf einer sauberen Bahn, statt dass ein Gelenk früher fertig ist.",
                    ),
                },
            ],
            takeaways: [
                l("Follow a moving setpoint, never jump to the goal.", "Einem wandernden Sollwert folgen, nie ins Ziel springen."),
                l("Trapezoid: accelerate, cruise, decelerate.", "Trapez: beschleunigen, fahren, bremsen."),
                l("Cubic: a2 = 3Δθ/T², a3 = −2Δθ/T³.", "Kubisch: a2 = 3Δθ/T², a3 = −2Δθ/T³."),
            ],
        },
        {
            kind: "exercise",
            id: "trapezoid-profile",
            title: l("Plan a joint move", "Eine Gelenkbewegung planen"),
            summary: l("Trapezoid and cubic profiles in numbers.", "Trapez- und kubisches Profil in Zahlen."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "A joint must turn 90°. Its motor allows at most 30 °/s and 60 °/s². Plan a trapezoid. Then compare: a cubic polynomial for the same 90° in 2 s.",
                    "Ein Gelenk soll sich um 90° drehen. Sein Motor erlaubt höchstens 30 °/s und 60 °/s². Plane ein Trapez. Dann vergleiche: ein kubisches Polynom für dieselben 90° in 2 s.",
                ),
                calculator: true,
                parts: [
                    { id: "tacc", prompt: l("Trapezoid: acceleration time", "Trapez: Beschleunigungszeit"), answer: 0.5, tolerance: 0.01, unit: "s" },
                    { id: "sacc", prompt: l("Angle covered while accelerating", "Winkel während der Beschleunigung"), answer: 7.5, tolerance: 0.05, unit: "°" },
                    {
                        id: "total",
                        prompt: l("Total time of the trapezoid move", "Gesamtzeit der Trapezbewegung"),
                        answer: 3.5,
                        tolerance: 0.02,
                        unit: "s",
                        hint: l("Cruise covers 90° − 2 · 7.5° at 30 °/s.", "Die Fahrphase deckt 90° − 2 · 7,5° bei 30 °/s ab."),
                    },
                    { id: "a3", prompt: l("Cubic: coefficient a3", "Kubisch: Koeffizient a3"), answer: -22.5, tolerance: 0.05, unit: "°/s³" },
                    { id: "vpeak", prompt: l("Cubic: peak velocity", "Kubisch: Höchstgeschwindigkeit"), answer: 67.5, tolerance: 0.1, unit: "°/s" },
                ],
                explain: l(
                    "t_acc = 30 / 60 = 0.5 s, s_acc = 30² / 120 = 7.5°. Cruise: 75° / 30 = 2.5 s, total 0.5 + 2.5 + 0.5 = 3.5 s. Cubic: a3 = −2·90 / 8 = −22.5, peak at t = 1 s: 1.5 · 90 / 2 = 67.5 °/s. Faster, but more than twice the motor's 30 °/s: the cubic in 2 s is not allowed for this motor.",
                    "t_acc = 30 / 60 = 0,5 s, s_acc = 30² / 120 = 7,5°. Fahrphase: 75° / 30 = 2,5 s, insgesamt 0,5 + 2,5 + 0,5 = 3,5 s. Kubisch: a3 = −2·90 / 8 = −22,5, Spitze bei t = 1 s: 1,5 · 90 / 2 = 67,5 °/s. Schneller, aber mehr als doppelt so viel wie die 30 °/s des Motors: Das Polynom in 2 s ist für diesen Motor nicht erlaubt.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "dynamics-and-torque",
            title: l("Torque, gears and motor sizing", "Drehmoment, Getriebe und Motorauswahl"),
            summary: l("Will this motor lift that arm?", "Hebt dieser Motor diesen Arm?"),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Kinematics ignores forces. **Dynamics** asks what it takes to move. For a joint holding an arm out horizontally, the worst case, gravity pulls with a **torque**: force times lever arm.",
                        "Die Kinematik ignoriert Kräfte. Die **Dynamik** fragt, was es braucht, um zu bewegen. Für ein Gelenk, das einen Arm waagerecht hält, den schlimmsten Fall, zieht die Schwerkraft mit einem **Drehmoment**: Kraft mal Hebelarm.",
                    ),
                },
                { type: "formula", tex: value("τ = m · g · r        g = 9.81 m/s²\nτ = Σ mᵢ · g · rᵢ", "τ = m · g · r        g = 9,81 m/s²\nτ = Σ mᵢ · g · rᵢ"), note: l("r is the horizontal distance from the joint to each mass's centre. A uniform link's centre is at half its length.", "r ist der waagerechte Abstand vom Gelenk zum Schwerpunkt jeder Masse. Bei einem gleichmäßigen Glied liegt er bei halber Länge.") },
                { type: "h", text: l("Gearboxes trade speed for torque", "Getriebe tauschen Drehzahl gegen Moment") },
                { type: "formula", tex: "τ_out = τ_motor · N · η        ω_out = ω_motor / N", note: l("N: gear ratio, η: efficiency (0.6 to 0.9 for small gearboxes).", "N: Übersetzung, η: Wirkungsgrad (0,6 bis 0,9 bei kleinen Getrieben).") },
                {
                    type: "list",
                    items: [
                        l("**Accelerating** needs extra torque: τ = I · α (moment of inertia times angular acceleration). Plan for 1.5 to 2 times the static torque.", "**Beschleunigen** braucht zusätzliches Moment: τ = I · α (Trägheitsmoment mal Winkelbeschleunigung). Plane mit dem 1,5- bis 2-Fachen des statischen Moments."),
                        l("**Stall torque** is the most a motor gives at zero speed, with the highest current. Do not plan to run there; it overheats.", "**Blockiermoment** ist das Maximum eines Motors bei Drehzahl null, mit dem höchsten Strom. Plane nicht, dort zu laufen; er überhitzt."),
                        l("**Servos** bundle motor, gearbox, position sensor and position controller in one box: \"kg·cm\" ratings are torque (1 kg·cm ≈ 0.098 N·m).", "**Servos** bündeln Motor, Getriebe, Positionssensor und Positionsregler in einem Gehäuse: Angaben in \"kg·cm\" sind Drehmoment (1 kg·cm ≈ 0,098 N·m)."),
                    ],
                },
            ],
            takeaways: [
                l("τ = m · g · r, summed over every mass.", "τ = m · g · r, summiert über jede Masse."),
                l("A gearbox multiplies torque by N·η and divides speed by N.", "Ein Getriebe multipliziert das Moment mit N·η und teilt die Drehzahl durch N."),
                l("Plan a margin for acceleration and never rely on stall torque.", "Plane Reserve fürs Beschleunigen und verlass dich nie aufs Blockiermoment."),
            ],
        },
        {
            kind: "exercise",
            id: "torque-practice",
            title: l("Size a shoulder motor", "Einen Schultermotor auslegen"),
            summary: l("Torque, gear ratio, output speed.", "Drehmoment, Übersetzung, Abtriebsdrehzahl."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "The shoulder holds the arm out horizontally: a 0.3 kg link, 0.4 m long (its centre at 0.2 m), with a 0.5 kg payload at the tip (0.4 m). The motor gives 0.05 N·m continuously at 6000 rpm; the gearbox is 80 % efficient.",
                    "Die Schulter hält den Arm waagerecht: ein Glied mit 0,3 kg und 0,4 m Länge (Schwerpunkt bei 0,2 m), dazu 0,5 kg Nutzlast an der Spitze (0,4 m). Der Motor liefert dauerhaft 0,05 N·m bei 6000 U/min; das Getriebe hat 80 % Wirkungsgrad.",
                ),
                given: [
                    { label: l("g", "g"), value: value("9.81 m/s²", "9,81 m/s²") },
                    { label: l("Link", "Glied", "rigid segment of a robot arm"), value: value("0.3 kg @ 0.2 m", "0,3 kg @ 0,2 m") },
                    { label: l("Payload", "Nutzlast"), value: value("0.5 kg @ 0.4 m", "0,5 kg @ 0,4 m") },
                    { label: l("Motor", "Motor"), value: value("0.05 N·m, 6000 rpm", "0,05 N·m, 6000 rpm") },
                    { label: l("Gearbox efficiency", "Getriebewirkungsgrad"), value: percentage("80 %") },
                ],
                calculator: true,
                parts: [
                    { id: "torque", prompt: l("Static torque at the shoulder", "Statisches Moment an der Schulter"), answer: 2.551, tolerance: 0.01, unit: "N·m" },
                    {
                        id: "ratio",
                        prompt: l("Smallest gear ratio N that holds it (round up to a whole number)", "Kleinste Übersetzung N, die es hält (auf eine ganze Zahl aufrunden)"),
                        answer: 64,
                        // A whole number, rounded up: 63.8 is not the answer.
                        tolerance: 0.01,
                        hint: l("N = τ / (τ_motor · η), then round up.", "N = τ / (τ_motor · η), dann aufrunden."),
                    },
                    { id: "rpm", prompt: l("Output speed with that N", "Abtriebsdrehzahl mit diesem N"), answer: 93.75, tolerance: 0.5, unit: "rpm" },
                ],
                explain: l(
                    "τ = 0.3·9.81·0.2 + 0.5·9.81·0.4 = 0.589 + 1.962 = 2.551 N·m. N = 2.551 / (0.05 · 0.8) = 63.8, so 64. Output: 6000 / 64 = 93.75 rpm. In practice you would pick a larger ratio (say 100:1) for an acceleration margin, at the cost of speed.",
                    "τ = 0,3·9,81·0,2 + 0,5·9,81·0,4 = 0,589 + 1,962 = 2,551 N·m. N = 2,551 / (0,05 · 0,8) = 63,8, also 64. Abtrieb: 6000 / 64 = 93,75 U/min. In der Praxis nähme man eine größere Übersetzung (etwa 100:1) als Reserve fürs Beschleunigen, auf Kosten der Geschwindigkeit.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "sensor-fusion",
            title: l("Sensor fusion", "Sensorfusion"),
            summary: l("Two bad sensors make one good one.", "Zwei schlechte Sensoren ergeben einen guten."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "An IMU has two ways to tell its tilt angle, and both are flawed. The **accelerometer** sees gravity, so it knows which way is down, but it is noisy and every bump disturbs it. The **gyroscope** measures turn rate; integrated it gives a smooth angle, but a tiny bias makes it **drift** away over time.",
                        "Eine IMU kennt zwei Wege zu ihrem Neigungswinkel, und beide haben Fehler. Der **Beschleunigungssensor** sieht die Schwerkraft, weiß also, wo unten ist, ist aber verrauscht, und jeder Stoß stört ihn. Das **Gyroskop** misst die Drehrate; integriert gibt es einen glatten Winkel, aber ein winziger Offset lässt es mit der Zeit **driften**.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Sensor", "Sensor"), l("Short term", "Kurzfristig"), l("Long term", "Langfristig")],
                    rows: [
                        [l("Accelerometer", "Beschleunigungssensor"), l("Noisy", "Verrauscht", "sensor signal with random errors"), l("Correct on average", "Im Mittel richtig")],
                        [l("Gyroscope (integrated)", "Gyroskop (integriert)"), l("Smooth and accurate", "Glatt und genau"), l("Drifts away", "Driftet weg")],
                    ],
                },
                { type: "h", text: l("The complementary filter", "Der Komplementärfilter") },
                { type: "formula", tex: l("angle = α · (angle + gyro · Δt) + (1 − α) · accel", "Winkel = α · (Winkel + Gyro · Δt) + (1 − α) · Accel"), note: l("Here gyro is the measured turn rate, and accel is the tilt angle worked out from the accelerometer. α close to 1 trusts the gyro in the short term; the small (1 − α) share of the accelerometer slowly pulls out the drift.", "Dabei ist Gyro die gemessene Drehrate und Accel der Neigungswinkel, der aus den Werten des Beschleunigungssensors berechnet wird. α nahe 1 vertraut kurzfristig dem Gyro; der kleine Anteil (1 − α) des Beschleunigungssensors zieht die Drift langsam heraus.") },
                { type: "demo", demo: "filter", caption: l("Grey: the true angle. Slide α and watch noise and drift trade places.", "Grau: der wahre Winkel. Schieb α und sieh, wie Rauschen und Drift die Plätze tauschen.") },
                {
                    type: "callout",
                    tone: "note",
                    title: l("And the Kalman filter?", "Und der Kalman-Filter?"),
                    text: l(
                        "A Kalman filter does the same blend, but works out the best α at every step from how uncertain each source is, and can estimate the gyro bias too. It is the standard in drones, phones and self-driving cars. The complementary filter is its two-line little sibling, and often good enough.",
                        "Ein Kalman-Filter macht dieselbe Mischung, berechnet aber in jedem Schritt das beste α aus der Unsicherheit jeder Quelle und kann auch den Gyro-Offset schätzen. Er ist Standard in Drohnen, Handys und selbstfahrenden Autos. Der Komplementärfilter ist sein zweizeiliger kleiner Bruder und oft gut genug.",
                    ),
                },
                { type: "links", items: [{ label: "Wikipedia: Kalman filter", href: "https://en.wikipedia.org/wiki/Kalman_filter" }] },
            ],
            takeaways: [
                l("Accelerometer: noisy but no drift. Gyro: smooth but drifts.", "Beschleunigungssensor: verrauscht, ohne Drift. Gyro: glatt, aber driftet."),
                l("Complementary filter: α·(angle + gyro·Δt) + (1 − α)·accel.", "Komplementärfilter: α·(Winkel + Gyro·Δt) + (1 − α)·Accel."),
                l("Kalman filters pick the blend from the uncertainties.", "Kalman-Filter wählen die Mischung aus den Unsicherheiten."),
            ],
        },
        {
            kind: "exercise",
            id: "complementary-filter",
            title: l("Fuse an IMU", "Eine IMU fusionieren"),
            summary: l("Pick α: smooth and drift-free at the same time.", "Wähle α: glatt und driftfrei zugleich."),
            exercise: {
                kind: "filter",
                scenario: l(
                    "A balancing robot needs its tilt angle. Its gyro has a bias of 2.5 °/s, its accelerometer is noisy. Choose α so the fused angle stays within 1.5° RMS (root mean square, the typical size of the error) of the truth and drifts less than 1.5° by the end.",
                    "Ein balancierender Roboter braucht seinen Neigungswinkel. Sein Gyro hat einen Offset von 2,5 °/s, sein Beschleunigungssensor rauscht. Wähle α so, dass der fusionierte Winkel im quadratischen Mittel (RMS, die typische Größe des Fehlers) höchstens 1,5° von der Wahrheit abweicht und am Ende weniger als 1,5° driftet.",
                ),
                imu: DEFAULT_IMU,
                maxRms: 1.5,
                maxDrift: 1.5,
                start: 0.5,
                reference: 0.95,
                explain: l(
                    "Roughly α = 0.93 to 0.97 passes. Lower α lets the accelerometer noise through; α = 1 is the pure gyro, which runs away by 2.5° every second. The time constant τ = α·Δt / (1 − α) ≈ 0.2 s says: trust the gyro for about a fifth of a second.",
                    "Etwa α = 0,93 bis 0,97 besteht. Kleineres α lässt das Rauschen des Beschleunigungssensors durch; α = 1 ist reines Gyro, das jede Sekunde 2,5° weiter wegläuft. Die Zeitkonstante τ = α·Δt / (1 − α) ≈ 0,2 s sagt: Vertraue dem Gyro etwa eine Fünftelsekunde.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "localization-and-planning",
            title: l("Localisation, mapping and planning", "Lokalisierung, Kartierung und Planung"),
            summary: l("Where am I, what is around me, how do I get there, how do I stay on the path?", "Wo bin ich, was ist um mich herum, wie komme ich hin, wie bleibe ich auf dem Pfad?"),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A mobile robot has to answer four questions over and over. Each has its own family of algorithms, and modern robot software (ROS 2 with Nav2, for example) wires them together.",
                        "Ein mobiler Roboter muss vier Fragen immer wieder beantworten. Jede hat ihre eigene Algorithmenfamilie, und moderne Robotersoftware (zum Beispiel ROS 2 mit Nav2) verbindet sie.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Question", "Frage"), l("Name", "Name", "name of the problem, table heading"), l("Typical methods", "Typische Verfahren")],
                    rows: [
                        [l("Where am I on the map?", "Wo bin ich auf der Karte?"), l("Localisation", "Lokalisierung"), l("Odometry + Kalman filter, particle filter (AMCL)", "Odometrie + Kalman-Filter, Partikelfilter (AMCL)")],
                        [l("What does the world look like?", "Wie sieht die Welt aus?"), l("Mapping / SLAM", "Kartierung / SLAM"), l("Occupancy grids from LiDAR, visual SLAM from cameras", "Belegungsgitter aus LiDAR, visuelles SLAM aus Kameras")],
                        [l("How do I get to the goal?", "Wie komme ich zum Ziel?"), l("Path planning", "Pfadplanung"), l("A* or Dijkstra on a grid, RRT in large spaces", "A* oder Dijkstra auf einem Gitter, RRT in großen Räumen")],
                        [l("How do I follow the path?", "Wie folge ich dem Pfad?"), l("Control", "Regelung", "feedback control, following the path"), l("Pure pursuit, PID on heading, model predictive control", "Pure Pursuit, PID auf die Ausrichtung, modellprädiktive Regelung")],
                    ],
                },
                { type: "h", text: l("Particle filter in one paragraph", "Partikelfilter in einem Absatz") },
                {
                    type: "p",
                    text: l(
                        "Scatter hundreds of guesses (particles) of the robot's pose over the map. When the robot moves, move every particle the same way, plus a little noise. When the LiDAR scans, compare: particles whose predicted scan matches the real one get a high weight. Resample by weight. After a few steps the particles cluster where the robot really is.",
                        "Verteile Hunderte Vermutungen (Partikel) für die Pose des Roboters über die Karte. Fährt der Roboter, bewege jedes Partikel genauso, plus etwas Rauschen. Scannt das LiDAR, vergleiche: Partikel, deren vorhergesagter Scan zum echten passt, bekommen ein hohes Gewicht. Nach Gewicht neu ziehen. Nach ein paar Schritten sammeln sich die Partikel dort, wo der Roboter wirklich ist.",
                    ),
                },
                { type: "h", text: l("A* in one paragraph", "A* in einem Absatz") },
                {
                    type: "p",
                    text: l(
                        "Divide the map into cells. From the start, always expand the cell with the lowest f = g + h, where g is the cost so far and h a guess of the remaining distance, called the heuristic (straight-line distance works). Because h never overestimates, when A* picks the goal as the next cell to expand, it has found a shortest path.",
                        "Teile die Karte in Zellen. Erweitere ab dem Start immer die Zelle mit dem kleinsten f = g + h, wobei g die bisherigen Kosten sind und h eine Schätzung der Restdistanz, die sogenannte Heuristik (Luftlinie geht). Weil h nie überschätzt, hat A* einen kürzesten Weg gefunden, sobald das Ziel als nächste Zelle zum Erweitern an der Reihe ist.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("A cell that has been seen but not yet expanded is **open**. The search begins with only the start open.", "Eine Zelle, die gesehen, aber noch nicht erweitert wurde, ist **offen**. Zu Beginn ist nur der Start offen."),
                        l("**Expanding** a cell means visiting its neighbours: each gets g = the g of this cell + the step cost, and becomes open. A neighbour keeps the smaller g if it already had one.", "Eine Zelle **erweitern** heißt, ihre Nachbarn zu besuchen: Jeder bekommt g = g dieser Zelle + Schrittkosten und wird offen. Hatte ein Nachbar schon ein kleineres g, behält er es."),
                        l("The expanded cell is then **closed** and not looked at again. If several open cells share the lowest f, any of them may go first.", "Die erweiterte Zelle ist dann **geschlossen** und wird nicht mehr angeschaut. Haben mehrere offene Zellen dasselbe kleinste f, darf jede von ihnen zuerst."),
                        l("On a grid where the robot moves only up, down, left and right, a sharper h is the **Manhattan distance**: columns to the goal plus rows to the goal. Walls only make the real path longer, so it still never overestimates.", "Fährt der Roboter im Gitter nur hoch, runter, links und rechts, ist die **Manhattan-Distanz** ein schärferes h: Spalten bis zum Ziel plus Zeilen bis zum Ziel. Wände machen den echten Weg nur länger, sie überschätzt also weiterhin nie."),
                    ],
                },
                {
                    type: "code",
                    label: "Python",
                    comments: [l("0 = free", "0 = frei", "a cell of the map without an obstacle")],
                    code: "import heapq, math\n\ndef astar(grid, start, goal):\n    h = lambda c: math.dist(c, goal)\n    open_ = [(h(start), 0, start)]\n    came, cost = {}, {start: 0}\n    while open_:\n        _, g, cell = heapq.heappop(open_)\n        if cell == goal:\n            break\n        x, y = cell\n        for nxt in [(x+1, y), (x-1, y), (x, y+1), (x, y-1)]:\n            if grid.get(nxt) != 0:          # 0 = free\n                continue\n            if g + 1 < cost.get(nxt, math.inf):\n                cost[nxt] = g + 1\n                came[nxt] = cell\n                heapq.heappush(open_, (g + 1 + h(nxt), g + 1, nxt))\n    return came",
                },
                {
                    type: "links",
                    items: [
                        { label: "Wikipedia: A* search algorithm", href: "https://en.wikipedia.org/wiki/A*_search_algorithm" },
                        { label: l("Nav2 documentation", "Nav2-Dokumentation"), href: "https://docs.nav2.org/rolling/" },
                    ],
                },
            ],
            takeaways: [
                l("Localisation, mapping, planning and control are separate problems.", "Lokalisierung, Kartierung, Planung und Regelung sind getrennte Probleme."),
                l("Particle filters weigh many pose guesses against the sensor data.", "Partikelfilter gewichten viele Posen-Vermutungen gegen die Sensordaten."),
                l("A* expands the cell with the lowest g + h and finds a shortest path.", "A* erweitert die Zelle mit dem kleinsten g + h und findet einen kürzesten Weg."),
            ],
        },
        {
            kind: "exercise",
            id: "astar-steps",
            title: l("Step through A*", "A* Schritt für Schritt"),
            summary: l("Pick the next cell to expand, until you reach the goal.", "Wähle die nächste Zelle zum Erweitern, bis du am Ziel bist."),
            exercise: {
                kind: "astar",
                scenario: l(
                    "A robot on a grid wants to get from S to G. It moves one cell up, down, left or right at a cost of 1, and cannot pass walls. h is the Manhattan distance to G. S has been expanded already: keep picking the cell A* expands next until you pick G.",
                    "Ein Roboter im Gitter will von S nach G. Er zieht je eine Zelle hoch, runter, links oder rechts mit Kosten 1 und kommt nicht durch Wände. h ist die Manhattan-Distanz zu G. S ist schon erweitert: Wähle immer die Zelle, die A* als Nächstes erweitert, bis du G wählst.",
                ),
                cols: 5,
                rows: 4,
                walls: [
                    [2, 0],
                    [2, 1],
                    [2, 2],
                ],
                start: [0, 1],
                goal: [4, 1],
                explain: l(
                    "A* takes the smallest f = g + h, wherever that cell is on the map. It first heads straight for G (f = 4), runs into the wall and goes back to cells it had left open: all those with f = 6, then those with f = 8. The only gap is at the bottom, and the path through it is 8 steps long, the shortest there is.",
                    "A* nimmt immer das kleinste f = g + h, egal wo die Zelle auf der Karte liegt. Erst hält es direkt auf G zu (f = 4), stößt an die Wand und kehrt zu offen gebliebenen Zellen zurück: erst alle mit f = 6, dann die mit f = 8. Die einzige Lücke ist unten, und der Weg hindurch ist 8 Schritte lang, kürzer geht es nicht.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "control-terms-match",
            title: l("Which tool for which job?", "Welches Werkzeug für welche Aufgabe?"),
            summary: l("Match six problems to their methods.", "Ordne sechs Probleme ihren Verfahren zu."),
            exercise: {
                kind: "match",
                prompt: l("Match each robot problem with the method that solves it.", "Ordne jedes Roboterproblem dem Verfahren zu, das es löst."),
                pairs: [
                    { id: "steady", left: l("The arm sags short of its target under load", "Der Arm hängt unter Last vor dem Ziel durch"), right: l("Add an integral term", "Einen I-Anteil hinzufügen") },
                    { id: "ring", left: l("The axis overshoots and rings", "Die Achse schießt über und schwingt nach"), right: l("Add a derivative term", "Einen D-Anteil hinzufügen") },
                    { id: "drift", left: l("The gyro angle slowly drifts away", "Der Gyro-Winkel driftet langsam weg"), right: l("Fuse with the accelerometer", "Mit dem Beschleunigungssensor fusionieren") },
                    { id: "jerk", left: l("Joints jerk at the start of every move", "Gelenke ruckeln am Anfang jeder Bewegung"), right: l("Follow a trapezoidal profile", "Einem Trapezprofil folgen") },
                    { id: "path", left: l("Find a way around the furniture", "Einen Weg um die Möbel finden"), right: l("A* on an occupancy grid", "A* auf einem Belegungsgitter") },
                    { id: "where", left: l("The robot does not know where it is on the map", "Der Roboter weiß nicht, wo er auf der Karte ist"), right: l("A particle filter with LiDAR", "Ein Partikelfilter mit LiDAR") },
                ],
                explain: l(
                    "Each problem has a typical first fix. Real systems combine all of them: a planner gives a path, a trajectory times it, PID loops follow it, and a filter tells them where the robot is.",
                    "Jedes Problem hat eine typische erste Lösung. Echte Systeme kombinieren alle: Ein Planer liefert den Weg, eine Trajektorie taktet ihn, PID-Regler folgen ihm, und ein Filter sagt ihnen, wo der Roboter ist.",
                ),
            },
        },
        {
            kind: "quiz",
            id: "pro-quiz",
            title: l("Control and planning check", "Regelungs- und Planungs-Check"),
            summary: l("Eight questions on the Pro course.", "Acht Fragen zum Profi-Kurs."),
            questions: [
                {
                    id: "closed-loop",
                    prompt: l("What makes a control loop \"closed\"?", "Was macht einen Regelkreis \"geschlossen\"?"),
                    choices: [
                        { text: l("The measured value is fed back and compared with the setpoint", "Der Messwert wird zurückgeführt und mit dem Sollwert verglichen"), correct: true },
                        { text: l("The motor runs in a closed housing", "Der Motor läuft in einem geschlossenen Gehäuse") },
                        { text: l("The setpoint never changes", "Der Sollwert ändert sich nie") },
                    ],
                    explain: l("Feedback is what lets it correct disturbances.", "Die Rückführung lässt ihn Störungen korrigieren."),
                },
                {
                    id: "p-error",
                    prompt: l("Kp = 20 holds an axis against a 5 N load. What error remains with P only?", "Kp = 20 hält eine Achse gegen 5 N Last. Welcher Fehler bleibt mit nur P?"),
                    choices: [{ text: value("0.25 m", "0,25 m"), correct: true }, { text: same("0 m") }, { text: same("4 m") }],
                    explain: l("u = Kp·e must equal 5, so e = 5 / 20.", "u = Kp·e muss 5 sein, also e = 5 / 20."),
                },
                {
                    id: "windup",
                    prompt: l("What is integral windup?", "Was ist Integral-Windup?"),
                    choices: [
                        { text: l("The integral grows while the motor is saturated and causes a big overshoot later", "Das Integral wächst, während der Motor gesättigt ist, und verursacht später großes Überschwingen"), correct: true },
                        { text: l("The motor's gearbox winding up", "Das Getriebe des Motors zieht sich auf") },
                        { text: l("Noise in the D term", "Rauschen im D-Anteil") },
                    ],
                    explain: l("Fix: stop integrating while saturated, or clamp the integral.", "Lösung: in der Sättigung nicht integrieren oder das Integral begrenzen."),
                },
                {
                    id: "d-noise",
                    prompt: l("Which PID term suffers most from a noisy sensor?", "Welcher PID-Anteil leidet am meisten unter einem verrauschten Sensor?"),
                    choices: [{ text: l("D", "D"), correct: true }, { text: l("I", "I") }, { text: l("P", "P") }],
                    explain: l("Differentiating amplifies fast changes, and noise is nothing but fast changes.", "Ableiten verstärkt schnelle Änderungen, und Rauschen ist nichts anderes."),
                },
                {
                    id: "singular",
                    prompt: l("When is a two-link arm singular?", "Wann ist ein Zweigelenkarm singulär?"),
                    choices: [
                        { text: l("When θ2 is 0° or 180°: stretched or folded", "Wenn θ2 gleich 0° oder 180° ist: gestreckt oder gefaltet"), correct: true },
                        { text: l("When θ1 is 90°", "Wenn θ1 gleich 90° ist") },
                        { text: l("Never", "Nie") },
                    ],
                    explain: l("det J = L1·L2·sin θ2 is zero there.", "det J = L1·L2·sin θ2 ist dort null."),
                },
                {
                    id: "trap",
                    prompt: l("A trapezoidal profile with v = 20 mm/s and a = 40 mm/s². How long does it accelerate?", "Ein Trapezprofil mit v = 20 mm/s und a = 40 mm/s². Wie lange beschleunigt es?"),
                    choices: [{ text: value("0.5 s", "0,5 s"), correct: true }, { text: l("2 s", "2 s") }, { text: l("800 s", "800 s") }],
                    explain: l("t = v / a = 20 / 40.", "t = v / a = 20 / 40."),
                },
                {
                    id: "gear",
                    prompt: l("A 50:1 gearbox (ideal) on a motor with 0.1 N·m and 5000 rpm gives…", "Ein 50:1-Getriebe (ideal) an einem Motor mit 0,1 N·m und 5000 U/min ergibt…"),
                    choices: [
                        { text: l("5 N·m at 100 rpm", "5 N·m bei 100 U/min"), correct: true },
                        { text: l("0.002 N·m at 250,000 rpm", "0,002 N·m bei 250.000 U/min") },
                        { text: l("5 N·m at 5000 rpm", "5 N·m bei 5000 U/min") },
                    ],
                    explain: l("Torque × 50, speed ÷ 50. Power stays the same (minus losses).", "Moment × 50, Drehzahl ÷ 50. Die Leistung bleibt gleich (minus Verluste)."),
                },
                {
                    id: "comp-alpha",
                    prompt: l("In a complementary filter, what happens with α = 1?", "Was passiert in einem Komplementärfilter mit α = 1?"),
                    choices: [
                        { text: l("Pure gyro: smooth but drifting", "Reines Gyro: glatt, aber driftend"), correct: true },
                        { text: l("Pure accelerometer: noisy", "Reiner Beschleunigungssensor: verrauscht") },
                        { text: l("The perfect estimate", "Die perfekte Schätzung") },
                    ],
                    explain: l("(1 − α) = 0 removes the accelerometer entirely.", "(1 − α) = 0 nimmt den Beschleunigungssensor komplett raus."),
                },
            ],
        },
    ],
    exam: [
        {
            id: "ex-open-loop",
            prompt: l("Why does \"motor at 50 % for 2 s\" not reach the same angle every time?", "Warum erreicht \"Motor 2 s auf 50 %\" nicht jedes Mal denselben Winkel?"),
            choices: [
                { text: l("Open loop: battery, load and friction change and nothing corrects them", "Steuerung: Akku, Last und Reibung ändern sich und nichts korrigiert sie"), correct: true },
                { text: l("PWM is random", "PWM ist zufällig") },
                { text: l("2 s is too short", "2 s sind zu kurz") },
            ],
            explain: l("Only feedback can notice and correct those changes.", "Nur eine Rückführung kann diese Änderungen bemerken und korrigieren."),
        },
        {
            id: "ex-error",
            prompt: l("Setpoint 90°, measured 84°. The error e?", "Sollwert 90°, gemessen 84°. Der Fehler e?"),
            choices: [{ text: l("6°", "6°"), correct: true }, { text: l("−6°", "−6°") }, { text: l("174°", "174°") }],
            explain: l("e = setpoint − measurement.", "e = Sollwert − Messwert."),
        },
        {
            id: "ex-p-more",
            prompt: l("You keep raising Kp on a lightly damped axis. What happens eventually?", "Du erhöhst Kp an einer schwach gedämpften Achse immer weiter. Was passiert irgendwann?"),
            choices: [
                { text: l("Faster, but more overshoot and oscillation", "Schneller, aber mehr Überschwingen und Schwingen"), correct: true },
                { text: l("It becomes perfectly accurate", "Es wird perfekt genau") },
                { text: l("It gets slower", "Es wird langsamer") },
            ],
            explain: l("Damping comes from D (or friction), not from P.", "Dämpfung kommt von D (oder Reibung), nicht von P."),
        },
        {
            id: "ex-i-job",
            prompt: l("What is the I term mainly for?", "Wofür ist der I-Anteil hauptsächlich da?"),
            choices: [
                { text: l("Removing the steady-state error, e.g. against gravity", "Die bleibende Abweichung beseitigen, z. B. gegen die Schwerkraft"), correct: true },
                { text: l("Damping oscillations", "Schwingungen dämpfen") },
                { text: l("Filtering noise", "Rauschen filtern") },
            ],
            explain: l("It keeps adding up until the error is gone.", "Es summiert weiter, bis der Fehler weg ist."),
        },
        {
            id: "ex-d-job",
            prompt: l("The D term reacts to…", "Der D-Anteil reagiert auf…"),
            choices: [{ text: l("how fast the error changes", "wie schnell sich der Fehler ändert"), correct: true }, { text: l("the error's sum", "die Summe des Fehlers") }, { text: l("the setpoint only", "nur den Sollwert") }],
            explain: l("Derivative = rate of change. It brakes before arriving.", "Ableitung = Änderungsrate. Der D-Anteil bremst vor dem Ankommen."),
        },
        {
            id: "ex-kick",
            prompt: l("How do you avoid the derivative kick when the setpoint jumps?", "Wie vermeidest du den Derivative Kick, wenn der Sollwert springt?"),
            choices: [
                { text: l("Differentiate the measurement instead of the error", "Die Messung statt den Fehler ableiten"), correct: true },
                { text: l("Set Ki to zero", "Ki auf null setzen") },
                { text: l("Run the loop slower", "Die Schleife langsamer laufen lassen") },
            ],
            explain: l("The measurement never jumps, so its derivative stays sane.", "Die Messung springt nie, also bleibt ihre Ableitung vernünftig."),
        },
        {
            id: "ex-tuning-order",
            prompt: l("A common manual tuning order?", "Eine übliche Reihenfolge beim Tuning von Hand?"),
            choices: [{ text: l("P, then D, then I", "P, dann D, dann I"), correct: true }, { text: l("I, then P, then D", "I, dann P, dann D") }, { text: l("All three at maximum, then lower", "Alle drei auf Maximum, dann runter") }],
            explain: l("Get it fast with P, calm it with D, remove the rest with I.", "Mit P schnell machen, mit D beruhigen, mit I den Rest beseitigen."),
        },
        {
            id: "ex-dt",
            prompt: l("Why should a PID loop run at a fixed Δt?", "Warum sollte eine PID-Schleife mit festem Δt laufen?"),
            choices: [
                { text: l("I and D are computed with Δt; jitter makes them wrong", "I und D werden mit Δt berechnet; Schwankungen machen sie falsch"), correct: true },
                { text: l("The motor needs it", "Der Motor braucht das") },
                { text: l("It saves memory", "Es spart Speicher") },
            ],
            explain: l("Use a timer interrupt or measure Δt every loop.", "Nutze einen Timer-Interrupt oder miss Δt jede Runde."),
        },
        {
            id: "ex-jacobian",
            prompt: l("What does the Jacobian of an arm map?", "Was bildet die Jacobi-Matrix eines Arms ab?"),
            choices: [
                { text: l("Joint velocities to tool velocity", "Gelenkgeschwindigkeiten auf Werkzeuggeschwindigkeit"), correct: true },
                { text: l("Joint angles to motor currents", "Gelenkwinkel auf Motorströme") },
                { text: l("The tool position to joint angles", "Die Werkzeugposition auf Gelenkwinkel") },
            ],
            explain: l("ẋ = J · θ̇.", "ẋ = J · θ̇."),
        },
        {
            id: "ex-jt",
            prompt: l("Which joint torques hold a force F at the tip (statics)?", "Welche Gelenkmomente halten eine Kraft F an der Spitze (Statik)?"),
            choices: [{ text: same("τ = Jᵀ · F"), correct: true }, { text: l("τ = J⁻¹ · F", "τ = J⁻¹ · F") }, { text: l("τ = F / J", "τ = F / J") }],
            explain: l("The transpose of the Jacobian, a consequence of virtual work.", "Die Transponierte der Jacobi-Matrix, eine Folge der virtuellen Arbeit."),
        },
        {
            id: "ex-triangle",
            prompt: l("When does a trapezoidal profile become a triangle?", "Wann wird ein Trapezprofil zum Dreieck?"),
            choices: [
                { text: l("When the move is too short to reach top speed", "Wenn die Strecke zu kurz ist, um die Höchstgeschwindigkeit zu erreichen"), correct: true },
                { text: l("When the acceleration is very high", "Wenn die Beschleunigung sehr hoch ist") },
                { text: l("Never", "Nie") },
            ],
            explain: l("If s < v²/a, there is no time to cruise.", "Ist s < v²/a, bleibt keine Zeit zum Fahren."),
        },
        {
            id: "ex-torque",
            prompt: l("1 kg held 0.5 m from a joint, arm horizontal. Torque (g ≈ 9.81)?", "1 kg, 0,5 m vom Gelenk gehalten, Arm waagerecht. Drehmoment (g ≈ 9,81)?"),
            choices: [{ text: value("≈ 4.9 N·m", "≈ 4,9 N·m"), correct: true }, { text: value("0.5 N·m", "0,5 N·m") }, { text: value("19.6 N·m", "19,6 N·m") }],
            explain: value("1 · 9.81 · 0.5 = 4.905 N·m.", "1 · 9,81 · 0,5 = 4,905 N·m."),
        },
        {
            id: "ex-stall",
            prompt: l("Why not size a motor by its stall torque?", "Warum legt man einen Motor nicht nach seinem Blockiermoment aus?"),
            choices: [
                { text: l("At stall the current is highest and the motor overheats", "Im Blockierfall ist der Strom am höchsten und der Motor überhitzt"), correct: true },
                { text: l("Stall torque is always zero", "Das Blockiermoment ist immer null") },
                { text: l("It only applies to servos", "Es gilt nur für Servos") },
            ],
            explain: l("Use the continuous (rated) torque plus a margin.", "Nimm das Dauermoment (Nennmoment) plus Reserve."),
        },
        {
            id: "ex-gyro-drift",
            prompt: l("A gyro with a 1 °/s bias is integrated for 60 s. How far off is the angle?", "Ein Gyro mit 1 °/s Offset wird 60 s integriert. Wie weit liegt der Winkel daneben?"),
            choices: [{ text: l("60°", "60°"), correct: true }, { text: l("1°", "1°") }, { text: l("0°: integration removes the bias", "0°: Integrieren beseitigt den Offset") }],
            explain: l("Bias × time: the error grows linearly. That is drift.", "Offset × Zeit: Der Fehler wächst linear. Das ist Drift."),
        },
        {
            id: "ex-kalman",
            prompt: l("What does a Kalman filter add over a fixed complementary filter?", "Was bringt ein Kalman-Filter gegenüber einem festen Komplementärfilter?"),
            choices: [
                { text: l("It computes the best blend from each source's uncertainty", "Er berechnet die beste Mischung aus der Unsicherheit jeder Quelle"), correct: true },
                { text: l("It needs no sensors", "Er braucht keine Sensoren") },
                { text: l("It only works offline", "Er funktioniert nur offline") },
            ],
            explain: l("And it can estimate hidden states such as the gyro bias.", "Und er kann versteckte Zustände wie den Gyro-Offset schätzen."),
        },
        {
            id: "ex-astar",
            prompt: l("Why does A* find a shortest path with the straight-line heuristic?", "Warum findet A* mit der Luftlinien-Heuristik einen kürzesten Weg?"),
            choices: [
                { text: l("The straight line never overestimates the remaining distance", "Die Luftlinie überschätzt die Restdistanz nie"), correct: true },
                { text: l("It tries every path", "Es probiert jeden Weg") },
                { text: l("Straight lines are always free", "Gerade Linien sind immer frei") },
            ],
            explain: l("An admissible heuristic keeps A* optimal.", "Eine zulässige Heuristik hält A* optimal."),
        },
        {
            id: "ex-astar-next",
            prompt: l("A* has three open cells: A (g = 3, h = 5), B (g = 5, h = 2) and C (g = 1, h = 8). Which does it expand next?", "A* hat drei offene Zellen: A (g = 3, h = 5), B (g = 5, h = 2) und C (g = 1, h = 8). Welche erweitert es als Nächstes?"),
            choices: [
                { text: same("B"), correct: true },
                { text: same("A") },
                { text: same("C"), why: l("C has the smallest g, but A* looks at g + h.", "C hat das kleinste g, aber A* schaut auf g + h.") },
            ],
            explain: l("f = g + h is 8 for A, 7 for B and 9 for C.", "f = g + h ist 8 bei A, 7 bei B und 9 bei C."),
        },
        {
            id: "ex-particle",
            prompt: l("In a particle filter, which particles survive resampling?", "Welche Partikel überleben beim Partikelfilter das Neuziehen?"),
            choices: [
                { text: l("Mostly those whose predicted sensor data matches the real data", "Vor allem die, deren vorhergesagte Sensordaten zu den echten passen"), correct: true },
                { text: l("The oldest ones", "Die ältesten") },
                { text: l("Those closest to the start", "Die, die dem Start am nächsten sind") },
            ],
            explain: l("Weight by likelihood, then resample.", "Nach Wahrscheinlichkeit gewichten, dann neu ziehen."),
        },
    ],
};

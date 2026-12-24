import { L, same } from "@mastery/i18n/text";
import type { QuizQuestion } from "@mastery/app/quiz";

import { value } from "./l";

/**
 * The one-minute placement quiz (`@mastery/app/quiz`): spot checks across the three courses, with
 * round numbers that work without a calculator. The right option comes first here; the quiz shuffles.
 * Every value was recomputed with the app's own models (`src/lib/robotics.ts`) or by hand.
 */

export const ROBOTICS_PLACEMENT_QUIZ: readonly QuizQuestion[] = [
    {
        id: "ohms-law",
        tier: "beginner",
        topic: L("Ohm's law", "Ohmsches Gesetz"),
        prompt: L(
            "12 V across a 240 Ω resistor. What current flows?",
            "12 V an einem 240-Ω-Widerstand. Welcher Strom fließt?",
        ),
        options: [same("50 mA"), same("20 mA"), value("2.88 A", "2,88 A"), same("5 mA")],
        answer: 0,
    },
    {
        id: "divider",
        tier: "beginner",
        topic: L("Voltage divider", "Spannungsteiler"),
        prompt: L(
            "5 V into a divider of two equal 10 kΩ resistors. Voltage at the middle?",
            "5 V an einem Teiler aus zwei gleichen 10-kΩ-Widerständen. Spannung in der Mitte?",
        ),
        options: [value("2.5 V", "2,5 V"), same("5 V"), value("1.25 V", "1,25 V"), same("0 V")],
        answer: 0,
    },
    {
        id: "pwm",
        tier: "beginner",
        topic: same("PWM"),
        prompt: L(
            "PWM with a 25 % duty cycle on 12 V. Average voltage?",
            "PWM mit 25 % Tastgrad an 12 V. Mittlere Spannung?",
        ),
        options: [same("3 V"), same("9 V"), same("12 V"), value("0.25 V", "0,25 V")],
        answer: 0,
    },
    {
        id: "led-resistor",
        tier: "beginner",
        topic: L("LED resistor", "LED-Vorwiderstand"),
        prompt: L(
            "5 V supply, an LED that drops 2 V, 20 mA wanted. Which series resistor?",
            "5 V Versorgung, eine LED mit 2 V Durchlassspannung, 20 mA gewünscht. Welcher Vorwiderstand?",
        ),
        options: [same("150 Ω"), same("250 Ω"), same("100 Ω"), same("350 Ω")],
        answer: 0,
    },
    {
        id: "h-bridge",
        tier: "beginner",
        topic: L("H-bridge", "H-Brücke"),
        prompt: L(
            "What does an H-bridge let a microcontroller do with a DC motor?",
            "Was ermöglicht eine H-Brücke einem Mikrocontroller bei einem Gleichstrommotor?",
        ),
        options: [
            L("Drive it in both directions", "Ihn in beide Richtungen drehen"),
            L("Measure its speed", "Seine Drehzahl messen"),
            L("Turn it into a servo", "Ihn in einen Servo verwandeln"),
            L("Run it without any power supply", "Ihn ohne Stromversorgung betreiben"),
        ],
        answer: 0,
    },
    {
        id: "pull-up",
        tier: "beginner",
        topic: L("Pull-up resistors", "Pull-up-Widerstände"),
        prompt: L(
            "Why does a button input get a pull-up resistor?",
            "Warum bekommt ein Taster-Eingang einen Pull-up-Widerstand?",
        ),
        options: [
            L(
                "So the pin reads a clear HIGH while the button is open",
                "Damit der Pin bei offenem Taster sicher HIGH liest",
            ),
            L("To make the button light up", "Damit der Taster leuchtet"),
            L("To limit the motor current", "Um den Motorstrom zu begrenzen"),
            L("To make the button faster", "Damit der Taster schneller reagiert"),
        ],
        answer: 0,
    },
    {
        id: "atan2",
        tier: "advanced",
        topic: same("atan2"),
        prompt: L(
            "The point (0, 2): what is atan2(y, x) in degrees?",
            "Der Punkt (0; 2): Was ist atan2(y, x) in Grad?",
        ),
        options: [same("90°"), same("0°"), same("45°"), same("180°")],
        answer: 0,
    },
    {
        id: "rotate-point",
        tier: "advanced",
        topic: L("Rotations", "Rotationen"),
        prompt: L(
            "Rotate the point (1, 0) by 90° counter-clockwise about the origin.",
            "Drehe den Punkt (1; 0) um 90° gegen den Uhrzeigersinn um den Ursprung.",
        ),
        options: [value("(0, 1)", "(0; 1)"), value("(0, −1)", "(0; −1)"), value("(−1, 0)", "(−1; 0)"), value("(1, 1)", "(1; 1)")],
        answer: 0,
    },
    {
        id: "forward-kinematics",
        tier: "advanced",
        topic: L("Forward kinematics", "Vorwärtskinematik"),
        prompt: L(
            "A planar arm with two 1 m links, base at the origin, both joints at 90° (each relative to the link before). Where is the tip?",
            "Ein ebener Arm mit zwei 1-m-Gliedern, Basis im Ursprung, beide Gelenke auf 90° (jeweils relativ zum Glied davor). Wo ist die Spitze?",
        ),
        options: [value("(−1, 1)", "(−1; 1)"), value("(0, 2)", "(0; 2)"), value("(1, 1)", "(1; 1)"), value("(2, 0)", "(2; 0)")],
        answer: 0,
    },
    {
        id: "diff-drive",
        tier: "advanced",
        topic: L("Differential drive", "Differentialantrieb"),
        prompt: L(
            "Left wheel −0.2 m/s, right wheel +0.2 m/s. What does the robot do?",
            "Linkes Rad −0,2 m/s, rechtes Rad +0,2 m/s. Was macht der Roboter?",
        ),
        options: [
            L("Turns on the spot", "Dreht sich auf der Stelle"),
            L("Drives straight ahead", "Fährt geradeaus"),
            L("Drives a wide curve forward", "Fährt eine weite Kurve nach vorn"),
            L("Stands still", "Steht still"),
        ],
        answer: 0,
    },
    {
        id: "ik-solutions",
        tier: "advanced",
        topic: L("Inverse kinematics", "Inverse Kinematik"),
        prompt: L(
            "A two-link planar arm should reach a point well inside its workspace. How many joint solutions are there?",
            "Ein ebener Arm mit zwei Gliedern soll einen Punkt mitten in seinem Arbeitsraum erreichen. Wie viele Gelenklösungen gibt es?",
        ),
        options: [
            L("Two: elbow up and elbow down", "Zwei: Ellbogen oben und unten"),
            L("Exactly one", "Genau eine", "solutions"),
            L("None", "Keine", "no solutions"),
            L("Infinitely many", "Unendlich viele", "solutions"),
        ],
        answer: 0,
    },
    {
        id: "pid-integral",
        tier: "pro",
        topic: same("PID"),
        prompt: L(
            "An arm sags a little below its target under gravity. Which PID term removes that lasting error?",
            "Ein Arm hängt unter der Schwerkraft dauerhaft etwas unter dem Ziel. Welcher PID-Anteil beseitigt das?",
        ),
        options: [
            L("I, the integral term", "I, der Integralanteil"),
            L("P, the proportional term", "P, der Proportionalanteil"),
            L("D, the derivative term", "D, der Differentialanteil"),
            L("None of them", "Keiner"),
        ],
        answer: 0,
    },
    {
        id: "pid-derivative",
        tier: "pro",
        topic: L("Damping", "Dämpfung", "making a control loop swing less"),
        prompt: L(
            "Which PID term damps overshoot by reacting to how fast the error changes?",
            "Welcher PID-Anteil dämpft das Überschwingen, weil er auf die Änderungsrate des Fehlers reagiert?",
        ),
        options: [same("D"), same("P"), same("I"), L("A bigger P", "Ein größeres P")],
        answer: 0,
    },
    {
        id: "jacobian",
        tier: "pro",
        topic: L("Jacobian", "Jacobi-Matrix"),
        prompt: L("What does an arm's Jacobian map?", "Was bildet die Jacobi-Matrix eines Arms ab?"),
        options: [
            L(
                "Joint velocities to the tool's velocity",
                "Gelenkgeschwindigkeiten auf die Geschwindigkeit des Werkzeugs",
            ),
            L("Joint angles to the tool's position", "Gelenkwinkel auf die Position des Werkzeugs"),
            L("Motor current to torque", "Motorstrom auf Drehmoment"),
            L("Camera pixels to a map", "Kamerapixel auf eine Karte"),
        ],
        answer: 0,
    },
    {
        id: "gearbox",
        tier: "pro",
        topic: L("Gears and torque", "Getriebe und Drehmoment"),
        prompt: L(
            "An ideal 10:1 reduction gearbox on a motor gives at the output…",
            "Ein ideales 10:1-Untersetzungsgetriebe an einem Motor liefert am Ausgang …",
        ),
        options: [
            L("10× the torque at 1/10 the speed", "10-faches Drehmoment bei 1/10 der Drehzahl"),
            L("10× the speed at 1/10 the torque", "10-fache Drehzahl bei 1/10 des Drehmoments"),
            L("10× both", "Beides 10-fach"),
            L("No change", "Keine Änderung"),
        ],
        answer: 0,
    },
    {
        id: "complementary-filter",
        tier: "pro",
        topic: L("Sensor fusion", "Sensorfusion"),
        prompt: L(
            "Tilt from an IMU: the gyro is trusted short-term. Why mix in the accelerometer?",
            "Neigung aus einer IMU: Dem Gyro vertraut man kurzfristig. Warum mischt man den Beschleunigungssensor dazu?",
        ),
        options: [
            L(
                "It does not drift, so it corrects the gyro over time",
                "Er driftet nicht und korrigiert das Gyro auf Dauer",
            ),
            L("It is less noisy than the gyro", "Er rauscht weniger als das Gyro"),
            L("It measures rotation speed directly", "Er misst die Drehgeschwindigkeit direkt"),
            L("It needs no calibration at all", "Er braucht nie eine Kalibrierung"),
        ],
        answer: 0,
    },
];

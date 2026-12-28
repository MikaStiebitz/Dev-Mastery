import { poseMatrix } from "~/lib/robotics";

import { l, same, value } from "./l";
import type { CourseContent } from "./types";

/**
 * Advanced: the mathematics of where things are. Angles and trigonometry, rotation matrices,
 * homogeneous transforms, forward and inverse kinematics of planar arms, and differential drive.
 * The calculator is part of every calculation level from here on.
 */
export const ADVANCED: CourseContent = {
    id: "advanced",
    tier: "advanced",
    title: l("Maths and kinematics", "Mathe und Kinematik"),
    description: l(
        "Trigonometry, rotation matrices, coordinate frames, forward and inverse kinematics of robot arms, and how wheeled robots move.",
        "Trigonometrie, Rotationsmatrizen, Koordinatensysteme, Vorwärts- und inverse Kinematik von Roboterarmen und wie Radroboter fahren.",
    ),
    levels: [
        {
            kind: "lesson",
            id: "frames-and-vectors",
            title: l("Points, vectors and frames", "Punkte, Vektoren und Koordinatensysteme"),
            summary: l("Every position is relative to some frame. Say which.", "Jede Position ist relativ zu einem Koordinatensystem. Sag, zu welchem."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "\"The cup is at (0.4, 0.2)\" means nothing until you say **where the origin is and which way the axes point**. That pair, an origin plus axes, is a **coordinate frame**. Robots juggle many: the world, the robot's base, every joint, the gripper, each sensor.",
                        "\"Die Tasse ist bei (0,4; 0,2)\" bedeutet nichts, solange du nicht sagst, **wo der Ursprung liegt und wohin die Achsen zeigen**. Dieses Paar aus Ursprung und Achsen ist ein **Koordinatensystem** (Frame). Roboter jonglieren mit vielen: Welt, Roboterbasis, jedes Gelenk, Greifer, jeder Sensor.",
                    ),
                },
                {
                    type: "table",
                    head: [l("Frame", "Frame", "coordinate frame, table heading"), l("Origin", "Ursprung", "origin of a coordinate frame, table heading"), l("Used for", "Wofür")],
                    rows: [
                        [l("World W", "Welt W"), l("A fixed point in the room", "Ein fester Punkt im Raum"), l("Maps, goals, other robots", "Karten, Ziele, andere Roboter")],
                        [l("Base B", "Basis B"), l("The robot's foot or centre", "Fuß oder Mitte des Roboters"), l("Where the arm reaches, where obstacles are relative to the robot", "Wohin der Arm reicht, wo Hindernisse relativ zum Roboter sind")],
                        [l("Tool T", "Werkzeug T"), l("A fixed point on the gripper", "Ein fester Punkt am Greifer"), l("What it holds, how it is turned", "Was er hält, wie er gedreht ist")],
                        [l("Sensor S", "Sensor S"), l("The camera or LiDAR", "Kamera oder LiDAR"), l("Everything the sensor reports", "Alles, was der Sensor meldet")],
                    ],
                },
                { type: "h", text: l("Points and vectors", "Punkte und Vektoren") },
                {
                    type: "p",
                    text: l(
                        "A **point** is a place; a **vector** is a displacement with a length and a direction. The vector from A to B is B − A; its length is √(Δx² + Δy²) (Pythagoras).",
                        "Ein **Punkt** ist ein Ort, ein **Vektor** eine Verschiebung mit Länge und Richtung. Der Vektor von A nach B ist B − A, seine Länge √(Δx² + Δy²) (Pythagoras).",
                    ),
                },
                { type: "formula", tex: "|v| = √(vx² + vy²)        a · b = ax·bx + ay·by = |a|·|b|·cos φ", note: l("a · b is the dot product of two vectors, a single number; φ is the angle between them. It is 0 when they are at right angles.", "a · b ist das Skalarprodukt zweier Vektoren, eine einzelne Zahl; φ ist der Winkel zwischen ihnen. Stehen sie senkrecht, ist es 0.") },
                {
                    type: "callout",
                    tone: "note",
                    title: l("Conventions in this app", "Konventionen in dieser App"),
                    text: l(
                        "x points right, y points up, angles are measured counter-clockwise from the x-axis, in degrees unless marked rad. Most robotics software (ROS, for instance) uses the same right-handed convention, but in radians.",
                        "x zeigt nach rechts, y nach oben, Winkel werden gegen den Uhrzeigersinn ab der x-Achse gemessen, in Grad, außer es steht rad dabei. Die meiste Robotik-Software (etwa ROS) nutzt dieselbe rechtshändige Konvention, aber im Bogenmaß.",
                    ),
                },
                { type: "links", items: [{ label: "3Blue1Brown: Vectors, what even are they?", href: "https://www.3blue1brown.com/lessons/vectors" }] },
            ],
            takeaways: [
                l("A coordinate means nothing without its frame.", "Eine Koordinate bedeutet nichts ohne ihr Koordinatensystem."),
                l("Robots have frames for world, base, tool and every sensor.", "Roboter haben Frames für Welt, Basis, Werkzeug und jeden Sensor."),
                l("Length of a vector: √(x² + y²).", "Länge eines Vektors: √(x² + y²)."),
            ],
        },
        {
            kind: "lesson",
            id: "angles-and-trig",
            title: l("Angles, sine, cosine and atan2", "Winkel, Sinus, Kosinus und atan2"),
            summary: l("The unit circle is the robot's protractor.", "Der Einheitskreis ist das Geodreieck des Roboters."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Walk around a circle of radius 1. At angle θ you are at (cos θ, sin θ). That is all sine and cosine are: the x and y of a direction. Scale by a length r and you get any point: (r·cos θ, r·sin θ).",
                        "Lauf einen Kreis mit Radius 1 ab. Beim Winkel θ bist du bei (cos θ, sin θ). Mehr sind Sinus und Kosinus nicht: x und y einer Richtung. Mit einer Länge r skaliert bekommst du jeden Punkt: (r·cos θ, r·sin θ).",
                    ),
                },
                { type: "demo", demo: "unit-circle" },
                { type: "formula", tex: "x = r · cos θ      y = r · sin θ\nr = √(x² + y²)      θ = atan2(y, x)", note: l("Polar to Cartesian and back.", "Polar nach kartesisch und zurück.") },
                { type: "h", text: l("Degrees and radians", "Grad und Bogenmaß") },
                { type: "formula", tex: "rad = deg · π / 180      180° = π rad" },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Programming languages compute sin and cos in **radians**. `Math.sin(90)` is 0.894, not 1. Convert first. The calculator here has a DEG/RAD switch for the same reason.",
                        "Programmiersprachen rechnen sin und cos im **Bogenmaß**. `Math.sin(90)` ist 0,894, nicht 1. Erst umrechnen. Der Taschenrechner hier hat aus demselben Grund einen DEG/RAD-Schalter.",
                    ),
                },
                { type: "h", text: l("Why atan2 and not atan", "Warum atan2 und nicht atan") },
                {
                    type: "p",
                    text: l(
                        "atan(y / x) cannot tell (1, 1) from (−1, −1): both give 45°. **atan2(y, x)** looks at both signs and returns the right angle in all four quadrants, from −180° to 180°. In robotics you almost always want atan2.",
                        "atan(y / x) kann (1; 1) und (−1; −1) nicht unterscheiden: Beide ergeben 45°. **atan2(y, x)** schaut auf beide Vorzeichen und liefert in allen vier Quadranten den richtigen Winkel, von −180° bis 180°. In der Robotik willst du fast immer atan2.",
                    ),
                },
                {
                    type: "code",
                    label: "Python",
                    comments: [l("wrong quadrant!", "falscher Quadrant!")],
                    code: "import math\nx, y = -3.0, 4.0\nr = math.hypot(x, y)                 # 5.0\ntheta = math.degrees(math.atan2(y, x)) # 126.87\nwrong = math.degrees(math.atan(y / x)) # -53.13  (wrong quadrant!)",
                },
                { type: "links", items: [{ label: "Wikipedia: atan2", href: "https://en.wikipedia.org/wiki/Atan2" }] },
            ],
            takeaways: [
                l("(cos θ, sin θ) is the direction θ on the unit circle.", "(cos θ, sin θ) ist die Richtung θ auf dem Einheitskreis."),
                l("Code wants radians: rad = deg · π / 180.", "Code will Bogenmaß: rad = deg · π / 180."),
                l("Use atan2(y, x) for angles: it knows the quadrant.", "Nutze atan2(y, x) für Winkel: Es kennt den Quadranten."),
            ],
        },
        {
            kind: "exercise",
            id: "trig-practice",
            title: l("Polar, Cartesian, atan2", "Polar, kartesisch, atan2"),
            summary: l("Four conversions with the calculator.", "Vier Umrechnungen mit dem Taschenrechner."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "A LiDAR reports obstacles as a distance and an angle. Your planner wants x and y, and your arm wants the angle to a point. Convert. The calculator works in degrees (DEG).",
                    "Ein LiDAR meldet Hindernisse als Abstand und Winkel. Dein Planer will x und y, dein Arm den Winkel zu einem Punkt. Rechne um. Der Taschenrechner arbeitet in Grad (DEG).",
                ),
                calculator: true,
                parts: [
                    { id: "x", prompt: l("Obstacle at r = 2.5 m, θ = 40°. Its x?", "Hindernis bei r = 2,5 m, θ = 40°. Sein x?"), answer: 1.915, tolerance: 0.01, unit: "m" },
                    { id: "y", prompt: l("And its y?", "Und sein y?"), answer: 1.607, tolerance: 0.01, unit: "m" },
                    { id: "r", prompt: l("A point at (−3, 4). Its distance from the origin?", "Ein Punkt bei (−3; 4). Sein Abstand zum Ursprung?"), answer: 5, tolerance: 0.01, unit: "m" },
                    {
                        id: "theta",
                        prompt: l("And its angle, measured from the x-axis?", "Und sein Winkel, gemessen ab der x-Achse?"),
                        answer: 126.87,
                        tolerance: 0.1,
                        unit: "°",
                        hint: l("atan(4 / −3) lands in the wrong quadrant. Use atan2(4; −3).", "atan(4 / −3) landet im falschen Quadranten. Nimm atan2(4; −3)."),
                    },
                ],
                explain: l(
                    "2.5 · cos 40° = 1.915, 2.5 · sin 40° = 1.607. √(9 + 16) = 5. atan2(4, −3) = 126.87°, while atan(4 / −3) = −53.13° would point the arm into the opposite quadrant.",
                    "2,5 · cos 40° = 1,915, 2,5 · sin 40° = 1,607. √(9 + 16) = 5. atan2(4; −3) = 126,87°, während atan(4 / −3) = −53,13° den Arm in den gegenüberliegenden Quadranten schicken würde.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "rotation-matrices",
            title: l("Rotation matrices", "Rotationsmatrizen"),
            summary: l("Turning a point by θ is one matrix multiplication.", "Einen Punkt um θ drehen ist eine Matrixmultiplikation."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "To turn a point (x, y) by θ around the origin, each new coordinate is a mix of the old ones. Written as a matrix, it is the most used formula in robotics:",
                        "Um einen Punkt (x, y) um θ um den Ursprung zu drehen, ist jede neue Koordinate eine Mischung der alten. Als Matrix geschrieben ist es die meistgenutzte Formel der Robotik:",
                    ),
                },
                { type: "formula", tex: "R(θ) = | cos θ  −sin θ |\n       | sin θ   cos θ |\n\nx' = x·cos θ − y·sin θ\ny' = x·sin θ + y·cos θ" },
                {
                    type: "p",
                    text: l(
                        "The columns of R are where the x-axis and the y-axis end up after the rotation. That is the trick to remember it: the first column is (cos θ, sin θ), the direction θ; the second is that direction turned another 90°.",
                        "Die Spalten von R sind die Stellen, an denen x-Achse und y-Achse nach der Drehung landen. So merkst du sie dir: Die erste Spalte ist (cos θ, sin θ), die Richtung θ; die zweite ist diese Richtung um weitere 90° gedreht.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("**R(α) · R(β) = R(α + β)**: two rotations in a row add their angles (in 2D).", "**R(α) · R(β) = R(α + β)**: Zwei Drehungen hintereinander addieren ihre Winkel (in 2D)."),
                        l("**R⁻¹ = Rᵀ = R(−θ)**: undoing a rotation is just transposing the matrix (swapping rows and columns).", "**R⁻¹ = Rᵀ = R(−θ)**: Eine Drehung rückgängig machen heißt nur, die Matrix zu transponieren (Zeilen und Spalten zu tauschen)."),
                        l("**det R = 1**: rotations never stretch or mirror.", "**det R = 1**: Drehungen strecken oder spiegeln nie."),
                    ],
                },
                {
                    type: "code",
                    label: "Python",
                    code: "import math\n\ndef rotate(x, y, deg):\n    t = math.radians(deg)\n    c, s = math.cos(t), math.sin(t)\n    return (c * x - s * y, s * x + c * y)\n\nrotate(2, 0, 30)   # (1.732, 1.0)",
                },
                { type: "links", items: [{ label: "3Blue1Brown: Linear transformations and matrices", href: "https://www.3blue1brown.com/lessons/linear-transformations" }] },
            ],
            takeaways: [
                same("R(θ) = [[cos, −sin], [sin, cos]]."),
                l("Its columns are the rotated axes.", "Ihre Spalten sind die gedrehten Achsen."),
                l("The inverse of a rotation is its transpose.", "Die Inverse einer Drehung ist ihre Transponierte."),
            ],
        },
        {
            kind: "exercise",
            id: "rotate-points",
            title: l("Rotate by hand", "Von Hand drehen"),
            summary: l("Apply R(θ) to three points.", "Wende R(θ) auf drei Punkte an."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Your robot turns in place at the origin, and everything mounted on it turns with it. Where do these points on the robot end up? Rotate each one around the origin.",
                    "Dein Roboter dreht sich im Ursprung auf der Stelle, und alles, was auf ihm montiert ist, dreht sich mit. Wo landen dabei diese Punkte des Roboters? Drehe jeden um den Ursprung.",
                ),
                calculator: true,
                parts: [
                    { id: "a-x", prompt: l("(2, 0) rotated by 30°: x'", "(2; 0) um 30° gedreht: x'"), answer: 1.732, tolerance: 0.01 },
                    { id: "a-y", prompt: l("(2, 0) rotated by 30°: y'", "(2; 0) um 30° gedreht: y'"), answer: 1, tolerance: 0.01 },
                    {
                        id: "b-x",
                        prompt: l("(1, 2) rotated by 90°: x'", "(1; 2) um 90° gedreht: x'"),
                        answer: -2,
                        tolerance: 0.01,
                        hint: l("cos 90° = 0 and sin 90° = 1, so x' = −y.", "cos 90° = 0 und sin 90° = 1, also x' = −y."),
                    },
                    { id: "b-y", prompt: l("(1, 2) rotated by 90°: y'", "(1; 2) um 90° gedreht: y'"), answer: 1, tolerance: 0.01 },
                    { id: "c-x", prompt: l("(3, 1) rotated by −45°: x'", "(3; 1) um −45° gedreht: x'"), answer: 2.828, tolerance: 0.01 },
                    { id: "c-y", prompt: l("(3, 1) rotated by −45°: y'", "(3; 1) um −45° gedreht: y'"), answer: -1.414, tolerance: 0.01 },
                ],
                explain: l(
                    "(2·cos 30°, 2·sin 30°) = (1.732, 1). A 90° turn maps (x, y) to (−y, x) = (−2, 1). For −45°: x' = 3·0.707 + 1·0.707 = 2.828, y' = −3·0.707 + 1·0.707 = −1.414. Turning clockwise just flips the sign of sin.",
                    "(2·cos 30°, 2·sin 30°) = (1,732; 1). Eine 90°-Drehung macht aus (x, y) den Punkt (−y, x) = (−2; 1). Für −45°: x' = 3·0,707 + 1·0,707 = 2,828, y' = −3·0,707 + 1·0,707 = −1,414. Im Uhrzeigersinn dreht sich nur das Vorzeichen von sin um.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "homogeneous-transforms",
            title: l("Homogeneous transforms", "Homogene Transformationen"),
            summary: l("Rotation and translation in one 3×3 matrix.", "Drehung und Verschiebung in einer 3×3-Matrix."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A frame sits somewhere and is turned somehow: a **pose** (x, y, θ). To take a point p given in that frame into the parent frame, rotate it, then shift it:",
                        "Ein Frame liegt irgendwo und ist irgendwie gedreht: eine **Pose** (x, y, θ). Um einen Punkt p aus diesem Frame in den übergeordneten (den Eltern-Frame) zu bringen, drehst du ihn und verschiebst ihn dann:",
                    ),
                },
                { type: "formula", tex: l("p_parent = R(θ) · p_local + t", "p_Eltern = R(θ) · p_lokal + t") },
                {
                    type: "p",
                    text: l(
                        "Add a 1 as a third coordinate and both steps become one matrix. That **homogeneous transform** T is how robots store poses, because chaining frames becomes plain multiplication.",
                        "Hänge eine 1 als dritte Koordinate an, und beide Schritte werden eine Matrix. Diese **homogene Transformation** T ist die Art, wie Roboter Posen speichern, weil das Verketten von Frames zur einfachen Multiplikation wird.",
                    ),
                },
                { type: "formula", tex: "T = | cos θ  −sin θ  tx |\n    | sin θ   cos θ  ty |\n    |   0       0     1 |\n\n| x' |       | x |\n| y' | = T · | y |\n| 1  |       | 1 |" },
                { type: "demo", demo: "frame", caption: l("The point p is fixed in the tool frame T at (1.5, 0.5). Move and turn T and watch where p lands in the world W.", "Der Punkt p ist im Werkzeug-Frame T bei (1,5; 0,5) fest. Verschiebe und drehe T und beobachte, wo p in der Welt W landet.") },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Order matters. Rotating then translating is not the same as translating then rotating. T always means: first rotate about the frame's own origin, then move that origin to (tx, ty).",
                        "Die Reihenfolge zählt. Erst drehen, dann verschieben ist nicht dasselbe wie erst verschieben, dann drehen. T bedeutet immer: erst um den eigenen Ursprung drehen, dann diesen Ursprung nach (tx, ty) schieben.",
                    ),
                },
                { type: "links", items: [{ label: "Modern Robotics, chapter 3: Rigid-Body Motions", href: "https://hades.mech.northwestern.edu/index.php/Modern_Robotics" }] },
            ],
            takeaways: [
                l("A pose is (x, y, θ); as a matrix it is T = [[R, t], [0, 1]].", "Eine Pose ist (x, y, θ); als Matrix T = [[R, t], [0, 1]]."),
                l("p_parent = R · p_local + t.", "p_Eltern = R · p_lokal + t."),
                l("Rotate first, then translate.", "Erst drehen, dann verschieben."),
            ],
        },
        {
            kind: "exercise",
            id: "place-the-gripper-frame",
            title: l("Place the gripper frame", "Den Greifer-Frame platzieren"),
            summary: l("Turn and move T until the fingertip lands on the target.", "Drehe und verschiebe T, bis die Fingerspitze im Ziel landet."),
            exercise: {
                kind: "frame",
                scenario: l(
                    "The gripper's fingertip p is 1 unit ahead of the gripper frame's origin: p = (1, 0) in T. The fingertip must touch the button at (4, 3) in the world, and the gripper must point straight up (θ = 90°).",
                    "Die Fingerspitze p des Greifers liegt 1 Einheit vor dem Ursprung des Greifer-Frames: p = (1; 0) in T. Die Fingerspitze soll den Knopf bei (4; 3) in der Welt berühren, und der Greifer soll gerade nach oben zeigen (θ = 90°).",
                ),
                point: [1, 0],
                target: [4, 3],
                heading: 90,
                tolerance: 0.05,
                start: { x: 0, y: 0, theta: 0 },
                explain: l(
                    "With θ = 90°, R · (1, 0) = (0, 1): the fingertip is one unit above the origin of T. So t = (4, 3) − (0, 1) = (4, 2). Solving for the frame's position by subtracting the rotated offset is exactly what a robot does when it knows where the tool tip has to go.",
                    "Mit θ = 90° ist R · (1; 0) = (0; 1): Die Fingerspitze liegt eine Einheit über dem Ursprung von T. Also t = (4; 3) − (0; 1) = (4; 2). Die Frame-Position zu finden, indem man den gedrehten Versatz abzieht, ist genau das, was ein Roboter tut, wenn er weiß, wohin die Werkzeugspitze muss.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "frame-upside-down",
            title: l("Reach from above", "Von oben greifen"),
            summary: l("A turned frame with an offset in two directions.", "Ein gedrehter Frame mit Versatz in zwei Richtungen."),
            exercise: {
                kind: "frame",
                scenario: l(
                    "A suction cup sits at p = (2, 1) in the tool frame T. The robot has to approach the part at (1, 4) with the tool turned half a turn round, θ = 180°. Place T.",
                    "Ein Sauggreifer sitzt bei p = (2; 1) im Werkzeug-Frame T. Der Roboter soll das Teil bei (1; 4) mit komplett umgedrehtem Werkzeug anfahren, θ = 180°. Platziere T.",
                ),
                point: [2, 1],
                target: [1, 4],
                heading: 180,
                tolerance: 0.05,
                start: { x: 0, y: 0, theta: 0 },
                explain: l(
                    "R(180°) · (2, 1) = (−2, −1). So t = (1, 4) − (−2, −1) = (3, 5). A 180° turn flips both coordinates of the offset; check that against the drawing: the cup now sits left of and below T's origin.",
                    "R(180°) · (2; 1) = (−2; −1). Also t = (1; 4) − (−2; −1) = (3; 5). Eine 180°-Drehung kehrt beide Koordinaten des Versatzes um; prüfe das an der Zeichnung: Der Sauger liegt jetzt links unterhalb des Ursprungs von T.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "chaining-transforms",
            title: l("Chaining frames", "Frames verketten"),
            summary: l("World → robot → sensor: multiply the transforms.", "Welt → Roboter → Sensor: Transformationen multiplizieren."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A robot at pose T_WB in the world sees an obstacle at p_B in its own frame. Where is the obstacle in the world? Apply the robot's transform: **p_W = T_WB · p_B**. With a sensor mounted on the robot, chain one more: **T_WS = T_WB · T_BS**.",
                        "Ein Roboter mit Pose T_WB in der Welt sieht ein Hindernis bei p_B in seinem eigenen Frame. Wo ist das Hindernis in der Welt? Wende die Transformation des Roboters an: **p_W = T_WB · p_B**. Bei einem am Roboter montierten Sensor kommt eine dazu: **T_WS = T_WB · T_BS**.",
                    ),
                },
                { type: "formula", tex: "T_WS = T_WB · T_BS        p_W = T_WS · p_S", note: l("Read the indices like dominoes: the inner letters must match and cancel (W B · B S = W S). In a matrix product, each entry is one row of the left matrix times one column of the right one, summed.", "Lies die Indizes wie Dominosteine: Die inneren Buchstaben müssen passen und fallen weg (W B · B S = W S). Im Matrixprodukt ist jeder Eintrag eine Zeile der linken Matrix mal eine Spalte der rechten, aufsummiert.") },
                {
                    type: "p",
                    text: l(
                        "For two transforms the product has a fixed shape. The top-left 2×2 block is the two rotations multiplied (in the plane the angles simply add). The right column is the sensor's position in the world: the offset t_BS turned by the robot's rotation, plus the robot's position t_WB. The last row stays (0, 0, 1).",
                        "Bei zwei Transformationen hat das Produkt eine feste Form. Der 2×2-Block oben links ist das Produkt der beiden Drehungen (in der Ebene addieren sich die Winkel einfach). Die rechte Spalte ist die Position des Sensors in der Welt: der Versatz t_BS mit der Drehung des Roboters gedreht, plus die Position t_WB des Roboters. Die letzte Zeile bleibt (0; 0; 1).",
                    ),
                },
                { type: "formula", tex: "T_WB · T_BS = | R_WB·R_BS   R_WB·t_BS + t_WB |\n              |     0               1         |" },
                {
                    type: "p",
                    text: l(
                        "The other way round, to ask \"where is this world point as seen by the robot?\", you need the **inverse**: p_B = T_WB⁻¹ · p_W. For a rotation plus translation the inverse is cheap:",
                        "Andersherum, für \"wo liegt dieser Weltpunkt aus Sicht des Roboters?\", brauchst du die **Inverse**: p_B = T_WB⁻¹ · p_W. Für Drehung plus Verschiebung ist sie billig:",
                    ),
                },
                { type: "formula", tex: "T⁻¹ = | Rᵀ   −Rᵀ·t |\n      | 0      1   |" },
                {
                    type: "code",
                    label: "Python (numpy)",
                    comments: [
                        l("robot in the world", "Roboter in der Welt"),
                        l("obstacle seen by the robot", "Hindernis, vom Roboter aus gesehen"),
                    ],
                    code: "import numpy as np\n\ndef pose(x, y, deg):\n    t = np.radians(deg)\n    return np.array([[np.cos(t), -np.sin(t), x],\n                     [np.sin(t),  np.cos(t), y],\n                     [0,          0,         1]])\n\nT_WB = pose(2, 1, 90)        # robot in the world\np_B = np.array([1.5, 0, 1])  # obstacle seen by the robot\np_W = T_WB @ p_B             # -> [2. , 2.5, 1. ]",
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "ROS keeps every frame of a robot in a tree called **tf**. Ask it for any pair of frames and it multiplies the chain for you. Knowing what it does under the hood is what makes the bugs findable.",
                        "ROS hält alle Frames eines Roboters in einem Baum namens **tf**. Frag nach einem beliebigen Paar, und er multipliziert die Kette für dich. Zu wissen, was er darunter tut, macht die Fehler auffindbar.",
                    ),
                },
            ],
            takeaways: [
                l("p_W = T_WB · p_B: inner indices cancel.", "p_W = T_WB · p_B: Innere Indizes fallen weg."),
                l("Chains multiply: T_WS = T_WB · T_BS.", "Ketten multiplizieren sich: T_WS = T_WB · T_BS."),
                l("Going the other way needs the inverse: Rᵀ and −Rᵀ·t.", "Der umgekehrte Weg braucht die Inverse: Rᵀ und −Rᵀ·t."),
            ],
        },
        {
            kind: "exercise",
            id: "sensor-to-world",
            title: l("From the robot's view to the map", "Vom Roboterblick auf die Karte"),
            summary: l("Two obstacles, two robot poses.", "Zwei Hindernisse, zwei Roboterposen."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "Your robot reports obstacles in its own frame (x forward, y to the left). Put them on the world map.",
                    "Dein Roboter meldet Hindernisse in seinem eigenen Frame (x nach vorn, y nach links). Trag sie in die Weltkarte ein.",
                ),
                given: [
                    { label: l("Case A: robot pose", "Fall A: Roboterpose"), value: value("(2, 1), 90°", "(2; 1), 90°") },
                    { label: l("Case A: obstacle in robot frame", "Fall A: Hindernis im Roboter-Frame"), value: value("(1.5, 0)", "(1,5; 0)") },
                    { label: l("Case B: robot pose", "Fall B: Roboterpose"), value: value("(4, −1), 30°", "(4; −1), 30°") },
                    { label: l("Case B: obstacle in robot frame", "Fall B: Hindernis im Roboter-Frame"), value: value("(2, 0.5)", "(2; 0,5)") },
                ],
                calculator: true,
                parts: [
                    { id: "a-x", prompt: l("Case A: world x", "Fall A: Welt-x"), answer: 2, tolerance: 0.01, unit: "m" },
                    { id: "a-y", prompt: l("Case A: world y", "Fall A: Welt-y"), answer: 2.5, tolerance: 0.01, unit: "m" },
                    {
                        id: "b-x",
                        prompt: l("Case B: world x", "Fall B: Welt-x"),
                        answer: 5.482,
                        tolerance: 0.01,
                        unit: "m",
                        hint: value("x_W = 4 + 2·cos 30° − 0.5·sin 30°.", "x_W = 4 + 2·cos 30° − 0,5·sin 30°."),
                    },
                    { id: "b-y", prompt: l("Case B: world y", "Fall B: Welt-y"), answer: 0.433, tolerance: 0.01, unit: "m" },
                ],
                explain: l(
                    "A: facing 90° the robot's forward is world +y, so 1.5 m ahead is (2, 1 + 1.5) = (2, 2.5). B: R(30°)·(2, 0.5) = (1.482, 1.433), plus (4, −1) gives (5.482, 0.433). Rotate with the robot's heading, then add its position.",
                    "A: Bei 90° zeigt das Vorne des Roboters in Welt-+y, 1,5 m voraus ist also (2; 1 + 1,5) = (2; 2,5). B: R(30°)·(2; 0,5) = (1,482; 1,433), plus (4; −1) ergibt (5,482; 0,433). Mit der Ausrichtung des Roboters drehen, dann seine Position addieren.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "chain-matrices",
            title: l("Multiply the transforms", "Die Transformationen multiplizieren"),
            summary: l("Chain T_WB · T_BS entry by entry.", "T_WB · T_BS Eintrag für Eintrag verketten."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "A robot stands at (2, 1) m, turned by 30°. A distance sensor sits 0.4 m in front of the robot's centre and 0.2 m to its left, turned by 60°. Multiply T_WS = T_WB · T_BS, then put the point the sensor sees, p_S = (1.5, 0.5) m, on the world map.",
                    "Ein Roboter steht bei (2; 1) m, um 30° gedreht. Ein Abstandssensor sitzt 0,4 m vor der Robotermitte und 0,2 m links davon, um 60° gedreht. Multipliziere T_WS = T_WB · T_BS und trag dann den Punkt, den der Sensor sieht, p_S = (1,5; 0,5) m, in die Weltkarte ein.",
                ),
                matrices: [
                    { label: "T_WB", rows: poseMatrix({ x: 2, y: 1, theta: 30 }) },
                    { label: "T_BS", rows: poseMatrix({ x: 0.4, y: 0.2, theta: 60 }) },
                ],
                calculator: true,
                parts: [
                    { id: "r11", prompt: l("T_WS: row 1, column 1", "T_WS: Zeile 1, Spalte 1"), answer: 0, tolerance: 0.01, hint: l("Row 1 of T_WB times column 1 of T_BS: multiply the pairs and add.", "Zeile 1 von T_WB mal Spalte 1 von T_BS: paarweise multiplizieren und addieren.") },
                    { id: "r12", prompt: l("T_WS: row 1, column 2", "T_WS: Zeile 1, Spalte 2"), answer: -1, tolerance: 0.01 },
                    { id: "tx", prompt: l("T_WS: row 1, column 3 (the sensor's world x)", "T_WS: Zeile 1, Spalte 3 (Welt-x des Sensors)"), answer: 2.246, tolerance: 0.01, unit: "m", hint: l("The third column of T_BS is (0.4, 0.2, 1): the last 1 brings in the robot's position.", "Die dritte Spalte von T_BS ist (0,4; 0,2; 1): Die letzte 1 bringt die Position des Roboters hinein.") },
                    { id: "r21", prompt: l("T_WS: row 2, column 1", "T_WS: Zeile 2, Spalte 1"), answer: 1, tolerance: 0.01 },
                    { id: "r22", prompt: l("T_WS: row 2, column 2", "T_WS: Zeile 2, Spalte 2"), answer: 0, tolerance: 0.01 },
                    { id: "ty", prompt: l("T_WS: row 2, column 3 (the sensor's world y)", "T_WS: Zeile 2, Spalte 3 (Welt-y des Sensors)"), answer: 1.373, tolerance: 0.01, unit: "m" },
                    { id: "px", prompt: l("The seen point in the world: x", "Der gesehene Punkt in der Welt: x"), answer: 1.746, tolerance: 0.01, unit: "m", hint: l("p_W = T_WS · (1.5, 0.5, 1).", "p_W = T_WS · (1,5; 0,5; 1).") },
                    { id: "py", prompt: l("The seen point in the world: y", "Der gesehene Punkt in der Welt: y"), answer: 2.873, tolerance: 0.01, unit: "m" },
                ],
                explain: l(
                    "Rotation block: 0.866 · 0.5 − 0.5 · 0.866 = 0 and 0.866 · (−0.866) − 0.5 · 0.5 = −1, a turn by 30° + 60° = 90°. Position: x = 0.866 · 0.4 − 0.5 · 0.2 + 2 = 2.246, y = 0.5 · 0.4 + 0.866 · 0.2 + 1 = 1.373. The point: x = 0 · 1.5 − 1 · 0.5 + 2.246 = 1.746, y = 1 · 1.5 + 0 · 0.5 + 1.373 = 2.873. Order matters: T_BS · T_WB puts the translation at (0.534, 2.432), which is not where the sensor is.",
                    "Drehblock: 0,866 · 0,5 − 0,5 · 0,866 = 0 und 0,866 · (−0,866) − 0,5 · 0,5 = −1, eine Drehung um 30° + 60° = 90°. Position: x = 0,866 · 0,4 − 0,5 · 0,2 + 2 = 2,246, y = 0,5 · 0,4 + 0,866 · 0,2 + 1 = 1,373. Der Punkt: x = 0 · 1,5 − 1 · 0,5 + 2,246 = 1,746, y = 1 · 1,5 + 0 · 0,5 + 1,373 = 2,873. Die Reihenfolge zählt: T_BS · T_WB ergibt die Verschiebung (0,534; 2,432), und dort ist der Sensor nicht.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "forward-kinematics",
            title: l("Forward kinematics", "Vorwärtskinematik"),
            summary: l("Joint angles in, gripper position out.", "Gelenkwinkel rein, Greiferposition raus."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "A planar arm with two links of length L1 and L2 and two rotary joints. θ1 is the shoulder angle from the x-axis, θ2 the elbow angle **relative to the first link**. Where is the gripper? Walk along the links: each adds its length in its absolute direction.",
                        "Ein ebener Arm mit zwei Gliedern der Längen L1 und L2 und zwei Drehgelenken. θ1 ist der Schulterwinkel ab der x-Achse, θ2 der Ellbogenwinkel **relativ zum ersten Glied**. Wo ist der Greifer? Lauf die Glieder entlang: Jedes addiert seine Länge in seiner absoluten Richtung.",
                    ),
                },
                { type: "formula", tex: "x = L1·cos θ1 + L2·cos(θ1 + θ2)\ny = L1·sin θ1 + L2·sin(θ1 + θ2)", note: l("The second link's absolute angle is θ1 + θ2. That is the whole idea.", "Der absolute Winkel des zweiten Glieds ist θ1 + θ2. Das ist die ganze Idee.") },
                { type: "demo", demo: "arm-fk", caption: l("The shaded ring is the workspace: every point the gripper can reach.", "Der schattierte Ring ist der Arbeitsraum: jeder Punkt, den der Greifer erreichen kann.") },
                {
                    type: "list",
                    items: [
                        l("**Workspace**: the gripper reaches every distance from |L1 − L2| to L1 + L2. A ring for two links.", "**Arbeitsraum**: Der Greifer erreicht jeden Abstand von |L1 − L2| bis L1 + L2. Ein Ring bei zwei Gliedern."),
                        l("**More joints**: keep adding terms. With n links, the angle of link k is θ1 + … + θk.", "**Mehr Gelenke**: Einfach Terme ergänzen. Bei n Gliedern ist der Winkel von Glied k gleich θ1 + … + θk."),
                        l("Forward kinematics always has **exactly one answer**. The reverse question does not.", "Die Vorwärtskinematik hat immer **genau eine Antwort**. Die umgekehrte Frage nicht."),
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "In 3D, industrial arms describe each joint with four **Denavit–Hartenberg (DH) parameters** and multiply one 4×4 transform per joint. It is the same walk along the links, just with matrices.",
                        "In 3D beschreiben Industriearme jedes Gelenk mit vier **Denavit-Hartenberg-Parametern (DH)** und multiplizieren eine 4×4-Transformation pro Gelenk. Es ist derselbe Gang entlang der Glieder, nur mit Matrizen.",
                    ),
                },
            ],
            takeaways: [
                l("x = L1·cos θ1 + L2·cos(θ1 + θ2), y likewise with sin.", "x = L1·cos θ1 + L2·cos(θ1 + θ2), y genauso mit sin."),
                l("Joint angles are relative; absolute angles add up.", "Gelenkwinkel sind relativ; absolute Winkel addieren sich."),
                l("A two-link arm reaches a ring from |L1 − L2| to L1 + L2.", "Ein zweigliedriger Arm erreicht einen Ring von |L1 − L2| bis L1 + L2."),
            ],
        },
        {
            kind: "exercise",
            id: "reach-with-joints",
            title: l("Steer the joints", "Die Gelenke steuern"),
            summary: l("Two targets, two sliders, feel how the joints interact.", "Zwei Ziele, zwei Regler, spüre, wie die Gelenke zusammenspielen."),
            exercise: {
                kind: "arm",
                scenario: l(
                    "Drive the arm (L1 = 2, L2 = 1.5) with the joint sliders until the gripper sits on each target. The second target must be reached with the elbow up: the arm bends clockwise at the elbow, so θ2 is negative.",
                    "Fahre den Arm (L1 = 2, L2 = 1,5) mit den Gelenkreglern, bis der Greifer auf jedem Ziel sitzt. Das zweite Ziel soll mit dem Ellbogen oben erreicht werden: Der Arm knickt am Ellbogen im Uhrzeigersinn, θ2 ist also negativ.",
                ),
                links: [2, 1.5],
                targets: [{ point: [2.5, 1.5] }, { point: [1, 2.5], elbow: "up" }],
                input: "sliders",
                tolerance: 0.1,
                explain: l(
                    "You probably moved θ1 to aim and θ2 to adjust the distance. Inverse kinematics, which you meet soon, splits the job the same way: θ2 depends only on the distance to the target, θ1 then aims. For (1, 2.5) elbow up, θ1 ≈ 102° and θ2 ≈ −80°.",
                    "Wahrscheinlich hast du θ1 zum Zielen und θ2 für den Abstand benutzt. Die inverse Kinematik, die bald drankommt, teilt die Arbeit genauso auf: θ2 hängt nur vom Abstand zum Ziel ab, θ1 zielt danach. Für (1; 2,5) mit Ellbogen oben sind θ1 ≈ 102° und θ2 ≈ −80°.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "fk-practice",
            title: l("Compute the gripper position", "Die Greiferposition berechnen"),
            summary: l("Forward kinematics with pen and calculator.", "Vorwärtskinematik mit Stift und Taschenrechner."),
            exercise: {
                kind: "numeric",
                scenario: l(
                    "The arm has L1 = 2 m and L2 = 1.5 m. The encoders report θ1 = 30° and θ2 = 45°. Where are the elbow and the gripper?",
                    "Der Arm hat L1 = 2 m und L2 = 1,5 m. Die Encoder melden θ1 = 30° und θ2 = 45°. Wo sind Ellbogen und Greifer?",
                ),
                calculator: true,
                parts: [
                    { id: "elbow-x", prompt: l("Elbow x", "Ellbogen x"), answer: 1.732, tolerance: 0.01, unit: "m" },
                    { id: "elbow-y", prompt: l("Elbow y", "Ellbogen y"), answer: 1, tolerance: 0.01, unit: "m" },
                    {
                        id: "tip-x",
                        prompt: l("Gripper x", "Greifer x"),
                        answer: 2.12,
                        tolerance: 0.01,
                        unit: "m",
                        hint: l("The second link points at θ1 + θ2 = 75°.", "Das zweite Glied zeigt in Richtung θ1 + θ2 = 75°."),
                    },
                    { id: "tip-y", prompt: l("Gripper y", "Greifer y"), answer: 2.449, tolerance: 0.01, unit: "m" },
                ],
                explain: l(
                    "Elbow: (2·cos 30°, 2·sin 30°) = (1.732, 1). Gripper: add (1.5·cos 75°, 1.5·sin 75°) = (0.388, 1.449), giving (2.120, 2.449). The most common mistake is using θ2 = 45° alone for the second link.",
                    "Ellbogen: (2·cos 30°, 2·sin 30°) = (1,732; 1). Greifer: (1,5·cos 75°, 1,5·sin 75°) = (0,388; 1,449) dazu ergibt (2,120; 2,449). Der häufigste Fehler ist, für das zweite Glied nur θ2 = 45° zu nehmen.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "inverse-kinematics",
            title: l("Inverse kinematics", "Inverse Kinematik"),
            summary: l("Where should the gripper go? Find the joint angles.", "Wohin soll der Greifer? Finde die Gelenkwinkel."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "The task gives a target point; the motors need angles. **Inverse kinematics (IK)** answers: which θ1, θ2 put the gripper at (x, y)? For two links there is a neat geometric solution.",
                        "Die Aufgabe nennt einen Zielpunkt, die Motoren brauchen Winkel. Die **inverse Kinematik (IK)** beantwortet: Welche θ1, θ2 bringen den Greifer nach (x, y)? Für zwei Glieder gibt es eine schöne geometrische Lösung.",
                    ),
                },
                { type: "h", text: l("Step 1: the elbow from the distance", "Schritt 1: der Ellbogen aus dem Abstand") },
                {
                    type: "p",
                    text: l(
                        "Base, elbow and gripper form a triangle with sides L1, L2 and the distance d = √(x² + y²). The law of cosines gives the elbow angle:",
                        "Basis, Ellbogen und Greifer bilden ein Dreieck mit den Seiten L1, L2 und dem Abstand d = √(x² + y²). Der Kosinussatz liefert den Ellbogenwinkel:",
                    ),
                },
                { type: "formula", tex: "cos θ2 = (x² + y² − L1² − L2²) / (2·L1·L2)\nθ2 = ± acos(…)", note: l("acos is the inverse cosine: the angle that has this cosine. If the right side is above 1 or below −1, the target is out of reach.", "acos ist der Arkuskosinus: der Winkel, der diesen Kosinus hat. Ist die rechte Seite größer als 1 oder kleiner als −1, liegt das Ziel außer Reichweite.") },
                { type: "h", text: l("Step 2: the shoulder aims", "Schritt 2: die Schulter zielt") },
                { type: "formula", tex: "θ1 = atan2(y, x) − atan2(L2·sin θ2, L1 + L2·cos θ2)", note: l("Direction to the target minus the angle the bent arm adds.", "Richtung zum Ziel minus den Winkel, den der gebeugte Arm dazugibt.") },
                { type: "demo", demo: "arm-ik", caption: l("Drag the target. The bright arm is the chosen solution, the faint one the other. Leave the ring and there is none.", "Zieh das Ziel. Der helle Arm ist die gewählte Lösung, der blasse die andere. Verlass den Ring, und es gibt keine.") },
                {
                    type: "table",
                    head: [l("Case", "Fall", "where the target lies, table heading"), l("Solutions", "Lösungen", "number of solutions, table heading")],
                    rows: [
                        [l("Inside the ring", "Im Ring"), l("Two: elbow up (θ2 < 0) and elbow down (θ2 > 0)", "Zwei: Ellbogen oben (θ2 < 0) und unten (θ2 > 0)")],
                        [l("On the edge of the ring (arm stretched or folded)", "Am Rand des Rings (Arm gestreckt oder gefaltet)"), l("One: θ2 = 0° when stretched, 180° when folded", "Eine: gestreckt θ2 = 0°, gefaltet θ2 = 180°")],
                        [l("Outside the ring", "Außerhalb des Rings"), l("None", "Keine", "no solutions")],
                    ],
                },
                {
                    type: "p",
                    text: l(
                        "The names come from a target to the right of the base: there the solution with θ2 < 0 carries the elbow high. For a target on the left the picture flips, so go by the sign of θ2, not by the look.",
                        "Die Namen stammen von einem Ziel rechts der Basis: Dort trägt die Lösung mit θ2 < 0 den Ellbogen hoch. Bei einem Ziel links kehrt sich das Bild um. Richte dich deshalb nach dem Vorzeichen von θ2, nicht nach dem Aussehen.",
                    ),
                },
                {
                    type: "code",
                    label: "Python",
                    comments: [l("out of reach", "nicht erreichbar", "the target is too far away for the arm")],
                    code: "import math\n\ndef ik(x, y, l1, l2, elbow_up=False):\n    c2 = (x*x + y*y - l1*l1 - l2*l2) / (2*l1*l2)\n    if abs(c2) > 1:\n        return None                    # out of reach\n    t2 = math.acos(c2)\n    if elbow_up:\n        t2 = -t2\n    t1 = math.atan2(y, x) - math.atan2(l2*math.sin(t2), l1 + l2*math.cos(t2))\n    return math.degrees(t1), math.degrees(t2)",
                },
                {
                    type: "callout",
                    tone: "tip",
                    text: l(
                        "Which solution to pick depends on joint limits, obstacles and where the arm is now (the closest solution moves least). Real robots compute every solution and then choose.",
                        "Welche Lösung du nimmst, hängt von Gelenkgrenzen, Hindernissen und der aktuellen Stellung ab (die nächstgelegene Lösung bewegt am wenigsten). Echte Roboter berechnen alle Lösungen und wählen dann aus.",
                    ),
                },
            ],
            takeaways: [
                l("θ2 from the law of cosines, θ1 = atan2(y, x) − atan2(L2·sin θ2, L1 + L2·cos θ2).", "θ2 aus dem Kosinussatz, θ1 = atan2(y, x) − atan2(L2·sin θ2, L1 + L2·cos θ2)."),
                l("Usually two solutions: elbow up and elbow down.", "Meist zwei Lösungen: Ellbogen oben und unten."),
                l("|cos θ2| > 1 means the target is out of reach.", "|cos θ2| > 1 heißt: Ziel außer Reichweite."),
            ],
        },
        {
            kind: "exercise",
            id: "solve-ik",
            title: l("Solve the IK yourself", "Die IK selbst lösen"),
            summary: l("Type the angles; the arm moves only where your maths sends it.", "Tipp die Winkel ein; der Arm fährt nur dorthin, wohin deine Mathe ihn schickt."),
            exercise: {
                kind: "arm",
                scenario: l(
                    "No sliders this time. Compute θ1 and θ2 for each target with the formulas from the lesson, type them in and press Move. L1 = 2, L2 = 1.5. Fields accept calculations, e.g. `acos((2.5^2+1.5^2-4-2.25)/6)`.",
                    "Diesmal keine Regler. Berechne θ1 und θ2 für jedes Ziel mit den Formeln aus der Lektion, tipp sie ein und drück Bewegen. L1 = 2, L2 = 1,5. Die Felder nehmen Rechnungen, z. B. `acos((2,5^2+1,5^2-4-2,25)/6)`.",
                ),
                links: [2, 1.5],
                targets: [
                    { point: [2.5, 1.5], elbow: "down" },
                    { point: [0.5, 2.8], elbow: "up" },
                ],
                input: "angles",
                tolerance: 0.05,
                calculator: true,
                explain: l(
                    "Target 1: cos θ2 = (6.25 + 2.25 − 4 − 2.25) / 6 = 0.375, θ2 = 67.98°, θ1 = atan2(1.5, 2.5) − atan2(1.5·sin θ2, 2 + 1.5·cos θ2) = 30.96° − 28.49° ≈ 2.48°. Target 2 elbow up: θ2 = −72.14°, θ1 = 110.0°.",
                    "Ziel 1: cos θ2 = (6,25 + 2,25 − 4 − 2,25) / 6 = 0,375, θ2 = 67,98°, θ1 = atan2(1,5; 2,5) − atan2(1,5·sin θ2; 2 + 1,5·cos θ2) = 30,96° − 28,49° ≈ 2,48°. Ziel 2 mit Ellbogen oben: θ2 = −72,14°, θ1 = 110,0°.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "ik-joint-limits",
            title: l("IK with joint limits", "IK mit Gelenkgrenzen"),
            summary: l("Two solutions, but only one fits the joints.", "Zwei Lösungen, aber nur eine passt zu den Gelenken."),
            exercise: {
                kind: "arm",
                scenario: l(
                    "The shoulder of this arm can only turn between 0° and 150°, the elbow between −170° and 170°. For each target, find the IK solution that respects the limits. L1 = 2, L2 = 1.5.",
                    "Die Schulter dieses Arms dreht nur zwischen 0° und 150°, der Ellbogen zwischen −170° und 170°. Finde für jedes Ziel die IK-Lösung, die die Grenzen einhält. L1 = 2, L2 = 1,5.",
                ),
                links: [2, 1.5],
                targets: [{ point: [2.5, 1] }, { point: [-1, 2] }],
                input: "angles",
                tolerance: 0.05,
                limits: [
                    [0, 150],
                    [-170, 170],
                ],
                calculator: true,
                explain: l(
                    "For (2.5, 1) the solution with θ2 > 0 needs θ1 = −11.5°, below the limit, so it is the one with θ2 < 0: θ1 = 55.1°, θ2 = −80.4°. For (−1, 2) the solution with θ2 < 0 needs θ1 = 157.6°, above 150°, so it is the other one: θ1 = 75.6°, θ2 = 102.0°. Compute both, then filter: that is how IK solvers work.",
                    "Für (2,5; 1) bräuchte die Lösung mit θ2 > 0 den Winkel θ1 = −11,5°, unter der Grenze, also gilt die mit θ2 < 0: θ1 = 55,1°, θ2 = −80,4°. Für (−1; 2) bräuchte die Lösung mit θ2 < 0 den Winkel θ1 = 157,6°, über 150°, also gilt die andere: θ1 = 75,6°, θ2 = 102,0°. Beide berechnen, dann filtern: So arbeiten IK-Löser.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "ik-with-orientation",
            title: l("Three joints and a tool angle", "Drei Gelenke und ein Werkzeugwinkel"),
            summary: l("Step back from the target to the wrist, then solve two links.", "Vom Ziel zum Handgelenk zurücktreten, dann zwei Glieder lösen."),
            exercise: {
                kind: "arm",
                scenario: l(
                    "This arm has a wrist: L1 = 1.8, L2 = 1.4 and a tool of L3 = 0.6. The tool must touch (2.2, 1.0) while pointing down at φ = −30°, elbow down. Hint: the wrist is at the target minus L3·(cos φ, sin φ). Solve the first two joints for the wrist, then θ3 = φ − θ1 − θ2.",
                    "Dieser Arm hat ein Handgelenk: L1 = 1,8, L2 = 1,4 und ein Werkzeug mit L3 = 0,6. Das Werkzeug soll (2,2; 1,0) berühren und dabei mit φ = −30° nach unten zeigen, Ellbogen unten. Tipp: Das Handgelenk liegt beim Ziel minus L3·(cos φ, sin φ). Löse die ersten zwei Gelenke für das Handgelenk, dann θ3 = φ − θ1 − θ2.",
                ),
                links: [1.8, 1.4, 0.6],
                targets: [{ point: [2.2, 1], heading: -30, elbow: "down" }],
                input: "angles",
                tolerance: 0.05,
                calculator: true,
                explain: l(
                    "Wrist = (2.2 − 0.6·cos(−30°), 1.0 − 0.6·sin(−30°)) = (1.680, 1.300). Two-link IK for it, elbow down: θ1 = −3.03°, θ2 = 97.83°. Then θ3 = −30° − θ1 − θ2 = −124.80°. This \"wrist decoupling\" is how six-axis industrial arms are solved too.",
                    "Handgelenk = (2,2 − 0,6·cos(−30°); 1,0 − 0,6·sin(−30°)) = (1,680; 1,300). Zweigliedrige IK dafür, Ellbogen unten: θ1 = −3,03°, θ2 = 97,83°. Dann θ3 = −30° − θ1 − θ2 = −124,80°. Diese \"Handgelenk-Entkopplung\" ist auch der Weg, wie sechsachsige Industriearme gelöst werden.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "mobile-robots",
            title: l("Wheeled robots: differential drive", "Radroboter: Differentialantrieb"),
            summary: l("Two wheels, two speeds, every path.", "Zwei Räder, zwei Geschwindigkeiten, jeder Weg."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "Most small robots, robot vacuums included, steer like a tank: two driven wheels on one axle, distance **b** apart (the wheel base). Same speed: straight. Different speeds: a curve. Equal but opposite speeds: turning in place.",
                        "Die meisten kleinen Roboter, Saugroboter inklusive, lenken wie ein Panzer: zwei angetriebene Räder auf einer Achse, im Abstand **b** (Radabstand). Gleiche Geschwindigkeit: geradeaus. Unterschiedliche: eine Kurve. Gleich große, aber entgegengesetzte: Drehen auf der Stelle.",
                    ),
                },
                { type: "formula", tex: "v = (vR + vL) / 2        ω = (vR − vL) / b\nR = v / ω", note: l("v: forward speed of the centre (m/s), ω: turn rate (rad/s), R: radius of the curve.", "v: Vorwärtsgeschwindigkeit der Mitte (m/s), ω: Drehrate (rad/s), R: Kurvenradius.") },
                { type: "demo", demo: "diffdrive", caption: l("Equal speeds drive straight; any difference bends the path into a circle.", "Gleiche Geschwindigkeiten fahren geradeaus; jeder Unterschied biegt den Weg zu einem Kreis.") },
                { type: "h", text: l("Odometry: dead reckoning", "Odometrie: Koppelnavigation") },
                {
                    type: "p",
                    text: l(
                        "Integrate v and ω over time and the robot knows roughly where it is, from its wheel encoders alone:",
                        "Integriere v und ω über die Zeit, und der Roboter weiß ungefähr, wo er ist, allein aus seinen Rad-Encodern:",
                    ),
                },
                { type: "formula", tex: "x += v·cos θ·Δt\ny += v·sin θ·Δt\nθ += ω·Δt" },
                {
                    type: "callout",
                    tone: "warn",
                    text: l(
                        "Odometry drifts. A wheel that is 1 % smaller or a little slip makes the error grow with every metre. That is why robots also look at the world (LiDAR, cameras) to correct themselves: localisation, in the Pro course.",
                        "Odometrie driftet. Ein Rad, das 1 % kleiner ist, oder etwas Schlupf lässt den Fehler mit jedem Meter wachsen. Deshalb schauen Roboter zusätzlich auf die Welt (LiDAR, Kameras), um sich zu korrigieren: Lokalisierung, im Profi-Kurs.",
                    ),
                },
                {
                    type: "list",
                    items: [
                        l("Turning in place by an angle Δθ (in radians): vR = −vL = v_wheel, time = Δθ · b / (2·v_wheel).", "Auf der Stelle um Δθ drehen (im Bogenmaß): vR = −vL = v_Rad, Zeit = Δθ · b / (2·v_Rad)."),
                        l("A quarter circle of radius R at speed v: ω = v / R, time = (π/2) / ω.", "Ein Viertelkreis mit Radius R bei Geschwindigkeit v: ω = v / R, Zeit = (π/2) / ω."),
                    ],
                },
            ],
            takeaways: [
                same("v = (vR + vL) / 2, ω = (vR − vL) / b."),
                l("Equal but opposite wheel speeds turn the robot in place.", "Gleich große, aber entgegengesetzte Radgeschwindigkeiten drehen den Roboter auf der Stelle."),
                l("Odometry integrates the wheels and drifts over time.", "Odometrie integriert die Räder und driftet mit der Zeit."),
            ],
        },
        {
            kind: "exercise",
            id: "drive-to-goal",
            title: l("Drive, turn, drive", "Fahren, drehen, fahren"),
            summary: l("Program three segments to park on the goal.", "Programmiere drei Abschnitte, um im Ziel zu parken."),
            exercise: {
                kind: "diffdrive",
                scenario: l(
                    "The robot starts at (0, 0) facing along x. Park it at (1, 0.5) facing up (90°). Use straight segments and a turn in place. Wheel base 0.3 m, wheels at most 0.3 m/s.",
                    "Der Roboter startet bei (0; 0) in x-Richtung. Park ihn bei (1; 0,5) mit Blick nach oben (90°). Nutze gerade Abschnitte und eine Drehung auf der Stelle. Radabstand 0,3 m, Räder höchstens 0,3 m/s.",
                ),
                wheelBase: 0.3,
                start: { x: 0, y: 0, theta: 0 },
                goal: { x: 1, y: 0.5, theta: 90 },
                tolerance: { position: 0.05, heading: 5 },
                maxSegments: 4,
                maxSpeed: 0.3,
                calculator: true,
                explain: l(
                    "For example: 0.2 m/s on both wheels for 5 s (1 m). Then −0.15 / +0.15 m/s: ω = 0.3 / 0.3 = 1 rad/s, so π/2 ≈ 1.571 s for 90°. Then 0.2 m/s for 2.5 s (0.5 m). Turning in place keeps the position fixed, which makes the plan easy to calculate.",
                    "Zum Beispiel: 0,2 m/s auf beiden Rädern für 5 s (1 m). Dann −0,15 / +0,15 m/s: ω = 0,3 / 0,3 = 1 rad/s, also π/2 ≈ 1,571 s für 90°. Dann 0,2 m/s für 2,5 s (0,5 m). Drehen auf der Stelle lässt die Position fest, das macht den Plan leicht berechenbar.",
                ),
            },
        },
        {
            kind: "exercise",
            id: "drive-an-arc",
            title: l("One smooth arc", "Ein sanfter Bogen"),
            summary: l("A single quarter circle around an obstacle.", "Ein einziger Viertelkreis um ein Hindernis."),
            exercise: {
                kind: "diffdrive",
                scenario: l(
                    "Same robot, but now a box stands where the straight plan would turn, and you get only one segment. Drive a quarter circle of radius 1 m from (0, 0) to (1, 1), arriving facing 90°. Choose a centre speed v, then work out ω, the two wheel speeds and the time.",
                    "Derselbe Roboter, aber dort, wo der gerade Plan abbiegen würde, steht jetzt eine Kiste, und du hast nur einen Abschnitt. Fahre einen Viertelkreis mit Radius 1 m von (0; 0) nach (1; 1) und komme mit Blick 90° an. Wähle eine Mittengeschwindigkeit v, dann berechne ω, beide Radgeschwindigkeiten und die Zeit.",
                ),
                wheelBase: 0.3,
                start: { x: 0, y: 0, theta: 0 },
                goal: { x: 1, y: 1, theta: 90 },
                tolerance: { position: 0.05, heading: 5 },
                maxSegments: 1,
                maxSpeed: 0.3,
                obstacles: [[0.85, -0.2, 0.3, 0.25]],
                calculator: true,
                explain: l(
                    "With v = 0.2 m/s and R = 1 m: ω = 0.2 rad/s. vR − vL = ω·b = 0.06, vR + vL = 0.4, so vL = 0.17 and vR = 0.23 m/s. A quarter turn is π/2 rad, so t = (π/2) / 0.2 = 7.854 s. Any v works as long as the wheels stay below 0.3 m/s.",
                    "Mit v = 0,2 m/s und R = 1 m: ω = 0,2 rad/s. vR − vL = ω·b = 0,06, vR + vL = 0,4, also vL = 0,17 und vR = 0,23 m/s. Eine Vierteldrehung sind π/2 rad, also t = (π/2) / 0,2 = 7,854 s. Jedes v geht, solange die Räder unter 0,3 m/s bleiben.",
                ),
            },
        },
        {
            kind: "lesson",
            id: "rotations-in-3d",
            title: l("Rotations in 3D", "Drehungen in 3D"),
            summary: l("Roll, pitch, yaw, gimbal lock and quaternions in one page.", "Roll, Pitch, Yaw, Gimbal Lock und Quaternionen auf einer Seite."),
            blocks: [
                {
                    type: "p",
                    text: l(
                        "In 3D there are three basic rotations, about x, y and z. A drone or a robot gripper is usually described by **roll** (about x, forward axis), **pitch** (about y) and **yaw** (about z, the heading). Each is a 3×3 matrix like the 2D one, with the rotation axis left untouched.",
                        "In 3D gibt es drei Grunddrehungen, um x, y und z. Eine Drohne oder ein Robotergreifer wird meist mit **Roll** (um x, die Vorwärtsachse), **Pitch** (um y) und **Yaw** (um z, die Fahrtrichtung) beschrieben. Jede ist eine 3×3-Matrix wie die 2D-Version, die Drehachse bleibt unberührt.",
                    ),
                },
                { type: "formula", tex: "Rz(ψ) = | cos ψ  −sin ψ  0 |\n        | sin ψ   cos ψ  0 |\n        |   0       0    1 |" },
                {
                    type: "list",
                    items: [
                        l("**Order matters**: R = Rz · Ry · Rx is not Rx · Ry · Rz. Always check which convention a library uses.", "**Die Reihenfolge zählt**: R = Rz · Ry · Rx ist nicht Rx · Ry · Rz. Prüfe immer, welche Konvention eine Bibliothek nutzt."),
                        l("**Gimbal lock**: at a pitch of ±90° roll and yaw turn about the same axis and one degree of freedom is lost. Euler angles jump there.", "**Gimbal Lock**: Bei einem Pitch von ±90° drehen Roll und Yaw um dieselbe Achse, ein Freiheitsgrad geht verloren. Euler-Winkel springen dort."),
                        l("**Quaternions** (w, x, y, z) store a rotation without gimbal lock and interpolate smoothly. ROS, game engines and IMUs use them internally.", "**Quaternionen** (w, x, y, z) speichern eine Drehung ohne Gimbal Lock und lassen sich sauber interpolieren. ROS, Spiele-Engines und IMUs nutzen sie intern."),
                        l("A 3D pose is a 4×4 homogeneous matrix: a 3×3 rotation plus a translation column.", "Eine 3D-Pose ist eine homogene 4×4-Matrix: eine 3×3-Rotation plus eine Verschiebungsspalte."),
                    ],
                },
                {
                    type: "table",
                    head: [l("Representation", "Darstellung", "way to write down a rotation, table heading"), l("Numbers", "Zahlen", "how many numbers are stored, table heading"), l("Good for", "Gut für", "what this representation is suited for, table heading")],
                    rows: [
                        [l("Euler angles (roll, pitch, yaw)", "Euler-Winkel (Roll, Pitch, Yaw)"), l("3", "3"), l("Humans: easy to read", "Menschen: leicht zu lesen")],
                        [l("Rotation matrix", "Rotationsmatrix"), l("9", "9"), l("Computing: rotate points, chain frames", "Rechnen: Punkte drehen, Frames verketten")],
                        [l("Quaternion", "Quaternion"), l("4", "4"), l("Storing and interpolating, no gimbal lock", "Speichern und Interpolieren, kein Gimbal Lock")],
                    ],
                },
                {
                    type: "callout",
                    tone: "note",
                    text: l(
                        "Everything you learnt in 2D carries over: frames, transforms, chaining, inverses. 3D only adds one more direction (z) and two more rotation axes.",
                        "Alles, was du in 2D gelernt hast, gilt weiter: Frames, Transformationen, Verketten, Inverse. 3D bringt nur eine weitere Richtung (z) und zwei weitere Drehachsen dazu.",
                    ),
                },
                { type: "links", items: [{ label: l("Modern Robotics, chapter 3 (rotations and quaternions)", "Modern Robotics, Kapitel 3 (Rotationen und Quaternionen)"), href: "https://hades.mech.northwestern.edu/index.php/Modern_Robotics" }] },
            ],
            takeaways: [
                l("Roll, pitch, yaw rotate about x, y, z; the order matters.", "Roll, Pitch, Yaw drehen um x, y, z; die Reihenfolge zählt."),
                l("Euler angles suffer from gimbal lock at ±90° pitch.", "Euler-Winkel leiden bei ±90° Pitch unter Gimbal Lock."),
                l("Quaternions store rotations robustly.", "Quaternionen speichern Drehungen robust."),
            ],
        },
        {
            kind: "exercise",
            id: "ik-steps",
            title: l("The IK recipe", "Das IK-Rezept"),
            summary: l("Put the steps of a two-link IK solver in order.", "Bring die Schritte eines IK-Lösers für zwei Glieder in Reihenfolge."),
            exercise: {
                kind: "order",
                prompt: l("Your planner asks for the gripper at (x, y). In which order does the solver work?", "Dein Planer will den Greifer bei (x, y). In welcher Reihenfolge arbeitet der Löser?"),
                items: [
                    { id: "frame", text: l("Express the target in the arm's base frame", "Das Ziel im Basis-Frame des Arms ausdrücken") },
                    { id: "cos", text: l("Compute cos θ2 = (x² + y² − L1² − L2²) / (2·L1·L2)", "cos θ2 = (x² + y² − L1² − L2²) / (2·L1·L2) berechnen") },
                    { id: "reach", text: l("If |cos θ2| > 1: report \"out of reach\"", "Falls |cos θ2| > 1: \"außer Reichweite\" melden") },
                    { id: "both", text: l("Take θ2 = ±acos(…) for both elbow configurations", "θ2 = ±acos(…) für beide Ellbogenstellungen nehmen") },
                    { id: "theta1", text: l("Compute θ1 = atan2(y, x) − atan2(L2·sin θ2, L1 + L2·cos θ2) for each", "Für jede θ1 = atan2(y, x) − atan2(L2·sin θ2, L1 + L2·cos θ2) berechnen") },
                    { id: "filter", text: l("Drop solutions that break joint limits, pick the closest one", "Lösungen außerhalb der Gelenkgrenzen verwerfen, die nächstgelegene wählen") },
                ],
                explain: l(
                    "The target must be in the arm's own frame before any formula applies. Reachability comes before acos (which fails otherwise). θ1 depends on θ2, so θ2 comes first. Filtering by limits and closeness picks one of the candidates.",
                    "Das Ziel muss im eigenen Frame des Arms liegen, bevor irgendeine Formel gilt. Die Reichweite kommt vor acos (das sonst scheitert). θ1 hängt von θ2 ab, also kommt θ2 zuerst. Filtern nach Grenzen und Nähe wählt einen Kandidaten.",
                ),
            },
        },
        {
            kind: "quiz",
            id: "kinematics-quiz",
            title: l("Kinematics check", "Kinematik-Check"),
            summary: l("Eight questions on frames and arms.", "Acht Fragen zu Frames und Armen."),
            questions: [
                {
                    id: "atan2-why",
                    prompt: l("Why does robotics code use atan2(y, x) instead of atan(y / x)?", "Warum nutzt Robotik-Code atan2(y, x) statt atan(y / x)?"),
                    choices: [
                        { text: l("It returns the correct angle in all four quadrants", "Es liefert in allen vier Quadranten den richtigen Winkel"), correct: true },
                        { text: l("It is faster", "Es ist schneller") },
                        { text: l("It works in degrees", "Es arbeitet in Grad") },
                    ],
                    explain: l("atan(y / x) loses the signs of x and y; atan2 keeps them, and also handles x = 0.", "atan(y / x) verliert die Vorzeichen von x und y; atan2 behält sie und kommt auch mit x = 0 klar."),
                },
                {
                    id: "rad",
                    prompt: l("What is 90° in radians?", "Was sind 90° im Bogenmaß?"),
                    choices: [{ text: value("π/2 ≈ 1.571", "π/2 ≈ 1,571"), correct: true }, { text: value("π ≈ 3.142", "π ≈ 3,142") }, { text: l("90", "90") }, { text: value("0.25", "0,25") }],
                    explain: l("90 · π / 180 = π/2.", "90 · π / 180 = π/2."),
                },
                {
                    id: "rot-inverse",
                    prompt: l("How do you undo a rotation matrix R?", "Wie machst du eine Rotationsmatrix R rückgängig?"),
                    choices: [{ text: l("Transpose it: Rᵀ", "Transponieren: Rᵀ"), correct: true }, { text: l("Negate every entry", "Jeden Eintrag negieren") }, { text: l("It cannot be undone", "Gar nicht") }],
                    explain: l("Rotation matrices are orthogonal: R⁻¹ = Rᵀ = R(−θ).", "Rotationsmatrizen sind orthogonal: R⁻¹ = Rᵀ = R(−θ)."),
                },
                {
                    id: "fk-angle",
                    prompt: l("In a two-link arm, which absolute angle does the second link point at?", "In welche absolute Richtung zeigt das zweite Glied eines Zweigelenkarms?"),
                    choices: [{ text: l("θ1 + θ2", "θ1 + θ2"), correct: true }, { text: l("θ2", "θ2") }, { text: l("θ2 − θ1", "θ2 − θ1") }],
                    explain: l("θ2 is measured relative to the first link, so the angles add.", "θ2 wird relativ zum ersten Glied gemessen, die Winkel addieren sich."),
                },
                {
                    id: "workspace",
                    prompt: l("L1 = 3, L2 = 1. Which distances from the base can the gripper reach?", "L1 = 3, L2 = 1. Welche Abstände von der Basis erreicht der Greifer?"),
                    choices: [{ text: l("From 2 to 4", "Von 2 bis 4"), correct: true }, { text: l("From 0 to 4", "Von 0 bis 4") }, { text: l("From 1 to 3", "Von 1 bis 3") }],
                    explain: l("|L1 − L2| = 2 to L1 + L2 = 4: a ring with a hole.", "|L1 − L2| = 2 bis L1 + L2 = 4: ein Ring mit Loch."),
                },
                {
                    id: "ik-count",
                    prompt: l("How many IK solutions does a two-link arm usually have for a point inside its workspace?", "Wie viele IK-Lösungen hat ein Zweigelenkarm meist für einen Punkt in seinem Arbeitsraum?"),
                    choices: [{ text: l("Two: elbow up and elbow down", "Zwei: Ellbogen oben und unten"), correct: true }, { text: l("Exactly one", "Genau eine", "solutions") }, { text: l("Infinitely many", "Unendlich viele", "solutions") }],
                    explain: l("±acos gives two mirror-image solutions; only on the edge do they merge.", "±acos liefert zwei spiegelbildliche Lösungen; nur am Rand fallen sie zusammen."),
                },
                {
                    id: "diff-turn",
                    prompt: l("vL = −0.1 m/s, vR = +0.1 m/s. What does a differential-drive robot do?", "vL = −0,1 m/s, vR = +0,1 m/s. Was macht ein Roboter mit Differentialantrieb?"),
                    choices: [
                        { text: l("Turns in place, counter-clockwise", "Dreht auf der Stelle, gegen den Uhrzeigersinn"), correct: true },
                        { text: l("Drives straight", "Fährt geradeaus") },
                        { text: l("Turns in place, clockwise", "Dreht auf der Stelle, im Uhrzeigersinn") },
                    ],
                    explain: l("v = 0, ω = 0.2 / b > 0: positive means counter-clockwise (to the left).", "v = 0, ω = 0,2 / b > 0: positiv heißt gegen den Uhrzeigersinn (nach links)."),
                },
                {
                    id: "chain",
                    prompt: l("You know T_WB (robot in world) and T_BC (camera on robot). Which product gives the camera in the world?", "Du kennst T_WB (Roboter in der Welt) und T_BC (Kamera am Roboter). Welches Produkt liefert die Kamera in der Welt?"),
                    choices: [{ text: same("T_WB · T_BC"), correct: true }, { text: same("T_BC · T_WB") }, { text: same("T_WB + T_BC") }],
                    explain: l("Inner indices cancel: W B · B C = W C.", "Innere Indizes fallen weg: W B · B C = W C."),
                },
            ],
        },
    ],
    exam: [
        {
            id: "ex-polar",
            prompt: l("A point at distance 2 and angle 60°. Its x coordinate?", "Ein Punkt mit Abstand 2 und Winkel 60°. Seine x-Koordinate?"),
            choices: [{ text: l("1", "1"), correct: true }, { text: value("1.732", "1,732") }, { text: l("2", "2") }],
            explain: value("2 · cos 60° = 2 · 0.5 = 1.", "2 · cos 60° = 2 · 0,5 = 1."),
        },
        {
            id: "ex-atan2",
            prompt: l("atan2(−1, −1) in degrees?", "atan2(−1; −1) in Grad?"),
            choices: [{ text: l("−135°", "−135°"), correct: true }, { text: l("45°", "45°"), why: l("That is atan(−1 / −1), the wrong quadrant.", "Das ist atan(−1 / −1), der falsche Quadrant.") }, { text: l("135°", "135°") }],
            explain: l("The point is down and to the left: the third quadrant.", "Der Punkt liegt links unten: dritter Quadrant."),
        },
        {
            id: "ex-sin-code",
            prompt: l("In Python, math.sin(30) returns −0.988. Why?", "In Python liefert math.sin(30) den Wert −0,988. Warum?"),
            choices: [
                { text: l("30 was taken as radians", "30 wurde als Bogenmaß genommen"), correct: true },
                { text: l("Python has a bug", "Python hat einen Fehler") },
                { text: l("sin needs atan2", "sin braucht atan2") },
            ],
            explain: l("Use math.sin(math.radians(30)) = 0.5.", "Nutze math.sin(math.radians(30)) = 0,5."),
        },
        {
            id: "ex-rot90",
            prompt: l("Rotate (3, 0) by 90° counter-clockwise.", "Drehe (3; 0) um 90° gegen den Uhrzeigersinn."),
            choices: [{ text: value("(0, 3)", "(0; 3)"), correct: true }, { text: value("(0, −3)", "(0; −3)") }, { text: value("(−3, 0)", "(−3; 0)") }],
            explain: l("90° maps (x, y) to (−y, x).", "90° macht aus (x, y) den Punkt (−y, x)."),
        },
        {
            id: "ex-rot-columns",
            prompt: l("What are the columns of a rotation matrix?", "Was sind die Spalten einer Rotationsmatrix?"),
            choices: [
                { text: l("The rotated x- and y-axes", "Die gedrehten x- und y-Achsen"), correct: true },
                { text: l("The sine and the cosine table", "Die Sinus- und Kosinustabelle") },
                { text: l("The translation", "Die Verschiebung") },
            ],
            explain: l("R · (1, 0) is the first column, R · (0, 1) the second.", "R · (1; 0) ist die erste Spalte, R · (0; 1) die zweite."),
        },
        {
            id: "ex-homog",
            prompt: l("Why do robots write 2D poses as 3×3 matrices?", "Warum schreiben Roboter 2D-Posen als 3×3-Matrizen?"),
            choices: [
                { text: l("Rotation and translation become one multiplication, so frames chain easily", "Drehung und Verschiebung werden eine Multiplikation, Frames lassen sich leicht verketten"), correct: true },
                { text: l("It is more precise", "Es ist genauer") },
                { text: l("3D needs it", "3D braucht es") },
            ],
            explain: l("The extra 1 lets the translation ride along in the matrix.", "Die zusätzliche 1 lässt die Verschiebung in der Matrix mitfahren."),
        },
        {
            id: "ex-pose-point",
            prompt: l("A robot at (1, 1) facing 0° sees an object 2 m straight ahead. World position?", "Ein Roboter bei (1; 1) mit Blick 0° sieht ein Objekt 2 m geradeaus. Weltposition?"),
            choices: [{ text: value("(3, 1)", "(3; 1)"), correct: true }, { text: value("(1, 3)", "(1; 3)") }, { text: value("(2, 0)", "(2; 0)") }],
            explain: l("No rotation, so just add: (1 + 2, 1 + 0).", "Keine Drehung, also nur addieren: (1 + 2; 1 + 0)."),
        },
        {
            id: "ex-inverse-pose",
            prompt: l("A world point is known. Which transform gives it in the robot's frame?", "Ein Weltpunkt ist bekannt. Welche Transformation liefert ihn im Roboter-Frame?"),
            choices: [{ text: same("T_WB⁻¹"), correct: true }, { text: same("T_WB") }, { text: l("T_WBᵀ (the plain transpose of the 3×3)", "T_WBᵀ (die einfache Transponierte der 3×3)") }],
            explain: l("Going from W to B needs the inverse. Only its rotation part is a transpose; the translation becomes −Rᵀ·t.", "Von W nach B braucht die Inverse. Nur ihr Rotationsteil ist eine Transponierte; die Verschiebung wird zu −Rᵀ·t."),
        },
        {
            id: "ex-chain-translation",
            prompt: l("A robot at (1, 0) is turned by 90°. Its sensor sits 0.5 m straight ahead of its centre. Where is the sensor in the world?", "Ein Roboter bei (1; 0) ist um 90° gedreht. Sein Sensor sitzt 0,5 m direkt vor der Mitte. Wo ist der Sensor in der Welt?"),
            choices: [{ text: value("(1, 0.5)", "(1; 0,5)"), correct: true }, { text: value("(1.5, 0)", "(1,5; 0)"), why: l("That forgets to turn the offset with the robot.", "Da wurde der Versatz nicht mit dem Roboter gedreht.") }, { text: value("(0.5, 1)", "(0,5; 1)") }, { text: value("(1, −0.5)", "(1; −0,5)") }],
            explain: l("R(90°) turns the offset (0.5, 0) into (0, 0.5); add the robot's position (1, 0).", "R(90°) dreht den Versatz (0,5; 0) zu (0; 0,5); dazu die Position des Roboters (1; 0)."),
        },
        {
            id: "ex-chain-product",
            prompt: l("You know T_WB (the robot in the world) and T_BS (the sensor on the robot). Which product is the sensor in the world?", "Du kennst T_WB (Roboter in der Welt) und T_BS (Sensor auf dem Roboter). Welches Produkt ist der Sensor in der Welt?"),
            choices: [{ text: same("T_WB · T_BS"), correct: true }, { text: same("T_BS · T_WB") }, { text: same("T_WB + T_BS") }],
            explain: l("The inner letters must match and cancel: W B · B S = W S. The order cannot be swapped.", "Die inneren Buchstaben müssen passen und fallen weg: W B · B S = W S. Die Reihenfolge lässt sich nicht tauschen."),
        },
        {
            id: "ex-fk-straight",
            prompt: l("L1 = 2, L2 = 1, θ1 = 90°, θ2 = 0°. Where is the gripper?", "L1 = 2, L2 = 1, θ1 = 90°, θ2 = 0°. Wo ist der Greifer?"),
            choices: [{ text: value("(0, 3)", "(0; 3)"), correct: true }, { text: value("(3, 0)", "(3; 0)") }, { text: value("(1, 2)", "(1; 2)") }],
            explain: l("Both links point straight up.", "Beide Glieder zeigen gerade nach oben."),
        },
        {
            id: "ex-fk-fold",
            prompt: l("L1 = 2, L2 = 1, θ1 = 0°, θ2 = 180°. Where is the gripper?", "L1 = 2, L2 = 1, θ1 = 0°, θ2 = 180°. Wo ist der Greifer?"),
            choices: [{ text: value("(1, 0)", "(1; 0)"), correct: true }, { text: value("(3, 0)", "(3; 0)") }, { text: value("(−1, 0)", "(−1; 0)") }],
            explain: l("The second link folds back: 2 − 1 = 1.", "Das zweite Glied klappt zurück: 2 − 1 = 1."),
        },
        {
            id: "ex-ik-cos",
            prompt: l("Which law gives the elbow angle in two-link IK?", "Welcher Satz liefert den Ellbogenwinkel bei der Zweigelenk-IK?"),
            choices: [{ text: l("The law of cosines", "Der Kosinussatz"), correct: true }, { text: l("Pythagoras alone", "Pythagoras allein") }, { text: l("The law of sines", "Der Sinussatz") }],
            explain: l("Triangle with sides L1, L2 and d = √(x² + y²).", "Dreieck mit den Seiten L1, L2 und d = √(x² + y²)."),
        },
        {
            id: "ex-ik-unreach",
            prompt: l("The IK formula gives cos θ2 = 1.3. What does it mean?", "Die IK-Formel liefert cos θ2 = 1,3. Was bedeutet das?"),
            choices: [{ text: l("The target is out of reach", "Das Ziel ist außer Reichweite"), correct: true }, { text: value("θ2 = 1.3 rad", "θ2 = 1,3 rad") }, { text: l("There are three solutions", "Es gibt drei Lösungen") }],
            explain: l("A cosine is always between −1 and 1.", "Ein Kosinus liegt immer zwischen −1 und 1."),
        },
        {
            id: "ex-ik-choose",
            prompt: l("Both IK solutions are within the joint limits. Which one does a robot usually take?", "Beide IK-Lösungen liegen in den Gelenkgrenzen. Welche nimmt ein Roboter meistens?"),
            choices: [
                { text: l("The one closest to the current joint angles", "Die, die den aktuellen Gelenkwinkeln am nächsten ist"), correct: true },
                { text: l("Always elbow up", "Immer Ellbogen oben") },
                { text: l("A random one", "Eine zufällige") },
            ],
            explain: l("Moving least is fastest and avoids sweeping the arm through the room.", "Am wenigsten bewegen ist am schnellsten und vermeidet, dass der Arm durch den Raum schwingt."),
        },
        {
            id: "ex-wrist",
            prompt: l("For a three-link arm with a required tool angle φ, what is solved first?", "Was wird bei einem Dreigelenkarm mit vorgegebenem Werkzeugwinkel φ zuerst gelöst?"),
            choices: [
                { text: l("The wrist point: target minus L3·(cos φ, sin φ)", "Der Handgelenkpunkt: Ziel minus L3·(cos φ, sin φ)"), correct: true },
                { text: l("θ3", "θ3") },
                { text: l("All three angles at once with Pythagoras", "Alle drei Winkel auf einmal mit Pythagoras") },
            ],
            explain: l("Then two-link IK for the wrist, and θ3 = φ − θ1 − θ2.", "Dann Zweigelenk-IK fürs Handgelenk, und θ3 = φ − θ1 − θ2."),
        },
        {
            id: "ex-diff-v",
            prompt: l("vL = 0.2 m/s, vR = 0.4 m/s. Centre speed v?", "vL = 0,2 m/s, vR = 0,4 m/s. Mittengeschwindigkeit v?"),
            choices: [{ text: value("0.3 m/s", "0,3 m/s"), correct: true }, { text: value("0.6 m/s", "0,6 m/s") }, { text: value("0.2 m/s", "0,2 m/s") }],
            explain: value("(0.2 + 0.4) / 2.", "(0,2 + 0,4) / 2."),
        },
        {
            id: "ex-diff-omega",
            prompt: l("vL = 0.2 m/s, vR = 0.4 m/s, wheel base 0.4 m. Turn rate ω?", "vL = 0,2 m/s, vR = 0,4 m/s, Radabstand 0,4 m. Drehrate ω?"),
            choices: [{ text: value("0.5 rad/s", "0,5 rad/s"), correct: true }, { text: value("0.08 rad/s", "0,08 rad/s") }, { text: value("1.5 rad/s", "1,5 rad/s") }],
            explain: value("(0.4 − 0.2) / 0.4 = 0.5 rad/s.", "(0,4 − 0,2) / 0,4 = 0,5 rad/s."),
        },
        {
            id: "ex-odometry",
            prompt: l("Why does pure wheel odometry get worse the longer the robot drives?", "Warum wird reine Rad-Odometrie schlechter, je länger der Roboter fährt?"),
            choices: [
                { text: l("Small errors (slip, wheel size) add up and are never corrected", "Kleine Fehler (Schlupf, Radgröße) summieren sich und werden nie korrigiert"), correct: true },
                { text: l("The encoders wear out", "Die Encoder nutzen sich ab") },
                { text: l("The battery voltage drops", "Die Akkuspannung sinkt") },
            ],
            explain: l("Integration accumulates every error: drift.", "Integration sammelt jeden Fehler auf: Drift."),
        },
        {
            id: "ex-gimbal",
            prompt: l("What is gimbal lock?", "Was ist Gimbal Lock?"),
            choices: [
                { text: l("Losing one degree of freedom in Euler angles at ±90° pitch", "Der Verlust eines Freiheitsgrads der Euler-Winkel bei ±90° Pitch"), correct: true },
                { text: l("A joint stuck at its limit", "Ein Gelenk, das an seiner Grenze klemmt") },
                { text: l("A broken gearbox", "Ein kaputtes Getriebe") },
            ],
            explain: l("Roll and yaw then rotate about the same axis. Quaternions avoid it.", "Roll und Yaw drehen dann um dieselbe Achse. Quaternionen vermeiden das."),
        },
    ],
};

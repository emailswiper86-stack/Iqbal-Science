import type { AcademySettings, StudyNote, TopAchiever } from '../types/academy';

export const DEFAULT_SETTINGS: AcademySettings = {
  announcementText:
    'Admissions Open for 9th, 10th, FSc & Entry Test Sessions — Download Free Structured Study Notes Below!',
  announcementActive: true,
  campusAddress: 'Main Campus, Tehsil Road, Near District Complex, Okara, Punjab',
  classTimings: 'Mon – Sat: 3:00 PM – 8:00 PM',
  whatsappNumber: '+92 300 6984120',
  mapEmbedUrl:
    'https://www.google.com/maps?q=Okara,+Punjab,+Pakistan&z=13&output=embed',
  mapsDirectionsUrl:
    'https://www.google.com/maps/search/?api=1&query=Okara+Punjab+Pakistan',
};

export const SEED_NOTES: StudyNote[] = [
  {
    id: 'seed-physics-newtons-laws',
    title: "Newton's Laws of Motion & Momentum",
    subject: 'Physics',
    grade: '9th',
    teacherName: 'Prof. Tariq Mahmood',
    summary:
      'Complete conceptual breakdown of inertia, net force, momentum conservation, and solved board numericals for Chapter 3 Dynamics.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 5, 10, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 5, 10, 0, 0),
    isSeed: true,
    content: `# Newton's Laws of Motion & Linear Momentum

Understanding **Dynamics** begins with Sir Isaac Newton's three laws of motion, which explain how forces alter the velocity and momentum of physical bodies.

## 1. First Law of Motion (Law of Inertia)
> A body continues its state of rest or uniform motion in a straight line provided no net external force acts on it.

$$\\sum \\vec{F} = 0 \\implies \\vec{a} = 0$$

- **Inertia** depends directly on the **mass** of an object. Greater mass means greater resistance to a change in velocity.
- *Everyday example:* Passengers lurch forward when a moving bus applies sudden brakes because their upper bodies retain forward velocity.

## 2. Second Law of Motion ($F = ma$)
When a net force acts on a body, it produces acceleration in the direction of the force directly proportional to the force and inversely proportional to its mass:

$$\\vec{F}_{\\text{net}} = m\\vec{a} = \\frac{\\Delta \\vec{P}}{\\Delta t}$$

| Quantity | Symbol | SI Unit | Formula |
| :--- | :--- | :--- | :--- |
| Force | $F$ | Newton ($\\text{N}$) | $F = ma$ |
| Momentum | $P$ | $\\text{N}\\cdot\\text{s}$ or $\\text{kg}\\cdot\\text{m/s}$ | $P = mv$ |
| Impulse | $J$ | $\\text{N}\\cdot\\text{s}$ | $J = F \\Delta t$ |

### Solved Board Numerical
A block of mass $m = 5\\,\\text{kg}$ accelerates at $a = 3.2\\,\\text{m/s}^2$. Calculate the applied net force.

$$F = m \\times a = 5 \\times 3.2 = 16\\,\\text{N}$$

## 3. Third Law of Motion
To every action there is always an equal but opposite reaction:

$$\\vec{F}_{AB} = -\\vec{F}_{BA}$$

- Action and reaction always act on **two different bodies**, so they never cancel each other out.`,
  },
  {
    id: 'seed-chemistry-chemical-bonding',
    title: 'Chemical Bonding & Molecular Geometry',
    subject: 'Chemistry',
    grade: '1st Year',
    teacherName: 'Prof. Kamran Siddiqui',
    summary:
      'Ionic, covalent, and coordinate covalent bonds alongside VSEPR theory shapes, bond angles, and hybridization rules.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 4, 14, 30, 0),
    updatedAtMs: Date.UTC(2026, 11, 4, 14, 30, 0),
    isSeed: true,
    content: `# Chemical Bonding & VSEPR Theory

Atoms combine to attain a stable noble-gas electronic configuration ($ns^2np^6$ octet or $1s^2$ duplet) by lowering their overall potential energy.

## 1. Primary Types of Chemical Bonds
1. **Ionic (Electrovalent) Bond:** Complete transfer of electrons from an electropositive metal to an electronegative non-metal (e.g., $\\text{Na}^+\\text{Cl}^-$ when $\\Delta EN > 1.7$).
2. **Covalent Bond:** Mutual sharing of electron pairs between atoms with comparable electronegativity (e.g., $\\text{CH}_4$, $\\text{H}_2\\text{O}$).
3. **Coordinate Covalent Bond:** Both shared electrons are donated by a single atom (donor $\\to$ acceptor), such as $\\text{NH}_3 + \\text{H}^+ \\to \\text{NH}_4^+$.

## 2. VSEPR Theory & Hybridization Summary

| Molecule | Hybridization | Lone Pairs | Geometry | Bond Angle |
| :--- | :--- | :--- | :--- | :--- |
| $\\text{BeCl}_2$ | $sp$ | $0$ | Linear | $180^\\circ$ |
| $\\text{BF}_3$ | $sp^2$ | $0$ | Trigonal Planar | $120^\\circ$ |
| $\\text{CH}_4$ | $sp^3$ | $0$ | Tetrahedral | $109.5^\\circ$ |
| $\\text{NH}_3$ | $sp^3$ | $1$ | Trigonal Pyramidal | $107.5^\\circ$ |
| $\\text{H}_2\\text{O}$ | $sp^3$ | $2$ | Bent / Angular | $104.5^\\circ$ |

> **Exam Tip:** Lone pair–lone pair repulsion $>$ lone pair–bond pair repulsion $>$ bond pair–bond pair repulsion. That is why water compresses to $104.5^\\circ$!`,
  },
  {
    id: 'seed-biology-cell-division',
    title: 'Cell Division: Mitosis & Meiosis',
    subject: 'Biology',
    grade: '2nd Year',
    teacherName: 'Dr. Ayesha Noor',
    summary:
      'High-yield FSc & MDCAT notes covering interphase checkpoints, karyokinesis phases, crossing over at chiasmata, and clinical nondisjunction.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 3, 9, 15, 0),
    updatedAtMs: Date.UTC(2026, 11, 3, 9, 15, 0),
    isSeed: true,
    content: `# Cell Cycle, Mitosis & Meiosis (FSc & MDCAT)

Every living cell arises from a pre-existing cell through regulated progression across **Interphase** ($G_1$, $S$, $G_2$) and **M-Phase**.

## 1. Mitosis (Equational Division)
Mitosis produces **two genetically identical diploid ($2n$) daughter cells** for growth, tissue repair, and asexual reproduction.

1. **Prophase:** Chromatin condenses into visible chromosomes; mitotic spindle forms from centrioles.
2. **Metaphase:** Chromosomes align cleanly along the equatorial **metaphase plate** (best stage for karyotyping).
3. **Anaphase:** Centromeres split; sister chromatids separate toward opposite poles.
4. **Telophase & Cytokinesis:** Nuclear envelopes reform; contractile ring (animal cells) or phragmoplast cell plate (plant cells) divides cytoplasm.

## 2. Meiosis I & Genetic Recombination
Meiosis halves the chromosome number ($2n \\to n$) across two consecutive divisions to generate haploid gametes:

- **Leptotene $\\to$ Zygotene (Synapsis):** Homologous chromosomes pair into bivalents via the synaptonemal complex.
- **Pachytene (Crossing Over):** Exchange of genetic segments between non-sister chromatids at **chiasmata**—crucial for genetic variation.
- **Diplotene & Diakinesis:** Terminalization of chiasmata before Metaphase I.

> **MDCAT High-Yield Fact:** Non-disjunction during Anaphase I or II leads to aneuploidy such as **Down Syndrome** (Trisomy 21, $47$ chromosomes).`,
  },
  {
    id: 'seed-math-quadratic-equations',
    title: 'Quadratic Equations & Nature of Roots',
    subject: 'Mathematics',
    grade: '10th',
    teacherName: 'Sir Bilal Ahmad',
    summary:
      'Master factorization, completing the square, quadratic formula derivation, discriminant tests, and symmetric functions of roots.',
    attachmentUrl: '',
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 2, 16, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 2, 16, 0, 0),
    isSeed: true,
    content: `# Quadratic Equations & Discriminant Analysis

A second-degree polynomial equation in a single variable $x$ has the standard form:

$$ax^2 + bx + c = 0, \\quad a \\neq 0$$

## 1. The Quadratic Formula
By completing the square on $ax^2 + bx + c = 0$, we obtain:

$$x = \\frac{-b \\pm \\sqrt{b^2 - 4ac}}{2a}$$

## 2. Nature of Roots via Discriminant ($\\Delta = b^2 - 4ac$)
- If $\\Delta > 0$ and is a **perfect square**: roots are rational and unequal.
- If $\\Delta > 0$ and is **not a perfect square**: roots are irrational and unequal.
- If $\\Delta = 0$: roots are real, rational, and **equal** ($x = -\\frac{b}{2a}$).
- If $\\Delta < 0$: roots are **imaginary (complex conjugates)**.

## 3. Sum & Product of Roots ($\\alpha, \\beta$)
For roots $\\alpha$ and $\\beta$ of $ax^2 + bx + c = 0$:

$$S = \\alpha + \\beta = -\\frac{b}{a}, \\qquad P = \\alpha\\beta = \\frac{c}{a}$$

### Quick Practice Example
Form a quadratic equation whose roots are $3$ and $-5$:

$$x^2 - Sx + P = 0 \\implies x^2 - (3 - 5)x + (3)(-5) = 0 \\implies x^2 + 2x - 15 = 0$$`,
  },
];

export const SEED_ACHIEVERS: TopAchiever[] = [
  {
    id: 'seed-achiever-1',
    name: 'Hamza Raza Gillani',
    score: '1085/1100',
    session: 'FSc Pre-Engineering · 2026',
    badge: '1st Position',
    subjectHighlight: 'BISE Sahiwal Topper · NUST Merit',
    photoUrl: '/src/assets/images/achiever_portrait_one_1796651247464.jpg',
    sortOrder: 1,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 20),
    updatedAtMs: Date.UTC(2026, 10, 20),
    isSeed: true,
  },
  {
    id: 'seed-achiever-2',
    name: 'Zainab Fatima',
    score: '1078/1100',
    session: 'FSc Pre-Medical · 2026',
    badge: '2nd Position',
    subjectHighlight: '192/200 MDCAT · KEMU Scholar',
    photoUrl: '/src/assets/images/achiever_portrait_two_1796651248541.jpg',
    sortOrder: 2,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 21),
    updatedAtMs: Date.UTC(2026, 10, 21),
    isSeed: true,
  },
  {
    id: 'seed-achiever-3',
    name: 'Usman Tariq',
    score: '1064/1100',
    session: 'Matric Science (10th) · 2026',
    badge: 'Distinction Holder',
    subjectHighlight: '100% in Physics & Mathematics',
    photoUrl: '/src/assets/images/achiever_portrait_three_1796651248485.jpg',
    sortOrder: 3,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 22),
    updatedAtMs: Date.UTC(2026, 10, 22),
    isSeed: true,
  },
];

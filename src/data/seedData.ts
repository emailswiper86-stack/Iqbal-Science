import type {
  AcademicProgram,
  AcademySettings,
  AdmissionFaq,
  BoardResultEntry,
  CampusFacility,
  CampusGalleryItem,
  EntrySpotlight,
  PublicFacultyMember,
  StudentTestimonial,
  StudyNote,
  TopAchiever,
} from '../types/academy';

export const DEFAULT_SETTINGS: AcademySettings = {
  academyName: 'Iqbal Science Academy',
  tagline: 'Knowledge is Power',
  logoUrl: '',
  admissionsEmail: 'admissions@iqbalacademy.pk',
  phoneNumber: '+92 300 6984120',
  announcementText:
    'Admissions Open for 9th, 10th, FSc & Entry Test Sessions — Explore Study Notes & Pathways.',
  announcementActive: false,
  campusAddress: 'Okara, Punjab, Pakistan',
  classTimings: 'Mon – Sat: Confirmed campus timings to be updated',
  whatsappNumber: '+92 300 6984120',
  mapEmbedUrl: '',
  mapsDirectionsUrl: '',
  heroStatsApproved: false,
  heroStats: [
    { value: '04', label: 'Academic\npathways' },
    { value: '01', label: 'Commitment to\nevery learner' },
    { value: '360°', label: 'Learning &\nstudent support' },
    { value: '∞', label: 'Potential to\ngo further' },
  ],
};

export const SEED_NOTES: StudyNote[] = [
  {
    id: 'cell-structure',
    title: 'Cell Structure & Organization',
    subject: 'Biology',
    grade: '11th',
    resourceType: 'Chapter Notes',
    chapterLabel: 'Chapter 01',
    readTimeMinutes: 12,
    featured: true,
    teacherName: 'ISA Biology Faculty',
    summary:
      'Explore the basic unit of life, the organization of cellular components and the specialized roles of key organelles.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 8, 10, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 8, 10, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'The cell: a living unit',
        subtitle: 'An introduction to cellular organization',
        html: `<p>The cell is the basic structural and functional unit of life. Every living organism is made of one or more cells, and the activities that sustain life take place within them.</p><p>Cells vary in size, shape and function, but they share a common plan: a boundary that separates the cell from its surroundings, genetic material that carries instructions, and internal components that help carry out essential processes.</p><div class="paper-callout"><strong>Core idea:</strong> Cell structure is closely related to cell function. A cell's organization helps it perform the work required by the organism.</div><h3>Why study cells?</h3><p>Understanding cells provides a foundation for topics such as tissue organization, inheritance, metabolism, growth and disease. It also helps explain how specialized cells work together in multicellular organisms.</p>`,
      },
      {
        title: 'Prokaryotic and eukaryotic cells',
        subtitle: 'Two broad patterns of cellular organization',
        html: `<p>Cells are commonly described as prokaryotic or eukaryotic. The distinction is based mainly on the organization of genetic material and the presence or absence of a membrane-bound nucleus.</p><h3>Prokaryotic cells</h3><p>Prokaryotic cells do not have a membrane-bound nucleus. Their genetic material is located in a region of the cytoplasm called the nucleoid. Bacteria are familiar examples of prokaryotic organisms.</p><h3>Eukaryotic cells</h3><p>Eukaryotic cells contain a membrane-bound nucleus and a range of membrane-bound organelles. Animals, plants, fungi and protists are made of eukaryotic cells.</p><div class="paper-callout">When comparing cells, focus on the location of DNA, the presence of a nucleus and the organization of internal compartments.</div>`,
      },
      {
        title: 'Organelles and their roles',
        subtitle: 'Specialized structures working together',
        html: `<p>An organelle is a specialized structure within a cell that carries out a particular function. Organelles help divide cellular work into coordinated activities.</p><div class="paper-diagram"><div class="cell-illustration" aria-hidden="true"></div><div class="diagram-label"><strong>Illustrative cell diagram</strong><br>Cell boundary · Cytoplasm · Nucleus · Selected organelles</div></div><h3>Important examples</h3><ul><li><strong>Nucleus:</strong> contains most of the cell's genetic material and helps regulate cellular activity.</li><li><strong>Mitochondria:</strong> sites of many reactions involved in aerobic cellular respiration.</li><li><strong>Ribosomes:</strong> structures where proteins are assembled.</li><li><strong>Endoplasmic reticulum:</strong> participates in the synthesis and transport of selected molecules.</li><li><strong>Golgi apparatus:</strong> modifies, sorts and packages materials for transport.</li></ul><p>Organelles do not work in isolation. Their activities are coordinated to maintain the cell as a living system.</p>`,
      },
      {
        title: 'Review and key terms',
        subtitle: 'Consolidate the central concepts',
        html: `<h3>Key terms</h3><ul><li><strong>Cell:</strong> the basic structural and functional unit of life.</li><li><strong>Cytoplasm:</strong> the material inside the cell membrane, excluding the nucleus in eukaryotic cells.</li><li><strong>Organelle:</strong> a specialized cellular structure.</li><li><strong>Nucleoid:</strong> the region containing genetic material in a prokaryotic cell.</li><li><strong>Nucleus:</strong> the membrane-bound compartment that contains most eukaryotic DNA.</li></ul><h3>Check your understanding</h3><p>1. What features are shared by all cells?</p><p>2. What is the main organizational difference between prokaryotic and eukaryotic cells?</p><p>3. Why are organelles described as specialized structures?</p><div class="paper-callout"><strong>Study strategy:</strong> Try answering each question from memory. Return to the relevant section only after you have made an attempt.</div>`,
      },
    ],
    content: `# Cell Structure & Organization\n\n## The cell: a living unit\nThe cell is the basic structural and functional unit of life. Every living organism is made of one or more cells, and the activities that sustain life take place within them.\n\n## Prokaryotic and eukaryotic cells\n- **Prokaryotic cells:** No membrane-bound nucleus; DNA resides in the nucleoid.\n- **Eukaryotic cells:** Contain a membrane-bound nucleus and specialized organelles.\n\n## Key Organelles\n- **Nucleus:** Genetic control center\n- **Mitochondria:** Aerobic cellular respiration\n- **Ribosomes:** Protein synthesis\n- **Endoplasmic Reticulum & Golgi Apparatus:** Synthesis, sorting, and transport`,
  },
  {
    id: 'chemical-bonding',
    title: 'Chemical Bonding',
    subject: 'Chemistry',
    grade: '11th',
    resourceType: 'Chapter Notes',
    chapterLabel: 'Chapter 06',
    readTimeMinutes: 10,
    teacherName: 'ISA Chemistry Faculty',
    summary:
      'Compare ionic, covalent and coordinate bonding, with a focus on how atoms form stable arrangements.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 7, 14, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 7, 14, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'Why atoms form bonds',
        subtitle: 'A first look at chemical combination',
        html: `<p>Atoms combine with other atoms to form molecules and compounds. Chemical bonding describes the attractive interactions that hold these combinations together.</p><p>The arrangement of electrons, especially those in the outermost occupied shell, is important in explaining how atoms interact. Different kinds of bonding arise from different patterns of electron transfer or sharing.</p><div class="paper-callout"><strong>Central idea:</strong> Chemical bonds involve interactions between charged particles and are associated with changes in the energy of the system.</div>`,
      },
      {
        title: 'Ionic bonding',
        subtitle: 'Electrostatic attraction between ions',
        html: `<p>Ionic bonding is commonly described in terms of electron transfer. One atom loses one or more electrons and forms a positive ion, while another gains electrons and forms a negative ion.</p><p>The oppositely charged ions attract one another through electrostatic forces. In an ionic solid, ions are arranged in a repeating three-dimensional structure rather than as isolated pairs.</p><h3>When studying ionic compounds</h3><ul><li>Identify the positive and negative ions.</li><li>Use charge balance to establish the simplest formula.</li><li>Relate the solid structure to the attraction between ions.</li></ul>`,
      },
      {
        title: 'Covalent and coordinate bonds',
        subtitle: 'Shared electron pairs',
        html: `<p>A covalent bond forms when atoms share one or more pairs of electrons. The shared electrons are attracted by the nuclei of the bonded atoms.</p><p>A coordinate covalent bond is a covalent bond in which both electrons in the shared pair are supplied by the same atom at the time the bond forms. Once formed, it behaves as a covalent bond.</p><h3>Compare the models</h3><p>Ionic bonding is explained through attraction between oppositely charged ions. Covalent bonding is explained through shared electron pairs. These models help describe different kinds of substances and their properties.</p>`,
      },
      {
        title: 'Review and key distinctions',
        subtitle: 'Check the bonding models',
        html: `<h3>Compare and recall</h3><ul><li><strong>Ionic:</strong> attraction between oppositely charged ions.</li><li><strong>Covalent:</strong> one or more pairs of electrons are shared between atoms.</li><li><strong>Coordinate covalent:</strong> the shared pair is supplied by one atom when the bond forms.</li></ul><h3>Review questions</h3><p>1. What is meant by an ion?</p><p>2. How does electron sharing differ from electron transfer?</p><p>3. Why is an ionic solid described as a lattice?</p><div class="paper-callout">Use dot-and-cross diagrams as a way to track outer-shell electrons when practising bonding representations.</div>`,
      },
    ],
    content: `# Chemical Bonding\n\n## Why atoms form bonds\nAtoms combine to achieve stable outer-shell electron arrangements and lower system energy.\n\n- **Ionic Bonding:** Electrostatic attraction between oppositely charged ions formed by electron transfer.\n- **Covalent Bonding:** Sharing of one or more electron pairs between nuclei.\n- **Coordinate Covalent:** Both shared electrons are donated by a single atom at bond formation.`,
  },
  {
    id: 'laws-of-motion',
    title: 'Laws of Motion',
    subject: 'Physics',
    grade: '9th',
    resourceType: 'Chapter Notes',
    chapterLabel: 'Chapter 02',
    readTimeMinutes: 11,
    teacherName: 'ISA Physics Faculty',
    summary:
      'Build a clear understanding of force, inertia, momentum and the relationship between motion and interaction.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 6, 11, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 6, 11, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'Describing motion and interaction',
        subtitle: 'The role of force',
        html: `<p>Motion describes a change in an object's position over time. A force is an interaction that can change an object's motion or shape.</p><p>In mechanics, motion is described relative to a chosen reference frame. Observations of speed, direction and acceleration help us explain how an object moves.</p><div class="paper-callout"><strong>Remember:</strong> A change in velocity means a change in speed, direction, or both. Such a change is associated with acceleration.</div>`,
      },
      {
        title: 'Newton’s first law',
        subtitle: 'Inertia and balanced forces',
        html: `<p>Newton's first law states that an object remains at rest, or continues in uniform motion in a straight line, unless acted upon by a resultant external force.</p><p>Inertia is the tendency of an object to resist a change in its state of motion. Mass is a measure of inertia: an object with greater mass is more difficult to accelerate by the same net force.</p><h3>Think about it</h3><p>A book resting on a level desk remains at rest because the forces acting on it are balanced. The absence of a change in motion does not mean that no forces are acting.</p>`,
      },
      {
        title: 'Newton’s second and third laws',
        subtitle: 'Force, acceleration and interaction pairs',
        html: `<p>Newton's second law relates the resultant force on an object to its mass and acceleration. For constant mass, the relationship is often written as <strong>F = ma</strong>, where force is measured in newtons.</p><p>Newton's third law states that when one object exerts a force on another, the second object exerts a force of equal magnitude and opposite direction on the first. The two forces act on different objects.</p><div class="paper-callout"><strong>Common mistake:</strong> Action–reaction forces do not cancel one another because they act on different objects.</div>`,
      },
      {
        title: 'Review and worked thinking',
        subtitle: 'Apply the laws to familiar situations',
        html: `<h3>Key concepts</h3><ul><li>Inertia describes resistance to changes in motion.</li><li>A resultant force causes acceleration.</li><li>For constant mass, net force is proportional to acceleration.</li><li>Interaction forces occur in equal and opposite pairs acting on different bodies.</li></ul><h3>Check your understanding</h3><p>1. Why does a passenger move forward when a moving vehicle stops suddenly?</p><p>2. What happens to acceleration if the net force increases while mass remains constant?</p><p>3. Why do action–reaction forces not cancel?</p>`,
      },
    ],
    content: `# Laws of Motion\n\n## First Law & Inertia\nAn object remains at rest or in uniform straight-line motion unless acted upon by a resultant external force.\n\n## Second & Third Laws\n$$F = ma$$\nAction and reaction forces are equal in magnitude, opposite in direction, and always act on **different objects**.`,
  },
  {
    id: 'trigonometry',
    title: 'Trigonometric Identities',
    subject: 'Mathematics',
    grade: '10th',
    resourceType: 'Solved Exercises',
    chapterLabel: 'Unit 04',
    readTimeMinutes: 14,
    teacherName: 'ISA Mathematics Faculty',
    summary:
      'Review fundamental ratios and identities, then follow worked examples that connect each step to a diagram.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 5, 16, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 5, 16, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'Right-triangle ratios',
        subtitle: 'Connecting angles and side lengths',
        html: `<p>Trigonometry studies relationships between angles and side lengths. In a right-angled triangle, the sine, cosine and tangent of an acute angle are defined using ratios of the sides.</p><ul><li><strong>sin θ</strong> = opposite / hypotenuse</li><li><strong>cos θ</strong> = adjacent / hypotenuse</li><li><strong>tan θ</strong> = opposite / adjacent</li></ul><div class="paper-callout">Name the angle first, then identify the opposite side, adjacent side and hypotenuse. The labels depend on the selected angle.</div>`,
      },
      {
        title: 'Fundamental identities',
        subtitle: 'Relationships that hold for valid angles',
        html: `<p>Trigonometric identities are equations involving trigonometric functions that are true for all values in their domains.</p><p>A fundamental identity is <strong>sin² θ + cos² θ = 1</strong>. Dividing this identity by cos² θ gives <strong>tan² θ + 1 = sec² θ</strong>, where the expressions are defined.</p><h3>How to use an identity</h3><p>Choose an expression to simplify, replace a part using a known identity and keep each algebraic step clear. Avoid changing both sides without showing why the equality remains true.</p>`,
      },
      {
        title: 'Simplifying expressions',
        subtitle: 'A step-by-step approach',
        html: `<p>When simplifying a trigonometric expression, look for a familiar combination such as sin² θ + cos² θ. Rewriting terms in a common form can reveal cancellations or a simpler result.</p><p>For example, the expression (1 − cos² θ) / sin θ can be simplified by using 1 − cos² θ = sin² θ. For values where sin θ is not zero, the result is sin θ.</p><div class="paper-callout"><strong>Good practice:</strong> State any restrictions created by division. An identity is valid only where both sides are defined.</div>`,
      },
      {
        title: 'Practice and review',
        subtitle: 'Check the structure of each step',
        html: `<h3>Try these</h3><ul><li>Use a fundamental identity to rewrite 1 − sin² θ.</li><li>Express sec θ in terms of cos θ.</li><li>Simplify (1 − cos² θ) / sin θ, stating the restriction.</li></ul><h3>Problem-solving reminders</h3><p>Work from definitions and established identities. Keep the notation consistent, avoid skipping algebraic steps and check whether denominators can be zero.</p>`,
      },
    ],
    content: `# Trigonometric Identities\n\n## Core Ratios & Identities\n- $\\sin^2 \\theta + \\cos^2 \\theta = 1$\n- $\\tan^2 \\theta + 1 = \\sec^2 \\theta$`,
  },
  {
    id: 'human-physiology',
    title: 'Human Physiology',
    subject: 'Biology',
    grade: 'MDCAT',
    resourceType: 'Revision Notes',
    chapterLabel: 'Revision series',
    readTimeMinutes: 16,
    teacherName: 'ISA Entry Test Faculty',
    summary:
      'A high-level revision overview of major body systems, their functions and the relationships between them.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 4, 10, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 4, 10, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'Organization of body systems',
        subtitle: 'A coordinated living system',
        html: `<p>Human physiology examines how the body and its parts function. Cells form tissues, tissues form organs, and organs work together in systems that support the body's activities.</p><p>Body systems are interconnected. Their functions depend on communication, transport and coordinated regulation.</p><div class="paper-callout">For revision, learn each system's main function and then connect it to the systems that support it.</div>`,
      },
      {
        title: 'Transport and exchange',
        subtitle: 'Moving substances around the body',
        html: `<p>The circulatory system transports materials such as oxygen, nutrients, hormones and metabolic waste. The respiratory system supports the exchange of oxygen and carbon dioxide between the body and the environment.</p><p>Efficient exchange depends on suitable surfaces, concentration gradients and transport mechanisms. The specific structures involved vary across organs.</p>`,
      },
      {
        title: 'Regulation and coordination',
        subtitle: 'Maintaining internal conditions',
        html: `<p>The nervous and endocrine systems contribute to coordination and regulation. The nervous system uses electrical signals and chemical messengers, while endocrine glands release hormones into the blood.</p><p>Homeostasis refers to the regulation of internal conditions within ranges that allow cells and organs to function effectively. Feedback mechanisms are central to this process.</p>`,
      },
      {
        title: 'Revision checkpoint',
        subtitle: 'Build a linked understanding',
        html: `<h3>High-value review prompts</h3><ul><li>Explain how the levels of biological organization are related.</li><li>Describe how circulatory and respiratory functions support one another.</li><li>Distinguish nervous coordination from endocrine coordination.</li><li>Explain why homeostasis requires regulation and feedback.</li></ul><div class="paper-callout">Try drawing a simple flow diagram for each body system. Label the key structures and write one function beside each.</div>`,
      },
    ],
    content: `# Human Physiology (MDCAT Revision)\n\nCoordinated function across circulatory, respiratory, nervous, and endocrine systems maintains homeostasis through feedback mechanisms.`,
  },
  {
    id: 'mole-concept',
    title: 'Mole Concept & Stoichiometry',
    subject: 'Chemistry',
    grade: '12th',
    resourceType: 'Solved Exercises',
    chapterLabel: 'Chapter 01',
    readTimeMinutes: 13,
    teacherName: 'ISA Chemistry Faculty',
    summary:
      'Connect chemical quantities, molar relationships and balanced equations through step-by-step calculations.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 3, 12, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 3, 12, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'The mole as a counting unit',
        subtitle: 'Connecting particles with measurable quantities',
        html: `<p>The mole is the SI unit for amount of substance. It provides a link between the number of specified elementary entities and the amount measured in a sample.</p><p>The Avogadro constant gives the number of specified entities in one mole. A clear statement of the entity—atoms, molecules, ions or another particle—is essential.</p>`,
      },
      {
        title: 'Molar mass and calculations',
        subtitle: 'Moving between mass and amount',
        html: `<p>Molar mass is the mass of one mole of a substance, commonly expressed in grams per mole. The relationship between amount of substance, mass and molar mass is <strong>n = m / M</strong>.</p><div class="paper-callout"><strong>Calculation habit:</strong> Write the known values with units, select the relationship, substitute carefully and check that the final unit matches the requested quantity.</div><p>For a pure substance, the chemical formula helps determine the molar mass by combining the relative atomic masses of its constituent elements.</p>`,
      },
      {
        title: 'Reaction quantities',
        subtitle: 'Using a balanced chemical equation',
        html: `<p>A balanced chemical equation gives the relative amounts of reactants and products in a reaction. The coefficients represent mole ratios for the substances shown.</p><p>Stoichiometric calculations use these ratios to connect the amount of one substance to the amount of another. The equation must be balanced before the mole ratio is used.</p>`,
      },
      {
        title: 'Worked approach and review',
        subtitle: 'A reliable sequence for calculations',
        html: `<h3>Suggested sequence</h3><ul><li>Write and balance the chemical equation.</li><li>Convert the given quantity to moles where needed.</li><li>Use the coefficient ratio to find the required amount.</li><li>Convert the result into the requested unit.</li><li>Check significant figures and units.</li></ul><p>Practice with a range of examples and make sure every conversion is shown clearly. A correct numerical result should be supported by a traceable method.</p>`,
      },
    ],
    content: `# Mole Concept & Stoichiometry\n\n$$n = \\frac{m}{M}$$\nAlways balance the chemical equation first before applying mole ratios.`,
  },
  {
    id: 'physics-formula',
    title: 'Mechanics Formula Review',
    subject: 'Physics',
    grade: 'ECAT',
    resourceType: 'Formula Sheet',
    chapterLabel: 'Quick reference',
    readTimeMinutes: 8,
    teacherName: 'ISA Entry Test Faculty',
    summary:
      'A compact reference to common mechanics relationships, symbols and the conditions in which formulas apply.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 2, 11, 0, 0),
    updatedAtMs: Date.UTC(2026, 11, 2, 11, 0, 0),
    isSeed: true,
    sections: [
      {
        title: 'Motion in one dimension',
        subtitle: 'Position, velocity and acceleration',
        html: `<p>For motion with constant acceleration, the following relationships are frequently used:</p><ul><li><strong>v = u + at</strong></li><li><strong>s = ut + ½at²</strong></li><li><strong>v² = u² + 2as</strong></li><li><strong>s = ½(u + v)t</strong></li></ul><p>Here, u is initial velocity, v is final velocity, a is constant acceleration, t is time and s is displacement.</p>`,
      },
      {
        title: 'Forces and momentum',
        subtitle: 'Interactions and change in motion',
        html: `<p>For a constant-mass object, Newton's second law is commonly written as <strong>F = ma</strong>. Momentum is the product of mass and velocity: <strong>p = mv</strong>.</p><p>Impulse is related to the change in momentum. For a constant force acting over a time interval, impulse is <strong>J = FΔt</strong>.</p><div class="paper-callout">Check vector direction and sign conventions before substituting into an equation.</div>`,
      },
      {
        title: 'Work, energy and power',
        subtitle: 'Transfer and rate of energy transfer',
        html: `<p>For a constant force acting parallel to displacement, work is <strong>W = Fs</strong>. Kinetic energy is <strong>Ek = ½mv²</strong>, and gravitational potential energy near Earth's surface is often written as <strong>Ep = mgh</strong>.</p><p>Power is the rate of doing work or transferring energy: <strong>P = W/t</strong>.</p>`,
      },
      {
        title: 'Formula selection checklist',
        subtitle: 'Use equations with understanding',
        html: `<h3>Before choosing an equation</h3><ul><li>List the known and unknown quantities.</li><li>Check whether acceleration is constant.</li><li>Confirm that units are consistent.</li><li>Use a sign convention for vector quantities.</li><li>Check whether the result is physically reasonable.</li></ul><p>A formula sheet is most useful when you understand the conditions under which each relationship applies.</p>`,
      },
    ],
    content: `# Mechanics Formula Review (ECAT)\n\n- $v = u + at$\n- $s = ut + \\frac{1}{2}at^2$\n- $v^2 = u^2 + 2as$\n- $F = ma$, $p = mv$, $W = Fs$, $P = W/t$`,
  },
  {
    id: 'english-comprehension',
    title: 'Reading & Comprehension',
    subject: 'English',
    grade: '10th',
    resourceType: 'Revision Notes',
    chapterLabel: 'Unit 03',
    readTimeMinutes: 9,
    teacherName: 'ISA Language Faculty',
    summary:
      'Practice active reading, identify central ideas and distinguish supporting detail from inference.',
    attachmentUrl: '',
    attachments: [],
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 11, 1, 9, 30, 0),
    updatedAtMs: Date.UTC(2026, 11, 1, 9, 30, 0),
    isSeed: true,
    sections: [
      {
        title: 'Reading for meaning',
        subtitle: 'Move beyond individual words',
        html: `<p>Reading comprehension involves constructing meaning from a written text. Effective readers connect ideas, notice how information is organized and use evidence from the passage to support an interpretation.</p><p>Begin by identifying the topic and purpose. Then look for the central idea and the way each paragraph contributes to it.</p>`,
      },
      {
        title: 'Main ideas and supporting details',
        subtitle: 'Separate the central point from evidence',
        html: `<p>The main idea is the central point a passage communicates. Supporting details explain, illustrate or provide evidence for that point.</p><p>Ask what the writer most wants the reader to understand. Then identify facts, examples or explanations that develop that message.</p>`,
      },
      {
        title: 'Inference and vocabulary in context',
        subtitle: 'Read what the text implies',
        html: `<p>An inference is a conclusion drawn from clues in the text and relevant reasoning. It should be supported by evidence rather than by personal assumption alone.</p><p>When a word is unfamiliar, examine the surrounding sentence, nearby examples and the overall tone. Context can often help establish a suitable meaning.</p>`,
      },
      {
        title: 'Practice and review',
        subtitle: 'Build a disciplined reading routine',
        html: `<h3>Comprehension checklist</h3><ul><li>Identify the passage's topic and purpose.</li><li>State the main idea in your own words.</li><li>Find details that support the main idea.</li><li>Use textual evidence when making an inference.</li><li>Check whether an answer is directly supported by the passage.</li></ul><p>Read the question carefully and return to the passage before selecting an answer. Precision is more valuable than rushing.</p>`,
      },
    ],
    content: `# Reading & Comprehension\n\nIdentify topic, main idea, supporting details, and evidence-backed inferences.`,
  },
];

export const SEED_PROGRAMS: AcademicProgram[] = [
  {
    id: 'program-matric',
    indexLabel: 'Pathway 01 · School level',
    title: 'Matriculation',
    description:
      'Build your academic foundation through focused study, stronger subject understanding and confident examination preparation.',
    ctaLabel: 'Explore matric',
    programChoice: 'Matriculation',
    imageUrl:
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1200&q=85',
    tags: ['Class 9', 'Class 10', 'Science subjects'],
    featured: true,
    sortOrder: 1,
  },
  {
    id: 'program-premedical',
    indexLabel: 'Pathway 02 · Intermediate',
    title: 'F.Sc Pre-Medical',
    description:
      'Strengthen your foundations in the sciences as you work toward a future in medicine and healthcare.',
    ctaLabel: 'Explore pre-medical',
    programChoice: 'F.Sc Pre-Medical',
    imageUrl:
      'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1000&q=85',
    tags: ['Biology', 'Chemistry', 'Physics'],
    sortOrder: 2,
  },
  {
    id: 'program-engineering-ics',
    indexLabel: 'Pathway 03 · Intermediate',
    title: 'Pre-Engineering / ICS',
    description:
      'Develop analytical thinking and technical foundations for engineering, mathematics, computing and beyond.',
    ctaLabel: 'Explore programs',
    programChoice: 'Pre-Engineering / ICS',
    imageUrl:
      'https://images.unsplash.com/photo-1581092921461-eab62e97a780?auto=format&fit=crop&w=1000&q=85',
    tags: ['Mathematics', 'Physics', 'Computing'],
    sortOrder: 3,
  },
  {
    id: 'program-entry',
    indexLabel: 'Pathway 04 · Entry tests',
    title: 'MDCAT / ECAT',
    description:
      'Prepare for competitive medical and engineering entry tests with a focused, practice-led approach.',
    ctaLabel: 'Explore entry tests',
    programChoice: 'MDCAT / ECAT',
    imageUrl:
      'https://images.unsplash.com/photo-1434030216411-0b793f4b4173?auto=format&fit=crop&w=1000&q=85',
    tags: ['MDCAT', 'ECAT', 'Test practice'],
    sortOrder: 4,
  },
];

export const SEED_ACHIEVERS: TopAchiever[] = [
  {
    id: 'demo-achiever-01',
    name: 'Demo Achiever 01',
    score: 'Sample record',
    session: 'Matriculation · Sample year',
    badge: 'Position recognition',
    subjectHighlight:
      'A sample honor-roll profile demonstrating the presentation of a board examination distinction.',
    photoUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=900&q=85',
    sortOrder: 1,
    programCategory: 'matric',
    achievementCategory: 'position',
    academicYear: '2025',
    isFeatured: true,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 20),
    updatedAtMs: Date.UTC(2026, 10, 20),
    isSeed: true,
  },
  {
    id: 'demo-achiever-02',
    name: 'Demo Achiever 02',
    score: 'Academic merit',
    session: 'F.Sc · Sample year',
    badge: 'Academic merit',
    subjectHighlight:
      'A sample profile for academic merit and consistent subject performance.',
    photoUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85',
    sortOrder: 2,
    programCategory: 'intermediate',
    achievementCategory: 'merit',
    academicYear: '2025',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 21),
    updatedAtMs: Date.UTC(2026, 10, 21),
    isSeed: true,
  },
  {
    id: 'demo-achiever-03',
    name: 'Demo Achiever 03',
    score: 'Entry-test pathway',
    session: 'MDCAT · Sample year',
    badge: 'Entry-test pathway',
    subjectHighlight:
      'A sample entry-test profile showing how a medical pathway achievement can be highlighted.',
    photoUrl:
      'https://images.unsplash.com/photo-1531123897727-8f129e1688ce?auto=format&fit=crop&w=700&q=85',
    sortOrder: 3,
    programCategory: 'mdcat',
    achievementCategory: 'entry',
    academicYear: '2024',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 22),
    updatedAtMs: Date.UTC(2026, 10, 22),
    isSeed: true,
  },
  {
    id: 'demo-achiever-04',
    name: 'Demo Achiever 04',
    score: 'Entry-test pathway',
    session: 'ECAT · Sample year',
    badge: 'Entry-test pathway',
    subjectHighlight:
      'A sample profile for an engineering entry-test preparation milestone.',
    photoUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=85',
    sortOrder: 4,
    programCategory: 'ecat',
    achievementCategory: 'entry',
    academicYear: '2024',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 23),
    updatedAtMs: Date.UTC(2026, 10, 23),
    isSeed: true,
  },
  {
    id: 'demo-achiever-05',
    name: 'Demo Achiever 05',
    score: 'Outstanding progress',
    session: 'ICS · Sample year',
    badge: 'Outstanding progress',
    subjectHighlight:
      'A sample profile celebrating steady academic development and dedication.',
    photoUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=700&q=85',
    sortOrder: 5,
    programCategory: 'intermediate',
    achievementCategory: 'progress',
    academicYear: '2025',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 24),
    updatedAtMs: Date.UTC(2026, 10, 24),
    isSeed: true,
  },
  {
    id: 'demo-achiever-06',
    name: 'Demo Achiever 06',
    score: 'Academic merit',
    session: 'Matriculation · Sample year',
    badge: 'Academic merit',
    subjectHighlight:
      'A sample profile illustrating recognition for subject commitment and merit.',
    photoUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=700&q=85&sat=-15',
    sortOrder: 6,
    programCategory: 'matric',
    achievementCategory: 'merit',
    academicYear: '2024',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 25),
    updatedAtMs: Date.UTC(2026, 10, 25),
    isSeed: true,
  },
  {
    id: 'demo-achiever-07',
    name: 'Demo Achiever 07',
    score: 'Position recognition',
    session: 'F.Sc · Sample year',
    badge: 'Position recognition',
    subjectHighlight:
      'A sample profile illustrating a featured board examination position.',
    photoUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=700&q=85&sat=-10',
    sortOrder: 7,
    programCategory: 'intermediate',
    achievementCategory: 'position',
    academicYear: '2024',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 26),
    updatedAtMs: Date.UTC(2026, 10, 26),
    isSeed: true,
  },
  {
    id: 'demo-achiever-08',
    name: 'Demo Achiever 08',
    score: 'Outstanding progress',
    session: 'ECAT · Sample year',
    badge: 'Outstanding progress',
    subjectHighlight:
      'A sample profile celebrating persistence and progress in entry-test preparation.',
    photoUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=700&q=85&sat=-10',
    sortOrder: 8,
    programCategory: 'ecat',
    achievementCategory: 'progress',
    academicYear: '2025',
    isFeatured: false,
    authorId: 'seed',
    createdAtMs: Date.UTC(2026, 10, 27),
    updatedAtMs: Date.UTC(2026, 10, 27),
    isSeed: true,
  },
];

export const SEED_BOARD_RESULTS: BoardResultEntry[] = [
  {
    id: 'demo-result-a',
    studentLabel: 'Demo Student A',
    classLevel: '10th',
    board: 'Sample board',
    marks: '— / —',
    year: '2025',
    recognition: 'Position profile',
    sortOrder: 1,
  },
  {
    id: 'demo-result-b',
    studentLabel: 'Demo Student B',
    classLevel: '9th',
    board: 'Sample board',
    marks: '— / —',
    year: '2025',
    recognition: 'Merit profile',
    sortOrder: 2,
  },
  {
    id: 'demo-result-c',
    studentLabel: 'Demo Student C',
    classLevel: '12th',
    board: 'Sample board',
    marks: '— / —',
    year: '2024',
    recognition: 'Distinction profile',
    sortOrder: 3,
  },
  {
    id: 'demo-result-d',
    studentLabel: 'Demo Student D',
    classLevel: '11th',
    board: 'Sample board',
    marks: '— / —',
    year: '2024',
    recognition: 'Academic merit',
    sortOrder: 4,
  },
  {
    id: 'demo-result-e',
    studentLabel: 'Demo Student E',
    classLevel: '10th',
    board: 'Sample board',
    marks: '— / —',
    year: '2023',
    recognition: 'Progress profile',
    sortOrder: 5,
  },
];

export const SEED_FACULTY_PROFILES: PublicFacultyMember[] = [
  {
    id: 'faculty-01',
    name: 'Faculty Profile 01',
    subject: 'Biology',
    subjectKey: 'biology',
    role: 'Biology educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Science faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1573496359142-b8d87734a5a2?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 1,
  },
  {
    id: 'faculty-02',
    name: 'Faculty Profile 02',
    subject: 'Chemistry',
    subjectKey: 'chemistry',
    role: 'Chemistry educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Science faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1560250097-0b93528c311a?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 2,
  },
  {
    id: 'faculty-03',
    name: 'Faculty Profile 03',
    subject: 'Physics',
    subjectKey: 'physics',
    role: 'Physics educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Science faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1500648767791-00dcc994a43e?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 3,
  },
  {
    id: 'faculty-04',
    name: 'Faculty Profile 04',
    subject: 'Mathematics',
    subjectKey: 'mathematics',
    role: 'Mathematics educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Mathematics faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1580489944761-15a19d654956?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 4,
  },
  {
    id: 'faculty-05',
    name: 'Faculty Profile 05',
    subject: 'English',
    subjectKey: 'english',
    role: 'English educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Language faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1551836022-d5d88e9218df?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 5,
  },
  {
    id: 'faculty-06',
    name: 'Faculty Profile 06',
    subject: 'Entry Test Preparation',
    subjectKey: 'entry-test',
    role: 'Entry test educator · Profile placeholder',
    bio: 'This demonstration biography area is reserved for the faculty member’s teaching approach, subject expertise and professional introduction. Replace it with an approved ISA profile.',
    qualification: 'Add verified qualification',
    experience: 'Add verified experience',
    departmentLabel: 'Preparation faculty',
    imageUrl:
      'https://images.unsplash.com/photo-1517841905240-472988babdf9?auto=format&fit=crop&w=900&q=85',
    tagLabel: 'Demo profile',
    sortOrder: 6,
  },
];

export const SEED_CAMPUS_GALLERY: CampusGalleryItem[] = [
  {
    id: 'gallery-classrooms',
    kicker: '01 · Learning spaces',
    title: 'Classrooms',
    modalTitle: 'Classrooms · illustrative environment',
    imageUrl:
      'https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&w=1800&q=90',
    sortOrder: 1,
  },
  {
    id: 'gallery-science',
    kicker: '02 · Practical learning',
    title: 'Science learning',
    modalTitle: 'Science learning · illustrative environment',
    imageUrl:
      'https://images.unsplash.com/photo-1532094349884-543bc11b234d?auto=format&fit=crop&w=1800&q=90',
    sortOrder: 2,
  },
  {
    id: 'gallery-study',
    kicker: '03 · Focus and discovery',
    title: 'Study spaces',
    modalTitle: 'Study spaces · illustrative environment',
    imageUrl:
      'https://images.unsplash.com/photo-1507842217343-583bb7270b66?auto=format&fit=crop&w=1800&q=90',
    sortOrder: 3,
  },
];

export const SEED_FACILITIES: CampusFacility[] = [
  {
    id: 'facility-classrooms',
    icon: 'presentation',
    title: 'Classrooms',
    description: 'Academic learning spaces and teaching environment.',
    sortOrder: 1,
  },
  {
    id: 'facility-science',
    icon: 'microscope',
    title: 'Science Facilities',
    description: 'Practical science spaces, where available and verified.',
    sortOrder: 2,
  },
  {
    id: 'facility-study',
    icon: 'book-open',
    title: 'Study Areas',
    description: 'Spaces that support independent preparation and revision.',
    sortOrder: 3,
  },
  {
    id: 'facility-support',
    icon: 'message-circle-heart',
    title: 'Student Support',
    description: 'Academic guidance and student assistance information.',
    sortOrder: 4,
  },
];

export const SEED_ENTRY_SPOTLIGHTS: EntrySpotlight[] = [
  {
    id: 'spotlight-mdcat',
    pathwayBadge: 'Pathway 01 · Medical',
    examTag: 'MDCAT',
    kicker: 'Curiosity · Care · Commitment',
    headline: 'Future medical professionals.',
    description:
      'A dedicated space for verified MDCAT milestones, student profiles and entry-test achievements. Add approved scores, examination years and student details when available.',
    footerLabel: 'Medical entry-test recognition',
    ctaLabel: 'Explore preparation',
    sortOrder: 1,
  },
  {
    id: 'spotlight-ecat',
    pathwayBadge: 'Pathway 02 · Engineering',
    examTag: 'ECAT',
    kicker: 'Logic · Design · Innovation',
    headline: 'Built to engineer the future.',
    description:
      'A dedicated space for verified ECAT milestones, student profiles and entry-test achievements. Add approved scores, examination years and student details when available.',
    footerLabel: 'Engineering entry-test recognition',
    ctaLabel: 'Explore preparation',
    sortOrder: 2,
  },
];

export const SEED_TESTIMONIALS: StudentTestimonial[] = [
  {
    id: 'testimonial-home-1',
    quote:
      'When a difficult concept finally makes sense, it changes more than a result. It changes how confidently you approach the next challenge.',
    headline: "A student's perspective",
    attributionLabel: 'Illustrative student story · ISA',
    summary:
      'A sample story layout for a student reflection on building a consistent study routine and gaining confidence in challenging subjects.',
    avatarInitial: 'S',
    imageUrl:
      'https://images.unsplash.com/photo-1544005313-94ddf0286df2?auto=format&fit=crop&w=180&q=80',
    featuredOnHome: true,
    contextLabel: 'Board examination · Sample',
    sortOrder: 1,
  },
  {
    id: 'testimonial-home-2',
    quote:
      'Having a clear study routine makes big goals feel manageable, one topic at a time.',
    headline: 'Learning with purpose',
    attributionLabel: 'Illustrative student reflection',
    summary:
      'A sample story layout showing how a student could describe learning through curiosity, practice and guided support.',
    avatarInitial: 'L',
    imageUrl:
      'https://images.unsplash.com/photo-1506794778202-cad84cf45f1d?auto=format&fit=crop&w=180&q=80',
    featuredOnHome: true,
    contextLabel: 'Intermediate · Sample',
    sortOrder: 2,
  },
  {
    id: 'testimonial-home-3',
    quote:
      'Asking questions and learning from mistakes are both part of getting better.',
    headline: 'Progress through practice',
    attributionLabel: 'Illustrative student reflection',
    summary:
      'A sample story layout for an entry-test journey, from preparation milestones to a student’s next goal.',
    avatarInitial: 'P',
    imageUrl:
      'https://images.unsplash.com/photo-1534528741775-53994a69daeb?auto=format&fit=crop&w=180&q=80',
    featuredOnHome: true,
    contextLabel: 'Entry-test pathway · Sample',
    sortOrder: 3,
  },
];

export const SEED_FAQS: AdmissionFaq[] = [
  {
    id: 'faq-1',
    question: 'Which academic programs can I ask about?',
    answer:
      'You can inquire about Matriculation, F.Sc Pre-Medical, F.Sc Pre-Engineering, ICS, MDCAT and ECAT. Select the program that interests you in the inquiry form.',
    sortOrder: 1,
  },
  {
    id: 'faq-2',
    question: 'How do I begin an admission inquiry?',
    answer:
      'Complete the student and academic information fields on this page, then use the WhatsApp inquiry handoff to send your details directly to Iqbal Science Academy.',
    sortOrder: 2,
  },
  {
    id: 'faq-3',
    question: 'Which documents or details should I prepare?',
    answer:
      'Start with your current qualification, class and previous examination information. Contact the academy to confirm the exact documents required for your selected program.',
    sortOrder: 3,
  },
  {
    id: 'faq-4',
    question: 'Can I ask for guidance if I am unsure which program to choose?',
    answer:
      'Yes. Choose “Need guidance choosing” in the program field and include your question. This helps the academy understand what guidance you are looking for.',
    sortOrder: 4,
  },
  {
    id: 'faq-5',
    question: 'Where is Iqbal Science Academy located?',
    answer:
      'Iqbal Science Academy is located in Okara, Punjab, Pakistan. Contact the academy directly for campus directions and current visiting information.',
    sortOrder: 5,
  },
];

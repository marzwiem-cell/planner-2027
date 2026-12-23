// tier: 3 = major (3 h of first learning), 2 = standard (2 h), 1 = focused (1 h). `ep` = appeared in a supplied past paper.
// Array order is the learning order. Each group is one study day: related courses together, never two major ones,
// neighbouring days on neighbouring subjects. Nearly all past-paper subjects fall in the first half.
const C = (id, title, group, tier, ep) => ({ id, title, group, tier, ep: ep || '' });
const O = 'Oncologie', H = 'Œsophage, estomac, obésité', U = 'Urgences', T = 'Traumatologie', B = 'Voies biliaires et hydatidose', P = 'Pancréas', M = 'Côlon et MICI';
// The numbered volumes that hold each course, e.g. { lvbp: [2, 4] }. All of them are read on the day of the course.
const TOMES = {};
export const COURSES = [
  C('cholecystite', 'Cholécystite aiguë', B, 2, '2024'),
  C('angiocholite-lithiasique', 'Angiocholite lithiasique', B, 2, '2020'),

  C('lvbp', 'Lithiase de la voie biliaire principale', B, 3, '2020'),
  C('ictere-retentionnel', 'Ictère rétentionnel', B, 1),

  C('plaie-voie-biliaire', 'Plaie de la voie biliaire', B, 3, '2024'),
  C('dilatation-kystique', 'Dilatation kystique du cholédoque', B, 1),

  C('contusion-abdominale', 'Contusion abdominale', T, 2),
  C('trauma-hepatique', 'Traumatisme hépatique fermé', T, 2, '2024'),

  C('contusion-splenique', 'Contusion splénique', T, 2, '2017, 2019, 2020'),
  C('trauma-duodenopancreatique', 'Traumatisme duodéno-pancréatique', T, 2),

  C('pancreatite-aigue', 'Pancréatite aiguë', P, 3, '2024'),

  C('infection-collections', 'Infection des collections pancréatiques et faux kystes', P, 3, '2024'),

  C('cancer-pancreas', 'Cancer du pancréas', O, 3, '2017, 2020, 2024'),
  C('ampullome', 'Ampullome vatérien', O, 1),

  C('tumeurs-kystiques-pancreas', 'Tumeurs kystiques du pancréas', P, 2),
  C('cancer-vesicule', 'Cancer de la vésicule biliaire', O, 2),

  C('occlusion-aigue', 'Occlusion intestinale aiguë', U, 2),
  C('volvulus', 'Volvulus', U, 2, '2019'),

  C('occlusion-tumeur-colique', 'Occlusion sur tumeur colique', U, 3, '2024'),
  C('ileus-biliaire', 'Iléus biliaire', U, 1, '2019'),

  C('cancer-colon-non-meta', 'Tumeur du côlon non métastatique', O, 3, '2019'),

  C('cancer-rectum', 'Tumeur du rectum', O, 3, 'c. 2019, 2020, 2024'),

  C('sigmoidite', 'Sigmoïdite diverticulaire', M, 3, 'c. 2019, 2020, 2024'),
  C('appendicite', 'Appendicite aiguë', U, 1, '2017, 2019'),

  C('peritonite-aigue', 'Péritonite aiguë', U, 2),
  C('peritonite-postop', 'Péritonite postopératoire', U, 2),

  C('ulcere-perfore', 'Ulcère perforé', U, 2, '2019'),
  C('ulcere-hemorragique', 'Ulcère hémorragique', U, 2),

  C('cancer-estomac', 'Cancer de l\u2019estomac', O, 3),
  C('ulcere-stenosant', 'Ulcère sténosant', U, 1),

  C('cancer-cardia', 'Cancer du cardia', O, 2),
  C('obesite', 'Obésité', H, 2),

  C('rgo', 'Reflux gastro-œsophagien', H, 2),
  C('hernie-hiatale', 'Hernie hiatale', H, 1),
  C('rupture-diaphragmatique', 'Rupture diaphragmatique post-traumatique', T, 1),

  C('achalasie', 'Achalasie', H, 2),
  C('caustiques', 'Ingestion de caustiques, phase aiguë', U, 2),

  C('cancer-oesophage', 'Cancer de l\u2019œsophage', O, 3),
  C('stenose-caustique', 'Sténose caustique séquellaire', H, 1),

  C('gist', 'GIST', O, 2),
  C('tne-digestives', 'Tumeurs neuroendocrines digestives', O, 2),

  C('kyste-hydatique', 'Kyste hydatique ouvert dans les voies biliaires ou le thorax', B, 3),
  C('angiocholite-hydatique', 'Angiocholite hydatique', B, 1, '2017'),

  C('chc', 'Carcinome hépatocellulaire', O, 3),

  C('cancer-voies-biliaires', 'Cancer des voies biliaires', O, 3),

  C('cancer-colon-meta', 'Tumeur du côlon métastatique', O, 3),

  C('colite-aigue-grave', 'Colite aiguë grave', M, 2),
  C('rch', 'Rectocolite hémorragique', M, 2),

  C('crohn', 'Maladie de Crohn', M, 2),
  C('paf', 'Polypose adénomateuse familiale', M, 2),
];
export const GROUPS = [O, B, P, U, T, M, H];
// One muted colour for each theme, readable on ivory and on the evening brown.
export const TONE = { [O]: '#8E7287', [B]: '#85905A', [P]: '#5F8A80', [U]: '#B0765C', [T]: '#708999', [M]: '#BC9490', [H]: '#BC9A58' };
export const tone = id => TONE[byId[id]?.group] || '';
for (const c of COURSES) c.tomes = TOMES[c.id] || [];
export const tomes = id => { const l = byId[id]?.tomes || []; return l.length ? `Tome${l.length > 1 ? 's' : ''} ${l.join(' + ')}` : ''; };
export const byId = Object.fromEntries(COURSES.map(c => [c.id, c]));

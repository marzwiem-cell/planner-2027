// tier: 3 = major (3 h of first learning), 2 = standard (2 h), 1 = focused (1 h). `ep` = appeared in a supplied past paper.
// Each inner list is one study day, in learning order: related courses together, never two major ones, five hours of reading at most.
// Cancers are spread over every week. The Fridays that close a week, days 7, 13, 18 and 23, are lighter.
const C = (id, title, group, tier, ep) => ({ id, title, group, tier, ep: ep || '' });
const O = 'Oncologie', H = 'Œsophage, estomac, obésité', U = 'Urgences', T = 'Traumatologie', B = 'Voies biliaires et hydatidose', P = 'Pancréas', M = 'Côlon et MICI';
// The numbered volumes that hold each course, with the title written there. All of them are read on the day of the course.
export const TOMES = {
  cholecystite: { 2: 'Cholécystites aiguës', 4: 'Cholécystite aiguë' },
  'angiocholite-lithiasique': { 4: 'Angiocholite aiguë lithiasique', 7: 'Angiocholites aiguës lithiasiques' },
  lvbp: { 4: 'LVBP', 7: 'LVBP' },
  'lithiase-vesiculaire': { 4: 'Lithiase vésiculaire' },
  'plaie-voie-biliaire': { 4: 'Plaie biliaire', 7: 'Plaies biliaires' },
  'complications-cholecystectomie': { 7: 'Complications des cholécystectomies' },
  'cancer-pancreas': { 3: 'Cancer du pancréas', 6: 'ADK du pancréas, DPC ; ADK du pancréas gauche' },
  ampullome: { 3: 'Ampullome vatérien', 6: 'Ampullome' },
  'tumeurs-kystiques-pancreas': { 3: 'Tumeurs kystiques du pancréas', 6: 'TIPMP' },
  'cancer-vesicule': { 4: 'Cancer de la VB', 7: 'Cancer de la vésicule biliaire' },
  'pancreatite-aigue': { 3: 'Pancréatites aiguës' },
  'trauma-hepatique': { 2: 'Contusion hépatique' },
  'contusion-splenique': { 2: 'Contusion splénique' },
  'infection-collections': { 3: 'Faux kyste du pancréas', 6: 'Faux kyste du pancréas ; surinfection des coulées de nécrose' },
  'pancreatectomie-gauche': { 3: 'Pancréatectomie gauche : technique, indications et résultats', 6: 'Technique de pancréatectomie caudale par cœlioscopie' },
  'cancer-colon-non-meta': { 1: 'Cancer du côlon non métastatique', 6: 'K côlon (méta −)' },
  appendicite: { 2: 'Appendicites aiguës' },
  'occlusion-tumeur-colique': { 1: 'Occlusions coliques néoplasiques', 6: 'Occlusions néoplasiques' },
  'ileus-biliaire': { 2: 'Iléus biliaire : diagnostic et traitement' },
  'cancer-rectum': { 6: 'K rectum', 8: 'K du rectum' },
  'resection-rectum': { 8: 'Technique chirurgicale RA + AAP' },
  rch: { 6: 'RCH', 8: 'RCH' },
  paf: { 6: 'PAF', 8: 'PAF' },
  volvulus: { 2: 'Volvulus du côlon pelvien' },
  sigmoidite: { 2: 'Sigmoïdite diverticulaire', 6: 'Sigmoïdite diverticulaire' },
  'aia-coelioscopie': { 8: 'AIA sous cœlio' },
  'cancer-estomac': { 4: 'Tumeurs de l’antre', 5: 'K estomac' },
  'ulcere-stenosant': { 4: 'Ulcère sténosant du bulbe', 5: 'Formes chirurgicales des UGD (USB)' },
  'ulcere-hemorragique': { 4: 'Ulcère hémorragique', 5: 'Formes chirurgicales des UGD (UH)' },
  'cancer-cardia': { 5: 'K cardia' },
  'contusion-abdominale': { 2: 'Contusion de l’abdomen' },
  'rupture-diaphragmatique': { 2: 'Rupture diaphragmatique post-traumatique' },
  'peritonite-aigue': { 2: 'Les péritonites aiguës' },
  'peritonite-postop': { 2: 'Les péritonites post-op' },
  'cancer-oesophage': { 4: 'Cancer de l’œsophage', 5: 'K œsophage' },
  'hernie-hiatale': { 4: 'RGO / HH + RGO', 5: 'HH et fundoplicature selon Nissen' },
  obesite: { 2: 'Chirurgie de l’obésité', 4: 'Cas clinique obésité morbide' },
  rgo: { 4: 'Reflux gastro-œsophagien / HH + RGO', 5: 'RGO' },
  chc: { 2: 'CHC', 6: 'CHC' },
  'ictere-retentionnel': { 2: 'Ictère rétentionnel' },
  'kyste-hydatique-foie': { 4: 'KHF', 7: 'KHF ; technique de résection du dôme saillant' },
  'stenose-voie-biliaire': { 7: 'Sténoses cicatricielles des voies biliaires' },
  'kyste-hydatique': { 7: 'KHF ouvert dans les voies biliaires ; technique DITFO' },
  'angiocholite-hydatique': { 4: 'Angiocholite aiguë hydatique' },
  'cancer-voies-biliaires': { 4: 'Tumeur de Klatskin', 7: 'Cancers des voies biliaires' },
  'dilatation-kystique': { 4: 'Dilatation kystique du cholédoque', 7: 'Dilatations kystiques congénitales du cholédoque' },
  'colite-aigue-grave': { 6: 'CAG', 8: 'CAG' },
  crohn: { 6: 'Maladie de Crohn sténosante', 8: 'Traitement chirurgical de la maladie de Crohn' },
  'cancer-colon-meta': { 1: 'Cancer du côlon métastatique', 6: 'K côlon (méta +)' },
  'rectum-metastases': { 8: 'K rectum et métastases hépatiques' },
  'tne-digestives': { 3: 'Tumeurs neuroendocrines digestives', 6: 'TNE du pancréas' },
  gist: { 5: 'GIST' },
  achalasie: { 5: 'Achalasie' },
  caustiques: { 5: 'Ingestion de caustique' },
  'stenose-caustique': { 5: 'Sténoses séquellaires' },
};
const DAYS = [
  [
    C('cholecystite', 'Cholécystite aiguë', B, 2, '2024'),
    C('angiocholite-lithiasique', 'Angiocholite lithiasique', B, 2, '2020'),
  ],
  [
    C('lvbp', 'Lithiase de la voie biliaire principale', B, 3, '2020'),
    C('lithiase-vesiculaire', 'Lithiase vésiculaire', B, 1),
  ],
  [
    C('plaie-voie-biliaire', 'Plaie de la voie biliaire', B, 3, '2024'),
    C('complications-cholecystectomie', 'Complications des cholécystectomies', B, 1),
  ],
  [
    C('cancer-pancreas', 'Cancer du pancréas', O, 3, '2017, 2020, 2024'),
    C('ampullome', 'Ampullome vatérien', O, 1),
  ],
  [
    C('tumeurs-kystiques-pancreas', 'Tumeurs kystiques du pancréas', P, 2),
    C('cancer-vesicule', 'Cancer de la vésicule biliaire', O, 2),
  ],
  [
    C('pancreatite-aigue', 'Pancréatite aiguë', P, 3, '2024'),
    C('trauma-duodenopancreatique', 'Traumatisme duodéno-pancréatique', T, 2),
  ],
  [
    C('trauma-hepatique', 'Traumatisme hépatique fermé', T, 2, '2024'),
    C('contusion-splenique', 'Contusion splénique', T, 2, '2017, 2019, 2020'),
  ],
  [
    C('infection-collections', 'Infection des collections pancréatiques et faux kystes', P, 3, '2024'),
    C('pancreatectomie-gauche', 'Pancréatectomie gauche', P, 1),
  ],
  [
    C('cancer-colon-non-meta', 'Tumeur du côlon non métastatique', O, 3, '2019'),
    C('appendicite', 'Appendicite aiguë', U, 1, '2017, 2019'),
  ],
  [
    C('occlusion-tumeur-colique', 'Occlusion sur tumeur colique', U, 3, '2024'),
    C('ileus-biliaire', 'Iléus biliaire', U, 1, '2019'),
  ],
  [
    C('cancer-rectum', 'Tumeur du rectum', O, 3, 'c. 2019, 2020, 2024'),
    C('resection-rectum', 'Technique : résection antérieure et amputation abdominopérineale', O, 1),
  ],
  [
    C('rch', 'Rectocolite hémorragique', M, 2),
    C('paf', 'Polypose adénomateuse familiale', M, 2),
  ],
  [
    C('occlusion-aigue', 'Occlusion intestinale aiguë', U, 2),
    C('volvulus', 'Volvulus', U, 2, '2019'),
  ],
  [
    C('sigmoidite', 'Sigmoïdite diverticulaire', M, 3, 'c. 2019, 2020, 2024'),
    C('aia-coelioscopie', 'Technique : anastomose iléoanale sous cœlioscopie', M, 1),
  ],
  [
    C('cancer-estomac', 'Cancer de l\u2019estomac', O, 3),
    C('ulcere-stenosant', 'Ulcère sténosant', U, 1),
  ],
  [
    C('ulcere-hemorragique', 'Ulcère hémorragique', U, 2),
    C('cancer-cardia', 'Cancer du cardia', O, 2),
  ],
  [
    C('contusion-abdominale', 'Contusion abdominale', T, 2),
    C('rupture-diaphragmatique', 'Rupture diaphragmatique post-traumatique', T, 1),
    C('peritonite-aigue', 'Péritonite aiguë', U, 2),
  ],
  [
    C('peritonite-postop', 'Péritonite postopératoire', U, 2),
    C('ulcere-perfore', 'Ulcère perforé', U, 2, '2019'),
  ],
  [
    C('cancer-oesophage', 'Cancer de l\u2019œsophage', O, 3),
    C('hernie-hiatale', 'Hernie hiatale', H, 1),
  ],
  [
    C('obesite', 'Obésité', H, 2),
    C('rgo', 'Reflux gastro-œsophagien', H, 2),
  ],
  [
    C('chc', 'Carcinome hépatocellulaire', O, 3),
    C('ictere-retentionnel', 'Ictère rétentionnel', B, 1),
  ],
  [
    C('kyste-hydatique-foie', 'Kyste hydatique du foie', B, 2),
    C('stenose-voie-biliaire', 'Sténoses cicatricielles des voies biliaires', B, 2),
  ],
  [
    C('kyste-hydatique', 'Kyste hydatique ouvert dans les voies biliaires ou le thorax', B, 3),
    C('angiocholite-hydatique', 'Angiocholite hydatique', B, 1, '2017'),
  ],
  [
    C('cancer-voies-biliaires', 'Cancer des voies biliaires', O, 3),
    C('dilatation-kystique', 'Dilatation kystique du cholédoque', B, 1),
  ],
  [
    C('colite-aigue-grave', 'Colite aiguë grave', M, 2),
    C('crohn', 'Maladie de Crohn', M, 2),
  ],
  [
    C('cancer-colon-meta', 'Tumeur du côlon métastatique', O, 3),
    C('rectum-metastases', 'Cancer du rectum et métastases hépatiques', O, 1),
  ],
  [
    C('tne-digestives', 'Tumeurs neuroendocrines digestives', O, 2),
    C('gist', 'GIST', O, 2),
  ],
  [
    C('achalasie', 'Achalasie', H, 2),
    C('caustiques', 'Ingestion de caustiques, phase aiguë', U, 2),
    C('stenose-caustique', 'Sténose caustique séquellaire', H, 1),
  ],
];
export const COURSES = DAYS.flatMap((l, day) => l.map(c => ({ ...c, day, tomes: Object.keys(TOMES[c.id] || {}).map(Number) })));
export const GROUPS = [O, B, P, U, T, M, H];
// One muted colour for each theme, readable on ivory and on the evening brown.
export const TONE = { [O]: '#8E7287', [B]: '#85905A', [P]: '#5F8A80', [U]: '#B0765C', [T]: '#708999', [M]: '#BC9490', [H]: '#BC9A58' };
export const tone = id => TONE[byId[id]?.group] || '';
export const tomes = id => { const l = byId[id]?.tomes || []; return l.length ? `Tome${l.length > 1 ? 's' : ''} ${l.join(' + ')}` : ''; };
export const byId = Object.fromEntries(COURSES.map(c => [c.id, c]));

// The flowers of the course garden. Each course has its own plant: the organ it is about grows from the stem, and a flower in the colours of its theme opens at the top.
// Organs are drawn as on a scan or in the theatre: the patient's right is on the left of the picture.
import { COURSES, GROUPS } from './courses.js';
const p = (d, fill, edge, w = 1.8) => `<path d="${d}" fill="${fill}" stroke="${edge}" stroke-width="${w}"/>`;
const line = (d, c, w = 2, x = '') => `<path d="${d}" fill="none" stroke="${c}" stroke-width="${w}" ${x}/>`;
const tube = (d, w, fill, edge) => line(d, edge, w + 3.4) + line(d, fill, w);
const dot = (x, y, r, fill, edge, w = 1.4) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${fill}"${edge ? ` stroke="${edge}" stroke-width="${w}"` : ''}/>`;
const many = (l, f) => l.map(a => f(...a)).join('');
const LIV = ['#B77A66', '#7E4838'], BIL = ['#A3B26C', '#64743A'], STO = ['#EAB0A0', '#A8685A'], PAN = ['#EFCD92', '#A9823F'], COL = ['#E3AD98', '#9E6350'], BOW = ['#F0C3B1', '#B07866'], SPL = ['#9C6880', '#613A4F'], ESO = ['#E8B1A8', '#A4665E'];
const RED = '#C24F3D', SORE = ['#DB7F6C', '#9C3E30'], INK = '#5A3B31';
// Signs of the disease
const stone = (x, y, r = 5) => dot(x, y, r, '#DDB65C', '#8A6A26') + dot(x - r * .3, y - r * .3, r * .25, '#FBEFC8');
const tumour = (x, y, r = 9) => `<path transform="translate(${x} ${y}) scale(${r / 10})" d="M0 -10C4 -12 8 -8 8 -5C12 -4 12 2 9 4C10 9 5 11 2 9C-1 13 -7 11 -7 7C-12 6 -12 0 -9 -2C-11 -7 -5 -11 0 -10Z" fill="#6A4A66" stroke="#402A3F" stroke-width="1.8"/>` + dot(x - r * .3, y - r * .2, r * .2, '#A583A0') + dot(x + r * .32, y + r * .25, r * .15, '#A583A0');
const drop = (x, y, s = 1, c = RED) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -8C4 -2 6 1 6 4A6 6 0 0 1 -6 4C-6 1 -4 -2 0 -8Z" fill="${c}" stroke="#fff" stroke-width="1"/>`;
const flame = (x, y, s = 1) => `<g transform="translate(${x} ${y}) scale(${s})"><path d="M0 -13C2 -7 9 -4 8 4A8 8 0 0 1 -8 4C-8 0 -5 -1 -5 -5C-2 -4 -1 -8 0 -13Z" fill="#DF7B45" stroke="#A94A27" stroke-width="1.5"/><path d="M0 -3C3 1 4 3 4 6A4 4 0 0 1 -4 6C-4 3 -1 1 0 -3Z" fill="#F6CF74"/></g>`;
const crack = (d, w = 3.6) => line(d, '#fff', w + 3) + line(d, RED, w);
const cyst = (x, y, r) => dot(x, y, r, '#D9E9E8', '#6F979B', 1.8) + `<path d="M${x - r * .6} ${y - r * .1}A${r * .65} ${r * .65} 0 0 1 ${x} ${y - r * .65}" fill="none" stroke="#fff" stroke-width="2"/>`;
const hydatid = (x, y, r) => cyst(x, y, r) + dot(x - r * .3, y + r * .35, r * .3, '#F3F8F4', '#6F979B') + dot(x + r * .38, y + r * .2, r * .24, '#F3F8F4', '#6F979B') + dot(x + r * .1, y - r * .32, r * .2, '#F3F8F4', '#6F979B');
const burst = (x, y, s = 1) => `<path transform="translate(${x} ${y}) scale(${s})" d="M0 -13L3 -5L11 -8L7 -1L14 4L5 5L5 13L-1 6L-8 11L-6 3L-14 1L-6 -3L-9 -10L-2 -6Z" fill="#F2C65F" stroke="#B0632C" stroke-width="1.6"/>`;
const clip = (x, y, a = 0) => `<path transform="translate(${x} ${y}) rotate(${a})" d="M-2.200 -7V7M2.200 -7V7" stroke="#6E7F8A" stroke-width="2.6"/>`;
const cut = d => line(d, '#4C6A78', 2.6, 'stroke-dasharray="5 4"');
const stitches = (x, y1, y2) => line(`M${x} ${y1}V${y2}`, '#8C4A3C', 2.4) + Array.from({ length: Math.round((y2 - y1) / 8) }, (_, i) => line(`M${x - 5} ${y1 + 4 + i * 8}h10`, '#4C6A78', 2)).join('');
// Organs
const gb = (c = BIL) => tube('M80 6V94', 8, ...BIL) + tube('M60 27C62 15 72 18 79 28', 5, ...BIL) + p('M59 24C50 27 47 34 38 42C22 55 14 72 25 85C38 97 58 88 63 71C66 59 62 49 65 38C67 30 65 23 59 24Z', ...c, 2.2);
const TREE = ['M50 40V94', 'M50 41C46 28 34 25 20 14', 'M50 41C54 28 66 25 82 15'], twigs = 'M33 24C26 26 20 26 13 25M31 22C30 16 30 12 30 6M67 25C74 28 80 28 88 27M69 23C69 17 70 12 71 6';
const tree = (w = 8, c = BIL) => tube(twigs, w * .45, ...c) + line(TREE.join(''), c[1], w + 3.4) + line(TREE.join(''), c[0], w);
const smallGb = tube('M49 55C42 50 38 52 34 57', 4, ...BIL) + p('M36 53C28 55 18 66 18 75C18 84 30 86 35 77C39 70 41 62 40 57Z', ...BIL);
const liver = (c = LIV) => p('M7 42C8 22 30 14 52 16C72 18 90 20 95 29C98 37 85 44 73 50C62 56 57 67 46 75C33 85 15 81 9 65C6 57 6 50 7 42Z', ...c, 2.2) + line('M60 18C57 30 58 44 63 55', c[1], 1.6);
const stomach = tube('M19 65C8 67 8 80 13 93', 9, ...STO) + p('M40 4V24C42 36 43 46 35 52C30 56 24 56 18 57V73C28 75 36 81 48 87C70 93 89 73 89 46C89 23 78 11 66 12C58 13 53 19 51 25V4Z', ...STO, 2.2);
const folds = line('M62 32C70 44 68 62 54 74M74 30C80 46 76 64 62 78', '#C98676', 1.8);
const duod = tube('M36 22C16 19 12 34 12 50C12 71 20 82 42 79', 10, ...BOW);
const pancreas = (c = PAN) => duod + p('M21 46C23 33 36 34 47 40C59 44 70 35 87 25C95 22 98 32 91 39C79 51 65 59 53 61C45 63 45 75 34 75C23 73 19 58 21 46Z', ...c, 2.2) + line('M29 60C44 52 66 50 88 32', c[1], 1.4, 'stroke-dasharray="1 5"');
const FRAME = 'M22 76V34C22 22 30 20 39 25C48 31 56 29 64 22C74 15 82 22 82 34V60C82 72 73 71 66 70C57 69 53 74 53 82V95';
const colon = (w = 13, c = COL, d = FRAME) => tube(d, w, ...c) + line(d, c[1], w, 'stroke-dasharray="1.4 7.5" stroke-linecap="butt" opacity=".5"');
const caecum = line('M22 80C22 88 27 90 29 95', '#9E6350', 4) + line('M22 80C22 88 27 90 29 95', '#E3AD98', 1.8);
const mini = (x, y, s) => `<g transform="translate(${x} ${y}) scale(${s})">${liver()}${dot(30, 45, 8, '#6A4A66', '#402A3F')}${dot(50, 34, 6, '#6A4A66', '#402A3F')}${dot(26, 65, 5, '#6A4A66', '#402A3F')}</g>`;
const gullet = (d = 'M50 3V62', w = 15) => p('M41 60C41 70 38 77 24 79V93C50 99 86 97 87 74C88 60 73 55 64 59C61 61 59 63 59 58Z', ...STO, 2.2) + tube(d, w, ...ESO);
const dome = line('M5 72C14 50 34 50 40 55M60 55C68 50 87 50 95 72', '#8C5548', 5) + line('M5 72C14 50 34 50 40 55M60 55C68 50 87 50 95 72', '#D9978A', 2);
const rectum = tube('M88 12C72 8 62 14 54 27', 15, ...COL) + p('M43 24C40 40 30 46 32 62C34 74 43 78 44 95H57C58 78 69 74 69 60C69 46 64 40 63 24Z', ...COL, 2.2) + p('M41 80C34 80 32 92 39 95ZM60 80C67 80 69 92 62 95Z', '#C98676', '#8C5548');
const spleen = p('M30 18C54 5 84 24 86 52C87 78 66 94 48 87C39 83 50 73 46 62C42 50 21 50 19 38C18 28 22 22 30 18Z', ...SPL, 2.2) + line('M46 60C34 62 24 62 12 58', RED, 4) + line('M47 67C35 70 24 70 13 67', '#6F86A6', 4);
const LOOPS = 'M12 22C36 8 66 8 82 20C95 32 82 43 64 40C44 37 20 36 17 51C15 66 40 64 60 62C82 60 92 73 78 83C62 92 38 89 20 84';
const belly = p('M20 5C25 30 14 44 16 62C18 80 24 88 26 96H74C76 88 82 80 84 62C86 44 75 30 80 5Z', '#F0D2B9', '#B08466', 2.2) + line('M28 14C36 32 46 26 50 18C54 26 64 32 72 14', '#C9A085', 2);
const cavity = c => p('M50 5C78 5 92 26 91 52C90 80 72 96 50 96C28 96 10 80 9 52C8 26 22 5 50 5Z', '#F8E3D3', c, 6);
const inside = `<g transform="translate(17 22) scale(.66)">${tube(LOOPS, 12, ...BOW)}</g>`;
export const ORGANS = {
  cholecystite: gb(SORE) + line('M36 56C27 65 25 74 30 80', '#F2B9A8', 3) + stone(56, 36, 5) + flame(44, 70, 1),
  'angiocholite-lithiasique': tree(10) + smallGb + stone(50, 80, 6) + flame(72, 56, 1.05),
  lvbp: tree(11) + smallGb + stone(50, 62, 6) + stone(50, 78, 6.5),
  'lithiase-vesiculaire': gb() + many([[34, 80, 6], [47, 78, 5.5], [40, 68, 5], [29, 69, 4], [52, 67, 4]], stone),
  'plaie-voie-biliaire': tree() + smallGb + `<g transform="rotate(-24 50 68)"><path d="M36 64H64V72H36Z" fill="#FFFDF8"/></g>` + drop(62, 78, 1.1, '#A3B26C') + drop(73, 88, .8, '#A3B26C') + line('M70 52L56 62M76 60L58 66', '#4C6A78', 3),
  'complications-cholecystectomie': tree() + tube('M49 58C42 53 38 55 32 60', 5, ...BIL) + clip(36, 57, 40) + clip(29, 63, 40) + drop(20, 78, 1.1, '#A3B26C') + drop(32, 86, .8, RED),
  'cancer-pancreas': pancreas() + tumour(34, 56, 12),
  ampullome: tube('M62 6C60 30 56 42 44 52', 7, ...BIL) + tube('M94 40C76 46 60 50 45 56', 6, ...PAN) + tube('M42 8C22 8 20 30 20 52C20 78 34 90 62 88', 17, ...BOW) + tumour(35, 55, 10),
  'tumeurs-kystiques-pancreas': pancreas() + cyst(70, 40, 9) + cyst(58, 47, 7) + cyst(74, 54, 6) + cyst(83, 33, 6),
  'cancer-vesicule': gb() + tumour(34, 76, 13) + tumour(50, 66, 6),
  'pancreatite-aigue': pancreas(['#EDA268', '#A8542C']) + flame(48, 38, 1.1) + flame(76, 28, .85) + flame(32, 58, .8),
  'trauma-duodenopancreatique': pancreas() + crack('M56 34L51 44L59 50L53 66') + burst(72, 70, .95),
  'trauma-hepatique': liver() + crack('M34 18L40 32L30 42L42 54L34 72') + crack('M40 32L52 38', 2.4) + drop(62, 74, 1.1),
  'contusion-splenique': spleen + crack('M84 40L68 42L74 54L58 56') + drop(76, 82, 1.1),
  'infection-collections': pancreas() + dot(66, 64, 20, '#E6D9A2', '#A08A45', 2.4) + many([[58, 60], [70, 56], [74, 68], [62, 73], [67, 65]], (x, y) => dot(x, y, 2.4, '#A9B06A', '#77803F', 1)),
  'pancreatectomie-gauche': duod + p('M21 46C23 33 36 34 47 40L56 41L55 60C45 63 45 75 34 75C23 73 19 58 21 46Z', ...PAN, 2.2) + p('M66 42C74 38 80 30 88 25C96 22 98 32 91 39C84 46 76 52 67 56Z', '#FBF3DF', '#A9823F', 2) + cut('M61 26V72'),
  'cancer-colon-non-meta': colon() + caecum + tumour(82, 50, 11),
  appendicite: tube('M92 34C80 40 70 34 50 40', 9, ...BOW) + tube('M36 6V54', 26, ...COL) + line('M36 6V56', '#9E6350', 26, 'stroke-dasharray="1.4 11" stroke-linecap="butt" opacity=".5"') + tube('M42 68C44 84 58 74 66 90', 9, ...SORE) + flame(80, 74, 1),
  'occlusion-tumeur-colique': tube(BOWEL(), 6, ...BOW) + colon(19, COL, 'M20 76V34C20 22 30 20 39 25C48 31 56 29 64 22C74 15 82 22 82 36') + colon(8, COL, 'M82 56V62C82 72 73 71 66 70C57 69 53 74 53 82V95') + tumour(82, 48, 10),
  'ileus-biliaire': tube(LOOPS, 14, ...BOW) + stone(27, 45, 10),
  'cancer-rectum': rectum + tumour(43, 58, 12),
  'resection-rectum': rectum + cut('M28 40H74') + cut('M26 72H76') + clip(50, 56, 90),
  rch: colon() + caecum + line('M82 26V60C82 72 73 71 66 70C57 69 53 74 53 82V95', RED, 6, 'stroke-dasharray="5 3" stroke-linecap="butt"') + drop(66, 88, .9),
  paf: colon(14) + caecum + many([[22, 68], [24, 56], [20, 46], [24, 35], [31, 25], [42, 28], [52, 26], [62, 24], [72, 21], [81, 29], [83, 40], [80, 50], [83, 60], [73, 69], [61, 71], [54, 80], [53, 89]], (x, y) => dot(x, y, 3.3, '#B7546A', '#7C2F42', 1.2)),
  'occlusion-aigue': p('M10 58V34A19 19 0 0 1 48 34V58Z', ...BOW, 2.4) + p('M52 58V34A19 19 0 0 1 90 34V58Z', ...BOW, 2.4) + p('M28 92V72A19 17 0 0 1 72 72V92Z', ...BOW, 2.4) + p('M13 42H45V55H13ZM55 38H87V55H55ZM31 78H69V89H31Z', '#9FC0C4', '#6F979B', 1.4),
  volvulus: p('M44 78C20 70 8 44 20 22C30 6 46 12 49 30L52 30C54 12 70 6 80 22C92 44 80 70 56 78Z', ...COL, 2.4) + line('M50 28V72', '#9E6350', 3) + tube('M42 95C44 86 58 84 58 74', 7, ...COL) + tube('M60 95C58 86 44 84 44 74', 7, ...COL) + line('M24 86A30 14 0 0 0 76 86', '#4C6A78', 2.6) + p('M80 80L79 92L70 87Z', '#4C6A78', '#4C6A78', 1),
  sigmoidite: tube('M88 6V34C88 62 70 48 56 50C36 52 40 72 48 76V95', 15, ...SORE) + many([[74, 60], [60, 38], [44, 42], [29, 58], [33, 73], [97, 26]], (x, y) => dot(x, y, 6, '#EAB0A0', '#9C3E30', 2)) + flame(66, 78, 1),
  'aia-coelioscopie': tube('M82 6C74 22 62 12 58 28V68', 11, ...BOW) + tube('M42 28V66', 11, ...BOW) + p('M36 30A14 14 0 0 1 64 30V66C64 76 57 78 56 92H44C43 78 36 76 36 66Z', ...BOW, 2.2) + line('M50 26V70', '#4C6A78', 2.4, 'stroke-dasharray="3 3"') + p('M38 80C31 80 30 92 37 94ZM62 80C69 80 70 92 63 94Z', '#C98676', '#8C5548') + line('M6 34L30 50', '#4C6A78', 6) + line('M8 35L29 49', '#B9CBD2', 2.6) + dot(32, 51, 3, '#F6CF74', '#A8803A'),
  'cancer-estomac': stomach + folds + tumour(42, 68, 12),
  'ulcere-stenosant': tube('M14 62C5 68 8 82 13 93', 8, ...STO) + p('M40 4V24C42 36 42 48 34 55C28 60 20 59 14 60V65C22 67 28 76 42 87C66 98 95 77 94 46C93 20 80 8 66 10C58 12 53 19 51 25V4Z', ...STO, 2.2) + p('M46 58C60 64 78 62 91 56C89 76 68 90 46 84C38 80 34 74 32 69Z', '#C9D0A0', '#8D9660', 1.4) + line('M20 50V57M20 68V75', RED, 4),
  'ulcere-hemorragique': stomach + dot(34, 64, 9, '#F7E1C9', '#9C3E30', 2.4) + dot(34, 64, 4, RED) + drop(48, 74, .9) + drop(60, 78, 1.1) + drop(72, 70, .9),
  'cancer-cardia': stomach + folds + tumour(48, 26, 12),
  'contusion-abdominale': belly + dot(50, 74, 2.6, '#B08466') + dot(38, 56, 13, '#A88FA8', '', 0) + dot(38, 56, 7, '#7F6690', '', 0) + burst(62, 50, 1.15),
  'rupture-diaphragmatique': p('M60 58C56 40 60 14 78 16C94 20 92 46 78 58C80 72 72 84 56 80L58 72C64 72 64 66 60 58Z', ...STO, 2.2) + line('M4 74C12 48 34 46 58 60M80 60C88 62 93 68 96 74', '#8C5548', 6) + line('M4 74C12 48 34 46 58 60M80 60C88 62 93 68 96 74', '#D9978A', 2.6) + p('M10 44C10 22 22 8 34 8C42 12 40 34 40 42C28 40 18 42 10 48Z', '#F1CFCB', '#B98A86') + burst(52, 48, .7),
  'peritonite-aigue': cavity(RED) + inside + flame(50, 80, 1) + flame(24, 34, .7) + flame(77, 34, .7),
  'peritonite-postop': cavity(RED) + inside + stitches(50, 16, 82) + tube('M74 68C84 72 88 82 96 84', 4, '#DCE8EA', '#6E7F8A'),
  'ulcere-perfore': stomach + dot(30, 63, 7.5, '#4A2E28', '#F7E1C9', 2.6) + many([[26, 44, 4], [18, 34, 5], [30, 28, 3.6], [22, 18, 4.4]], (x, y, r) => dot(x, y, r, '#EAF3F4', '#6F979B')),
  'cancer-oesophage': gullet() + dome + tumour(50, 28, 12),
  'hernie-hiatale': p('M41 74C36 78 32 82 22 83V95C50 101 88 97 88 80C88 70 72 66 60 72Z', ...STO, 2.2) + p('M44 74C46 62 30 56 32 42C34 30 46 28 50 28C64 28 72 40 66 52C62 60 56 64 58 74Z', ...STO, 2.2) + tube('M50 3V26', 13, ...ESO) + line('M4 80C12 60 32 58 41 64M61 64C70 58 88 60 96 80', '#8C5548', 6) + line('M4 80C12 60 32 58 41 64M61 64C70 58 88 60 96 80', '#D9978A', 2.6),
  obesite: tube('M19 65C8 67 8 80 13 93', 9, ...STO) + p('M60 20C64 12 74 10 82 20C92 36 91 60 78 76C70 85 60 88 50 85C62 72 66 46 60 20Z', '#FBEDE4', '#A8685A', 1.8) + p('M39 4V24C41 36 42 46 34 52C30 56 24 56 18 57V73C26 74 32 78 40 82C56 74 60 48 51 24V4Z', ...STO, 2.2) + cut('M56 18C64 44 60 70 46 86'),
  rgo: stomach + p('M56 50C66 46 78 50 88 48C88 72 70 90 48 85C40 82 36 78 30 75C44 74 50 62 56 50Z', '#F0D48A', '#B5923E', 1.4) + line('M46 46V14', '#C9822E', 4) + p('M38 18L46 5L54 18Z', '#E7A13F', '#A9641D') + flame(62, 34, .85),
  chc: liver(['#C08A6E', '#7E4838']) + many([[20, 42, 5], [30, 28, 5], [46, 26, 5], [22, 64, 5], [74, 32, 5], [84, 30, 3.6]], (x, y, r) => dot(x, y, r, '#CF9F84', '#93604A', 1.2)) + tumour(42, 52, 14),
  'ictere-retentionnel': liver(['#D6AE4F', '#8D6A22']) + tube('M46 60V96M46 60C42 48 32 46 18 36M46 60C52 46 64 42 78 32M30 45C28 38 28 32 30 26', 6, '#A3B26C', '#64743A') + tumour(46, 88, 7),
  'kyste-hydatique-foie': liver() + hydatid(34, 46, 20),
  'stenose-voie-biliaire': tube(twigs, 6, ...BIL) + tube('M50 44C46 28 34 25 20 14M50 44C54 28 66 25 82 15M50 40V50', 14, ...BIL) + tube('M50 52V68', 2, ...BIL) + tube('M50 70V94', 8, ...BIL) + line('M34 60H43M66 60H57', RED, 4),
  'kyste-hydatique': p('M16 30C16 12 30 3 40 5C50 10 50 24 48 32C36 28 26 28 16 34Z', '#F1CFCB', '#B98A86') + `<g transform="translate(0 18)">${liver()}</g>` + hydatid(34, 50, 16) + line('M34 34V20', '#6F979B', 6) + line('M34 34V20', '#E9F2F1', 3) + tube('M46 60C56 68 58 78 58 96', 6, ...BIL) + dot(57, 80, 3.6, '#F3F8F4', '#6F979B') + dot(34, 16, 3.4, '#F3F8F4', '#6F979B'),
  'angiocholite-hydatique': tree(13) + many([[50, 56, 4.6], [50, 68, 5.6], [50, 81, 5]], (x, y, r) => dot(x, y, r, '#F3F8F4', '#6F979B', 1.8)) + `<g transform="translate(24 66)">${hydatid(0, 0, 14)}</g>` + flame(74, 58, 1.05),
  'cancer-voies-biliaires': tree(9) + smallGb + tumour(50, 38, 12),
  'dilatation-kystique': tree(7) + p('M50 38C66 42 72 54 70 66C68 78 58 82 54 88H46C42 82 32 78 30 66C28 54 34 42 50 38Z', ...BIL, 2.2) + line('M39 58C39 52 42 48 46 47', '#DCE4B4', 3),
  'colite-aigue-grave': colon(18, SORE) + flame(50, 50, 1.3) + flame(22, 58, .7) + flame(82, 46, .7),
  crohn: tube('M30 6V54', 24, ...COL) + line('M30 6V56', '#9E6350', 24, 'stroke-dasharray="1.4 11" stroke-linecap="butt" opacity=".5"') + tube('M94 66C92 88 70 92 62 80', 15, ...BOW) + tube('M62 80C58 72 62 66 60 60', 5, ...SORE) + tube('M60 58C58 48 50 46 42 48', 6, ...SORE) + tube('M94 66C96 48 82 46 80 34', 5, ...SORE) + tube('M80 32C78 18 88 12 94 10', 12, ...BOW),
  'cancer-colon-meta': `<g transform="translate(14 14) scale(.86)">${colon()}${caecum}${tumour(82, 50, 12)}</g>` + mini(-2, -4, .5),
  'rectum-metastases': `<g transform="translate(18 10) scale(.88)">${rectum}${tumour(43, 58, 13)}</g>` + mini(-3, 0, .52),
  'tne-digestives': tube(LOOPS, 12, ...BOW) + dot(64, 40, 12, '#E9B94F', '#96701F', 2.2) + many([[60, 36], [67, 35], [70, 42], [63, 45], [58, 42]], (x, y) => dot(x, y, 1.9, '#7A4F2A')) + many([[82, 52], [88, 44], [44, 50], [76, 58]], (x, y) => dot(x, y, 2.2, '#E9B94F', '#96701F', 1)),
  gist: stomach + folds + dot(84, 66, 15, '#C98DA0', '#7C4658', 2.4) + line('M76 62C82 56 90 58 93 64M76 70C82 66 88 68 92 72', '#A56579', 1.8),
  achalasie: p('M40 3C30 20 28 40 44 56C47 60 47 64 47 70H53C53 64 53 60 56 56C72 40 70 20 60 3Z', ...ESO, 2.2) + p('M33 26C42 30 58 30 67 26C70 38 64 48 56 55C52 58 48 58 44 55C36 48 30 38 33 26Z', '#E9D6A6', '#B79B58', 1.4) + p('M46 68C44 76 38 82 24 83V95C50 101 86 97 87 82C88 70 72 66 62 70C58 72 54 72 54 68Z', ...STO, 2.2) + line('M36 63H44M64 63H56', '#8C5548', 4),
  caustiques: gullet() + dome + many([[46, 14], [54, 24], [47, 36], [53, 47]], (x, y) => `<path d="M${x - 4} ${y}q4 -6 8 0q-4 7 -8 0Z" fill="#6B3A2E" stroke="#F1C9A8" stroke-width="1.2"/>`) + `<g transform="translate(76 26) rotate(28)"><path d="M-4 -18H4V-11C10 -8 10 -4 10 0V16H-10V0C-10 -4 -10 -8 -4 -11Z" fill="#E4EDF0" stroke="#5F7884" stroke-width="2"/><path d="M-10 3H10V16H-10Z" fill="#C2553F"/><path d="M0 -1L5 8H-5Z" fill="#F6D26F" stroke="#7A3A28" stroke-width="1.2"/></g>`,
  'stenose-caustique': gullet('M50 3V14', 18) + tube('M50 20V46', 3, ...SORE) + tube('M50 50V62', 15, ...ESO) + dome + line('M32 26H42M32 38H42M68 26H58M68 38H58', RED, 3.4),
};
function BOWEL() { return 'M36 48C48 40 62 44 66 50C62 58 46 54 38 62C44 70 56 64 64 62'; }

/* Petals: one palette for each theme, in the order of GROUPS (light, deep, edge), and four shapes that take turns inside a theme. */
const PET = [['#EBDCE6', '#CDB1C6', '#93748B'], ['#F6F3DE', '#DCE0AE', '#98A060'], ['#DCEAE5', '#ABCBC2', '#6C968B'], ['#F7D8C8', '#E6A98F', '#B07157'], ['#DBE6EE', '#A9C1D2', '#6A8AA0'], ['#F8E1DE', '#E4B3B0', '#B27F7C'], ['#FBECC4', '#ECCB80', '#AF8B45']];
const f = n => Math.round(n * 10) / 10;
export const seed = n => { const x = Math.sin(n * 91.7 + 4.3) * 43758.5453; return x - Math.floor(x); };
const SHAPE = [
  (l, w) => `M0 0C${f(-w)} ${f(-l * .3)} ${f(-w * 1.1)} ${f(-l * .95)} 0 ${f(-l)}C${f(w * 1.1)} ${f(-l * .95)} ${f(w)} ${f(-l * .3)} 0 0Z`,
  (l, w) => `M0 0C${f(-w * 1.1)} ${f(-l * .4)} ${f(-w * .8)} ${f(-l * .75)} 0 ${f(-l * 1.06)}C${f(w * .8)} ${f(-l * .75)} ${f(w * 1.1)} ${f(-l * .4)} 0 0Z`,
  (l, w) => `M0 0C${f(-w * 1.2)} ${f(-l * .4)} ${f(-w * 1.1)} ${f(-l * 1.05)} ${f(-w * .35)} ${f(-l)}Q0 ${f(-l * .98)} 0 ${f(-l * .88)}Q0 ${f(-l * .98)} ${f(w * .35)} ${f(-l)}C${f(w * 1.1)} ${f(-l * 1.05)} ${f(w * 1.2)} ${f(-l * .4)} 0 0Z`,
  (l, w) => `M0 0C${f(-w)} ${f(-l * .4)} ${f(-w)} ${f(-l * .8)} ${f(-w * .6)} ${f(-l * .93)}Q${f(-w * .3)} ${f(-l * 1.04)} 0 ${f(-l * .96)}Q${f(w * .3)} ${f(-l * 1.04)} ${f(w * .6)} ${f(-l * .93)}C${f(w)} ${f(-l * .8)} ${f(w)} ${f(-l * .4)} 0 0Z`,
];
const KIND = [[8, 13.5], [12, 9.5], [7, 16], [9, 12.5]];
const place = Object.fromEntries(GROUPS.flatMap((g, k) => COURSES.filter(c => c.group === g).map((c, i) => [c.id, { k, i }])));
const ringOf = (n, l, w, shape, paint, off = 0) => Array.from({ length: n }, (_, i) => `<path transform="rotate(${f(off + i * 360 / n)})" d="${SHAPE[shape](l, w)}" ${paint}/>`).join('');
const look = id => { const { k, i } = place[id] || { k: 0, i: 0 }, s = i % 4, [n, w] = KIND[s]; return { c: PET[k], flip: (i >> 2) % 2, s, n, w }; };
/** The organ alone, centred on 0,0 and 100 across. */
export const organ = id => `<g class="og" transform="translate(-50 -50)" stroke-linecap="round" stroke-linejoin="round">${ORGANS[id] || ''}</g>`;
// Four hearts, one for each petal shape: a dotted button, a daisy's dome, a ring of stamens, a small star.
const around = (n, r, d, a = '') => Array.from({ length: n }, (_, i) => `<circle cy="${-r}" r="${d}" transform="rotate(${f(i * 360 / n)})" ${a}/>`).join('');
const HEART = [
  '<circle r="13" fill="#EBC25F" stroke="#A97F2C" stroke-width="1.6"/><g fill="#A97F2C">' + around(7, 7.5, 1.5) + '<circle r="1.7"/></g>',
  '<circle r="15" fill="#D99B3F" stroke="#96642A" stroke-width="1.6"/><circle cy="-1.5" r="9" fill="#F0C766"/><g fill="#96642A">' + around(6, 5, 1.2) + '</g>',
  '<circle r="9" fill="#F6E3A4" stroke="#B48C3A" stroke-width="1.4"/><g fill="#E0AC46" stroke="#A97F2C" stroke-width=".8">' + around(9, 15, 2.8) + '</g>',
  '<circle r="12" fill="#F3D88C" stroke="#B48C3A" stroke-width="1.6"/><path d="M0 -8L2.2 -2.600L8 -2.400L3.500 1.200L5 7L0 3.700L-5 7L-3.500 1.200L-8 -2.400L-2.200 -2.600Z" fill="#C98F35"/>',
];
/** The open flower, centred on 0,0 and about 100 across. */
export function head(id) {
  const { c, flip, s, n, w } = look(id), [a, b, e] = flip ? [c[1], c[0], c[2]] : c;
  return `<g class="pt">${ringOf(n, 49, w, s, `fill="${b}" stroke="${e}" stroke-width="1.5"`, 180 / n)}${ringOf(n, 41, w * .92, s, `fill="${a}" stroke="${e}" stroke-width="1.5"`)}</g>${HEART[s]}`;
}
/** The same flower as a pale pencil line, before it has grown. */
export const ghost = id => { const { s, n, w } = look(id); return ringOf(n, 46, w, s, 'fill="none"') + '<circle r="13" fill="var(--card)"/>'; };
/** A closed bud that lets a little of the petals show. */
export const bud = id => { const { c } = look(id); return `<path d="M0 6C-11 0 -12 -16 0 -29C12 -16 11 0 0 6Z" fill="${c[1]}" stroke="${c[2]}"/><path d="M0 6C-5 -2 -5 -16 0 -29C5 -16 5 -2 0 6Z" fill="${c[0]}" stroke="${c[2]}" stroke-width=".8"/><path d="M0 9C-10 7 -14 -2 -11 -11C-6 -7 -2 -2 0 3C2 -2 6 -7 11 -11C14 -2 10 7 0 9Z" class="lf gl"/>`; };

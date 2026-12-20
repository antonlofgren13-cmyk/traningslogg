/* Övningarna, musklerna, färdiga mallar, kroppskartan och övningssökningen */
const MUSCLES = { brost: 'Bröst', framaxel: 'Främre axlar', sidoaxel: 'Sidoaxlar', bakaxel: 'Bakre axlar', biceps: 'Biceps', triceps: 'Triceps',
  underarm: 'Underarmar', mage: 'Mage', lats: 'Lats', ovrerygg: 'Övre rygg', landrygg: 'Ländrygg', sate: 'Säte', framlar: 'Framsida lår', baklar: 'Baksida lår', vader: 'Vader' };
// Övningarna, grupperade efter vilka muskler de främst tränar (viktigaste först – den styr kategorin i rekordboken).
// Bara de viktigaste musklerna, annars blir hela kartan grön efter ett pass.
const GYM_EX = {};
Object.entries({
  'brost framaxel triceps': 'Bench Press|Dumbbell Bench Press|Paused Bench Press|Larsen Press|Smith Machine Bench Press|Machine Chest Press|Cable Chest Press|Push-Up|Weighted Push-Up|Ring Push-Up',
  'brost framaxel': 'Incline Bench Press|Incline Dumbbell Press|Incline Machine Press|Smith Machine Incline Press|Reverse-Grip Bench Press|Incline Dumbbell Fly|Incline Cable Fly|Low-to-High Cable Fly|Decline Push-Up',
  'brost triceps': 'Dips|Weighted Dips|Assisted Dips|Machine Dips|Ring Dips|Decline Bench Press|Decline Dumbbell Press|Decline Machine Press|Incline Push-Up|Dumbbell Squeeze Press',
  'brost': 'Cable Crossover|Cable Fly|High-to-Low Cable Fly|Single-Arm Cable Fly|Dumbbell Fly|Decline Dumbbell Fly|Pec Deck|Svend Press',
  'brost lats': 'Dumbbell Pullover',
  'framaxel triceps': 'Machine Shoulder Press|Overhead Press|Seated Barbell Shoulder Press|Dumbbell Shoulder Press|Seated Dumbbell Shoulder Press|Single-Arm Dumbbell Press|Smith Machine Shoulder Press|Arnold Press|Push Press|Z Press|Kettlebell Overhead Press|Behind-the-Neck Press|Pike Push-Up|Handstand Push-Up',
  'framaxel brost': 'Landmine Press',
  'framaxel': 'Dumbbell Front Raise|Barbell Front Raise|Cable Front Raise|Plate Front Raise',
  'sidoaxel': 'Egyptian Cable Lateral Raise|Dumbbell Lateral Raise|Seated Dumbbell Lateral Raise|Cable Lateral Raise|Machine Lateral Raise|Lean-Away Lateral Raise|Incline Lateral Raise|Cable Y-Raise',
  'sidoaxel ovrerygg': 'Upright Row|Dumbbell Upright Row|Cable Upright Row',
  'bakaxel': 'Reverse Pec Deck|Dumbbell Rear Delt Fly|Incline Rear Delt Fly|Cable Rear Delt Fly',
  'bakaxel ovrerygg': 'Rope Face Pull|Dumbbell Rear Delt Row|Cable Rear Delt Row|Band Pull-Apart|Prone Y-Raise',
  'lats biceps': 'Weighted Pull-Up|Pull-Up|Assisted Pull-Up|Neutral-Grip Pull-Up|Chin-Up|Weighted Chin-Up|Assisted Chin-Up|Close-Grip Lat Pulldown|Reverse-Grip Lat Pulldown|Neutral-Grip Lat Pulldown',
  'lats': 'Kneeling Cable Pullover|Omni-Grip Lat Pulldown|Lat Pulldown|Wide-Grip Lat Pulldown|Single-Arm Lat Pulldown|Straight-Arm Pulldown|Machine Pullover',
  'lats ovrerygg': 'Dumbbell Row|Single-Arm Cable Row|Kettlebell Row|Meadows Row',
  'ovrerygg lats': 'Seated Cable Row|Chest-Supported Row|Barbell Row|Pendlay Row|Yates Row|T-Bar Row|Machine Row|Smith Machine Row|Wide-Grip Cable Row|Seal Row|Landmine Row|Incline Dumbbell Row|Inverted Row|Renegade Row',
  'ovrerygg': 'Incline Dumbbell Shrug|Barbell Shrug|Dumbbell Shrug|Machine Shrug|Cable Shrug|Trap Bar Shrug|Scapular Pull-Up|Kelso Shrug',
  'landrygg sate': 'Back Extension|Weighted Back Extension|Reverse Hyperextension|Superman|Bird Dog',
  'landrygg baklar': 'Good Morning|Seated Good Morning',
  'landrygg ovrerygg': 'Rack Pull',
  'biceps': 'Incline Dumbbell Curl|Barbell Curl|EZ-Bar Curl|Dumbbell Curl|Alternating Dumbbell Curl|Preacher Curl|Dumbbell Preacher Curl|Machine Preacher Curl|Machine Biceps Curl|Concentration Curl|Spider Curl|Cable Curl|Single-Arm Cable Curl|Bayesian Cable Curl|High Cable Curl|Drag Curl|21s Curl',
  'biceps underarm': 'Hammer Cheat Curl|Hammer Curl|Cross-Body Hammer Curl|Rope Hammer Curl|Preacher Hammer Curl|Zottman Curl',
  'underarm biceps': 'Reverse Curl|Reverse Cable Curl',
  'underarm': 'Wrist Curl|Reverse Wrist Curl|Cable Wrist Curl|Wrist Roller|Plate Pinch|Gripper|Dead Hang',
  'underarm ovrerygg': 'Farmer’s Walk|Suitcase Carry',
  'triceps brost': 'Close-Grip Bench Press|Floor Press|Dumbbell Floor Press|Diamond Push-Up|Bench Dips',
  'triceps': 'Eccentric Skullcrusher|Cable Triceps Kickback|Overhead Triceps Extension|Skullcrusher|Dumbbell Skullcrusher|Triceps Pushdown|Rope Pushdown|Reverse-Grip Pushdown|Single-Arm Pushdown|Cross-Cable Triceps Extension|Overhead Cable Triceps Extension|Dumbbell Overhead Triceps Extension|Single-Arm Overhead Triceps Extension|Machine Triceps Extension|Dumbbell Kickback|JM Press|Tate Press',
  'framlar sate': 'Squat|Single Leg Press|Leg Press|Low-Bar Squat|Paused Squat|Box Squat|Safety Bar Squat|Smith Machine Squat|Dumbbell Squat|Bodyweight Squat|Jump Squat|Belt Squat|Zercher Squat|Landmine Squat|Bulgarian Split Squat|Smith Machine Split Squat|Split Squat|Lunge|Walking Lunge|Reverse Lunge|Lateral Lunge|Step-Up|Box Jump|Pistol Squat|Sled Push',
  'framlar': 'Eccentric Leg Extension|Hack Squat|Leg Extension|Single-Leg Extension|Front Squat|Goblet Squat|Heels-Elevated Squat|Pendulum Squat|V-Squat|Sissy Squat|Reverse Nordic Curl|Wall Sit|Cyclist Squat',
  'baklar sate landrygg': 'Romanian Deadlift|Deadlift|Dumbbell Romanian Deadlift|Stiff-Leg Deadlift|Deficit Deadlift|Paused Deadlift',
  'baklar sate': 'Single-Leg Romanian Deadlift|B-Stance Romanian Deadlift|Smith Machine Romanian Deadlift|Glute-Ham Raise',
  'sate framlar baklar': 'Sumo Deadlift',
  'framlar sate landrygg': 'Trap Bar Deadlift',
  'ovrerygg baklar sate': 'Power Clean|Hang Clean|Power Snatch',
  'framlar framaxel sate': 'Thruster|Clean and Press|Wall Ball',
  'baklar': 'Seated Leg Curl|Nordic Ham Curl|Lying Leg Curl|Standing Leg Curl|Single-Leg Curl|Stability Ball Leg Curl|Sliding Leg Curl',
  'sate': 'Single-Leg Hip Thrust|Glute Bridge|Single-Leg Glute Bridge|Cable Glute Kickback|Machine Glute Kickback|Donkey Kick|Machine Hip Abduction|Cable Hip Abduction|Banded Lateral Walk|Clamshell|Frog Pump',
  'sate baklar': 'Hip Thrust|Machine Hip Thrust|Smith Machine Hip Thrust|Kettlebell Swing|Cable Pull-Through',
  'sate framlar': 'Sumo Squat|Curtsy Lunge',
  'vader': 'Standing Calf Raise|Single-Leg Calf Raise|Seated Calf Raise|Leg Press Calf Raise|Smith Machine Calf Raise|Donkey Calf Raise|Bodyweight Calf Raise|Dumbbell Calf Raise',
  'mage': 'Decline Crunch|Long-Lever Plank|L-Sit Hold|Plank|Side Plank|Weighted Plank|Crunch|Cable Crunch|Machine Crunch|Bicycle Crunch|Reverse Crunch|Sit-Up|Weighted Sit-Up|V-Up|Hanging Leg Raise|Hanging Knee Raise|Captain’s Chair Leg Raise|Lying Leg Raise|Toes-to-Bar|Ab Wheel Rollout|Barbell Rollout|Dragon Flag|Hollow Body Hold|Dead Bug|Flutter Kicks|Mountain Climber|Russian Twist|Cable Woodchop|Pallof Press|Dumbbell Side Bend|Heel Taps|Stability Ball Crunch'
}).forEach(([m, names]) => names.split('|').forEach(n => GYM_EX[n] = m.split(' ')));
const GYM_TPL = [
  ['push', 'Push', [['Bench Press', 3, '8', '72,5 % av 1RM'], ['Machine Shoulder Press', 3, '12'], ['Dips', 3, '12–15'],
    ['Eccentric Skullcrusher', 3, '8–10'], ['Egyptian Cable Lateral Raise', 3, '12'], ['Cable Triceps Kickback', 3, '20–30']]],
  ['pull', 'Pull', [['Weighted Pull-Up', 3, '6'], ['Seated Cable Row', 3, '10–12'], ['Kneeling Cable Pullover', 3, '15–20'],
    ['Hammer Cheat Curl', 3, '8–10'], ['Incline Dumbbell Curl', 2, '12–15']]],
  ['legs', 'Legs', [['Squat', 3, '4', '80 % av 1RM'], ['Romanian Deadlift', 3, '10'], ['Single Leg Press', 3, '15'], ['Eccentric Leg Extension', 3, '10–12'],
    ['Seated Leg Curl', 3, '10–12'], ['Standing Calf Raise', 3, '10–12'], ['Decline Crunch', 2, '10–12'], ['Long-Lever Plank', 2, '30 s']]]
].map(([id, name, ex]) => ({ id, name, ex: ex.map(([n, s, r, note]) => ({ n, s, r, note })) }));
// Kroppskartan: vänster halva ritas och speglas kring x=100. Kontur, sedan musklerna (id = nyckel i MUSCLES)
const GM_BASE = 'M100,58 L88,60 L86.3,71 C75.8,77 62.4,78 52.9,80 C38.9,82 31,94 31,108 C31,124 29,140 30,158 C26,172 23,192 24,218 C21,228 21,244 27,250 C33,252 35,244 34,232 C35,226 36,222 36,218 C39,196 43,178 45,162 C47,148 48,130 54,116 C57.8,135 66.2,152 71.4,168 C70.4,182 66,196 63.3,210 C60,240 62,268 68,290 C68,300 68,306 69,312 C64,330 66,358 72,380 L70,394 C68,404 90,404 88,394 L84,380 C88,356 92,330 88,312 C90,300 92,292 93,284 C96,260 98,236 100,218 Z';
const GM_ARM = 'M33,166 C29,180 27,196 28,214 L34,214 C37,198 41,182 44,166 C40,168 36,168 33,166 Z';
const GM = {
  fram: [['ovrerygg', 'M87.8,65 C82.1,71 72.9,75 62.4,78 L82.2,79 C85.8,76 87.9,71 87.8,65 Z'],
    ['sidoaxel', 'M51.4,81.5 C39.6,83.5 32.7,94 32.7,108 C34.5,116 36,122 39,127 C38.5,112 41.9,98 48.8,88.5 Z'],
    ['framaxel', 'M54.9,81 C61.7,81 68.1,83.5 72.4,87.5 C63.2,96 54,108 48,124 C45.5,126 43,127 41,127 C40.8,112 44.2,98 51.7,89 Z'],
    ['brost', 'M75.8,88 C66.7,96 58,107 53.4,119 C63.8,131 82.1,134 97.7,128 L97.7,86.5 C88.6,84.5 81.7,85 75.8,88 Z'],
    ['biceps', 'M40.5,130 C35.5,140 34,150 35.5,160 C38.5,163.5 43,163.5 45.5,160 C48,150 49,140 49.5,129 C46,131 43.5,131 40.5,130 Z'], ['underarm', GM_ARM],
    ['mage', 'M85.5,134.5 L97.8,133 L98,150 L86,151 C85.3,145 84.8,139.5 85.5,134.5 Z'], ['mage', 'M86.3,154 L98,153 L98.2,170 L87.7,171 Z'], ['mage', 'M87.8,174 L98.2,173 L98.3,190 L88.6,191 Z'],
    ['mage', 'M88.5,194 L98.2,193 L98,214 C93.2,212 89.6,206 88.5,194 Z'],
    ['mage', 'M55.8,124 C61.3,129 69.6,132.5 81.1,135 C81.8,150 84.1,170 85.9,192 C80.8,190 75.6,186 72.6,180 C69.6,165 62.3,145 55.8,124 Z'],
    ['framlar', 'M64.1,214 C60.5,238 62,264 68.5,288 C72,282 74,270 74,256 C74,240 70,226 64.1,214 Z'],
    ['framlar', 'M70.2,209 C79.3,214 87,226 88.5,244 C89,258 86,272 82,284 C78,276 76.5,264 76.5,250 C76.5,234 74,220 70.2,209 Z'],
    ['framlar', 'M90.5,250 C95,260 95,276 90,290 C86,292 83,291 82,288 C86,278 89,264 90.5,250 Z'],
    ['vader', 'M70.5,317 C66,331 66,347 70,360 C72.5,350 74.5,336 74.5,322 Z'], ['vader', 'M86,316 C90,328 90,344 86,358 C83,348 82,334 82,322 Z']],
  bak: [['ovrerygg', 'M100,60 C96,64 91.8,68 87.5,70 C78.2,76 66.6,79 57.2,81 C67.9,86 79.3,92 86.2,100 C90.8,112 95.4,128 100,140 Z'],
    ['bakaxel', 'M52.6,81.5 C39.6,83.5 32.7,94 32.7,108 C35,116 37,122 39,126 C42.5,112 49.4,100 60.3,92 C58.1,86 56.2,83 52.6,81.5 Z'],
    ['ovrerygg', 'M64.3,95 C72.4,97 80.5,102 85,108 C82.8,116 77,121 68.4,123 C63.8,116 62.1,106 64.3,95 Z'],
    ['triceps', 'M37,128.5 C33,138 31.5,150 33.5,162 C37,164 41,164 44,162 C45.5,150 46.5,140 47.5,128 C44,130 40,130 37,128.5 Z'], ['underarm', GM_ARM],
    ['lats', 'M56.9,121 C65.6,126 76.1,129.5 86.3,129 C88.4,144 90.5,158 93,172 C87.8,180 81.7,186 75.6,188 C71.4,168 63.6,146 56.9,121 Z'],
    ['landrygg', 'M91.7,146 C96.1,154 98.2,164 98.3,176 L98.1,203 C94.4,203 92.2,201 91.4,198 C92.6,190 94.8,182 95.2,176 C94.1,166 92.8,156 91.7,146 Z'],
    ['sate', 'M100,207 C88.7,205 76.4,206 67.8,212 C62.5,222 64,234 72,242 C82,248 92,248 100,244 Z'],
    ['baklar', 'M64.5,248 C62.5,264 65,280 71,294 C76,286 79.5,272 80,254 C75,252 70,250 64.5,248 Z'],
    ['baklar', 'M82.5,252 C82,268 84,282 88.5,294 C93.5,282 96,268 96.5,256 C92,256 87,254 82.5,252 Z'],
    ['vader', 'M70,313 C64,326 66,344 74,352 C78,342 80,328 80,315 C76,312.5 73,312 70,313 Z'], ['vader', 'M84,315 C84,328 86,342 88,352 C93,344 93,326 88.5,312.5 C86.5,312.5 85,313 84,315 Z']]
};
// Mjuka toningar: kroppen i textfärgen (syns i alla teman), tränade muskler grönt/orange
const GM_DEFS = '<defs><linearGradient id="gmB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="currentColor" stop-opacity=".13"/><stop offset="1" stop-color="currentColor" stop-opacity=".05"/></linearGradient>'
  + '<linearGradient id="gm2" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#5ee38a"/><stop offset="1" stop-color="#26a24b"/></linearGradient>'
  + '<linearGradient id="gm1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#ffbe4d"/><stop offset="1" stop-color="#ef8700"/></linearGradient></defs>';
// Toningarna ligger en gång i bakgrundslagret, som aldrig ritas om
$('.ambient').insertAdjacentHTML('beforeend', `<svg class="gmdefs" aria-hidden="true">${GM_DEFS}</svg>`);
const glMir = (d, c) => `<path class="${c}" d="${d}"/><path class="${c}" d="${d}" transform="matrix(-1 0 0 1 200 0)"/>`;
const glSvg = (side, cnt) => `<svg class="gm" viewBox="16 4 168 402" aria-hidden="true"><ellipse class="b" cx="100" cy="32" rx="18" ry="24"/>${glMir(GM_BASE, 'b')}`
  + GM[side].map(([m, d]) => glMir(d, 'm' + Math.min(2, cnt[m] || 0))).join('') + '</svg>';
const glBodies = cnt => `<div class="gbody"><span>${glSvg('fram', cnt)}<small>Fram</small></span><span>${glSvg('bak', cnt)}<small>Bak</small></span></div>`;
const GL_KEY = '<div class="glkey"><span><i class="k2"></i>2+ övningar</span><span><i class="k1"></i>1 övning</span><span><i class="k0"></i>ingen</span></div>';

const exMuscles = n => store.get('gymEx', {})[n] || GYM_EX[n] || [];
/* Övningssökning: på övningens namn, på muskel ("bröst") och på vanliga svenska namn ("bänkpress hantlar") */
const EX_SV = [[/bänkpress/g, 'bench press'], [/(knäböj|böj)/g, 'squat'], [/marklyft|\bmark\b/g, 'deadlift'], [/skivstångsrodd/g, 'barbell row'], [/rodd/g, 'row'],
  [/axelpress|militärpress/g, 'shoulder press'], [/latsdrag/g, 'pulldown'], [/räckhäv/g, 'pull up'], [/armhävning(ar)?/g, 'push up'], [/utfall/g, 'lunge'],
  [/höftlyft/g, 'hip thrust'], [/(tå|vad)(press|hävning(ar)?)/g, 'calf raise'], [/benpress/g, 'leg press'], [/benspark/g, 'leg extension'], [/(lår|ben)curl/g, 'leg curl'],
  [/sidolyft/g, 'lateral raise'], [/ryggresning(ar)?/g, 'back extension'], [/plankan/g, 'plank'], [/benlyft/g, 'leg raise'], [/situps?/g, 'sit up'], [/handtag/g, 'grip'],
  [/hant(el|lar)/g, 'dumbbell '], [/skivstång/g, 'barbell '], [/kabel/g, 'cable '], [/maskin/g, 'machine '], [/sittande/g, 'seated'], [/stående/g, 'standing'], [/liggande/g, 'lying'],
  [/lutande/g, 'incline'], [/enarms/g, 'single arm '], [/\b(med|i|på|och)\b/g, ' ']];
const exNorm = t => t.toLowerCase().replace(/[’']/g, '').replace(/[-–\s]+/g, ' ').trim();
const exNames = () => [...new Set([...Object.keys(GYM_EX), ...Object.keys(store.get('gymEx', {}))])].sort((a, b) => a.localeCompare(b, 'sv'));
const exFind = n => exNames().find(x => exNorm(x) === exNorm(n));
function exSearch(text) {
  const q = exNorm(text), words = t => t.split(' ').filter(Boolean), en = words(exNorm(EX_SV.reduce((a, [r, e]) => a.replace(r, e), q)));
  const muscle = m => exNorm(MUSCLES[m]) + (m === 'lats' ? ' rygg' : /lar$|sate|vader/.test(m) ? ' ben' : ''), hit = [];
  exNames().forEach(n => {
    const x = exNorm(n), flat = x.replace(/ /g, ''), ms = exMuscles(n);
    if (en.length && en.every(w => x.includes(w) || flat.includes(w))) hit.push([x.startsWith(en.join(' ')) ? 0 : 1, n]);
    else { const i = ms.findIndex(m => words(q).every(w => muscle(m).includes(w))); if (i >= 0) hit.push([2 + i, n]); }
  });
  return hit.sort((a, b) => a[0] - b[0]).map(h => h[1]);
}
const exLabel = n => exMuscles(n).map(m => MUSCLES[m]).join(' · ') || 'Inga muskler valda';

/**
 * The pose library. Every pose belongs to one phase of class, and `order`
 * places it within that phase so the body moves in a sensible direction
 * (floor to standing on the way up, standing to floor on the way down).
 *
 * `avoid` lists areas the pose loads. The generator leaves a pose out when
 * someone asks to go easy on one of them.
 */
export const PHASES = ["center", "warmup", "build", "peak", "cooldown", "rest"] as const;
export type Phase = (typeof PHASES)[number];

export const PHASE_LABELS: Record<Phase, string> = {
  center: "Arrive",
  warmup: "Warm up",
  build: "Build",
  peak: "Peak",
  cooldown: "Cool down",
  rest: "Rest",
};

export const LEVELS = ["beginner", "intermediate", "advanced"] as const;
export type Level = (typeof LEVELS)[number];

export const FOCUSES = ["full", "hips", "back", "strength", "relax"] as const;
export type Focus = (typeof FOCUSES)[number];

export const AREAS = ["knees", "wrists", "back", "neck"] as const;
export type Area = (typeof AREAS)[number];

export interface Pose {
  id: string;
  name: string;
  sanskrit: string;
  phase: Phase;
  level: Level;
  /** Position within the phase, low to high. */
  order: number;
  /** Held once on each side. */
  sided: boolean;
  /** Usual hold in seconds, per side. */
  seconds: number;
  focus: Exclude<Focus, "full">[];
  avoid: Area[];
  /** Spoken and shown in practice. */
  cue: string;
}

type Tags = { sided?: boolean; focus?: Pose["focus"]; avoid?: Area[] };

const B = "beginner", I = "intermediate", A = "advanced";

function pose(
  phase: Phase, order: number, level: Level, id: string, name: string, sanskrit: string,
  seconds: number, tags: Tags, cue: string,
): Pose {
  return {
    id, name, sanskrit, phase, level, order, seconds, cue,
    sided: tags.sided ?? false, focus: tags.focus ?? [], avoid: tags.avoid ?? [],
  };
}

export const POSES: Pose[] = [
  // Arrive
  pose("center", 1, B, "easy-pose", "Easy Pose", "Sukhasana", 75, { focus: ["relax"] },
    "Sit cross-legged, on a folded blanket if your hips are tight. Lengthen your spine and breathe slowly through your nose."),
  pose("center", 1, B, "constructive-rest", "Constructive Rest", "", 75, { focus: ["relax", "back"] },
    "Lie on your back with your knees bent and feet flat. Rest your hands on your belly and feel it rise and fall."),
  pose("center", 2, B, "childs-pose", "Child's Pose", "Balasana", 75, { focus: ["relax", "back", "hips"], avoid: ["knees"] },
    "Kneel, sit back toward your heels and fold forward. Rest your forehead down and breathe into your back."),
  pose("center", 1, B, "hero-pose", "Hero Pose", "Virasana", 60, { focus: ["relax"], avoid: ["knees"] },
    "Kneel and sit between your feet, on a block if you need the height. Rest your hands on your thighs."),

  // Warm up
  pose("warmup", 1, B, "knees-to-chest", "Knees to Chest", "Apanasana", 45, { focus: ["back", "relax"] },
    "On your back, hug both knees in and rock gently from side to side."),
  pose("warmup", 1, B, "pelvic-tilts", "Pelvic Tilts", "", 45, { focus: ["back", "relax"] },
    "On your back with feet flat, press your lower back down as you exhale and release it as you inhale."),
  pose("warmup", 2, B, "neck-shoulder-rolls", "Shoulder Rolls", "", 45, { focus: ["relax"] },
    "Sit tall. Roll your shoulders up, back and down, slowly, with your breath."),
  pose("warmup", 2, B, "seated-side-stretch", "Seated Side Stretch", "Parsva Sukhasana", 30, { sided: true, focus: ["back", "relax"] },
    "Sit tall with one hand on the floor beside you. Reach the other arm up and over, keeping both hips down."),
  pose("warmup", 3, B, "cat-cow", "Cat-Cow", "Marjaryasana-Bitilasana", 60, { focus: ["back", "relax"], avoid: ["wrists", "knees"] },
    "On hands and knees, inhale to lift your chest and tailbone. Exhale to round your spine. Keep moving with your breath."),
  pose("warmup", 4, B, "bird-dog", "Bird Dog", "", 30, { sided: true, focus: ["strength", "back"], avoid: ["wrists", "knees"] },
    "From hands and knees, reach one arm forward and the opposite leg back. Keep your hips level and your belly firm."),
  pose("warmup", 4, B, "thread-the-needle", "Thread the Needle", "Parsva Balasana", 45, { sided: true, focus: ["back", "relax"], avoid: ["knees", "neck"] },
    "From hands and knees, slide one arm under your chest and rest your shoulder down. Breathe between your shoulder blades."),
  pose("warmup", 5, B, "sphinx", "Sphinx", "Salamba Bhujangasana", 60, { focus: ["back"], avoid: ["back"] },
    "Lie on your belly and prop yourself on your forearms, elbows under shoulders. Draw your chest forward."),
  pose("warmup", 5, B, "cobra", "Cobra", "Bhujangasana", 30, { focus: ["back"], avoid: ["back", "wrists"] },
    "Lie on your belly with hands beside your ribs. Lift your chest using your back, not your hands. Keep your neck long."),
  pose("warmup", 6, B, "downward-dog", "Downward-Facing Dog", "Adho Mukha Svanasana", 45, { focus: ["strength", "back"], avoid: ["wrists"] },
    "Lift your hips up and back. Bend your knees as much as you need to keep your spine long."),
  pose("warmup", 6, B, "plank", "Plank", "Phalakasana", 30, { focus: ["strength"], avoid: ["wrists"] },
    "Stack your shoulders over your wrists and make one long line from head to heels. Lower your knees any time."),
  pose("warmup", 6, B, "low-lunge", "Low Lunge", "Anjaneyasana", 40, { sided: true, focus: ["hips"], avoid: ["knees"] },
    "Step one foot forward and lower the back knee. Sink your hips forward and lift your chest."),
  pose("warmup", 7, B, "ragdoll", "Ragdoll Fold", "Uttanasana", 45, { focus: ["back", "relax"], avoid: ["back"] },
    "Stand with feet hip-width apart, bend your knees and hang forward. Hold opposite elbows and let your head go."),
  pose("warmup", 8, B, "mountain", "Mountain Pose", "Tadasana", 40, {},
    "Stand tall with your weight even across both feet. Soften your shoulders and reach up through the crown of your head."),
  pose("warmup", 9, B, "standing-side-bend", "Standing Side Bend", "Parsva Urdhva Hastasana", 25, { sided: true, focus: ["back"] },
    "Reach both arms up, hold one wrist and lean to the side. Press evenly through both feet."),
  pose("warmup", 9, B, "standing-half-lift", "Standing Half Lift", "Ardha Uttanasana", 30, { focus: ["back", "strength"], avoid: ["back"] },
    "Hinge forward with hands on your shins. Lengthen your spine and look at the floor ahead of you."),

  // Build
  pose("build", 1, B, "chair", "Chair Pose", "Utkatasana", 35, { focus: ["strength"], avoid: ["knees"] },
    "Sit your hips back as if into a chair and reach your arms up. Keep your weight in your heels."),
  pose("build", 1, I, "revolved-chair", "Revolved Chair", "Parivrtta Utkatasana", 25, { sided: true, focus: ["strength", "back"], avoid: ["knees", "back"] },
    "From chair pose, bring your palms together and hook an elbow outside the opposite knee. Keep your knees level."),
  pose("build", 2, B, "high-lunge", "High Lunge", "Ashta Chandrasana", 35, { sided: true, focus: ["strength", "hips"], avoid: ["knees"] },
    "Step one foot back and stay on the ball of that foot. Bend your front knee over the ankle and reach up."),
  pose("build", 2, I, "revolved-high-lunge", "Revolved High Lunge", "Parivrtta Ashta Chandrasana", 30, { sided: true, focus: ["strength", "back"], avoid: ["knees", "back"] },
    "From a high lunge, bring your palms together and twist toward your front leg. Reach strongly through the back heel."),
  pose("build", 3, B, "warrior-1", "Warrior I", "Virabhadrasana I", 40, { sided: true, focus: ["strength", "hips"] },
    "Step one foot back with the heel down. Bend your front knee, turn your chest forward and raise your arms."),
  pose("build", 4, B, "warrior-2", "Warrior II", "Virabhadrasana II", 40, { sided: true, focus: ["strength", "hips"] },
    "Open your hips and arms wide and bend your front knee over the ankle. Look past your front hand."),
  pose("build", 5, B, "reverse-warrior", "Reverse Warrior", "Viparita Virabhadrasana", 30, { sided: true, focus: ["strength", "back"] },
    "From Warrior Two, rest your back hand lightly on your back leg and sweep the front arm up. Keep the front knee bent."),
  pose("build", 6, B, "extended-side-angle", "Extended Side Angle", "Utthita Parsvakonasana", 35, { sided: true, focus: ["strength", "hips"] },
    "Bend your front knee and rest your forearm on that thigh. Reach the top arm over your ear in one long line."),
  pose("build", 7, B, "triangle", "Triangle Pose", "Trikonasana", 40, { sided: true, focus: ["hips", "back"] },
    "With both legs straight, reach forward over your front leg, then lower that hand to your shin or a block. Open your chest."),
  pose("build", 7, I, "revolved-side-angle", "Revolved Side Angle", "Parivrtta Parsvakonasana", 30, { sided: true, focus: ["strength", "back"], avoid: ["knees", "back"] },
    "From a lunge, hook the opposite elbow outside your front knee. Press your palms together and turn your chest up."),
  pose("build", 7, A, "revolved-triangle", "Revolved Triangle", "Parivrtta Trikonasana", 35, { sided: true, focus: ["back", "hips"], avoid: ["back"] },
    "Square your hips over straight legs, lower the opposite hand to a block and twist from your ribs. Back off if your back rounds."),
  pose("build", 8, B, "pyramid", "Pyramid Pose", "Parsvottanasana", 40, { sided: true, focus: ["hips"], avoid: ["back"] },
    "Take a short stance with both legs straight and hips facing forward. Fold over your front leg with a long spine."),
  pose("build", 8, B, "goddess", "Goddess Pose", "Utkata Konasana", 40, { focus: ["strength", "hips"], avoid: ["knees"] },
    "Step wide with your toes turned out. Bend your knees over your toes and lift your arms like a cactus."),
  pose("build", 9, B, "wide-leg-fold", "Wide-Legged Forward Fold", "Prasarita Padottanasana", 50, { focus: ["hips", "back"], avoid: ["back"] },
    "Step your feet wide, hands on hips, and fold from your hip creases. Rest your hands on the floor or blocks."),
  pose("build", 9, B, "standing-knee-hug", "Standing Knee Hug", "", 25, { sided: true, focus: ["strength"] },
    "Stand tall and hug one knee toward your chest. Press down through your standing foot."),
  pose("build", 10, B, "garland", "Garland Pose", "Malasana", 45, { focus: ["hips"], avoid: ["knees"] },
    "Squat with your feet a little wider than your hips. Press your elbows into your knees. Sit on a block if your heels lift."),
  pose("build", 11, I, "lizard", "Lizard Pose", "Utthan Pristhasana", 45, { sided: true, focus: ["hips"], avoid: ["knees"] },
    "From a lunge, bring both hands inside your front foot. Lower to your forearms if there is room. Back knee can rest down."),
  pose("build", 12, I, "dolphin", "Dolphin Pose", "Ardha Pincha Mayurasana", 35, { focus: ["strength"] , avoid: ["neck"] },
    "Set your forearms on the floor and lift your hips up and back. Keep your head off the floor."),
  pose("build", 12, B, "forearm-plank", "Forearm Plank", "Makara Adho Mukha Svanasana", 30, { focus: ["strength"], avoid: ["back"] },
    "Rest on your forearms with your body in one long line. Firm your belly so your lower back stays supported."),
  pose("build", 13, I, "side-plank", "Side Plank", "Vasisthasana", 25, { sided: true, focus: ["strength"], avoid: ["wrists"] },
    "From plank, roll onto the outside of one foot and stack your hips. Lower the bottom knee for more support."),
  pose("build", 13, I, "chaturanga", "Low Plank", "Chaturanga Dandasana", 15, { focus: ["strength"], avoid: ["wrists"] },
    "From plank, shift forward and lower halfway with your elbows close to your ribs. Knees down is a good option."),
  pose("build", 14, I, "upward-dog", "Upward-Facing Dog", "Urdhva Mukha Svanasana", 20, { focus: ["back", "strength"], avoid: ["back", "wrists"] },
    "Press into your hands and the tops of your feet and lift your thighs. Draw your shoulders back and down."),

  // Peak
  pose("peak", 1, B, "tree", "Tree Pose", "Vrksasana", 40, { sided: true, focus: ["strength", "hips"] },
    "Stand on one leg with the other foot on your calf or inner thigh, never on the knee. Fix your eyes on one point."),
  pose("peak", 1, I, "eagle", "Eagle Pose", "Garudasana", 30, { sided: true, focus: ["strength", "back"], avoid: ["knees"] },
    "Bend your knees and cross one leg over the other. Cross your arms the opposite way and lift your elbows."),
  pose("peak", 2, I, "half-moon", "Half Moon", "Ardha Chandrasana", 30, { sided: true, focus: ["strength", "hips"] },
    "Balance on one leg with that hand on a block. Lift the other leg to hip height and stack your hips."),
  pose("peak", 2, I, "warrior-3", "Warrior III", "Virabhadrasana III", 25, { sided: true, focus: ["strength"], avoid: ["back"] },
    "Tip forward on one leg until your body is one long line. Keep your hips level and your standing knee soft."),
  pose("peak", 3, I, "dancer", "Dancer Pose", "Natarajasana", 30, { sided: true, focus: ["back", "strength"], avoid: ["back"] },
    "Stand on one leg and hold the other foot behind you. Kick into your hand to lift your chest."),
  pose("peak", 3, I, "standing-split", "Standing Split", "Urdhva Prasarita Eka Padasana", 25, { sided: true, focus: ["hips", "strength"], avoid: ["back"] },
    "Fold over one leg and float the other up behind you. Keep your hips level rather than chasing height."),
  pose("peak", 4, I, "crow", "Crow Pose", "Bakasana", 25, { focus: ["strength"], avoid: ["wrists"] },
    "Squat with hands down and knees high on your upper arms. Look forward and lean until your toes float."),
  pose("peak", 5, A, "side-crow", "Side Crow", "Parsva Bakasana", 20, { sided: true, focus: ["strength", "back"], avoid: ["wrists", "back"] },
    "From a twisted squat, place both hands down beside you. Lean forward until your feet lift, legs stacked."),
  pose("peak", 5, A, "forearm-stand", "Forearm Stand", "Pincha Mayurasana", 35, { focus: ["strength"], avoid: ["neck", "back"] },
    "At a wall, set your forearms shoulder-width apart and kick up gently. Press down and keep your head off the floor."),
  pose("peak", 5, A, "handstand", "Handstand", "Adho Mukha Vrksasana", 25, { focus: ["strength"], avoid: ["wrists", "back"] },
    "At a wall, plant your hands shoulder-width apart and kick up with control. Push the floor away."),
  pose("peak", 5, A, "headstand", "Headstand", "Sirsasana", 45, { focus: ["strength"], avoid: ["neck"] },
    "At a wall, press through your forearms so there is almost no weight on your head. Come down at once if your neck hurts."),
  pose("peak", 6, I, "camel", "Camel Pose", "Ustrasana", 30, { focus: ["back"], avoid: ["back", "neck", "knees"] },
    "Kneel with hands on your lower back and lift your chest up, then back. Reach for your heels only if it feels easy."),
  pose("peak", 6, B, "locust", "Locust Pose", "Salabhasana", 30, { focus: ["back", "strength"], avoid: ["back"] },
    "Lie on your belly and lift your chest, arms and legs. Reach back through your toes and keep your neck long."),
  pose("peak", 7, I, "bow", "Bow Pose", "Dhanurasana", 25, { focus: ["back"], avoid: ["back", "knees"] },
    "On your belly, hold your ankles and kick your feet into your hands to lift your chest."),
  pose("peak", 7, I, "boat", "Boat Pose", "Navasana", 30, { focus: ["strength"], avoid: ["back"] },
    "Sit and lean back with a long spine, then lift your feet. Keep your knees bent if your back starts to round."),
  pose("peak", 8, B, "bridge", "Bridge Pose", "Setu Bandhasana", 40, { focus: ["back", "strength", "hips"], avoid: ["neck"] },
    "On your back with feet flat, press down to lift your hips. Keep your knees in line and your head still."),
  pose("peak", 9, A, "wheel", "Wheel Pose", "Urdhva Dhanurasana", 25, { focus: ["back", "strength"], avoid: ["back", "wrists", "neck"] },
    "From bridge, plant your hands by your ears and press up. Come down slowly with your chin tucked."),
  pose("peak", 7, A, "splits", "Splits", "Hanumanasana", 45, { sided: true, focus: ["hips"], avoid: ["knees", "back"] },
    "From a half split, slide your front heel forward with blocks under your hands. Stop where you can still breathe easily."),
  pose("peak", 1, B, "standing-heel-raise", "Heel Raises", "", 30, { focus: ["strength"] },
    "Stand tall and rise slowly onto the balls of your feet. Pause at the top, then lower with control."),

  // Cool down
  pose("cooldown", 1, B, "puppy", "Puppy Pose", "Uttana Shishosana", 50, { focus: ["back", "relax"], avoid: ["knees", "neck"] },
    "From hands and knees, walk your hands forward and melt your chest down. Keep your hips over your knees."),
  pose("cooldown", 1, I, "pigeon", "Pigeon Pose", "Eka Pada Rajakapotasana", 75, { sided: true, focus: ["hips"], avoid: ["knees"] },
    "Bring one shin forward and extend the other leg back. Fold over your front leg. Use a blanket under your hip."),
  pose("cooldown", 1, I, "frog", "Frog Pose", "Mandukasana", 60, { focus: ["hips"], avoid: ["knees"] },
    "On your forearms, slide your knees wide and keep your ankles behind them. Ease your hips back and breathe."),
  pose("cooldown", 2, B, "seated-forward-fold", "Seated Forward Fold", "Paschimottanasana", 60, { focus: ["back", "relax"], avoid: ["back"] },
    "Sit with your legs long and hinge forward from your hips. Bend your knees and let your head be heavy."),
  pose("cooldown", 2, B, "head-to-knee", "Head-to-Knee Pose", "Janu Sirsasana", 50, { sided: true, focus: ["hips", "relax"], avoid: ["back"] },
    "Extend one leg and bring the other foot to your inner thigh. Fold gently over the long leg."),
  pose("cooldown", 2, B, "bound-angle", "Bound Angle Pose", "Baddha Konasana", 60, { focus: ["hips", "relax"] },
    "Bring the soles of your feet together and let your knees fall open. Sit tall or fold a little forward."),
  pose("cooldown", 2, B, "wide-seated-fold", "Wide-Angle Seated Fold", "Upavistha Konasana", 60, { focus: ["hips"], avoid: ["back"] },
    "Open your legs wide with your toes pointing up. Walk your hands forward with a long spine."),
  pose("cooldown", 3, I, "fire-log", "Fire Log Pose", "Agnistambhasana", 60, { sided: true, focus: ["hips"], avoid: ["knees"] },
    "Stack one shin on top of the other. Flex both feet, sit tall, and ease off if your knees complain."),
  pose("cooldown", 3, I, "cow-face", "Cow Face Pose", "Gomukhasana", 50, { sided: true, focus: ["hips"], avoid: ["knees"] },
    "Stack your knees with your feet beside your hips. Sit tall or fold forward."),
  pose("cooldown", 3, B, "seated-twist", "Seated Twist", "Ardha Matsyendrasana", 40, { sided: true, focus: ["back"], avoid: ["back"] },
    "Cross one foot over the opposite leg. Lengthen as you inhale and turn toward the bent knee as you exhale."),
  pose("cooldown", 3, I, "half-lotus", "Half Lotus", "Ardha Padmasana", 45, { sided: true, focus: ["hips", "relax"], avoid: ["knees"] },
    "Rest one foot on the opposite thigh. The turn comes from your hip, so stop if you feel it in your knee."),
  pose("cooldown", 4, I, "shoulder-stand", "Supported Shoulder Stand", "Salamba Sarvangasana", 60, { focus: ["strength"], avoid: ["neck", "back"] },
    "With a folded blanket under your shoulders, lift your legs and support your back. Do not turn your head."),
  pose("cooldown", 5, I, "plow", "Plow Pose", "Halasana", 45, { focus: ["back"], avoid: ["neck", "back"] },
    "On your back, bring your legs over your head and keep supporting your back. Do not turn your head."),
  pose("cooldown", 6, B, "fish", "Fish Pose", "Matsyasana", 40, { focus: ["back"], avoid: ["neck", "back"] },
    "On your back, slide your forearms under you and lift your chest. Keep almost no weight on your head."),
  pose("cooldown", 7, B, "figure-four", "Reclined Figure Four", "Supta Kapotasana", 50, { sided: true, focus: ["hips", "relax"] },
    "On your back, cross one ankle over the opposite thigh. Draw that leg toward you and relax your shoulders."),
  pose("cooldown", 7, B, "reclined-hamstring", "Reclined Hamstring Stretch", "Supta Padangusthasana", 45, { sided: true, focus: ["hips", "back"] },
    "On your back, raise one leg and hold behind the thigh or with a strap. Keep your other hip heavy."),
  pose("cooldown", 8, B, "happy-baby", "Happy Baby", "Ananda Balasana", 50, { focus: ["hips", "relax", "back"] },
    "On your back, hold the outsides of your feet or your shins. Draw your knees toward your armpits and rock gently."),
  pose("cooldown", 9, B, "supine-twist", "Reclined Twist", "Supta Matsyendrasana", 50, { sided: true, focus: ["back", "relax"], avoid: ["back"] },
    "On your back, hug one knee in and guide it across your body. Let your shoulders stay heavy."),
  pose("cooldown", 10, B, "reclined-butterfly", "Reclined Butterfly", "Supta Baddha Konasana", 75, { focus: ["hips", "relax"] },
    "Lie back with the soles of your feet together and knees wide. Support your knees with blankets if you have them."),
  pose("cooldown", 10, B, "supported-fish", "Supported Fish", "", 75, { focus: ["relax", "back"], avoid: ["back"] },
    "Lie back over a bolster or rolled blanket under your upper back. Support your head and let your arms open."),
  pose("cooldown", 11, B, "legs-up-wall", "Legs Up the Wall", "Viparita Karani", 90, { focus: ["relax"] },
    "Bring your hips near a wall and rest your legs up it. No wall? Rest your calves on a chair or keep your knees bent."),

  // Rest
  pose("rest", 1, B, "savasana", "Savasana", "Shavasana", 180, { focus: ["relax"] },
    "Lie on your back with your arms and legs loose. Close your eyes. There is nothing left to do."),
  pose("rest", 1, B, "side-savasana", "Side-Lying Rest", "Parsva Savasana", 180, { focus: ["relax"] },
    "Lie on your side with a pillow under your head and between your knees. Let your breath settle."),
];

const BY_ID = new Map(POSES.map((p) => [p.id, p]));

export function getPose(id: string): Pose {
  const found = BY_ID.get(id);
  if (!found) throw new Error(`Unknown pose: ${id}`);
  return found;
}

export const hasPose = (id: string) => BY_ID.has(id);

export const levelRank = (level: Level) => LEVELS.indexOf(level);

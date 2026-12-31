// The exercise library. met = rough effort level, used only to estimate calories.
import { PLAN_EXERCISES, planId } from './plans.js';

const YOURS = [
  ['Standing Overhead Side Reach', 3.5], ['Alternating Overhead Knee Drive', 6], ['Standing Alternating Knee Raises', 5],
  ['Overhead Knee Drive (Left Leg)', 6], ['Overhead Knee Drive (Right Leg)', 6], ['Standing Cross-Body Boxing Punches', 6],
  ['Standing Diagonal Arm Swing (Woodchop)', 5], ['Standing Knee Raise with Under-Knee Clap', 6], ['Lateral Step Tap', 4.5],
  ['Inner Thigh Heel Tap', 5], ['Flutter Kicks', 4], ['Bicycle Crunches', 5], ['Standing Oblique Crunch', 4.5],
  ['Standing Side Knee Crunch', 5], ['Standing Cross Knee Crunch', 5], ['Standing Boxing Punches', 6], ['Alternative Crunch', 4],
  ['Standing Toe Touch', 4], ['Floor Touch', 4.5], ['Lunges', 6], ['Step-Ups', 7], ['Low-Impact Step-Back with Arm Opens', 4.5],
  ['Low-Impact Step-Back with Overhead Arm Raises', 5], ['Standing Forward Bend to Overhead Twist', 4], ['Squats', 5.5],
  ['Plank', 3.5], ['Standing Kick (Straight Leg Kicks)', 5], ['Butt Kicks', 7.5], ['Prisoner Squat with Alternating Knee Raise', 6.5],
  ['Push Up with Knee Tuck', 7.5], ['Crab Toe Touches', 6.5], ['Explosive Push Ups', 8], ['Jumping Jacks', 8], ['Side Bend', 3.5],
  ['Jump Squats', 8], ['Push Ups', 7], ['High Knees', 8], ['Burpees', 8.5], ['Mountain Climbers', 8], ['Russian Twist', 5],
];

const DUMBBELL = {
  Chest: [4.5, 'Bench Press', 'Incline Bench Press', 'Decline Bench Press', 'Floor Press', 'Neutral-Grip Bench Press', 'Reverse-Grip Bench Press',
    'Single-Arm Bench Press', 'Alternating Bench Press', 'Squeeze Press', 'Incline Squeeze Press', 'Chest Fly', 'Incline Fly', 'Decline Fly',
    'Floor Fly', 'Low-to-High Fly', 'Pullover', 'Svend Press', 'Around the World', 'Push-Up on Dumbbells', 'Deficit Push-Up'],
  Back: [5, 'Bent-Over Row', 'Single-Arm Row', 'Alternating Bent-Over Row', 'Underhand Row', 'Wide Row', 'Chest-Supported Row', 'Seal Row',
    'Tripod Row', 'Dead-Stop Row', 'Kroc Row', 'Gorilla Row', 'Renegade Row', 'Shrug', 'Incline Shrug', 'Good Morning', 'Back Extension', 'Superman Row'],
  Shoulders: [4.5, 'Standing Shoulder Press', 'Seated Shoulder Press', 'Single-Arm Shoulder Press', 'Alternating Shoulder Press', 'Neutral-Grip Shoulder Press',
    'Arnold Press', 'Push Press', 'Z Press', 'Half-Kneeling Shoulder Press', 'Scott Press', 'Cuban Press', 'Lateral Raise', 'Seated Lateral Raise',
    'Leaning Lateral Raise', 'Lying Lateral Raise', 'Front Raise', 'Alternating Front Raise', 'Scaption Raise', 'Lu Raise', 'Incline Y Raise',
    'Rear Delt Fly', 'Incline Rear Delt Fly', 'Rear Delt Row', 'Upright Row', 'Halo', 'External Rotation', 'Internal Rotation'],
  Biceps: [3.5, 'Bicep Curl', 'Alternating Bicep Curl', 'Seated Bicep Curl', 'Incline Curl', 'Hammer Curl', 'Cross-Body Hammer Curl', 'Incline Hammer Curl',
    'Concentration Curl', 'Preacher Curl', 'Preacher Hammer Curl', 'Spider Curl', 'Zottman Curl', 'Reverse Curl', 'Drag Curl', 'Wide Curl', 'Waiter Curl', '21s Curl'],
  Triceps: [3.5, 'Overhead Triceps Extension', 'Seated Overhead Triceps Extension', 'Single-Arm Overhead Triceps Extension', 'Skull Crusher',
    'Floor Skull Crusher', 'Incline Triceps Extension', 'Cross-Body Triceps Extension', 'Rolling Triceps Extension', 'Triceps Kickback',
    'Single-Arm Triceps Kickback', 'Tate Press', 'JM Press', 'Close-Grip Bench Press', 'Close-Grip Floor Press'],
  Forearms: [3, 'Wrist Curl', 'Reverse Wrist Curl', 'Behind-the-Back Wrist Curl', 'Wrist Rotation', 'Radial Deviation', 'Farmer Hold', 'Hex Hold'],
  Legs: [6, 'Goblet Squat', 'Heel-Elevated Goblet Squat', 'Goblet Pulse Squat', 'Goblet Box Squat', 'Front Squat', 'Suitcase Squat', 'Sumo Squat', 'Overhead Squat',
    'Split Squat', 'Bulgarian Split Squat', 'Forward Lunge', 'Reverse Lunge', 'Deficit Reverse Lunge', 'Walking Lunge', 'Lateral Lunge', 'Curtsy Lunge',
    'Overhead Lunge', 'Cossack Squat', 'Step-Up', 'Lateral Step-Up', 'Single-Leg Box Squat', 'Jump Squat', 'Wall Sit', 'Leg Extension',
    'Standing Calf Raise', 'Single-Leg Calf Raise', 'Seated Calf Raise'],
  Glutes: [5.5, 'Romanian Deadlift', 'Single-Leg Romanian Deadlift', 'Staggered-Stance Romanian Deadlift', 'Stiff-Leg Deadlift', 'Deadlift', 'Sumo Deadlift',
    'Suitcase Deadlift', 'Hip Thrust', 'Single-Leg Hip Thrust', 'Glute Bridge', 'Single-Leg Glute Bridge', 'Frog Pump', 'Donkey Kick', 'Fire Hydrant', 'Lying Leg Curl'],
  Core: [4.5, 'Weighted Russian Twist', 'Weighted Side Bend', 'Wood Chop', 'Reverse Wood Chop', 'Weighted Crunch', 'Weighted Sit-Up', 'Sit-Up to Press', 'Weighted V-Up',
    'Toe Touch Crunch', 'Weighted Dead Bug', 'Weighted Leg Raise', 'Hollow Body Hold', 'Plank Pull-Through', 'Side Plank Raise', 'Windmill', 'Standing Rotation',
    'Weighted Bicycle Crunch', 'Suitcase Carry'],
  'Full body': [8, 'Thruster', 'Single-Arm Thruster', 'Dumbbell Swing', 'Single-Arm Swing', 'Snatch', 'Hang Snatch', 'Clean', 'Hang Clean', 'Clean and Press', 'Clean and Jerk',
    'High Pull', 'Sumo Squat High Pull', 'Man Maker', 'Devil Press', 'Dumbbell Burpee', 'Burpee Deadlift', 'Squat Curl Press', 'Reverse Lunge to Curl',
    'Lunge to Shoulder Press', 'Step-Up to Press', 'Box Step-Over', 'Romanian Deadlift to Row', 'Push-Up to Row', 'Bear Crawl Drag', 'Turkish Get-Up',
    'Farmer Carry', 'Overhead Carry', 'Front Rack Carry', 'Weighted Punches'],
};

const slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

export const GROUPS = ['Your plan', 'Bodyweight', ...Object.keys(DUMBBELL)];
export const LIBRARY = [
  ...Object.entries(PLAN_EXERCISES).map(([name, [met, video]]) => ({ id: planId(name), name, met, video, group: 'Your plan', dumbbell: /dumbbell/.test(video) })),
  ...YOURS.map(([name, met]) => ({ id: slug(name), name, met, group: 'Bodyweight', dumbbell: false })),
  ...Object.entries(DUMBBELL).flatMap(([group, [met, ...names]]) =>
    names.map((name) => ({ id: `db-${slug(name)}`, name, met, group, dumbbell: true }))),
];
const index = new Map(LIBRARY.map((x) => [x.id, x]));
export const byId = (id) => index.get(id);

/** Every word typed must match the name, the group or "dumbbell". */
export const search = (text, group = 'All') => {
  const words = text.toLowerCase().replace(/-/g, ' ').split(/\s+/).filter(Boolean);
  return LIBRARY.filter((x) => {
    const hay = `${x.name} ${x.group} ${x.dumbbell ? 'dumbbell' : ''}`.toLowerCase().replace(/-/g, ' ');
    return (group === 'All' || x.group === group) && words.every((w) => hay.includes(w));
  });
};

export const videoUrl = (x) => {
  const name = x.video || (x.dumbbell && !/dumbbell/i.test(x.name) ? `dumbbell ${x.name}` : x.name);
  return `https://www.youtube.com/results?search_query=${encodeURIComponent(`how to do ${name} exercise`)}`;
};

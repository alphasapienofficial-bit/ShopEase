// Your three workout days. To change one, edit the lines below:
// [name, sets, target, rest in seconds, seconds of work for timed sets]
const CARDIO = (n) => [['Spot Run', n, '60 s', 20, 60], ['High Knees', n, '45 s', 20, 45], ['High Knee Claps', n, '45 s', 20, 45]];

const DAYS = [
  ['d1', 'Day 1', 'Push + Core + Cardio', [
    ['Flat Floor Press', 3, '10–12 reps', 60], ['Floor Hammer Press', 3, '10–12 reps', 60], ['Flat Floor Flys', 3, '12–15 reps', 60],
    ['Lateral Raises', 3, '12–15 reps', 45], ['Double Skullcrusher', 3, '10–12 reps', 60], ['Single Tate Press', 3, '10–12 reps/side', 45],
    ['Weighted Ab Crunches', 3, '15–20 reps', 45], ...CARDIO(3)]],
  ['d2', 'Day 2', 'Pull + Core + Cardio', [
    ['Single Side Rows', 3, '10–12 reps/side', 60], ['Leaning Rear Flys', 3, '12–15 reps', 60], ['Alt Bicep Curl Hold', 3, '10–12 reps/side', 60],
    ['Double Hammer Curls', 3, '10–12 reps', 60], ['Twist Curls', 3, '10–12 reps', 45], ['Plank Arm Reaches', 3, '30–45 s', 45, 45], ...CARDIO(3)]],
  ['d3', 'Day 3', 'Legs + Core + Cardio', [
    ['Dumbbell Squats', 3, '10–12 reps', 75], ['Goblet Sumo Squats', 3, '12–15 reps', 60], ['Single Split Squat', 3, '8–10 reps/side', 60],
    ['RDLs', 3, '10–12 reps', 75], ['Standing Calf Raises', 3, '15–20 reps', 45], ['Jackknives', 3, '12–15 reps', 45], ...CARDIO(2)]],
];

// Effort level and what to look up on YouTube for each plan exercise.
export const PLAN_EXERCISES = {
  'Flat Floor Press': [6, 'dumbbell floor press'], 'Floor Hammer Press': [6, 'dumbbell neutral grip floor press'], 'Flat Floor Flys': [5, 'dumbbell floor fly'],
  'Lateral Raises': [5, 'dumbbell lateral raise'], 'Double Skullcrusher': [5, 'dumbbell skull crusher on floor'], 'Single Tate Press': [5, 'single arm dumbbell tate press'],
  'Weighted Ab Crunches': [4.5, 'dumbbell weighted crunch'], 'Single Side Rows': [6, 'single arm dumbbell row'], 'Leaning Rear Flys': [5, 'bent over dumbbell rear delt fly'],
  'Alt Bicep Curl Hold': [5, 'alternating dumbbell bicep curl with hold'], 'Double Hammer Curls': [5, 'dumbbell hammer curl'], 'Twist Curls': [5, 'dumbbell twist curl'],
  'Plank Arm Reaches': [5, 'plank arm reach'], 'Dumbbell Squats': [6, 'dumbbell squat'], 'Goblet Sumo Squats': [6, 'dumbbell goblet sumo squat'],
  'Single Split Squat': [6, 'dumbbell split squat'], RDLs: [6, 'dumbbell romanian deadlift'], 'Standing Calf Raises': [5, 'dumbbell standing calf raise'],
  Jackknives: [6, 'jackknife ab'], 'Spot Run': [8, 'spot running'], 'High Knee Claps': [8, 'high knee claps'],
};

export const planId = (name) => (name === 'High Knees' ? 'high-knees' : `plan-${name.toLowerCase().replace(/[^a-z]+/g, '-')}`);
export const PLANS = DAYS.map(([id, day, title, rows]) => ({
  id, day, title,
  items: rows.map(([name, sets, goal, rest, secs]) => ({ id: planId(name), sets, goal, rest, ...(secs && { secs }) })),
}));

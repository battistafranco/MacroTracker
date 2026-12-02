import { insightsSurface } from './surface-ids';

/** A complete dashboard, so the model sees how the MacroTracker components fit together. */
const exampleComponents = [
  { id: 'root', component: 'Grid', columns: 1, children: ['tiles', 'calories-chart', 'details'] },
  { id: 'tiles', component: 'Grid', columns: 4, children: ['avg-calories', 'avg-protein', 'days-logged', 'best-day'] },
  { id: 'avg-calories', component: 'StatTile', label: 'Avg calories', value: '1,980 kcal', hint: 'Goal 2,100', tone: 'calories' },
  { id: 'avg-protein', component: 'StatTile', label: 'Avg protein', value: '128 g', hint: 'Goal 150 g', tone: 'protein' },
  { id: 'days-logged', component: 'StatTile', label: 'Days logged', value: '6 of 7', tone: 'neutral' },
  { id: 'best-day', component: 'StatTile', label: 'Closest to goal', value: 'Tue', hint: '2,080 kcal', tone: 'carbs' },
  {
    id: 'calories-chart',
    component: 'BarChart',
    title: 'Calories per day',
    unit: 'kcal',
    goal: 2100,
    tone: 'calories',
    bars: [
      { label: 'Mon', value: 1850 },
      { label: 'Tue', value: 2080 },
      { label: 'Wed', value: 0 },
    ],
  },
  { id: 'details', component: 'Grid', columns: 2, children: ['protein-bar', 'top-foods', 'tip'] },
  { id: 'protein-bar', component: 'MacroBar', label: 'Protein (avg per day)', value: 128, goal: 150, tone: 'protein' },
  { id: 'top-foods', component: 'InsightList', title: 'Top foods by calories', items: ['Rice: 2,100 kcal', 'Chicken breast: 1,650 kcal'] },
  { id: 'tip', component: 'InsightList', title: 'Tip', items: ['Add a protein snack in the afternoon to reach 150 g.'] },
];

export const insightsPrompt = [
  'When the user asks about their history, habits, progress or goals (for example "how was my week?"), answer with a dashboard:',
  `call render_a2ui with surfaceId "${insightsSurface}-<n>" (a new number each time), components, and no data.`,
  'The dashboard appears in the Insights card next to the chat, so in the chat only say in one sentence that it is ready.',
  'Build it from Grid (root, id "root"), StatTile, BarChart, MacroBar and InsightList, with at most 14 components.',
  'Put literal values in the components. Every number must come from the meal history summary in the context:',
  'never invent numbers, and say so in an InsightList if there is not enough data. Label days with their weekday from the summary.',
  'Answer what was asked: pick the components that fit the question, and end with one short, practical tip.',
  'Example for "how was my week?":',
  JSON.stringify(exampleComponents),
].join('\n');

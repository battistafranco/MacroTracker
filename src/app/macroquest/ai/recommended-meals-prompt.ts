import { recommendedMealsSurface } from './surface-ids';

/** Sent by the "Add to log" buttons of the recommended meals. */
export const addMealAction = 'add_meal';

// The layout is fixed and bound to data: smaller models break free-form component trees.
const components = [
  { id: 'root', component: 'Column', children: { componentId: 'meal', path: '/meals' } },
  { id: 'meal', component: 'Card', child: 'meal-body' },
  {
    id: 'meal-body',
    component: 'Column',
    children: ['meal-title', 'meal-notes', 'meal-summary', 'meal-add'],
  },
  { id: 'meal-title', component: 'Text', text: { path: 'title' } },
  { id: 'meal-notes', component: 'Text', text: { path: 'notes' } },
  { id: 'meal-summary', component: 'Text', text: { path: 'summary' } },
  {
    id: 'meal-add',
    component: 'Button',
    child: 'meal-add-label',
    action: {
      event: {
        name: addMealAction,
        context: { title: { path: 'title' }, notes: { path: 'notes' }, items: { path: 'items' } },
      },
    },
  },
  { id: 'meal-add-label', component: 'Text', text: 'Add to log' },
];

const exampleData = {
  meals: [
    {
      title: 'Chicken salad',
      notes: 'Light and high in protein.',
      summary: '350 kcal, 40 g protein, 12 g carbs, 15 g fat',
      items: [
        {
          name: 'Chicken salad',
          servingLabel: '1 bowl',
          servings: 1,
          calories: 350,
          protein: 40,
          carbs: 12,
          fat: 15,
          confidence: 0.7,
        },
      ],
    },
  ],
};

export const recommendedMealsPrompt = [
  'Always show recommended meals by calling render_a2ui with three arguments: surfaceId, components and data.',
  `Use a new surfaceId each time that starts with "${recommendedMealsSurface}-", such as "${recommendedMealsSurface}-1".`,
  'Copy these components exactly. Do not add, remove or change any of them, and do not add images:',
  JSON.stringify(components),
  'Put the meals in data, with this shape (numbers are per serving):',
  JSON.stringify(exampleData),
  'The "Add to log" button of each meal adds it to the log, so do not call add_meal_to_log for these meals.',
].join('\n');

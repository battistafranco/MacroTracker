import {
  A2UICatalogDefinitions,
  ChildListSchema,
  DynamicNumberSchema,
  DynamicStringSchema,
  createAngularCatalog,
} from '@copilotkit/angular/a2ui';
import z from 'zod3';
import { BarChart } from './components/bar-chart';
import { Grid } from './components/grid';
import { InsightList } from './components/insight-list';
import { MacroBar } from './components/macro-bar';
import { StatTile } from './components/stat-tile';
import { Text } from './components/text';
import { toneSchema } from './components/tone';

/** MacroTracker components the agent can use, on top of the A2UI basic catalog. */
const catalogDefinitions = {
  Text: {
    description: 'A text element',
    props: z.object({
      text: DynamicStringSchema,
    }),
  },
  Grid: {
    description: 'Lays out its children in 1 to 4 columns. Use it as the root of a dashboard.',
    props: z.object({
      columns: z.number().int().min(1).max(4).optional(),
      children: ChildListSchema,
    }),
  },
  StatTile: {
    description: 'One headline number with a label, such as "Average calories" and "1,980 kcal".',
    props: z.object({
      label: DynamicStringSchema,
      value: DynamicStringSchema,
      hint: DynamicStringSchema.optional(),
      tone: toneSchema.optional(),
    }),
  },
  MacroBar: {
    description: 'Progress of a value toward a goal, such as protein eaten versus the protein goal.',
    props: z.object({
      label: DynamicStringSchema,
      value: DynamicNumberSchema,
      goal: DynamicNumberSchema,
      tone: toneSchema.optional(),
    }),
  },
  BarChart: {
    description: 'Vertical bars, such as calories per day. At most 14 bars.',
    props: z.object({
      title: DynamicStringSchema,
      bars: z.array(z.object({ label: DynamicStringSchema, value: DynamicNumberSchema })).max(14),
      unit: DynamicStringSchema.optional(),
      goal: DynamicNumberSchema.optional(),
      tone: toneSchema.optional(),
    }),
  },
  InsightList: {
    description: 'A short titled list, such as top foods or tips.',
    props: z.object({
      title: DynamicStringSchema,
      items: z.array(DynamicStringSchema).max(8),
    }),
  },
} satisfies A2UICatalogDefinitions;

export const catalog = createAngularCatalog(
  catalogDefinitions,
  { Text, Grid, StatTile, MacroBar, BarChart, InsightList },
  { includeBasicCatalog: true },
);

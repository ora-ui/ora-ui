import type { EntrySchema } from '@/playground/lib/types';
import { ToggleGroupRender } from './toggle-group-render';

export const toggleGroupEntry: EntrySchema = {
  component: 'toggle-group',
  name: 'Toggle Group',
  variants: {
    variant: {
      values: ['none', 'outline', 'surface', 'soft', 'solid'],
      label: 'Variant',
      default: 'none',
    },
    itemVariant: {
      values: ['soft', 'outline', 'surface', 'ghost', 'solid', 'on-solid'],
      label: 'Item variant',
      default: 'soft',
    },
    theme: {
      values: ['neutral', 'accent'],
      label: 'Theme',
      default: 'neutral',
    },
    orientation: {
      values: ['horizontal', 'vertical'],
      label: 'Orientation',
      default: 'horizontal',
    },
    density: {
      values: ['none', 'compact', 'comfortable'],
      label: 'Density',
      default: 'comfortable',
    },
  },
  content: {
    layout: {
      type: 'select',
      label: 'Type',
      values: ['icon', 'text-icon', 'text'],
      default: 'icon',
    },
  },
  behavior: {
    attached: {
      values: ['false', 'true'],
      label: 'Attached',
      default: 'false',
    },
    multiple: {
      values: ['false', 'true'],
      label: 'Multiple',
      default: 'false',
    },
  },
  render: ToggleGroupRender,
};

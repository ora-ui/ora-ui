import { Link } from '@/registry/ui/link';
import { PreviewCard, PreviewCardContent, PreviewCardTrigger } from '@/registry/ui/preview-card';
import type { EntrySchema } from '@/playground/lib/types';

export const previewCardEntry: EntrySchema = {
  component: 'preview-card',
  name: 'Preview Card',
  variants: {},
  content: {
    side: {
      type: 'select',
      label: 'Side',
      values: ['bottom', 'top', 'left', 'right'],
      default: 'bottom',
    },
    align: {
      type: 'select',
      label: 'Align',
      values: ['center', 'start', 'end'],
      default: 'center',
    },
    sideOffset: {
      type: 'string',
      label: 'Side offset',
      default: '4',
    },
    delay: {
      type: 'string',
      label: 'Delay (ms)',
      default: '600',
    },
    closeDelay: {
      type: 'string',
      label: 'Close delay (ms)',
      default: '300',
    },
    link: {
      type: 'string',
      label: 'Link text',
      default: 'Ora UI',
    },
    title: {
      type: 'string',
      label: 'Card title',
      default: 'Ora UI',
    },
    description: {
      type: 'string',
      label: 'Card text',
      default: 'Styled primitives and composable patterns for building accessible interfaces.',
    },
  },
  render: function PreviewCardRender({ inputs }) {
    const toNumber = (value: unknown) =>
      value === '' || !Number.isFinite(Number(value)) ? undefined : Number(value);

    return (
      <PreviewCard>
        <PreviewCardTrigger
          delay={toNumber(inputs.delay)}
          closeDelay={toNumber(inputs.closeDelay)}
          render={<Link href="https://ora-ui.com" underline="always" />}
        >
          {inputs.link as string}
        </PreviewCardTrigger>
        <PreviewCardContent
          side={inputs.side as 'top' | 'right' | 'bottom' | 'left'}
          align={inputs.align as 'start' | 'center' | 'end'}
          sideOffset={toNumber(inputs.sideOffset)}
          className="flex flex-col gap-1"
        >
          <p className="font-medium">{inputs.title as string}</p>
          <p className="text-neutral-11">{inputs.description as string}</p>
        </PreviewCardContent>
      </PreviewCard>
    );
  },
};

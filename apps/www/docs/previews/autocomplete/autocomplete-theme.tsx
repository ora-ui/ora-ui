'use client';

import {
  Autocomplete,
  AutocompleteContent,
  AutocompleteEmpty,
  AutocompleteInput,
  AutocompleteInputGroup,
  AutocompleteItem,
  AutocompleteList,
} from '@/registry/ui/autocomplete';

const tags = [
  'Accessibility',
  'Animation',
  'Bug fix',
  'Design system',
  'Documentation',
  'Performance',
  'Refactor',
  'Security',
  'Testing',
  'Typography',
];

function TagAutocomplete({ theme }: { theme?: string }) {
  return (
    <Autocomplete openOnInputClick items={tags}>
      <AutocompleteInputGroup className="w-64">
        <AutocompleteInput aria-label="Tag" placeholder="Search tags" />
      </AutocompleteInputGroup>
      <AutocompleteContent data-theme={theme}>
        <AutocompleteEmpty>No tags found.</AutocompleteEmpty>
        <AutocompleteList>
          {(tag: string) => (
            <AutocompleteItem key={tag} value={tag}>
              {tag}
            </AutocompleteItem>
          )}
        </AutocompleteList>
      </AutocompleteContent>
    </Autocomplete>
  );
}

export function AutocompleteNeutral() {
  return <TagAutocomplete />;
}

export function AutocompleteAccent() {
  return <TagAutocomplete theme="accent" />;
}

export default AutocompleteNeutral;

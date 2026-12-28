export const SLOT_OPTIONS = [
  { value: 'morning', label: 'Morning (fasting)', hint: 'Before breakfast · Fasting' },
  { value: 'after_breakfast', label: 'After breakfast', hint: 'After morning meal' },
  { value: 'after_lunch', label: 'After lunch', hint: 'After midday meal' },
  { value: 'after_dinner', label: 'After dinner', hint: 'After evening meal' },
];

export const SLOT_LABELS = Object.fromEntries(
  SLOT_OPTIONS.map((option) => [option.value, option.label])
);

export const SLOT_HINTS = Object.fromEntries(
  SLOT_OPTIONS.map((option) => [option.value, option.hint])
);

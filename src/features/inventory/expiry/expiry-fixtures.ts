/* Hardcoded prototype data for the EXP check. */

/** Menu items that use an ingredient; "Use First" promotes them as Chef's picks. */
export const menuItemsUsing: Readonly<Record<string, readonly string[]>> = {
  'chicken-thigh': ['Chicken Rice Bowl', 'Sambal Matah Bowl'],
  'fresh-milk': ['Matcha Latte', 'Caffe Latte'],
  strawberries: ['Strawberry Tart'],
  'fresh-cream': ['Truffle Pasta'],
  parsley: ['Truffle Fries'],
}

export const checkSchedule = 'Checked automatically every day at 06:00'

export const howItWorks = [
  { tone: 'bg-success', title: 'Safe', text: 'More than 7 days left' },
  {
    tone: 'bg-warning',
    title: 'Warning',
    text: '7 days or less. Still used, oldest first.',
  },
  {
    tone: 'bg-destructive',
    title: 'Expired',
    text: 'Never used for orders. Discard it and log the loss.',
  },
] as const

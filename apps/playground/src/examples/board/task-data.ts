import type { StatusDotStatus } from '@docouno/unica';

type Task = {
  id: string;
  title: string;
  group: string;
  label?: string;
  checklist?: string;
};

const tasks: readonly Task[] = [
  { id: 'UX-42', title: 'Update the checkout summary', group: 'todo', label: 'Design' },
  { id: 'UX-48', title: 'Check keyboard shortcuts', group: 'todo' },
  {
    id: 'UX-36',
    title: 'Keep cart items after sign-in',
    group: 'active',
    label: 'Web',
    checklist: '2 of 5',
  },
  {
    id: 'UX-51',
    title: 'Review shipping estimates for international orders',
    group: 'active',
    label: 'Content',
  },
  { id: 'UX-39', title: 'Test guest checkout', group: 'review', checklist: '3 of 4' },
];

export function taskGroups(sample: unknown) {
  const groups: {
    id: string;
    title: string;
    dropDisabledReason?: string;
    status?: StatusDotStatus;
  }[] = [
    { id: 'todo', title: 'To do', status: 'neutral' },
    { id: 'active', title: 'In progress', status: 'info' },
    {
      id: 'review',
      title: sample === 'long' ? 'Waiting for accessibility and localization review' : 'In review',
      status: 'warning',
    },
    sample === 'restricted'
      ? {
          id: 'done',
          title: 'Done',
          dropDisabledReason: 'Requires approval',
        }
      : { id: 'done', title: 'Done', status: 'success' },
  ];
  return groups;
}

export function taskRecords(sample: unknown): readonly Task[] {
  if (sample === 'empty') {
    return [];
  }
  return sample === 'long'
    ? tasks.map((task) =>
        task.id === 'UX-42'
          ? { ...task, title: 'Review CheckoutDeliveryAddressVerificationResponse' }
          : task,
      )
    : tasks;
}

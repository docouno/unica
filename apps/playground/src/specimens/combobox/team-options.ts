import {
  BuildingOfficeIcon,
  CloudIcon,
  DatabaseIcon,
  GlobeHemisphereWestIcon,
  ShieldCheckIcon,
} from '@phosphor-icons/react';

export const teams = [
  {
    label: 'Engineering',
    options: [
      {
        value: 'data',
        label: 'Data Platform',
        description: 'Storage, backups and replication',
        iconLeft: DatabaseIcon,
      },
      {
        value: 'network',
        label: 'Edge Networking',
        description: 'Traffic, DNS and routing',
        iconLeft: GlobeHemisphereWestIcon,
      },
      {
        value: 'cloud',
        label: 'Cloud Foundations',
        description: 'Compute and deployment infrastructure',
        iconLeft: CloudIcon,
      },
    ],
  },
  {
    label: 'Operations',
    options: [
      {
        value: 'security',
        label: 'Security Operations',
        description: 'Access and incident response',
        iconLeft: ShieldCheckIcon,
      },
      {
        value: 'office',
        label: 'Workplace Systems',
        description: 'Provisioned by your administrator',
        iconLeft: BuildingOfficeIcon,
        disabled: true,
      },
    ],
  },
];

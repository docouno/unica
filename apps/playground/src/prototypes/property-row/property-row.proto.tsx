import { useId } from 'react';
import type { ReactNode } from 'react';
import './property-row.css';

interface CompactPropertyRowProps {
  label: string;
  description?: string;
  children: (control: {
    id: string;
    labelId: string;
    descriptionId?: string | undefined;
  }) => ReactNode;
}

export function CompactPropertyRowPreview({
  label,
  description,
  children,
}: CompactPropertyRowProps) {
  const id = useId();
  const labelId = `${id}-label`;
  const descriptionId = description ? `${id}-description` : undefined;
  return (
    <div className="compact-property-row-preview">
      <span className="compact-property-row-preview-label" id={labelId}>
        {label}
      </span>
      <div className="compact-property-row-preview-control">
        {children({ id, labelId, descriptionId })}
      </div>
      {description && (
        <span className="compact-property-row-preview-description" id={descriptionId}>
          {description}
        </span>
      )}
    </div>
  );
}

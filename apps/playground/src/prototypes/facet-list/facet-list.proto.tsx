import { CheckIcon } from '@phosphor-icons/react/ssr';
import { useId } from 'react';
import type { ComponentPropsWithoutRef, Ref } from 'react';
import './facet-list.css';

export interface Facet {
  id: string;
  label: string;
  count?: string | number;
  disabled?: boolean;
}

interface FacetListProps extends Omit<ComponentPropsWithoutRef<'ul'>, 'onToggle'> {
  items: readonly Facet[];
  selected: readonly string[];
  onToggle: (id: string) => void;
  firstRef?: Ref<HTMLButtonElement>;
}

export function FacetListPreview({ items, selected, onToggle, firstRef, ...list }: FacetListProps) {
  const id = useId();

  return (
    <ul {...list} role="list" className="facet-list-preview">
      {items.map((item, index) => {
        const description = `${id}-count-${index}`;
        const pressed = selected.includes(item.id);
        return (
          <li key={item.id}>
            <button
              ref={index === 0 ? firstRef : undefined}
              className="facet-item-preview"
              type="button"
              disabled={item.disabled}
              aria-pressed={pressed}
              aria-describedby={item.count === undefined ? undefined : description}
              onClick={() => onToggle(item.id)}
            >
              <CheckIcon className="facet-item-preview-check" weight="bold" aria-hidden="true" />
              <span className="facet-item-preview-label">{item.label}</span>
              {item.count !== undefined && (
                <span id={description} className="facet-item-preview-count" aria-hidden="true">
                  {item.count}
                </span>
              )}
            </button>
          </li>
        );
      })}
    </ul>
  );
}

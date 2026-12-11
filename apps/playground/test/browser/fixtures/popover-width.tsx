import { useState } from 'react';
import type { JSX } from 'react';
import {
  Popover,
  PopoverBody,
  PopoverClose,
  PopoverContent,
  PopoverDescription,
  PopoverHeader,
  PopoverTitle,
  PopoverTrigger,
} from '@docouno/unica';
import type { PopoverSize, PopoverWidth } from '@docouno/unica';

const layouts: ReadonlyArray<{ name: string; size: PopoverSize; width?: PopoverWidth }> = [
  { name: 'Narrow', size: 'm', width: 's' },
  { name: 'Default compact', size: 's' },
  { name: 'Default spacious', size: 'l' },
  { name: 'Wide compact', size: 's', width: 'l' },
  { name: 'Content width', size: 'l', width: 'auto' },
];

export default function PopoverWidthFixture(): JSX.Element {
  const [long, setLong] = useState(false);
  return (
    <div style={{ position: 'fixed', insetBlockStart: 24, insetInlineEnd: 8 }}>
      {layouts.map(({ name, size, width }) => (
        <Popover key={name}>
          <div>
            <PopoverTrigger>{name}</PopoverTrigger>
          </div>
          <PopoverContent aria-label={name} size={size} width={width} align="end">
            <PopoverHeader>
              <PopoverTitle>
                {width === 'auto' && long
                  ? 'Настройки представления и архива документов команды'
                  : 'Details'}
              </PopoverTitle>
              <PopoverClose />
              <PopoverDescription>
                {width === 'auto' && long ? 'документация'.repeat(12) : 'Recent changes'}
              </PopoverDescription>
            </PopoverHeader>
            {width === 'auto' && (
              <PopoverBody>
                <button type="button" onClick={() => setLong(!long)}>
                  Change language
                </button>
              </PopoverBody>
            )}
          </PopoverContent>
        </Popover>
      ))}
    </div>
  );
}

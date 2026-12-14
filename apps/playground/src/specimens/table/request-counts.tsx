import { useId, useState } from 'react';
import {
  IconButton,
  Input,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
  Text,
  VisuallyHidden,
  defineGlyph,
} from '@docouno/unica';
import '@docouno/unica/styles.css';

const addRequest = defineGlyph((props) => (
  <svg {...props} viewBox="0 0 16 16">
    <path d="M8 3v10M3 8h10" stroke="currentColor" strokeWidth="2" />
  </svg>
));

const services = [
  { id: 'gateway', name: 'Gateway', region: 'eu-west', count: 24800 },
  { id: 'store', name: 'Object store', region: 'us-east', count: 1260 },
];

export function RequestCounts({
  size = 'm',
  striped = false,
  stickyHeader = false,
  align = 'end',
  scope = 'row',
  sortable = false,
  sortDirection = 'none',
  selected = false,
  control = 'omitted',
  sample = 'both',
  onSort = () => {},
  subject = {},
} = {}) {
  const captionId = useId();
  const [records, setRecords] = useState(services);
  const [order, setOrder] = useState(sortDirection);
  const canSort = sortable && scope === 'col';
  const direction = canSort && (order === 'ascending' || order === 'descending') ? order : 'none';
  const rows = sample === 'one' ? records.slice(-1) : [...records];
  if (direction !== 'none') {
    rows.sort((a, b) => a.name.localeCompare(b.name) * (direction === 'ascending' ? 1 : -1));
  }
  const density = size === 's' || size === 'l' ? size : 'm';
  const densityName = density === 's' ? 'Compact' : density === 'l' ? 'Comfortable' : 'Standard';
  const countAlign = align === 'center' || align === 'start' ? align : 'end';
  const total = rows.reduce((sum, service) => sum + service.count, 0);

  function sortServices() {
    onSort();
    setOrder(
      direction === 'none' ? 'ascending' : direction === 'ascending' ? 'descending' : 'none',
    );
  }

  return (
    <>
      <TableContainer
        aria-labelledby={captionId}
        style={{ maxBlockSize: stickyHeader ? '9rem' : undefined }}
      >
        <Table {...subject} size={density} striped={striped} stickyHeader={stickyHeader}>
          <TableCaption id={captionId}>
            <bdi>
              {densityName}{' '}
              <Text as="span" size="caption-l" color="muted">
                {density.toUpperCase()}
              </Text>
            </bdi>
          </TableCaption>
          <TableHeader>
            <TableRow>
              {canSort ? (
                <TableHead scope="col" sortDirection={direction} onSort={sortServices}>
                  Service
                </TableHead>
              ) : (
                <TableHead>Service</TableHead>
              )}
              <TableHead align="center">Region</TableHead>
              <TableHead align={countAlign}>Request count</TableHead>
              {control === 'action' && <TableHead aria-label="Actions" />}
            </TableRow>
          </TableHeader>
          <TableBody>
            {rows.map((service) => (
              <TableRow key={service.id} selected={selected && service.id === 'store'}>
                {scope === 'row' ? (
                  <TableHead scope="row" style={{ overflowWrap: 'normal' }}>
                    {service.name}
                  </TableHead>
                ) : (
                  <TableCell style={{ overflowWrap: 'normal' }}>{service.name}</TableCell>
                )}
                {control === 'field' ? (
                  <TableCell control="field">
                    <Input
                      variant="ghost"
                      size={density}
                      aria-label={`Region for ${service.name}`}
                      defaultValue={service.region}
                    />
                  </TableCell>
                ) : (
                  <TableCell align="center">
                    <bdi style={{ whiteSpace: 'nowrap' }}>{service.region}</bdi>
                  </TableCell>
                )}
                <TableCell align={countAlign}>
                  <bdi>{service.count.toLocaleString('en-US')}</bdi>
                </TableCell>
                {control === 'action' && (
                  <TableCell control="action" align="center">
                    <IconButton
                      aria-label={`Record a request for ${service.name}`}
                      variant="ghost"
                      size={density}
                      icon={addRequest}
                      onClick={() =>
                        setRecords((current) =>
                          current.map((record) =>
                            record.id === service.id
                              ? { ...record, count: record.count + 1 }
                              : record,
                          ),
                        )
                      }
                    />
                  </TableCell>
                )}
              </TableRow>
            ))}
          </TableBody>
          <TableFooter>
            <TableRow>
              <TableHead scope="row" colSpan={2}>
                Total
              </TableHead>
              <TableCell align={countAlign}>
                <bdi>{total.toLocaleString('en-US')}</bdi>
              </TableCell>
              {control === 'action' && <TableCell />}
            </TableRow>
          </TableFooter>
        </Table>
      </TableContainer>
      {canSort && (
        <VisuallyHidden role="status">
          {direction === 'none' ? 'Services in source order.' : `Sorted by Service, ${direction}.`}
        </VisuallyHidden>
      )}
    </>
  );
}

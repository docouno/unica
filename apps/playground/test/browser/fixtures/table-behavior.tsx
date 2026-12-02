import { useState } from 'react';
import { Checkbox, Input, Table, TableCell, TableHead, TableRow } from '@docouno/unica';
import type { TableSortDirection } from '@docouno/unica';

const services = ['Worker', 'Gateway'];

export default function TableBehaviorFixture() {
  const [sortDirection, setSortDirection] = useState<TableSortDirection>('none');
  const [accept, setAccept] = useState(false);
  const [requests, setRequests] = useState(0);
  const [submits, setSubmits] = useState(0);
  const names = sortDirection === 'ascending' ? [...services].sort() : services;
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={accept}
          onChange={(event) => setAccept(event.currentTarget.checked)}
        />
        Apply sort requests
      </label>
      <form
        aria-label="Service settings"
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits((count) => count + 1);
        }}
      >
        <Table>
          <caption>Services</caption>
          <thead>
            <TableRow>
              <TableHead
                sortDirection={sortDirection}
                onSort={() => {
                  setRequests((count) => count + 1);
                  if (accept) {
                    setSortDirection('ascending');
                  }
                }}
              >
                Service
              </TableHead>
              <TableHead>Route</TableHead>
              <TableHead>Enabled</TableHead>
            </TableRow>
          </thead>
          <tbody>
            {names.map((name) => (
              <TableRow key={name}>
                <TableHead scope="row">{name}</TableHead>
                <TableCell control="field">
                  <Input
                    variant="ghost"
                    aria-label={name + ' route'}
                    name={name + '-route'}
                    defaultValue={'/' + name.toLowerCase()}
                  />
                </TableCell>
                <TableCell>
                  <Checkbox name="service" value={name} aria-label={'Enable ' + name} />
                </TableCell>
              </TableRow>
            ))}
          </tbody>
        </Table>
        <button type="submit">Save settings</button>
      </form>
      <output aria-label="Sort requests">{requests}</output>
      <output aria-label="Submissions">{submits}</output>
    </>
  );
}

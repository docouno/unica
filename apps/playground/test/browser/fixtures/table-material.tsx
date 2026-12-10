import { useState } from 'react';
import type { ReactElement } from 'react';
import { DotsThreeIcon } from '@phosphor-icons/react';
import {
  Button,
  Card,
  Checkbox,
  Flex,
  IconButton,
  Input,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Select,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@docouno/unica';
import type { TableSize } from '@docouno/unica';

const options = [
  { value: 'public', label: 'Public' },
  { value: 'private', label: 'Private' },
];

function Editors({ size }: { size: TableSize }): ReactElement {
  return (
    <Table data-testid={size} size={size}>
      <TableHeader>
        <TableRow>
          <TableHead onSort={() => {}}>Path</TableHead>
          <TableHead>Policy</TableHead>
          <TableHead align="end" sortDirection="ascending" onSort={() => {}}>
            Count
          </TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <TableRow>
          <TableCell control="field">
            <Input variant="ghost" aria-label="Path" dir="ltr" />
          </TableCell>
          <TableCell control="field">
            <Select variant="ghost" aria-label="Policy" options={options} defaultValue="public" />
          </TableCell>
          <TableCell control="action" align="end">
            <Menu>
              <MenuTrigger asChild>
                <IconButton variant="ghost" aria-label="Actions" icon={DotsThreeIcon} />
              </MenuTrigger>
              <MenuContent>
                <MenuItem>Review</MenuItem>
              </MenuContent>
            </Menu>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableHead scope="row">Static path</TableHead>
          <TableCell>Private</TableCell>
          <TableCell align="end">28</TableCell>
        </TableRow>
        <TableRow>
          <TableCell control="field">
            <Input variant="ghost" aria-label="Invalid" status="danger" />
          </TableCell>
          <TableCell control="field">
            <Select variant="ghost" aria-label="Locked" options={options} disabled />
          </TableCell>
          <TableCell>
            <Checkbox size="s" aria-label="Select row" />
          </TableCell>
        </TableRow>
      </TableBody>
    </Table>
  );
}

function Stripes({ name }: { name: string }): ReactElement {
  return (
    <Table striped aria-label={name}>
      <TableBody>
        {['plain', 'stripe', 'point', 'selected'].map((state) => (
          <TableRow
            key={state}
            selected={state === 'selected'}
            data-unica-context-menu-anchor={state === 'point' ? 'point' : undefined}
          >
            <TableCell control="field">
              <Input variant="ghost" aria-label={state} />
            </TableCell>
          </TableRow>
        ))}
      </TableBody>
      <tbody hidden>
        <tr>
          <td>Hidden group</td>
        </tr>
      </tbody>
      <tbody>
        <tr hidden>
          <td>Hidden row</td>
        </tr>
      </tbody>
      <tbody>
        <tr>
          <td>Last record</td>
        </tr>
      </tbody>
      <TableFooter>
        <TableRow>
          <TableCell>Total</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

function PaintSamples({ name, wash }: { name: string; wash: string }): ReactElement {
  return (
    <>
      <Stripes name={name} />
      <Table aria-label={name + ' groups'} striped={wash === 'stripe'}>
        <TableBody>
          <TableRow aria-hidden="true" />
          <TableRow
            selected={wash === 'selected'}
            data-unica-context-menu-anchor={wash === 'point' ? 'point' : undefined}
          >
            <TableCell>
              <Stripes name={name + ' nested'} />
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </>
  );
}

function SpanningBody(): ReactElement {
  return (
    <Table aria-label="Storage tiers">
      <TableHeader>
        <TableRow>
          <TableHead>Group</TableHead>
          <TableHead>Tier</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <tr>
          <th scope="rowgroup" rowSpan={2}>
            Archive
          </th>
          <td>Cold</td>
        </tr>
        <tr>
          <td>Frozen</td>
        </tr>
        <tr>
          <th scope="rowgroup" rowSpan={0}>
            Active
          </th>
          <td>Local</td>
        </tr>
        <tr>
          <td>Replicated</td>
        </tr>
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableHead scope="row">Total</TableHead>
          <TableCell>4</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
}

function ScrollingValues({ label }: { label: string }): ReactElement {
  return (
    <TableContainer aria-label={label} style={{ height: 128 }}>
      <Table stickyHeader>
        <TableHeader>
          <TableRow>
            <TableHead>
              <span>Value</span>
            </TableHead>
          </TableRow>
        </TableHeader>
        <tbody>
          {options.concat(options, options).map((option, index) => (
            <tr key={index}>
              <td>{option.label}</td>
            </tr>
          ))}
        </tbody>
      </Table>
    </TableContainer>
  );
}

export default function TableMaterialFixture(): ReactElement {
  const [wash, setWash] = useState('selected');
  return (
    <div style={{ backgroundColor: 'var(--bg-canvas)' }}>
      <label>
        Outer row{' '}
        <select value={wash} onChange={(event) => setWash(event.currentTarget.value)}>
          {['plain', 'stripe', 'point', 'selected'].map((value) => (
            <option key={value} value={value}>
              {value}
            </option>
          ))}
        </select>
      </label>
      <section
        data-testid="paints"
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(5, minmax(0, 1fr))',
          alignItems: 'start',
        }}
      >
        <div>
          <PaintSamples name="Canvas" wash={wash} />
        </div>
        <Card>
          <PaintSamples name="Card" wash={wash} />
        </Card>
        <Card variant="subtle">
          <PaintSamples name="Subtle" wash={wash} />
        </Card>
        <div
          className="unica-overlay-surface"
          data-surface="overlay"
          style={{ position: 'relative' }}
        >
          <PaintSamples name="Overlay" wash={wash} />
        </div>
        <div
          style={{
            backgroundColor: 'var(--bg-canvas)',
            backgroundImage: 'linear-gradient(var(--scrim-bg), var(--scrim-bg))',
          }}
        >
          <div
            className="unica-overlay-surface"
            data-surface="overlay"
            style={{ position: 'relative' }}
          >
            <PaintSamples name="Modal overlay" wash={wash} />
          </div>
        </div>
      </section>
      <SpanningBody />
      {(['s', 'm', 'l'] as const).map((size) => (
        <Editors key={size} size={size} />
      ))}
      <Select variant="ghost" aria-label="Outside policy" options={options} />
      <ScrollingValues label="Scrolled values" />
      <section data-surface="overlay" className="unica-overlay-surface">
        {(['default', 'subtle', 'outline'] as const).map((variant) => (
          <Card key={variant} variant={variant} status="danger">
            <ScrollingValues label={`Status ${variant} in overlay`} />
          </Card>
        ))}
      </section>
      <Card status="danger">
        <section data-testid="local-table-surface" style={{ backgroundColor: 'var(--bg-canvas)' }}>
          <ScrollingValues label="Local table surface" />
        </section>
        <section data-surface="overlay" className="unica-overlay-surface">
          <ScrollingValues label="Overlay in status Card" />
        </section>
      </Card>
      <TableContainer aria-label="Trailing actions">
        <Table data-testid="trailing-actions">
          <TableHeader>
            <TableRow>
              <TableHead>Token</TableHead>
              <TableHead align="end">Actions</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            <TableRow>
              <TableHead scope="row">CI deploy key</TableHead>
              <TableCell align="end">
                <Button size="s" variant="ghost">
                  Revoke
                </Button>
              </TableCell>
            </TableRow>
            <TableRow>
              <TableHead scope="row">Audit reader</TableHead>
              <TableCell align="end">
                <IconButton size="s" variant="ghost" aria-label="Row menu" icon={DotsThreeIcon} />
              </TableCell>
            </TableRow>
            <TableRow>
              <TableHead scope="row">Responsive actions</TableHead>
              <TableCell align="end">
                <Flex
                  direction={{
                    mobile: 'column',
                    tablet: 'row',
                    desktop: 'row-reverse',
                    wide: 'column-reverse',
                  }}
                  justify="end"
                >
                  <Button size="s" variant="ghost">
                    Review
                  </Button>
                  <Button size="s" variant="ghost">
                    Archive
                  </Button>
                </Flex>
              </TableCell>
            </TableRow>
          </TableBody>
        </Table>
      </TableContainer>
    </div>
  );
}

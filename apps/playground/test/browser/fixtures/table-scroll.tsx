import { useState } from 'react';
import type { JSX } from 'react';
import {
  Autocomplete,
  Combobox,
  ContextMenu,
  ContextMenuTrigger,
  Drawer,
  DrawerBody,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Input,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Popover,
  PopoverBody,
  PopoverContent,
  PopoverTitle,
  PopoverTrigger,
  Select,
  Table,
  TableBody,
  TableCaption,
  TableCell,
  TableContainer,
  TableFooter,
  TableHead,
  TableHeader,
  TableRow,
} from '@docouno/unica';

const options = Array.from({ length: 10 }, (_, index) => ({
  value: String(index),
  label: `Policy ${index}`,
}));

function Records(): JSX.Element {
  const [sticky, setSticky] = useState(true);
  const [pickerOpen, setPickerOpen] = useState(false);
  const [holdPicker, setHoldPicker] = useState(false);
  const [version, setVersion] = useState(0);
  const [headerVersion, setHeaderVersion] = useState(0);
  const [owner, setOwner] = useState('container');
  const [events, setEvents] = useState<string[]>([]);
  const log = (event: string): void => setEvents((old) => [...old, event]);
  const table = (
    <Table key={version} stickyHeader={sticky} aria-label="Records">
      <TableCaption>Recent records</TableCaption>
      <TableHeader key={headerVersion}>
        <TableRow>
          <TableHead onSort={() => log('sort')}>Name</TableHead>
          <TableHead>Policy</TableHead>
          <TableHead>Action</TableHead>
        </TableRow>
      </TableHeader>
      <TableBody>
        <ContextMenu onOpenChange={(open) => log(`menu:${open}`)}>
          <ContextMenuTrigger>
            <TableRow>
              <TableCell control="field">
                <Input aria-label="Edit record" variant="ghost" />
              </TableCell>
              <TableCell control="field">
                <Select
                  aria-label="Policy"
                  options={options}
                  defaultValue="0"
                  variant="ghost"
                  open={pickerOpen}
                  onOpenChange={(open) => {
                    log(`select:${open}`);
                    if (open || !holdPicker) {
                      setPickerOpen(open);
                    }
                  }}
                />
              </TableCell>
              <TableCell>
                <MenuTrigger>Actions</MenuTrigger>
                <MenuContent>
                  <MenuItem onClick={() => log('inspect')}>Inspect record</MenuItem>
                </MenuContent>
              </TableCell>
            </TableRow>
          </ContextMenuTrigger>
        </ContextMenu>
        <TableRow>
          <TableCell colSpan={3}>
            <Popover>
              <PopoverTrigger>Details</PopoverTrigger>
              <PopoverContent side="bottom" align="start">
                <PopoverTitle>Record details</PopoverTitle>
                <PopoverBody>
                  <Select aria-label="Detail policy" options={options} />
                </PopoverBody>
              </PopoverContent>
            </Popover>
          </TableCell>
        </TableRow>
        <TableRow>
          <TableCell control="field" style={{ verticalAlign: 'top' }}>
            <Combobox
              aria-label="Catalog policy"
              options={options}
              defaultValue="0"
              variant="ghost"
            />
          </TableCell>
          <TableCell control="field" style={{ verticalAlign: 'top' }}>
            <Autocomplete aria-label="Suggested policy" options={options} variant="ghost" />
          </TableCell>
          <TableCell>Record policy</TableCell>
        </TableRow>
        {Array.from({ length: 12 }, (_, index) => (
          <TableRow key={index}>
            <TableCell colSpan={3}>Record {index + 2}</TableCell>
          </TableRow>
        ))}
      </TableBody>
      <TableFooter>
        <TableRow>
          <TableCell colSpan={3}>End of records</TableCell>
        </TableRow>
      </TableFooter>
    </Table>
  );
  const style = { width: 520, height: 190 };
  return (
    <>
      <label>
        <input
          type="checkbox"
          checked={holdPicker}
          onChange={(event) => setHoldPicker(event.currentTarget.checked)}
        />
        Keep picker open
      </label>
      <button onClick={() => setSticky((value) => !value)}>Toggle sticky</button>
      <button onClick={() => setVersion((value) => value + 1)}>Replace table</button>
      <button onClick={() => setHeaderVersion((value) => value + 1)}>Replace header</button>
      <label>
        Scroll owner
        <select value={owner} onChange={(event) => setOwner(event.currentTarget.value)}>
          {['container', 'wrapper', 'custom', 'page'].map((value) => (
            <option key={value}>{value}</option>
          ))}
        </select>
      </label>
      <h2 id="records-label">Record history</h2>
      {owner === 'page' ? (
        table
      ) : owner === 'custom' ? (
        <div id="records" style={{ ...style, overflow: 'auto' }}>
          {table}
        </div>
      ) : (
        <TableContainer
          id="records"
          aria-labelledby="records-label"
          aria-label="Records fallback"
          style={style}
        >
          {owner === 'wrapper' ? <div>{table}</div> : table}
        </TableContainer>
      )}
      <output id="events">{events.join(' ')}</output>
    </>
  );
}

export default function TableScrollFixture(): JSX.Element {
  const [insideDrawer, setInsideDrawer] = useState(false);
  return (
    <>
      <button onClick={() => setInsideDrawer(true)}>Use drawer</button>
      {insideDrawer ? (
        <Drawer>
          <DrawerTrigger>Open records</DrawerTrigger>
          <DrawerContent>
            <DrawerHeader>
              <DrawerTitle>Record details</DrawerTitle>
            </DrawerHeader>
            <DrawerBody>
              <Records />
            </DrawerBody>
          </DrawerContent>
        </Drawer>
      ) : (
        <Records />
      )}
      <TableContainer id="neighbor" aria-label="Neighbor" style={{ height: 40 }}>
        <Table>
          <tbody>
            <tr>
              <td>First</td>
            </tr>
            <tr>
              <td>Last</td>
            </tr>
          </tbody>
        </Table>
      </TableContainer>
    </>
  );
}

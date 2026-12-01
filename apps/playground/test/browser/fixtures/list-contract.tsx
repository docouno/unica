import { useState } from 'react';
import {
  Button,
  List,
  ListItem,
  ListItemActions,
  ListItemContent,
  ListItemDescription,
  ListItemMedia,
  ListItemTitle,
  Menu,
  MenuContent,
  MenuItem,
  MenuTrigger,
  Switch,
} from '@docouno/unica';
import { RouterPreview } from '../../../src/specimens/list/document-list.js';

export default function ListContractFixture() {
  const [commands, setCommands] = useState(0);
  const [submits, setSubmits] = useState(0);
  const [navigations, setNavigations] = useState(0);
  const [routerDisabled, setRouterDisabled] = useState(true);
  const [showRows, setShowRows] = useState(false);
  return (
    <div style={{ padding: 24 }}>
      <form
        onSubmit={(event) => {
          event.preventDefault();
          setSubmits(submits + 1);
        }}
      >
        <Button type="button" data-testid="before">
          Before list
        </Button>
        <List size="s" markers={false} aria-label="Runbook records" dividers>
          <ListItem>
            <ListItemContent
              as="a"
              href="#instructions"
              aria-current="page"
              aria-describedby="hint"
            >
              <ListItemMedia aria-hidden="true">R</ListItemMedia>
              <ListItemTitle>Recovery runbook</ListItemTitle>
              <ListItemDescription>Available offline</ListItemDescription>
            </ListItemContent>
            <ListItemActions>
              <Menu>
                <MenuTrigger aria-label="Runbook actions">More</MenuTrigger>
                <MenuContent>
                  <MenuItem onClick={() => setCommands(commands + 10)}>Pin runbook</MenuItem>
                </MenuContent>
              </Menu>
            </ListItemActions>
          </ListItem>
          <ListItem>
            <ListItemContent as="button" onClick={() => setCommands(commands + 1)}>
              <ListItemTitle>Verify archive</ListItemTitle>
            </ListItemContent>
          </ListItem>
          <ListItem>
            <ListItemContent data-testid="static">
              <ListItemTitle>Export settings</ListItemTitle>
            </ListItemContent>
            <ListItemActions>
              <Switch aria-label="Enable exports" name="exports" value="enabled" />
            </ListItemActions>
          </ListItem>
          <ListItem>
            <ListItemContent as="a" href="#instructions" aria-current="page" disabled>
              <ListItemTitle>Deleted instructions</ListItemTitle>
              <ListItemDescription>Ask for access</ListItemDescription>
            </ListItemContent>
            <ListItemActions>
              <Button>Request access</Button>
            </ListItemActions>
          </ListItem>
        </List>
        <fieldset disabled>
          <List markers={false}>
            <ListItem>
              <ListItemContent as="button" onClick={() => setCommands(commands + 100)}>
                <ListItemTitle>Verify hidden archive</ListItemTitle>
              </ListItemContent>
            </ListItem>
          </List>
        </fieldset>
        <Button type="submit" name="action" value="save">
          Save settings
        </Button>
      </form>
      <p id="instructions">Recovery instructions</p>
      <p id="hint">Published guide</p>
      <output data-testid="commands">{commands}</output>
      <output data-testid="submits">{submits}</output>
      <output data-testid="navigations">{navigations}</output>

      <Button onClick={() => setRouterDisabled(!routerDisabled)}>Toggle router availability</Button>
      <List size="s" markers={false}>
        <ListItem>
          <ListItemContent asChild disabled={routerDisabled} target="_self">
            <RouterPreview
              href="#instructions"
              onNavigate={() => {
                setNavigations(navigations + 1);
                window.history.pushState(null, '', '#local-route');
              }}
              aria-current="location"
            >
              <ListItemTitle>Local route</ListItemTitle>
            </RouterPreview>
          </ListItemContent>
        </ListItem>
        <ListItem>
          <ListItemContent asChild target="_self" rel="outer">
            <RouterPreview
              href="#instructions"
              target="_blank"
              rel="opener next"
              onNavigate={() => setNavigations(navigations + 1)}
            >
              <ListItemTitle>Open routed popup</ListItemTitle>
            </RouterPreview>
          </ListItemContent>
        </ListItem>
        <ListItem>
          <ListItemContent asChild download="">
            <RouterPreview
              href="/test/browser/index.html"
              onNavigate={() => setNavigations(navigations + 1)}
            >
              <ListItemTitle>Download from route</ListItemTitle>
            </RouterPreview>
          </ListItemContent>
        </ListItem>
        <ListItem>
          <ListItemContent as="a" href="#instructions" target="_blank" rel="Opener bookmark">
            <ListItemTitle>Open native popup</ListItemTitle>
          </ListItemContent>
        </ListItem>
      </List>

      <Button onClick={() => setShowRows(!showRows)}>Toggle rows</Button>
      <List as="ol" start={12} aria-label="Final checks">
        <ListItem>First check</ListItem>
        <ListItem>Second check</ListItem>
        <ListItem>Third check</ListItem>
      </List>
      <List
        as="ol"
        reversed
        start={10020}
        aria-label="Audit entries"
        style={{ '--list-marker-gutter': '12ch' }}
      >
        <ListItem>Newest</ListItem>
        <ListItem value={10015}>Manually assigned</ListItem>
        <ListItem>Oldest</ListItem>
      </List>
      <List as="ol" reversed dividers aria-label="Backlog">
        <ListItem hidden={!showRows}>Hidden first</ListItem>
        <ListItem data-testid="first">Current first</ListItem>
        {showRows && <ListItem>Inserted row</ListItem>}
        <ListItem hidden>Always hidden middle</ListItem>
        <ListItem data-testid="last">Current last</ListItem>
        <ListItem hidden>Always hidden last</ListItem>
      </List>
      <List aria-label="Nested prose" size="l">
        <ListItem>
          Outer layer
          <List as="ol">
            <ListItem>
              Numbered layer
              <List>
                <ListItem>Inner layer</ListItem>
              </List>
            </ListItem>
          </List>
        </ListItem>
      </List>
      <List as="ol" aria-label="Fragment reveal">
        <ListItem id="find-reveal" data-testid="reveal">
          Reveal this entry
        </ListItem>
      </List>
    </div>
  );
}

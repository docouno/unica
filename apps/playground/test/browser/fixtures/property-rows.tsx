import { useState } from 'react';
import type { ReactElement } from 'react';
import {
  AppShell,
  AppShellStage,
  Button,
  Input,
  PropertyRow,
  SettingsRow,
  StickyActionBar,
} from '@docouno/unica';
import { InspectorFormExample } from '../../../src/specimens/app-shell/inspector-form.js';

function Rows(): ReactElement {
  return (
    <form style={{ inlineSize: 315 }} id="rows">
      <SettingsRow id="single" label="Alias" controlId="alias">
        <Input className="fixture-editor" id="alias" name="alias" defaultValue="Design" />
      </SettingsRow>
      <PropertyRow
        id="explained"
        label="Editor"
        controlId="editor"
        descriptionId="editor-help"
        description="Shown on the public page."
      >
        <Input
          className="fixture-editor"
          id="editor"
          aria-describedby="editor-help"
          name="editor"
          defaultValue="Design"
        />
      </PropertyRow>
      <PropertyRow label="Owner">Editorial</PropertyRow>
    </form>
  );
}

function SaveArea(): ReactElement {
  const [message, setMessage] = useState(false);
  const [visible, setVisible] = useState(true);
  return (
    <>
      <button type="button" onClick={() => setMessage(!message)}>
        Change summary length
      </button>
      <button type="button" onClick={() => setVisible(!visible)}>
        Toggle action bar
      </button>
      <AppShell id="bounded" scrollMode="contained" style={{ inlineSize: 360, blockSize: 470 }}>
        <AppShellStage canvasAs="section" canvasLabel="Preferences">
          <div style={{ blockSize: 650 }}>Workspace details</div>
          <SettingsRow label="Last setting" controlId="last">
            <Input id="last" />
          </SettingsRow>
          {visible && (
            <StickyActionBar
              aria-label="Preference changes"
              state={message ? 'error' : 'dirty'}
              actions={
                <>
                  <Button variant="ghost">Discard</Button>
                  <Button>Save</Button>
                </>
              }
            >
              <span role="status">
                {message
                  ? 'Could not save your notification preferences. Review the delivery address and retry when you are ready.'
                  : 'Unsaved changes'}
              </span>
            </StickyActionBar>
          )}
        </AppShellStage>
      </AppShell>
    </>
  );
}

export default function PropertyRowsFixture(): ReactElement {
  const [sample, setSample] = useState('rows');
  return (
    <>
      <select
        aria-label="Example"
        value={sample}
        onChange={(event) => setSample(event.target.value)}
      >
        <option value="rows">Rows</option>
        <option value="bar">Action bar</option>
        <option value="form">Inspector form</option>
        <option value="deferred">Manual correction</option>
      </select>
      {sample === 'rows' ? (
        <Rows />
      ) : sample === 'bar' ? (
        <SaveArea />
      ) : (
        <InspectorFormExample allowAutomaticReveal={sample === 'form'} />
      )}
    </>
  );
}

import {
  Checkbox,
  CodeBlock,
  CollapsibleRow,
  DisclosureList,
  FloatingToolbar,
  SuggestionMenu,
  useSuggestionNavigation,
  ListRecord,
  Modal,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalBody,
  StatusDot,
  Timeline,
  TimelineAction,
  TimelineItem,
} from '@docouno/unica';
import { useState, type ReactElement } from 'react';
import { FormattingEditor } from '../../../src/specimens/floating-toolbar/formatting-editor.js';
import { SuggestionEditor } from '../../../src/specimens/suggestion-menu/suggestion-menu.examples.js';

function AdaptiveControls(): ReactElement {
  const [mode, setMode] = useState<'closed' | 'inline' | 'anchored'>('closed');
  const [editor, setEditor] = useState<HTMLTextAreaElement | null>(null);
  const anchor =
    mode === 'anchored' && editor
      ? { editor, getAnchor: () => editor.getBoundingClientRect() }
      : undefined;
  const navigation = useSuggestionNavigation({
    open: mode !== 'closed',
    options: [{ key: 'note', label: 'Note' }],
    onDismiss: () => {},
    onChoose: () => {},
  });
  return (
    <div style={{ width: 220 }}>
      <button type="button" onClick={() => setMode(mode === 'inline' ? 'anchored' : 'inline')}>
        Change placement
      </button>
      {mode !== 'closed' && (
        <>
          <textarea ref={setEditor} aria-label="Placement target" {...navigation.editorProps} />
          <FloatingToolbar
            label="Adaptive actions"
            anchor={anchor}
            actions={[{ id: 'one', label: 'One', icon: () => <svg /> }]}
          />
          <SuggestionMenu
            {...navigation.menuProps}
            anchor={anchor}
            label="Adaptive options"
            emptyMessage="Empty"
          />
        </>
      )}
    </div>
  );
}

export default function ContentRecords(): ReactElement {
  const [open, setOpen] = useState(false);
  const [count, setCount] = useState(0);
  return (
    <div style={{ display: 'grid', gap: 12, maxWidth: 340 }}>
      <CodeBlock
        source={'\tfirst line\r\nnext line\n' + 'x'.repeat(120) + '\n'}
        language="Script"
        lineNumbers
        maxBlockSize={90}
        renderLine={(line) => <em>{line}</em>}
      />
      <form aria-label="Review" onSubmit={(event) => event.preventDefault()}>
        <DisclosureList branches alignActions aria-label="Checks">
          <CollapsibleRow
            open={open}
            onOpenChange={setOpen}
            label="Archive"
            media={<StatusDot status="success" />}
            signal="Ready"
            supporting="Build"
            meta="Today"
            selection={<Checkbox name="review" aria-label="Select archive" />}
            actions={
              <button type="button" onClick={() => setCount((value) => value + 1)}>
                Pin {count}
              </button>
            }
          >
            <DisclosureList aria-label="Details">
              <CollapsibleRow label="Nested" defaultOpen>
                <input
                  defaultValue="initial"
                  name="draft"
                  aria-label="Draft"
                  onKeyDown={(event) => {
                    if (event.key === 'Escape') {
                      setOpen(false);
                    }
                  }}
                />
                <DisclosureList aria-label="Attachments">
                  <ListRecord label="Preview" />
                </DisclosureList>
              </CollapsibleRow>
              <ListRecord label="Report" href="#report" />
            </DisclosureList>
          </CollapsibleRow>
          <ListRecord label="Receipt" href="" current />
        </DisclosureList>
      </form>
      <Timeline aria-label="Events">
        <TimelineItem
          title={<TimelineAction>Inspect</TimelineAction>}
          time="Today"
          markerLabel="Published"
          status="success"
        />
        <TimelineItem title={<a href="#older">Previous</a>} time="Yesterday" />
        <TimelineItem title="Draft created" markerLabel="Imported" />
      </Timeline>
      <div data-suggestion-boundary="">
        <SuggestionEditor />
      </div>
      <Modal>
        <ModalTrigger>Format selection</ModalTrigger>
        <ModalContent>
          <ModalHeader>
            <ModalTitle>Formatting</ModalTitle>
          </ModalHeader>
          <ModalBody>
            <FormattingEditor disableItalic />
          </ModalBody>
        </ModalContent>
      </Modal>
      <AdaptiveControls />
      <div data-code-lines="">
        <CodeBlock source="" copy={false} />
        <CodeBlock source="One" copy={false} />
        <CodeBlock source={'One\n'} copy={false} />
        <CodeBlock source={'One\n'} copy={false} lineNumbers />
        <CodeBlock source={'One\n\n'} copy={false} renderLine={(line) => <em>{line}</em>} />
      </div>
    </div>
  );
}

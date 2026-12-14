import {
  Checkbox,
  CodeBlock,
  CollapsibleRow,
  DisclosureList,
  ListRecord,
  Modal,
  ModalTrigger,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalBody,
  Timeline,
  TimelineAction,
  TimelineItem,
} from '@docouno/unica';
import { useState, type ReactElement } from 'react';
import { FormattingEditor } from '../../../src/specimens/floating-toolbar/formatting-editor.js';
import { SuggestionEditor } from '../../../src/specimens/suggestion-menu/suggestion-menu.examples.js';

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

import {
  Button,
  FormField,
  Input,
  Modal,
  ModalBody,
  ModalClose,
  ModalContent,
  ModalDescription,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Select,
  SettingsRow,
  Switch,
  Text,
} from '@docouno/unica';
import { useId, useState } from 'react';
import { OverlayExampleFrame } from '../../examples/OverlayExampleFrame.js';
import { SettingsGroup } from '../../prototypes/settings-section/settings-section.proto.js';
import type { PreviewContext } from '../../workbench/types.js';
import './settings.examples.css';

function DigestRow({ hidden }: { readonly hidden: boolean }) {
  const id = useId();
  return (
    <SettingsRow
      hidden={hidden}
      label="Weekly digest"
      controlId={id}
      description="Send an email summary for subscribed projects."
      descriptionId={id + '-description'}
    >
      <Switch id={id} aria-describedby={id + '-description'} defaultChecked />
    </SettingsRow>
  );
}

function DeliveryRow({ hidden, absent }: { readonly hidden: boolean; readonly absent: boolean }) {
  const id = useId();
  return absent ? null : (
    <SettingsRow hidden={hidden} label="Delivery time" controlId={id}>
      <Input size="s" id={id} name="delivery-time" defaultValue="09:00" />
    </SettingsRow>
  );
}

export function PreferencesRows({ missing = 'none' }: { readonly missing?: unknown }) {
  return (
    <>
      {missing !== 'first' && <DigestRow hidden={missing === 'hidden-first'} />}
      {missing !== 'middle' && (
        <DeliveryRow hidden={missing === 'hidden-middle'} absent={missing === 'null'} />
      )}
      <SettingsRow label="Retention" description="Set by your workspace administrator.">
        <Text size="body-s" color="secondary">
          30 days
        </Text>
      </SettingsRow>
    </>
  );
}

export function ContactFields({ subject }: { readonly subject?: PreviewContext['subject'] }) {
  const id = useId();
  return (
    <SettingsGroup {...subject} layout="fields">
      <FormField
        label="Display name"
        controlId={id + '-name'}
        description="Shown on shared reports."
        required
      >
        <Input
          id={id + '-name'}
          name="display-name"
          defaultValue="Release team"
          width="full"
          required
        />
      </FormField>
      <FormField
        label="Delivery channel"
        controlId={id + '-channel'}
        description="Where summaries arrive."
      >
        <Select
          id={id + '-channel'}
          name="channel"
          defaultValue="email"
          width="full"
          options={[
            { value: 'email', label: 'Email' },
            { value: 'inbox', label: 'Workspace inbox' },
          ]}
        />
      </FormField>
    </SettingsGroup>
  );
}

export function ContactDialog({
  ctx,
  wide = false,
  initialOpen = false,
}: {
  readonly ctx: PreviewContext;
  readonly wide?: boolean;
  readonly initialOpen?: boolean;
}) {
  const id = useId();
  const [submitted, setSubmitted] = useState('');
  return (
    <OverlayExampleFrame
      ctx={ctx}
      title="Delivery settings preview"
      height={520}
      modal
      scopePortals
    >
      <div className="settings-proto-dialog-stage">
        <Modal defaultOpen={initialOpen}>
          <ModalTrigger asChild>
            <Button variant="secondary" tone="neutral">
              Edit delivery settings
            </Button>
          </ModalTrigger>
          <ModalContent width={wide ? 'l' : 's'}>
            <ModalHeader>
              <div>
                <ModalTitle>Delivery settings</ModalTitle>
                <ModalDescription>Choose how your team receives report summaries.</ModalDescription>
              </div>
              <ModalClose />
            </ModalHeader>
            <ModalBody>
              <form
                id={id}
                {...ctx.form}
                className="settings-proto-form"
                onReset={() => setSubmitted('')}
                onSubmit={(event) => {
                  event.preventDefault();
                  const data = new FormData(event.currentTarget);
                  const name = data.get('display-name');
                  const channel = data.get('channel');
                  if (typeof name === 'string' && typeof channel === 'string') {
                    setSubmitted(`Saved ${name} · ${channel}`);
                  }
                }}
              >
                <Text size="body-s" color="secondary">
                  Weekly delivery is enabled for this workspace.
                </Text>
                <ContactFields subject={ctx.subject} />
                <Text size="body-s" role="status">
                  {submitted}
                </Text>
              </form>
            </ModalBody>
            <ModalFooter>
              <Button form={id} type="reset" variant="secondary" tone="neutral">
                Reset fields
              </Button>
              <Button form={id} type="submit">
                Save settings
              </Button>
            </ModalFooter>
          </ModalContent>
        </Modal>
      </div>
    </OverlayExampleFrame>
  );
}

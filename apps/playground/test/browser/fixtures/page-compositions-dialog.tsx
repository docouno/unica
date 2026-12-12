import {
  Button,
  FormField,
  Input,
  Modal,
  ModalBody,
  ModalContent,
  ModalFooter,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Select,
  SettingsGroup,
} from '@docouno/unica';

export default function DeliveryDialog() {
  return (
    <Modal>
      <ModalTrigger asChild>
        <Button>Edit delivery</Button>
      </ModalTrigger>
      <ModalContent>
        <ModalHeader>
          <ModalTitle>Delivery</ModalTitle>
        </ModalHeader>
        <ModalBody>
          <form id="delivery">
            <SettingsGroup layout="fields">
              <FormField label="Recipient" description="Shown on reports." id="recipient">
                <Input name="recipient" defaultValue="Team" width="full" />
              </FormField>
              <FormField label="Channel" id="channel">
                <Select
                  name="channel"
                  defaultValue="email"
                  options={[
                    { value: 'email', label: 'Email' },
                    { value: 'inbox', label: 'Inbox' },
                  ]}
                />
              </FormField>
            </SettingsGroup>
          </form>
        </ModalBody>
        <ModalFooter>
          <Button type="reset" form="delivery">
            Reset
          </Button>
          <Button type="submit" form="delivery">
            Save
          </Button>
        </ModalFooter>
      </ModalContent>
    </Modal>
  );
}

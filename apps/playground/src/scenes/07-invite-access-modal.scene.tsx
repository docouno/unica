import { PageHeader } from '../prototypes/page-header/page-header.proto.js';
import {
  AppShellAside,
  Breadcrumb,
  BreadcrumbLink,
  BreadcrumbPage,
  Badge,
  Button,
  Card,
  CheckboxCard,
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
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
  TagsInput,
  Text,
  Textarea,
  Title,
  ToastProvider,
  useToast,
} from '@docouno/unica';
import { PlusIcon } from '@phosphor-icons/react';
import { useId, useRef, useState } from 'react';
import type { ReactElement } from 'react';
import { OverlayExampleFrame } from '../examples/OverlayExampleFrame.js';
import { AdminNavigation } from './folio/folio.navigation.js';
import { defineScene } from '../workbench/types.js';
import type { SceneContext } from '../workbench/types.js';
import { folioSceneHref } from './folio/folio.routes.js';
import { FolioScene, FolioWorkspace, Person } from './folio/folio.shared.js';
import { FolioToastRegion } from './folio/folio.toast.js';

const workspaceHeight = 1020;
const members = [
  {
    initials: 'PE',
    name: 'Platform owner',
    email: 'platform@example.com',
    role: 'Owner',
    security: 'Hardware key',
    time: '2m ago',
  },
  {
    initials: 'DB',
    name: 'Database reliability',
    email: 'database@example.com',
    role: 'Maintainer',
    security: 'Passkey',
    time: '14m ago',
  },
  {
    initials: 'NW',
    name: 'Core networking',
    email: 'network@example.com',
    role: 'Editor',
    security: 'Passkey',
    time: '2h ago',
  },
  {
    initials: 'ED',
    name: 'Edge reliability',
    email: 'edge@example.com',
    role: 'Editor',
    security: 'Hardware key',
    time: 'Yesterday',
  },
  {
    initials: 'RV',
    name: 'Workspace reviewer',
    email: 'reviewer@example.com',
    role: 'Viewer',
    security: 'SAML SSO',
    time: '3d ago',
  },
] as const;
const roles = [
  { value: 'editor', label: 'Editor', description: 'Edit and publish pages' },
  { value: 'commenter', label: 'Commenter', description: 'Review and leave feedback' },
  { value: 'viewer', label: 'Viewer', description: 'Read shared pages' },
] as const;
const expiryOptions = [
  { value: '7', label: '7 days' },
  { value: '14', label: '14 days' },
  { value: '30', label: '30 days' },
] as const;

function InviteWorkspace(): ReactElement {
  const toast = useToast();
  const formId = useId();
  const welcomeId = useId();
  const trigger = useRef<HTMLButtonElement>(null);
  const [open, setOpen] = useState(true);
  const [role, setRole] = useState('editor');
  const [invites, setInvites] = useState<readonly string[]>([
    'platform@example.com',
    'reviewer@example.com',
  ]);
  return (
    <FolioScene className="folio-overlay-workspace">
      <Modal open={open} onOpenChange={setOpen}>
        <FolioWorkspace
          classic
          breadcrumb={
            <Breadcrumb size="s">
              <BreadcrumbLink href={folioSceneHref('02-workspace-overview')}>
                Platform Eng
              </BreadcrumbLink>
              <span>Administration</span>
              <BreadcrumbPage>Members & roles</BreadcrumbPage>
            </Breadcrumb>
          }
          minHeight={workspaceHeight}
          navigation={
            <AppShellAside title="Platform Eng">
              <AdminNavigation />
            </AppShellAside>
          }
          actions={
            <div className="folio-row">
              <Button size="s" variant="secondary" tone="neutral">
                Export CSV
              </Button>
              <ModalTrigger asChild>
                <Button ref={trigger} size="s" iconLeft={PlusIcon}>
                  Invite member
                </Button>
              </ModalTrigger>
            </div>
          }
        >
          <div className="folio-content folio-members-content">
            <PageHeader
              title="Members & role directory"
              description="Manage repository-backed runbook permissions, SAML groups, and hardware-key enforcement."
              status={
                <Badge size="s" status="success" dot>
                  SAML 2.0 Enforced
                </Badge>
              }
            />
            <div className="folio-grid-3">
              {[
                {
                  title: 'Active members',
                  badge: 'Healthy',
                  value: '14',
                  detail: '100% 2FA verified',
                },
                {
                  title: 'Tier-0 maintainers',
                  badge: 'Restricted',
                  value: '6',
                  detail: 'Core Infrastructure & SRE',
                },
                {
                  title: 'Pending invitations',
                  badge: 'Awaiting SSO',
                  value: '2',
                  detail: 'Expires in 7 days',
                },
              ].map((stat) => (
                <Card key={stat.title}>
                  <div className="folio-row folio-between">
                    <Text size="body-s" weight="medium">
                      {stat.title}
                    </Text>
                    <Badge size="s" status="neutral">
                      {stat.badge}
                    </Badge>
                  </div>
                  <Title as="h2" size="heading-l">
                    {stat.value}
                  </Title>
                  <Text size="caption-l" color="muted">
                    {stat.detail}
                  </Text>
                </Card>
              ))}
            </div>
            <TableContainer aria-label="Workspace members">
              <Table aria-label="Workspace members" className="folio-members-table">
                <TableHeader>
                  <TableRow>
                    <TableHead>Member</TableHead>
                    <TableHead>Work email</TableHead>
                    <TableHead>Role</TableHead>
                    <TableHead>Security</TableHead>
                    <TableHead>Last active</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {members.map((member) => (
                    <TableRow key={member.email}>
                      <TableHead scope="row">
                        <Person initials={member.initials} name={member.name} />
                      </TableHead>
                      <TableCell>{member.email}</TableCell>
                      <TableCell>
                        <Badge status="neutral" size="s">
                          {member.role}
                        </Badge>
                      </TableCell>
                      <TableCell>{member.security}</TableCell>
                      <TableCell>{member.time}</TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            </TableContainer>
          </div>
        </FolioWorkspace>
        <ModalContent className="folio-invite-dialog" returnFocus={trigger}>
          <ModalHeader>
            <div>
              <ModalTitle>Invite members to Platform Eng</ModalTitle>
              <ModalDescription>
                Invited engineers inherit repository-backed runbook permissions.
              </ModalDescription>
            </div>
            <ModalClose aria-label="Close invitations" />
          </ModalHeader>
          <ModalBody className="folio-invite-body">
            <form
              id={formId}
              className="folio-stack"
              onSubmit={(event) => {
                event.preventDefault();
                const form = event.currentTarget;
                const view = form.ownerDocument.defaultView;
                if (!view) {
                  return;
                }
                const data = new view.FormData(form);
                const recipients = data.getAll('recipient');
                const selectedRole = roles.find((option) => option.value === data.get('role'));
                const expiry = expiryOptions.find((option) => option.value === data.get('expiry'));
                if (!selectedRole || !expiry) {
                  return;
                }
                setOpen(false);
                toast.show({
                  status: 'success',
                  title: `${recipients.length} invitations prepared`,
                  description: `Workspace role: ${selectedRole.label}. Invite links expire in ${expiry.label}.`,
                });
              }}
            >
              <FormField size="s" label="Invite by work email" required>
                <TagsInput
                  name="recipient"
                  value={invites}
                  onValueChange={setInvites}
                  placeholder="Add address…"
                />
              </FormField>
              <FormField
                size="s"
                label="External contractor"
                controlId={`${formId}-contractor`}
                status="danger"
                message="External domains require SAML guest approval."
                feedbackIcon={false}
              >
                <Input
                  id={`${formId}-contractor`}
                  size="s"
                  status="danger"
                  defaultValue="contractor@external.example"
                />
              </FormField>
              <fieldset className="folio-fieldset">
                <legend>Initial space capabilities</legend>
                <div className="folio-grid-2">
                  <CheckboxCard
                    defaultChecked
                    label="Tier-0 runbook edit"
                    description="Promote failover runbooks"
                  />
                  <CheckboxCard label="Incident digest" description="Weekly reliability summary" />
                </div>
              </fieldset>
              <FormField label="Welcome note" controlId={welcomeId}>
                <Textarea
                  id={welcomeId}
                  size="s"
                  rows={2}
                  placeholder="Optional welcome note or onboarding Slack channel…"
                />
              </FormField>
              <div className="folio-grid-2">
                <FormField size="s" label="Default workspace role" controlId={`${formId}-role`}>
                  <Select
                    id={`${formId}-role`}
                    name="role"
                    size="s"
                    options={roles}
                    value={role}
                    onValueChange={(next) => setRole(next ?? 'editor')}
                    searchable
                  />
                </FormField>
                <FormField size="s" label="Invite link expiry" controlId={`${formId}-expiry`}>
                  <Select
                    id={`${formId}-expiry`}
                    name="expiry"
                    size="s"
                    defaultValue="7"
                    options={expiryOptions}
                  />
                </FormField>
              </div>
            </form>
          </ModalBody>
          <ModalFooter>
            <ModalClose asChild>
              <Button variant="secondary" tone="neutral">
                Cancel
              </Button>
            </ModalClose>
            <Button type="submit" form={formId}>
              Send {invites.length} invites
            </Button>
          </ModalFooter>
        </ModalContent>
      </Modal>
      <FolioToastRegion />
    </FolioScene>
  );
}

function InviteScene({ ctx }: { readonly ctx?: SceneContext }): ReactElement {
  const workspace = (
    <ToastProvider>
      <InviteWorkspace />
    </ToastProvider>
  );
  return ctx ? (
    <OverlayExampleFrame
      ctx={ctx}
      title="Folio invitations"
      height={workspaceHeight}
      className="folio-scene-frame"
      modal
      fitViewport
      linksToParent
    >
      {workspace}
    </OverlayExampleFrame>
  ) : (
    workspace
  );
}

export default defineScene({
  id: '07-invite-access-modal',
  title: '07 · Invite & Access Modal',
  group: 'Folio',
  defaultViewport: 1440,
  uses: [
    'page-header',
    'app-shell',
    'workspace-rail',
    'nav-list',
    'avatar',
    'badge',
    'breadcrumb',
    'button',
    'card',
    'checkbox-card',
    'form-field',
    'icon',
    'indicator',
    'input',
    'modal',
    'popover',
    'select',
    'table',
    'tag',
    'tags-input',
    'text',
    'textarea',
    'title',
    'toast',
    'tooltip',
  ],
  render: InviteScene,
});

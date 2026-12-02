import {
  Avatar,
  Button,
  Drawer,
  DrawerClose,
  DrawerContent,
  DrawerHeader,
  DrawerTitle,
  DrawerTrigger,
  Empty,
  EmptyMedia,
  Icon,
  Input,
  Link,
  Listbox,
  Menu,
  MenuContent,
  MenuItem,
  MenuSub,
  MenuSubContent,
  MenuSubTrigger,
  MenuTrigger,
  Modal,
  ModalClose,
  ModalContent,
  ModalHeader,
  ModalTitle,
  ModalTrigger,
  Select,
  Switch,
  Tabs,
  TabsList,
  TabsPanel,
  TabsTrigger,
  UnicaProvider,
  defineGlyph,
} from '@docouno/unica';
import type { IconAdapter } from '@docouno/unica';
import { ArrowRightIcon, BellIcon, CheckIcon, IconContext } from '@phosphor-icons/react';
import { useId, useState } from 'react';
import type { ComponentPropsWithRef } from 'react';
import { DocumentTabs, NavItem, NavList, TreeItem, TreeView } from '@docouno/unica';
import { FolioRail } from '../../../src/scenes/folio/folio.navigation.js';
import { FolderGlyph, TrashGlyph } from '../../../src/prototypes/control-glyphs.js';
import { FileList, FileListItem } from '@docouno/unica';
import { Combobox } from '../../../src/prototypes/combobox/combobox.proto.js';

function ProjectSvg({ children, ...props }: ComponentPropsWithRef<'svg'>) {
  const clip = useId();
  return (
    <svg {...props} viewBox="0 0 32 16">
      {children}
      <defs>
        <clipPath id={clip}>
          <rect width="24" height="16" />
        </clipPath>
      </defs>
      <rect data-drawing="" width="32" height="16" fill="currentColor" clipPath={`url(#${clip})`} />
      <rect x="2" y="2" width="4" height="4" fill="rgb(20, 100, 45)" />
    </svg>
  );
}

const mark = defineGlyph(ProjectSvg);
const replacement: IconAdapter = (_source, { svgProps, usage }) => (
  <ProjectSvg {...svgProps} data-replacement={usage} />
);
const vendor = {
  weight: 'fill',
  color: 'red',
  fill: 'red',
  size: 64,
  mirrored: true,
  role: 'presentation',
  'aria-hidden': true,
  'aria-label': 'Foreign label',
  'aria-labelledby': 'missing',
  tabIndex: 0,
  focusable: true,
  style: { color: 'red', fill: 'blue', width: 99, height: 99 },
} as const;

export default function IconFixture() {
  const [bold, setBold] = useState(false);
  const [hideFirst, setHideFirst] = useState(false);
  const [modal, setModal] = useState(false);
  const [drawer, setDrawer] = useState(false);
  const [swap, setSwap] = useState(false);
  const buildStatus = 'ready';
  const slotAttributes = { tabindex: 0, 'data-testid': 'html-attributes' };
  return (
    <>
      <section data-testid="measurements" style={{ width: 560 }}>
        <UnicaProvider overrides={{ Icon: { size: 's' } }}>
          <span data-testid="text">
            <Icon icon={ArrowRightIcon} data-testid="standalone" />
            <Icon icon={ArrowRightIcon} data-testid="inline" usage="slot" /> Inline text
          </span>
          <Icon
            icon={ArrowRightIcon}
            size="inherit"
            data-testid="styled-escape"
            style={{ color: 'rgb(18, 92, 60)', fontSize: 24 }}
          />
          <Link href="#target" external data-testid="external">
            External reference
          </Link>
          <Empty>
            <EmptyMedia icon={BellIcon} data-testid="media" />
          </Empty>
          <Button size="m" iconLeft={ArrowRightIcon} data-testid="themed-button">
            Continue
          </Button>
          <Button size="m" iconLeft={ArrowRightIcon} data-testid="disabled-button" disabled>
            Unavailable
          </Button>
          <div data-testid="disabled-field">
            <Input aria-label="Disabled input" disabled iconLeft={BellIcon} />
          </div>
          <span data-testid="semantic-host" style={{ color: 'rgb(21, 77, 133)' }}>
            <Icon icon={ArrowRightIcon} size="m" color="danger" data-testid="semantic-danger" />
          </span>
        </UnicaProvider>
        <div style={{ '--size-m-icon': '24px' } as React.CSSProperties}>
          <Icon icon={mark} size="m" data-testid="wide" />
        </div>
        <div data-testid="listbox-sizes">
          <Listbox
            size="m"
            aria-label="Medium options"
            options={[{ value: 'm', label: 'Medium', iconLeft: BellIcon }]}
          />
          <Listbox
            size="l"
            aria-label="Large options"
            options={[{ value: 'l', label: 'Large', iconLeft: BellIcon }]}
          />
        </div>
      </section>

      <section data-testid="accessible">
        <button type="button">Before icons</button>
        <span id="test-icon-name">Linked name</span>
        <Icon icon={mark} aria-labelledby="test-icon-name" aria-label="Fallback">
          <title>Title loses</title>
        </Icon>
        <Icon icon={mark} aria-labelledby="unresolved" aria-label="Fallback name" />
        <Icon icon={ArrowRightIcon}>
          <title>Arrow title</title>
        </Icon>
        <Icon icon={mark} aria-labelledby="build-title" aria-label="Fallback">
          <title id="build-title">
            <>Build {buildStatus}</>
          </title>
        </Icon>
        <Icon usage="slot" icon={mark} {...slotAttributes} />
        <Icon icon={ArrowRightIcon} data-testid="decorative" aria-label="   " />
        <Button iconLeft={ArrowRightIcon}>After icons</Button>
      </section>

      <div hidden>
        {(['regular', 'fill', 'bold'] as const).map((weight) => (
          <ArrowRightIcon key={weight} weight={weight} data-testid={`reference-${weight}`} />
        ))}
      </div>
      <IconContext value={vendor}>
        <section data-testid="vendor" style={{ color: 'rgb(21, 77, 133)' }}>
          <button type="button" onClick={() => setBold(!bold)}>
            Toggle weight
          </button>
          <Icon
            icon={ArrowRightIcon}
            weight={bold ? 'bold' : undefined}
            data-testid="weight"
            aria-label="Owner label"
            size="m"
            ref={(node) => node?.setAttribute('data-owner-ref', '')}
          />
          <Icon icon={ArrowRightIcon} usage="slot" size="m" data-testid="slot-weight" />
          <Icon icon={ArrowRightIcon} directional mirrored size="m" data-testid="logical" />
          <Icon icon={ArrowRightIcon} mirrored size="m" data-testid="physical" />
          <Icon icon={CheckIcon} size="m" data-testid="check" />
          <span dir="rtl">
            <span dir="ltr">
              <Icon icon={ArrowRightIcon} directional data-testid="nested-ltr" />
            </span>
          </span>
          <button type="button">After vendor icons</button>
        </section>
      </IconContext>

      <section data-testid="svgs">
        <button type="button" onClick={() => setHideFirst(true)}>
          Remove first icon
        </button>
        {!hideFirst && <Icon icon={mark} size="l" data-testid="first-project" />}
        <Icon icon={mark} size="l" data-testid="second-project" />
      </section>

      <section data-testid="hosts">
        <button type="button" onClick={() => setSwap(!swap)}>
          Toggle adapter
        </button>
        <UnicaProvider iconAdapter={swap ? replacement : 'phosphor'}>
          <Button iconLeft={BellIcon} data-testid="application">
            Application button
          </Button>
          <Modal open={modal} onOpenChange={setModal}>
            <ModalTrigger>Open modal</ModalTrigger>
            <ModalContent>
              <ModalHeader>
                <ModalTitle>Example modal</ModalTitle>
                <ModalClose />
              </ModalHeader>
            </ModalContent>
          </Modal>
          <Drawer open={drawer} onOpenChange={setDrawer}>
            <DrawerTrigger>Open drawer</DrawerTrigger>
            <DrawerContent side="end">
              <DrawerHeader>
                <DrawerTitle>Example drawer</DrawerTitle>
                <DrawerClose />
              </DrawerHeader>
            </DrawerContent>
          </Drawer>
          {(['s', 'm', 'l'] as const).map((size) => (
            <Switch
              key={size}
              size={size}
              label={`Switch ${size}`}
              thumbIcon={<BellIcon data-testid={`switch-icon-${size}`} />}
            />
          ))}
        </UnicaProvider>
      </section>

      <section data-testid="chrome">
        <TreeView label="Documents" defaultExpandedValues={['architecture']}>
          <TreeItem value="architecture" label="Architecture" count={34} icon={FolderGlyph}>
            <TreeItem value="rfc" label="Network RFC" />
          </TreeItem>
        </TreeView>
        <NavList aria-label="Files">
          <NavItem value="trash" label="Trash" count={3} icon={TrashGlyph} />
        </NavList>
        {(['Default side', 'Flipped side'] as const).map((label) => {
          const flipped = label === 'Flipped side';
          return (
            <Menu key={label}>
              <MenuTrigger style={{ position: 'fixed', top: 40, left: flipped ? 18 : 610 }}>
                {label} actions
              </MenuTrigger>
              <MenuContent align={flipped ? 'end' : 'start'}>
                <MenuSub>
                  <MenuSubTrigger>{label}</MenuSubTrigger>
                  <MenuSubContent>
                    <MenuItem>Export PDF</MenuItem>
                  </MenuSubContent>
                </MenuSub>
              </MenuContent>
            </Menu>
          );
        })}
        <UnicaProvider iconAdapter={replacement}>
          <Select options={[]} aria-label="Invalid selection" size="l" status="danger" />
          <Combobox options={[]} label="Lookup" searchState="error" previewOpen />
        </UnicaProvider>
        <UnicaProvider iconAdapter={() => null}>
          <DocumentTabs items={[]} onAdd={() => null} />
          <FolioRail active="admin" showBrand />
          <NavList aria-label="Administration">
            <NavItem value="members" label="Members &amp; roles" icon={FolderGlyph} />
          </NavList>
          <Avatar alt="Unassigned user" />
          <FileList aria-label="Example files">
            <FileListItem name="Readme" />
          </FileList>
        </UnicaProvider>
      </section>

      <Tabs defaultValue="one" orientation="vertical">
        <TabsList aria-label="Icon examples">
          <TabsTrigger value="one" iconLeft={BellIcon} count={12}>
            With icon
          </TabsTrigger>
          <TabsTrigger value="two">Without icon</TabsTrigger>
          <TabsTrigger value="three" iconLeft={BellIcon} aria-label="Icon only" />
        </TabsList>
        <TabsPanel value="one">Bell information</TabsPanel>
        <TabsPanel value="two">Label information</TabsPanel>
        <TabsPanel value="three">Icon information</TabsPanel>
      </Tabs>
    </>
  );
}

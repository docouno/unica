# SettingsSection and SettingsGroup design

SettingsSection owns the section heading and optional description, action, and body. A typical section has an h2 beneath the page h1. The heading uses heading-s and labels the section. Supporting copy uses body-s. Copy and action have a 16px column gap with 8px between lines when the action wraps. The copy prefers 18rem and uses a 4px gap between heading and description. There is 16px between the header and body. A table can supply its own frame.

A row group places one 1px border and the medium surface radius around its children, with the current surface's subtle card fill. Each direct visible row has 12px block padding and 16px inline padding. Adjacent visible rows have one subtle divider. Removing the first or middle row, using hidden, or rendering null produces no extra rule or blank space. The group leaves focus rings visible. SettingsRow still owns the alignment and label relationship of each row.

A field group has no frame and uses a 16px grid gap. A field takes at least 14rem when possible and shrinks to the full group width when space is tighter. Two columns first fit at 29rem. Each FormField owns its label, description, and validation, even when the group is in a portaled dialog. Form ownership, submission, reset, and the order of popup and modal dismissal remain with the native form and the shipped overlay components.

Compare the page example with the same fields in the portaled dialog. Use the width control to move between narrow and wide dialogs at the same outer width. The local form prints a submission receipt. The dividers case changes the rendered row set without editing any inner field contract.

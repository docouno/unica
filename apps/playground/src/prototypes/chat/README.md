# Chat design study

Try the [full-page conversation](./chat.html), [notebook side panel](/?item=chat&tab=compositions&block=notebook) and [team discussion](/?item=chat&tab=compositions&block=team). In Notebook, switch Placement while writing a reply. The draft, expanded sections and edits stay with the conversation. The [full-page composition](/?item=chat&tab=compositions&block=full-page) also runs inside the theme matrix.

## Reading a conversation

In a personal conversation the writer's messages sit at the trailing edge on a raised surface. They take up to 88% of the column, capped at 34rem. Answers start at the leading edge and use the page background. Both authors remain available to assistive technology. In a group, align every message to the leading edge. Show the author, avatar and time once per run of messages from the same person.

Leave 16px between a request and its answer, 12px between parts of the answer and 24px before the next request. Group turns use 16px between authors and 8px between consecutive messages. Use body-m for the full page, body-s in the panel and body-xs for supporting information. The page caps the reading column at 44rem. Keep the editor flush with that column. Reserve space for the scrollbar in the gutter. Panel insets are 16px.

Keep the conversation scrollable between the heading and editor. Follow incoming content while the reader is at the end. Scrolling back or opening earlier evidence lets the reader stay there. **Jump to latest message** is one icon in the outer gutter on a wide page and a tool inside the composer in smaller spaces. It disappears at the end of the conversation.

## Plan, activity and sources

A [proposed plan](/?item=chat&tab=states&block=details) gives the reader a decision before work begins. Inspect the steps, start the review, stop it or run it again. The count shows completed tasks. Use an empty marker for a pending step, a check for a completed step and a spinner with stronger text for the current one. An interruption adds a visible status to the affected step. Folding the plan keeps the current or interrupted task and its status in view. The [in-progress example](/?item=chat&tab=states&block=plan) holds the second step for inspection.

Routine replies skip the plan. **Retry response** in the notebook replays the comparison. Show the current operation above the answer. Once an operation finishes, add it to a quiet Timeline. Expand this history during work and fold it when the first words arrive. A manual toggle takes precedence for the rest of that run. **Stop response** preserves completed events and any visible words. The event list describes observable actions. Explanations belong in the answer. The first reply also has a source that opens in place.

Use the same inline Collapsible trigger for all three disclosures. Its hit area fits the label and chevron in either state. Hover changes only the foreground. Keep the focus outline visible and use Enter or Space to toggle. Rotate the chevron toward the list and respect reduced motion. Allow at least 44px of height on coarse pointers. Inset the contents 12px from the trigger edge. The plan uses a 16px marker column and an 8px gap. Subdue passive event markers locally so the rest of the timeline family keeps its status colors.

## Reviewing an edit

Keep the target, original and proposed wording in one small outline Card under the answer, up to 28rem wide. Strike through the old wording and leave the new line readable. **Apply edit** updates the sample checklist. **Dismiss** keeps the original. **Undo** returns the suggestion to its pending state. An accepted edit supersedes other pending suggestions against the same line. Actions for the whole answer sit below the card. Copy includes the visible response, its source on completion and proposed wording when present. Retry is unavailable on an applied edit.

## Writing a reply

Context, text and tools share a single field. Focus strengthens its perimeter. Clicking unused space focuses the text. Tool buttons retain their keyboard indications. Grow the editor to five lines, then scroll. Use the plus menu to choose a page or local files. Dropping files on the composer adds them to the same draft. Remove items individually. Removing the last one returns focus to Add.

Enter inserts a newline. Send or Ctrl/⌘ + Enter submits text or files. Selected pages persist and sent files leave the draft. The notebook accepts one request at a time, replacing Send with Stop while busy. Hosts supporting a queue can keep Stop beside a separate submission action. Auto can propose an edit. Read only returns the comparison without an edit. Team replies omit the assistant tools.

The samples run locally in each artboard. The notebook replays a scripted comparison of two pages. Files are shown by name only. The standalone composer and team thread append local messages. Reset restores the initial state.

## Visual references

[Noe](https://marked.dev/ref/545f67d9-e4a1-536d-bfb2-6379a5bb8236) separates the conversation, actionable result and response tools. [An activity disclosure](https://marked.dev/ref/aa34c83f-33b0-5f07-a675-b5965c1aa8bf) keeps the record of completed work within reach. [Ace Studio](https://marked.dev/ref/145e469f-c950-5db8-ac16-964f63a93789) gives a proposed plan its own place in the conversation. [The workspace assistant](https://marked.dev/ref/a6357364-3711-507a-962c-d84a661ca291) integrates the composer with the reading column.

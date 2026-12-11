# AuthCardShell design

The page owns main, and the shell uses a neutral layout wrapper around a normal Card. The header reads as optional mark, heading, and optional supporting text, followed by body content and an optional footer. The page owns the name of any artwork and every field, button, error, and status. A message and one footer link can use the same shell without creating a form.

The card is at most 27rem wide with 16px of stage gutter on each side and 24px at the top and bottom. It uses surface-l card padding and a 24px rhythm between header, content, and footer. The heading uses heading-m. Heading and description have a 4px gap. A mark adds 12px separation below itself when present. Optional footer items wrap with a 12px inline gap and 4px row gap.

The standalone shell has a minimum block size of one dynamic viewport height and centers the card within it. A page with app-owned header and footer chrome can size the shell to its own stage. If the card is too tall, it starts at the top gutter and the document scrolls to the footer without an internal scrollbar. The shell sets no initial focus or focus order. Tab follows the actual form and footer links. Opening the no-form example leaves focus with the browser.

The short-window case uses a 480px-high standalone preview with a long credential error. The receipt after valid submission is local. Folio shows the same shell in a sign-in page with its own switcher, access form, and legal links.

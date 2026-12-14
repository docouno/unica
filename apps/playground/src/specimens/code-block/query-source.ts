// Tokenized once by the caller. The listing receives the same text with or without decoration.
export const queryLines = [
  ['', 'SELECT', ' document_id, revision, created_at, author_name'],
  ['\t', 'FROM', ' document_revisions'],
  ['\t', 'WHERE', " workspace_id = 'engineering' AND branch_name = 'main'"],
  [],
  ['\t', 'ORDER BY', ' created_at DESC;'],
  [],
] as const;

export const longSource = queryLines.map((tokens) => tokens.join('')).join('\r\n');

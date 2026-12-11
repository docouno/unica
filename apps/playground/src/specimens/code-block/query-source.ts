export const longSource = [
  'SELECT document_id, revision, created_at, author_name',
  '\tFROM document_revisions',
  "\tWHERE workspace_id = 'engineering' AND branch_name = 'main'",
  '',
  '\tORDER BY created_at DESC;',
  '',
].join('\r\n');

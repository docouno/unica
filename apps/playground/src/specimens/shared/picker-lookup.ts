import { useLayoutEffect, useMemo, useState } from 'react';

interface LookupResult<Option> {
  readonly options: readonly Option[];
  readonly error?: string;
  readonly delay?: number;
}

type PublicationStatus = 'current' | 'superseded' | 'waiting';

export function useDemoPickerLookup<Option>({
  query,
  revision = 0,
  publicationStatus,
  lookup,
}: {
  readonly query: string;
  readonly revision?: number;
  readonly publicationStatus?: (revision: number) => PublicationStatus;
  readonly lookup: (query: string, retry: number) => LookupResult<Option>;
}) {
  // Each accepted query (including A → B → A) starts a distinct lookup.
  const generation = useMemo(() => ({ query, revision }), [query, revision]);
  const [retry, setRetry] = useState({ generation, count: 0 });
  const count = retry.generation === generation ? retry.count : 0;
  const request = useMemo(() => ({ generation, count }), [generation, count]);
  const [completed, setCompleted] = useState<{
    request: typeof request;
    result: LookupResult<Option>;
  }>();
  useLayoutEffect(() => {
    let current = true;
    const result = lookup(request.generation.query, request.count);
    function publish() {
      if (!current) {
        return;
      }
      const status = publicationStatus?.(request.generation.revision) ?? 'current';
      if (status === 'waiting') {
        setTimeout(publish, 0);
      } else if (status === 'current') {
        setCompleted({ request, result });
      }
    }
    // The simulated transport may finish out of order.
    setTimeout(publish, result.delay ?? 100);
    return () => {
      current = false;
    };
  }, [lookup, publicationStatus, request]);

  // A pending render never exposes options or feedback from its predecessor.
  const latest = completed?.request === request ? completed.result : undefined;
  return {
    options: latest?.options ?? [],
    loading: latest === undefined,
    searchError: latest?.error,
    onRetry: () => setRetry({ generation, count: count + 1 }),
  };
}

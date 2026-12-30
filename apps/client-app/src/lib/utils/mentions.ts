export type MentionTextSegment =
  { type: 'text'; value: string } | { type: 'mention'; username: string; display: string };

const MENTION_REGEX = /(?<![\w.-])@([a-zA-Z0-9_.-]+)/g;

/**
 * Splits text into plain text and @username mention segments using the same
 * matching and trailing-dot trimming rules as the backend mention parser.
 */
export function tokenizeMentions(content: string): MentionTextSegment[] {
  if (!content) {
    return [];
  }

  if (!content.includes('@')) {
    return [{ type: 'text', value: content }];
  }

  const segments: MentionTextSegment[] = [];
  let cursor = 0;

  for (const match of content.matchAll(MENTION_REGEX)) {
    const matchIndex = match.index;
    const rawMatch = match[0];
    const rawUsername = match[1];

    if (matchIndex === undefined || !rawUsername) {
      continue;
    }

    let cleanUsername = rawUsername;
    while (cleanUsername.endsWith('.')) {
      cleanUsername = cleanUsername.slice(0, -1);
    }

    if (!cleanUsername) {
      continue;
    }

    if (matchIndex > cursor) {
      segments.push({ type: 'text', value: content.slice(cursor, matchIndex) });
    }

    const display = `@${cleanUsername}`;
    segments.push({
      type: 'mention',
      username: cleanUsername,
      display,
    });

    const trailingDotsCount = rawMatch.length - display.length;
    cursor = matchIndex + rawMatch.length - trailingDotsCount;
  }

  if (cursor < content.length) {
    segments.push({ type: 'text', value: content.slice(cursor) });
  }

  return segments;
}

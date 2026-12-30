'use client';

import { APP_ROUTES } from '@/config/routes';
import { tokenizeMentions } from '@/lib/utils/mentions';
import Link from 'next/link';
import { Fragment, useMemo } from 'react';

export interface RichTextMentionTarget {
  username: string;
}

export interface RichTextContentProps {
  text: string;
  mentions?: RichTextMentionTarget[];
  className?: string;
}

export function RichTextContent({ text, mentions, className = '' }: RichTextContentProps) {
  const canonicalUsernameByLower = useMemo(() => {
    const map = new Map<string, string>();
    if (!mentions) {
      return map;
    }
    for (const mention of mentions) {
      map.set(mention.username.toLowerCase(), mention.username);
    }
    return map;
  }, [mentions]);

  const segments = useMemo(() => tokenizeMentions(text), [text]);

  return (
    <span className={`whitespace-pre-wrap break-words ${className}`}>
      {segments.map((segment, index) => {
        if (segment.type === 'text') {
          return <Fragment key={`text-${index}`}>{segment.value}</Fragment>;
        }

        const resolvedUsername =
          canonicalUsernameByLower.get(segment.username.toLowerCase()) ?? segment.username;

        return (
          <Link
            key={`mention-${index}-${resolvedUsername}`}
            href={APP_ROUTES.profileByUsername(resolvedUsername)}
            className="font-semibold text-brand hover:underline"
          >
            {segment.display}
          </Link>
        );
      })}
    </span>
  );
}

export const parseText = (text, onHashtagClick, onMentionClick) => {
  if (!text) return null;

  const parts = [];
  const regex = /(#\w+|@\w+)/g;
  let lastIndex = 0;
  let match;

  while ((match = regex.exec(text)) !== null) {
    // Add text before the match
    if (match.index > lastIndex) {
      parts.push({
        type: 'text',
        content: text.substring(lastIndex, match.index)
      });
    }

    // Add the hashtag or mention
    const fullMatch = match[0];
    if (fullMatch.startsWith('#')) {
      parts.push({
        type: 'hashtag',
        content: fullMatch,
        tag: fullMatch.substring(1)
      });
    } else if (fullMatch.startsWith('@')) {
      parts.push({
        type: 'mention',
        content: fullMatch,
        username: fullMatch.substring(1)
      });
    }

    lastIndex = regex.lastIndex;
  }

  // Add remaining text
  if (lastIndex < text.length) {
    parts.push({
      type: 'text',
      content: text.substring(lastIndex)
    });
  }

  return parts.map((part, index) => {
    switch (part.type) {
      case 'hashtag':
        return (
          <button
            key={index}
            onClick={() => onHashtagClick && onHashtagClick(part.tag)}
            className="text-coral-500 hover:text-coral-600 hover:underline font-semibold"
          >
            {part.content}
          </button>
        );
      case 'mention':
        return (
          <button
            key={index}
            onClick={() => onMentionClick && onMentionClick(part.username)}
            className="text-coral-500 hover:text-coral-600 hover:underline font-semibold"
          >
            {part.content}
          </button>
        );
      default:
        return <span key={index}>{part.content}</span>;
    }
  });
};
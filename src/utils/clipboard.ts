/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

export async function copyToClipboard(text: string): Promise<boolean> {
  if (!text) return false;

  // Modern Clipboard API
  try {
    if (typeof navigator !== 'undefined' && navigator.clipboard && navigator.clipboard.writeText) {
      await navigator.clipboard.writeText(text);
      return true;
    }
  } catch {
    // Fallback below if clipboard permission is denied inside sandboxed iframe
  }

  // Fallback for sandboxed iframes or restricted contexts
  try {
    if (typeof document === 'undefined') return false;
    const textarea = document.createElement('textarea');
    textarea.value = text;
    textarea.setAttribute('readonly', '');
    textarea.style.position = 'fixed';
    textarea.style.top = '-9999px';
    textarea.style.left = '-9999px';
    textarea.style.opacity = '0';
    document.body.appendChild(textarea);
    try {
      textarea.focus();
      textarea.select();
      if (typeof textarea.setSelectionRange === 'function') {
        textarea.setSelectionRange(0, text.length);
      }
      return document.execCommand('copy');
    } finally {
      document.body.removeChild(textarea);
    }
  } catch {
    return false;
  }
}

export function formatConversationForCopy(
  messages: Array<{ role: string; content: string; attachments?: Array<{ originalFilename: string }> }>
): string {
  return messages
    .filter(
      (m) =>
        (m.role === 'user' || m.role === 'model') &&
        (m.content.trim().length > 0 || (Array.isArray(m.attachments) && m.attachments.length > 0))
    )
    .map((m) => {
      const label = m.role === 'user' ? 'User' : 'AetherChat';
      const attLine =
        m.attachments && m.attachments.length > 0
          ? `[Attached: ${m.attachments.map((a) => a.originalFilename).join(', ')}]`
          : '';
      const body = [attLine, m.content.trim()].filter(Boolean).join('\n');
      return `${label}:\n${body}`;
    })
    .join('\n\n');
}

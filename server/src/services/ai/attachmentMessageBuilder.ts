/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import { AIMessage } from './aiProvider.types.js';
import { formatUntrustedDocumentPromptBlock } from '../attachmentExtraction.service.js';

export function buildMessageTextWithDocumentContext(msg: AIMessage): string {
  const parts: string[] = [];
  if (msg.content?.trim()) {
    parts.push(msg.content.trim());
  }

  if (msg.attachments && msg.attachments.length > 0) {
    for (const att of msg.attachments) {
      if (att.kind === 'document') {
        if (att.extractedText) {
          parts.push(
            formatUntrustedDocumentPromptBlock({
              originalFilename: att.originalFilename,
              mimeType: att.mimeType,
              fileSize: att.fileSize,
              extractedText: att.extractedText,
            })
          );
        } else {
          parts.push(
            `[Attachment Notice: "${att.originalFilename}" could not be text-extracted (${
              att.extractionError || 'unsupported binary format'
            }). Do not fabricate or infer its unseen contents; let the user know clearly if they ask about it.]`
          );
        }
      }
    }
  }

  if (parts.length === 0 && msg.attachments?.some((a) => a.kind === 'image')) {
    return 'Please analyze the attached image(s).';
  }

  return parts.join('\n\n');
}

export function buildGeminiPartsForMessage(msg: AIMessage): Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> {
  const parts: Array<{ text: string } | { inlineData: { mimeType: string; data: string } }> = [];
  const textContent = buildMessageTextWithDocumentContext(msg);
  if (textContent) {
    parts.push({ text: textContent });
  }

  if (msg.attachments) {
    for (const att of msg.attachments) {
      if (att.kind === 'image' && att.imageBase64) {
        parts.push({
          inlineData: {
            mimeType: att.mimeType,
            data: att.imageBase64,
          },
        });
      }
    }
  }

  if (parts.length === 0) {
    parts.push({ text: '' });
  }
  return parts;
}

export function buildOpenAIContentForMessage(
  msg: AIMessage,
  supportsImages: boolean
): string | Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> {
  const combinedText = buildMessageTextWithDocumentContext(msg);
  const imageAtts = supportsImages
    ? (msg.attachments || []).filter((a) => a.kind === 'image' && a.imageBase64)
    : [];

  if (imageAtts.length === 0) {
    return combinedText;
  }

  const contentParts: Array<{ type: 'text'; text: string } | { type: 'image_url'; image_url: { url: string } }> = [
    { type: 'text', text: combinedText || 'Please analyze the attached image(s).' },
  ];

  for (const img of imageAtts) {
    contentParts.push({
      type: 'image_url',
      image_url: {
        url: `data:${img.mimeType};base64,${img.imageBase64}`,
      },
    });
  }

  return contentParts;
}

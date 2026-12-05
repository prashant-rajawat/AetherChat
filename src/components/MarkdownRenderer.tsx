/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState } from 'react';
import { Copy, Check } from 'lucide-react';
import { copyToClipboard } from '../utils/clipboard.js';

interface MarkdownRendererProps {
  content: string;
}

export function MarkdownRenderer({ content }: MarkdownRendererProps) {
  const parts = content.split(/(```[\s\S]*?```)/g);

  return (
    <div className="space-y-3 leading-[1.7] text-[15px] sm:text-base text-[#1C1D1F] dark:text-[#E8E9EC] select-text break-words">
      {parts.map((part, index) => {
        if (part.startsWith('```') && part.endsWith('```')) {
          const firstLineBreak = part.indexOf('\n');
          let lang = 'code';
          let codeText = '';

          if (firstLineBreak !== -1) {
            lang = part.slice(3, firstLineBreak).trim() || 'code';
            codeText = part.slice(firstLineBreak + 1, -3);
          } else {
            codeText = part.slice(3, -3);
          }

          return <CodeBlock key={index} code={codeText} language={lang} />;
        }

        return <TextBlock key={index} text={part} />;
      })}
    </div>
  );
}

function CodeBlock({ code, language }: { code: string; language: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    const ok = await copyToClipboard(code);
    if (ok) {
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  return (
    <div className="my-3.5 rounded-xl overflow-hidden border border-[#DEDED6] dark:border-[#2A2D32] bg-[#1C1E22] dark:bg-[#111214] text-[#F1F2F4] font-mono text-xs sm:text-[13px]">
      <div className="flex items-center justify-between px-3.5 py-2 bg-[#25282E] dark:bg-[#181A1E] border-b border-[#343840] dark:border-[#262930] text-[#A9AEB8] text-xs">
        <span className="font-mono text-[11px] uppercase tracking-wider">{language}</span>
        <button
          type="button"
          onClick={handleCopy}
          aria-label={copied ? 'Code copied' : 'Copy code'}
          className="flex items-center space-x-1.5 px-2 py-0.5 rounded-md text-[11px] hover:text-white hover:bg-white/10 transition-colors cursor-pointer"
        >
          {copied ? (
            <>
              <Check className="h-3 w-3 text-[#2DD4BF]" />
              <span className="text-[#2DD4BF]">Copied</span>
            </>
          ) : (
            <>
              <Copy className="h-3 w-3" />
              <span>Copy code</span>
            </>
          )}
        </button>
      </div>

      <div className="p-3.5 sm:p-4 overflow-x-auto">
        <pre className="text-[#ECEEF2] leading-relaxed">
          <code>{code}</code>
        </pre>
      </div>
    </div>
  );
}

function parseTableRow(line: string): string[] {
  const trimmed = line.trim().replace(/^\|/, '').replace(/\|$/, '');
  return trimmed.split('|').map((cell) => cell.trim());
}

function isTableSeparatorRow(line: string): boolean {
  const trimmed = line.trim();
  if (!trimmed.includes('|')) return false;
  const cells = parseTableRow(trimmed);
  return cells.length > 0 && cells.every((c) => /^:?-{3,}:?$/.test(c));
}

function getColumnAlignments(separatorLine: string): Array<'left' | 'center' | 'right'> {
  return parseTableRow(separatorLine).map((cell) => {
    const starts = cell.startsWith(':');
    const ends = cell.endsWith(':');
    if (starts && ends) return 'center';
    if (ends) return 'right';
    return 'left';
  });
}

function TextBlock({ text }: { text: string }) {
  if (!text) return null;

  const lines = text.split('\n');
  const nodes: React.ReactNode[] = [];

  for (let i = 0; i < lines.length; i += 1) {
    const line = lines[i];
    const trimmed = line.trim();

    if (!trimmed) {
      nodes.push(<div key={`sp-${i}`} className="h-1" />);
      continue;
    }

    // Markdown Table block: header line + separator line
    if (trimmed.includes('|') && i + 1 < lines.length && isTableSeparatorRow(lines[i + 1])) {
      const headers = parseTableRow(line);
      const alignments = getColumnAlignments(lines[i + 1]);
      const rows: string[][] = [];
      let j = i + 2;
      while (j < lines.length && lines[j].trim().includes('|') && !isTableSeparatorRow(lines[j])) {
        rows.push(parseTableRow(lines[j]));
        j += 1;
      }

      nodes.push(
        <div
          key={`tbl-${i}`}
          className="my-3 overflow-x-auto rounded-xl border border-[#E2E2DB] dark:border-[#2A2D32] bg-[#FFFFFF] dark:bg-[#1A1C1F]"
        >
          <table className="w-full text-left text-xs sm:text-sm border-collapse">
            <thead className="bg-[#EFEFEA] dark:bg-[#22252A] border-b border-[#E2E2DB] dark:border-[#2A2D32]">
              <tr>
                {headers.map((head, colIdx) => (
                  <th
                    key={colIdx}
                    className={`px-3.5 py-2 font-semibold text-[#1C1D1F] dark:text-[#F2F2EF] ${
                      alignments[colIdx] === 'right'
                        ? 'text-right'
                        : alignments[colIdx] === 'center'
                        ? 'text-center'
                        : 'text-left'
                    }`}
                  >
                    {formatInline(head)}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E2E2DB] dark:divide-[#2A2D32]">
              {rows.map((row, rowIdx) => (
                <tr key={rowIdx} className="hover:bg-[#F7F7F4]/70 dark:hover:bg-[#202227]/70">
                  {headers.map((_, colIdx) => (
                    <td
                      key={colIdx}
                      className={`px-3.5 py-2 text-[#32343A] dark:text-[#D9DCE1] ${
                        alignments[colIdx] === 'right'
                          ? 'text-right tabular-nums'
                          : alignments[colIdx] === 'center'
                          ? 'text-center'
                          : 'text-left'
                      }`}
                    >
                      {formatInline(row[colIdx] ?? '')}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      );

      i = j - 1;
      continue;
    }

    // Horizontal Rule
    if (/^(-{3,}|\*{3,})$/.test(trimmed)) {
      nodes.push(<hr key={`hr-${i}`} className="my-3 border-[#E2E2DB] dark:border-[#2A2D32]" />);
      continue;
    }

    // Blockquote
    if (trimmed.startsWith('> ')) {
      const quoteLines: string[] = [trimmed.slice(2)];
      while (i + 1 < lines.length && lines[i + 1].trim().startsWith('> ')) {
        i += 1;
        quoteLines.push(lines[i].trim().slice(2));
      }
      nodes.push(
        <blockquote
          key={`bq-${i}`}
          className="my-2 rounded-xl bg-[#EFEFEA]/70 dark:bg-[#1E2023] border border-[#E2E2DB] dark:border-[#2A2D32] px-4 py-2.5 text-[#494B51] dark:text-[#B8BCC4] text-sm"
        >
          {quoteLines.map((ql, qIdx) => (
            <p key={qIdx} className="leading-relaxed">
              {formatInline(ql)}
            </p>
          ))}
        </blockquote>
      );
      continue;
    }

    // H1
    if (line.startsWith('# ')) {
      nodes.push(
        <h1
          key={`h1-${i}`}
          className="text-xl sm:text-2xl font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF] pt-3 pb-1"
        >
          {formatInline(line.slice(2))}
        </h1>
      );
      continue;
    }

    // H2
    if (line.startsWith('## ')) {
      nodes.push(
        <h2
          key={`h2-${i}`}
          className="text-lg sm:text-xl font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF] pt-2 pb-0.5"
        >
          {formatInline(line.slice(3))}
        </h2>
      );
      continue;
    }

    // H3
    if (line.startsWith('### ')) {
      nodes.push(
        <h3
          key={`h3-${i}`}
          className="text-base font-semibold text-[#1C1D1F] dark:text-[#F2F2EF] pt-1.5"
        >
          {formatInline(line.slice(4))}
        </h3>
      );
      continue;
    }

    // Unordered list item
    if (line.startsWith('- ') || line.startsWith('* ')) {
      nodes.push(
        <div key={`ul-${i}`} className="flex items-start space-x-2.5 pl-2">
          <span className="text-[#0F766E] dark:text-[#2DD4BF] select-none mt-0.5 text-sm">•</span>
          <span className="flex-1">{formatInline(line.slice(2))}</span>
        </div>
      );
      continue;
    }

    // Numbered list item
    const numMatch = line.match(/^(\d+)\.\s+(.*)$/);
    if (numMatch) {
      nodes.push(
        <div key={`ol-${i}`} className="flex items-start space-x-2.5 pl-2">
          <span className="font-mono text-xs text-[#5C5E64] dark:text-[#A1A5AC] select-none pt-1 tabular-nums">
            {numMatch[1]}.
          </span>
          <span className="flex-1">{formatInline(numMatch[2])}</span>
        </div>
      );
      continue;
    }

    // Regular paragraph
    nodes.push(
      <p key={`p-${i}`} className="leading-[1.7]">
        {formatInline(line)}
      </p>
    );
  }

  return <div className="space-y-2">{nodes}</div>;
}

function isSafeHttpUrl(rawUrl: string): boolean {
  try {
    const parsed = new URL(rawUrl);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

function formatInline(text: string): React.ReactNode {
  const tokens = text.split(/(`[^`]+`|\[[^\]]+\]\([^)]+\)|\*\*[^*]+\*\*|\*[^*]+\*)/g);

  return tokens.map((token, i) => {
    if (token.startsWith('`') && token.endsWith('`') && token.length > 2) {
      return (
        <code
          key={i}
          className="px-1.5 py-0.5 mx-0.5 rounded text-[12px] font-mono bg-[#EAEAE4] dark:bg-[#25282C] text-[#0F766E] dark:text-[#2DD4BF] border border-[#DEDED6] dark:border-[#32353B]"
        >
          {token.slice(1, -1)}
        </code>
      );
    }

    const linkMatch = token.match(/^\[([^\]]+)\]\(([^)]+)\)$/);
    if (linkMatch) {
      const [, label, href] = linkMatch;
      if (isSafeHttpUrl(href)) {
        return (
          <a
            key={i}
            href={href}
            target="_blank"
            rel="noopener noreferrer"
            className="text-[#0F766E] dark:text-[#2DD4BF] underline underline-offset-2 decoration-[#0F766E]/40 hover:decoration-[#0F766E] dark:hover:decoration-[#2DD4BF] font-medium"
          >
            {label}
          </a>
        );
      }
      return label;
    }

    if (token.startsWith('**') && token.endsWith('**') && token.length > 4) {
      return (
        <strong key={i} className="font-semibold text-[#1C1D1F] dark:text-[#F2F2EF]">
          {token.slice(2, -2)}
        </strong>
      );
    }

    if (token.startsWith('*') && token.endsWith('*') && token.length > 2) {
      return (
        <em key={i} className="italic">
          {token.slice(1, -1)}
        </em>
      );
    }

    return token;
  });
}

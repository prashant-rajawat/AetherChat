/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React from 'react';

interface BrandMarkProps {
  className?: string;
  size?: number;
}

/**
 * Original AetherChat geometric emblem:
 * Combines a crisp architectural chat frame with an open "A" apex and synthesis node.
 */
export function BrandMark({ className = '', size = 24 }: BrandMarkProps) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className={className}
    >
      <path
        d="M5.5 7.5C5.5 5.84315 6.84315 4.5 8.5 4.5H23.5C25.1569 4.5 26.5 5.84315 26.5 7.5V20.5C26.5 22.1569 25.1569 23.5 23.5 23.5H13.2L7.7 27.6C7.15 28.01 6.5 27.62 6.5 26.94V23.3C5.89 22.76 5.5 21.97 5.5 21.08V7.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <path
        d="M11.6 18.8L16 9.8L20.4 18.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <circle cx="16" cy="15.8" r="1.45" fill="currentColor" />
    </svg>
  );
}

interface BrandLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showWordmark?: boolean;
  className?: string;
}

export function BrandLogo({ size = 'md', showWordmark = true, className = '' }: BrandLogoProps) {
  const boxClasses =
    size === 'sm'
      ? 'h-7 w-7 rounded-lg'
      : size === 'lg'
      ? 'h-10 w-10 rounded-xl'
      : 'h-8 w-8 rounded-lg';

  const markSize = size === 'sm' ? 16 : size === 'lg' ? 22 : 18;
  const wordmarkSize =
    size === 'sm' ? 'text-sm' : size === 'lg' ? 'text-lg' : 'text-[15px]';

  return (
    <div className={`inline-flex items-center space-x-2.5 select-none ${className}`}>
      <div
        className={`${boxClasses} bg-[#0F766E]/10 dark:bg-[#2DD4BF]/12 border border-[#0F766E]/25 dark:border-[#2DD4BF]/25 text-[#0F766E] dark:text-[#2DD4BF] flex items-center justify-center shrink-0`}
      >
        <BrandMark size={markSize} />
      </div>
      {showWordmark && (
        <span className={`${wordmarkSize} font-semibold tracking-tight text-[#1C1D1F] dark:text-[#F2F2EF]`}>
          AetherChat
        </span>
      )}
    </div>
  );
}

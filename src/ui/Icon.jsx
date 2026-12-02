import React from 'react';
import PATHS from '../data/icons.json';

/** Prime's own icon set (App\Core\View\Icons — Lucide paths, ISC licence). Decorative unless labelled. */
export default function Icon({ name, size = 18, label, className = '' }) {
  const body = PATHS[name] ?? PATHS['circle'];
  return (
    <svg
      className={`icon ${className}`}
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden={label ? undefined : 'true'}
      role={label ? 'img' : undefined}
      aria-label={label}
      dangerouslySetInnerHTML={{ __html: body }}
    />
  );
}

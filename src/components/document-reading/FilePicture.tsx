import { cn } from '@/lib/utils';

/** A sheet of paper with a folded corner. Shows the user's own page once there is one. */
export function FilePicture({ picture, name, reading, className }: { picture?: string | null; name?: string; reading?: boolean; className?: string }) {
  const kind = name ? (/\.pdf$/i.test(name) ? 'PDF' : 'PHOTO') : null;
  return (
    <div className={cn('relative h-24 w-[74px] shrink-0', className)}>
      {picture ? (
        <div className="h-full w-full overflow-hidden rounded-[3px] border border-black/10 bg-white shadow-[0_2px_8px_rgba(0,0,0,0.12)]">
          { }
          <img src={picture} alt="" className="h-full w-full object-cover object-top" />
        </div>
      ) : (
        <svg viewBox="0 0 74 96" className="h-full w-full drop-shadow-[0_2px_4px_rgba(0,0,0,0.10)]" aria-hidden>
          <rect x="10" y="7" width="58" height="80" rx="3" fill="#DDF1E6" transform="rotate(6 39 47)" />
          <path d="M6 7a3 3 0 0 1 3-3h38l18 18v67a3 3 0 0 1-3 3H9a3 3 0 0 1-3-3Z" fill="#fff" stroke="#0B5D1E" strokeOpacity=".35" />
          <path d="M47 4v15a3 3 0 0 0 3 3h15Z" fill="#E6F4EC" stroke="#0B5D1E" strokeOpacity=".35" strokeLinejoin="round" />
          <rect x="14" y="16" width="20" height="5" rx="1" fill="#0B5D1E" fillOpacity=".75" />
          <g fill="#0B5D1E" fillOpacity=".16">
            <rect x="14" y="27" width="26" height="3" rx="1" />
            <rect x="14" y="34" width="18" height="3" rx="1" />
            <rect x="14" y="58" width="24" height="3" rx="1" />
            <rect x="14" y="65" width="28" height="3" rx="1" />
            <rect x="46" y="58" width="11" height="3" rx="1" />
            <rect x="46" y="65" width="11" height="3" rx="1" />
          </g>
          <rect x="14" y="45" width="43" height="7" rx="1" fill="#0B5D1E" fillOpacity=".10" />
          <rect x="38" y="76" width="19" height="6" rx="1" fill="#A3E635" />
        </svg>
      )}
      {reading ? (
        <span aria-hidden className="absolute inset-x-0 top-0 h-0.5 animate-[reading_1.6s_ease-in-out_infinite] bg-primary shadow-[0_0_10px_2px_rgba(11,93,30,0.45)]" />
      ) : null}
      {kind ? (
        <span className="absolute -bottom-1.5 left-1/2 -translate-x-1/2 rounded-[2px] bg-[#1D4ED8] px-1.5 py-0.5 text-[9px] font-semibold tracking-wide text-white">
          {kind}
        </span>
      ) : null}
    </div>
  );
}

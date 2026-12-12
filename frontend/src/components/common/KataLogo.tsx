import { Link } from 'react-router-dom';

interface KataLogoProps {
  size?: 'sm' | 'md' | 'lg';
  showTagline?: boolean;
  asLink?: boolean;
}

export default function KataLogo({ size = 'md', showTagline = false, asLink = true }: KataLogoProps) {
  const sizes = {
    sm: { box: 'h-8 w-8', text: 'text-lg', tag: 'text-[10px]' },
    md: { box: 'h-9 w-9', text: 'text-xl', tag: 'text-[11px]' },
    lg: { box: 'h-11 w-11', text: 'text-2xl', tag: 'text-xs' },
  };
  const s = sizes[size];

  const content = (
    <span className="inline-flex items-center gap-2.5 group select-none">
      <span
        className={`${s.box} rounded-xl bg-gradient-to-br from-blue-500 to-violet-600 p-[1.5px] shadow-kata-glow transition-transform duration-200 group-hover:scale-105`}
      >
        <span className="flex h-full w-full items-center justify-center rounded-[10.5px] bg-[#0A0F1E]">
          <svg viewBox="0 0 32 32" className="h-5 w-5" fill="none" aria-hidden="true">
            <path
              d="M9 7V25M9 16L19.5 7M13 13.5L21 25"
              stroke="#FFFFFF"
              strokeWidth="2.8"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <circle cx="23.5" cy="9.5" r="2.5" fill="#60A5FA" />
          </svg>
        </span>
      </span>
      <span className="flex flex-col leading-none">
        <span className={`${s.text} font-extrabold tracking-tight text-white`}>KATA</span>
        {showTagline && (
          <span className={`${s.tag} text-slate-400 font-medium tracking-wide mt-0.5`}>
            Discover Events. Book Experiences.
          </span>
        )}
      </span>
    </span>
  );

  if (!asLink) return content;

  return (
    <Link to="/" aria-label="KATA Home" className="inline-flex items-center">
      {content}
    </Link>
  );
}

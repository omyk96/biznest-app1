export function BizNestLogo({
  light = false,
  size = 'md',
}: {
  light?: boolean;
  size?: 'sm' | 'md' | 'lg';
}) {
  const iconSize = size === 'sm' ? 'w-7 h-7' : size === 'lg' ? 'w-10 h-10' : 'w-8 h-8';
  const textSize = size === 'sm' ? 'text-lg' : size === 'lg' ? 'text-2xl' : 'text-xl';

  return (
    <span className="inline-flex items-center gap-2.5 whitespace-nowrap shrink-0 select-none">
      <svg
        viewBox="0 0 36 36"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className={iconSize}
        aria-hidden="true"
      >
        <rect
          width="36"
          height="36"
          rx="9"
          fill={light ? '#FFFFFF' : '#0F172A'}
        />
        <path
          d="M9 15.5L18 9L27 15.5V26.5C27 27.0523 26.5523 27.5 26 27.5H10C9.44772 27.5 9 27.0523 9 26.5V15.5Z"
          stroke={light ? '#0F172A' : '#FFFFFF'}
          strokeWidth="2.1"
          strokeLinejoin="round"
        />
        <path
          d="M14.5 27.5V20.5C14.5 19.6716 15.1716 19 16 19H20C20.8284 19 21.5 19.6716 21.5 20.5V27.5"
          stroke={light ? '#1D4ED8' : '#60A5FA'}
          strokeWidth="2.1"
          strokeLinecap="round"
        />
      </svg>
      <span
        className={`font-display font-bold tracking-tight ${textSize} ${
          light ? 'text-white' : 'text-[#0F172A]'
        }`}
      >
        BizNest
      </span>
    </span>
  );
}

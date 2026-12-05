interface FairHarvestLogoProps {
  className?: string;
}

export function FairHarvestLogo({ className = 'h-8 w-8' }: FairHarvestLogoProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 40 40"
      fill="none"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="10" fill="#14532D" />
      <path
        d="M20 8C14.5 11.5 11.5 17 12.5 23.5C15.5 22.5 18.5 20.5 20 17.5C21.5 20.5 24.5 22.5 27.5 23.5C28.5 17 25.5 11.5 20 8Z"
        fill="#F59E0B"
      />
      <path
        d="M20 17.5V31"
        stroke="#FAF9F5"
        strokeWidth="2.4"
        strokeLinecap="round"
      />
      <path
        d="M14.5 27.5H25.5"
        stroke="#86EFAC"
        strokeWidth="2"
        strokeLinecap="round"
      />
      <circle cx="20" cy="13.5" r="1.5" fill="#14532D" />
    </svg>
  );
}

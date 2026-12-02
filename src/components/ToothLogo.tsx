interface ToothLogoProps {
  className?: string;
}

export function ToothLogo({ className = 'w-6 h-6' }: ToothLogoProps) {
  return (
    <svg
      viewBox="0 0 32 32"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <path
        d="M11.2 4.5C8.1 4.5 5.8 7 5.8 10.6C5.8 13.7 7.1 16.5 8 19.6C8.8 22.4 9.5 27.5 11.7 27.5C13.3 27.5 13.9 23.1 16 23.1C18.1 23.1 18.7 27.5 20.3 27.5C22.5 27.5 23.2 22.4 24 19.6C24.9 16.5 26.2 13.7 26.2 10.6C26.2 7 23.9 4.5 20.8 4.5C18.9 4.5 17.5 5.4 16 5.4C14.5 5.4 13.1 4.5 11.2 4.5Z"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M16 9.2V14.8M13.2 12H18.8"
        stroke="currentColor"
        strokeWidth="2"
        strokeLinecap="round"
      />
    </svg>
  );
}

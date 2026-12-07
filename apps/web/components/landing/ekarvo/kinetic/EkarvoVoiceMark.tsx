/** The Ekarvo identity used when the operating intelligence speaks. */
export function EkarvoVoiceMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 80 80"
      className={className}
      aria-hidden="true"
      fill="none"
    >
      <path fill="#0C2924" d="M0 0h80v80H0z" />
      <ellipse
        cx="40"
        cy="40"
        rx="32"
        ry="18"
        stroke="#86CDB6"
        strokeOpacity=".38"
        transform="rotate(-32 40 40)"
      />
      <ellipse
        cx="40"
        cy="40"
        rx="30"
        ry="19"
        stroke="#BCE4CC"
        strokeOpacity=".3"
        transform="rotate(32 40 40)"
      />
      <circle
        cx="40"
        cy="40"
        r="25"
        stroke="#9FE6C5"
        strokeOpacity=".34"
        strokeDasharray="2 4"
      />
      <circle cx="40" cy="40" r="18" fill="#173E34" stroke="#7EC4A9" />
      <path d="M33 31h16v4h-12v3h10v4H37v3h12v4H33z" fill="#A7F2D1" />
      <circle cx="65" cy="23" r="2.5" fill="#B1F3D5" />
      <circle cx="16" cy="55" r="1.6" fill="#E2BF8E" />
    </svg>
  );
}

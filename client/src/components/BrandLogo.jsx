// Reusable Sweety brand mark: rounded droplet with a subtle pulse line.
export default function BrandLogo({ variant = 'default', showTagline = false, markOnly = false }) {
  return (
    <div className={`sweety-logo sweety-logo-${variant}`}>
      <span className="sweety-logo-mark" aria-hidden="true">
        <svg
          width="24"
          height="24"
          viewBox="0 0 28 28"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M14 2.5C14 2.5 5.5 11.4 5.5 17.5C5.5 22.1944 9.30558 26 14 26C18.6944 26 22.5 22.1944 22.5 17.5C22.5 11.4 14 2.5 14 2.5Z"
            fill="currentColor"
            fillOpacity="0.18"
            stroke="currentColor"
            strokeWidth="2.1"
            strokeLinejoin="round"
          />
          <path
            d="M8.5 17.5H11.2L12.7 14.3L15.1 20.4L16.7 17.5H19.5"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </svg>
      </span>

      {!markOnly && (
        <span className="sweety-logo-text">
          <span className="sweety-logo-name">Sweety</span>
          {showTagline && (
            <span className="sweety-logo-tagline">Your daily glucose companion</span>
          )}
        </span>
      )}
    </div>
  );
}

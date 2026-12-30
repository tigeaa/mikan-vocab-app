/**
 * Launch screen showing ONLY the Google Play style Wavy Linear Progress Indicator.
 */
export function WavySplash() {
  return (
    <div
      className="fixed inset-0 bg-white flex items-center justify-center z-50"
      role="status"
      aria-label="読み込み中"
    >
      <div className="w-60 h-6 overflow-hidden relative flex items-center">
        {/* Subtle track line */}
        <div className="absolute inset-x-0 h-[4px] rounded-full bg-orange-100" />
        {/* Animated wavy orange bar */}
        <div className="relative w-full h-5 overflow-hidden">
          <div className="animate-wavy-sweep h-full w-3/4 overflow-hidden">
            <svg
              className="animate-wavy-slide h-full w-[240px]"
              viewBox="0 0 240 20"
              fill="none"
              xmlns="http://www.w3.org/2000/svg"
              aria-hidden="true"
            >
              <path
                d="M0 10 C6 3, 18 3, 24 10 C30 17, 42 17, 48 10 C54 3, 66 3, 72 10 C78 17, 90 17, 96 10 C102 3, 114 3, 120 10 C126 17, 138 17, 144 10 C150 3, 162 3, 168 10 C174 17, 186 17, 192 10 C198 3, 210 3, 216 10 C222 17, 234 17, 240 10"
                stroke="#FF7A00"
                strokeWidth="4.5"
                strokeLinecap="round"
              />
            </svg>
          </div>
        </div>
      </div>
    </div>
  );
}

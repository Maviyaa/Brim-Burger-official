/** Decorative BRIM character. Motion is supplied by the launcher's stylesheet. */
export function BrimmyMascot() {
  return (
    <svg className="brimmy-mascot" viewBox="0 0 120 140" fill="none" xmlns="http://www.w3.org/2000/svg" aria-hidden="true" focusable="false" stroke="#282820" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
      <ellipse cx="56" cy="133" rx="36" ry="3.5" fill="#282820" fillOpacity=".13" stroke="none" />

      <g className="brimmy-mascot-body">
        {/* Rubber-hose limbs and oversized canvas sneakers. */}
        <path d="m41 104-3 17m30-17 4 17" strokeWidth="5.5" />
        <path d="M31 119c4-3 9-2 12 1l4 8c1 2-1 4-4 4H21c-3 0-4-3-2-5l12-8Z" fill="#FFFCED" />
        <path d="M67 120c3-3 8-3 12 0l13 7c3 2 2 5-1 5H68c-3 0-4-2-3-4l2-8Z" fill="#FFFCED" />
        <path d="M19 128h28m19 0h27" strokeWidth="2" />
        <path d="m31 121 4 3m2-5 4 3m33-3-3 4m9-1-3 3" strokeWidth="1.8" />

        <path d="M26 79c-12 2-16 9-12 17" strokeWidth="5.5" />
        <path d="M14 91c-4-1-7 1-6 5l2 5c1 3 5 5 8 3l7-5c3-2 2-5 0-5l-3 1c3-4 0-7-3-5l-3 3-2-2Z" fill="#FFFCED" />
        <path d="m12 98 3 3m2-5 3 3" strokeWidth="1.7" />

        <g className="brimmy-mascot-wave">
          <path d="M86 80c11-1 17-8 17-20" strokeWidth="5.5" />
          <g transform="translate(-3 0)">
            <path d="M101 61c-5-4-5-10-6-14-1-3 2-5 4-3l2 4-3-13c-1-4 3-6 5-2l2 9V30c0-4 5-4 5 0v11l3-8c1-4 5-2 4 1l-3 11c4-3 7 0 4 3l-4 8c-3 6-8 8-13 5Z" fill="#FFFCED" />
            <path d="m102 49 1 6m4-7v6m4-5-1 5" strokeWidth="1.6" />
            <path d="m100 59 11 3-2 6-11-4 2-5Z" fill="#FFFCED" />
          </g>
        </g>

        {/* Bun, patty and irregular ingredients keep the silhouette recognisable. */}
        <path d="M23 94h65l-1 5c-2 10-14 13-31 13-18 0-30-4-32-13l-1-5Z" fill="#E9A13B" />
        <path d="M30 101c7 4 15 5 25 5" stroke="#FFD583" strokeWidth="3" />
        <path d="M25 82c12-3 19 1 31 0s21-3 31 0c6 1 7 11 1 14-5 3-14 1-21 2l-23-1c-8 1-16 1-21-2-5-3-4-11 2-13Z" fill="#634331" />
        <path d="m29 89 6 1m39-2 7 1" stroke="#9D6B46" strokeWidth="2" />
        <path d="m22 79 66 1-3 7-17-1-10 9-10-9-21 1-5-8Z" fill="#FFD269" />
        <path d="m20 72 12-2 13 3 14-3 14 2 14-2 6 6-8 6-10-3-10 4-12-4-12 3-9-4-10 2-5-4 3-4Z" fill="#929F50" />
        <path d="m29 75 6 1m35 0 8-1" stroke="#647238" strokeWidth="1.7" />
        <path d="M23 64c17-3 43-3 63 0l2 7c-18 4-46 3-67 0l2-7Z" fill="#D76D45" />
        <path d="M30 68h19" stroke="#F9AE70" strokeWidth="1.7" />

        <path d="M21 64c0-25 13-42 34-42 22 0 35 17 36 42 0 3-3 5-6 5H27c-4 0-6-2-6-5Z" fill="#F6BA50" />
        <path d="M28 45c4-11 11-17 21-19" stroke="#FFDA8A" strokeWidth="3.5" />
        <path d="m39 30 2-2m13 1 1-3m12 4 2 2m8 4 2 1" stroke="#FFF1BC" strokeWidth="2.6" />

        <g className="brimmy-mascot-eyes">
          <ellipse cx="43" cy="46.5" rx="8.2" ry="11.4" fill="#FFFCED" strokeWidth="2.1" />
          <ellipse cx="65" cy="45.5" rx="8.2" ry="11.4" fill="#FFFCED" strokeWidth="2.1" />
          <ellipse cx="45" cy="48.5" rx="3.5" ry="6.3" fill="#282820" stroke="none" />
          <ellipse cx="67" cy="47.5" rx="3.5" ry="6.3" fill="#282820" stroke="none" />
          <circle cx="46" cy="46" r="1.35" fill="#FFFDF1" stroke="none" />
          <circle cx="68" cy="45" r="1.35" fill="#FFFDF1" stroke="none" />
        </g>
        <path d="M47 60c4 5 10 5 15-1" strokeWidth="2.2" />
        <path d="m44 59 3 1m15-2 3 1" strokeWidth="1.7" />
        <ellipse cx="31" cy="57" rx="4" ry="2.2" fill="#E88A43" stroke="none" />
        <ellipse cx="78" cy="56" rx="4" ry="2.2" fill="#E88A43" stroke="none" />
      </g>
    </svg>
  );
}

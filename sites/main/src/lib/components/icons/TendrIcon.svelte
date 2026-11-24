<!-- tendr logo silhouette -->
<!-- traced from app/tendr-app/static/tendr.svg: sprout + mound + stone arrowhead, one colour, -->
<!-- with a negative-space cut around the mound and rope so the blade reads distinctly -->

<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="-24 150 242 242" {...$$props}>
  <defs>
    <mask id="tendr-blade-edge" maskUnits="userSpaceOnUse" x="-24" y="150" width="242" height="242">
      <rect x="-24" y="150" width="242" height="242" fill="white"/>
      <!-- black = cut away from the blade only -->
      <path d="M30,350 C30,300 170,300 170,350 C170,357 30,357 30,350 Z" fill="black" stroke="black" stroke-width="12"/>
      <rect x="184" y="339" width="20" height="36" rx="5" fill="black" stroke="black" stroke-width="10"/>
    </mask>
  </defs>
  <g fill="currentColor">
    <!-- sprout: stem + two leaves -->
    <g transform="translate(-32, -24) scale(0.4)">
      <path d="M345,884H315.41c-10.19,0-10.87-19.4-10.87-29.59-1.72-16.7,3.07-35.61,1.35-52.3-.81-7.82-8.13-13.42-8.93-21.23a18.86,18.86,0,0,1,5.4-13.05,18.4,18.4,0,0,1,13.05-5.4H345a18.46,18.46,0,0,1,18.46,18.45c0,.09-2.21,22-2.27,22.1-11.07,8.07-6.09,59.31-6.15,59.92C357.36,871.46,355.42,879.32,345,884Z"/>
      <path d="M307.46,623.24c23.33,57.31,15,114.86-18.65,128.55s-79.8-21.67-103.13-79S133.4,466.29,167,452.6,284.14,565.93,307.46,623.24Z"/>
      <path d="M469.5,695C438.19,743,390,766.92,361.9,748.55s-25.54-72.11,5.76-120S497.2,480,525.32,498.36,500.8,647.12,469.5,695Z"/>
    </g>
    <!-- soil mound -->
    <path d="M30,350 C30,300 170,300 170,350 C170,357 30,357 30,350 Z"/>
    <!-- arrowhead: near edge + face -->
    <g mask="url(#tendr-blade-edge)">
      <path d="M-14,352 Q8,363 36,370 Q54,370 74,378 Q94,376 114,383 Q136,380 160,387 Q176,389 177,381 Q179,374 186,371 L198,371 L198,352 L186,343 L100,345 Z"/>
      <path d="M-14,352 Q10,360 36,361 Q54,360 74,367 Q94,365 114,371 Q136,368 160,374 Q173,376 176,370 Q178,364 186,360 L198,360 L198,343 L186,343 Q178,340 176,335 Q173,330 160,331 Q136,333 100,336 Q40,341 -14,352 Z"/>
    </g>
    <!-- rope -->
    <rect x="184" y="339" width="20" height="36" rx="5"/>
  </g>
</svg>

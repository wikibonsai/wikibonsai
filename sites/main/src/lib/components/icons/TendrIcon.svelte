<!-- tendr logo silhouette -->
<!-- traced from app/tendr-app/static/tendr.svg: sprout + mound + spade, one colour, -->
<!-- with a negative-space cut along the blade's top edge so the spade reads distinctly -->

<svg xmlns="http://www.w3.org/2000/svg" width="1em" height="1em" viewBox="-20 188 276 276" {...$$props}>
  <defs>
    <mask id="tendr-blade-edge">
      <rect x="-20" y="188" width="276" height="276" fill="white"/>
      <!-- black = cut away; sit just above the blade's top edge so the gap is
           carved from the mound, leaving the blade itself whole -->
      <g transform="translate(-15, -18) scale(1.25)">
        <path d="M5,344 L150,334" fill="none" stroke="black" stroke-width="6" stroke-linecap="round"/>
      </g>
    </mask>
  </defs>
  <g fill="currentColor" mask="url(#tendr-blade-edge)">
    <!-- sprout: stem + two leaves -->
    <g transform="translate(-42, 36) scale(0.4)">
      <path d="M345,884H315.41c-10.19,0-10.87-19.4-10.87-29.59-1.72-16.7,3.07-35.61,1.35-52.3-.81-7.82-8.13-13.42-8.93-21.23a18.86,18.86,0,0,1,5.4-13.05,18.4,18.4,0,0,1,13.05-5.4H345a18.46,18.46,0,0,1,18.46,18.45c0,.09-2.21,22-2.27,22.1-11.07,8.07-6.09,59.31-6.15,59.92C357.36,871.46,355.42,879.32,345,884Z"/>
      <path d="M307.46,623.24c23.33,57.31,15,114.86-18.65,128.55s-79.8-21.67-103.13-79S133.4,466.29,167,452.6,284.14,565.93,307.46,623.24Z"/>
      <path d="M469.5,695C438.19,743,390,766.92,361.9,748.55s-25.54-72.11,5.76-120S497.2,480,525.32,498.36,500.8,647.12,469.5,695Z"/>
    </g>
    <!-- soil mound -->
    <path d="M20,412 C20,364 160,364 160,412 C160,415 20,415 20,412 Z"/>
    <!-- spade: handle, pommel, blade, crossguard -->
    <g transform="translate(-15, -18) scale(1.25)">
      <rect x="154" y="339" width="28" height="10" rx="4"/>
      <circle cx="196" cy="344" r="13"/>
      <path d="M5,347 L150,337 L150,352 L105,362 L5,347 Z"/>
      <path d="M146,344 L149,330 L155,328 L155,332 L153,344 L155,356 L155,360 L149,358 L146,344 Z"/>
    </g>
  </g>
</svg>

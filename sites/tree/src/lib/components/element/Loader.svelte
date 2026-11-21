<!-- sprout loader: the sprout icon's curved leaves, animated as a grow loop. the stem rises,
     the leaves unfurl from their stem joints (small left, then the tall right), a brief fade,
     then it regrows. each leaf sits 1.5 inward so its base crosses the stem column: only a V
     shows between the pair, and the stem top rises to y=19.5 to fill the crotch in the same
     green. transform-box: fill-box lets each path scale and rotate about its own joint. -->
<div id="loader" class="sprout-loader">
  <svg viewBox="0 0 32 32" width="100%" height="100%" xmlns="http://www.w3.org/2000/svg">
    <path class="stem" d="M15 19.5h2v10.5h-2z"/>
    <path class="leaf left" d="M16.5 20.5C16.5 14.2 12.9 10 6.5 10c0 6.3 3.6 10.5 10 10.5z"/>
    <path class="leaf right" d="M15.5 20.5c0-8.6 4.9-14.5 13-14.5 0 8.6-4.9 14.5-12 14.5z"/>
  </svg>
</div>

<style>
  .sprout-loader {
    width: 25px;
    height: 25px;
    position: fixed;
    top: 50%;
    left: 50%;
    transform: translate(-50%, -50%);
  }

  svg {
    display: block;
    animation: sproutCycle 2.2s linear infinite;
  }

  path {
    fill: var(--leaf, #31af31);
    transform-box: fill-box;
  }

  .stem {
    transform-origin: 50% 100%;
    animation: growStem 2.2s ease-out infinite;
  }

  /* each leaf pivots from its joint on the stem (the left leaf's bottom right corner, the
     right leaf's bottom left), the way a leaf opens */
  .leaf {
    animation-duration: 2.2s;
    animation-timing-function: ease-out;
    animation-iteration-count: infinite;
  }

  .leaf.left {
    transform-origin: 100% 100%;
    animation-name: unfurlLeft;
  }

  .leaf.right {
    transform-origin: 0% 100%;
    animation-name: unfurlRight;
  }

  @keyframes growStem {
    0%        { transform: scaleY(0.12); }
    38%, 100% { transform: scaleY(1); }
  }

  @keyframes unfurlLeft {
    0%, 26%   { transform: scale(0) rotate(25deg); }
    54%, 100% { transform: scale(1) rotate(0deg); }
  }

  @keyframes unfurlRight {
    0%, 44%   { transform: scale(0) rotate(-25deg); }
    76%, 100% { transform: scale(1) rotate(0deg); }
  }

  /* a fade at the cycle's end, so the reset reads as a fresh sprout */
  @keyframes sproutCycle {
    0%       { opacity: 0; }
    8%, 90%  { opacity: 1; }
    100%     { opacity: 0; }
  }
</style>

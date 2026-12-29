import { LandingGl } from './landing-gl';

// As on /lab/landing: preload the current theme's plate alone. It is the first paint, and the live
// scene takes over once it has drawn.
const preloadPlate = `(function(){var t=document.documentElement.classList.contains('dark')?'dark':'light';var l=document.createElement('link');l.rel='preload';l.as='image';l.href='/landing/'+t+'/plate.avif';l.fetchPriority='high';document.head.appendChild(l)})()`;

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: preloadPlate }} />
      <LandingGl />
    </>
  );
}

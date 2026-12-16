import { Landing } from './landing';

// The art renders only in the browser, once the theme is known, so the server HTML preloads no images.
// This script runs after next-themes has set the theme class and preloads that theme's plate alone,
// so it downloads alongside the page's JS instead of after hydration.
const preloadPlate = `(function(){var t=document.documentElement.classList.contains('dark')?'dark':'light';var l=document.createElement('link');l.rel='preload';l.as='image';l.href='/landing/'+t+'/plate.avif';l.fetchPriority='high';document.head.appendChild(l)})()`;

export default function Page() {
  return (
    <>
      <script dangerouslySetInnerHTML={{ __html: preloadPlate }} />
      <Landing />
    </>
  );
}

import { useLayoutEffect } from 'react';
import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import { SplitText } from 'gsap/SplitText';

gsap.registerPlugin(ScrollTrigger, SplitText);

/** Reveal only marked editorial sections; leave controls and page text untouched. */
export function useGsapPageMotion(containerRef, refreshKey) {
  useLayoutEffect(() => {
    const container = containerRef.current;
    if (!container || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;

    const splitInstances = [];
    const context = gsap.context(() => {
      gsap.utils.toArray('[data-split-reveal]', container).forEach((element) => {
        const split = SplitText.create(element, {
          type: 'lines,words',
          linesClass: 'split-line',
          wordsClass: 'split-word',
          tag: 'span',
          mask: 'lines',
          autoSplit: true,
          onSplit: (instance) => gsap.from(instance.words, {
            yPercent: 80,
            autoAlpha: 0,
            duration: 0.72,
            stagger: 0.045,
            ease: 'power3.out',
          }),
        });
        splitInstances.push(split);
      });

      gsap.utils.toArray('[data-reveal]', container).forEach((element, index) => {
        gsap.fromTo(element,
          { autoAlpha: 0, y: 20 },
          {
            autoAlpha: 1,
            y: 0,
            duration: 0.65,
            delay: Math.min(index % 4, 3) * 0.07,
            ease: 'power2.out',
            scrollTrigger: { trigger: element, start: 'top 91%', once: true },
          }
        );
      });
    }, container);

    return () => {
      splitInstances.forEach((split) => split.revert());
      context.revert();
    };
  }, [containerRef, refreshKey]);
}

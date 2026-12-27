import gsap from 'gsap';
import { ScrollTrigger } from 'gsap/ScrollTrigger';
import Lenis from 'lenis';

/**
 * Efek web sis_smk (lihat efek-web.md di root repo):
 * - Lenis smooth scroll global (sinkron ScrollTrigger)
 * - GSAP + ScrollTrigger: judul h1/h2 muncul per kata saat scroll
 * - Kartu masuk berurutan (stagger 40ms) saat masuk layar
 * - prefers-reduced-motion: gerakan besar diganti fade singkat
 * Animasi tidak mengubah logika, data, harga, atau hak akses.
 */
let lenis: Lenis | null = null;
let rafId = 0;

export function initMotionFx(): () => void {
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  gsap.registerPlugin(ScrollTrigger);

  if (!reduced && !lenis) {
    lenis = new Lenis({ duration: 1.05, smoothWheel: true });
    const raf = (time: number) => {
      lenis?.raf(time);
      rafId = requestAnimationFrame(raf);
    };
    rafId = requestAnimationFrame(raf);
    lenis.on('scroll', ScrollTrigger.update);
  }

  const ctx = gsap.context(() => {
    // Judul per kata (hanya judul teks polos, tanpa elemen interaktif)
    document.querySelectorAll<HTMLElement>('h1, h2').forEach((h) => {
      if (h.dataset.fxDone || h.querySelector('button, a, input, select')) return;
      const text = h.textContent?.trim() ?? '';
      if (!text || text.length > 90) return;
      h.dataset.fxDone = '1';
      h.setAttribute('aria-label', text);
      h.innerHTML = text
        .split(/\s+/)
        .map(
          (w) =>
            `<span class="fx-word" aria-hidden="true" style="display:inline-block;will-change:transform,opacity">${w}&nbsp;</span>`
        )
        .join('');
      gsap.fromTo(
        h.querySelectorAll('.fx-word'),
        reduced
          ? { opacity: 0 }
          : { opacity: 0, y: 18, rotateX: -35, transformOrigin: '50% 100%' },
        {
          opacity: 1,
          y: 0,
          rotateX: 0,
          duration: reduced ? 0.2 : 0.45,
          stagger: reduced ? 0 : 0.045,
          ease: 'power3.out',
          scrollTrigger: { trigger: h, start: 'top 92%', once: true },
        }
      );
    });

    // Kartu masuk berurutan
    const cards = document.querySelectorAll<HTMLElement>(
      'main .rounded-xl.border, section .rounded-xl.border'
    );
    cards.forEach((card, i) => {
      if (card.dataset.fxCard) return;
      card.dataset.fxCard = '1';
      gsap.fromTo(
        card,
        reduced ? { opacity: 0 } : { opacity: 0, y: 16 },
        {
          opacity: 1,
          y: 0,
          duration: reduced ? 0.2 : 0.4,
          delay: reduced ? 0 : Math.min(i % 8, 7) * 0.04,
          ease: 'power3.out',
          scrollTrigger: { trigger: card, start: 'top 94%', once: true },
          clearProps: 'transform',
        }
      );
    });
  });

  ScrollTrigger.refresh();
  return () => ctx.revert();
}

export function destroyMotionFx() {
  cancelAnimationFrame(rafId);
  lenis?.destroy();
  lenis = null;
}

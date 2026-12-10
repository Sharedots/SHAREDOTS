'use client';

import { useEffect } from 'react';

export default function SmoothScroll() {
  useEffect(() => {
    const html = document.documentElement;
    const prevScrollBehavior = html.style.scrollBehavior;
    html.style.scrollBehavior = 'smooth';

    const scrollToHash = (hash: string) => {
      if (!hash || hash.length <= 1) return false;
      const element = document.querySelector(hash);
      if (!element) return false;
      const top = element.getBoundingClientRect().top + window.scrollY - 80;
      window.scrollTo({ top: Math.max(0, top), behavior: 'smooth' });
      return true;
    };

    let hashTimer = 0;
    if (window.location.hash) {
      const initialHash = window.location.hash;
      hashTimer = window.setTimeout(() => {
        scrollToHash(initialHash);
      }, 90);
    }

    const handleAnchorClick = (e: MouseEvent) => {
      const target = (e.target as HTMLElement).closest('a');
      if (!target) return;

      const href = target.getAttribute('href');
      if (!href) return;

      let hash = '';
      if (href.startsWith('#') && href.length > 1) {
        hash = href;
      } else if (href.startsWith('/#') && window.location.pathname === '/') {
        hash = href.slice(1);
      }

      if (hash && scrollToHash(hash)) {
        e.preventDefault();
      }
    };

    document.addEventListener('click', handleAnchorClick);

    return () => {
      if (hashTimer) window.clearTimeout(hashTimer);
      document.removeEventListener('click', handleAnchorClick);
      html.style.scrollBehavior = prevScrollBehavior;
    };
  }, []);

  return null;
}

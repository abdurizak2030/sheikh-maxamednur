/**
 * PDF reader on the web. Desktop browsers show PDFs well in a frame; phone browsers do not (they offer a
 * download instead), so on phones the pages are drawn inside the app with PDF.js.
 */
import { createElement, useEffect, useState } from 'react';

import { Message } from './ui';
import { useI18n } from '@/lib/i18n';

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174';

const phone = () =>
  typeof navigator !== 'undefined' &&
  (/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent) || (navigator as { pdfViewerEnabled?: boolean }).pdfViewerEnabled === false);

const safeUrl = (uri: string) => {
  const local = __DEV__ && uri.startsWith('http://localhost:');
  return uri.startsWith('https://') || uri.startsWith('/') || local ? uri : '';
};

let loading: Promise<any> | null = null;
function loadPdfJs(): Promise<any> {
  const w = window as any;
  if (w.pdfjsLib) return Promise.resolve(w.pdfjsLib);
  loading ??= new Promise((resolve, reject) => {
    const s = document.createElement('script');
    s.src = `${PDFJS}/pdf.min.js`;
    s.crossOrigin = 'anonymous';
    s.onload = () => {
      w.pdfjsLib.GlobalWorkerOptions.workerSrc = `${PDFJS}/pdf.worker.min.js`;
      resolve(w.pdfjsLib);
    };
    s.onerror = () => { loading = null; reject(new Error('pdf.js')); };
    document.head.appendChild(s);
  });
  return loading;
}

/** Draws the document into the box, page by page as it scrolls; returns the clean-up. */
function drawPdf(root: HTMLDivElement, uri: string, page: number, onFail: () => void): () => void {
  let cancelled = false;
  let doc: any;
  let watch: IntersectionObserver | undefined;
  (async () => {
    const lib = await loadPdfJs();
    doc = await lib.getDocument({ url: uri }).promise;
    if (cancelled) return;
    const width = root.clientWidth || window.innerWidth;
    const ratio = Math.min(window.devicePixelRatio || 1, 2);
    const first = await doc.getPage(1);
    const base = first.getViewport({ scale: 1 });
    const scale = width / base.width;
    const drawn = new Set<number>();
    // One placeholder per page keeps scrolling smooth; a page is drawn when it comes near the screen.
    const slots: HTMLCanvasElement[] = [];
    for (let n = 1; n <= doc.numPages; n++) {
      const c = document.createElement('canvas');
      c.dataset.page = String(n);
      c.style.cssText = `display:block;width:100%;height:${base.height * scale}px;background:#fff;margin-bottom:6px`;
      root.appendChild(c);
      slots.push(c);
    }
    watch = new IntersectionObserver((entries) => {
      for (const e of entries) {
        const n = Number((e.target as HTMLCanvasElement).dataset.page);
        if (!e.isIntersecting || drawn.has(n)) continue;
        drawn.add(n);
        doc.getPage(n).then((p: any) => {
          const view = p.getViewport({ scale: scale * ratio });
          const c = e.target as HTMLCanvasElement;
          c.width = view.width;
          c.height = view.height;
          c.style.height = `${view.height / ratio}px`;
          return p.render({ canvasContext: c.getContext('2d'), viewport: view }).promise;
        }).catch(() => {});
      }
    }, { root, rootMargin: '800px 0px' });
    slots.forEach((c) => watch!.observe(c));
    const start = slots[Math.min(Math.max(page, 1), slots.length) - 1];
    if (start && page > 1) root.scrollTop = start.offsetTop;
  })().catch(() => !cancelled && onFail());
  return () => {
    cancelled = true;
    watch?.disconnect();
    doc?.destroy?.();
    root.replaceChildren();
  };
}

function PhoneReader({ uri, page }: { uri: string; page: number }) {
  const { t } = useI18n();
  const [root, setRoot] = useState<HTMLDivElement | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => (root ? drawPdf(root, uri, page, () => setFailed(true)) : undefined), [root, uri, page]);

  if (failed) return <Message text={t.error} />;
  return createElement('div', {
    ref: setRoot,
    style: { width: '100%', height: '100%', overflowY: 'auto', borderRadius: 12, background: '#e9e9e9', WebkitOverflowScrolling: 'touch' },
  });
}

export function PdfView({ uri, page = 1 }: { uri: string; page?: number }) {
  const url = safeUrl(uri);
  const [onPhone] = useState(phone);
  if (url && onPhone) return <PhoneReader uri={url} page={page} />;
  return createElement('iframe', {
    src: url ? `${url}#page=${page}` : 'about:blank',
    title: 'PDF',
    style: { width: '100%', height: '100%', border: 0, borderRadius: 12, background: '#fff' },
  });
}

import { useEffect, useRef, useState } from 'react';
import { Download } from 'lucide-react';
// Bản "legacy" của PDF.js để chạy được trên cả trình duyệt/điện thoại đời cũ hơn
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist/legacy/build/pdf.mjs';
import type { PDFDocumentProxy } from 'pdfjs-dist';
import workerUrl from 'pdfjs-dist/legacy/build/pdf.worker.min.mjs?url';
import { SITE_CONFIG } from '../data/projectData';

GlobalWorkerOptions.workerSrc = workerUrl;

interface PageLink {
  url: string;
  left: number;
  top: number;
  width: number;
  height: number;
}

/** Một trang PDF: chỉ vẽ khi người đọc cuộn tới gần */
function PdfPage({ doc, pageNumber }: { doc: PDFDocumentProxy; pageNumber: number }) {
  const boxRef = useRef<HTMLDivElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [visible, setVisible] = useState(false);
  const [links, setLinks] = useState<PageLink[]>([]);

  useEffect(() => {
    const observer = new IntersectionObserver(
      ([entry]) => {
        if (entry.isIntersecting) {
          setVisible(true);
          observer.disconnect();
        }
      },
      { rootMargin: '800px 0px' }
    );
    observer.observe(boxRef.current!);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    if (!visible) return;
    let cancelled = false;
    let renderTask: { cancel: () => void } | undefined;

    (async () => {
      const page = await doc.getPage(pageNumber);
      const annotations = await page.getAnnotations();
      if (cancelled) return;

      const base = page.getViewport({ scale: 1 });
      const pixelWidth = boxRef.current!.clientWidth * Math.min(window.devicePixelRatio || 1, 2);
      const viewport = page.getViewport({ scale: pixelWidth / base.width });
      const canvas = canvasRef.current!;
      canvas.width = Math.floor(viewport.width);
      canvas.height = Math.floor(viewport.height);

      setLinks(
        annotations
          .filter((a) => a.subtype === 'Link' && a.url)
          .map((a) => {
            const [x1, y1] = base.convertToViewportPoint(a.rect[0], a.rect[1]);
            const [x2, y2] = base.convertToViewportPoint(a.rect[2], a.rect[3]);
            return {
              url: a.url as string,
              left: (Math.min(x1, x2) / base.width) * 100,
              top: (Math.min(y1, y2) / base.height) * 100,
              width: (Math.abs(x2 - x1) / base.width) * 100,
              height: (Math.abs(y2 - y1) / base.height) * 100,
            };
          })
      );

      const task = page.render({ canvas, viewport });
      renderTask = task;
      await task.promise;
    })().catch((error) => {
      if (!cancelled) console.error(error);
    });

    return () => {
      cancelled = true;
      renderTask?.cancel();
    };
  }, [visible, doc, pageNumber]);

  return (
    <div ref={boxRef} className="relative w-full bg-white shadow-md aspect-[210/297]">
      <canvas
        ref={canvasRef}
        className="block w-full h-full"
        role="img"
        aria-label={`Trang ${pageNumber} của cuốn báo cáo`}
      />
      {links.map((link, index) => (
        <a
          key={index}
          href={link.url}
          target="_blank"
          rel="noreferrer"
          aria-label={link.url}
          className="absolute"
          style={{
            left: `${link.left}%`,
            top: `${link.top}%`,
            width: `${link.width}%`,
            height: `${link.height}%`,
          }}
        />
      ))}
    </div>
  );
}

export default function ReportViewerPage() {
  const [doc, setDoc] = useState<PDFDocumentProxy | null>(null);
  const [failed, setFailed] = useState(false);

  useEffect(() => {
    let cancelled = false;
    const loadingTask = getDocument({ url: SITE_CONFIG.reportPdfUrl });
    loadingTask.promise.then(
      (loaded) => {
        if (!cancelled) setDoc(loaded);
      },
      (error) => {
        if (cancelled) return;
        console.error(error);
        setFailed(true);
      }
    );
    return () => {
      cancelled = true;
      loadingTask.destroy();
    };
  }, []);

  return (
    <main className="page-wrap py-8 md:py-10">
      <div className="max-w-[900px] mx-auto flex flex-col gap-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div>
            <h1 className="t-head text-[var(--ink)]">Cuốn báo cáo PDF</h1>
            {doc && <p className="t-small text-[var(--muted)] tabular">{doc.numPages} trang</p>}
          </div>
          <a
            href={SITE_CONFIG.reportPdfUrl}
            download="Cuốn báo cáo cuối kỳ – Nhóm 06 – Thùng rác AI.pdf"
            className="btn-surface"
          >
            <Download size={16} />
            <span>Tải PDF báo cáo</span>
          </a>
        </div>

        {failed && (
          <p role="alert" className="t-body text-[var(--body)]">
            Không mở được cuốn báo cáo. Hãy tải lại trang hoặc dùng nút “Tải PDF báo cáo”.
          </p>
        )}
        {!doc && !failed && (
          <p role="status" className="t-body text-[var(--muted)]">
            Đang mở cuốn báo cáo…
          </p>
        )}
        {doc &&
          Array.from({ length: doc.numPages }, (_, i) => (
            <PdfPage key={i} doc={doc} pageNumber={i + 1} />
          ))}
      </div>
    </main>
  );
}

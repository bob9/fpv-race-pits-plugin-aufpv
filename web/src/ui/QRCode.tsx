import clsx from 'clsx';
import QR from 'qrcode';
import { useMemo } from 'react';
import { t } from '@/i18n';
import './QRCode.css';

export interface QRCodeProps {
  /** Text or URL to encode. */
  value: string;
  /** Rendered size in px (square). */
  size?: number;
  /** Accessible description, e.g. "QR code for the pilot app". */
  label?: string;
  /** Error correction: higher survives damage/logos, but is denser. */
  level?: 'L' | 'M' | 'Q' | 'H';
  /** Show the encoded text under the code. */
  caption?: boolean;
  className?: string;
}

/** Build an SVG path for the dark modules (one subpath per module run, compact). */
export function qrPath(value: string, level: QRCodeProps['level'] = 'M'): { path: string; size: number } {
  const { modules } = QR.create(value, { errorCorrectionLevel: level });
  const n = modules.size;
  let d = '';
  for (let y = 0; y < n; y++) {
    let x = 0;
    while (x < n) {
      if (modules.get(y, x)) {
        let run = 1;
        while (x + run < n && modules.get(y, x + run)) run++;
        d += `M${x} ${y}h${run}v1h-${run}z`;
        x += run;
      } else {
        x++;
      }
    }
  }
  return { path: d, size: n };
}

/**
 * QR code drawn as inline SVG. Always black on white with a quiet zone (whatever the theme) so
 * every phone camera can read it — set on a rounded white tile that sits well on dark themes.
 */
export function QRCode({ value, size = 160, label, level = 'M', caption, className }: QRCodeProps) {
  const qr = useMemo(() => {
    try {
      return qrPath(value, level);
    } catch {
      return null;
    }
  }, [value, level]);
  const quiet = 2;
  return (
    <figure className={clsx('ui-qr', className)} style={{ width: size }}>
      <div className="ui-qr__tile">
        {qr ? (
          <svg
            viewBox={`${-quiet} ${-quiet} ${qr.size + quiet * 2} ${qr.size + quiet * 2}`}
            width="100%"
            height="100%"
            role="img"
            aria-label={label ?? t('QR code for {value}', { value })}
            shapeRendering="crispEdges"
          >
            <path d={qr.path} className="ui-qr__modules" />
          </svg>
        ) : (
          <span className="ui-qr__error">{t('Can’t make a QR code for this text.')}</span>
        )}
      </div>
      {caption ? <figcaption className="ui-qr__caption">{value}</figcaption> : null}
    </figure>
  );
}

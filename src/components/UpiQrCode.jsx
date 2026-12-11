import React, { memo, useEffect, useRef, useState } from 'react';
import QRCode from 'qrcode';

const UpiQrCode = memo(
  ({ upiId, payeeName = 'School', amount = '', note = 'School Fee', size = 160 }) => {
    const [dataUrl, setDataUrl] = useState('');
    const hasGeneratedRef = useRef(false);

    const cleanUpi = (upiId || '').trim();
    const cleanPayee = (payeeName || 'School').trim();
    const cleanNote = (note || '').trim();
    const parsedAmt = parseFloat(amount);
    const formattedAmt = !isNaN(parsedAmt) && parsedAmt > 0 ? parsedAmt.toFixed(2) : '';

    useEffect(() => {
      if (!cleanUpi) {
        setDataUrl('');
        hasGeneratedRef.current = false;
        return;
      }

      let cancelled = false;
      const generate = () => {
        const params = new URLSearchParams({
          pa: cleanUpi,
          pn: cleanPayee || 'School',
          cu: 'INR',
        });
        if (formattedAmt) {
          params.set('am', formattedAmt);
        }
        if (cleanNote) {
          params.set('tn', cleanNote);
        }

        const upiUri = `upi://pay?${params.toString()}`;
        QRCode.toDataURL(upiUri, {
          width: size,
          margin: 1,
          color: { dark: '#0f172a', light: '#ffffff' },
        })
          .then((url) => {
            if (!cancelled) {
              hasGeneratedRef.current = true;
              setDataUrl(url);
            }
          })
          .catch(() => {
            if (!cancelled) setDataUrl('');
          });
      };

      // Generate immediately on initial mount; debounce while the user is typing
      if (!hasGeneratedRef.current) {
        generate();
        return () => {
          cancelled = true;
        };
      }

      const timer = setTimeout(generate, 500);
      return () => {
        cancelled = true;
        clearTimeout(timer);
      };
    }, [cleanUpi, cleanPayee, formattedAmt, cleanNote, size]);

    if (!dataUrl) {
      return (
        <div
          style={{ width: size, height: size }}
          className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs mx-auto"
        />
      );
    }

    return (
      <img
        src={dataUrl}
        alt={`UPI QR for ${cleanUpi}`}
        width={size}
        height={size}
        style={{ width: size, height: size }}
        className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs mx-auto block"
      />
    );
  }
);

UpiQrCode.displayName = 'UpiQrCode';

export default UpiQrCode;

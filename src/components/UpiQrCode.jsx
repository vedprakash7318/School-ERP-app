import React, { useEffect, useState } from 'react';
import QRCode from 'qrcode';

const UpiQrCode = ({ upiId, payeeName = 'School', amount = '', note = 'School Fee', size = 160 }) => {
  const [dataUrl, setDataUrl] = useState('');

  useEffect(() => {
    if (!upiId) {
      setDataUrl('');
      return;
    }

    const params = new URLSearchParams({
      pa: upiId.trim(),
      pn: (payeeName || 'School').trim(),
      cu: 'INR',
    });
    const parsedAmt = parseFloat(amount);
    if (!isNaN(parsedAmt) && parsedAmt > 0) {
      params.set('am', parsedAmt.toFixed(2));
    }
    if (note) {
      params.set('tn', note.trim());
    }

    const upiUri = `upi://pay?${params.toString()}`;
    QRCode.toDataURL(upiUri, {
      width: size,
      margin: 1,
      color: { dark: '#0f172a', light: '#ffffff' },
    })
      .then((url) => setDataUrl(url))
      .catch(() => setDataUrl(''));
  }, [upiId, payeeName, amount, note, size]);

  if (!dataUrl) return null;

  return (
    <img
      src={dataUrl}
      alt={`UPI QR for ${upiId}`}
      width={size}
      height={size}
      className="rounded-xl border border-slate-200 bg-white p-1.5 shadow-2xs mx-auto"
    />
  );
};

export default UpiQrCode;

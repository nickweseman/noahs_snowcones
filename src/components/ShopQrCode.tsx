import QRCode from 'qrcode';

export const SHOP_URL = 'https://snowcones.nickweseman.com';
export const SHOP_DISPLAY_URL = 'snowcones.nickweseman.com';

const QUIET_ZONE = 4;

export interface QrMatrixData {
  size: number;
  viewBoxSize: number;
  pathData: string;
}

export function buildQrMatrix(url: string = SHOP_URL): QrMatrixData {
  const qr = QRCode.create(url, { errorCorrectionLevel: 'M' });
  const size = qr.modules.size;
  const parts: string[] = [];

  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      if (qr.modules.get(row, col)) {
        const x = col + QUIET_ZONE;
        const y = row + QUIET_ZONE;
        parts.push(`M${x} ${y}h1v1h-1z`);
      }
    }
  }

  return {
    size,
    viewBoxSize: size + QUIET_ZONE * 2,
    pathData: parts.join(''),
  };
}

const SHOP_QR_MATRIX = buildQrMatrix(SHOP_URL);

interface ShopQrCodeProps {
  size?: number;
  className?: string;
}

export function ShopQrCode({ size = 180, className = '' }: ShopQrCodeProps) {
  return (
    <div className={`qr-frame ${className}`}>
      <svg
        width={size}
        height={size}
        viewBox={`0 0 ${SHOP_QR_MATRIX.viewBoxSize} ${SHOP_QR_MATRIX.viewBoxSize}`}
        shapeRendering="crispEdges"
        role="img"
        aria-label={`QR code for ${SHOP_DISPLAY_URL}`}
      >
        <rect
          width={SHOP_QR_MATRIX.viewBoxSize}
          height={SHOP_QR_MATRIX.viewBoxSize}
          fill="#ffffff"
        />
        <path d={SHOP_QR_MATRIX.pathData} fill="#000000" />
      </svg>
    </div>
  );
}

export async function downloadFigure(preview: SVGSVGElement, format: 'svg' | 'png',
  width: number, height: number, mm: number) {
  const svg = preview.cloneNode(true) as SVGSVGElement;
  const print = format === 'svg' && mm > 0;
  svg.setAttribute('width', print ? mm + 'mm' : String(width));
  svg.setAttribute('height', print ? (mm * svg.viewBox.baseVal.height / svg.viewBox.baseVal.width).toFixed(4) + 'mm' : String(height));
  const source = new XMLSerializer().serializeToString(svg);
  let file = new Blob([source], { type: 'image/svg+xml;charset=utf-8' });
  if (format === 'png') {
    const image = new Image();
    const url = URL.createObjectURL(file);
    try {
      image.src = url;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = width;
      canvas.height = height;
      const ctx = canvas.getContext('2d');
      if (!ctx) throw new Error('Canvas unavailable');
      ctx.drawImage(image, 0, 0, width, height);
      file = await new Promise<Blob>((resolve, reject) =>
        canvas.toBlob(blob => blob ? resolve(blob) : reject(new Error('PNG encoding failed'))));
    } finally {
      URL.revokeObjectURL(url);
    }
  }
  const link = document.createElement('a');
  link.href = URL.createObjectURL(file);
  link.download = 'optical-setup.' + format;
  document.body.append(link);
  link.click();
  link.remove();
  setTimeout(() => URL.revokeObjectURL(link.href), 30000);
}

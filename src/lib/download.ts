const downloadBlob = (blob: Blob, filename: string) => {
  const url = URL.createObjectURL(blob);
  const anchor = document.createElement("a");
  anchor.href = url;
  anchor.download = filename;
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  URL.revokeObjectURL(url);
};

export const downloadText = (content: string, filename: string, type = "text/plain") =>
  downloadBlob(new Blob([content], { type }), filename);

export const downloadCanvas = (canvas: HTMLCanvasElement, filename: string) => {
  canvas.toBlob((blob) => {
    if (blob) downloadBlob(blob, filename);
  }, "image/png");
};

export const copyShareUrl = async (state: string) => {
  const url = new URL(window.location.href);
  url.hash = state;
  await navigator.clipboard.writeText(url.toString());
  return url.toString();
};

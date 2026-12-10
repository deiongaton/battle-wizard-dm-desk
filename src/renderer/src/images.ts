export async function downscaleCreatureImage(file: File): Promise<string> {
  if (!/^image\/(png|jpeg|jpg|webp)$/i.test(file.type)) {
    throw new Error('Use a PNG, JPEG, or WebP image.');
  }
  const bitmap = await createImageBitmap(file);
  const max = 1024;
  const scale = Math.min(1, max / Math.max(bitmap.width, bitmap.height));
  const width = Math.max(1, Math.round(bitmap.width * scale));
  const height = Math.max(1, Math.round(bitmap.height * scale));
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const context = canvas.getContext('2d');
  if (!context) {
    bitmap.close();
    throw new Error('Could not read that image.');
  }
  context.drawImage(bitmap, 0, 0, width, height);
  bitmap.close();
  const webp = canvas.toDataURL('image/webp', 0.82);
  const data = webp.startsWith('data:image/webp') ? webp : canvas.toDataURL('image/jpeg', 0.82);
  if (data.length > 750_000) throw new Error('That image is still too large after resizing. Try a smaller picture.');
  return data;
}

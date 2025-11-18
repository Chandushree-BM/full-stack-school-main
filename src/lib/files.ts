import fs from 'fs';
import path from 'path';

export type SavedFileInfo = {
  url: string;
  fileName: string;
  fileSize?: number;
  mimeType?: string;
};

export async function savePdfToLocal(file: File, subfolder = 'uploads'): Promise<SavedFileInfo> {
  const arrayBuffer = await file.arrayBuffer();
  const buffer = Buffer.from(arrayBuffer);

  const uploadsDir = path.join(process.cwd(), 'public', subfolder);
  if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir, { recursive: true });

  const safeName = `${Date.now()}_${(file.name || 'submission').replace(/[^a-zA-Z0-9_.-]/g, '_')}`;
  const filePath = path.join(uploadsDir, safeName);
  fs.writeFileSync(filePath, buffer);

  return {
    url: `/${subfolder}/${safeName}`,
    fileName: safeName,
    fileSize: buffer.length,
    mimeType: file.type || 'application/pdf',
  };
}

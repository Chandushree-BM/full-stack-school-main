import { mdToPdf } from 'md-to-pdf';
import { dirname, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));

const input = resolve(__dirname, '..', 'docs', 'Project-Report-Full-Stack-School.md');
const output = resolve(__dirname, '..', 'docs', 'Project-Report-Full-Stack-School.pdf');
const config = resolve(__dirname, '..', 'docs', 'md-to-pdf.json');

try {
  const pdf = await mdToPdf({ path: input }, { configFile: config });
  if (pdf.content) {
    const fs = await import('node:fs/promises');
    await fs.writeFile(output, pdf.content);
    console.log('PDF generated at:', output);
  } else {
    console.error('Failed to generate PDF: no content returned');
    process.exit(1);
  }
} catch (err) {
  console.error('Error generating PDF:', err);
  process.exit(1);
}

import sharp from 'sharp';
import { readdir, writeFile } from 'fs/promises';
import path from 'path';

const SRC = 'assets/img-src';   // full-resolution plates, not shipped
const dir = 'public/img';     // generated responsive set
// source plates only: <name>.jpg with no width suffix
const files = (await readdir(SRC)).filter(
  (f) => f.endsWith('.jpg') && !/-\d+\.jpg$/.test(f)
);
const WIDTHS = [640, 960, 1400, 2000];
const manifest = {};   // name -> widths actually written

/* warm neutral grade: shift red up, blue down a touch (matrix keeps real colour,
   unlike .tint() which desaturates to a monochrome duotone). */
const WARM = [
  [1.035, 0.012, 0.0],
  [0.004, 1.0, 0.0],
  [0.0, 0.006, 0.955],
];

for (const f of files) {
  const base = f.replace('.jpg', '');
  const src = path.join(SRC, f);
  const meta = await sharp(src).metadata();
  const outWidths = WIDTHS.filter((w) => w <= meta.width);
  if (!outWidths.length) outWidths.push(meta.width);

  manifest[base] = outWidths;
  for (const w of outWidths) {
    const pipe = sharp(src)
      .resize({ width: w, withoutEnlargement: true })
      .modulate({ saturation: 0.9, brightness: 1.02 })
      .recomb(WARM)
      .sharpen({ sigma: 0.6 });

    await pipe.clone().avif({ quality: 60, effort: 5 }).toFile(path.join(dir, `${base}-${w}.avif`));
    await pipe.clone().webp({ quality: 80 }).toFile(path.join(dir, `${base}-${w}.webp`));
    await pipe.clone().jpeg({ quality: 82, mozjpeg: true, progressive: true }).toFile(path.join(dir, `${base}-${w}.jpg`));
  }

  await sharp(src)
    .resize({ width: 420, withoutEnlargement: true })
    .modulate({ saturation: 0.9 })
    .recomb(WARM)
    .webp({ quality: 74 })
    .toFile(path.join(dir, `${base}-420.webp`));

  console.log('.', base, outWidths.join(','));
}

/* Picture.astro reads this so it never advertises a variant that was not
   generated (a narrower source yields fewer widths) */
await writeFile('src/data/image-manifest.json', JSON.stringify(manifest, null, 2) + '\n');
console.log('manifest:', Object.keys(manifest).length, 'plates');

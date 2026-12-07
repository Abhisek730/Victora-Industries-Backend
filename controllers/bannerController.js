import PageBanner, { BANNER_PAGES, BANNER_KEYS } from '../models/PageBanner.js';
import { destroyAsset } from '../config/cloudinary.js';

const isUrl = (v) => typeof v === 'string' && /^https?:\/\//.test(v);
const toBool = (v) => v === true || v === 'true' || v === '1' || v === 'on';

const publicShape = (b) => ({
  page: b.page,
  video: b.video || '',
  image: b.image || '',
  showVideo: b.showVideo !== false,
  updatedAt: b.updatedAt,
});

/* ---------- Public (website) ---------- */

// GET /api/banners  -> every page that has a custom banner
export async function listPublic(_req, res) {
  const docs = await PageBanner.find().lean();
  res.json(docs.map(publicShape));
}

// GET /api/banners/:page  -> one page (empty fields = keep the website default)
export async function getPublic(req, res) {
  if (!BANNER_KEYS.includes(req.params.page)) return res.status(404).json({ message: 'Unknown page' });
  const doc = await PageBanner.findOne({ page: req.params.page }).lean();
  res.json(publicShape(doc || { page: req.params.page }));
}

/* ---------- Admin ---------- */

// GET /api/banners/all  -> all editable pages, with their saved banner (if any)
export async function listAdmin(_req, res) {
  const docs = await PageBanner.find().lean();
  const byPage = Object.fromEntries(docs.map((d) => [d.page, d]));
  res.json(
    BANNER_PAGES.map((p) => ({
      ...p,
      video: byPage[p.page]?.video || '',
      videoPublicId: byPage[p.page]?.videoPublicId || '',
      image: byPage[p.page]?.image || '',
      imagePublicId: byPage[p.page]?.imagePublicId || '',
      showVideo: byPage[p.page]?.showVideo !== false,
      updatedAt: byPage[p.page]?.updatedAt || null,
    }))
  );
}

/**
 * PUT /api/banners/:page
 * Body (JSON, all optional):
 *   video, videoPublicId   new Cloudinary video ('' = back to the website default)
 *   image, imagePublicId   new Cloudinary image ('' = back to the website default)
 *   showVideo              false = show only the image
 */
export async function update(req, res) {
  const { page } = req.params;
  if (!BANNER_KEYS.includes(page)) return res.status(404).json({ message: 'Unknown page' });
  const body = req.body || {};

  let doc = await PageBanner.findOne({ page });
  if (!doc) doc = new PageBanner({ page });

  if (body.video !== undefined && body.video !== doc.video) {
    if (body.video !== '' && !isUrl(body.video)) return res.status(400).json({ message: 'Invalid video URL' });
    await destroyAsset(doc.videoPublicId, 'video');
    doc.video = body.video;
    doc.videoPublicId = body.video ? body.videoPublicId || '' : '';
  }
  if (body.image !== undefined && body.image !== doc.image) {
    if (body.image !== '' && !isUrl(body.image)) return res.status(400).json({ message: 'Invalid image URL' });
    await destroyAsset(doc.imagePublicId, 'image');
    doc.image = body.image;
    doc.imagePublicId = body.image ? body.imagePublicId || '' : '';
  }
  if (body.showVideo !== undefined) doc.showVideo = toBool(body.showVideo);

  await doc.save();
  const info = BANNER_PAGES.find((p) => p.page === page);
  res.json({ ...info, ...doc.toObject() });
}

/**
 * DELETE /api/banners/:page
 * Removes the custom video + image (also from Cloudinary) – the page goes back to its website default files.
 */
export async function remove(req, res) {
  const { page } = req.params;
  if (!BANNER_KEYS.includes(page)) return res.status(404).json({ message: 'Unknown page' });
  const doc = await PageBanner.findOne({ page });
  if (doc) {
    await destroyAsset(doc.videoPublicId, 'video');
    await destroyAsset(doc.imagePublicId, 'image');
    await doc.deleteOne();
  }
  const info = BANNER_PAGES.find((p) => p.page === page);
  res.json({ ...info, video: '', videoPublicId: '', image: '', imagePublicId: '', showVideo: true, updatedAt: null });
}

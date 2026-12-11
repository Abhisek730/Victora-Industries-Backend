import HeroSlide from '../models/HeroSlide.js';
import { destroyAsset } from '../config/cloudinary.js';

const toBool = (v) => v === true || v === 'true' || v === '1' || v === 'on';
const isUrl = (v) => typeof v === 'string' && /^https?:\/\//.test(v);

// Button links end up in an <a href> on the website: only allow http(s), mailto/tel, #anchors and
// relative paths – never javascript:, data: etc.
const isSafeLink = (v) => {
  const link = String(v || '').trim();
  if (!link) return true;
  if (/^(https?:\/\/|mailto:|tel:|#|\/(?!\/)|\.\.?\/)/i.test(link)) return true;
  // plain relative paths like "press-shop.html" (no scheme)
  return !/^[a-z][a-z0-9+.-]*:/i.test(link) && !link.startsWith('//');
};

/*
 * Body (JSON) sent by the admin panel after it uploaded the files to Cloudinary:
 * {
 *   tag, title, highlight, description,
 *   primaryButton: { text, link }, secondaryButton: { text, link },
 *   video, videoPublicId,        // secure_url + public_id from Cloudinary (or only video = external URL)
 *   poster, posterPublicId,      // optional; poster: '' removes it
 *   isActive, order
 * }
 */
function readBody(body) {
  const data = {};
  ['tag', 'title', 'highlight', 'description'].forEach((k) => {
    if (body[k] !== undefined) data[k] = String(body[k]);
  });
  ['primaryButton', 'secondaryButton'].forEach((k) => {
    if (body[k] !== undefined) {
      const link = String(body[k]?.link || '').trim();
      if (!isSafeLink(link)) {
        const err = new Error(`Invalid link for ${k}: use http(s)://, #section or a page path`);
        err.status = 400;
        throw err;
      }
      data[k] = { text: String(body[k]?.text || ''), link };
    }
  });
  if (body.isActive !== undefined) data.isActive = toBool(body.isActive);
  if (body.order !== undefined && body.order !== '') data.order = Number(body.order);
  return data;
}

// GET /api/hero          (public - website)  -> active slides only
export async function listPublic(_req, res) {
  const slides = await HeroSlide.find({ isActive: true })
    .sort({ order: 1, createdAt: 1 })
    .select('-videoPublicId -posterPublicId');
  res.json(slides);
}

// GET /api/hero/all      (admin) -> every slide
export async function listAll(_req, res) {
  res.json(await HeroSlide.find().sort({ order: 1, createdAt: 1 }));
}

// GET /api/hero/:id
export async function getOne(req, res) {
  const slide = await HeroSlide.findById(req.params.id);
  if (!slide) return res.status(404).json({ message: 'Slide not found' });
  res.json(slide);
}

// POST /api/hero
export async function create(req, res) {
  const data = readBody(req.body);
  if (!data.title?.trim()) return res.status(400).json({ message: 'Title is required' });
  if (!isUrl(req.body.video)) return res.status(400).json({ message: 'Please upload a video or give a video URL' });

  data.video = req.body.video;
  data.videoPublicId = req.body.videoPublicId || '';
  if (isUrl(req.body.poster)) {
    data.poster = req.body.poster;
    data.posterPublicId = req.body.posterPublicId || '';
  }
  if (data.order === undefined) {
    const last = await HeroSlide.findOne().sort({ order: -1 });
    data.order = last ? last.order + 1 : 0;
  }

  res.status(201).json(await HeroSlide.create(data));
}

// PUT /api/hero/:id
export async function update(req, res) {
  const slide = await HeroSlide.findById(req.params.id);
  if (!slide) return res.status(404).json({ message: 'Slide not found' });

  Object.assign(slide, readBody(req.body));

  // Video replaced -> delete the old one from Cloudinary (unless another slide still uses it)
  if (isUrl(req.body.video) && req.body.video !== slide.video) {
    const shared =
      slide.videoPublicId && (await HeroSlide.exists({ _id: { $ne: slide._id }, videoPublicId: slide.videoPublicId }));
    if (!shared) await destroyAsset(slide.videoPublicId, 'video');
    slide.video = req.body.video;
    slide.videoPublicId = req.body.videoPublicId || '';
  }

  // Poster replaced or removed ('' = remove)
  if (req.body.poster !== undefined && req.body.poster !== slide.poster) {
    await destroyAsset(slide.posterPublicId, 'image');
    slide.poster = isUrl(req.body.poster) ? req.body.poster : '';
    slide.posterPublicId = slide.poster ? req.body.posterPublicId || '' : '';
  }

  await slide.save();
  res.json(slide);
}

// PATCH /api/hero/:id/toggle
export async function toggle(req, res) {
  const slide = await HeroSlide.findById(req.params.id);
  if (!slide) return res.status(404).json({ message: 'Slide not found' });
  slide.isActive = !slide.isActive;
  await slide.save();
  res.json(slide);
}

// PUT /api/hero/reorder   body: { ids: [id1, id2, ...] }
export async function reorder(req, res) {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ message: 'ids must be an array' });
  await HeroSlide.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { order: i } } })));
  res.json(await HeroSlide.find().sort({ order: 1, createdAt: 1 }));
}

// DELETE /api/hero/:id
export async function remove(req, res) {
  const slide = await HeroSlide.findByIdAndDelete(req.params.id);
  if (!slide) return res.status(404).json({ message: 'Slide not found' });
  // Seed slides share one video – only delete it when no other slide still uses it
  if (slide.videoPublicId && !(await HeroSlide.exists({ videoPublicId: slide.videoPublicId }))) {
    await destroyAsset(slide.videoPublicId, 'video');
  }
  await destroyAsset(slide.posterPublicId, 'image');
  res.json({ message: 'Slide deleted' });
}

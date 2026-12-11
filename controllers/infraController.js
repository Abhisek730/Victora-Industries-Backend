import InfraCard, { INFRA_ICONS } from '../models/InfraCard.js';
import InfraSection from '../models/InfraSection.js';
import { destroyAsset } from '../config/cloudinary.js';

const toBool = (v) => v === true || v === 'true' || v === '1' || v === 'on';
const isUrl = (v) => typeof v === 'string' && /^https?:\/\//.test(v);
const isSafeLink = (v) => {
  const link = String(v || '').trim();
  if (!link) return true;
  return !/^[a-z][a-z0-9+.-]*:/i.test(link) || /^(https?|mailto|tel):/i.test(link);
};

// Body (JSON): { name, link, icon, isActive, order, image, imagePublicId }
function readBody(body) {
  const data = {};
  ['name', 'link', 'icon'].forEach((k) => {
    if (body[k] !== undefined) data[k] = String(body[k]);
  });
  if (data.link !== undefined && (!isSafeLink(data.link) || data.link.trim().startsWith('//'))) {
    const err = new Error('Invalid link: use http(s)://, #section or a page path');
    err.status = 400;
    throw err;
  }
  if (body.isActive !== undefined) data.isActive = toBool(body.isActive);
  if (body.order !== undefined && body.order !== '') data.order = Number(body.order);
  return data;
}

/* ---------- Public (website) ---------- */

// GET /api/infrastructure  -> section texts + active cards
export async function getPublic(_req, res) {
  const [section, cards] = await Promise.all([
    InfraSection.getSingleton(),
    InfraCard.find({ isActive: true }).sort({ order: 1, createdAt: 1 }).select('-imagePublicId'),
  ]);
  res.json({ section, cards });
}

/* ---------- Section heading ---------- */

// GET /api/infrastructure/section
export async function getSection(_req, res) {
  res.json(await InfraSection.getSingleton());
}

// PUT /api/infrastructure/section
export async function updateSection(req, res) {
  const section = await InfraSection.getSingleton();
  ['label', 'title', 'subtitle'].forEach((k) => {
    if (req.body[k] !== undefined) section[k] = req.body[k];
  });
  await section.save();
  res.json(section);
}

/* ---------- Cards ---------- */

// GET /api/infrastructure/icons
export function listIcons(_req, res) {
  res.json(INFRA_ICONS);
}

// GET /api/infrastructure/cards  (admin) -> every card
export async function listCards(_req, res) {
  res.json(await InfraCard.find().sort({ order: 1, createdAt: 1 }));
}

// POST /api/infrastructure/cards
export async function createCard(req, res) {
  const data = readBody(req.body);
  if (!data.name?.trim()) return res.status(400).json({ message: 'Name is required' });
  if (!isUrl(req.body.image)) return res.status(400).json({ message: 'Image is required' });

  data.image = req.body.image;
  data.imagePublicId = req.body.imagePublicId || '';
  if (data.order === undefined) {
    const last = await InfraCard.findOne().sort({ order: -1 });
    data.order = last ? last.order + 1 : 0;
  }
  res.status(201).json(await InfraCard.create(data));
}

// PUT /api/infrastructure/cards/:id
export async function updateCard(req, res) {
  const card = await InfraCard.findById(req.params.id);
  if (!card) return res.status(404).json({ message: 'Card not found' });
  Object.assign(card, readBody(req.body));

  if (isUrl(req.body.image) && req.body.image !== card.image) {
    await destroyAsset(card.imagePublicId, 'image');
    card.image = req.body.image;
    card.imagePublicId = req.body.imagePublicId || '';
  }
  await card.save();
  res.json(card);
}

// PATCH /api/infrastructure/cards/:id/toggle
export async function toggleCard(req, res) {
  const card = await InfraCard.findById(req.params.id);
  if (!card) return res.status(404).json({ message: 'Card not found' });
  card.isActive = !card.isActive;
  await card.save();
  res.json(card);
}

// PUT /api/infrastructure/cards/reorder  body: { ids: [...] }
export async function reorderCards(req, res) {
  const { ids } = req.body;
  if (!Array.isArray(ids)) return res.status(400).json({ message: 'ids must be an array' });
  await InfraCard.bulkWrite(ids.map((id, i) => ({ updateOne: { filter: { _id: id }, update: { order: i } } })));
  res.json(await InfraCard.find().sort({ order: 1, createdAt: 1 }));
}

// DELETE /api/infrastructure/cards/:id
export async function removeCard(req, res) {
  const card = await InfraCard.findByIdAndDelete(req.params.id);
  if (!card) return res.status(404).json({ message: 'Card not found' });
  await destroyAsset(card.imagePublicId, 'image');
  res.json({ message: 'Card deleted' });
}

import mongoose from 'mongoose';

export const INFRA_ICONS = [
  'press',
  'weld',
  'flexible',
  'tool-design',
  'tool-room',
  'factory',
  'gear',
  'robot',
  'truck',
  'shield',
];

// One card in the "World-Class Infrastructure" section
const infraCardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true }, // e.g. "Press Shop"
    image: { type: String, required: true }, // Cloudinary secure_url
    imagePublicId: { type: String, default: '' }, // Cloudinary public_id
    link: { type: String, trim: true, default: '' }, // e.g. "press-shop.html"
    icon: { type: String, enum: INFRA_ICONS, default: 'factory' },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('InfraCard', infraCardSchema);

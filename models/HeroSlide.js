import mongoose from 'mongoose';

const buttonSchema = new mongoose.Schema(
  {
    text: { type: String, trim: true, default: '' },
    link: { type: String, trim: true, default: '' },
  },
  { _id: false }
);

// One slide of the home page hero slider (video + text panel)
const heroSlideSchema = new mongoose.Schema(
  {
    tag: { type: String, trim: true, default: '' }, // small uppercase line, e.g. "Industrial Automation Solutions"
    title: { type: String, required: true, trim: true }, // e.g. "Engineering Automation for a Stronger"
    highlight: { type: String, trim: true, default: '' }, // red word after the title, e.g. "Tomorrow"
    description: { type: String, trim: true, default: '' },

    video: { type: String, required: true }, // Cloudinary secure_url (or any external https URL)
    videoPublicId: { type: String, default: '' }, // Cloudinary public_id, empty for external URLs
    poster: { type: String, default: '' }, // optional image shown while the video loads
    posterPublicId: { type: String, default: '' },

    primaryButton: { type: buttonSchema, default: () => ({}) },
    secondaryButton: { type: buttonSchema, default: () => ({}) },
    order: { type: Number, default: 0 },
    isActive: { type: Boolean, default: true },
  },
  { timestamps: true }
);

export default mongoose.model('HeroSlide', heroSlideSchema);

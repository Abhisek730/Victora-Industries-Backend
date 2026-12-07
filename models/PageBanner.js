import mongoose from 'mongoose';

// Pages whose top banner (hero) can be changed from the admin panel.
// `page` is the HTML file name without .html; the website section carries data-page="<page>".
export const BANNER_PAGES = [
  { page: 'overview', name: 'Overview', group: 'Company' },
  { page: 'milestones', name: 'Milestones', group: 'Company' },
  { page: 'manufacturing-plants', name: 'Manufacturing Plants', group: 'Company' },
  { page: 'press-shop', name: 'Press Shop', group: 'Infrastructure' },
  { page: 'weld-shop', name: 'Weld Shop', group: 'Infrastructure' },
  { page: 'flexible-mfg', name: 'Flexible Manufacturing', group: 'Infrastructure' },
  { page: 'tool-design', name: 'Tool Design', group: 'Infrastructure' },
  { page: 'tool-room', name: 'Tool Room', group: 'Infrastructure' },
  { page: 'our-warehouse', name: 'Our Warehouse', group: 'Infrastructure' },
];
export const BANNER_KEYS = BANNER_PAGES.map((p) => p.page);

// Empty video / image = the website keeps its own default file for that page
const pageBannerSchema = new mongoose.Schema(
  {
    page: { type: String, required: true, unique: true, enum: BANNER_KEYS },
    video: { type: String, default: '' }, // Cloudinary secure_url
    videoPublicId: { type: String, default: '' },
    image: { type: String, default: '' }, // poster / background image
    imagePublicId: { type: String, default: '' },
    showVideo: { type: Boolean, default: true }, // false = show only the image
  },
  { timestamps: true }
);

export default mongoose.model('PageBanner', pageBannerSchema);

import { v2 as cloudinary } from 'cloudinary';

const { CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET } = process.env;

if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
  console.warn('⚠  Cloudinary keys are missing in .env – uploads will not work');
}

cloudinary.config({
  cloud_name: CLOUDINARY_CLOUD_NAME,
  api_key: CLOUDINARY_API_KEY,
  api_secret: CLOUDINARY_API_SECRET,
  secure: true,
});

// Root folder in the Cloudinary media library, e.g. "victora" -> victora/hero, victora/infrastructure
export const ROOT_FOLDER = (process.env.CLOUDINARY_FOLDER || 'victora').replace(/\/+$/, '');

// Sub-folders the admin panel is allowed to upload to, and what goes in each
export const UPLOAD_TARGETS = {
  hero: ['video', 'image'], // slide video + poster
  infrastructure: ['image'],
  banners: ['video', 'image'], // inner-page banner video + poster image
};

export const folderFor = (target) => `${ROOT_FOLDER}/${target}`;

/**
 * Deletes an asset from Cloudinary. Never throws (a missing file must not break a delete/update).
 * Only touches assets inside our own root folder.
 */
export async function destroyAsset(publicId, resourceType = 'image') {
  if (!publicId || !publicId.startsWith(`${ROOT_FOLDER}/`)) return;
  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: resourceType, invalidate: true });
  } catch (err) {
    console.warn(`Cloudinary delete failed for ${publicId}:`, err.message);
  }
}

export default cloudinary;

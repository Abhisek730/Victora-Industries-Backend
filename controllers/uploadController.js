import cloudinary, { UPLOAD_TARGETS, destroyAsset, folderFor, ROOT_FOLDER } from '../config/cloudinary.js';

/**
 * POST /api/upload/signature   body: { target: 'hero' | 'infrastructure', resourceType: 'image' | 'video' }
 *
 * The admin frontend uploads files straight to Cloudinary (so large videos never pass through this server).
 * This endpoint gives it a short-lived signature; the API secret never leaves the backend.
 */
export function getSignature(req, res) {
  const { target, resourceType = 'image' } = req.body || {};
  const allowed = UPLOAD_TARGETS[target];
  if (!allowed) return res.status(400).json({ message: 'Invalid upload target' });
  if (!allowed.includes(resourceType)) return res.status(400).json({ message: `${resourceType} is not allowed for ${target}` });

  const { cloud_name: cloudName, api_key: apiKey, api_secret: apiSecret } = cloudinary.config();
  if (!cloudName || !apiKey || !apiSecret) return res.status(500).json({ message: 'Cloudinary is not configured on the server' });

  const timestamp = Math.round(Date.now() / 1000);
  const folder = folderFor(target);
  // Every param signed here must be sent to Cloudinary exactly as-is
  const params = { timestamp, folder };
  const signature = cloudinary.utils.api_sign_request(params, apiSecret);

  res.json({ cloudName, apiKey, timestamp, folder, signature, resourceType });
}

/**
 * POST /api/upload/destroy   body: { publicId, resourceType }
 * Used by the frontend to clean up a file it uploaded when saving the slide/card then failed.
 */
export async function destroy(req, res) {
  const { publicId, resourceType = 'image' } = req.body || {};
  if (!publicId || !publicId.startsWith(`${ROOT_FOLDER}/`)) return res.status(400).json({ message: 'Invalid publicId' });
  if (!['image', 'video'].includes(resourceType)) return res.status(400).json({ message: 'Invalid resourceType' });
  await destroyAsset(publicId, resourceType);
  res.json({ message: 'Deleted' });
}

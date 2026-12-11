// Creates the admin account and fills the DB with the content that is on the website today.
// The current website video / images (seed/media) are uploaded to Cloudinary once.
//
// Run: npm run seed            -> creates admin + adds content only if collections are empty
//      npm run seed -- --fresh -> deletes hero slides / infra cards first, then adds them again
import 'dotenv/config';
import path from 'path';
import { fileURLToPath } from 'url';
import mongoose from 'mongoose';
import connectDB from '../config/db.js';
import cloudinary, { folderFor } from '../config/cloudinary.js';
import Admin from '../models/Admin.js';
import HeroSlide from '../models/HeroSlide.js';
import InfraCard from '../models/InfraCard.js';
import InfraSection from '../models/InfraSection.js';

const fresh = process.argv.includes('--fresh');
const MEDIA_DIR = path.join(path.dirname(fileURLToPath(import.meta.url)), 'media');

// Uploads a local seed file; a fixed public_id + overwrite means re-running never makes duplicates
async function uploadSeed(file, target, name, resourceType = 'image') {
  const res = await cloudinary.uploader.upload(path.join(MEDIA_DIR, file), {
    folder: folderFor(target),
    public_id: `seed-${name}`,
    overwrite: true,
    resource_type: resourceType,
  });
  console.log(`  uploaded ${file} -> ${res.secure_url}`);
  return { url: res.secure_url, publicId: res.public_id };
}

const heroTexts = [
  {
    tag: 'Industrial Automation Solutions',
    title: 'Engineering Automation for a Stronger',
    highlight: 'Tomorrow',
    description:
      'We design and deliver innovative automation solutions that help industries achieve higher productivity, precision and efficiency.',
  },
  {
    tag: 'Precision Manufacturing',
    title: 'Precision Built Into Every',
    highlight: 'Component',
    description:
      'Certified processes and advanced machinery deliver consistent quality for automotive and industrial leaders.',
  },
  {
    tag: 'Smart Factory Systems',
    title: 'Smarter Systems for Faster',
    highlight: 'Growth',
    description:
      'From robotic cells to complete production lines, we build turnkey systems that scale with your business.',
  },
];

const infraSeed = [
  { name: 'Press Shop', file: 'press-shop.jpg', link: 'press-shop.html', icon: 'press' },
  { name: 'Weld Shop', file: 'weld-shop.jpg', link: 'weld-shop.html', icon: 'weld' },
  { name: 'Flexible Manufacturing', file: 'flexible-mfg.jpg', link: 'flexible-mfg.html', icon: 'flexible' },
  { name: 'Tool Design', file: 'tool-design.jpg', link: 'tool-design.html', icon: 'tool-design' },
  { name: 'Tool Room', file: 'tool-room.jpg', link: 'tool-room.html', icon: 'tool-room' },
];

async function run() {
  await connectDB();

  // Admin
  const email = (process.env.ADMIN_EMAIL || 'admin@victoraindustries.com').toLowerCase();
  if (await Admin.exists({ email })) {
    console.log(`Admin already exists: ${email}`);
  } else {
    const password = process.env.ADMIN_PASSWORD;
    if (!password || password.length < 8) throw new Error('Set ADMIN_PASSWORD (min 8 characters) in .env');
    await Admin.create({
      name: process.env.ADMIN_NAME || 'Admin User',
      email,
      password,
    });
    console.log(`Admin created: ${email}`);
  }

  if (fresh) {
    await Promise.all([HeroSlide.deleteMany({}), InfraCard.deleteMany({}), InfraSection.deleteMany({})]);
    console.log('Old hero slides / infrastructure data removed');
  }

  if ((await HeroSlide.countDocuments()) === 0) {
    console.log('Uploading hero video to Cloudinary (may take a minute)…');
    const video = await uploadSeed('hero.mp4', 'hero', 'hero', 'video');
    await HeroSlide.insertMany(
      heroTexts.map((s, i) => ({
        ...s,
        video: video.url,
        videoPublicId: video.publicId, // the 3 slides share one video
        primaryButton: { text: 'Explore Our Solutions', link: '#infrastructure' },
        secondaryButton: { text: 'About Victora', link: '#about' },
        order: i,
        isActive: true,
      }))
    );
    console.log(`Hero slides added: ${heroTexts.length}`);
  }

  if ((await InfraCard.countDocuments()) === 0) {
    console.log('Uploading infrastructure images to Cloudinary…');
    const cards = [];
    for (const [i, c] of infraSeed.entries()) {
      // eslint-disable-next-line no-await-in-loop
      const img = await uploadSeed(c.file, 'infrastructure', c.file.replace(/\.\w+$/, ''));
      cards.push({ name: c.name, link: c.link, icon: c.icon, image: img.url, imagePublicId: img.publicId, order: i, isActive: true });
    }
    await InfraCard.insertMany(cards);
    console.log(`Infrastructure cards added: ${cards.length}`);
  }
  await InfraSection.getSingleton();

  await mongoose.disconnect();
  console.log('Seed finished');
}

run().catch(async (err) => {
  console.error(err.message || err);
  await mongoose.disconnect();
  process.exit(1);
});

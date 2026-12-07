import HeroSlide from '../models/HeroSlide.js';
import InfraCard from '../models/InfraCard.js';

// GET /api/dashboard/stats
export async function stats(_req, res) {
  const [heroTotal, heroActive, infraTotal, infraActive, recentHero, recentInfra] = await Promise.all([
    HeroSlide.countDocuments(),
    HeroSlide.countDocuments({ isActive: true }),
    InfraCard.countDocuments(),
    InfraCard.countDocuments({ isActive: true }),
    HeroSlide.find().sort({ updatedAt: -1 }).limit(5).lean(),
    InfraCard.find().sort({ updatedAt: -1 }).limit(5).lean(),
  ]);

  const recent = [
    ...recentHero.map((s) => ({
      id: s._id,
      type: 'hero',
      title: [s.title, s.highlight].filter(Boolean).join(' '),
      isActive: s.isActive,
      updatedAt: s.updatedAt,
      createdAt: s.createdAt,
    })),
    ...recentInfra.map((c) => ({
      id: c._id,
      type: 'infrastructure',
      title: c.name,
      thumb: c.image,
      isActive: c.isActive,
      updatedAt: c.updatedAt,
      createdAt: c.createdAt,
    })),
  ]
    .sort((a, b) => new Date(b.updatedAt) - new Date(a.updatedAt))
    .slice(0, 6);

  res.json({
    hero: { total: heroTotal, active: heroActive, inactive: heroTotal - heroActive },
    infrastructure: { total: infraTotal, active: infraActive, inactive: infraTotal - infraActive },
    recent,
  });
}

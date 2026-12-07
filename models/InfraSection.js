import mongoose from 'mongoose';

// Heading texts of the Infrastructure section (single document)
const infraSectionSchema = new mongoose.Schema(
  {
    label: { type: String, trim: true, default: 'Our Infrastructure' },
    title: { type: String, trim: true, default: 'World-Class Infrastructure' },
    subtitle: {
      type: String,
      trim: true,
      default: 'A state-of-the-art facility, skilled workforce and modern technology to deliver excellence.',
    },
  },
  { timestamps: true }
);

infraSectionSchema.statics.getSingleton = async function getSingleton() {
  let doc = await this.findOne();
  if (!doc) doc = await this.create({});
  return doc;
};

export default mongoose.model('InfraSection', infraSectionSchema);

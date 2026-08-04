require('dotenv').config();
const dns = require('dns');
try {
  dns.setServers(['8.8.8.8', '8.8.4.4']);
} catch (e) {
  console.warn('DNS override failed:', e.message);
}
const express = require('express');
const cors = require('cors');
const mongoose = require('mongoose');
const nodemailer = require('nodemailer');
const multer = require('multer');
const path = require('path');
const fs = require('fs');

// Ensure uploads directory exists
const uploadsDir = path.join(__dirname, 'uploads');
if (!fs.existsSync(uploadsDir)) fs.mkdirSync(uploadsDir);

// Multer storage config
const storage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, uploadsDir),
  filename: (req, file, cb) => cb(null, Date.now() + '-' + Math.round(Math.random() * 1E9) + path.extname(file.originalname))
});
const upload = multer({ storage });

const app = express();
app.use(cors());
app.use(express.json());
app.use('/uploads', express.static(uploadsDir));

// MongoDB
mongoose.connect(process.env.MONGO_URI)
  .then(() => { console.log('Connected to MongoDB successfully!'); initDefaults(); })
  .catch(err => console.error('MongoDB error:', err));

// Schemas
const EnquirySchema = new mongoose.Schema({
  name: String, email: String, phone: String,
  message: String, source: String,
  createdAt: { type: Date, default: Date.now }
});
const ProductSchema = new mongoose.Schema({
  name: String, cat: String, img: String,
  desc: String, benefits: [String], sizes: [String]
});
const ServiceSchema = new mongoose.Schema({
  title: String, description: String,
  img: { type: String, default: '' },
  icon: { type: String, default: 'leaf' },
  order: { type: Number, default: 0 }
});
const ShowcaseSchema = new mongoose.Schema({
  name: String, desc: String, img: String
});
const GallerySchema = new mongoose.Schema({
  title: String,
  desc: String,
  type: { type: String, enum: ['photo', 'video'], default: 'photo' },
  category: { type: String, enum: ['sourcing', 'factory', 'videos'], default: 'sourcing' },
  src: String
});
const ReviewSchema = new mongoose.Schema({
  n: String,
  r: String,
  t: String,
  rating: { type: Number, default: 5 },
  img: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});
const FaqSchema = new mongoose.Schema({
  q: String,
  a: String,
  order: { type: Number, default: 0 }
});

const Enquiry = mongoose.model('Enquiry', EnquirySchema);
const Product = mongoose.model('Product', ProductSchema);
const Service = mongoose.model('Service', ServiceSchema);
const Showcase = mongoose.model('Showcase', ShowcaseSchema);
const Gallery = mongoose.model('Gallery', GallerySchema);
const Review = mongoose.model('Review', ReviewSchema);
const Faq = mongoose.model('Faq', FaqSchema);

async function initDefaults() {
  const defaultProducts = [
    {
      name: 'Kachi Ghani Black Mustard Oil',
      cat: 'Black Mustard Oil',
      img: '/assets/product-mustard.jpg',
      desc: 'Traditionally cold-pressed from premium black mustard seeds.',
      benefits: ['100% Pure', 'Cold pressed', 'Heart friendly'],
      sizes: ['500 ml', '1 L', '2 L', '5 L']
    },
    {
      name: 'Premium Yellow Mustard Oil',
      cat: 'Yellow Mustard Oil',
      img: '/assets/product-mustard.jpg',
      desc: 'Cold-pressed from high-quality yellow mustard seeds.',
      benefits: ['Mild aroma', 'Cold pressed', 'High smoke point'],
      sizes: ['500 ml', '1 L', '2 L', '5 L']
    },
    {
      name: 'Premium Groundnut Oil',
      cat: 'Groundnut Oil',
      img: '/assets/product-coldpressed.jpg',
      desc: 'Extracted from high-quality groundnuts.',
      benefits: ['Vitamin E rich', 'Nutty flavour', 'No chemicals'],
      sizes: ['1 L', '2 L', '5 L', '15 L']
    },
    {
      name: 'Premium Sunflower Oil',
      cat: 'Sunflower Oil',
      img: '/assets/product-coldpressed.jpg',
      desc: 'Premium cold-pressed sunflower oil, light and healthy.',
      benefits: ['Light & Healthy', 'Rich in Vitamin E', 'Zero Cholesterol'],
      sizes: ['1 L', '2 L', '5 L', '15 L']
    },
    {
      name: 'Premium Til Oil',
      cat: 'Til Oil',
      img: '/assets/product-coldpressed.jpg',
      desc: 'Traditionally extracted cold-pressed til (sesame) oil.',
      benefits: ['100% Pure Sesame', 'Rich in antioxidants', 'Traditional flavor'],
      sizes: ['500 ml', '1 L', '2 L', '5 L']
    }
  ];

  for (const dp of defaultProducts) {
    const existing = await Product.findOne({ name: dp.name });
    if (existing) {
      if (existing.cat !== dp.cat) {
        existing.cat = dp.cat;
        await existing.save();
      }
    } else {
      await Product.create(dp);
    }
  }
  if (await Service.countDocuments() === 0) {
    await Service.create([
      { title: 'Origin & Extraction', description: 'Mustard oil can mean either the pressed oil used for cooking, or a pungent essential oil also known as volatile oil of mustard. The essential oil results from grinding mustard seed, mixing the grounds with water, and isolating the resulting volatile oil by distillation. It can also be produced by dry distillation of the seed. Pressed mustard oil is used as cooking oil in many cultures, and oil makes up about 30% of mustard seeds.', icon: 'leaf', order: 1 },
      { title: 'The Seed Varieties', description: 'It can be produced from black mustard (Brassica nigra), brown mustard (B. juncea), and white mustard (B. alba). Its pungent flavour is due to allyl isothiocyanate, a phytochemical of plants in the mustard family, Brassicaceae. At Brassica World we source only the finest grade-A seeds, hand-selected and tested for purity at every stage of the process.', icon: 'seed', order: 2 },
      { title: 'Nutrition Profile', description: 'Mustard oil has about 60% monounsaturated fatty acids (42% erucic acid and 12% oleic acid); it has about 21% polyunsaturated fats (6% the omega-3 alpha-linolenic acid and 15% the omega-6 linoleic acid), and about 12% saturated fats — making it one of the most balanced edible oils available for everyday cooking.', icon: 'heart', order: 3 }
    ]);
  }
  if (await Showcase.countDocuments() === 0) {
    await Showcase.create([
      { name: 'Kachi Ghani Mustard Oil', desc: 'Cold-pressed, unrefined goodness.', img: '/assets/product-mustard.jpg' },
      { name: 'Premium Refined Oil', desc: 'Light, neutral & versatile.', img: '/assets/product-refined.jpg' },
      { name: 'Everyday Cooking Oil', desc: 'Daily nourishment for every kitchen.', img: '/assets/product-cooking.jpg' },
      { name: 'Cold Pressed Reserve', desc: 'Artisan-pressed signature blend.', img: '/assets/product-coldpressed.jpg' }
    ]);
  }
  if (await Gallery.countDocuments() === 0) {
    await Gallery.create([
      {
        title: "Artisanal Seeds Selection",
        desc: "Grade-A Brassica seeds graded manually to select only rich oil-content specimens.",
        type: "photo",
        category: "sourcing",
        src: "/assets/gallery-seeds.png"
      },
      {
        title: "Cinematic Golden Flow",
        desc: "Unrefined mustard oil stream showing rich traditional consistency and golden tone.",
        type: "video",
        category: "videos",
        src: "/assets/video-oil-pour.mp4"
      },
      {
        title: "Purity Check Laboratory",
        desc: "Multi-stage molecular tests ensuring absolute safety compliance and low erucic levels.",
        type: "photo",
        category: "factory",
        src: "/assets/gallery-lab.png"
      },
      {
        title: "Brassica Nigra Fields",
        desc: "Sun-drenched yellow crop fields captured at prime bloom before manual harvest.",
        type: "video",
        category: "videos",
        src: "/assets/video-mustard-field.mp4"
      },
      {
        title: "Supply Chain Dispatch",
        desc: "Vigilant cold-chain container trucks dispatched from our headquarters to central regions.",
        type: "photo",
        category: "factory",
        src: "/assets/gallery-delivery.png"
      },
      {
        title: "Cold Press Processing Unit",
        desc: "Traditional wooden logs based kachi ghani machinery operating under certified conditions.",
        type: "photo",
        category: "factory",
        src: "/assets/factory.jpg"
      },
      {
        title: "Cold Pressed Extraction",
        desc: "Retaining key organic aroma elements during slow pressing for authentic taste.",
        type: "photo",
        category: "sourcing",
        src: "/assets/about-seeds.jpg"
      },
      {
        title: "Vast Farms Sourcing",
        desc: "Nurtured directly by hand at partnered agricultural sectors in Northern India.",
        type: "photo",
        category: "sourcing",
        src: "/assets/hero-mustard-field.jpg"
      }
    ]);
  }

  if (await Review.countDocuments() === 0) {
    await Review.create([
      {
        n: "Anjali Mehra",
        r: "Home Chef · Delhi",
        t: "The aroma of Brassica World kachi ghani transports me to my grandmother's kitchen. Pure, fragrant, unforgettable.",
        rating: 5,
        img: ""
      },
      {
        n: "Ramesh Iyer",
        r: "Retail Partner · Mumbai",
        t: "Customers ask for Brassica World by name. The consistency and quality has built genuine trust in our store.",
        rating: 5,
        img: ""
      },
      {
        n: "Dr. Priya Sharma",
        r: "Nutritionist · Bengaluru",
        t: "I recommend cold-pressed mustard oil to my clients — Brassica World is one of the few brands I trust completely.",
        rating: 5,
        img: ""
      }
    ]);
  }

  if (await Faq.countDocuments() === 0) {
    await Faq.create([
      { q: "Where are Brassica World oils available?", a: "Brassica World oils are available across leading retailers in India and online via our partner channels. Contact us for the nearest stockist.", order: 1 },
      { q: "Do you offer bulk and HoReCa pricing?", a: "Yes — we serve hotels, restaurants and caterers with dedicated bulk packs and pricing. Reach out via the form for a tailored quote.", order: 2 },
      { q: "Can I private-label oils under my own brand?", a: "Absolutely. Our private label service covers formulation, packaging design, regulatory compliance and end-to-end manufacturing.", order: 3 },
      { q: "Are your oils certified?", a: "All Brassica World oils are FSSAI approved and manufactured in ISO 22000 and GMP certified facilities.", order: 4 }
    ]);
  }
}

const transporter = nodemailer.createTransport({
  service: 'gmail',
  auth: { user: process.env.EMAIL_USER, pass: process.env.EMAIL_PASS }
});

// ─────────────────────────────────────────────────────────────────────────────
// ENQUIRY
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/enquiry', async (req, res) => {
  const { name, email, phone, message, source } = req.body;
  try {
    await Enquiry.create({ name, email, phone, message, source });

    const logoPath = path.join(__dirname, '../frontend/src/assets/logo.png');
    const now = new Date().toLocaleString('en-IN', { timeZone: 'Asia/Kolkata', dateStyle: 'long', timeStyle: 'short' });
    const displayName = (name && name !== 'Newsletter Subscriber' && name !== 'Newsletter') ? name.split(' ')[0] : '';
    const greetingText = displayName ? `Thank You, ${displayName}!` : 'Thank You!';

    // Admin HTML email
    const adminHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#EFEFEF;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 0;background:#EFEFEF;">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.09);">
  <tr><td style="background:#B71C1C;padding:22px 28px;text-align:center;">
    <img src="cid:brassica-logo" alt="Brassica World" width="70" style="display:block;margin:0 auto 12px;">
    <h1 style="color:#fff;margin:0;font-size:17px;font-weight:600;">New Enquiry Received</h1>
    <p style="color:rgba(255,255,255,0.72);margin:4px 0 0;font-size:12px;">${now} &nbsp;&middot;&nbsp; ${source}</p>
  </td></tr>
  <tr><td style="padding:24px 28px;">
    <table width="100%" cellpadding="0" cellspacing="0" style="border:1px solid #E5E5E5;border-radius:7px;overflow:hidden;font-size:13px;">
      <tr><td style="padding:11px 15px;background:#F7F7F7;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;font-size:11px;width:25%;border-right:1px solid #E5E5E5;border-bottom:1px solid #E5E5E5;">Name</td>
          <td style="padding:11px 15px;color:#111;font-weight:600;border-bottom:1px solid #E5E5E5;">${name}</td></tr>
      <tr><td style="padding:11px 15px;background:#F7F7F7;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;font-size:11px;border-right:1px solid #E5E5E5;border-bottom:1px solid #E5E5E5;">Email</td>
          <td style="padding:11px 15px;border-bottom:1px solid #E5E5E5;"><a href="mailto:${email}" style="color:#B71C1C;text-decoration:none;">${email}</a></td></tr>
      <tr><td style="padding:11px 15px;background:#F7F7F7;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;font-size:11px;border-right:1px solid #E5E5E5;border-bottom:1px solid #E5E5E5;">Phone</td>
          <td style="padding:11px 15px;color:#333;border-bottom:1px solid #E5E5E5;">${phone || '—'}</td></tr>
      <tr><td style="padding:11px 15px;background:#F7F7F7;color:#888;font-weight:700;text-transform:uppercase;letter-spacing:0.7px;font-size:11px;border-right:1px solid #E5E5E5;vertical-align:top;">Message</td>
          <td style="padding:11px 15px;color:#333;line-height:1.65;">${message}</td></tr>
    </table>
  </td></tr>
  <tr><td style="padding:0 28px 24px;text-align:center;">
    <a href="mailto:${email}" style="display:inline-block;background:#B71C1C;color:#fff;text-decoration:none;padding:10px 26px;border-radius:6px;font-size:13px;font-weight:600;">Reply to ${displayName || 'User'}</a>
  </td></tr>
  <tr><td style="padding:13px 28px;background:#F7F7F7;border-top:1px solid #E5E5E5;text-align:center;">
    <p style="color:#bbb;font-size:11px;margin:0;">Brassica World &nbsp;&middot;&nbsp; Admin Notification</p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;

    // User confirmation HTML email
    const userHtml = `<!DOCTYPE html>
<html><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"></head>
<body style="margin:0;padding:0;background:#EFEFEF;font-family:'Segoe UI',Helvetica,Arial,sans-serif;">
<table width="100%" cellpadding="0" cellspacing="0" style="padding:28px 0;background:#EFEFEF;">
<tr><td align="center">
<table width="560" cellpadding="0" cellspacing="0" style="background:#fff;border-radius:10px;overflow:hidden;box-shadow:0 2px 10px rgba(0,0,0,0.09);">
  <tr><td style="background:#B71C1C;padding:30px 28px;text-align:center;">
    <img src="cid:brassica-logo" alt="Brassica World" width="70" style="display:block;margin:0 auto 14px;">
    <h1 style="color:#fff;margin:0;font-size:20px;font-weight:700;">${greetingText}</h1>
    <p style="color:rgba(255,255,255,0.80);margin:8px 0 0;font-size:13px;line-height:1.6;">We have received your enquiry and<br>will get back to you shortly.</p>
  </td></tr>
  <tr><td style="height:3px;background:linear-gradient(90deg,#C8960C,#F0C040,#C8960C);"></td></tr>
  <tr><td style="padding:28px;">
    <p style="margin:0 0 18px;color:#444;font-size:13px;line-height:1.75;text-align:center;">Our team typically responds within <strong style="color:#B71C1C;">1 - 2 days</strong>.</p>
    <table width="100%" cellpadding="0" cellspacing="0" style="border-left:3px solid #B71C1C;background:#FBF7F7;border-radius:0 6px 6px 0;margin-bottom:24px;">
      <tr><td style="padding:14px 18px;">
        <p style="margin:0 0 5px;font-size:10px;font-weight:700;color:#B71C1C;text-transform:uppercase;letter-spacing:0.8px;">Your Message</p>
        <p style="margin:0;font-size:13px;color:#333;line-height:1.65;">${message}</p>
      </td></tr>
    </table>
    <table width="100%" cellpadding="0" cellspacing="0"><tr><td align="center">
      <a href="https://brassicaworld.com/" style="display:inline-block;background:#B71C1C;color:#fff;text-decoration:none;padding:11px 28px;border-radius:6px;font-size:13px;font-weight:600;">Visit Brassica World</a>
    </td></tr></table>
  </td></tr>
  <tr><td style="background:#F7F7F7;padding:14px 28px;border-top:1px solid #EAEAEA;text-align:center;">
    <p style="margin:0;color:#888;font-size:12px;">Questions? &nbsp;<a href="mailto:motovishindustries@gmail.com" style="color:#B71C1C;font-weight:600;text-decoration:none;">motovishindustries@gmail.com</a></p>
  </td></tr>
  <tr><td style="padding:14px 28px;text-align:center;">
    <p style="color:#ccc;font-size:11px;margin:0;">© 2026 Brassica World®</p>
  </td></tr>
</table>
</td></tr>
</table>
</body></html>`;

    const logoAttachment = [];
    if (fs.existsSync(logoPath)) {
      logoAttachment.push({ filename: 'logo.png', path: logoPath, cid: 'brassica-logo' });
    }

    transporter.sendMail({
      from: '"Brassica World" <motovishindustries@gmail.com>',
      to: 'motovishindustries@gmail.com',
      subject: `New Enquiry: ${name} — ${source}`,
      html: adminHtml,
      attachments: logoAttachment
    }).catch(err => console.error('Admin email error:', err));

    if (email) {
      transporter.sendMail({
        from: '"Brassica World" <motovishindustries@gmail.com>',
        to: email,
        subject: `Enquiry Received — Brassica World`,
        html: userHtml,
        attachments: logoAttachment
      }).catch(err => console.error('User email error:', err));
    }

    res.json({ success: true });
  } catch(e) {
    res.status(500).json({ error: e.message });
  }
});

// ─────────────────────────────────────────────────────────────────────────────
// IMAGE UPLOAD
// ─────────────────────────────────────────────────────────────────────────────
app.post('/api/upload', upload.single('image'), (req, res) => {
  if (!req.file) return res.status(400).json({ error: 'Please upload a file' });
  res.json({ success: true, url: `/uploads/${req.file.filename}` });
});

// ─────────────────────────────────────────────────────────────────────────────
// ENQUIRIES
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/enquiries', async (req, res) => {
  try {
    const rows = await Enquiry.find().sort({ createdAt: -1 });
    res.json(rows);
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// PRODUCTS
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/products', async (req, res) => {
  try {
    const rows = await Product.find();
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/products', async (req, res) => {
  try {
    await Product.create(req.body);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/products/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Product.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/products/:id', async (req, res) => {
  try {
    await Product.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// SERVICES
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/services', async (req, res) => {
  try {
    const rows = await Service.find().sort({ order: 1 });
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/services', async (req, res) => {
  try {
    const count = await Service.countDocuments();
    await Service.create({ ...req.body, order: count + 1 });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/services/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Service.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/services/:id', async (req, res) => {
  try {
    await Service.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// HOME SHOWCASE
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/showcase', async (req, res) => {
  try {
    const rows = await Showcase.find();
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/showcase', async (req, res) => {
  try {
    await Showcase.create(req.body);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/showcase/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Showcase.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/showcase/:id', async (req, res) => {
  try {
    await Showcase.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// GALLERY SHOWCASE
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/gallery', async (req, res) => {
  try {
    const rows = await Gallery.find();
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/gallery', async (req, res) => {
  try {
    await Gallery.create(req.body);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/gallery/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Gallery.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/gallery/:id', async (req, res) => {
  try {
    await Gallery.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// REVIEWS
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/reviews', async (req, res) => {
  try {
    const rows = await Review.find().sort({ createdAt: -1 });
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/reviews', async (req, res) => {
  try {
    await Review.create(req.body);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/reviews/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Review.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/reviews/:id', async (req, res) => {
  try {
    await Review.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

// ─────────────────────────────────────────────────────────────────────────────
// FAQS
// ─────────────────────────────────────────────────────────────────────────────
app.get('/api/faqs', async (req, res) => {
  try {
    const rows = await Faq.find().sort({ order: 1 });
    res.json(rows.map(r => ({ ...r._doc, id: r._id })));
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.post('/api/faqs', async (req, res) => {
  try {
    const count = await Faq.countDocuments();
    await Faq.create({ ...req.body, order: count + 1 });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.put('/api/faqs/:id', async (req, res) => {
  try {
    const { id, ...updateData } = req.body;
    await Faq.findByIdAndUpdate(req.params.id, { $set: updateData }, { returnDocument: 'after' });
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

app.delete('/api/faqs/:id', async (req, res) => {
  try {
    await Faq.findByIdAndDelete(req.params.id);
    res.json({ success: true });
  } catch(e) { res.status(500).json({ error: e.message }); }
});

const PORT = process.env.PORT || 5000;
app.listen(PORT, () => console.log(`Backend running on port ${PORT}`));

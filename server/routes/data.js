const router = require('express').Router();
const path = require('path');
const fs = require('fs');
const multer = require('multer');
const verifyToken = require('../middleware/auth');
const Animal = require('../models/Animal');
const VoiceMessage = require('../models/VoiceMessage');
const Prescription = require('../models/Prescription');
const Inventory = require('../models/Inventory');
const User = require('../models/User');

// Storage for voice message audio files
const voiceUploadDir = path.join(__dirname, '..', 'uploads', 'voice');
fs.mkdirSync(voiceUploadDir, { recursive: true });

const voiceStorage = multer.diskStorage({
  destination: (req, file, cb) => cb(null, voiceUploadDir),
  filename: (req, file, cb) => {
    const ext = path.extname(file.originalname) || '.webm';
    const name = `${Date.now()}-${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, name);
  }
});

const uploadVoice = multer({ storage: voiceStorage });

// ───────────── ANIMALS ─────────────
// GET /api/data/animals — farmer gets their animals, others get all
router.get('/animals', verifyToken, async (req, res) => {
  try {
    const filter = req.user.role === 'farmer' ? { farmerId: req.user.id } : {};
    const animals = await Animal.find(filter).populate('farmerId', 'name email');
    res.json(animals);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/data/animals — farmer adds a new animal
router.post('/animals', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'farmer') {
      return res.status(403).json({ message: 'Only farmers can add animals' });
    }
    const { type, age } = req.body;
    if (!type || !age) {
      return res.status(400).json({ message: 'Type and age are required' });
    }
    const animal = await Animal.create({
      type,
      age: parseInt(age, 10),
      farmerId: req.user.id
    });
    const populated = await animal.populate('farmerId', 'name email');
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});
// GET /api/data/voice-messages
router.get('/voice-messages', verifyToken, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'farmer') filter.farmerId = req.user.id;
    // vets can see all farmer messages (simplifies assignment/visibility)
    const msgs = await VoiceMessage.find(filter)
      .populate('farmerId', 'name email')
      .populate('vetId', 'name email')
      .populate('animalId', 'type age')
      .sort({ createdAt: -1 });
    res.json(msgs);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/data/voice-messages — farmer submits a text-only or client-side audio reference
router.post('/voice-messages', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'farmer')
      return res.status(403).json({ message: 'Only farmers can submit voice messages' });

    // Find first available vet
    const vet = await User.findOne({ role: 'vet' });
    if (!vet) return res.status(404).json({ message: 'No vet found' });

    const { text, animalId, audioPath } = req.body;
    if (!animalId) return res.status(400).json({ message: 'Animal selection is required' });
    if (!text && (!audioPath || audioPath === '/dummy-audio.mp3')) {
       return res.status(400).json({ message: 'Please provide either a text message or a voice message' });
    }

    // Ensure the selected animal belongs to this farmer
    const animal = await Animal.findOne({ _id: animalId, farmerId: req.user.id });
    if (!animal) return res.status(400).json({ message: 'Invalid animal selection' });

    const msg = await VoiceMessage.create({
      farmerId: req.user.id,
      vetId: vet._id,
      animalId,
      text,
      audioPath: audioPath || '/dummy-audio.mp3',
      status: 'Pending'
    });
    const populated = await msg.populate(['farmerId', 'vetId', 'animalId']);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/data/voice-messages/upload — farmer submits a real recorded audio file
router.post('/voice-messages/upload', verifyToken, uploadVoice.single('audio'), async (req, res) => {
  try {
    if (req.user.role !== 'farmer')
      return res.status(403).json({ message: 'Only farmers can submit voice messages' });

    // Find first available vet
    const vet = await User.findOne({ role: 'vet' });
    if (!vet) return res.status(404).json({ message: 'No vet found' });

    const { text, animalId } = req.body;
    if (!animalId) return res.status(400).json({ message: 'Animal selection is required' });
    const file = req.file;
    if (!file && !text) {
      return res.status(400).json({ message: 'Please provide either a text message or a voice message' });
    }

    // Ensure the selected animal belongs to this farmer
    const animal = await Animal.findOne({ _id: animalId, farmerId: req.user.id });
    if (!animal) return res.status(400).json({ message: 'Invalid animal selection' });

    const audioUrl = file
      ? `${req.protocol}://${req.get('host')}/uploads/voice/${file.filename}`
      : '/dummy-audio.mp3';

    const msg = await VoiceMessage.create({
      farmerId: req.user.id,
      vetId: vet._id,
      animalId,
      text,
      audioPath: audioUrl,
      status: 'Pending'
    });

    const populated = await msg.populate(['farmerId', 'vetId', 'animalId']);
    res.status(201).json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/data/voice-messages/:id/reply — vet replies to farmer
router.patch('/voice-messages/:id/reply', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'vet') {
      return res.status(403).json({ message: 'Only vets can reply' });
    }

    const { replyText } = req.body;
    if (!replyText || !replyText.trim()) {
      return res.status(400).json({ message: 'Reply text is required' });
    }

    const msg = await VoiceMessage.findById(req.params.id);
    if (!msg) return res.status(404).json({ message: 'Message not found' });

    msg.vetReplyText = replyText.trim();
    msg.repliedAt = new Date();
    msg.status = 'Reviewed';
    // ensure message is tied to the replying vet (helps display)
    msg.vetId = req.user.id;

    await msg.save();

    const populated = await msg.populate([
      { path: 'farmerId', select: 'name email' },
      { path: 'vetId', select: 'name email' },
      { path: 'animalId', select: 'type age' },
    ]);

    res.json(populated);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ───────────── PRESCRIPTIONS ─────────────
// GET /api/data/prescriptions
router.get('/prescriptions', verifyToken, async (req, res) => {
  try {
    let filter = {};
    if (req.user.role === 'farmer')  filter.farmerId       = req.user.id;
    if (req.user.role === 'vet')     filter.vetId          = req.user.id;
    if (req.user.role === 'medical') filter.medicalStoreId = req.user.id;
    // admin gets all

    const prescriptions = await Prescription.find(filter)
      .populate('farmerId', 'name email')
      .populate('vetId', 'name email')
      .populate('medicalStoreId', 'name email')
      .sort({ createdAt: -1 });
    res.json(prescriptions);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// POST /api/data/prescriptions — vet creates a prescription
router.post('/prescriptions', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'vet')
      return res.status(403).json({ message: 'Only vets can create prescriptions' });

    const { farmerId, medicalStoreId, animal, medicine, dosage, duration, safeMRL, labMRL, withdrawalDays } = req.body;

    // calculate risk
    const safe = parseFloat(safeMRL);
    const lab  = parseFloat(labMRL);
    let riskLevel = 'Safe';
    if (lab > safe) riskLevel = 'High';
    else if (lab === safe) riskLevel = 'Medium';

    const prescription = await Prescription.create({
      farmerId, vetId: req.user.id, medicalStoreId,
      animal, medicine, dosage, duration,
      safeMRL: safe, labMRL: lab, withdrawalDays: parseInt(withdrawalDays),
      riskLevel, status: 'SentToMedical'
    });

    const populated = await prescription.populate(['farmerId', 'vetId', 'medicalStoreId']);
    res.status(201).json(populated);
  } catch (err) {
    console.error(err);
    res.status(500).json({ message: 'Server error' });
  }
});

// PATCH /api/data/prescriptions/:id/dispense — medical store dispenses
router.patch('/prescriptions/:id/dispense', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'medical')
      return res.status(403).json({ message: 'Only medical stores can dispense' });

    const prescription = await Prescription.findById(req.params.id);
    if (!prescription) return res.status(404).json({ message: 'Prescription not found' });
    if (prescription.medicalStoreId.toString() !== req.user.id)
      return res.status(403).json({ message: 'Not your prescription' });

    prescription.status = 'Dispensed';
    await prescription.save();

    // Reduce inventory
    await Inventory.findOneAndUpdate(
      { medicalStoreId: req.user.id, medicine: prescription.medicine },
      { $inc: { stock: -1 } }
    );

    res.json(prescription);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ───────────── INVENTORY ─────────────
// GET /api/data/inventory
router.get('/inventory', verifyToken, async (req, res) => {
  try {
    const filter = req.user.role === 'medical' ? { medicalStoreId: req.user.id } : {};
    const inventory = await Inventory.find(filter).populate('medicalStoreId', 'name');
    res.json(inventory);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ───────────── USERS (for dropdowns) ─────────────
// GET /api/data/users?role=vet — get users by role
router.get('/users', verifyToken, async (req, res) => {
  try {
    const filter = req.query.role ? { role: req.query.role } : {};
    const users = await User.find(filter).select('-password');
    res.json(users);
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

// ───────────── ANALYTICS (admin only) ─────────────
router.get('/analytics', verifyToken, async (req, res) => {
  try {
    if (req.user.role !== 'admin')
      return res.status(403).json({ message: 'Admin only' });

    const [totalUsers, totalPrescriptions, prescriptionsByStatus, prescriptionsByRisk] = await Promise.all([
      User.countDocuments(),
      Prescription.countDocuments(),
      Prescription.aggregate([{ $group: { _id: '$status', count: { $sum: 1 } } }]),
      Prescription.aggregate([{ $group: { _id: '$riskLevel', count: { $sum: 1 } } }]),
    ]);

    const usersByRole = await User.aggregate([{ $group: { _id: '$role', count: { $sum: 1 } } }]);

    res.json({ totalUsers, totalPrescriptions, prescriptionsByStatus, prescriptionsByRisk, usersByRole });
  } catch (err) {
    res.status(500).json({ message: 'Server error' });
  }
});

module.exports = router;

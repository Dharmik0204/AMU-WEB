require('dotenv').config();
const mongoose = require('mongoose');
const User = require('./models/User');
const Animal = require('./models/Animal');
const VoiceMessage = require('./models/VoiceMessage');
const Prescription = require('./models/Prescription');
const Inventory = require('./models/Inventory');

const seed = async () => {
  try {
    await mongoose.connect(process.env.MONGO_URI);
    console.log('Connected to MongoDB');

    // Clear existing data
    await User.deleteMany({});
    await Animal.deleteMany({});
    await VoiceMessage.deleteMany({});
    await Prescription.deleteMany({});
    await Inventory.deleteMany({});
    console.log('Cleared existing data');

    // Create users (password hashing handled by pre-save hook)
    const farmer = await User.create({ name: 'Ramesh Yadav',     email: 'farmer@amu.in',  password: 'Farmer@123',  role: 'farmer',  region: 'Central' });
    const vet    = await User.create({ name: 'Dr. Shweta Gupta', email: 'vet@amu.in',     password: 'Vet@123',     role: 'vet',     region: 'Central' });
    const medical= await User.create({ name: 'Health Medical',   email: 'medical@amu.in', password: 'Medical@123', role: 'medical', region: 'Central' });
    const admin  = await User.create({ name: 'Admin',            email: 'admin@amu.in',   password: 'Admin@123',   role: 'admin',   region: 'All' });
    console.log('Created users');

    // Animals, voice messages, and prescriptions are no longer seeded by default.
    // They will be created via the user interface.

    // Create inventory
    await Inventory.create({ medicalStoreId: medical._id, medicine: 'Amoxicillin',      stock: 50 });
    await Inventory.create({ medicalStoreId: medical._id, medicine: 'Oxytetracycline',  stock: 20 });
    await Inventory.create({ medicalStoreId: medical._id, medicine: 'Penicillin',       stock: 15 });
    console.log('Created inventory');

    console.log('\n✅ Database seeded successfully!\n');
    console.log('═══════════════════════════════════════════');
    console.log('  LOGIN CREDENTIALS');
    console.log('═══════════════════════════════════════════');
    console.log('  Farmer   | farmer@amu.in  | Farmer@123');
    console.log('  Vet      | vet@amu.in     | Vet@123');
    console.log('  Medical  | medical@amu.in | Medical@123');
    console.log('  Admin    | admin@amu.in   | Admin@123');
    console.log('═══════════════════════════════════════════\n');

    await mongoose.disconnect();
    process.exit(0);
  } catch (err) {
    console.error('Seed error:', err);
    process.exit(1);
  }
};

seed();

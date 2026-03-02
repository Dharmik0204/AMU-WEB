const mongoose = require('mongoose');

const inventorySchema = new mongoose.Schema({
  medicalStoreId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  medicine:       { type: String, required: true },
  stock:          { type: Number, required: true, default: 0 }
}, { timestamps: true });

module.exports = mongoose.model('Inventory', inventorySchema);

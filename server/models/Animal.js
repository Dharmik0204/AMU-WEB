const mongoose = require('mongoose');

const animalSchema = new mongoose.Schema({
  type:     { type: String, required: true },
  age:      { type: Number, required: true },
  farmerId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true }
}, { timestamps: true });

module.exports = mongoose.model('Animal', animalSchema);

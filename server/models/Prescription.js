const mongoose = require('mongoose');

const prescriptionSchema = new mongoose.Schema({
  farmerId:      { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vetId:         { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  medicalStoreId:{ type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  animal:        { type: String, required: true },
  medicine:      { type: String, required: true },
  dosage:        { type: String, required: true },
  duration:      { type: String, required: true },
  safeMRL:       { type: Number, required: true },
  labMRL:        { type: Number, required: true },
  withdrawalDays:{ type: Number, required: true },
  riskLevel:     { type: String, enum: ['Safe', 'Medium', 'High'], required: true },
  status:        { type: String, enum: ['Pending', 'SentToMedical', 'Dispensed', 'Cleared'], default: 'SentToMedical' }
}, { timestamps: true });

module.exports = mongoose.model('Prescription', prescriptionSchema);

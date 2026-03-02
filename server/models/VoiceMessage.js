const mongoose = require('mongoose');

const voiceMessageSchema = new mongoose.Schema({
  farmerId:  { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  vetId:     { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  animalId:  { type: mongoose.Schema.Types.ObjectId, ref: 'Animal', required: true },
  text:      { type: String },
  vetReplyText: { type: String, default: '' },
  repliedAt: { type: Date },
  audioPath: { type: String, default: '/dummy-audio.mp3' },
  status:    { type: String, enum: ['Pending', 'Reviewed'], default: 'Pending' }
}, { timestamps: true });

module.exports = mongoose.model('VoiceMessage', voiceMessageSchema);

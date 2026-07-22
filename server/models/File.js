const mongoose = require("mongoose");

const fileSchema = new mongoose.Schema({
  filename: String,
  originalName: String,
  owner: String,
  downloads: { type: Number, default: 0 },
  maxAccessCount: { type: Number, default: null }, // null means unlimited
  visibility: { type: String, enum: ["public", "private"], default: "public" },
  recipients: [String],
  size: Number,
  mimeType: String,
  shareType: String,
  createdAt: { type: Date, default: Date.now }
});

module.exports = mongoose.model("File", fileSchema);

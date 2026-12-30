import mongoose from "mongoose";

const userSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true, minlength: 2, maxlength: 80 },
  email: { type: String, required: true, trim: true, lowercase: true, unique: true, maxlength: 120 },
  password: { type: String, required: true, minlength: 6, select: false }
}, { timestamps: true });

export default mongoose.model("User", userSchema);

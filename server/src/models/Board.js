import mongoose from 'mongoose';

const boardSchema = new mongoose.Schema(
  {
    name: { type: String, required: true, trim: true, maxlength: 80 },
    description: { type: String, trim: true, maxlength: 500, default: '' },
    color: { type: String, default: '#7c3aed' },
    owner: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    members: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User', index: true }], // includes owner
  },
  { timestamps: true }
);

boardSchema.methods.isMember = function isMember(userId) {
  return this.members.some((m) => (m._id || m).equals(userId));
};

export default mongoose.model('Board', boardSchema);

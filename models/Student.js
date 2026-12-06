const mongoose = require('mongoose');

const markSchema = new mongoose.Schema(
  {
    subject: {
      type: String,
      required: [true, 'Subject name is required'],
      trim: true,
    },
    score: {
      type: Number,
      required: [true, 'Score is required'],
      min: [0, 'Score cannot be less than 0'],
      max: [100, 'Score cannot exceed 100'],
    },
  },
  { _id: false }
);

const studentSchema = new mongoose.Schema(
  {
    name: {
      type: String,
      required: [true, 'Student name is required'],
      trim: true,
      minlength: [2, 'Name must be at least 2 characters'],
      maxlength: [100, 'Name cannot exceed 100 characters'],
    },
    rollNumber: {
      type: String,
      unique: true,
      sparse: true,
      trim: true,
      uppercase: true,
    },
    email: {
      type: String,
      unique: true,
      sparse: true,
      lowercase: true,
      trim: true,
      match: [/^\S+@\S+\.\S+$/, 'Please provide a valid email address'],
    },
    message: {
      type: String,
      trim: true,
      maxlength: [1000, 'Message cannot exceed 1000 characters'],
    },
    marks: {
      type: [markSchema],
      default: [],
    },
    enrolledAt: {
      type: Date,
      default: Date.now,
    },
    isActive: {
      type: Boolean,
      default: true,
    },
  },
  {
    collection: 'students',
    timestamps: true,
  }
);

// Convert empty strings or null on optional sparse unique fields to undefined
// so registration entries without rollNumber or email do not collide in MongoDB.
studentSchema.pre('validate', function (next) {
  if (this.rollNumber === '' || this.rollNumber === null) {
    this.rollNumber = undefined;
  }
  if (this.email === '' || this.email === null) {
    this.email = undefined;
  }
  if (this.message === '' || this.message === null) {
    this.message = undefined;
  }
  next();
});

module.exports = mongoose.model('Student', studentSchema);

const mongoose = require('mongoose');
const Schema = mongoose.Schema;

const StudentSchema = new Schema({
  name: {
    type: String,
    required: true
  },
  className: {
    type: String,
    required: true
  },
  studentId: {
    type: String,
    required: true,
    unique: true
  },
  enrolledClasses: {
    type: [String],
    default: []
  },
  enrollmentTime: {
    type: Date,
    default: Date.now
  },
  classType: {
    type: String,
    enum: ['机电', '机器人'],
    required: true
  }
});

// 创建唯一索引，防止重复报名同一班级
StudentSchema.index({ studentId: 1, 'enrolledClasses': 1 }, { unique: true });

module.exports = mongoose.model('Student', StudentSchema);
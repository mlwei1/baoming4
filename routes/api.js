const express = require('express');
const router = express.Router();
const { getNetworkTime } = require('../utils/time');

// 验证学生信息
router.post('/validate', async (req, res) => {
  try {
    const { name, className, studentId } = req.body;
    
    // 判断班级类型
    let classType;
    if (className.includes('机电')) {
      classType = '机电';
    } else if (className.includes('机器人')) {
      classType = '机器人';
    } else {
      return res.status(400).json({ error: '无效的班级类型' });
    }
    
    // 检查是否为管理员
    const isAdmin = name === '刘杉杉' && className === '机电2253' && studentId === '2021031';
    
    // 检查是否已经报名过现场工程师班
    const existingStudent = req.app.locals.students.find(s => s.studentId === studentId);
    const hasEnrolledEngineer = existingStudent && existingStudent.enrolledClasses.includes('现场工程师班');
    
    res.json({
      success: true,
      classType,
      isAdmin,
      hasEnrolledEngineer
    });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 获取当前配置（报名时间）
router.get('/config', async (req, res) => {
  try {
    const config = req.app.locals.config;
    const currentTime = await getNetworkTime();
    
    res.json({
      success: true,
      enrollmentStartTime: config ? config.enrollmentStartTime : null,
      currentTime
    });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 学生报名
router.post('/enroll', async (req, res) => {
  try {
    const { name, className, studentId, classToEnroll } = req.body;
    
    // 验证报名时间
    const config = req.app.locals.config;
    const currentTime = await getNetworkTime();
    
    if (!config || currentTime < config.enrollmentStartTime) {
      return res.status(403).json({ error: '报名时间未到' });
    }
    
    // 判断班级类型
    let classType;
    if (className.includes('机电')) {
      classType = '机电';
    } else if (className.includes('机器人')) {
      classType = '机器人';
    } else {
      return res.status(400).json({ error: '无效的班级类型' });
    }
    
    // 检查是否已经报名过现场工程师班
    const existingStudentIndex = req.app.locals.students.findIndex(s => s.studentId === studentId);
    
    if (existingStudentIndex !== -1) {
      const existingStudent = req.app.locals.students[existingStudentIndex];
      
      // 检查是否已经报名过要报的班级
      if (existingStudent.enrolledClasses.includes(classToEnroll)) {
        return res.status(400).json({ error: '您已经报名过该班级' });
      }
      
      // 检查是否已经报名过现场工程师班
      if (existingStudent.enrolledClasses.includes('现场工程师班')) {
        return res.status(400).json({ error: '您已经报名过现场工程师班，不能再报其他班级' });
      }
      
      // 如果要报名现场工程师班，检查是否已经报名过其他班级
      if (classToEnroll === '现场工程师班' && existingStudent.enrolledClasses.length > 0) {
        return res.status(400).json({ error: '您已经报名过其他班级，不能再报现场工程师班' });
      }
      
      // 如果要报名现场工程师班，检查人数限制
      if (classToEnroll === '现场工程师班') {
        const engineerCount = req.app.locals.students.filter(s => 
          s.enrolledClasses.includes('现场工程师班')
        ).length;
        
        if (engineerCount >= 40) {
          return res.status(400).json({ error: '现场工程师班人数已满' });
        }
      }
      
      // 更新学生报名信息
      existingStudent.enrolledClasses.push(classToEnroll);
      req.app.locals.students[existingStudentIndex] = existingStudent;
    } else {
      // 如果要报名现场工程师班，检查人数限制
      if (classToEnroll === '现场工程师班') {
        const engineerCount = req.app.locals.students.filter(s => 
          s.enrolledClasses.includes('现场工程师班')
        ).length;
        
        if (engineerCount >= 40) {
          return res.status(400).json({ error: '现场工程师班人数已满' });
        }
      }
      
      // 创建新学生记录
      const newStudent = {
        name,
        className,
        studentId,
        enrolledClasses: [classToEnroll],
        enrollmentTime: new Date(),
        classType
      };
      
      req.app.locals.students.push(newStudent);
    }
    
    // 更新全局计数
    const engineerCount = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('现场工程师班')
    ).length;
    
    // 通知所有客户端
    req.io.emit('enrollmentCount', { engineer: engineerCount });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 获取报名统计
router.get('/stats', async (req, res) => {
  try {
    const engineerCount = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('现场工程师班')
    ).length;
    
    const mechanicalCount = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('机电班')
    ).length;
    
    const robotCount = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('机器人班')
    ).length;
    
    res.json({
      success: true,
      stats: {
        engineer: engineerCount,
        mechanical: mechanicalCount,
        robot: robotCount
      }
    });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 管理员功能：获取所有报名名单
router.get('/admin/lists', async (req, res) => {
  try {
    const mechanicalStudents = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('机电班')
    );
    
    const robotStudents = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('机器人班')
    );
    
    const engineerStudents = req.app.locals.students.filter(s => 
      s.enrolledClasses.includes('现场工程师班')
    );
    
    res.json({
      success: true,
      lists: {
        mechanical: mechanicalStudents,
        robot: robotStudents,
        engineer: engineerStudents
      }
    });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 管理员功能：设置报名时间
router.post('/admin/set-time', async (req, res) => {
  try {
    const { enrollmentStartTime } = req.body;
    
    req.app.locals.config = {
      enrollmentStartTime: new Date(enrollmentStartTime),
      updatedAt: new Date()
    };
    
    // 通知所有客户端
    req.io.emit('timeUpdate', {
      enrollmentStartTime: req.app.locals.config.enrollmentStartTime,
      currentTime: await getNetworkTime()
    });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 管理员功能：清空所有名单
router.post('/admin/clear-all', async (req, res) => {
  try {
    req.app.locals.students = [];
    
    // 通知所有客户端
    req.io.emit('enrollmentCount', { engineer: 0 });
    
    res.json({ success: true });
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

// 管理员功能：导出报名名单
router.get('/admin/export/:classType', async (req, res) => {
  try {
    const { classType } = req.params;
    let students = [];
    let filename = '';
    
    // 根据班级类型获取学生名单
    switch (classType) {
      case 'mechanical':
        students = req.app.locals.students.filter(s => s.enrolledClasses.includes('机电班'));
        filename = '机电班报名名单.csv';
        break;
      case 'robot':
        students = req.app.locals.students.filter(s => s.enrolledClasses.includes('机器人班'));
        filename = '机器人班报名名单.csv';
        break;
      case 'engineer':
        students = req.app.locals.students.filter(s => s.enrolledClasses.includes('现场工程师班'));
        filename = '现场工程师班报名名单.csv';
        break;
      default:
        return res.status(400).json({ error: '无效的班级类型' });
    }
    
    // 准备CSV内容
    const headers = '姓名,班级,学号,报名班级,报名时间\n';
    const csvContent = students.reduce((content, student) => {
      return content + `${student.name},${student.className},${student.studentId},${student.enrolledClasses.join(',')},${student.enrollmentTime.toLocaleString('zh-CN')}\n`;
    }, headers);
    
    // 设置响应头
    res.setHeader('Content-Type', 'text/csv; charset=gbk');
    res.setHeader('Content-Disposition', `attachment; filename="${encodeURIComponent(filename)}"`);
    
    // 发送CSV内容
    res.send(Buffer.from(csvContent, 'gbk'));
  } catch (error) {
    res.status(500).json({ error: '服务器错误' });
  }
});

module.exports = (io) => {
  // 将io对象添加到请求对象中
  router.use((req, res, next) => {
    req.io = io;
    next();
  });
  
  return router;
};
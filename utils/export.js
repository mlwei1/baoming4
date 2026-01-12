const fs = require('fs');
const path = require('path');
const { createObjectCsvWriter } = require('csv-writer');

// 导出学生名单为CSV文件
async function exportToCSV(students, filename, classType) {
  return new Promise((resolve, reject) => {
    try {
      // 准备CSV数据
      const records = students.map(student => ({
        姓名: student.name,
        班级: student.className,
        学号: student.studentId,
        报名班级: student.enrolledClasses.join(','),
        报名时间: student.enrollmentTime.toLocaleString('zh-CN')
      }));
      
      // 创建CSV写入器（使用GBK编码）
      const csvWriter = createObjectCsvWriter({
        path: path.join(__dirname, '..', 'public', filename),
        encoding: 'gbk',
        header: [
          { id: '姓名', title: '姓名' },
          { id: '班级', title: '班级' },
          { id: '学号', title: '学号' },
          { id: '报名班级', title: '报名班级' },
          { id: '报名时间', title: '报名时间' }
        ]
      });
      
      // 写入CSV文件
      csvWriter.writeRecords(records)
        .then(() => {
          console.log(`CSV文件导出成功: ${filename}`);
          resolve(path.join(__dirname, '..', 'public', filename));
        })
        .catch(error => {
          console.error('CSV文件导出失败:', error);
          reject(error);
        });
    } catch (error) {
      console.error('CSV文件导出异常:', error);
      reject(error);
    }
  });
}

module.exports = {
  exportToCSV
};
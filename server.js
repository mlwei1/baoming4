const express = require('express');
const http = require('http');
const socketIo = require('socket.io');
const path = require('path');
const cors = require('cors');

console.log('正在加载依赖...');

console.log('正在创建Express应用...');
const app = express();
console.log('正在创建HTTP服务器...');
const server = http.createServer(app);
console.log('正在初始化Socket.IO...');
const io = socketIo(server);
console.log('Socket.IO初始化完成');


// 配置中间件
console.log('正在配置中间件...');
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(express.static(path.join(__dirname, 'public')));
console.log('中间件配置完成');

// 使用内存数据库
console.log('正在初始化内存数据库...');
app.locals.students = [];
app.locals.config = null;
console.log('内存数据库初始化完成');

// 路由
console.log('正在设置API路由...');
try {
  const apiRoutes = require('./routes/api')(io);
  console.log('API路由加载成功');
  app.use('/api', apiRoutes);
  console.log('API路由设置完成');
} catch (error) {
  console.error('API路由加载失败:', error);
  process.exit(1);
}



// 页面路由
app.get('/', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'index.html'));
});

app.get('/admin', (req, res) => {
  res.sendFile(path.join(__dirname, 'views', 'admin.html'));
});

// Socket.IO 实时通信
io.on('connection', (socket) => {
  console.log('新用户连接:', socket.id);

  // 发送当前时间和报名状态
  socket.emit('timeUpdate', {
    currentTime: new Date(),
    enrollmentStartTime: app.locals.config ? app.locals.config.enrollmentStartTime : null
  });

  // 发送当前报名人数
  const engineerCount = app.locals.students.filter(s => 
    s.enrolledClasses.includes('现场工程师班')
  ).length;
  socket.emit('enrollmentCount', {
    engineer: engineerCount
  });


  socket.on('disconnect', () => {
    console.log('用户断开连接:', socket.id);
  });
});

// 全局变量
global.enrollmentTime = null;
global.engineerCount = 0;

// 导出io对象
module.exports = { io };

// 监听端口
const PORT = process.env.PORT || 3000;
server.listen(PORT, () => {
  console.log(`服务器运行在 http://localhost:${PORT}`);
});
const axios = require('axios');

// 获取网络时间（使用阿里云NTP服务器）
async function getNetworkTime() {
  try {
    // 使用第三方API获取网络时间
    const response = await axios.get('https://worldtimeapi.org/api/timezone/Asia/Shanghai');
    return new Date(response.data.datetime);
  } catch (error) {
    console.error('获取网络时间失败，使用本地时间:', error.message);
    return new Date();
  }
}

module.exports = {
  getNetworkTime
};
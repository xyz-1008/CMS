const mongoose = require('mongoose');
require('dotenv').config();

async function resetDatabase() {
    try {
        await mongoose.connect(process.env.MONGODB_URI);
        console.log('MongoDB 连接成功');

        const User = require('./models/User');
        const Article = require('./models/Article');
        const Organization = require('./models/Organization');
        const Course = require('./models/Course');
        const OperationLog = require('./models/OperationLog');

        console.log('正在删除用户数据...');
        await User.deleteMany({});
        
        console.log('正在删除文章数据...');
        await Article.deleteMany({});
        
        console.log('正在删除组织数据...');
        await Organization.deleteMany({});
        
        console.log('正在删除课程数据...');
        await Course.deleteMany({});
        
        console.log('正在删除操作日志...');
        await OperationLog.deleteMany({});

        console.log('数据库重置完成！');
        
        process.exit(0);
    } catch (error) {
        console.error('错误:', error.message);
        process.exit(1);
    }
}

resetDatabase();

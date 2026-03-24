# MongoDB 初始化脚本
db = db.getSiblingDB('xiaoyao_blog');

// 创建用户集合索引
db.users.createIndex({ "username": 1 }, { unique: true });
db.users.createIndex({ "email": 1 }, { unique: true });

// 创建文章集合索引
db.articles.createIndex({ "slug": 1 }, { unique: true });
db.articles.createIndex({ "author": 1 });
db.articles.createIndex({ "category": 1 });
db.articles.createIndex({ "createdAt": -1 });

// 创建其他集合索引
db.settings.createIndex({ "key": 1 }, { unique: true });
db.genericdatas.createIndex({ "type": 1, "scene": 1 });

print('MongoDB 初始化完成');

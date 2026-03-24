const http = require('http');

function makeRequest(options, data = null) {
    return new Promise((resolve, reject) => {
        const req = http.request(options, (res) => {
            let body = '';
            res.on('data', (chunk) => body += chunk);
            res.on('end', () => {
                try {
                    resolve({ status: res.statusCode, data: JSON.parse(body), headers: res.headers });
                } catch (e) {
                    resolve({ status: res.statusCode, data: body, headers: res.headers });
                }
            });
        });
        req.on('error', reject);
        if (data) req.write(JSON.stringify(data));
        req.end();
    });
}

async function comprehensiveSecurityTest() {
    console.log('==========================================');
    console.log('   系统安全审核报告');
    console.log('==========================================\n');
    
    let pass = 0, fail = 0, warn = 0;
    
    // 1. 测试安全头
    console.log('【1】 安全头检查');
    console.log('-'.repeat(40));
    
    const homeRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/',
        method: 'GET'
    });
    
    const securityHeaders = ['x-content-type-options', 'x-frame-options', 'x-xss-protection'];
    for (const header of securityHeaders) {
        if (homeRes.headers[header]) {
            console.log(`   ✅ ${header}: ${homeRes.headers[header]}`);
            pass++;
        } else {
            console.log(`   ❌ ${header}: 缺失`);
            fail++;
        }
    }
    
    // 2. 测试速率限制
    console.log('\n【2】 速率限制测试');
    console.log('-'.repeat(40));
    
    let rateLimitWorks = false;
    for (let i = 0; i < 15; i++) {
        const res = await makeRequest({
            hostname: 'localhost',
            port: 3000,
            path: '/api/auth/login',
            method: 'POST',
            headers: { 'Content-Type': 'application/json' }
        }, { username: 'test', password: 'wrong' });
        
        if (res.status === 429 || (res.data.message && res.data.message.includes('频繁'))) {
            rateLimitWorks = true;
            console.log(`   ✅ 速率限制生效 (第 ${i + 1} 次请求被限制)`);
            pass++;
            break;
        }
    }
    
    if (!rateLimitWorks) {
        console.log('   ⚠️  速率限制未触发 (可能需要更多请求)');
        warn++;
    }
    
    // 3. 测试输入验证
    console.log('\n【3】 输入验证测试');
    console.log('-'.repeat(40));
    
    // 测试无效用户名
    const invalidUserRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { username: 'ab', email: 'test@test.com', password: 'password123' });
    
    if (invalidUserRes.status === 400 && invalidUserRes.data.message) {
        console.log('   ✅ 用户名验证生效:', invalidUserRes.data.message);
        pass++;
    } else {
        console.log('   ❌ 用户名验证未生效');
        fail++;
    }
    
    // 测试无效邮箱
    const invalidEmailRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { username: 'testuser', email: 'invalid-email', password: 'password123' });
    
    if (invalidEmailRes.status === 400 && invalidEmailRes.data.message) {
        console.log('   ✅ 邮箱验证生效:', invalidEmailRes.data.message);
        pass++;
    } else {
        console.log('   ❌ 邮箱验证未生效');
        fail++;
    }
    
    // 测试弱密码
    const weakPassRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/auth/register',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { username: 'testuser', email: 'test@test.com', password: '123' });
    
    if (weakPassRes.status === 400 && weakPassRes.data.message) {
        console.log('   ✅ 密码验证生效:', weakPassRes.data.message);
        pass++;
    } else {
        console.log('   ❌ 密码验证未生效');
        fail++;
    }
    
    // 4. 测试认证保护
    console.log('\n【4】 认证保护测试');
    console.log('-'.repeat(40));
    
    // 测试未认证访问文章创建
    const unauthCreateRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/articles',
        method: 'POST',
        headers: { 'Content-Type': 'application/json' }
    }, { title: '测试文章', content: '测试内容' });
    
    if (unauthCreateRes.status === 401) {
        console.log('   ✅ 文章创建需要认证');
        pass++;
    } else {
        console.log('   ❌ 文章创建未要求认证');
        fail++;
    }
    
    // 测试未认证删除文章
    const unauthDeleteRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/articles/some-id',
        method: 'DELETE'
    });
    
    if (unauthDeleteRes.status === 401) {
        console.log('   ✅ 文章删除需要认证');
        pass++;
    } else {
        console.log('   ❌ 文章删除未要求认证');
        fail++;
    }
    
    // 5. 测试CORS配置
    console.log('\n【5】 CORS配置测试');
    console.log('-'.repeat(40));
    
    const corsRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/health',
        method: 'OPTIONS',
        headers: { 
            'Origin': 'http://evil-site.com',
            'Access-Control-Request-Method': 'GET'
        }
    });
    
    if (corsRes.headers['access-control-allow-origin'] === 'http://evil-site.com') {
        console.log('   ⚠️  CORS 可能过于宽松');
        warn++;
    } else {
        console.log('   ✅ CORS 配置正确');
        pass++;
    }
    
    // 6. 测试健康检查
    console.log('\n【6】 健康检查');
    console.log('-'.repeat(40));
    
    const healthRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/health',
        method: 'GET'
    });
    
    if (healthRes.status === 200) {
        console.log('   ✅ 健康检查正常');
        pass++;
    } else {
        console.log('   ❌ 健康检查失败');
        fail++;
    }
    
    // 7. 测试公开API
    console.log('\n【7】 公开API测试');
    console.log('-'.repeat(40));
    
    const articlesRes = await makeRequest({
        hostname: 'localhost',
        port: 3000,
        path: '/api/articles',
        method: 'GET'
    });
    
    if (articlesRes.status === 200 && articlesRes.data.success) {
        console.log('   ✅ 文章列表API正常');
        pass++;
    } else {
        console.log('   ❌ 文章列表API失败');
        fail++;
    }
    
    // 测试结果汇总
    console.log('\n==========================================');
    console.log('   测试结果汇总');
    console.log('==========================================');
    console.log(`   ✅ 通过: ${pass}`);
    console.log(`   ❌ 失败: ${fail}`);
    console.log(`   ⚠️  警告: ${warn}`);
    console.log('');
    
    if (fail === 0) {
        console.log('   🎉 所有安全检查通过！');
        console.log('   系统已准备好上线！');
    } else {
        console.log('   ⚠️  存在安全问题，请修复后再上线');
    }
    
    console.log('\n==========================================');
}

comprehensiveSecurityTest().catch(console.error);

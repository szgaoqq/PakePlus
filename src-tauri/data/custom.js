window.addEventListener("DOMContentLoaded",()=>{const t=document.createElement("script");t.src="https://www.googletagmanager.com/gtag/js?id=G-W5GKHM0893",t.async=!0,document.head.appendChild(t);const n=document.createElement("script");n.textContent="window.dataLayer = window.dataLayer || [];function gtag(){dataLayer.push(arguments);}gtag('js', new Date());gtag('config', 'G-W5GKHM0893');",document.body.appendChild(n)});// very important, if you don't know what it is, don't touch it
// 非常重要，不懂代码不要动，这里可以解决80%的问题，也可以生产1000+的bug
const hookClick = (e) => {
    const origin = e.target.closest('a')
    const isBaseTargetBlank = document.querySelector(
        'head base[target="_blank"]'
    )
    console.log('origin', origin, isBaseTargetBlank)
    if (
        (origin && origin.href && origin.target === '_blank') ||
        (origin && origin.href && isBaseTargetBlank)
    ) {
        e.preventDefault()
        console.log('handle origin', origin)
        location.href = origin.href
    } else {
        console.log('not handle origin', origin)
    }
}

window.open = function (url, target, features) {
    console.log('open', url, target, features)
    location.href = url
}

document.addEventListener('click', hookClick, { capture: true })

// ================= 以下为追加：常驻悬浮保存按钮，仅点击时抓取 =================

(function() {
    // 防止重复注入
    if (window.__lp_save_injected) return;
    window.__lp_save_injected = true;

    function createButton() {
        if (!document.body || document.getElementById('lp-save-resume-btn')) return;

        const btn = document.createElement('button');
        btn.id = 'lp-save-resume-btn';
        btn.innerText = '📥 保存当前简历';
        btn.style.cssText = `
            position: fixed;
            right: 24px;
            bottom: 120px;
            z-index: 999999;
            padding: 10px 16px;
            background: #0d6efd;
            color: #fff;
            border: none;
            border-radius: 8px;
            cursor: pointer;
            font-size: 14px;
            font-weight: bold;
            box-shadow: 0 4px 12px rgba(0,0,0,0.25);
        `;

        // 阻止点击事件冒泡，避免触发页面上的跳转监听
        btn.addEventListener('click', (e) => {
            e.stopPropagation();
            e.preventDefault();
            grabAndSave();
        }, true);

        document.body.appendChild(btn);
    }

    function grabAndSave() {
        let rawText = document.body.innerText;

        // 清理水印和无关按钮文字
        rawText = rawText
            .replace(/.*招聘专用.*/g, '')
            .replace(/继续沟通|立即沟通|超级聊聊|推荐职位|收藏|转发|分组|金领券.*|查看联系方式|免费获取联系方式|查看附件|索要附件/g, '')
            .replace(/\n{3,}/g, '\n\n')
            .trim();

        // 提取姓名
        const nameMatch = rawText.match(/([\u4e00-\u9fa5]{2,4})\s*(?:先生|女士)?\s*(?:男|女)/);
        const name = nameMatch ? nameMatch[1] : '候选人';

        // 提取求职意向岗位
        const jobMatch = rawText.match(/求职意向[\s\S]*?\n([^\n]+)/);
        const job = jobMatch ? jobMatch[1].split('|')[0].trim().replace(/[\\/:*?"<>|]/g, '_') : '未知岗位';

        // 模块切分
        const modules = ['求职意向', '工作经历', '项目经历', '教育经历', '语言能力', '我的技能', '自我评价'];
        const firstIdx = rawText.indexOf('求职意向');
        let header = firstIdx > 0 ? rawText.slice(0, firstIdx).trim() : '';

        const regex = new RegExp(`(${modules.join('|')})`, 'g');
        const parts = rawText.split(regex);

        let bodyMd = '';
        for (let i = 1; i < parts.length; i += 2) {
            const title = parts[i];
            let content = (parts[i + 1] || '').trim();
            content = content.replace(new RegExp(`^${title}\\s*`), '').trim();
            bodyMd += `## ${title}\n\n${content}\n\n---\n\n`;
        }

        const dateStr = new Date().toISOString().slice(0, 10);
        const markdown = `# ${name} 简历\n\n`
            + `> 导出时间：${dateStr}\n\n`
            + `## 基本信息\n${header}\n\n---\n\n`
            + bodyMd;

        const filename = `${name}_${job}_${dateStr}.md`;

        // 1) 触发浏览器下载
        try {
            const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' });
            const url = URL.createObjectURL(blob);
            const a = document.createElement('a');
            a.href = url;
            a.download = filename;
            document.body.appendChild(a);
            a.click();
            document.body.removeChild(a);
            URL.revokeObjectURL(url);
        } catch (err) {
            console.error('下载触发失败', err);
        }

        // 2) 保底复制到剪贴板 + 提示（兼容 WebView 拦截下载的情况）
        if (navigator.clipboard && navigator.clipboard.writeText) {
            navigator.clipboard.writeText(markdown).then(() => {
                alert(`✅ 已抓取【${name}】简历！\n\n已触发下载 ${filename}，内容也复制到了剪贴板，可粘贴到 Word。`);
            }).catch(() => {
                alert(`已触发下载 ${filename}，若没看到文件请检查默认下载目录。`);
            });
        } else {
            alert(`已触发下载 ${filename}，若没看到文件请检查默认下载目录。`);
        }
    }

    // 只负责把悬浮按钮挂上去，不监听业务点击。
    // 页面刚加载时挂一次；如果是 SPA 切换后按钮被清掉，只在极其轻量的定时检查里补回。
    if (document.readyState === 'loading') {
        document.addEventListener('DOMContentLoaded', createButton);
    } else {
        createButton();
    }

    // 极低频兜底：只补按钮，不做任何其他监听或抓取
    setInterval(createButton, 3000);
})();

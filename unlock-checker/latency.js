/* GPL-3.0-only. Compact latency probes for shenguanqing/unlock-checker. */
function kkProbe(url, seconds = 4) {
    return new Promise((resolve) => {
        const started = Date.now();
        let settled = false;
        const finish = value => {
            if (settled) return;
            settled = true;
            clearTimeout(timer);
            resolve(value);
        };
        const timer = setTimeout(() => finish('超时'), seconds * 1000 + 500);
        if (typeof $httpClient.head !== 'function') { finish('测速失败'); return; }
        try {
            $httpClient.head({ url, timeout: seconds, 'auto-cookie': false, 'auto-redirect': false }, (error, response) => {
                if (error || !response) { finish(/timeout|timed out|超时/i.test(String(error)) ? '超时' : '测速失败'); return; }
                finish(`${Math.max(0, Date.now() - started)}ms`);
            });
        } catch { finish('测速失败'); }
    });
}
function kkRegion(content) {
    const str = String(content || '');
    const flag = str.match(/[\u{1F1E6}-\u{1F1FF}]{2}/u);
    if (flag) {
        const code = Array.from(flag[0], ch => String.fromCharCode(ch.codePointAt(0) - 127397)).join('');
        return flag[0] + code;
    }
    if (/港澳台/.test(str) && /大陆/.test(str)) {
        const h = /港澳台\s*已解锁/.test(str), m = /大陆\s*已解锁/.test(str);
        return h && m ? '双区' : h ? '港澳台' : m ? '大陆' : '未知';
    }
    const region = str.match(/区域状态未知[：:]\s*([A-Z]{2})\b/);
    if (region) return region[1];
    return '未知';
}
async function kkFinish(result) {
    const measures = await kkLatency;
    const measure = /ms$/.test(measures[0]) ? measures[0] : (typeof kkGeminiPageLatency !== 'undefined' && kkGeminiPageLatency) || measures[0];
    $done({ ...result, content: `${measure} ${kkRegion(result.content)}` });
}

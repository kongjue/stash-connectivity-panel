# Stash 地区与延迟检测

保留 [unlock-checker](https://github.com/shenguanqing/unlock-checker) 的 12 项服务区域识别逻辑，面板正文只显示 **HTTPS 响应耗时 + 地区**，例如 `183ms 🇯🇵JP`。测不到地区时显示 `未知`，测速失败单独标明。Bilibili 显示检测到的可访问区域，不把它当作准确的出口国家。

## 安装

在 Stash 新建远程覆写，粘贴：

```
https://raw.githubusercontent.com/kongjue/stash-connectivity-panel/main/Connectivity-Latency.stoverride
```

禁用旧版同类连通性面板，然后打开第三方服务面板刷新。脚本采用 Stash 3.2.5+ 支持的内嵌 payload，无需下载其他脚本，不修改代理节点、分流、证书或 MITM，不加入定时任务。

## 指标说明

每项进行一次无 Cookie、不跟随重定向的 HTTPS HEAD 请求，通常 4 秒超时（4.5 秒兜底）。Gemini 单独延长 HEAD 至 8 秒，原有地区识别 GET 至 10 秒；若 HEAD 超时但 GET 收到响应，显示 `~数字ms` 表示完整 GET 响应耗时（含传输正文，和 HEAD 不可直接比较），不增加第三次请求。从脚本请求启动至响应回调计时，包括 DNS、代理、TLS、HTTP 等开销。HTTP 4xx/5xx 也可能有响应耗时，不代表平台服务或账号一定可用。该数字不等同 ping、WebSocket RTT 或模型首字耗时。显示的是上游服务区域识别结果，不推断未知地区。

## 开发与许可证

基于上游提交 `d965fe9`，原检测源码保存在 `unlock-checker/vendor/src`，原项目说明见 `unlock-checker/UPSTREAM.md`。新增 `unlock-checker/latency.js`、构建脚本和生成覆写均按 GPL-3.0-only 发布，见 [LICENSE](LICENSE)。保留第三方图标原链接及权利归属。本项目不包含任何私有仓库的其他文件、认证资料或用户数据。

```sh
node scripts/build-connectivity-panel.cjs
node --test tests/connectivity-panel.test.cjs
```

测试使用虚构响应和模拟 Stash API，不访问外部平台。实际手机时延因节点和网络而异。

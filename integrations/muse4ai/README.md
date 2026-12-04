# Muse4AI 接入无限画布

本目录保存工作区中实际使用的 4 个自定义调用脚本，源码按原样导出。通过无限画布已有的脚本包机制接入 Muse4AI REST API。

配套项目：[EricyDang/muse4ai 的二开分支](https://github.com/EricyDang/muse4ai/tree/codex/muse4ai-integration)。上游项目与 MIT 许可证保留在各自仓库中。

## 调用能力

| 脚本 | 用途 | 当前边界 |
| --- | --- | --- |
| Muse4AI 图片 | 文生图、参考图生图 | 单次一张；画幅和分辨率由 Muse 决定 |
| Muse4AI 视频 | 文生视频、参考图生视频、异步任务查询 | 不接收视频、音频参考或多图首尾帧组合；时长、画幅、声音等由 Muse 决定 |
| Muse4AI 文本 | 普通文本生成 | 不支持画布智能体工具调用和文本之外的附件 |
| Muse4AI 文生图 | 早期文字生图入口 | 保留原脚本；新配置优先选择「Muse4AI 图片」 |

## 打包与导入

在本目录打开 PowerShell，执行：

```powershell
Compress-Archive -LiteralPath .\manifest.json, .\scripts -DestinationPath .\muse4ai-call-scripts.zip
```

ZIP 根目录应为 `manifest.json` 和 `scripts/`，不要再套一层 `muse4ai/`。这是无限画布脚本包格式第 3 版。

1. 在 Muse4AI 中登录自己的 Muse 账号，开启本机 API，创建 API Key。
2. 启动无限画布 CLI 本地版，在「设置 → 渠道」填写 Muse4AI 的服务地址。默认是 `http://127.0.0.1:47821`；若在 Muse4AI 中修改过端口，以应用实际显示为准。
3. 创建 Key 分组，填写上一步创建的密钥。
4. 打开模型的「调用方式 → 导入脚本包」，导入生成的 ZIP。
5. 分别添加图片、视频、文本模型，选择对应的 Muse4AI 脚本，保存渠道。脚本根据用途发送任务，模型名称可自行填写。

导入时无限画布会创建新的脚本 ID，请在界面重新选择脚本并绑定模型，不要照抄包内的 ID 写入渠道配置。

## 开发启动

无限画布沿用仓库的 pnpm 工具链。在仓库根目录安装依赖后，启动一个独立工作区：

```powershell
pnpm install
pnpm --filter @basketikun/infinite-canvas dev --data-dir ..\canvas-data --open
```

Muse4AI 的构建和启动见[配套接入说明](https://github.com/EricyDang/muse4ai/blob/codex/muse4ai-integration/docs/infinite-canvas-integration.md)。

## 请求流程与限制

图片和文本脚本创建任务后轮询 `/v1/jobs/{id}`，沿用当前脚本的 3 秒轮询间隔和 10 分钟等待上限。视频脚本提交时返回任务 ID，再由画布查询。脚本不会自动重发失败或需人工核查的任务。

图片、视频参考图先通过 `/v1/references` 上传。密钥从画布所选分组的 `params.apiKey` 读取，任务接口由 `utils.http` 添加鉴权和 `/v1` 路径。结果使用 Muse4AI 返回的下载地址。

本包只包含脚本和清单。服务地址、API Key、Muse 登录状态、生成记录和素材均由使用者在本机配置及保存。其他电脑导入后需要重新配置自己的地址与密钥。

当前接入面向 CLI 本地模式；纯 Web 模式的跨域访问和远程部署需另外验证。每次真实生成会使用所选 Muse 账号的额度。

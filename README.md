# 导航页

桌面级导航起始页，面向 NAS 自托管场景。支持小组件自由拖拽与拉伸、在线壁纸自动轮换、天气显示、
内网/外网地址自动切换、多用户独立布局，数据落地本地，可打包为 Docker 或飞牛 fnOS 的 fpk 应用。

## 功能

- **小组件网格**：时钟、日期、天气、搜索框、每个导航入口都是独立组件，可在 4×4 方格面板里拖选尺寸
  （1×1 / 2×1 / 2×2 / 3×1 …），拖动时其它组件实时平滑补位，布局随账号保存到后端
- **壁纸**：本地图片上传 + 轮播，或接入在线壁纸 API（必应每日一图 / 随机风景 / 随机二次元 / 随机 ACG / 自定义）
- **天气**：内置免费源开箱可用，可切换和风天气、高德、心知等需要 Key 的服务商；支持浏览器精确定位、
  手动搜索城市、IP 粗定位三种方式
- **内外网切换**：每张卡片可分别填内网和外网地址，按当前访问来源自动选择，也可手动强制切换
- **多用户**：注册登录、每人独立卡片与布局、管理员角色、访客只读公共主页
- **三端适配**：桌面 6 列 / 平板 4 列 / 手机 2 列，手机端支持长按拖动与手势
- **容错**：后端异常时页面照常渲染并提示，不白屏；接口未登录态返回 200 + 空数据，不弹技术性报错

## 快速开始

### Docker Compose

把源码放到一个目录，再将 `deploy/` 下的 `Dockerfile`、`docker-compose.yml`、`.dockerignore`
复制到源码根目录（`package.json` 同级），然后：

```bash
mkdir -p data
docker compose up -d --build
```

访问 `http://NAS_IP:3002`。数据保存在 `./data`。

首次构建约 5–8 分钟（`npm ci` 装依赖 + 前后端编译），之后镜像不变时重启是秒级。

### 飞牛 fnOS fpk（推荐：应用中心一键安装）

镜像已发布到阿里云公开仓库 `registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav`，
fpk 安装时会自动拉取，不需要在现场构建。

安装包在[发行版](https://gitee.com/murong-junkun/flycow-navigation-hub/releases)里，下载最新的 `导航页-x.y.z.fpk`，
再走 应用中心 -> 手动安装 -> 从电脑上传。

fpk 里的 compose 只引用镜像、不写 `build`；`pull_policy` 用默认行为（本地有就用、没有才拉）。
数据保存在 Docker 命名卷 `compass-nav-data`，卸载不会删除。

### 纯 Docker：一条命令跑起来

不想装 fpk、也不打算改代码，直接拉镜像即可（公开仓库，不用登录）：

```bash
docker run -d --name compass-nav -p 3002:3002 \
  -e TZ=Asia/Shanghai \
  -e JWT_SECRET=7pv8WshY5heC4AatJco3+ujALfgmm5z4A8AK4MU8E1w= \
  -v compass-nav-data:/app/data \
  --restart unless-stopped \
  registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.12
```

或写成 compose：

```yaml
services:
  compass-nav:
    image: registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.12
    container_name: compass-nav
    ports:
      - "3002:3002"
    environment:
      TZ: "Asia/Shanghai"
      JWT_SECRET: "7pv8WshY5heC4AatJco3+ujALfgmm5z4A8AK4MU8E1w="
    volumes:
      - compass-nav-data:/app/data
    restart: unless-stopped

volumes:
  compass-nav-data:
    name: compass-nav-data
```

### 关于 `JWT_SECRET`

`JWT_SECRET` 是服务端给登录凭证签名用的密钥，**不是**你登录导航页的密码——登录密码在应用首次打开时由自己设置。
它要一串随机字符，生成方法：

```bash
openssl rand -base64 32     # 输出类似 7pv8WshY5heC4AatJco3+ujALfgmm5z4A8AK4MU8E1w=
```

- 不设也能启动，但会退回内置的占位值，等于签名密钥公开，别人可伪造登录态，**上线前必须换成自己的**。
- 长度没有硬限制，32 字节以上足够；带 `+` `/` `=` 直接写在 `-e` 后面即可。
- **升级版本时沿用同一串**：换掉会让已登录的会话失效（重新登录即可），数据不受影响。
- 用 fpk 安装时，这个值在应用目录下的 `docker/docker-compose.yaml` 里；改完执行
  `cd /vol1/@appcenter/compass-nav/docker && docker compose up -d` 生效。升级 fpk 可能覆盖该文件，升级后需要再确认一次。

想从源码自己打包（版本号写在 `fpk/manifest`）：

```bash
cd fpk
bash build-fpk.sh      # 需要先安装 fnpack，且已把源码放在仓库根目录
```

详细步骤、端口说明、备份迁移、反向代理与 HTTPS 配置见仓库根目录的部署文档。

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `SERVER_PORT` | `3002` | 监听端口 |
| `SERVER_HOST` | `0.0.0.0` | 监听地址 |
| `DATA_DIR` | `/app/data` | 数据目录（数据库与壁纸） |
| `JWT_SECRET` | 内置占位值 | 登录凭证签名密钥，**上线前必须改成自己的随机串**（`openssl rand -base64 32`），不是登录密码 |
| `TZ` | `Asia/Shanghai` | 时区 |

## 目录结构

```
.
├── deploy/        # Docker 部署文件（Dockerfile / compose / dockerignore）
├── fpk/           # 飞牛 fpk 应用工程（manifest / config / cmd / wizard / app）
├── server/        # 后端
├── client/        # 前端
├── package.json
└── LICENSE
```

## 说明

浏览器定位（天气精确位置）仅在 HTTPS 或 localhost 下可用，HTTP 域名访问时会被浏览器拒绝，
此时请用手动搜索城市或 IP 粗定位。

## License

MIT

## 镜像源与国内网络

基础镜像与 npm 源都做成了构建参数，默认值已经适配国内网络：

- `NODE_IMAGE=docker.m.daocloud.io/library/node:22-slim`
- `NPM_REGISTRY=https://registry.npmmirror.com`

海外环境或想换别的源，直接覆盖即可：

```bash
docker build -f deploy/Dockerfile \
  --build-arg NODE_IMAGE=node:22-slim \
  --build-arg NPM_REGISTRY= \
  -t compass-nav:1.0.11 .
```

> 已知问题：飞牛自带的 `docker.fnnas.com` 对 `node:22-slim` 的 HEAD 请求返回**不带认证挑战的 401**，
> buildkit 无法取到 token，报 `unexpected status from HEAD request ... 401 Unauthorized`。
> 因此默认不走该源；如需走飞牛源，请在飞牛 Docker 设置里先配置可用的加速器。

## 构建注意：不要用 `--ignore-scripts`

`npm ci --ignore-scripts` 会让 `@swc/core`、`esbuild` 这类带安装脚本的包跳过脚本执行，
平台二进制（`@swc/core-linux-x64-gnu` 等）装不上，构建时会直接报：

```
Error Failed to load "@swc/cli" and/or "@swc/core" required packages
Failed to load native binding
```

Dockerfile 里已经避开了这个坑：正常执行 `npm ci`，另外单独删除项目自带的
`postinstall`（它调用生成器的 `fullstack-cli`，容器里没有），
并把前后端构建拆成两条 `RUN`，失败时能直接看出是哪一步挂的。

## 用 GitHub Actions 出镜像（推荐）

不想在 NAS 上现场编译，就让 GitHub 帮你构建镜像，NAS 只负责拉。

**本项目当前已发布、可匿名拉取的镜像：**

```
ghcr.io/mrjk612073/flycow-navigation-hub:1.0.2
ghcr.io/mrjk612073/flycow-navigation-hub:latest
```

工作流在 `.github/workflows/docker-publish.yml`：推 `v*` tag（或手动 dispatch）就自动构建 linux/amd64
镜像并推送到 GHCR。自己 fork 后改成自己的仓库名即可。

发布的镜像包默认跟着公开仓库一起公开；如果你的包是私有的，需要在
GitHub → 头像 → `Packages` → 该包 → `Package settings` → `Change visibility` → `Public`，否则 NAS 拉不下来。

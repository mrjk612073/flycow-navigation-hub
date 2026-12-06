# 导航页

桌面级导航起始页，面向 NAS 自托管。小组件自由拖拽缩放、在线壁纸轮换、天气、内外网地址自动切换、多用户独立布局，数据存本地。可打成 Docker 镜像，也可打成飞牛 fnOS 的 fpk 应用。

## 功能

- **小组件网格**：时钟、日期、天气、搜索、导航入口各自独立，在 4×4 面板里拖选尺寸，布局随账号保存
- **编辑入口**：首页右上角常驻「编辑」按钮（铅笔图标），设置「通用」里另有编辑模式开关，退出编辑后随时能再进
- **壁纸**：本地上传 + 轮播，或接在线 API（必应每日一图 / 随机风景 / 二次元 / ACG / 自定义）
- **天气**：内置免费源开箱可用，可换和风、高德、心知；支持精确定位、搜索城市、IP 粗定位
- **内外网切换**：每张卡片填内网和外网地址，按访问来源自动选，也可手动强制
- **多用户**：注册登录、独立卡片与布局、管理员角色、访客只读
- **账号与密码**：账号、密码（PBKDF2 加盐哈希）只存在本机 SQLite；普通用户只能改自己的密码（需校验原密码），管理员可在「用户管理」重置他人密码，公共编辑密码仅管理员可改
- **版本号**：设置面板顶部常显当前版本，由 `/api/meta/info` 读取（镜像内 `VERSION` 文件或 `APP_VERSION` 环境变量）
- **版本与更新**：设置「通用」里有「检查更新」，对比上游仓库 `VERSION` 与当前版本，提示「已是最新」或「发现新版本 vX」及升级方式
- **卸载可控**：fpk 卸载向导会询问是否删除数据，默认保留，选择删除才移除数据卷 `compass-nav-data`
- **三端适配**：桌面 6 列 / 平板 4 列 / 手机 2 列
- **容错**：后端异常时页面照常渲染，不白屏

## 快速开始

当前版本 **1.0.28**。修复了重置布局丢卡片、删分组导致卡片消失、编辑卡片首页不同步、导入备份不更新内外网地址等问题；安装包携带预构建产物，安装从 3–8 分钟缩短到十几秒。装好后访问 `http://NAS_IP:3002`。

> 从 1.0.27 及更早版本升级后，JWT 密钥改为读取 `JWT_SECRET` 环境变量，需要重新登录一次。

### 一条命令

远程仓库里的 `1.0.26` 镜像是旧版（没有 1.0.28 修复），建议用下面的 fpk 或本地构建。若只想快速体验旧版：

```bash
docker run -d --name compass-nav -p 3002:3002 \
  -e TZ=Asia/Shanghai \
  -e JWT_SECRET=7pv8WshY5heC4AatJco3+ujALfgmm5z4A8AK4MU8E1w= \
  -v compass-nav-data:/app/data \
  --restart unless-stopped \
  registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.26
```

### 飞牛 fnOS fpk

安装包在 `releases/导航页-1.0.28-加速安装.fpk`，也可从[发行版](https://gitee.com/murong-junkun/flycow-navigation-hub/releases)下载。走 应用中心 → 手动安装 → 从电脑上传；会复用本机已有镜像并覆盖为新版，没有镜像时只复制随包预构建产物，不再现场 npm ci / 编译。数据卷 `compass-nav-data` 默认保留。

### 从源码构建

1.0.28 起镜像构建改为「先生成预构建运行时，再复制到镜像」：

```bash
bash scripts/prepare-runtime.sh   # 生成 deploy/runtime/（dist + 生产依赖）
mkdir -p data
docker compose -f deploy/docker-compose.yml up -d --build
```

完整源码构建（不依赖预构建目录）仍可用 `deploy/Dockerfile.source`。需要换基础镜像：

```bash
docker build -f deploy/Dockerfile.source \
  --build-arg NODE_IMAGE=node:22-slim \
  -t compass-nav:1.0.28 .
```

## 环境变量

| 变量 | 默认 | 说明 |
|---|---|---|
| `SERVER_PORT` | `3002` | 监听端口 |
| `SERVER_HOST` | `0.0.0.0` | 监听地址 |
| `DATA_DIR` | `/app/data` | 数据目录（数据库与壁纸） |
| `JWT_SECRET` | 内置占位值 | 登录凭证签名密钥，不是登录密码；换成一串随机字符 |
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

浏览器定位（天气精确位置）仅在 HTTPS 或 localhost 下可用，HTTP 访问时会被浏览器拒绝，改用手动搜索城市或 IP 粗定位。

## License

MIT

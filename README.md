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

镜像 `registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.26`，公开仓库，不用登录。装好后访问 `http://NAS_IP:3002`。

### 一条命令

```bash
docker run -d --name compass-nav -p 3002:3002 \
  -e TZ=Asia/Shanghai \
  -e JWT_SECRET=7pv8WshY5heC4AatJco3+ujALfgmm5z4A8AK4MU8E1w= \
  -v compass-nav-data:/app/data \
  --restart unless-stopped \
  registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.26
```

或者写成 compose：

```yaml
services:
  compass-nav:
    image: registry.cn-hangzhou.aliyuncs.com/mrjk/compass-nav:1.0.26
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

### 飞牛 fnOS fpk

安装包在[发行版](https://gitee.com/murong-junkun/flycow-navigation-hub/releases)里，下载 `导航页-x.y.z.fpk`，走 应用中心 → 手动安装 → 从电脑上传。安装时自动拉取镜像，不用现场构建。

### 从源码构建

把 `deploy/` 下的 `Dockerfile`、`docker-compose.yml`、`.dockerignore` 放到源码根目录，然后：

```bash
mkdir -p data
docker compose up -d --build
```

默认用国内 npm 源和 `docker.m.daocloud.io/library/node:22-slim`，要换直接覆盖构建参数：

```bash
docker build -f deploy/Dockerfile \
  --build-arg NODE_IMAGE=node:22-slim \
  --build-arg NPM_REGISTRY= \
  -t compass-nav:1.0.26 .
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

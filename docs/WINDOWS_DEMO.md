# TradeFlow Windows 本地演示

演示使用预置商品和模拟分析服务。你可以在自己的电脑上注册、登录、选择商品和生成报告。演示中的价格和利润仅用于展示流程。

## 第一次使用

1. 安装并打开 [Docker Desktop for Windows](https://docs.docker.com/desktop/setup/install/windows-install/)，等待 Docker 引擎启动。如果安装向导要求启用或更新 WSL 2，按提示操作。
2. 打开 [TradeFlow1 仓库](https://github.com/zhaowenjie55/TradeFlow1)，点击 **Code → Download ZIP**。右键下载的 ZIP，选择 **全部提取**，打开解压后的项目文件夹。
3. 双击 `start-tradeflow.cmd`。也可以在项目文件夹的地址栏输入 `cmd` 并回车，再运行下面这条命令。

   ```cmd
   start-tradeflow.cmd
   ```

首次启动需要联网下载和构建镜像，终端会显示进度。看到 `TradeFlow is ready` 后，脚本会自动打开 [本地工作台](http://127.0.0.1:18080/app)。首次安装只需要 Docker Desktop，Java、Node.js 和数据库由容器提供。

## 生成一份演示报告

1. 进入工作台后，点击 **创建普通用户账号**。填写一个用户名、显示名和密码，再用该账号登录。
2. 在选品工作台输入 `Car Phone Mount`，提交搜索。
3. 候选商品出现后，点击其中一个商品的 **进行二次分析**，等待分析完成，再打开报告。

## 停止和再次使用

在项目文件夹打开 CMD，运行 `start-tradeflow.cmd stop`。本地注册账号和报告会保存在 Docker 数据卷中。下次打开 Docker Desktop，再双击启动文件即可。

如果提示 Docker 引擎未启动，先打开 Docker Desktop，等引擎运行后再试。如果提示端口 `18080` 已被占用，请退出使用该端口的程序后重试。如果服务启动失败，可在 CMD 中运行 `docker compose -f compose.local-demo.yml logs --tail 50 frontend backend` 查看日志。

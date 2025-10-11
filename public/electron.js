const { app, BrowserWindow, Menu, dialog } = require('electron');
const path = require('path');

// 检测是否为开发环境
const isDev = process.env.NODE_ENV === 'development' ||
	process.env.ELECTRON_IS_DEV === '1' ||
	!app.isPackaged;

// 错误处理
process.on('uncaughtException', (error) => {
	console.error('未捕获的异常:', error);

	if (!isDev) {
		dialog.showErrorBox(
			'应用启动错误',
			`应用启动时遇到错误：\n\n${error.message}\n\n请尝试重新安装应用或联系技术支持。`
		);
	}
});

process.on('unhandledRejection', (reason, promise) => {
	console.error('未处理的Promise拒绝:', reason);
});

let mainWindow;

function createWindow() {
	// 创建浏览器窗口
	mainWindow = new BrowserWindow({
		width: 1200,
		height: 800,
		minWidth: 800,
		minHeight: 600,
		webPreferences: {
			nodeIntegration: true,
			contextIsolation: false,
			enableRemoteModule: true
		},
		icon: path.join(__dirname, 'icon.png'), // 可选：应用图标
		titleBarStyle: 'default',
		show: false
	});

	// 加载应用
	const startUrl = isDev
		? 'http://localhost:3000'
		: `file://${path.join(__dirname, '../build/index.html')}`;

	mainWindow.loadURL(startUrl);

	// 窗口准备好后显示
	mainWindow.once('ready-to-show', () => {
		mainWindow.show();
	});

	// 当窗口关闭时
	mainWindow.on('closed', () => {
		mainWindow = null;
	});

	// 开发环境下打开开发者工具
	if (isDev) {
		mainWindow.webContents.openDevTools();
	}
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(createWindow);

// 当所有窗口都关闭时退出应用
app.on('window-all-closed', () => {
	// 在 macOS 上，应用和菜单栏通常会保持活跃状态，直到用户使用 Cmd + Q 明确退出
	if (process.platform !== 'darwin') {
		app.quit();
	}
});

app.on('activate', () => {
	// 在 macOS 上，当单击 dock 图标并且没有其他窗口打开时，通常会在应用中重新创建窗口
	if (BrowserWindow.getAllWindows().length === 0) {
		createWindow();
	}
});

// 设置应用菜单
const template = [
	{
		label: '文件',
		submenu: [
			{
				label: '退出',
				accelerator: process.platform === 'darwin' ? 'Cmd+Q' : 'Ctrl+Q',
				click: () => {
					app.quit();
				}
			}
		]
	},
	{
		label: '编辑',
		submenu: [
			{ role: 'undo', label: '撤销' },
			{ role: 'redo', label: '重做' },
			{ type: 'separator' },
			{ role: 'cut', label: '剪切' },
			{ role: 'copy', label: '复制' },
			{ role: 'paste', label: '粘贴' }
		]
	},
	{
		label: '视图',
		submenu: [
			{ role: 'reload', label: '重新加载' },
			{ role: 'forceReload', label: '强制重新加载' },
			{ role: 'toggleDevTools', label: '切换开发者工具' },
			{ type: 'separator' },
			{ role: 'resetZoom', label: '实际大小' },
			{ role: 'zoomIn', label: '放大' },
			{ role: 'zoomOut', label: '缩小' },
			{ type: 'separator' },
			{ role: 'togglefullscreen', label: '切换全屏' }
		]
	}
];

const menu = Menu.buildFromTemplate(template);
Menu.setApplicationMenu(menu);

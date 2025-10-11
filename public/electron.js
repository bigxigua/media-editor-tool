const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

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

// 视频处理功能
class VideoProcessor {
	constructor() {
		this.supportedFormats = ['.mp4', '.avi', '.mov', '.mkv', '.flv', '.wmv', '.webm'];
	}

	// 检查FFmpeg是否可用
	async checkFFmpegAvailable() {
		return new Promise((resolve) => {
			const ffmpeg = spawn('ffmpeg', ['-version']);
			ffmpeg.on('error', () => {
				resolve(false);
			});
			ffmpeg.on('close', (code) => {
				resolve(code === 0);
			});
		});
	}

	// 获取文件夹中的视频文件
	async getVideoFiles(folderPath) {
		return new Promise((resolve, reject) => {
			fs.readdir(folderPath, (err, files) => {
				if (err) {
					reject(err);
					return;
				}
				
				const videoFiles = files.filter(file => {
					const ext = path.extname(file).toLowerCase();
					return this.supportedFormats.includes(ext);
				});
				
				resolve(videoFiles);
			});
		});
	}

	// 处理单个视频文件
	async processVideoFile(inputPath, outputPath, processType, settings) {
		try {
			switch (processType) {
				case 'videoCropping':
					return await this.trimVideo(inputPath, outputPath, settings.trimSeconds || 0);
					
				case 'videoSizeBitrate':
					return await this.resizeVideo(inputPath, outputPath, settings);
					
				case 'videoSpeed':
					return await this.changeVideoSpeed(inputPath, outputPath, settings.speed || 1.0);
					
				case 'videoLoop':
					return await this.loopVideo(inputPath, outputPath, settings.loopToSeconds || 20);
					
				case 'videoSplit':
					return await this.splitVideo(inputPath, outputPath, settings);
					
				default:
					throw new Error(`不支持的处理类型: ${processType}`);
			}
		} catch (error) {
			return {
				success: false,
				error: error.message
			};
		}
	}

	// 裁剪视频
	async trimVideo(inputPath, outputPath, trimSeconds, onProgress) {
		return new Promise((resolve, reject) => {
			const args = [
				'-i', inputPath,
				'-ss', trimSeconds.toString(),
				'-c:v', 'libx264',
				'-preset', 'medium',
				'-crf', '23',
				'-c:a', 'aac',
				'-b:a', '128k',
				'-movflags', '+faststart',
				'-y',
				outputPath
			];
			const ffmpeg = spawn('ffmpeg', args);
			let errorOutput = '';
			ffmpeg.stderr.on('data', (data) => {
				const output = data.toString();
				errorOutput += output;
				// 解析进度信息
				const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
				const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
				if (durationMatch && timeMatch && onProgress) {
					const duration = this.parseTime(durationMatch);
					const current = this.parseTime(timeMatch);
					const progress = Math.min((current / duration) * 100, 100);
					onProgress(progress);
				}
			});
			ffmpeg.on('close', (code) => {
				if (code === 0) {
					resolve(outputPath);
				} else {
					reject(new Error(`视频处理失败: ${errorOutput}`));
				}
			});
			ffmpeg.on('error', (error) => {
				reject(new Error(`启动FFmpeg失败: ${error.message}`));
			});
		});
	}

	// 解析时间格式
	parseTime(timeMatch) {
		const hours = parseInt(timeMatch[1]);
		const minutes = parseInt(timeMatch[2]);
		const seconds = parseInt(timeMatch[3]);
		const milliseconds = parseInt(timeMatch[4]);

		return hours * 3600 + minutes * 60 + seconds + milliseconds / 100;
	}

	// 调整视频尺寸和码率
	async resizeVideo(inputPath, outputPath, settings) {
		return new Promise((resolve, reject) => {
			const args = [
				'-i', inputPath,
				'-vf', `scale=${settings.width}:${settings.height}`,
				'-c:v', 'libx264',
				'-b:v', `${settings.videoBitrate}k`,
				'-preset', 'medium',
				'-crf', '23'
			];

			// 添加音频码率设置
			if (settings.audioBitrate) {
				args.push('-c:a', 'aac', '-b:a', `${settings.audioBitrate}k`);
			} else {
				args.push('-c:a', 'copy');
			}

			args.push('-movflags', '+faststart', '-y', outputPath);

			const ffmpeg = spawn('ffmpeg', args);
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					resolve({
						success: true,
						outputFile: outputPath
					});
				} else {
					resolve({
						success: false,
						error: `视频尺寸调整失败: ${errorOutput}`
					});
				}
			});

			ffmpeg.on('error', (error) => {
				resolve({
					success: false,
					error: `启动FFmpeg失败: ${error.message}`
				});
			});
		});
	}

	// 改变视频播放速度
	async changeVideoSpeed(inputPath, outputPath, speed) {
		return new Promise((resolve, reject) => {
			const args = [
				'-i', inputPath,
				'-filter:v', `setpts=${1/speed}*PTS`,
				'-filter:a', `atempo=${speed}`,
				'-c:v', 'libx264',
				'-c:a', 'aac',
				'-preset', 'medium',
				'-crf', '23',
				'-movflags', '+faststart',
				'-y',
				outputPath
			];

			const ffmpeg = spawn('ffmpeg', args);
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					resolve({
						success: true,
						outputFile: outputPath
					});
				} else {
					resolve({
						success: false,
						error: `视频变速失败: ${errorOutput}`
					});
				}
			});

			ffmpeg.on('error', (error) => {
				resolve({
					success: false,
					error: `启动FFmpeg失败: ${error.message}`
				});
			});
		});
	}

	// 视频循环
	async loopVideo(inputPath, outputPath, loopToSeconds) {
		return new Promise((resolve, reject) => {
			const args = [
				'-stream_loop', '-1',
				'-i', inputPath,
				'-t', loopToSeconds.toString(),
				'-c:v', 'libx264',
				'-c:a', 'aac',
				'-preset', 'medium',
				'-crf', '23',
				'-movflags', '+faststart',
				'-y',
				outputPath
			];

			const ffmpeg = spawn('ffmpeg', args);
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					resolve({
						success: true,
						outputFile: outputPath
					});
				} else {
					resolve({
						success: false,
						error: `视频循环失败: ${errorOutput}`
					});
				}
			});

			ffmpeg.on('error', (error) => {
				resolve({
					success: false,
					error: `启动FFmpeg失败: ${error.message}`
				});
			});
		});
	}

	// 视频分割
	async splitVideo(inputPath, outputPath, settings) {
		return new Promise((resolve, reject) => {
			let args = ['-i', inputPath];

			if (settings.splitType === 'quantity') {
				// 按数量分割
				const segmentCount = parseInt(settings.segmentValue) || 2;
				args.push('-f', 'segment', '-segment_time', '0', '-segment_list', 'split_list.txt');
			} else {
				// 按时长分割
				const segmentDuration = parseInt(settings.segmentValue) || 30;
				args.push('-f', 'segment', '-segment_time', segmentDuration.toString());
			}

			args.push('-c:v', 'libx264', '-c:a', 'aac', '-preset', 'medium', '-crf', '23', '-y');

			// 生成输出文件名模式
			const ext = path.extname(outputPath);
			const name = path.basename(outputPath, ext);
			const dir = path.dirname(outputPath);
			const outputPattern = path.join(dir, `${name}_%03d${ext}`);
			args.push(outputPattern);

			const ffmpeg = spawn('ffmpeg', args);
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					resolve({
						success: true,
						outputFile: outputPath // 返回第一个分割文件
					});
				} else {
					resolve({
						success: false,
						error: `视频分割失败: ${errorOutput}`
					});
				}
			});

			ffmpeg.on('error', (error) => {
				resolve({
					success: false,
					error: `启动FFmpeg失败: ${error.message}`
				});
			});
		});
	}

	// 批量处理视频
	async processVideos(inputDir, outputDir, settings, onProgress, onFileComplete) {
		try {
			if (!fs.existsSync(outputDir)) {
				fs.mkdirSync(outputDir, { recursive: true });
			}

			const files = fs.readdirSync(inputDir);
			const videoFiles = files.filter(file => {
				const ext = path.extname(file).toLowerCase();
				return this.supportedFormats.includes(ext);
			});

			if (videoFiles.length === 0) {
				throw new Error('未找到支持的视频文件');
			}

			const results = [];
			let completed = 0;

			for (const file of videoFiles) {
				try {
					const inputPath = path.join(inputDir, file);
					const ext = path.extname(file);
					const name = path.basename(file, ext);
					const outputFile = `${name}_trimmed${ext}`;
					const outputPath = path.join(outputDir, outputFile);

					if (fs.existsSync(outputPath)) {
						fs.unlinkSync(outputPath);
					}

					await this.trimVideo(inputPath, outputPath, settings.trimSeconds, (progress) => {
						if (onProgress) {
							onProgress({
								currentFile: file,
								fileProgress: progress,
								overallProgress: (completed + progress / 100) / videoFiles.length * 100
							});
						}
					});

					results.push({
						input: file,
						output: outputFile,
						success: true
					});

					if (onFileComplete) {
						onFileComplete(file, true);
					}

				} catch (error) {
					results.push({
						input: file,
						output: null,
						success: false,
						error: error.message
					});

					if (onFileComplete) {
						onFileComplete(file, false, error.message);
					}
				}

				completed++;
			}

			return results;

		} catch (error) {
			throw new Error(`批量处理失败: ${error.message}`);
		}
	}
}

const videoProcessor = new VideoProcessor();
let mainWindow;

function createWindow() {
	// 创建浏览器窗口
	mainWindow = new BrowserWindow({
		width: 1200,
		height: 800,
		minWidth: 800,
		minHeight: 600,
		webPreferences: {
			nodeIntegration: false,
			contextIsolation: true,
			enableRemoteModule: false,
			preload: path.join(__dirname, 'preload.js')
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

// IPC通信处理
ipcMain.handle('check-ffmpeg', async () => {
	return await videoProcessor.checkFFmpegAvailable();
});

ipcMain.handle('process-videos', async (event, inputDir, outputDir, settings) => {
	return new Promise((resolve, reject) => {
		videoProcessor.processVideos(
			inputDir,
			outputDir,
			settings,
			(progress) => {
				// 发送进度更新到渲染进程
				mainWindow.webContents.send('video-processing-progress', progress);
			},
			(file, success, error) => {
				// 发送文件完成状态到渲染进程
				mainWindow.webContents.send('video-file-complete', { file, success, error });
			}
		).then(resolve).catch(reject);
	});
});

ipcMain.handle('select-directory', async () => {
	const result = await dialog.showOpenDialog(mainWindow, {
		properties: ['openDirectory'],
		title: '选择文件夹'
	});

	if (!result.canceled && result.filePaths.length > 0) {
		return result.filePaths[0];
	}
	return null;
});

ipcMain.handle('get-video-files', async (event, folderPath) => {
	try {
		return await videoProcessor.getVideoFiles(folderPath);
	} catch (error) {
		console.error('获取视频文件失败:', error);
		return [];
	}
});

ipcMain.handle('process-video-file', async (event, inputPath, outputPath, processType, settings) => {
	try {
		return await videoProcessor.processVideoFile(inputPath, outputPath, processType, settings);
	} catch (error) {
		console.error('处理视频文件失败:', error);
		return {
			success: false,
			error: error.message
		};
	}
});

const { app, BrowserWindow, Menu, dialog, ipcMain } = require('electron');
const { autoUpdater } = require('electron-updater');
const path = require('path');
const { spawn } = require('child_process');
const fs = require('fs');

// 检测是否为开发环境
const isDev = process.env.NODE_ENV === 'development' ||
	process.env.ELECTRON_IS_DEV === '1' ||
	!app.isPackaged;

// 配置自动更新器
autoUpdater.checkForUpdatesAndNotify();
autoUpdater.autoDownload = false; // 不自动下载，让用户选择
autoUpdater.autoInstallOnAppQuit = true; // 应用退出时自动安装更新

// 自动更新事件监听器
autoUpdater.on('checking-for-update', () => {
	console.log('正在检查更新...');
	if (mainWindow) {
		mainWindow.webContents.send('update-checking');
	}
});

autoUpdater.on('update-available', (info) => {
	console.log('发现新版本:', info.version);
	if (mainWindow) {
		mainWindow.webContents.send('update-available', info);
	}
});

autoUpdater.on('update-not-available', (info) => {
	console.log('当前已是最新版本');
	if (mainWindow) {
		mainWindow.webContents.send('update-not-available', info);
	}
});

autoUpdater.on('error', (err) => {
	console.error('更新检查失败:', err);
	if (mainWindow) {
		mainWindow.webContents.send('update-error', err.message);
	}
});

autoUpdater.on('download-progress', (progressObj) => {
	let log_message = "下载速度: " + progressObj.bytesPerSecond;
	log_message = log_message + ' - 已下载 ' + progressObj.percent + '%';
	log_message = log_message + ' (' + progressObj.transferred + "/" + progressObj.total + ')';
	console.log(log_message);
	
	if (mainWindow) {
		mainWindow.webContents.send('update-download-progress', progressObj);
	}
});

autoUpdater.on('update-downloaded', (info) => {
	console.log('更新下载完成');
	if (mainWindow) {
		mainWindow.webContents.send('update-downloaded', info);
	}
});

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
		this.ffmpegCommand = null; // 缓存找到的FFmpeg命令
	}

	// 获取FFmpeg命令
	getFFmpegCommand() {
		if (this.ffmpegCommand) {
			return this.ffmpegCommand;
		}

		// 在Windows上，尝试不同的FFmpeg命令
		const commands = process.platform === 'win32'
			? ['ffmpeg.exe', 'ffmpeg']
			: ['ffmpeg'];

		// 默认返回第一个命令，实际使用时会在checkFFmpegAvailable中验证
		return commands[0];
	}

	// 检查FFmpeg是否可用
	async checkFFmpegAvailable() {
		return new Promise((resolve) => {
			// 在Windows上，尝试不同的FFmpeg命令
			const commands = process.platform === 'win32'
				? ['ffmpeg.exe', 'ffmpeg']
				: ['ffmpeg'];

			let currentCommandIndex = 0;

			const tryNextCommand = () => {
				if (currentCommandIndex >= commands.length) {
					resolve(false);
					return;
				}

				const command = commands[currentCommandIndex];
				console.log(`尝试检查FFmpeg: ${command}`);

				const ffmpeg = spawn(command, ['-version'], {
					// 在Windows上设置shell选项可能有助于找到命令
					shell: process.platform === 'win32'
				});

				ffmpeg.on('error', (error) => {
					console.log(`FFmpeg命令 ${command} 失败:`, error.message);
					currentCommandIndex++;
					tryNextCommand();
				});

				ffmpeg.on('close', (code) => {
					if (code === 0) {
						console.log(`FFmpeg可用: ${command}`);
						this.ffmpegCommand = command; // 缓存找到的命令
						resolve(true);
					} else {
						console.log(`FFmpeg命令 ${command} 退出码: ${code}`);
						currentCommandIndex++;
						tryNextCommand();
					}
				});

				// 设置超时，避免长时间等待
				setTimeout(() => {
					ffmpeg.kill();
					console.log(`FFmpeg命令 ${command} 超时`);
					currentCommandIndex++;
					tryNextCommand();
				}, 5000);
			};

			tryNextCommand();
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
					return await this.trimVideo(
						inputPath,
						outputPath,
						settings.trimSeconds || 0,
						settings.trimEndSeconds || 0
					);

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
	async trimVideo(inputPath, outputPath, trimSeconds, trimEndSeconds = 0) {
		return new Promise((resolve, reject) => {
			const args = [
				'-i', inputPath,
				'-c:v', 'libx264',
				'-preset', 'medium',
				'-crf', '23',
				'-c:a', 'aac',
				'-b:a', '128k',
				'-movflags', '+faststart'
			];

			// 添加裁剪参数
			if (trimSeconds > 0) {
				args.push('-ss', trimSeconds.toString());
			}

			if (trimEndSeconds > 0) {
				args.push('-t', trimEndSeconds.toString());
			}

			args.push('-y', outputPath);

			const ffmpegCmd = this.getFFmpegCommand();
			console.log('FFmpeg裁剪命令:', ffmpegCmd, args.join(' '));

			const ffmpeg = spawn(ffmpegCmd, args, {
				shell: process.platform === 'win32'
			});
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				const output = data.toString();
				errorOutput += output;
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					if (fs.existsSync(outputPath)) {
						const stats = fs.statSync(outputPath);
						if (stats.size > 0) {
							resolve({
								success: true,
								outputFile: outputPath,
								message: `视频裁剪成功: 删除前${trimSeconds}秒, 删除后${trimEndSeconds}秒`
							});
						} else {
							resolve({
								success: false,
								error: '输出文件为空'
							});
						}
					} else {
						resolve({
							success: false,
							error: '输出文件未生成'
						});
					}
				} else {
					const errorLines = errorOutput.split('\n').filter(line =>
						line.includes('Error') ||
						line.includes('error') ||
						line.includes('failed')
					);

					const errorMsg = errorLines.length > 0
						? errorLines.join('; ')
						: `FFmpeg处理失败，退出码: ${code}`;

					resolve({
						success: false,
						error: `视频裁剪失败: ${errorMsg}`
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
			const width = settings.width || 1080;
			const height = settings.height || 1920;
			const videoBitrate = settings.videoBitrate || 1500;
			const audioBitrate = settings.audioBitrate || 128;

			// 构建FFmpeg参数，参考process_videos.sh的实现
			const args = [
				'-i', inputPath,
				// 使用更智能的缩放和裁剪策略
				'-vf', `scale=${width}:${height}:force_original_aspect_ratio=increase,crop=${width}:${height}`,
				// 视频编码设置
				'-c:v', 'libx264',
				'-pix_fmt', 'yuv420p',
				'-preset', 'medium',
				'-crf', '23',
				// 视频码率设置（参考shell脚本的码率控制）
				'-b:v', `${videoBitrate}k`,
				'-minrate', '517k',
				'-maxrate', '2000k',
				'-bufsize', '3000k'
			];

			// 音频编码设置
			if (settings.audioBitrateEnabled && audioBitrate) {
				args.push('-c:a', 'aac', '-b:a', `${audioBitrate}k`);
			} else {
				args.push('-c:a', 'copy');
			}

			// 输出优化设置
			args.push(
				'-movflags', '+faststart',  // 优化网络播放
				'-y',  // 覆盖输出文件
				outputPath
			);

			const ffmpegCmd = this.getFFmpegCommand();
			console.log('FFmpeg命令:', ffmpegCmd, args.join(' '));

			const ffmpeg = spawn(ffmpegCmd, args, {
				shell: process.platform === 'win32'
			});
			let errorOutput = '';
			let progressOutput = '';

			// 监听标准错误输出（FFmpeg的进度信息）
			ffmpeg.stderr.on('data', (data) => {
				const output = data.toString();
				errorOutput += output;
				progressOutput += output;

				// 解析进度信息（可选）
				const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
				const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);

				if (durationMatch && timeMatch) {
					const duration = this.parseTime(durationMatch);
					const current = this.parseTime(timeMatch);
					const progress = Math.min((current / duration) * 100, 100);
					console.log(`处理进度: ${progress.toFixed(1)}%`);
				}
			});

			ffmpeg.on('close', (code) => {
				if (code === 0) {
					// 检查输出文件是否真的存在
					if (fs.existsSync(outputPath)) {
						const stats = fs.statSync(outputPath);
						if (stats.size > 0) {
							resolve({
								success: true,
								outputFile: outputPath,
								message: `视频尺寸调整成功: ${width}x${height}, 码率: ${videoBitrate}k`
							});
						} else {
							resolve({
								success: false,
								error: '输出文件为空'
							});
						}
					} else {
						resolve({
							success: false,
							error: '输出文件未生成'
						});
					}
				} else {
					// 提取有用的错误信息
					const errorLines = errorOutput.split('\n').filter(line =>
						line.includes('Error') ||
						line.includes('error') ||
						line.includes('failed') ||
						line.includes('Invalid')
					);

					const errorMsg = errorLines.length > 0
						? errorLines.join('; ')
						: `FFmpeg处理失败，退出码: ${code}`;

					resolve({
						success: false,
						error: `视频尺寸调整失败: ${errorMsg}`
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
		return new Promise(async (resolve, reject) => {
			try {
				// 限制速度范围，支持更广的范围
				const clampedSpeed = Math.max(0.1, Math.min(10.0, speed));

				// 先检测输入文件是否有音频流
				const hasAudio = await this.checkAudioStream(inputPath);
				console.log('输入文件是否有音频流:', hasAudio);

				// 构建音频变速滤镜，处理atempo的限制（0.5-2.0）
				let audioFilters = [];

				// 只有在有音频流时才处理音频
				if (hasAudio) {
					if (clampedSpeed >= 0.5 && clampedSpeed <= 2.0) {
						// 在支持范围内，直接使用
						audioFilters.push(`atempo=${clampedSpeed}`);
					} else if (clampedSpeed < 0.5) {
						// 对于很慢的速度，使用多个atempo串联
						let remainingSpeed = clampedSpeed;
						while (remainingSpeed < 0.5) {
							audioFilters.push('atempo=0.5');
							remainingSpeed *= 2;
						}
						if (remainingSpeed !== 1.0) {
							audioFilters.push(`atempo=${remainingSpeed}`);
						}
					} else {
						// 对于很快的速度，使用多个atempo串联
						let remainingSpeed = clampedSpeed;
						while (remainingSpeed > 2.0) {
							audioFilters.push('atempo=2.0');
							remainingSpeed /= 2;
						}
						if (remainingSpeed !== 1.0) {
							audioFilters.push(`atempo=${remainingSpeed}`);
						}
					}
				}

				// 构建视频变速滤镜
				const videoFilter = `setpts=${1 / clampedSpeed}*PTS`;

				// 构建完整的滤镜链
				let filterComplex;
				const args = ['-i', inputPath];

				if (audioFilters.length > 0 && hasAudio) {
					// 有音频滤镜且有音频流：同时处理视频和音频
					filterComplex = `[0:v]${videoFilter}[v];[0:a]${audioFilters.join(',')}[a]`;
					args.push('-filter_complex', filterComplex);
					args.push('-map', '[v]', '-map', '[a]');
				} else if (hasAudio) {
					// 只有视频滤镜但有音频流：只处理视频，音频直接复制
					filterComplex = `[0:v]${videoFilter}[v]`;
					args.push('-filter_complex', filterComplex);
					args.push('-map', '[v]');
					args.push('-c:a', 'copy');
				} else {
					// 没有音频流：只处理视频
					filterComplex = `[0:v]${videoFilter}[v]`;
					args.push('-filter_complex', filterComplex);
					args.push('-map', '[v]');
				}

				// 添加编码参数
				args.push(
					'-c:v', 'libx264',
					'-preset', 'medium',
					'-crf', '23',
					'-pix_fmt', 'yuv420p',
					'-movflags', '+faststart',
					'-y',
					outputPath
				);

				const ffmpegCmd = this.getFFmpegCommand();

				// 详细的参数日志
				console.log('=== 视频变速处理参数 ===');
				console.log('输入文件:', inputPath);
				console.log('输出文件:', outputPath);
				console.log('原始速度:', speed);
				console.log('限制后速度:', clampedSpeed);
				console.log('视频滤镜:', videoFilter);
				console.log('音频滤镜:', audioFilters);
				console.log('完整滤镜链:', filterComplex);
				console.log('FFmpeg命令:', ffmpegCmd);
				console.log('完整参数:', args);
				console.log('FFmpeg完整命令:', ffmpegCmd, args.join(' '));
				console.log('========================');

				const ffmpeg = spawn(ffmpegCmd, args, {
					shell: process.platform === 'win32'
				});
				let errorOutput = '';
				let progressOutput = '';

				// 监听标准错误输出（FFmpeg的进度信息）
				ffmpeg.stderr.on('data', (data) => {
					const output = data.toString();
					errorOutput += output;
					progressOutput += output;

					// 实时输出FFmpeg日志
					console.log('FFmpeg输出:', output.trim());

					// 解析进度信息
					const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
					const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);

					if (durationMatch && timeMatch) {
						const duration = this.parseTime(durationMatch);
						const current = this.parseTime(timeMatch);
						const progress = Math.min((current / duration) * 100, 100);
						console.log(`变速处理进度: ${progress.toFixed(1)}%`);
					}
				});

				ffmpeg.on('close', (code) => {
					if (code === 0) {
						// 检查输出文件是否真的存在
						if (fs.existsSync(outputPath)) {
							const stats = fs.statSync(outputPath);
							if (stats.size > 0) {
								resolve({
									success: true,
									outputFile: outputPath,
									message: `视频变速成功: ${clampedSpeed}倍速 (${clampedSpeed < 1 ? '慢放' : '快放'})`
								});
							} else {
								resolve({
									success: false,
									error: '输出文件为空'
								});
							}
						} else {
							resolve({
								success: false,
								error: '输出文件未生成'
							});
						}
					} else {
						// 提取有用的错误信息
						const errorLines = errorOutput.split('\n').filter(line =>
							line.includes('Error') ||
							line.includes('error') ||
							line.includes('failed') ||
							line.includes('Invalid') ||
							line.includes('No such filter')
						);

						const errorMsg = errorLines.length > 0
							? errorLines.join('; ')
							: `FFmpeg处理失败，退出码: ${code}`;

						resolve({
							success: false,
							error: `视频变速失败: ${errorMsg}`
						});
					}
				});

				ffmpeg.on('error', (error) => {
					resolve({
						success: false,
						error: `启动FFmpeg失败: ${error.message}`
					});
				});

			} catch (error) {
				resolve({
					success: false,
					error: `视频变速处理失败: ${error.message}`
				});
			}
		});
	}

	// 检查输入文件是否有音频流
	async checkAudioStream(inputPath) {
		return new Promise((resolve, reject) => {
			const ffmpegCmd = this.getFFmpegCommand();
			const args = [
				'-i', inputPath,
				'-f', 'null',
				'-'
			];

			const ffmpeg = spawn(ffmpegCmd, args, {
				shell: process.platform === 'win32'
			});
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				// 从错误输出中检查是否有音频流
				const hasAudio = errorOutput.includes('Stream #0:1') || errorOutput.includes('Audio:');
				resolve(hasAudio);
			});

			ffmpeg.on('error', (error) => {
				console.log('检查音频流失败:', error.message);
				resolve(false); // 默认假设没有音频
			});
		});
	}

	// 获取视频时长
	async getVideoDuration(inputPath) {
		return new Promise((resolve, reject) => {
			const args = [
				'-i', inputPath,
				'-f', 'null',
				'-'
			];

			const ffmpegCmd = this.getFFmpegCommand();
			const ffmpeg = spawn(ffmpegCmd, args, {
				shell: process.platform === 'win32'
			});
			let errorOutput = '';

			ffmpeg.stderr.on('data', (data) => {
				errorOutput += data.toString();
			});

			ffmpeg.on('close', (code) => {
				// 从错误输出中提取时长信息
				const durationMatch = errorOutput.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
				if (durationMatch) {
					const hours = parseInt(durationMatch[1]);
					const minutes = parseInt(durationMatch[2]);
					const seconds = parseInt(durationMatch[3]);
					const milliseconds = parseInt(durationMatch[4]);
					const totalSeconds = hours * 3600 + minutes * 60 + seconds + milliseconds / 100;
					resolve(totalSeconds);
				} else {
					reject(new Error('无法获取视频时长'));
				}
			});

			ffmpeg.on('error', (error) => {
				reject(new Error(`启动FFmpeg失败: ${error.message}`));
			});
		});
	}

	// 视频循环
	async loopVideo(inputPath, outputPath, loopToSeconds) {
		return new Promise(async (resolve, reject) => {
			try {
				// 首先获取输入视频的时长
				const inputDuration = await this.getVideoDuration(inputPath);
				console.log(`输入视频时长: ${inputDuration}秒, 目标时长: ${loopToSeconds}秒`);

				// 如果输入视频时长大于等于目标时长，直接复制文件
				if (inputDuration >= loopToSeconds) {
					console.log('输入视频时长已满足要求，直接复制文件');

					// 使用FFmpeg截取到指定时长
					const args = [
						'-i', inputPath,
						'-t', loopToSeconds.toString(),
						'-c', 'copy', // 直接复制，不重新编码
						'-y',
						outputPath
					];

					const ffmpegCmd = this.getFFmpegCommand();
					const ffmpeg = spawn(ffmpegCmd, args, {
						shell: process.platform === 'win32'
					});
					let errorOutput = '';

					ffmpeg.stderr.on('data', (data) => {
						errorOutput += data.toString();
					});

					ffmpeg.on('close', (code) => {
						if (code === 0) {
							if (fs.existsSync(outputPath)) {
								const stats = fs.statSync(outputPath);
								if (stats.size > 0) {
									resolve({
										success: true,
										outputFile: outputPath,
										message: `视频截取成功: 从${inputDuration.toFixed(1)}秒截取到${loopToSeconds}秒`
									});
								} else {
									resolve({
										success: false,
										error: '输出文件为空'
									});
								}
							} else {
								resolve({
									success: false,
									error: '输出文件未生成'
								});
							}
						} else {
							const errorLines = errorOutput.split('\n').filter(line =>
								line.includes('Error') ||
								line.includes('error') ||
								line.includes('failed')
							);

							const errorMsg = errorLines.length > 0
								? errorLines.join('; ')
								: `FFmpeg处理失败，退出码: ${code}`;

							resolve({
								success: false,
								error: `视频截取失败: ${errorMsg}`
							});
						}
					});

					ffmpeg.on('error', (error) => {
						resolve({
							success: false,
							error: `启动FFmpeg失败: ${error.message}`
						});
					});

					return;
				}

				// 需要循环播放
				console.log('需要循环播放视频');

				// 计算需要循环的次数
				const loopCount = Math.ceil(loopToSeconds / inputDuration);
				console.log(`需要循环 ${loopCount} 次`);

				const args = [
					'-stream_loop', '-1', // 无限循环
					'-i', inputPath,
					'-t', loopToSeconds.toString(), // 限制输出时长
					'-c:v', 'libx264',
					'-c:a', 'aac',
					'-preset', 'medium',
					'-crf', '23',
					'-pix_fmt', 'yuv420p',
					'-movflags', '+faststart',
					'-y',
					outputPath
				];

				const ffmpegCmd = this.getFFmpegCommand();
				console.log('FFmpeg循环命令:', ffmpegCmd, args.join(' '));

				const ffmpeg = spawn(ffmpegCmd, args, {
					shell: process.platform === 'win32'
				});
				let errorOutput = '';
				let progressOutput = '';

				// 监听标准错误输出（FFmpeg的进度信息）
				ffmpeg.stderr.on('data', (data) => {
					const output = data.toString();
					errorOutput += output;
					progressOutput += output;

					// 解析进度信息
					const durationMatch = output.match(/Duration: (\d{2}):(\d{2}):(\d{2})\.(\d{2})/);
					const timeMatch = output.match(/time=(\d{2}):(\d{2}):(\d{2})\.(\d{2})/);

					if (durationMatch && timeMatch) {
						const duration = this.parseTime(durationMatch);
						const current = this.parseTime(timeMatch);
						const progress = Math.min((current / duration) * 100, 100);
						console.log(`循环处理进度: ${progress.toFixed(1)}%`);
					}
				});

				ffmpeg.on('close', (code) => {
					if (code === 0) {
						// 检查输出文件是否真的存在
						if (fs.existsSync(outputPath)) {
							const stats = fs.statSync(outputPath);
							if (stats.size > 0) {
								resolve({
									success: true,
									outputFile: outputPath,
									message: `视频循环成功: 从${inputDuration.toFixed(1)}秒循环到${loopToSeconds}秒 (循环${loopCount}次)`
								});
							} else {
								resolve({
									success: false,
									error: '输出文件为空'
								});
							}
						} else {
							resolve({
								success: false,
								error: '输出文件未生成'
							});
						}
					} else {
						// 提取有用的错误信息
						const errorLines = errorOutput.split('\n').filter(line =>
							line.includes('Error') ||
							line.includes('error') ||
							line.includes('failed') ||
							line.includes('Invalid')
						);

						const errorMsg = errorLines.length > 0
							? errorLines.join('; ')
							: `FFmpeg处理失败，退出码: ${code}`;

						resolve({
							success: false,
							error: `视频循环失败: ${errorMsg}`
						});
					}
				});

				ffmpeg.on('error', (error) => {
					resolve({
						success: false,
						error: `启动FFmpeg失败: ${error.message}`
					});
				});

			} catch (error) {
				resolve({
					success: false,
					error: `视频循环处理失败: ${error.message}`
				});
			}
		});
	}

	// 视频分割
	async splitVideo(inputPath, outputPath, settings) {
		return new Promise(async (resolve, reject) => {
			try {
				// 获取视频时长
				const videoDuration = await this.getVideoDuration(inputPath);
				console.log(`视频总时长: ${videoDuration}秒`);

				let segmentDuration;
				let segmentCount;

				if (settings.splitType === 'quantity') {
					// 按数量分割
					segmentCount = parseInt(settings.segmentValue) || 2;
					segmentDuration = videoDuration / segmentCount;
					console.log(`按数量分割: ${segmentCount}段, 每段约${segmentDuration.toFixed(1)}秒`);
				} else {
					// 按时长分割
					segmentDuration = parseInt(settings.segmentValue) || 30;
					segmentCount = Math.ceil(videoDuration / segmentDuration);
					console.log(`按时长分割: 每段${segmentDuration}秒, 共${segmentCount}段`);
				}

				// 生成输出文件名模式
				const ext = path.extname(outputPath);
				const name = path.basename(outputPath, ext);
				const dir = path.dirname(outputPath);
				const outputPattern = path.join(dir, `${name}_%03d${ext}`);

				let generatedFiles = [];

				if (settings.splitType === 'quantity') {
					// 按数量分割：使用filter_complex方法避免黑屏问题
					console.log('使用按数量分割模式');

					for (let i = 0; i < segmentCount; i++) {
						const startTime = i * segmentDuration;
						const segmentFile = path.join(dir, `${name}_${String(i).padStart(3, '0')}${ext}`);

						// 使用filter_complex进行精确裁剪
						const args = [
							'-i', inputPath,
							'-filter_complex', `[0:v]trim=start=${startTime}:duration=${segmentDuration},setpts=PTS-STARTPTS[v];[0:a]atrim=start=${startTime}:duration=${segmentDuration},asetpts=PTS-STARTPTS[a]`,
							'-map', '[v]',
							'-map', '[a]',
							'-c:v', 'libx264',
							'-c:a', 'aac',
							'-preset', 'medium',
							'-crf', '23',
							'-pix_fmt', 'yuv420p',
							'-movflags', '+faststart',
							'-y',
							segmentFile
						];

						console.log(`处理第${i + 1}段: ffmpeg ${args.join(' ')}`);

						// 等待当前片段处理完成
						await new Promise((segmentResolve, segmentReject) => {
							const ffmpegCmd = this.getFFmpegCommand();
							const ffmpeg = spawn(ffmpegCmd, args, {
								shell: process.platform === 'win32'
							});
							let errorOutput = '';

							ffmpeg.stderr.on('data', (data) => {
								errorOutput += data.toString();
							});

							ffmpeg.on('close', (code) => {
								if (code === 0) {
									if (fs.existsSync(segmentFile)) {
										const stats = fs.statSync(segmentFile);
										if (stats.size > 0) {
											generatedFiles.push(segmentFile);
											console.log(`第${i + 1}段处理成功: ${segmentFile}`);
											segmentResolve();
										} else {
											segmentReject(new Error(`第${i + 1}段文件为空`));
										}
									} else {
										segmentReject(new Error(`第${i + 1}段文件未生成`));
									}
								} else {
									const errorLines = errorOutput.split('\n').filter(line =>
										line.includes('Error') ||
										line.includes('error') ||
										line.includes('failed')
									);
									const errorMsg = errorLines.length > 0
										? errorLines.join('; ')
										: `FFmpeg处理失败，退出码: ${code}`;
									segmentReject(new Error(`第${i + 1}段处理失败: ${errorMsg}`));
								}
							});

							ffmpeg.on('error', (error) => {
								segmentReject(new Error(`启动FFmpeg失败: ${error.message}`));
							});
						});
					}

					// 所有片段处理完成
					if (generatedFiles.length > 0) {
						resolve({
							success: true,
							outputFile: generatedFiles[0],
							outputFiles: generatedFiles,
							message: `视频分割成功: 生成${generatedFiles.length}个文件 (每段约${segmentDuration.toFixed(1)}秒)`
						});
					} else {
						resolve({
							success: false,
							error: '未生成任何分割文件'
						});
					}

				} else {
					// 按时长分割：使用filter_complex方法确保精确时长
					console.log('使用按时长分割模式');

					for (let i = 0; i < segmentCount; i++) {
						const startTime = i * segmentDuration;
						const segmentFile = path.join(dir, `${name}_${String(i).padStart(3, '0')}${ext}`);

						// 使用filter_complex进行精确裁剪
						const args = [
							'-i', inputPath,
							'-filter_complex', `[0:v]trim=start=${startTime}:duration=${segmentDuration},setpts=PTS-STARTPTS[v];[0:a]atrim=start=${startTime}:duration=${segmentDuration},asetpts=PTS-STARTPTS[a]`,
							'-map', '[v]',
							'-map', '[a]',
							'-c:v', 'libx264',
							'-c:a', 'aac',
							'-preset', 'medium',
							'-crf', '23',
							'-pix_fmt', 'yuv420p',
							'-movflags', '+faststart',
							'-y',
							segmentFile
						];

						console.log(`处理第${i + 1}段: ffmpeg ${args.join(' ')}`);

						// 等待当前片段处理完成
						await new Promise((segmentResolve, segmentReject) => {
							const ffmpegCmd = this.getFFmpegCommand();
							const ffmpeg = spawn(ffmpegCmd, args, {
								shell: process.platform === 'win32'
							});
							let errorOutput = '';

							ffmpeg.stderr.on('data', (data) => {
								errorOutput += data.toString();
							});

							ffmpeg.on('close', (code) => {
								if (code === 0) {
									if (fs.existsSync(segmentFile)) {
										const stats = fs.statSync(segmentFile);
										if (stats.size > 0) {
											generatedFiles.push(segmentFile);
											console.log(`第${i + 1}段处理成功: ${segmentFile}`);
											segmentResolve();
										} else {
											segmentReject(new Error(`第${i + 1}段文件为空`));
										}
									} else {
										segmentReject(new Error(`第${i + 1}段文件未生成`));
									}
								} else {
									const errorLines = errorOutput.split('\n').filter(line =>
										line.includes('Error') ||
										line.includes('error') ||
										line.includes('failed')
									);
									const errorMsg = errorLines.length > 0
										? errorLines.join('; ')
										: `FFmpeg处理失败，退出码: ${code}`;
									segmentReject(new Error(`第${i + 1}段处理失败: ${errorMsg}`));
								}
							});

							ffmpeg.on('error', (error) => {
								segmentReject(new Error(`启动FFmpeg失败: ${error.message}`));
							});
						});
					}

					// 所有片段处理完成
					if (generatedFiles.length > 0) {
						resolve({
							success: true,
							outputFile: generatedFiles[0],
							outputFiles: generatedFiles,
							message: `视频分割成功: 生成${generatedFiles.length}个文件 (每段${segmentDuration}秒)`
						});
					} else {
						resolve({
							success: false,
							error: '未生成任何分割文件'
						});
					}
				}

			} catch (error) {
				resolve({
					success: false,
					error: `视频分割处理失败: ${error.message}`
				});
			}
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
			preload: path.join(__dirname, 'preload.js'),
			// 确保在生产环境中也能使用开发者工具
			devTools: true,
			webSecurity: true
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

	// 添加快捷键支持调试控制台
	const { globalShortcut } = require('electron');
	
	// 注册全局快捷键的函数
	const registerDebugShortcuts = () => {
		try {
			// F12 打开/关闭开发者工具
			globalShortcut.register('F12', () => {
				if (mainWindow && mainWindow.webContents) {
					if (mainWindow.webContents.isDevToolsOpened()) {
						mainWindow.webContents.closeDevTools();
					} else {
						mainWindow.webContents.openDevTools();
					}
				}
			});

			// Ctrl+Shift+I 打开开发者工具
			globalShortcut.register('CommandOrControl+Shift+I', () => {
				if (mainWindow && mainWindow.webContents) {
					mainWindow.webContents.openDevTools();
				}
			});

			// Ctrl+Shift+J 打开控制台
			globalShortcut.register('CommandOrControl+Shift+J', () => {
				if (mainWindow && mainWindow.webContents) {
					mainWindow.webContents.openDevTools();
				}
			});

			console.log('调试快捷键已注册: F12, Ctrl+Shift+I, Ctrl+Shift+J');
		} catch (error) {
			console.error('注册调试快捷键失败:', error);
		}
	};

	// 在窗口创建后注册快捷键
	mainWindow.once('ready-to-show', () => {
		registerDebugShortcuts();
	});

	// 添加窗口级别的快捷键支持
	mainWindow.webContents.on('before-input-event', (event, input) => {
		// F12 快捷键
		if (input.key === 'F12') {
			event.preventDefault();
			if (mainWindow.webContents.isDevToolsOpened()) {
				mainWindow.webContents.closeDevTools();
			} else {
				mainWindow.webContents.openDevTools();
			}
		}
		
		// Ctrl+Shift+I 快捷键
		if (input.control && input.shift && input.key.toLowerCase() === 'i') {
			event.preventDefault();
			mainWindow.webContents.openDevTools();
		}
		
		// Ctrl+Shift+J 快捷键
		if (input.control && input.shift && input.key.toLowerCase() === 'j') {
			event.preventDefault();
			mainWindow.webContents.openDevTools();
		}
	});

	// 应用退出时注销快捷键
	app.on('will-quit', () => {
		globalShortcut.unregisterAll();
	});

	// 添加右键菜单支持调试
	const { Menu, MenuItem } = require('electron');
	
	// 创建右键菜单
	const contextMenu = new Menu();
	contextMenu.append(new MenuItem({
		label: '打开开发者工具',
		accelerator: 'F12',
		click: () => {
			if (mainWindow.webContents.isDevToolsOpened()) {
				mainWindow.webContents.closeDevTools();
			} else {
				mainWindow.webContents.openDevTools();
			}
		}
	}));
	contextMenu.append(new MenuItem({
		label: '重新加载页面',
		accelerator: 'CmdOrCtrl+R',
		click: () => {
			mainWindow.webContents.reload();
		}
	}));
	contextMenu.append(new MenuItem({
		label: '强制重新加载',
		accelerator: 'CmdOrCtrl+Shift+R',
		click: () => {
			mainWindow.webContents.reloadIgnoringCache();
		}
	}));

	// 监听右键菜单事件
	mainWindow.webContents.on('context-menu', (event, params) => {
		contextMenu.popup();
	});
}

// 当 Electron 完成初始化并准备创建浏览器窗口时调用此方法
app.whenReady().then(async () => {
	createWindow();
	
	// 应用启动后检测 FFmpeg 可用性
	console.log('应用启动，开始检测 FFmpeg 可用性...');
	const ffmpegAvailable = await videoProcessor.checkFFmpegAvailable();
	console.log('FFmpeg 检测完成，可用性:', ffmpegAvailable);
	
	// 将检测结果发送到渲染进程
	if (mainWindow && mainWindow.webContents) {
		mainWindow.webContents.send('ffmpeg-status-update', { available: ffmpegAvailable });
	}
});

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
ipcMain.handle('open-dev-tools', () => {
	if (mainWindow && mainWindow.webContents) {
		mainWindow.webContents.openDevTools();
		return { success: true };
	}
	return { success: false, error: '主窗口未找到' };
});

ipcMain.handle('close-dev-tools', () => {
	if (mainWindow && mainWindow.webContents) {
		mainWindow.webContents.closeDevTools();
		return { success: true };
	}
	return { success: false, error: '主窗口未找到' };
});

ipcMain.handle('toggle-dev-tools', () => {
	if (mainWindow && mainWindow.webContents) {
		if (mainWindow.webContents.isDevToolsOpened()) {
			mainWindow.webContents.closeDevTools();
		} else {
			mainWindow.webContents.openDevTools();
		}
		return { success: true };
	}
	return { success: false, error: '主窗口未找到' };
});

// 自动更新相关的 IPC 处理器
ipcMain.handle('check-for-updates', async () => {
	try {
		const result = await autoUpdater.checkForUpdates();
		return { success: true, result };
	} catch (error) {
		return { success: false, error: error.message };
	}
});

ipcMain.handle('download-update', async () => {
	try {
		await autoUpdater.downloadUpdate();
		return { success: true };
	} catch (error) {
		return { success: false, error: error.message };
	}
});

ipcMain.handle('install-update', () => {
	try {
		autoUpdater.quitAndInstall();
		return { success: true };
	} catch (error) {
		return { success: false, error: error.message };
	}
});

ipcMain.handle('check-ffmpeg', async () => {
	// 如果已经检测过，直接返回缓存的结果
	if (videoProcessor.ffmpegCommand) {
		return true; // 有缓存的命令说明 FFmpeg 可用
	}
	
	// 如果没有缓存，进行检测（这种情况应该很少发生）
	console.log('FFmpeg 状态未缓存，进行检测...');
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

ipcMain.handle('open-folder', async (event, folderPath) => {
	try {
		const { shell } = require('electron');
		await shell.openPath(folderPath);
		return { success: true };
	} catch (error) {
		console.error('打开文件夹失败:', error);
		return {
			success: false,
			error: error.message
		};
	}
});

ipcMain.handle('delete-file', async (event, filePath) => {
	try {
		if (fs.existsSync(filePath)) {
			fs.unlinkSync(filePath);
			console.log(`已删除文件: ${filePath}`);
			return { success: true };
		} else {
			console.log(`文件不存在，无需删除: ${filePath}`);
			return { success: true };
		}
	} catch (error) {
		console.error('删除文件失败:', error);
		return {
			success: false,
			error: error.message
		};
	}
});

ipcMain.handle('delete-folder', async (event, folderPath) => {
	try {
		if (fs.existsSync(folderPath)) {
			// 递归删除文件夹及其内容
			const deleteFolderRecursive = (path) => {
				if (fs.existsSync(path)) {
					fs.readdirSync(path).forEach((file) => {
						const curPath = path + "/" + file;
						if (fs.lstatSync(curPath).isDirectory()) {
							deleteFolderRecursive(curPath);
						} else {
							fs.unlinkSync(curPath);
						}
					});
					fs.rmdirSync(path);
				}
			};

			deleteFolderRecursive(folderPath);
			console.log(`已删除文件夹: ${folderPath}`);
			return { success: true };
		} else {
			console.log(`文件夹不存在，无需删除: ${folderPath}`);
			return { success: true };
		}
	} catch (error) {
		console.error('删除文件夹失败:', error);
		return {
			success: false,
			error: error.message
		};
	}
});

ipcMain.handle('ensure-directory-exists', async (event, folderPath) => {
	try {
		if (!fs.existsSync(folderPath)) {
			fs.mkdirSync(folderPath, { recursive: true });
			console.log(`已创建目录: ${folderPath}`);
		}
		return { success: true };
	} catch (error) {
		console.error('创建目录失败:', error);
		return {
			success: false,
			error: error.message
		};
	}
});

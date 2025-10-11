/**
 * 处理进度和日志管理工具类
 */

class ProcessingUtils {
    constructor() {
        this.logMethods = null;
        this.progressCallback = null;
        this.currentProgress = {
            overallProgress: 0,
            processedCount: 0,
            totalCount: 0,
            currentFile: ''
        };
    }

    /**
     * 设置日志方法
     * @param {Object} logMethods - 日志方法对象
     */
    setLogMethods(logMethods) {
        this.logMethods = logMethods;
    }

    /**
     * 设置进度回调
     * @param {Function} callback - 进度更新回调函数
     */
    setProgressCallback(callback) {
        this.progressCallback = callback;
    }

    /**
     * 更新处理进度
     * @param {Object} progressData - 进度数据
     * @param {number} progressData.processedCount - 已处理数量
     * @param {number} progressData.totalCount - 总数量
     * @param {string} progressData.currentFile - 当前处理文件
     * @param {number} progressData.overallProgress - 总体进度百分比（可选）
     */
    updateProgress({ processedCount, totalCount, currentFile, overallProgress }) {
        this.currentProgress = {
            processedCount,
            totalCount,
            currentFile,
            overallProgress: overallProgress || (totalCount > 0 ? (processedCount / totalCount) * 100 : 0)
        };

        if (this.progressCallback) {
            this.progressCallback(this.currentProgress);
        }
    }

    /**
     * 添加日志
     * @param {string} message - 日志消息
     * @param {string} type - 日志类型 (info, success, warning, error)
     */
    addLog(message, type = 'info') {
        if (this.logMethods && this.logMethods.addLog) {
            this.logMethods.addLog(message, type);
        }
    }

    /**
     * 清空日志
     */
    clearLogs() {
        if (this.logMethods && this.logMethods.clearLogs) {
            this.logMethods.clearLogs();
        }
    }

    /**
     * 删除单条日志
     * @param {number} logId - 日志ID
     */
    deleteLog(logId) {
        if (this.logMethods && this.logMethods.deleteLog) {
            this.logMethods.deleteLog(logId);
        }
    }

    /**
     * 开始处理
     * @param {string} taskName - 任务名称
     * @param {number} totalCount - 总文件数
     */
    startProcessing(taskName, totalCount) {
        this.addLog(`开始${taskName}，共 ${totalCount} 个文件`, 'info');
        this.updateProgress({
            processedCount: 0,
            totalCount,
            currentFile: '',
            overallProgress: 0
        });
    }

    /**
     * 处理单个文件
     * @param {string} fileName - 文件名
     * @param {number} processedCount - 已处理数量
     * @param {number} totalCount - 总数量
     */
    processFile(fileName, processedCount, totalCount) {
        this.addLog(`正在处理: ${fileName} (${processedCount}/${totalCount})`, 'info');
        this.updateProgress({
            processedCount,
            totalCount,
            currentFile: fileName
        });
    }

    /**
     * 文件处理完成
     * @param {string} fileName - 文件名
     * @param {boolean} success - 是否成功
     * @param {string} error - 错误信息（可选）
     */
    fileComplete(fileName, success, error = '') {
        const message = success 
            ? `文件 ${fileName} 处理成功`
            : `文件 ${fileName} 处理失败: ${error}`;
        
        this.addLog(message, success ? 'success' : 'error');
    }

    /**
     * 处理完成
     * @param {Array} results - 处理结果数组
     */
    completeProcessing(results) {
        const successCount = results.filter(r => r.success).length;
        const totalCount = results.length;
        
        this.addLog(
            `处理完成！成功处理 ${successCount}/${totalCount} 个文件`,
            successCount === totalCount ? 'success' : 'warning'
        );

        this.updateProgress({
            processedCount: totalCount,
            totalCount,
            currentFile: '',
            overallProgress: 100
        });
    }

    /**
     * 处理错误
     * @param {string} error - 错误信息
     */
    handleError(error) {
        this.addLog(`处理失败: ${error}`, 'error');
    }

    /**
     * 获取当前进度
     * @returns {Object} 当前进度信息
     */
    getCurrentProgress() {
        return { ...this.currentProgress };
    }

    /**
     * 重置进度
     */
    resetProgress() {
        this.currentProgress = {
            overallProgress: 0,
            processedCount: 0,
            totalCount: 0,
            currentFile: ''
        };
    }
}

// 创建单例实例
const processingUtils = new ProcessingUtils();

export default processingUtils;

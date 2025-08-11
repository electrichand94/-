/**
 * 应用错误类
 * 用于创建可操作的错误，便于统一处理和向客户端返回友好的错误消息
 */
class AppError extends Error {
  /**
   * 创建应用错误实例
   * @param {string} message - 错误消息
   * @param {number} statusCode - HTTP状态码
   * @param {string} code - 错误代码，用于客户端识别错误类型
   * @param {Object} details - 错误详情，可以包含额外信息
   */
  constructor(message, statusCode = 500, code = '', details = null) {
    super(message);
    this.statusCode = statusCode;
    this.code = code || this._generateErrorCode(statusCode);
    this.details = details;
    this.isOperational = true; // 标记为操作性错误，可以安全地向客户端展示

    Error.captureStackTrace(this, this.constructor);
  }

  /**
   * 根据状态码生成错误代码
   * @private
   * @param {number} statusCode - HTTP状态码
   * @returns {string} 错误代码
   */
  _generateErrorCode(statusCode) {
    switch (statusCode) {
      case 400:
        return 'BAD_REQUEST';
      case 401:
        return 'UNAUTHORIZED';
      case 403:
        return 'FORBIDDEN';
      case 404:
        return 'NOT_FOUND';
      case 409:
        return 'CONFLICT';
      case 422:
        return 'VALIDATION_ERROR';
      case 429:
        return 'TOO_MANY_REQUESTS';
      case 500:
        return 'INTERNAL_SERVER_ERROR';
      default:
        return `ERROR_${statusCode}`;
    }
  }

  /**
   * 创建验证错误
   * @static
   * @param {string} message - 错误消息
   * @param {Object} details - 验证错误详情
   * @returns {AppError} 验证错误实例
   */
  static validationError(message = '输入数据验证失败', details = null) {
    return new AppError(message, 422, 'VALIDATION_ERROR', details);
  }

  /**
   * 创建未找到错误
   * @static
   * @param {string} resource - 资源名称
   * @returns {AppError} 未找到错误实例
   */
  static notFound(resource = '资源') {
    return new AppError(`${resource}不存在`, 404, 'NOT_FOUND');
  }

  /**
   * 创建未授权错误
   * @static
   * @returns {AppError} 未授权错误实例
   */
  static unauthorized(message = '未授权，请登录') {
    return new AppError(message, 401, 'UNAUTHORIZED');
  }

  /**
   * 创建禁止访问错误
   * @static
   * @returns {AppError} 禁止访问错误实例
   */
  static forbidden(message = '禁止访问，权限不足') {
    return new AppError(message, 403, 'FORBIDDEN');
  }
}

module.exports = AppError;

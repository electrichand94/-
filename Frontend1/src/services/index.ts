import authService from './auth.service';
import productService from './product.service';
import categoryService from './category.service';
import orderService from './order.service';

export {
  authService,
  productService,
  categoryService,
  orderService
};

// 默认导出所有服务
export default {
  auth: authService,
  product: productService,
  category: categoryService,
  order: orderService
};


/**
 * 受控导入的菜品数量口径。
 *
 * DTO 校验与导入纯函数校验必须共用这一份，避免接口层仍要求 3–5 道、
 * 业务层却允许 1–8 道，最终只给用户一句含糊的“请求参数校验失败”。
 */
export const MIN_IMPORT_PRODUCTS = 1;
export const MAX_IMPORT_PRODUCTS = 8;
export const IMPORT_PRODUCTS_RANGE_MESSAGE = `菜品数量必须为 ${MIN_IMPORT_PRODUCTS}–${MAX_IMPORT_PRODUCTS} 道`;

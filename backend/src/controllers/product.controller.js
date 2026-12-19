const productService = require('../services/product.service');
const {
  uploadProductImage,
  deleteProductImage,
} = require('../services/product-image.service');

const getProducts = async (req, res, next) => {
  try {
    const products = await productService.getProducts();

    return res.status(200).json({
      success: true,
      message: 'Data produk berhasil didapatkan',
      data: products,
    });
  } catch (error) {
    next(error);
  }
};

const getProductById = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await productService.getProductById(id);

    return res.status(200).json({
      success: true,
      message: 'Data produk berhasil didapatkan',
      data: product,
    });
  } catch (error) {
    next(error);
  }
};

const createProduct = async (req, res, next) => {
  let uploadedImageUrl = null;

  try {
    const { code, name, category, image_url, min_stock } = req.body;

    if (req.file) {
      uploadedImageUrl = await uploadProductImage(req.file);
    }

    const product = await productService.createProduct({
      code,
      name,
      category,
      image_url: uploadedImageUrl || image_url,
      min_stock,
    });

    return res.status(201).json({
      success: true,
      message: 'Produk berhasil ditambahkan',
      data: product,
    });
  } catch (error) {
    if (uploadedImageUrl) {
      await deleteProductImage(uploadedImageUrl);
    }
    next(error);
  }
};

const updateProduct = async (req, res, next) => {
  let uploadedImageUrl = null;

  try {
    const { id } = req.params;
    const updateData = { ...req.body };

    const currentProduct = await productService.getProductById(id);

    if (req.file) {
      uploadedImageUrl = await uploadProductImage(req.file);
      updateData.image_url = uploadedImageUrl;
    } else if (
      updateData.remove_image === true ||
      updateData.remove_image === 'true'
    ) {
      updateData.image_url = null;
    }

    delete updateData.remove_image;

    const product = await productService.updateProduct(id, updateData);

    if (uploadedImageUrl || updateData.image_url === null) {
      await deleteProductImage(currentProduct.image_url);
    }

    return res.status(200).json({
      success: true,
      message: 'Produk berhasil diperbarui',
      data: product,
    });
  } catch (error) {
    if (uploadedImageUrl) {
      await deleteProductImage(uploadedImageUrl);
    }
    next(error);
  }
};

const deleteProduct = async (req, res, next) => {
  try {
    const { id } = req.params;
    const product = await productService.getProductById(id);

    await productService.deleteProduct(id);
    await deleteProductImage(product.image_url);

    return res.status(200).json({
      success: true,
      message: 'Produk berhasil dihapus',
    });
  } catch (error) {
    next(error);
  }
};

module.exports = {
  getProducts,
  getProductById,
  createProduct,
  updateProduct,
  deleteProduct,
};

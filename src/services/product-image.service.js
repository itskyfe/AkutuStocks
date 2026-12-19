const { randomUUID } = require('crypto');
const path = require('path');
const supabase = require('../config/supabase');

const BUCKET = 'product-images';

const uploadProductImage = async (file) => {
  if (!file) return null;

  if (!supabase) {
    const error = new Error('Konfigurasi Supabase Storage belum tersedia');
    error.statusCode = 500;
    throw error;
  }

  const extensionMap = {
    'image/jpeg': 'jpg',
    'image/png': 'png',
    'image/webp': 'webp',
  };

  const extension = extensionMap[file.mimetype];

  if (!extension) {
    const error = new Error('Format foto tidak didukung');
    error.statusCode = 400;
    throw error;
  }

  const filePath = `products/${randomUUID()}.${extension}`;

  const { error } = await supabase.storage
    .from(BUCKET)
    .upload(filePath, file.buffer, {
      contentType: file.mimetype,
      upsert: false,
    });

  if (error) {
    console.error('Gagal upload foto produk:', error.message);
    const uploadError = new Error('Gagal mengunggah foto produk ke penyimpanan');
    uploadError.statusCode = 500;
    throw uploadError;
  }

  const { data } = supabase.storage
    .from(BUCKET)
    .getPublicUrl(filePath);

  return data.publicUrl;
};

const deleteProductImage = async (imageUrl) => {
  if (!imageUrl || !supabase) return;

  try {
    const url = new URL(imageUrl);
    const marker = `/storage/v1/object/public/${BUCKET}/`;

    const markerIndex = url.pathname.indexOf(marker);

    if (markerIndex === -1) return;

    const filePath = decodeURIComponent(
      url.pathname.slice(markerIndex + marker.length)
    );

    if (!filePath) return;

    const { error } = await supabase.storage
      .from(BUCKET)
      .remove([filePath]);

    if (error) {
      console.error('Gagal menghapus foto produk:', error.message);
    }
  } catch (error) {
    console.error('Gagal memproses penghapusan foto:', error.message);
  }
};

module.exports = {
  uploadProductImage,
  deleteProductImage,
};
